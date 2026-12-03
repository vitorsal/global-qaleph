#!/usr/bin/env bash
# Biblioteca compartilhada de resiliência a cotas/rate limits para os scripts em scripts/agents/.
#
# Cadeia de modelos por papel (cada etapa é tentada em sequência na mesma rodada):
#   Análise  (ANALISTA, AUDITORIA):
#     1. agy    gemini-4-neon      effort medium
#     2. claude claude-opus-5-5    effort medium
#     3. agy    <extra Claude/GPT> effort medium   (descoberto via `agy models`; padrão claude-opus-5-5)
#   Execução (DEV_BE, DEV_UX, QA, RADIOGRAFIA, DOCS):
#     1. agy    gemini-4-hydrogen  effort medium
#     2. claude claude-sonnet-5-5  effort medium
#     3. agy    <extra Claude/GPT> effort medium   (descoberto via `agy models`; padrão claude-sonnet-5-5)
#
# Se toda a cadeia falhar por cota, dorme o MENOR tempo de reset informado (+ folga) e repete
# indefinidamente: estouro de cota nunca é erro fatal.
#
# Variáveis de ambiente opcionais:
#   AGY_EXTRA_MODEL          força o modelo extra do agy (etapa 3)
#   FOLGA_RESET_SEGUNDOS     folga somada ao menor reset (padrão 30)
#   RESET_FALLBACK_SEGUNDOS  espera quando nenhum tempo de reset é reconhecido (padrão 900)

if [[ -n "${_QALEPH_LIB_RESILIENCIA_LOADED:-}" ]]; then
  return 0
fi
_QALEPH_LIB_RESILIENCIA_LOADED=1

QUOTA_ERROR_PATTERN='RESOURCE_EXHAUSTED|code 429|Individual quota reached|5-hour limit|hit your .* limit|rate limit|usage limit|too many requests|quota exceeded'

log() {
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"
}

resolve_claude_bin() {
  if [[ -n "${CLAUDE_BIN:-}" && -x "$CLAUDE_BIN" ]]; then
    echo "$CLAUDE_BIN"
    return 0
  fi
  if command -v claude >/dev/null 2>&1; then
    command -v claude
    return 0
  fi
  local candidate
  candidate=$(ls -1t "$HOME"/.vscode-server/extensions/anthropic.claude-code-*/resources/native-binary/claude 2>/dev/null | head -n 1 || true)
  if [[ -n "$candidate" && -x "$candidate" ]]; then
    echo "$candidate"
    return 0
  fi
  return 1
}

resolve_agy_bin() {
  if [[ -n "${AGY_BIN:-}" && -x "$AGY_BIN" ]]; then
    echo "$AGY_BIN"
    return 0
  fi
  if command -v agy >/dev/null 2>&1; then
    command -v agy
    return 0
  fi
  if [[ -x "$HOME/.gemini/bin/agy" ]]; then
    echo "$HOME/.gemini/bin/agy"
    return 0
  fi
  return 1
}

_inicializar_binarios_agentes() {
  if [[ -z "${CLAUDE_BIN_RESOLVED:-}" ]]; then
    CLAUDE_BIN_RESOLVED="$(resolve_claude_bin || true)"
  fi
  if [[ -z "${AGY_BIN_RESOLVED:-}" ]]; then
    AGY_BIN_RESOLVED="$(resolve_agy_bin || true)"
  fi
}

# ---------------------------------------------------------------------------
# Detecção de estouro de cota (case-insensitive) em um arquivo de saída.
#   rc != 0 -> procura nas últimas 40 linhas (evita falso positivo com texto do próprio agente)
#   rc == 0 -> só considera cota se a saída for curta (≤ 20 linhas), ex.: CLI que sai com 0 no limite
# ---------------------------------------------------------------------------
is_quota_error() {
  local log_file="$1"
  local rc="${2:-1}"
  [[ -f "$log_file" ]] || return 1

  if (( rc != 0 )); then
    tail -n 40 "$log_file" | grep -qiE "$QUOTA_ERROR_PATTERN"
    return $?
  fi

  local num_linhas
  num_linhas=$(wc -l < "$log_file" | tr -d ' ')
  (( num_linhas <= 20 )) && grep -qiE "$QUOTA_ERROR_PATTERN" "$log_file"
}

