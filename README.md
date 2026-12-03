# Qaleph Global

O **Qaleph Global** é a plataforma de gestão e monitoramento de ações e indicadores de internacionalização, com foco inicial no atendimento ao **Edital CAPES-Global.edu**.

## Os 3 Eixos Centrais

1. **Evolução das 7 Dimensões:** Monitorar o avanço da maturidade institucional e a redução de assimetrias entre as instituições da Rede.
2. **Cumprimento de Metas:** Acompanhar o Plano de Ação, os prazos normativos e o atingimento do limiar mínimo de execução exigido nas avaliações da CAPES.
3. **Execução Financeira:** Gerir o fluxo ponta a ponta de indicação de bolsas, pedidos de custeio e prestação de contas.

## Onde Encontrar Cada Informação

| Conteúdo | Onde acessar |
|---|---|
| Manual do Usuário | [`docs/manual/`](docs/manual/) |
| Especificação de Requisitos | [`docs/specs/requisitos.md`](docs/specs/requisitos.md) |
| Fila de Ajustes | [`docs/specs/ajustes.md`](docs/specs/ajustes.md) |
| Documentação Técnica Gerada | [`docs/gerado/ARQUITETURA.md`](docs/gerado/ARQUITETURA.md) e [`docs/gerado/SCHEMA.md`](docs/gerado/SCHEMA.md) |

## Como Subir o Ambiente Local

1. Crie o arquivo de configuração inicial a partir do modelo:
   ```bash
   cp .env.example .env
   ```
2. Inicie os serviços em segundo plano:
   ```bash
   docker compose up -d
   ```
3. Acesse a plataforma no navegador em: `http://localhost:80`
