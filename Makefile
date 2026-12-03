# ==============================================================================
# Makefile — QAleph Global: DX (Developer Experience), Qualidade e DevOps
# ==============================================================================

.PHONY: help up down build restart logs ps lint lint-fix format test test-integration test-all coverage check migrate migrate-status backup pre-commit-install pre-commit-run audit lock e2e zap lighthouse manual-build manual-serve manual-prints requisitos-build requisitos-serve requisitos-gerar requisitos-check sonar-up sonar-scan sonar-down duplicacao ciclo watch auditar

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
	@echo "    make test-integration    - Executa suíte de testes de integração com Pytest"
	@echo "    make test-all            - Executa testes unitários e de integração com Pytest"
	@echo "    make coverage            - Executa testes e gera relatório de cobertura (reports/coverage.xml)"
	@echo "    make check               - Executa validação completa (lint + test)"
	@echo "    make e2e                 - Executa testes End-to-End com Playwright"
	@echo "    make zap                 - Executa varredura OWASP ZAP salvando em reports/zap/"
	@echo "    make lighthouse          - Executa auditoria Lighthouse salvando em reports/lighthouse/"
	@echo "    make duplicacao          - Detecta blocos duplicados (JS, CSS, Python) com jscpd"
	@echo ""
	@echo "  Banco de Dados e Versionamento (Alembic):"
	@echo "    make migrate             - Aplica todas as migrações pendentes (upgrade head)"
	@echo "    make migrate-status      - Exibe a revisão atual do banco (alembic current)"
	@echo ""
	@echo "  Git Hooks e Segurança:"
	@echo "    make pre-commit-install  - Instala o hook do pre-commit no repositório git"
	@echo "    make pre-commit-run      - Executa pre-commit em todos os arquivos rastreados"
	@echo "    make audit               - Executa auditoria de vulnerabilidades com pip-audit"
	@echo "    make lock                - Regenera requirements/*.txt travados (versões + hashes) a partir dos .in"
	@echo ""
	@echo "  SonarQube (sob demanda — para a stack de dev antes):"
	@echo "    make sonar-up            - Para TODOS os contêineres do compose e sobe o SonarQube"
	@echo "    make sonar-scan          - Roda o scanner (exige SONAR_TOKEN e a stack parada)"
	@echo "    make sonar-down          - Para o SonarQube e religa a stack de dev"
	@echo ""
	@echo "  Orquestração de Agentes Autônomos:"
	@echo "    make ciclo               - Executa 1 ciclo completo (Analista -> Devs -> QA -> Docs)"
	@echo "    make watch               - Vigia docs/specs/requisitos.md e dispara ciclos automáticos"
	@echo "    make auditar             - Gera radiografia integral e auditoria contra requisitos.md"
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

test-integration:
	docker compose exec app pytest tests/integration/ -v

test-all:
	docker compose exec app pytest tests/unit/ tests/integration/ -v

coverage:
	mkdir -p reports
	docker compose exec app pytest --cov=app --cov-report=xml:reports/coverage.xml --cov-report=term --junitxml=reports/test-results.xml tests/unit/ tests/integration/

check: test

e2e:
	npm run test:e2e

zap:
	mkdir -p reports/zap
	npm run test:zap

lighthouse:
	mkdir -p reports/lighthouse
	npm run test:lighthouse

duplicacao:
	mkdir -p reports/jscpd
	npm run test:duplicacao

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

# ── 5. Segurança e Vulnerabilidades (pip-audit) ────────────────────────────────
backup:
	bash docker/backup.sh

audit:
	@echo "==> Executando auditoria de dependências com pip-audit..."
	docker compose exec app pip-audit -r /app/requirements/base.txt -r /app/requirements/dev.txt

# Regenera os arquivos travados (versões + hashes) a partir de requirements/*.in; depois, make build.
lock:
	docker compose exec -w /app app pip-compile --generate-hashes --strip-extras --allow-unsafe requirements/base.in -o requirements/base.txt
	docker compose exec -w /app app pip-compile --generate-hashes --strip-extras --allow-unsafe requirements/dev.in -o requirements/dev.txt

# ── 6. Documentação do Sistema (Manual MkDocs) ───────────────────────────────
manual-prints:
	python3 scripts/qa/gerar_prints_manual.py

