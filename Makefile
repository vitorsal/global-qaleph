# ==============================================================================
# Makefile — QAleph Global: Qualidade, Segurança e Testes
# ==============================================================================

.PHONY: help install lint format test coverage migrate migrate-status snyk-auth snyk-deps snyk-container snyk-scan e2e

help:
	@echo "Comandos disponíveis:"
	@echo "  make lint            - Executa análise estática com Ruff"
	@echo "  make format          - Formata código com Ruff (compatível Black/isort)"
	@echo "  make test            - Executa suíte de testes com Pytest"
	@echo "  make coverage        - Executa testes e gera coverage.xml (SonarQube)"
	@echo "  make migrate         - Executa migrações pendentes no banco via Alembic"
	@echo "  make migrate-status  - Exibe revisão atual do banco via Alembic"
	@echo "  make snyk-auth       - Autentica CLI do Snyk"
	@echo "  make snyk-deps       - Varredura de vulnerabilidades em dependências Python"
	@echo "  make snyk-container  - Varredura de vulnerabilidades na imagem Docker"
	@echo "  make snyk-scan       - Executa varredura completa (dependências + container)"
	@echo "  make e2e             - Executa testes End-to-End com Playwright"

# ── Análise Estática e Qualidade (Ruff & Pytest) ──────────────────────────────
lint:
	docker compose exec app ruff check app/

format:
	docker compose exec app ruff format app/

test:
	docker compose exec app pytest tests/unit/ -v

coverage:
	docker compose exec app pytest --cov=app --cov-report=xml:coverage.xml --cov-report=term tests/unit/

# ── Banco de Dados e Migrações (Alembic) ──────────────────────────────────────
migrate:
	docker compose exec app alembic upgrade head

migrate-status:
	docker compose exec app alembic current

# ── Segurança e Vulnerabilidades (Snyk) ───────────────────────────────────────
snyk-auth:
	snyk auth

snyk-deps:
	@echo "==> Executando Snyk Open Source (Python dependencies)..."
	snyk test --file=requirements.txt --severity-threshold=high

snyk-container:
	@echo "==> Construindo imagem Docker para análise..."
	docker build -t qaleph-app:local -f Dockerfile .
	@echo "==> Executando Snyk Container Scan..."
	snyk container test qaleph-app:local --file=Dockerfile --severity-threshold=high

snyk-scan: snyk-deps snyk-container
	@echo "==> Varredura Snyk concluída com sucesso!"

# ── Testes End-to-End (Playwright) ───────────────────────────────────────────
e2e:
	npm run test:e2e

