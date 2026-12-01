<!-- GERADO AUTOMATICAMENTE por scripts/gerar_docs_requisitos.py
     Fonte: docs/specs/requisitos.md — não edite este arquivo à mão. -->

# 5. Arquitetura, Integrações e Requisitos Não Funcionais

## 5.1. Formato da Aplicação e Interface
* **Plataforma Web Responsiva:** Aplicação web acessível via navegadores modernos (Chrome, Firefox, Edge, Safari) com layout adaptável tanto para uso administrativo intensivo em **desktop** quanto para consultas e envios rápidos pelo beneficiário em **dispositivos móveis** (smartphones e tablets).
* **Suporte Bilíngue (Português / Inglês) no Workspace do Beneficiário (MVP):** Em alinhamento com o *Anexo XII (Grant and Acceptance of Scholarship Agreement)*, o ambiente de acesso do perfil **Beneficiário** (`/minhas-bolsas/`), os formulários de preenchimento individual (**Formulário 9.9 — Cadastro Complementar**, **Formulário 9.10 — Prestação de Contas** e **Formulário 9.12 — Ocorrências**) e os e-mails transacionais direcionados a modalidades *inbound* contarão no MVP com seletor de idioma **Português (PT-BR) / Inglês (EN)**. Os painéis administrativos, financeiros e de governança da Rede permanecem em Português.

## 5.2. Arquitetura Técnica e Stack Tecnológica
O sistema será hospedado em **Máquina Virtual (VM) institucional da universidade**, utilizando conteinerização via **Docker & Docker Compose** com a seguinte topologia e stack:

```text
[ Navegador / Cliente ]
         │
         ▼
┌──────────────────┐
│   Nginx Proxy    │ ───► Frontend estático (public/)
│   (Porta 80/443) │ ───► Arquivos de upload (/uploads/)
└────────┬─────────┘
         │ /api/*
         ▼
┌──────────────────┐      ┌─────────────────────────────┐
│  FastAPI (App)   │ ───► │  PostgreSQL 17              │
│  (Porta 8000)    │      │  - tabelas relacionais      │
└────────┬─────────┘      │  - Schema 100% tipado (SQL) │
         │                └─────────────────────────────┘
         ▼
┌──────────────────┐
│   APScheduler    │ ───► Coletores (OpenAlex, ORCID, PTAX, ROR, Sucupira, DOU, Dimensões)
└──────────────────┘
```

| Camada | Tecnologia / Especificação |
| :--- | :--- |
| **Backend & API** | Python 3.12, FastAPI, Uvicorn, SQLAlchemy 2.0, Psycopg 3, Alembic |
| **Agendamento & Coletores** | APScheduler, Python (Requests, OpenPyXL, Pillow, NumPy) |
| **Banco de Dados** | PostgreSQL 17 (Alpine) — 87 tabelas relacionais com schema 100% tipado |
| **Servidor Web / Proxy** | Nginx (Alpine) servindo assets estáticos, uploads protegidos e proxy reverso `/api/*` |
| **Frontend** | Vanilla JS (MPA estática), HTML5, CSS3 (layout responsivo e folha A4 para relatórios) — sem build step |
| **Infraestrutura** | Docker & Docker Compose em VM institucional |


## 5.3. Integrações Externas e Coletores de Dados
* **Autenticação Federada:** Google OAuth 2.0 e Microsoft OAuth 2.0 (com suporte planejado para Gov.br em versão futura).
* **Coletores Automatizados (APScheduler):**
  * **OpenAlex e ORCID:** Coleta e atualização automatizada de produção intelectual internacionalizada e coautorias estrangeiras (Dimensão 6).
  * **ROR (Research Organization Registry):** Padronização e enriquecimento cadastral de instituições estrangeiras parceiras.
  * **PTAX (Banco Central do Brasil):** Atualização de cotações cambiais para conversão e referência de auxílios/diárias internacionais.
  * **Plataforma Sucupira (CAPES):** Sincronização de metadados, notas e situação de funcionamento dos Programas de Pós-Graduação (PPGs).
  * **DOU (Diário Oficial da União):** Monitoramento de portarias, extratos e publicações oficiais relacionadas ao Programa CAPES-Global.edu e à Rede.
  * **Verificador de Disponibilidade de URLs (`Status do Link` — Formulário 1.6):** Rotina **assíncrona e periódica** (`APScheduler`, execução **diária** em janela de baixa demanda, com concorrência limitada e *jitter* entre requisições para não sobrecarregar os sites das IES) que percorre as ações de comunicação com `Link da publicação` preenchido e atualiza o campo `Status do Link` e seus derivados:
    * *Método:* requisição **`HEAD`** com `timeout` curto e *fallback* automático para **`GET` parcial** (apenas cabeçalhos/primeiros bytes) quando o servidor não suportar `HEAD` (respostas `405` ou `501`), seguindo redirecionamentos (`3xx`) até um limite definido.
    * *Classificação:* `2xx` (e `3xx` resolvido) → `Ativo`; `4xx` / `5xx`, falha de DNS/TLS ou `timeout` → contabiliza **falha consecutiva**, e o status muda para `Fora do Ar` somente após **2 verificações consecutivas com falha**, evitando alarme por indisponibilidade momentânea. URLs nunca verificadas permanecem em `Não verificado`.
    * *Precedência:* respeita a prevalência temporária da `Marcação manual` (7 dias) definida no **Formulário 1.6**, e registra cada transição de status na trilha de auditoria (**Seção 4.3**).
    * *Contingência:* indisponibilidade da própria rotina **não bloqueia** o cadastro nem a operação do painel — os registros apenas mantêm o último status conhecido, com a data da `Última verificação` exposta na aba `Comunicação` de **3.8.1**, nos termos da política de tolerância a falhas abaixo.
