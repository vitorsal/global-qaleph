#!/usr/bin/env bash
set -euo pipefail

# Script simples de backup do PostgreSQL e dos uploads (executar no host com Docker ativo)
DEST_DIR="${1:-./backups}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
mkdir -p "$DEST_DIR"

echo "==> Gerando dump do PostgreSQL (qaleph_postgres)..."
docker exec qaleph_postgres pg_dump -U "${POSTGRES_USER:-qaleph_user}" "${POSTGRES_DB:-qaleph_global}" \
  | gzip > "$DEST_DIR/pg_${TIMESTAMP}.sql.gz"

echo "==> Empacotando volume de uploads (qaleph_uploads_data)..."
if docker ps --format '{{.Names}}' | grep -qx qaleph_app; then
  docker exec qaleph_app tar -czf - --exclude='.backup_estado' -C /app uploads \
    > "$DEST_DIR/uploads_${TIMESTAMP}.tar.gz"
else
  docker run --rm -v qaleph_uploads_data:/app/uploads:ro alpine \
    tar -czf - --exclude='.backup_estado' -C /app uploads \
    > "$DEST_DIR/uploads_${TIMESTAMP}.tar.gz"
fi

echo "Backup concluído em $DEST_DIR:"
ls -lh "$DEST_DIR/pg_${TIMESTAMP}.sql.gz" "$DEST_DIR/uploads_${TIMESTAMP}.tar.gz"