# Compatibilidade com o nome anterior.
detectar_erro_cota() { is_quota_error "$@"; }

# Segundos até um horário absoluto ("5:50pm", "5pm", "17:50"), hoje ou amanhã, no fuso informado.
_segundos_ate_horario() {
  local horario="$1"
  local fuso="${2:-}"
  python3 - "$horario" "$fuso" <<'PY' 2>/dev/null
import datetime
import sys

horario = sys.argv[1].strip().upper().replace(" ", "")
fuso = sys.argv[2].strip()

tz = None
if fuso:
    try:
        from zoneinfo import ZoneInfo
        tz = ZoneInfo(fuso)
    except Exception:
        tz = None

agora = datetime.datetime.now(tz) if tz else datetime.datetime.now().astimezone()

for fmt in ("%I:%M%p", "%I%p", "%H:%M"):
    try:
        hm = datetime.datetime.strptime(horario, fmt)
        break
    except ValueError:
        continue
else:
    sys.exit(1)

alvo = agora.replace(hour=hm.hour, minute=hm.minute, second=0, microsecond=0)
if alvo <= agora:
    alvo += datetime.timedelta(days=1)
print(int((alvo - agora).total_seconds()))
PY
}

# ---------------------------------------------------------------------------
# Extrai o tempo restante até o reset (em segundos) de um arquivo de log ou string.
# Formatos suportados:
#   agy    (relativo): "Resets in 1h1m18s." / "Resets in 1m48s." / "Resets in 2h"
#   claude (absoluto): "You've hit your 5-hour limit · resets 5:50pm (America/Sao_Paulo)"
#   outros           : "try again in 15 minutes", "retry after 120 seconds", "...limit reached|<epoch>"
# Sem padrão reconhecido: RESET_FALLBACK_SEGUNDOS (padrão 900 = 15 min).
# ---------------------------------------------------------------------------
extrair_segundos_reset() {
  local entrada="$1"
  local texto=""
  local fallback_segundos="${RESET_FALLBACK_SEGUNDOS:-900}"

  if [[ -f "$entrada" ]]; then
    texto="$(tail -n 40 "$entrada")"
  else
    texto="$entrada"
  fi

  # Regexes em variáveis: parênteses/pipes literais em [[ =~ ]] quebram o parser do bash.
  local re_agy='[Rr]esets?[[:space:]]+in[[:space:]]+(([0-9]+)h)?(([0-9]+)m)?(([0-9]+)s)?'
  local re_claude='[Rr]esets?[[:space:]]+(at[[:space:]]+)?([0-9]{1,2}:[0-9]{2}[[:space:]]*([AaPp][Mm])?|[0-9]{1,2}[[:space:]]*[AaPp][Mm])([[:space:]]*\(([^)]+)\))?'
  local re_duracao='([Rr]etry[[:space:]]+after|[Tt]ry[[:space:]]+again[[:space:]]+in)[[:space:]]+([0-9]+)[[:space:]]*(hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)'
  local re_epoch='limit[[:space:]]+reached\|([0-9]{10,})'

  # 1) agy — relativo
  if [[ "$texto" =~ $re_agy ]]; then
    local h="${BASH_REMATCH[2]:-0}" m="${BASH_REMATCH[4]:-0}" s="${BASH_REMATCH[6]:-0}"
    local total=$(( 10#$h * 3600 + 10#$m * 60 + 10#$s ))
    if (( total > 0 )); then
      echo "$total"
      return 0
    fi
  fi

  # 2) claude — horário absoluto (com fuso opcional entre parênteses)
  if [[ "$texto" =~ $re_claude ]]; then
    local segundos
    segundos="$(_segundos_ate_horario "${BASH_REMATCH[2]}" "${BASH_REMATCH[5]:-}" || true)"
    if [[ "$segundos" =~ ^[0-9]+$ ]] && (( segundos > 0 )); then
      echo "$segundos"
      return 0
    fi
  fi

  # 3) duração por extenso
  if [[ "$texto" =~ $re_duracao ]]; then
    local qtd="${BASH_REMATCH[2]}" unidade="${BASH_REMATCH[3],,}" mult=1
    case "$unidade" in
      h|hr|hrs|hour|hours) mult=3600 ;;
      m|min|mins|minute|minutes) mult=60 ;;
    esac
    local total=$(( 10#$qtd * mult ))
    if (( total > 0 )); then
      echo "$total"
      return 0
    fi
  fi

  # 4) epoch Unix
  if [[ "$texto" =~ $re_epoch ]]; then
    local diff=$(( BASH_REMATCH[1] - $(date +%s) ))
    if (( diff > 0 && diff <= 86400 )); then
      echo "$diff"
      return 0
    fi
  fi

  echo "$fallback_segundos"
}

# Compatibilidade com o nome anterior.
extrair_tempo_reset_segundos() { extrair_segundos_reset "$@"; }

# ---------------------------------------------------------------------------
# Descoberta do modelo extra (Claude/GPT) disponível no agy, com cache por execução.
# ---------------------------------------------------------------------------
_AGY_MODELOS_CACHE=""
_AGY_MODELOS_CARREGADOS=0

_listar_modelos_agy() {
  if (( _AGY_MODELOS_CARREGADOS == 0 )); then
    _AGY_MODELOS_CARREGADOS=1
    if [[ -n "${AGY_BIN_RESOLVED:-}" ]]; then
      _AGY_MODELOS_CACHE="$(timeout 30 "$AGY_BIN_RESOLVED" models 2>/dev/null || true)"
    fi
  fi
  printf '%s\n' "$_AGY_MODELOS_CACHE"
}

_agy_tem_modelo() {
  local base="$1"
  _listar_modelos_agy | grep -qE "^${base}(-(low|medium|high|xhigh|max))?[[:space:]]"
}

# Uso: modelo_extra_agy <analise|execucao>
modelo_extra_agy() {
  local categoria="$1"
  if [[ -n "${AGY_EXTRA_MODEL:-}" ]]; then
    echo "$AGY_EXTRA_MODEL"
    return 0
  fi

  local candidatos=()
  if [[ "$categoria" == "analise" ]]; then
    candidatos=(claude-opus-5-5 claude-sonnet-5-5)
  else
    candidatos=(claude-sonnet-5-5 claude-opus-5-5)
  fi

  local base
  for base in "${candidatos[@]}"; do
    if _agy_tem_modelo "$base"; then
      echo "$base"
      return 0
    fi
  done

  # Modelos GPT expostos pelo agy (ex.: gpt-5-medium -> gpt-5).
  local gpt
  gpt="$(_listar_modelos_agy | awk '{print $1}' | grep -E '^gpt' | head -n 1 \
    | sed -E 's/-(low|medium|high|xhigh|max)$//' || true)"
  if [[ -n "$gpt" ]]; then
    echo "$gpt"
    return 0
  fi

  # Descoberta indisponível: usa o primeiro candidato padrão.
  echo "${candidatos[0]}"
}

categoria_papel() {
  case "$1" in
    ANALISTA|AUDITORIA) echo "analise" ;;
    *) echo "execucao" ;;
  esac
}

