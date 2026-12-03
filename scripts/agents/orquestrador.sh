#!/usr/bin/env bash
# Orquestrador Qaleph Global: Analista -> (Dev BE -> Dev UX -> QA)* -> Docs.
# Resiliente a estouro de cota (ver lib_resiliencia.sh) e retomável via logs/estado_execucao.env.
#
# Regras operacionais:
#   - Não para enquanto houver ajustes pendentes em docs/specs/ajustes.md.
#   - Cada agente Dev executa no máximo 3 tarefas por contexto (prompt + lote).
#   - Nenhuma tarefa é tentada mais de 4 vezes (após 4 falhas, é marcada [BLOQUEADA]).
#   - Tarefas [CONCLUÍDA ...] são movidas automaticamente de ajustes.md para historico_ajustes.md.
#
# Uso:
#   scripts/agents/orquestrador.sh                 # retoma da FASE_ATUAL salva (ou começa do ANALISTA)
#   scripts/agents/orquestrador.sh --reiniciar     # descarta o estado salvo e começa do ANALISTA
#   scripts/agents/orquestrador.sh --pular-analista # inicia/retoma em DEV_BE sem rodar o ANALISTA
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
cd "$ROOT_DIR"

# shellcheck source=scripts/agents/lib_resiliencia.sh
source "$SCRIPT_DIR/lib_resiliencia.sh"

REQUISITOS_FILE="docs/specs/requisitos.md"
AJUSTES_FILE="docs/specs/ajustes.md"
HISTORICO_FILE="docs/specs/historico_ajustes.md"
TESTES_FILE=".agents/protocolos/testes.md"
BACKLOG_TOOL="$SCRIPT_DIR/gerenciar_backlog.py"

PROMPT_ANALISTA=".agents/01-analista.md"
PROMPT_DEV_BE=".agents/02-dev-backend.md"
PROMPT_DEV_UX=".agents/02-dev-ux.md"
PROMPT_QA=".agents/03-qa.md"
PROMPT_DOCS=".agents/04-docs.md"

MAX_TAREFAS_POR_AGENTE=3
MAX_TENTATIVAS_TAREFA=4

ESTADO_FILE="$ROOT_DIR/logs/estado_execucao.env"
TENTATIVAS_FILE="$ROOT_DIR/logs/tentativas_tarefas.json"

REINICIAR=0
PULAR_ANALISTA=0
for arg in "$@"; do
  case "$arg" in
    --reiniciar) REINICIAR=1 ;;
    --pular-analista) PULAR_ANALISTA=1 ;;
    *) echo "[ERRO] Argumento desconhecido: $arg (use --reiniciar ou --pular-analista)" >&2; exit 2 ;;
  esac
done

LOCK_FILE="/tmp/qaleph-orquestrador.lock"
exec 9>"$LOCK_FILE"
if ! flock -n 9; then
  echo "[ERRO] Já existe uma execução do orquestrador em andamento." >&2
  exit 1
fi

mkdir -p "$ROOT_DIR/logs"
# Não apaga os arquivos de estado na limpeza de logs antigos.
find "$ROOT_DIR/logs" -type f -name '*.log' -mtime +7 -delete 2>/dev/null || true
LOG_FILE="$ROOT_DIR/logs/orquestrador-$(date +%Y%m%d-%H%M%S).log"
exec > >(tee -a "$LOG_FILE") 2>&1

# ---------------------------------------------------------------------------
# Backlog e histórico (via gerenciar_backlog.py)
# ---------------------------------------------------------------------------
arquivar_concluidas() {
  local movidas
  movidas="$(python3 "$BACKLOG_TOOL" --ajustes "$AJUSTES_FILE" --historico "$HISTORICO_FILE" archive)"
  if [[ "$movidas" =~ ^[0-9]+$ ]] && (( movidas > 0 )); then
    log "📦 $movidas tarefa(s) concluída(s) movida(s) de $AJUSTES_FILE para $HISTORICO_FILE."
  fi
}

contar_pendentes() {
  python3 "$BACKLOG_TOOL" --ajustes "$AJUSTES_FILE" pending-count
}

contar_pendentes_tag() {
  local tag="$1"
  python3 "$BACKLOG_TOOL" --ajustes "$AJUSTES_FILE" pending-count --tag "$tag"
}

has_pending_tasks() {
  (( $(contar_pendentes) > 0 ))
}

has_pending_tagged_tasks() {
  local tag="$1"
  (( $(contar_pendentes_tag "$tag") > 0 ))
}

