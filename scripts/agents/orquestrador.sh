#!/usr/bin/env bash
# Orquestrador Qaleph Global: Analista -> (Dev BE -> Dev UX -> QA)* -> Docs.
# Resiliente a estouro de cota (ver lib_resiliencia.sh) e retomável via logs/estado_execucao.env.
#
# Uso:
#   scripts/agents/orquestrador.sh              # retoma da FASE_ATUAL salva (ou começa do ANALISTA)
#   scripts/agents/orquestrador.sh --reiniciar  # descarta o estado salvo e começa do ANALISTA
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
cd "$ROOT_DIR"

# shellcheck source=scripts/agents/lib_resiliencia.sh
source "$SCRIPT_DIR/lib_resiliencia.sh"

REQUISITOS_FILE="docs/specs/requisitos.md"
AJUSTES_FILE="docs/specs/ajustes.md"
TESTES_FILE=".agents/protocolos/testes.md"

PROMPT_ANALISTA=".agents/01-analista.md"
PROMPT_DEV_BE=".agents/02-dev-backend.md"
PROMPT_DEV_UX=".agents/02-dev-ux.md"
PROMPT_QA=".agents/03-qa.md"
PROMPT_DOCS=".agents/04-docs.md"

MAX_TENTATIVAS=4
MAX_LOTES_DEV=10

ESTADO_FILE="$ROOT_DIR/logs/estado_execucao.env"

REINICIAR=0
for arg in "$@"; do
  case "$arg" in
    --reiniciar) REINICIAR=1 ;;
    *) echo "[ERRO] Argumento desconhecido: $arg (use --reiniciar)" >&2; exit 2 ;;
  esac
done

LOCK_FILE="/tmp/qaleph-orquestrador.lock"
exec 9>"$LOCK_FILE"
if ! flock -n 9; then
  echo "[ERRO] Já existe uma execução do orquestrador em andamento." >&2
  exit 1
fi

mkdir -p "$ROOT_DIR/logs"
# Não apaga o arquivo de estado na limpeza de logs antigos.
find "$ROOT_DIR/logs" -type f -name '*.log' -mtime +7 -delete 2>/dev/null || true
LOG_FILE="$ROOT_DIR/logs/orquestrador-$(date +%Y%m%d-%H%M%S).log"
exec > >(tee -a "$LOG_FILE") 2>&1

# ---------------------------------------------------------------------------
# Tarefas pendentes em ajustes.md
# ---------------------------------------------------------------------------
listar_tarefas_pendentes() {
  grep -E '^tarefa [0-9]+-' "$AJUSTES_FILE" | grep -v '\[CONCLUÍDA' || true
}

has_pending_tasks() {
  [[ -n "$(listar_tarefas_pendentes)" ]]
}

has_pending_tagged_tasks() {
  local tag="$1"
  listar_tarefas_pendentes | grep -qE "^tarefa [0-9]+-[[:space:]]*\[$tag\]"
}

contar_pendentes() {
  local saida
  saida="$(listar_tarefas_pendentes)"
  if [[ -z "$saida" ]]; then
    echo 0
  else
    printf '%s\n' "$saida" | wc -l | tr -d ' '
  fi
}

hash_pendentes() {
  listar_tarefas_pendentes | sha256sum | cut -c1-16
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
  rm -f "$ESTADO_FILE"
  log "Arquivo de estado removido ($ESTADO_FILE): ciclo concluído."
}

commit_if_dirty() {
  local message="$1"
  if [[ -n "$(git status --porcelain)" ]]; then
    git add -A
    if ! git diff --cached --quiet; then
      git commit -m "$message"
      log "Commit Git criado: $message"
    else
      log "Nenhuma alteração staged para commit."
    fi
  else
    log "Working tree limpo; nenhum commit necessário."
  fi
}

# Executa lotes do Dev para uma tag até não haver tarefas [tag] pendentes.
# Cada lote relê ajustes.md, então a retomada continua exatamente nas tarefas não concluídas.
run_dev_lotes() {
  local tag="$1"
  local titulo="$2"
  local prompt_file="$3"
  local ciclo="$4"
  local fase="$5"
  local lote_dev="${6:-1}"

  while has_pending_tagged_tasks "$tag"; do
    if (( lote_dev > MAX_LOTES_DEV )); then
      log "[ERRO] Limite de segurança do Dev [$tag] atingido (MAX_LOTES_DEV=$MAX_LOTES_DEV) no ciclo $ciclo. Ainda há tarefas [$tag] pendentes em $AJUSTES_FILE."
      # Mantém a fase, mas zera o contador para a próxima execução manual.
      salvar_estado "$fase" "$ciclo" 1
      commit_if_dirty "chore(orquestrador): progresso parcial [$tag] no ciclo $ciclo (limite MAX_LOTES_DEV=$MAX_LOTES_DEV)"
      exit 1
    fi

    salvar_estado "$fase" "$ciclo" "$lote_dev"
    log "--- [Ciclo $ciclo | $titulo — Lote $lote_dev/$MAX_LOTES_DEV] Executando Agente Dev (agy Hydrogen Medium → claude Sonnet → agy extra) — pendentes: $(contar_pendentes) ---"
    executar_agente_resiliente "$fase" agy gemini-4-hydrogen medium "$prompt_file"

    lote_dev=$((lote_dev + 1))
  done
}

