#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
cd "$ROOT_DIR"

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

LOCK_FILE="/tmp/qaleph-orquestrador.lock"
exec 9>"$LOCK_FILE"
if ! flock -n 9; then
  echo "[ERRO] Já existe uma execução do orquestrador em andamento." >&2
  exit 1
fi

mkdir -p "$ROOT_DIR/logs"
find "$ROOT_DIR/logs" -type f -mtime +7 -delete 2>/dev/null || true
LOG_FILE="$ROOT_DIR/logs/orquestrador-$(date +%Y%m%d-%H%M%S).log"
exec > >(tee -a "$LOG_FILE") 2>&1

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

has_pending_tasks() {
  grep -E '^tarefa [0-9]+-' "$AJUSTES_FILE" | grep -qv '\[CONCLUÍDA'
}

has_pending_tagged_tasks() {
  local tag="$1"
  grep -E "^tarefa [0-9]+-[[:space:]]*\[$tag\]" "$AJUSTES_FILE" | grep -qv '\[CONCLUÍDA'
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

run_dev_lotes() {
  local tag="$1"
  local titulo="$2"
  local prompt_file="$3"
  local ciclo="$4"
  local lote_dev=1

  while has_pending_tagged_tasks "$tag"; do
    if (( lote_dev > MAX_LOTES_DEV )); then
      log "[ERRO] Limite de segurança do Dev [$tag] atingido (MAX_LOTES_DEV=$MAX_LOTES_DEV) no ciclo $ciclo. Ainda há tarefas [$tag] pendentes em $AJUSTES_FILE."
      commit_if_dirty "chore(orquestrador): progresso parcial [$tag] no ciclo $ciclo (limite MAX_LOTES_DEV=$MAX_LOTES_DEV)"
      exit 1
    fi

    log "--- [Ciclo $ciclo/$MAX_TENTATIVAS | $titulo — Lote $lote_dev/$MAX_LOTES_DEV] Executando Agente Dev (Hydrogen High) ---"
    "$AGY_BIN" \
      -p "$(cat "$prompt_file")" \
      --model gemini-4-hydrogen \
      --effort high \
      --dangerously-skip-permissions

    lote_dev=$((lote_dev + 1))
  done
}

for f in "$REQUISITOS_FILE" "$AJUSTES_FILE" "$TESTES_FILE" "$PROMPT_ANALISTA" "$PROMPT_DEV_BE" "$PROMPT_DEV_UX" "$PROMPT_QA" "$PROMPT_DOCS"; do
  if [[ ! -f "$f" ]]; then
    log "[ERRO] Arquivo obrigatório não encontrado: $f"
    exit 1
  fi
done

CLAUDE_BIN="$(resolve_claude_bin)" || {
  log "[ERRO] Binário 'claude' não encontrado no PATH nem em ~/.vscode-server/extensions/anthropic.claude-code-*/resources/native-binary/claude."
  exit 1
}

AGY_BIN="$(resolve_agy_bin)" || {
  log "[ERRO] Binário 'agy' (Antigravity CLI) não encontrado no PATH nem em ~/.gemini/bin/agy."
  exit 1
}

log "=== Iniciando Orquestração Qaleph Global ==="
log "Claude Code CLI: $CLAUDE_BIN"
log "Antigravity CLI: $AGY_BIN"
log "Log salvo em: $LOG_FILE"

# 1. Agente Analista (Claude Code — Opus 5.5 High, com fallback para Antigravity — Neon High)
log "🧠 [1/3] Analisando requisitos.md (Claude Opus 5.5 High)..."
if ! "$CLAUDE_BIN" \
  -p "$(cat "$PROMPT_ANALISTA")" \
  --model claude-opus-5-5 \
  --effort high \
  --dangerously-skip-permissions; then

  log "⚠️ Claude Code atingiu limite de tokens ou falhou. Acionando fallback: Antigravity (Neon High)..."

  "$AGY_BIN" \
    -p "$(cat "$PROMPT_ANALISTA")" \
    --model gemini-4-neon-high \
    --dangerously-skip-permissions
fi

if ! has_pending_tasks; then
  log "Nenhuma tarefa pendente ('tarefa <N>-' sem [CONCLUÍDA]) em $AJUSTES_FILE após análise."
  commit_if_dirty "chore(orquestrador): análise de requisitos concluída sem novas pendências"
  log "=== Orquestração finalizada ==="
  exit 0
fi

# 2. Loop Dev + QA (Antigravity CLI — Gemini 4 Hydrogen High)
tentativa=1
while has_pending_tasks; do
  if (( tentativa > MAX_TENTATIVAS )); then
    log "[AVISO] Limite de segurança atingido (MAX_TENTATIVAS=$MAX_TENTATIVAS). Ainda há tarefas pendentes em $AJUSTES_FILE."
    commit_if_dirty "chore(orquestrador): progresso parcial até o limite de $MAX_TENTATIVAS tentativas"
    exit 1
  fi

  # 1) Loop Backend ([BE]) e 2) Loop UX/Design ([UX]) em lotes de 2-3 tarefas
  run_dev_lotes "BE" "Dev Backend [BE]" "$PROMPT_DEV_BE" "$tentativa"
  run_dev_lotes "UX" "Dev UX/Frontend [UX]" "$PROMPT_DEV_UX" "$tentativa"

  if grep -E '^tarefa [0-9]+-' "$AJUSTES_FILE" | grep -v '\[CONCLUÍDA' | grep -qvE '^tarefa [0-9]+-[[:space:]]*\[(BE|UX)\]'; then
    log "[ERRO] Existem tarefas pendentes ('tarefa <N>-') sem classificação [BE] ou [UX] em $AJUSTES_FILE. Classifique-as antes de continuar."
    exit 1
  fi

  log "--- [Ciclo $tentativa/$MAX_TENTATIVAS] Executando Agente QA (Hydrogen High) ---"
  "$AGY_BIN" \
    -p "$(cat "$PROMPT_QA")" \
    --model gemini-4-hydrogen \
    --effort high \
    --dangerously-skip-permissions

  if has_pending_tasks; then
    commit_if_dirty "chore(orquestrador): ciclo $tentativa — implementação e QA com ajustes pendentes"
  else
    log "--- [Ciclo $tentativa/$MAX_TENTATIVAS] QA aprovado sem pendências. Executando Agente Documentador (Hydrogen High) ---"
    "$AGY_BIN" \
      -p "$(cat "$PROMPT_DOCS")" \
      --model gemini-4-hydrogen \
      --effort high \
      --dangerously-skip-permissions

    commit_if_dirty "chore(orquestrador): ciclo $tentativa — ajustes implementados, aprovados no QA e manual atualizado"
  fi

  tentativa=$((tentativa + 1))
done

log "=== Todas as tarefas pendentes foram concluídas e validadas com sucesso ==="