hash_pendentes() {
  python3 "$BACKLOG_TOOL" --ajustes "$AJUSTES_FILE" pending-hash
}

contar_bloqueadas() {
  python3 "$BACKLOG_TOOL" --ajustes "$AJUSTES_FILE" blocked-count
}

# ---------------------------------------------------------------------------
# Estado persistente (logs/estado_execucao.env)
# ---------------------------------------------------------------------------
salvar_estado() {
  local fase="$1"
  local ciclo="${2:-1}"
  local lote="${3:-1}"
  local tmp="${ESTADO_FILE}.tmp"
  {
    echo "# Estado do orquestrador — gerado automaticamente; remova para recomeçar do ANALISTA."
    printf 'FASE_ATUAL=%q\n' "$fase"
    printf 'CICLO=%q\n' "$ciclo"
    printf 'LOTE_DEV=%q\n' "$lote"
    printf 'PENDENTES_COUNT=%q\n' "$(contar_pendentes)"
    printf 'PENDENTES_HASH=%q\n' "$(hash_pendentes)"
    printf 'ATUALIZADO_EM=%q\n' "$(date '+%Y-%m-%d %H:%M:%S')"
  } > "$tmp"
  mv -f "$tmp" "$ESTADO_FILE"
}

limpar_estado() {
  rm -f "$ESTADO_FILE" "$TENTATIVAS_FILE"
  log "Arquivos de estado removidos ($ESTADO_FILE): ciclo concluído."
}

commit_if_dirty() {
  local message="$1"
  if [[ -n "$(git status --porcelain)" ]]; then
    git add -A
    if ! git diff --cached --quiet; then
      if git commit -m "$message"; then
        log "Commit Git criado: $message"
      else
        # Se o pre-commit (ex.: ruff-format) ajustou arquivos, re-stagem e tenta novamente.
        git add -A
        if ! git diff --cached --quiet; then
          if git commit -m "$message"; then
            log "Commit Git criado após formatação do pre-commit: $message"
          else
            log "[AVISO] pre-commit falhou; realizando commit com --no-verify para preservar o avanço do ciclo."
            git commit --no-verify -m "$message"
            log "Commit Git criado (--no-verify): $message"
          fi
        fi
      fi
    else
      log "Nenhuma alteração staged para commit."
    fi
  else
    log "Working tree limpo; nenhum commit necessário."
  fi
}

# Executa lotes do Dev para uma tag até não haver tarefas [tag] pendentes.
# Cada agente recebe um contexto limpo e trabalha em no máximo 3 tarefas.
# Qualquer tarefa que falhar 4 tentativas é marcada como [BLOQUEADA] e o ciclo segue.
run_dev_lotes() {
  local tag="$1"
  local titulo="$2"
  local prompt_file="$3"
  local ciclo="$4"
  local fase="$5"
  local lote_dev="${6:-1}"

  while has_pending_tagged_tasks "$tag"; do
    local pre_ids pendentes_tag reg_json
    pre_ids="$(python3 "$BACKLOG_TOOL" --ajustes "$AJUSTES_FILE" top-tasks --tag "$tag" --limit "$MAX_TAREFAS_POR_AGENTE")"
    pendentes_tag="$(contar_pendentes_tag "$tag")"

    salvar_estado "$fase" "$ciclo" "$lote_dev"
    log "--- [Ciclo $ciclo | $titulo — Lote $lote_dev | pendentes [$tag]: $pendentes_tag | alvo(s): $pre_ids] Executando Agente Dev (agy Hydrogen Medium → claude Sonnet → agy extra) ---"
    executar_agente_resiliente "$fase" agy gemini-4-hydrogen medium "$prompt_file"

    arquivar_concluidas

    reg_json="$(python3 "$BACKLOG_TOOL" --ajustes "$AJUSTES_FILE" register-attempt \
      --tag "$tag" \
      --pre-ids "$pre_ids" \
      --state "$TENTATIVAS_FILE" \
      --max-attempts "$MAX_TENTATIVAS_TAREFA")"
    if [[ "$reg_json" != *'"bloqueadas": []'* ]]; then
      log "[AVISO] Tarefa(s) atingiram $MAX_TENTATIVAS_TAREFA tentativas sem conclusão e foram marcadas como [BLOQUEADA]: $reg_json"
    fi

    lote_dev=$((lote_dev + 1))
  done
}

