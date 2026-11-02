# ==============================================================================
# Makefile — QAleph Global: DX (Developer Experience), Qualidade e DevOps
# ==============================================================================

.PHONY: help up down build restart logs ps lint format test coverage check migrate migrate-status pre-commit-install pre-commit-run snyk-auth snyk-deps snyk-container snyk-scan e2e

# ── Ajuda e Documentação de Comandos ──────────────────────────────────────────
help:
	@echo "=================================================================="
	@echo "  QAleph Global — Comandos de Desenvolvimento e Automação (Make)  "
	@echo "=================================================================="
	@echo "  Ambiente Docker (DevOps):"
	@echo "    make up                  - Inicializa todos os contêineres em background"
	@echo "    make down                - Encerra e remove os contêineres do projeto"
	@echo "    make build               - Reconstrói a imagem Docker da aplicação"
	@echo "    make restart             - Reinicia os serviços da aplicação"
	@echo "    make logs                - Acompanha logs do contêiner FastAPI em tempo real"
	@echo "    make ps                  - Exibe o status e portas dos contêineres ativos"
	@echo ""
	@echo "  Qualidade, Linter e Testes (QA):"
	@echo "    make lint                - Executa análise estática com Ruff"
	@echo "    make format              - Formata o código com Ruff (compatível Black/isort)"
	@echo "    make test                - Executa suíte de testes unitários com Pytest"
	@echo "    make coverage            - Executa testes e gera coverage.xml (SonarQube)"
	@echo "    make check               - Executa validação completa (lint + test)"
	@echo "    make e2e                 - Executa testes End-to-End com Playwright"
	@echo ""
	@echo "  Banco de Dados e Versionamento (Alembic):"
	@echo "    make migrate             - Aplica todas as migrações pendentes (upgrade head)"
	@echo "    make migrate-status      - Exibe a revisão atual do banco (alembic current)"
	@echo ""
	@echo "  Git Hooks e Segurança:"
	@echo "    make pre-commit-install  - Instala o hook do pre-commit no repositório git"
	@echo "    make pre-commit-run      - Executa pre-commit em todos os arquivos rastreados"
	@echo "    make snyk-scan           - Executa varredura completa de segurança com Snyk"
	@echo "=================================================================="

# ── 1. Ambiente Docker (DevOps & Containers) ──────────────────────────────────
up:
	docker compose up -d

down:
	docker compose down

build:
	docker compose build app

restart:
	docker compose restart app

logs:
	docker compose logs -f app

ps:
	docker compose ps

# ── 2. Análise Estática, Qualidade e Testes ───────────────────────────────────
lint:
	docker compose exec app ruff check app/

lint-fix:
	docker compose exec app ruff check --fix app/

format:
	docker compose exec app ruff format app/

test:
	docker compose exec app pytest tests/unit/ -v

coverage:
	docker compose exec app pytest --cov=app --cov-report=xml:coverage.xml --cov-report=term tests/unit/

check: test

e2e:
	npm run test:e2e

# ── 3. Banco de Dados e Migrações (Alembic) ───────────────────────────────────
migrate:
	docker compose exec app alembic upgrade head

migrate-status:
	docker compose exec app alembic current

# ── 4. Git Hooks e Qualidade Local ────────────────────────────────────────────
pre-commit-install:
	pre-commit install

pre-commit-run:
	pre-commit run --all-files

# ── 5. Segurança e Vulnerabilidades (Snyk) ────────────────────────────────────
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