* **Serviço de Mensageria:** Integração com servidor SMTP institucional/transacional para envio de notificações e alertas de prazos.
* **Contingência Manual e Tolerância a Falhas nas Integrações Externas:** Indisponibilidades, limites de requisição ou mudanças de estrutura em serviços externos (`PTAX/BCB`, `OpenAlex`, `ORCID`, `ROR`, `Plataforma Sucupira`, `DOU` e o `Verificador de Disponibilidade de URLs`) **não bloqueiam** a operação do sistema. Toda rotina alimentada por fonte externa dispõe de **fallback manual ou importação assistida via planilha (`CSV` / `XLSX`)** — incluindo digitação manual da taxa de câmbio nos **Formulários 9.3 e 5.5** (registrando fonte e data de referência) quando a API do Banco Central falhar, preenchimento manual de metadados bibliográficos no **Formulário 6.1** quando a consulta por DOI estiver indisponível e carga/atualização em lote de PPGs e produções via planilhas padronizadas.


## 5.4. Volumetria, Escala e Arquitetura Multi-Rede
* **Modelo Multi-Tenant (Multi-Rede):** A arquitetura e o banco de dados são estruturados para operar de forma **multi-rede**, permitindo que múltiplas Redes aprovadas no Programa CAPES-Global.edu utilizem a plataforma simultaneamente com isolamento lógico de dados por Rede.
* **Dimensionamento Inicial (Fase 1 / Ano 1):**
  * **Escopo Ativo Inicial:** 1 Rede composta por **6 instituições participantes** (1 Coordenadora + 5 Associadas).
  * **Base de Usuários:** Aproximadamente **80 usuários cadastrados** (entre gestores, coordenadores de tema, representantes de PPGs e beneficiários), com baixa concorrência simultânea (picos estimados de 15 a 30 sessões ativas).
  * **Volume Histórico de Dados:** Carga histórica consolidada de **2017 até o momento atual (2026+)** abrangendo todas as 6 universidades da Rede (PPGs, publicações internacionais, acordos, mobilidade e linha de base das 7 dimensões), além dos registros operacionais e anexos documentais gerados ao longo da execução.


## 5.5. Requisitos Não Funcionais: Segurança, LGPD, Backup e Cronograma

### Segurança e Conformidade com a LGPD
* **Proteção de Dados Pessoais e Sensíveis:** Armazenamento de identificadores pessoais (como CPF) protegido por *hash* criptográfico e controle estrito de acesso a dados bancários e documentais dos beneficiários.
* **Consentimento e Rastreabilidade:** Registro explícito do termo de consentimento LGPD no primeiro acesso/cadastro do beneficiário e log de auditoria para visualização ou exportação de dados pessoais sensíveis.
* **Segurança de Transporte e Sessão:** Comunicação cifrada via HTTPS/TLS no Nginx Proxy, autenticação delegada via provedores OAuth 2.0 confiáveis (Google/Microsoft) e controle de acesso baseado em perfil e escopo (RBAC/ABAC) validado em todas as rotas `/api/*`.
* **Proteção de Arquivos:** Upload de comprovantes e termos armazenados fora da raiz pública direta, servidos mediante verificação de permissão de acesso.

