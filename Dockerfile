# ==============================================================================
# Estágio 1: Builder - Compila dependências e prepara os pacotes Python
# ==============================================================================
FROM python:3.12-slim AS builder

WORKDIR /build

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    curl \
    && rm -rf /var/lib/apt/lists/* \
    && pip install --no-cache-dir --upgrade pip

COPY requirements.txt .
RUN pip install --no-cache-dir --user -r requirements.txt

# ==============================================================================
# Estágio 2: Imagem Final de Execução
# ==============================================================================
FROM python:3.12-slim AS runner

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PATH="/home/appuser/.local/bin:$PATH" \
    PYTHONPATH="/app:/app/app"

# Instala apenas as bibliotecas de runtime necessárias
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq5 \
    curl \
    && rm -rf /var/lib/apt/lists/* \
    && pip install --no-cache-dir --upgrade pip

# Cria usuário não-root com permissões adequadas
RUN useradd -m -u 1000 -s /bin/bash appuser

WORKDIR /app

# Copia pacotes compilados no estágio de builder
COPY --from=builder /root/.local /home/appuser/.local

# Cria pastas para uploads locais e logs com permissões do appuser
RUN mkdir -p /app/uploads /app/logs && chown -R appuser:appuser /app

# Copia o código-fonte
COPY --chown=appuser:appuser requirements.txt /app/requirements.txt
COPY --chown=appuser:appuser pyproject.toml /app/pyproject.toml
COPY --chown=appuser:appuser app /app/app
COPY --chown=appuser:appuser tests /app/tests
COPY --chown=appuser:appuser public /app/public

USER appuser

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:8000/health || exit 1

# Inicializa o servidor FastAPI com agendador de coletores embutido
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