manual-build:
	@mkdir -p docs/manual/docs/assets && cp -f docs/manual/assets/*.png docs/manual/docs/assets/ 2>/dev/null || true
	@if command -v mkdocs >/dev/null 2>&1; then \
		mkdocs build -f docs/manual/mkdocs.yml; \
	else \
		docker run --rm --entrypoint mkdocs -v "$(CURDIR):/docs" -w /docs squidfunk/mkdocs-material build -f docs/manual/mkdocs.yml; \
	fi

manual-serve:
	@mkdir -p docs/manual/docs/assets && cp -f docs/manual/assets/*.png docs/manual/docs/assets/ 2>/dev/null || true
	@if command -v mkdocs >/dev/null 2>&1; then \
		mkdocs serve -f docs/manual/mkdocs.yml; \
	else \
		docker run --rm -p 8001:8000 -v "$(CURDIR):/docs" -w /docs squidfunk/mkdocs-material serve -f docs/manual/mkdocs.yml -a 0.0.0.0:8000; \
	fi

# ── 7. Documentação de Requisitos (MkDocs isolado) ───────────────────────────
# As páginas de docs/_build/requisitos/ são geradas de docs/specs/requisitos.md e docs/requisitos/.
requisitos-gerar:
	python3 scripts/gerar_docs_requisitos.py

requisitos-check:
	python3 scripts/gerar_docs_requisitos.py --check

requisitos-build: requisitos-gerar
	@if command -v mkdocs >/dev/null 2>&1; then \
		mkdocs build -f docs/mkdocs-requisitos.yml; \
	else \
		docker run --rm --entrypoint mkdocs -v "$(CURDIR):/docs" -w /docs squidfunk/mkdocs-material build -f docs/mkdocs-requisitos.yml; \
	fi

requisitos-serve: requisitos-gerar
	@if command -v mkdocs >/dev/null 2>&1; then \
		mkdocs serve -f docs/mkdocs-requisitos.yml; \
	else \
		docker run --rm -p 8002:8000 -v "$(CURDIR):/docs" -w /docs squidfunk/mkdocs-material serve -f docs/mkdocs-requisitos.yml -a 0.0.0.0:8000; \
	fi

# ── 8. SonarQube (sob demanda) ────────────────────────────────────────────────
# Regra: o SonarQube consome ~4-5 GB de RAM e o WSL tem ~7 GB. Antes de subi-lo, TODOS os
# contêineres do compose (db, app, coletores, proxy) são parados com `docker compose stop`
# (preserva os volumes). Nunca use `down -v` aqui.
SONAR_URL ?= http://localhost:9000
SONAR_TOKEN ?= $(shell python3 -c 'import re; from pathlib import Path; p=Path(".env"); print(next((m.group(1).strip().strip("\"\x27").split("#")[0].strip() for l in reversed(p.read_text(errors="ignore").splitlines()) if (m:=re.match(r"^\s*(?:export\s+)?SONAR_TOKEN\s*=\s*(.+?)\s*$$", l))), "")) if p.exists() else ""' 2>/dev/null)

sonar-up:
	@echo "==> Parando a stack de dev (docker compose stop) para liberar memória..."
	docker compose stop
	@docker start sonarqube 2>/dev/null || docker run -d --name sonarqube -p 9000:9000 sonarqube:community
	@echo "==> Aguardando o SonarQube em $(SONAR_URL) (até 5 min)..."
	@for i in $$(seq 60); do \
		curl -sf $(SONAR_URL)/api/system/status | grep -q '"status":"UP"' && { echo "==> SonarQube pronto."; exit 0; }; \
		sleep 5; \
	done; echo "SonarQube não ficou pronto; veja: docker logs sonarqube"; exit 1

sonar-scan:
	@test -n "$(SONAR_TOKEN)" || { echo "Defina SONAR_TOKEN (export SONAR_TOKEN=... ou make sonar-scan SONAR_TOKEN=...)"; exit 1; }
	@test -z "$$(docker compose ps -q)" || { echo "A stack de dev ainda está rodando: use make sonar-up antes."; exit 1; }
	@docker ps --format '{{.Names}}' | grep -qx sonarqube || { echo "SonarQube parado: use make sonar-up."; exit 1; }
	docker run --rm --network host -e SONAR_HOST_URL=$(SONAR_URL) -e SONAR_TOKEN="$(SONAR_TOKEN)" \
		-v "$(CURDIR):/usr/src" sonarsource/sonar-scanner-cli -Dproject.settings=config/sonar-project.properties

sonar-down:
	docker stop sonarqube
	docker compose start

# ── 9. Orquestração de Agentes Autônomos ────────────────────────────────────
ciclo:
	bash scripts/agents/orquestrador.sh

watch:
	bash scripts/agents/watch.sh

auditar:
	bash scripts/agents/gerar_auditoria.sh