### Política de Backup e Continuidade
* **Backup Automatizado em Nuvem (Google Drive):** Rotina agendada (via cron/APScheduler) para geração de *dumps* compactados e criptografados do banco **PostgreSQL 17** e sincronização incremental dos arquivos enviados (`/uploads/`), com envio automático para repositório institucional dedicado no **Google Drive**.
* **Retenção e Recuperação:** Manutenção de cópias diárias e semanais para garantir rápida restauração do ambiente Docker Compose na VM institucional em caso de falha.

### Cronograma de Entrega (Marco MVP)
* **Entrega da Primeira Versão (MVP):** **07 de dezembro de 2026**, contemplando a infraestrutura base multi-rede, operação inicial da primeira Rede (6 IES e ~80 usuários), fluxo completo de indicação de bolsas e custeio dos temas, painéis operacionais e carga histórica (2017–2026).

### Síntese de Priorização (MVP vs. Pós-MVP)
1. **Essenciais para o MVP (`07/12/2026` — Execução e Gestão da Rede):**
   * **Novos fluxos e painéis operacionais:** Cadastro Complementar e Workspace do Beneficiário (**Formulário 9.9** e **3.8.13**), Prestação de Contas Individual / GRU / Ocorrências (**Formulários 9.10 a 9.12**), Painel de Plano de Ação e Projetos (`/plano-acao/`, **3.8.11**), Painel de Estrutura e Comitês (`/estrutura/`, **3.8.12**) e aba `Repasses & Execução` (`AUXPE / Cartão BB / GRU`) em `/orcamento/` (**3.8.9**).
   * **Unificação de formulários duplicados:** Consolidação de `1.8/10.7` (reuniões), `2.1/2.6` (cotutela em acordos), `5.3/5.4/9.4` (ciclo único de bolsas), `5.5/9.3` (aprovação de missão gerando execução), `6.1/7.2` (espelhamento de destaques de impacto), `8.2/10.3` e `9.1/10.5` (modos rápido/completo), além da validação automática simplificada de vedações no **Formulário 9.6**.
   * **Foco na Execução (`2026+`):** Destaque prioritário para o recorte `Execução 2026+`, visibilidade de Missões de Trabalho em **3.8.5** e filtro/agrupamento **Por PPG** em **3.8.5** e **3.8.9**.
   * **Redesenho dos painéis das dimensões para a grade de 4 cards (3.8.0 a 3.8.7):** aplicação das diretrizes de design de painéis em **3.8.1 a 3.8.7**, com realocação das ferramentas operacionais para abas e para o Painel de Estrutura da Rede (os itens decorrentes constam da lista de Pós-MVP abaixo).
   * **Conformidade operacional transversal:** Matriz consolidada de prazos e régua de alertas (**4.4**), regras de acumulação de perfis com segregação de funções e mascaramento de dados sensíveis (**2.3**), suporte bilíngue `PT-BR / EN` no workspace do beneficiário (**5.1**) e *fallback* manual / importação assistida em todas as integrações externas (**5.3**).
2. **Candidatos a Pós-MVP / Simplificação (Não bloqueiam a operação):**
   * Mapa-múndi coroplético interativo com zoom — **descartado** e substituído pelo ranking de países do `Card 2` de **3.8.2** (barras horizontais, sem a distorção de área territorial dos mapas coropléticos);
   * Filas de edição em lote com consulta DOI e simulação de nota em tempo real — realocadas dos cards para as abas de registros: linha de base em **3.8.5** (aba `Linha de base 2017–2024`), base de produções em **3.8.6** (aba `Base de produções`) e eixos do Anexo III em **3.8.7** (aba `Parcerias e Acordos Ativos`);
   * Tela de **auditoria diagnóstica** de **3.8.6** (acessível pela barra superior do painel), reunindo o comparador triplo `Scopus × OpenAlex × Sucupira`, o painel analítico de artigos Scopus (`2017–2024`) e a auditoria de cotas de submissão do Anexo II;
   * Roteiros de *Onboarding Guiado* individualizados em cada um dos 10 painéis (substituídos pelo checklist único inicial no Painel de Estrutura da Rede — **3.8.12**);
   * Diretório nominal de **Pessoas da Rede**, realocado do Painel de Governança (**3.8.1**) para o Painel de Estrutura da Rede (**3.8.12**);
   * Coletores assíncronos contínuos de monitoramento do `DOU` e sincronização automática em lote com `Sucupira`, `ORCID` e `ROR` (substituídos no MVP pela consulta sob demanda por DOI/OpenAlex, API `PTAX/BCB` e importação assistida via `CSV`/`XLSX` — item 3.6.7).