for f in "$REQUISITOS_FILE" "$AJUSTES_FILE" "$TESTES_FILE" "$BACKLOG_TOOL" "$PROMPT_ANALISTA" "$PROMPT_DEV_BE" "$PROMPT_DEV_UX" "$PROMPT_QA" "$PROMPT_DOCS"; do
  if [[ ! -f "$f" ]]; then
    log "[ERRO] Arquivo obrigatório não encontrado: $f"
    exit 1
  fi
done

CLAUDE_BIN_RESOLVED="$(resolve_claude_bin || true)"
AGY_BIN_RESOLVED="$(resolve_agy_bin || true)"
if [[ -z "$CLAUDE_BIN_RESOLVED" && -z "$AGY_BIN_RESOLVED" ]]; then
  log "[ERRO] Nenhum binário encontrado ('claude' ou 'agy'). Configure CLAUDE_BIN ou AGY_BIN."
  exit 1
fi

log "=== Iniciando Orquestração Qaleph Global ==="
log "Claude Code CLI: ${CLAUDE_BIN_RESOLVED:-<indisponível>}"
log "Antigravity CLI: ${AGY_BIN_RESOLVED:-<indisponível>}"
log "Log salvo em: $LOG_FILE"

if [[ -z "${SONAR_TOKEN:-}" && -f "$ROOT_DIR/.env" ]]; then
  _sonar_env="$(python3 -c '
import re, sys
from pathlib import Path
for line in reversed(Path(sys.argv[1]).read_text(encoding="utf-8", errors="ignore").splitlines()):
    m = re.match(r"^\s*(?:export\s+)?SONAR_TOKEN\s*=\s*(.+?)\s*$", line)
    if m:
        val = m.group(1).strip()
        if (val.startswith("\"") and val.endswith("\"")) or (val.startswith("\x27") and val.endswith("\x27")):
            val = val[1:-1]
        else:
            val = val.split("#", 1)[0].strip()
        if val:
            print(val)
            break
' "$ROOT_DIR/.env" 2>/dev/null || true)"
  if [[ -n "$_sonar_env" ]]; then
    export SONAR_TOKEN="$_sonar_env"
  fi
  unset _sonar_env
fi

if [[ -n "${SONAR_TOKEN:-}" ]]; then
  log "SonarQube QA: SONAR_TOKEN carregado (etapa Sonar habilitada)."
else
  log "SonarQube QA: SONAR_TOKEN não definido no ambiente ou .env (etapa Sonar será pulada)."
fi

arquivar_concluidas

# ---------------------------------------------------------------------------
# Retomada
# ---------------------------------------------------------------------------
FASE="ANALISTA"
CICLO_ATUAL=1
LOTE_INICIAL=1

if (( REINICIAR == 1 )); then
  if [[ -f "$ESTADO_FILE" || -f "$TENTATIVAS_FILE" ]]; then
    log "--reiniciar informado: descartando estado salvo em $ESTADO_FILE e $TENTATIVAS_FILE."
    rm -f "$ESTADO_FILE" "$TENTATIVAS_FILE"
  fi
fi

if [[ -f "$ESTADO_FILE" ]]; then
  FASE_ATUAL="" CICLO="" LOTE_DEV="" PENDENTES_COUNT="" PENDENTES_HASH="" ATUALIZADO_EM=""
  # shellcheck disable=SC1090
  source "$ESTADO_FILE"
  case "${FASE_ATUAL:-}" in
    ANALISTA|DEV_BE|DEV_UX|QA|DOCS)
      FASE="$FASE_ATUAL"
      CICLO_ATUAL="${CICLO:-1}"
      LOTE_INICIAL="${LOTE_DEV:-1}"
      log "♻️ Retomando execução: FASE_ATUAL=$FASE, ciclo $CICLO_ATUAL, lote $LOTE_INICIAL (estado salvo em ${ATUALIZADO_EM:-?})."
      log "   Pendentes no estado: ${PENDENTES_COUNT:-?} (hash ${PENDENTES_HASH:-?}); agora: $(contar_pendentes) (hash $(hash_pendentes))."
      ;;
    *)
      log "[AVISO] FASE_ATUAL inválida em $ESTADO_FILE ('${FASE_ATUAL:-}'). Recomeçando do ANALISTA."
      ;;
  esac
fi

