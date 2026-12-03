#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
cd "$ROOT_DIR"

SPECS_DIR="docs/specs"
REQUISITOS_NAME="requisitos.md"
REQUISITOS_PATH="$SPECS_DIR/$REQUISITOS_NAME"
ORQUESTRADOR="$SCRIPT_DIR/orquestrador.sh"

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

if [[ ! -f "$REQUISITOS_PATH" ]]; then
  echo "[ERRO] Arquivo monitorado não encontrado: $REQUISITOS_PATH" >&2
  exit 1
fi

if [[ ! -x "$ORQUESTRADOR" ]]; then
  echo "[ERRO] Script $ORQUESTRADOR não encontrado ou sem permissão de execução." >&2
  exit 1
fi

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Monitorando salvamentos (close_write) em $REQUISITOS_PATH..."
echo "Pressione Ctrl+C para encerrar."

inotifywait -m -e close_write --format '%f' "$SPECS_DIR" | while read -r arquivo; do
  if [[ "$arquivo" == "$REQUISITOS_NAME" ]]; then
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] Alteração salva em $REQUISITOS_PATH. Disparando $ORQUESTRADOR..."
    "$ORQUESTRADOR" || echo "[$(date '+%Y-%m-%d %H:%M:%S')] [AVISO] $ORQUESTRADOR retornou código $?." >&2
  fi
done