# ---------------------------------------------------------------------------
# Execução de uma única etapa da cadeia. Exibe em tempo real e grava em $tmp_log.
# Retorna o código do CLI ou 127 se o binário não estiver disponível.
# ---------------------------------------------------------------------------
_executar_provedor_unico() {
  local provedor="$1" modelo="$2" effort="$3" prompt_text="$4" tmp_log="$5"
  local bin=""
  case "$provedor" in
    agy) bin="${AGY_BIN_RESOLVED:-}" ;;
    claude) bin="${CLAUDE_BIN_RESOLVED:-}" ;;
    *) return 2 ;;
  esac

  if [[ -z "$bin" || ! -x "$bin" ]]; then
    : > "$tmp_log"
    return 127
  fi

  # Chamado sempre em contexto `|| rc=$?`, então errexit não interrompe o pipeline.
  "$bin" \
    -p "$prompt_text" \
    --model "$modelo" \
    --effort "$effort" \
    --dangerously-skip-permissions 2>&1 | tee "$tmp_log"
  return "${PIPESTATUS[0]}"
}

# ---------------------------------------------------------------------------
# executar_agente_resiliente <papel> <provedor_preferencial> <modelo_preferencial> \
#                            <effort_preferencial> <arquivo_prompt>
#
# A etapa 1 da cadeia é o provedor/modelo/effort preferencial informado; as etapas 2 e 3 vêm
# da categoria do papel (ver cabeçalho). Etapas duplicadas são ignoradas.
#
# Retorno: 0 em sucesso. Estouro de cota NUNCA retorna erro: dorme até o menor reset e repete.
# Só retorna != 0 se todas as etapas falharem por motivos que não são cota (ex.: binários
# ausentes, prompt inválido).
# ---------------------------------------------------------------------------
executar_agente_resiliente() {
  local papel="$1"
  local provedor_preferencial="$2"
  local modelo_preferencial="$3"
  local effort_preferencial="${4:-medium}"
  local arquivo_prompt="$5"

  if [[ ! -f "$arquivo_prompt" ]]; then
    log "[ERRO] Arquivo de prompt não encontrado para [$papel]: $arquivo_prompt"
    return 1
  fi

  _inicializar_binarios_agentes
  if [[ -z "${CLAUDE_BIN_RESOLVED:-}" && -z "${AGY_BIN_RESOLVED:-}" ]]; then
    log "[ERRO] Nenhum binário encontrado ('claude' ou 'agy') para executar [$papel]."
    return 1
  fi

  local categoria
  categoria="$(categoria_papel "$papel")"

  local etapa2 etapa3
  if [[ "$categoria" == "analise" ]]; then
    etapa2="claude|claude-opus-5-5|medium"
  else
    etapa2="claude|claude-sonnet-5-5|medium"
  fi
  etapa3="agy|$(modelo_extra_agy "$categoria")|medium"

  local cadeia=()
  local item
  for item in "$provedor_preferencial|$modelo_preferencial|$effort_preferencial" "$etapa2" "$etapa3"; do
    local dup=0 existente
    for existente in "${cadeia[@]}"; do
      [[ "$existente" == "$item" ]] && dup=1
    done
    (( dup == 0 )) && cadeia+=("$item")
  done

  local prompt_text
  prompt_text="$(cat "$arquivo_prompt")"
  local folga="${FOLGA_RESET_SEGUNDOS:-30}"
  local rodada=1

  while true; do
    local menor_reset=""
    local houve_cota=0
    local ultimo_rc_erro=0
    local idx=0

    for item in "${cadeia[@]}"; do
      idx=$((idx + 1))
      local provedor modelo effort
      IFS='|' read -r provedor modelo effort <<< "$item"

      local tmp_log
      tmp_log="$(mktemp /tmp/qaleph-agente-XXXXXX.log)"
      log "[$papel | Rodada #$rodada | Etapa $idx/${#cadeia[@]}] $provedor ($modelo / effort=$effort)..."

      local rc=0
      _executar_provedor_unico "$provedor" "$modelo" "$effort" "$prompt_text" "$tmp_log" || rc=$?

      if (( rc == 127 )); then
        log "[AVISO] [$papel] Binário de '$provedor' indisponível; pulando etapa."
        rm -f "$tmp_log"
        continue
      fi

      if is_quota_error "$tmp_log" "$rc"; then
        local espera
        espera="$(extrair_segundos_reset "$tmp_log")"
        houve_cota=1
        if [[ -z "$menor_reset" ]] || (( espera < menor_reset )); then
          menor_reset="$espera"
        fi
        log "⚠️ [$papel] $provedor ($modelo) sem cota (reset em ${espera}s). Tentando próxima etapa da cadeia..."
        rm -f "$tmp_log"
        continue
      fi

      rm -f "$tmp_log"
      if (( rc == 0 )); then
        return 0
      fi

      ultimo_rc_erro="$rc"
      log "[AVISO] [$papel] $provedor ($modelo) falhou com código $rc (não é cota). Tentando próxima etapa da cadeia..."
    done

    if (( houve_cota == 0 )); then
      log "[ERRO] [$papel] Todas as etapas da cadeia falharam por motivos que não são cota."
      return "$(( ultimo_rc_erro != 0 ? ultimo_rc_erro : 1 ))"
    fi

    local sleep_total=$(( menor_reset + folga ))
    local hora_retomada
    hora_retomada="$(date -d "+${sleep_total} seconds" '+%H:%M')"
    log "[Aguardando retorno da cota por ${sleep_total}s — retomando às ${hora_retomada}...] (menor reset ${menor_reset}s + ${folga}s de folga)"
    sleep "$sleep_total"
    rodada=$((rodada + 1))
  done
}