for f in "$REQUISITOS_FILE" "$AJUSTES_FILE" "$TESTES_FILE" "$PROMPT_ANALISTA" "$PROMPT_DEV_BE" "$PROMPT_DEV_UX" "$PROMPT_QA" "$PROMPT_DOCS"; do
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

# ---------------------------------------------------------------------------
# Retomada
# ---------------------------------------------------------------------------
FASE="ANALISTA"
CICLO_ATUAL=1
LOTE_INICIAL=1

if (( REINICIAR == 1 )) && [[ -f "$ESTADO_FILE" ]]; then
  log "--reiniciar informado: descartando estado salvo em $ESTADO_FILE."
  rm -f "$ESTADO_FILE"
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

# ---------------------------------------------------------------------------
# 1. Agente Analista (cadeia de análise: agy Neon → claude Opus → agy extra)
# ---------------------------------------------------------------------------
if [[ "$FASE" == "ANALISTA" ]]; then
  salvar_estado ANALISTA "$CICLO_ATUAL" 1
  log "🧠 [ANALISTA] Analisando requisitos.md (agy Neon Medium → claude Opus → agy extra)..."
  executar_agente_resiliente ANALISTA agy gemini-4-neon medium "$PROMPT_ANALISTA"

  if ! has_pending_tasks; then
    log "Nenhuma tarefa pendente ('tarefa <N>-' sem [CONCLUÍDA]) em $AJUSTES_FILE após análise."
    commit_if_dirty "chore(orquestrador): análise de requisitos concluída sem novas pendências"
    limpar_estado
    log "=== Orquestração finalizada ==="
    exit 0
  fi
  FASE="DEV_BE"
  LOTE_INICIAL=1
fi

# ---------------------------------------------------------------------------
# 2. Loop Dev BE -> Dev UX -> QA (cadeia de execução: agy Hydrogen → claude Sonnet → agy extra) -> Docs
# ---------------------------------------------------------------------------
ciclos_nesta_execucao=1

while true; do
  case "$FASE" in
    DEV_BE)
      if (( ciclos_nesta_execucao > MAX_TENTATIVAS )); then
        log "[AVISO] Limite de segurança atingido (MAX_TENTATIVAS=$MAX_TENTATIVAS ciclos nesta execução). Ainda há tarefas pendentes em $AJUSTES_FILE."
        salvar_estado DEV_BE "$CICLO_ATUAL" 1
        commit_if_dirty "chore(orquestrador): progresso parcial até o limite de $MAX_TENTATIVAS ciclos"
        exit 1
      fi
      run_dev_lotes "BE" "Dev Backend [BE]" "$PROMPT_DEV_BE" "$CICLO_ATUAL" DEV_BE "$LOTE_INICIAL"
      FASE="DEV_UX"
      LOTE_INICIAL=1
      salvar_estado DEV_UX "$CICLO_ATUAL" 1
      ;;

    DEV_UX)
      run_dev_lotes "UX" "Dev UX/Frontend [UX]" "$PROMPT_DEV_UX" "$CICLO_ATUAL" DEV_UX "$LOTE_INICIAL"
      LOTE_INICIAL=1

      if listar_tarefas_pendentes | grep -qvE '^tarefa [0-9]+-[[:space:]]*\[(BE|UX)\]'; then
        log "[ERRO] Existem tarefas pendentes ('tarefa <N>-') sem classificação [BE] ou [UX] em $AJUSTES_FILE. Classifique-as antes de continuar."
        exit 1
      fi
      FASE="QA"
      ;;

    QA)
      salvar_estado QA "$CICLO_ATUAL" 1
      log "--- [Ciclo $CICLO_ATUAL | QA] Executando Agente QA (agy Hydrogen Medium → claude Sonnet → agy extra) ---"
      executar_agente_resiliente QA agy gemini-4-hydrogen medium "$PROMPT_QA"

      if has_pending_tasks; then
        commit_if_dirty "chore(orquestrador): ciclo $CICLO_ATUAL — implementação e QA com ajustes pendentes"
        CICLO_ATUAL=$((CICLO_ATUAL + 1))
        ciclos_nesta_execucao=$((ciclos_nesta_execucao + 1))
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

      commit_if_dirty "chore(orquestrador): ciclo $CICLO_ATUAL — ajustes implementados, aprovados no QA e manual atualizado"
      limpar_estado
      log "=== Todas as tarefas pendentes foram concluídas e validadas com sucesso ==="
      exit 0
      ;;

    *)
      log "[ERRO] Fase desconhecida: $FASE"
      exit 1
      ;;
  esac
done
