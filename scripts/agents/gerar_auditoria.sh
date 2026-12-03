#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
cd "$ROOT_DIR"

RADIOGRAFIA_SPEC=".agents/protocolos/radiografia.md"
PROMPT_RADIOGRAFIA=".agents/00a-radiografia.md"
RADIOGRAFIA_OUT="docs/gerado/INVENTARIO_INTEGRAL_GAIA_POS_FIX3.md"

AUDITORIA_SPEC=".agents/protocolos/auditoria.md"
REQUISITOS_FILE="docs/specs/requisitos.md"
AUDITORIA_OUT="docs/gerado/auditoria_requisitos_gaia.md"
PROMPT_AUDITORIA=".agents/00b-auditoria.md"

MAX_RODADAS_FASE1=6
MAX_RODADAS_FASE2=6

LOCK_FILE="/tmp/qaleph-gerar-auditoria.lock"
exec 9>"$LOCK_FILE"
if ! flock -n 9; then
  echo "[ERRO] Já existe uma execução de gerar_auditoria.sh em andamento." >&2
  exit 1
fi

mkdir -p "$ROOT_DIR/logs"
find "$ROOT_DIR/logs" -type f -mtime +7 -delete 2>/dev/null || true
LOG_FILE="$ROOT_DIR/logs/auditoria-$(date +%Y%m%d-%H%M%S).log"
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

executar_agente() {
  local prompt_text="$1"
  if [[ -n "${CLAUDE_BIN_RESOLVED:-}" ]]; then
    if "$CLAUDE_BIN_RESOLVED" \
      -p "$prompt_text" \
      --model claude-opus-5-5 \
      --effort high \
      --dangerously-skip-permissions; then
      return 0
    fi
    log "⚠️ Claude Code falhou ou atingiu limite. Tentando fallback para Antigravity..."
  fi

  if [[ -n "${AGY_BIN_RESOLVED:-}" ]]; then
    "$AGY_BIN_RESOLVED" \
      -p "$prompt_text" \
      --model gemini-4-hydrogen \
      --effort high \
      --dangerously-skip-permissions
    return $?
  fi

  log "[ERRO] Nenhum binário de agente ('claude' ou 'agy') disponível para execução."
  return 1
}

CLAUDE_BIN_RESOLVED="$(resolve_claude_bin || true)"
AGY_BIN_RESOLVED="$(resolve_agy_bin || true)"

if [[ -z "$CLAUDE_BIN_RESOLVED" && -z "$AGY_BIN_RESOLVED" ]]; then
  log "[ERRO] Nenhum binário encontrado ('claude' ou 'agy'). Configure CLAUDE_BIN ou AGY_BIN."
  exit 1
fi

for f in "$RADIOGRAFIA_SPEC" "$PROMPT_RADIOGRAFIA" "$AUDITORIA_SPEC" "$REQUISITOS_FILE" "$PROMPT_AUDITORIA"; do
  if [[ ! -f "$f" ]]; then
    log "[ERRO] Arquivo obrigatório não encontrado: $f"
    exit 1
  fi
done

log "=== Iniciando Pipeline Radiografia + Auditoria (Requisitos × GAIA) ==="
log "Log salvo em: $LOG_FILE"

# ---------------------------------------------------------------------------
# Fase 1: Radiografia Técnica -> docs/gerado/INVENTARIO_INTEGRAL_GAIA_POS_FIX3.md
# ---------------------------------------------------------------------------
if [[ -f "$RADIOGRAFIA_OUT" ]] && grep -qE '^### SEÇÃO 8' "$RADIOGRAFIA_OUT"; then
  log "[Fase 1] Radiografia já completa em $RADIOGRAFIA_OUT (contém ### SEÇÃO 8). Pulando geração."
else
  log "[Fase 1] Gerando radiografia técnica em $RADIOGRAFIA_OUT via $PROMPT_RADIOGRAFIA..."
  rodada_f1=1
  while [[ ! -f "$RADIOGRAFIA_OUT" ]] || ! grep -qE '^### SEÇÃO 8' "$RADIOGRAFIA_OUT"; do
    if (( rodada_f1 > MAX_RODADAS_FASE1 )); then
      log "[ERRO] Fase 1 atingiu limite máximo de $MAX_RODADAS_FASE1 rodadas sem concluir ### SEÇÃO 8 em $RADIOGRAFIA_OUT."
      exit 1
    fi
    log "--- [Fase 1 | Rodada $rodada_f1/$MAX_RODADAS_FASE1] Executando Agente 00A ($PROMPT_RADIOGRAFIA) ---"
    executar_agente "$(cat "$PROMPT_RADIOGRAFIA")"
    rodada_f1=$((rodada_f1 + 1))
  done
  log "[Fase 1] Radiografia concluída em $RADIOGRAFIA_OUT."
fi

# ---------------------------------------------------------------------------
# Fase 2: Auditoria Requisitos × Radiografia -> docs/gerado/auditoria_requisitos_gaia.md
# Condição de parada: presença de '### SEÇÃO 5' em docs/gerado/auditoria_requisitos_gaia.md
# ---------------------------------------------------------------------------
if [[ -f "$AUDITORIA_OUT" ]] && grep -qE '^### SEÇÃO 5' "$AUDITORIA_OUT"; then
  log "[Fase 2] Auditoria já completa em $AUDITORIA_OUT (contém ### SEÇÃO 5)."
else
  log "[Fase 2] Executando auditoria incremental (de 2 em 2 seções até ### SEÇÃO 5) em $AUDITORIA_OUT..."
  rodada_f2=1
  while [[ ! -f "$AUDITORIA_OUT" ]] || ! grep -qE '^### SEÇÃO 5' "$AUDITORIA_OUT"; do
    if (( rodada_f2 > MAX_RODADAS_FASE2 )); then
      log "[ERRO] Fase 2 atingiu limite máximo de $MAX_RODADAS_FASE2 rodadas sem concluir ### SEÇÃO 5 em $AUDITORIA_OUT."
      exit 1
    fi
    log "--- [Fase 2 | Rodada $rodada_f2/$MAX_RODADAS_FASE2] Executando Agente 00B ($PROMPT_AUDITORIA) ---"
    executar_agente "$(cat "$PROMPT_AUDITORIA")"
    rodada_f2=$((rodada_f2 + 1))
  done
  log "[Fase 2] Auditoria concluída até ### SEÇÃO 5 em $AUDITORIA_OUT."
fi

log "=== Pipeline finalizado com sucesso ==="
