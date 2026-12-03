#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
cd "$ROOT_DIR"

SPECS_DIR="docs/specs"
REQUISITOS_NAME="requisitos.md"
AJUSTES_NAME="ajustes.md"
REQUISITOS_PATH="$SPECS_DIR/$REQUISITOS_NAME"
AJUSTES_PATH="$SPECS_DIR/$AJUSTES_NAME"
ORQUESTRADOR="$SCRIPT_DIR/orquestrador.sh"
BACKLOG_TOOL="$SCRIPT_DIR/gerenciar_backlog.py"

mkdir -p "$ROOT_DIR/logs"
find "$ROOT_DIR/logs" -type f -name "*.log" -mtime +7 -delete 2>/dev/null || true
LOG_FILE="$ROOT_DIR/logs/watch-$(date +%Y%m%d-%H%M%S).log"
exec > >(tee -a "$LOG_FILE") 2>&1

if ! command -v inotifywait >/dev/null 2>&1; then
  echo "[ERRO] 'inotifywait' não está instalado no ambiente." >&2
  echo "Instale o pacote inotify-tools com:" >&2
  echo "  sudo apt-get update && sudo apt-get install -y inotify-tools" >&2
  exit 1
fi

for f in "$REQUISITOS_PATH" "$AJUSTES_PATH" "$ORQUESTRADOR" "$BACKLOG_TOOL"; do
  if [[ ! -f "$f" ]]; then
    echo "[ERRO] Arquivo obrigatório não encontrado: $f" >&2
    exit 1
  fi
done

drenar_eventos_buffered() {
  # Descarta eventos acumulados no pipe durante a execução do orquestrador
  # (evita redisparo imediato por escritas do próprio pipeline em ajustes.md).
  while IFS= read -r -t 0.1 _; do :; done
}

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Monitorando salvamentos em $REQUISITOS_PATH e $AJUSTES_PATH..."
echo "Pressione Ctrl+C para encerrar."

inotifywait -m -e close_write,moved_to --format '%f' "$SPECS_DIR" | while IFS= read -r arquivo; do
  if [[ "$arquivo" == "$REQUISITOS_NAME" ]]; then
    sleep 0.2
    drenar_eventos_buffered
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] Alteração salva em $REQUISITOS_PATH. Disparando ciclo completo ($ORQUESTRADOR)..."
    bash "$ORQUESTRADOR" || echo "[$(date '+%Y-%m-%d %H:%M:%S')] [AVISO] $ORQUESTRADOR retornou código $?." >&2
    drenar_eventos_buffered

  elif [[ "$arquivo" == "$AJUSTES_NAME" ]]; then
    sleep 0.2
    drenar_eventos_buffered

    pendentes="$(python3 "$BACKLOG_TOOL" --ajustes "$AJUSTES_PATH" pending-count 2>/dev/null || echo 0)"
    if [[ ! "$pendentes" =~ ^[0-9]+$ ]] || (( pendentes == 0 )); then
      echo "[$(date '+%Y-%m-%d %H:%M:%S')] Alteração em $AJUSTES_PATH sem tarefas pendentes; ignorando."
      continue
    fi

    if python3 "$BACKLOG_TOOL" --ajustes "$AJUSTES_PATH" untagged-pending >/dev/null 2>&1; then
      echo "[$(date '+%Y-%m-%d %H:%M:%S')] $pendentes tarefa(s) pendente(s) em $AJUSTES_PATH. Disparando ciclo de execução ($ORQUESTRADOR --pular-analista)..."
      bash "$ORQUESTRADOR" --pular-analista || echo "[$(date '+%Y-%m-%d %H:%M:%S')] [AVISO] $ORQUESTRADOR retornou código $?." >&2
    else
      echo "[$(date '+%Y-%m-%d %H:%M:%S')] $pendentes tarefa(s) pendente(s) (incluindo sem tag [BE]/[UX]) em $AJUSTES_PATH. Disparando ciclo completo ($ORQUESTRADOR)..."
      bash "$ORQUESTRADOR" || echo "[$(date '+%Y-%m-%d %H:%M:%S')] [AVISO] $ORQUESTRADOR retornou código $?." >&2
    fi
    drenar_eventos_buffered
  fi
done