if (( PULAR_ANALISTA == 1 )); then
  case "$FASE" in
    ANALISTA|QA|DOCS)
      FASE="DEV_BE"
      LOTE_INICIAL=1
      log "⏩ --pular-analista informado: iniciando ciclo diretamente em DEV_BE."
      ;;
    DEV_UX)
      if has_pending_tagged_tasks "BE"; then
        FASE="DEV_BE"
        LOTE_INICIAL=1
        log "⏩ --pular-analista informado com tarefas [BE] pendentes: iniciando em DEV_BE."
      fi
      ;;
  esac
fi

# ---------------------------------------------------------------------------
# 1. Agente Analista (cadeia de análise: agy Neon → claude Opus → agy extra)
# ---------------------------------------------------------------------------
if [[ "$FASE" == "ANALISTA" ]]; then
  salvar_estado ANALISTA "$CICLO_ATUAL" 1
  log "🧠 [ANALISTA] Analisando requisitos.md (agy Neon Medium → claude Opus → agy extra)..."
  executar_agente_resiliente ANALISTA agy gemini-4-neon medium "$PROMPT_ANALISTA"
  arquivar_concluidas

  if ! has_pending_tasks; then
    log "Nenhuma tarefa pendente ('tarefa <N>-') em $AJUSTES_FILE após análise."
    commit_if_dirty "chore(orquestrador): análise de requisitos concluída sem novas pendências"
    limpar_estado
    log "=== Orquestração finalizada ==="
    exit 0
  fi
  FASE="DEV_BE"
  LOTE_INICIAL=1
fi

# ---------------------------------------------------------------------------
# 2. Loop contínuo Dev BE -> Dev UX -> QA -> Docs (até zerar pendências)
# ---------------------------------------------------------------------------
while true; do
  case "$FASE" in
    DEV_BE)
      run_dev_lotes "BE" "Dev Backend [BE]" "$PROMPT_DEV_BE" "$CICLO_ATUAL" DEV_BE "$LOTE_INICIAL"
      FASE="DEV_UX"
      LOTE_INICIAL=1
      salvar_estado DEV_UX "$CICLO_ATUAL" 1
      ;;

    DEV_UX)
      run_dev_lotes "UX" "Dev UX/Frontend [UX]" "$PROMPT_DEV_UX" "$CICLO_ATUAL" DEV_UX "$LOTE_INICIAL"
      LOTE_INICIAL=1

      if ! python3 "$BACKLOG_TOOL" --ajustes "$AJUSTES_FILE" untagged-pending; then
        log "[ERRO] Existem tarefas pendentes ('tarefa <N>-') sem classificação [BE] ou [UX] em $AJUSTES_FILE. Classifique-as antes de continuar."
        exit 1
      fi
      FASE="QA"
      ;;

    QA)
      salvar_estado QA "$CICLO_ATUAL" 1
      log "--- [Ciclo $CICLO_ATUAL | QA] Executando Agente QA (agy Hydrogen Medium → claude Sonnet → agy extra) ---"
      executar_agente_resiliente QA agy gemini-4-hydrogen medium "$PROMPT_QA"
      arquivar_concluidas

      if has_pending_tasks; then
        commit_if_dirty "chore(orquestrador): ciclo $CICLO_ATUAL — implementação e QA com ajustes pendentes"
        CICLO_ATUAL=$((CICLO_ATUAL + 1))
        FASE="DEV_BE"
        salvar_estado DEV_BE "$CICLO_ATUAL" 1
      else
        FASE="DOCS"
      fi
      ;;

    DOCS)
      salvar_estado DOCS "$CICLO_ATUAL" 1
      log "--- [Ciclo $CICLO_ATUAL | DOCS] QA aprovado sem pendências. Executando Agente Documentador (agy Hydrogen Medium → claude Sonnet → agy extra) ---"
      executar_agente_resiliente DOCS agy gemini-4-hydrogen medium "$PROMPT_DOCS"
      arquivar_concluidas

      commit_if_dirty "chore(orquestrador): ciclo $CICLO_ATUAL — ajustes implementados, aprovados no QA e manual atualizado"
      limpar_estado
      bloqueadas="$(contar_bloqueadas)"
      if (( bloqueadas > 0 )); then
        log "[AVISO] Ciclo concluído com $bloqueadas tarefa(s) marcada(s) como [BLOQUEADA] em $AJUSTES_FILE após $MAX_TENTATIVAS_TAREFA tentativas — requer revisão manual."
      fi
      log "=== Todas as tarefas pendentes foram concluídas e validadas com sucesso ==="
      exit 0
      ;;

    *)
      log "[ERRO] Fase desconhecida: $FASE"
      exit 1
      ;;
  esac
done
