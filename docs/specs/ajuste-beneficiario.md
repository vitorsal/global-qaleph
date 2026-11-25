# Ajuste do Fluxo de Beneficiários, Meus Dados e Tela de Beneficiários

Este documento consolida o diagnóstico do fluxo atual e o **prompt completo de execução** para adequar:
1. O cadastro mínimo de beneficiários nos pedidos de **Bolsas** e **Custeio** + comunicação automática para complementação em **Meus dados**.
2. A suficiência normativa do formulário **Meus dados** frente aos documentos em `CAPES Global.edu - Documentos e Extracao/documentos_md` (Edital 13/2025, Anexos XI e XII, Portaria CAPES 289/2018, Portaria CAPES 1/2020, Manual Sistema Global v2 e Manual AUXPE) e sua gravação na tabela `beneficiarios`.
3. A integração da tela **Beneficiários** com o banco, a refatoração visual de seus cards, tabelas e estado vazio para o padrão atual do sistema CSS, e a inclusão de painéis de agregados relevantes para gestão da rede.

---

## Diagnóstico Resumido (Estado Atual)

- **Indicação de Bolsas (`bolsa-novo.js` + `mobilidade_service.py`)**: já coleta dados mínimos, cria/vincula registro em `beneficiarios`, cria usuário/vínculo `beneficiario` em `membros_rede` e envia e-mail com link direto para `/{rede}/meus-dados`.
- **Pedidos de Custeio (`pedido-novo.js` + `pedido_hooks.py`)**: exibe bloco de beneficiário apenas em `missoes_trabalho` (deixando de fora itens de pessoa física em `manutencao_projetos` e `acoes_institucionais`), não solicita CPF/passaporte, torna e-mail opcional, **não cria acesso em `membros_rede`** (gerando HTTP 403 ao abrir `Meus dados`) e **não envia notificação/e-mail imediato** ao beneficiário no envio do pedido.
- **Meus Dados (`meus-dados.js` + `membros_service.py` + `schemas/membros.py`)**:
  - Faltam na UI campos que já existem em `BeneficiarioRede`: `endereco_profissional`, `data_titulacao_doutorado`, `vinculo`, `regime_vinculo`, `aposentado`, `procurador_nome`, `procurador_documento` e `procuracao_arquivo_id`.
  - Faltam exigências dos Anexos XI/XII, Portaria 289/2018 e Manual AUXPE: endereço estruturado no Brasil (CEP, cidade, UF) e endereço no exterior, qualificação bancária (conta corrente individual no Brasil — Portaria 289/2018 art. 60 §5º), situação migratória/visto e vínculo público (afastamento DOU vs. dirigente), e aceite explícito de domicílio eletrônico + consentimento LGPD.
  - `raca_cor` e `faixa_socioeconomica` estão como `<input type="text">` livre em vez de `<select>` alinhados com os domínios do banco e filtros.
  - `atualizar_meus_dados` marca `cadastro_completo=True` apenas com nome, documento e data de nascimento, e não dispara `dispatch(..., "beneficiarios", ...)` para rodar `on_beneficiario_write`.
- **Tela Beneficiários (`public/redes/beneficiarios/index.html` + `beneficiarios.js` + `beneficiarios.css` + `colecoes_relacionais.py` + `db.js`)**:
  - Quebra de contrato: a API retorna `orcid_id` e `lattes_id`, mas `beneficiarios.js` lê `orcid` e `lattes` (marcando todos como pendentes); e `beneficiarios.js` espera `projeto`, `bolsa`, `bolsa_status` e `licenca_maternidade`, que não existem em `BeneficiarioRede` nem vêm enriquecidos no endpoint.
  - Visual defasado: usa `.bn-main` e `.bn-kpis` / `.bn-tabela-wrap` antigos em vez do padrão atual das telas internas (`main.tl-main.cg-main-amplo.gv-pagina`, cards `.tl-secao.tl-card.gv-card`, tabelas `.tb-wrap > table.tb-tabela`, filtros padrão e roteiro de estado vazio `.gv-onb` / `.cgt-sem-registro`).

---

## Prompt de Execução

```markdown
Implemente as correções e melhorias completas do fluxo de beneficiários (Pedidos de Bolsas e Custeio → Comunicação → Meus Dados → Banco `beneficiarios` → Tela `Beneficiários`), mantendo total conformidade com os normativos em `C:\Users\perei\Documentos\Qaleph\CAPES Global.edu - Documentos e Extracao\documentos_md` (Edital 13/2025, Anexos XI e XII, Portaria CAPES 289/2018, Portaria CAPES 1/2020, Manual Sistema Global v2 e Manual AUXPE) e respeitando rigorosamente o estilo CSS e os padrões visuais atuais do sistema.

---

### Diretriz Obrigatória de Estilo e CSS do Sistema

Antes de editar qualquer HTML, JS ou CSS, consulte `docs/specs/ESPECIFICACAO.md` e `docs/specs/REFATORACAO_CSS.md`. Siga estritamente:
1. **Proibido CSS inline (`style="..."`) e `<style>` em HTML/JS.** Para valores calculados em runtime (ex.: largura de barras em `%`, cor de avatar), aplicar via CSSOM após montar o DOM ou classes/atributos utilitários compatíveis com o CSP.
2. **Usar tokens e classes compartilhadas do sistema** (`public/assets/css/style-global.css`, `public/assets/css/widgets-globais.css`, `public/assets/css/governanca-dashboard.css`, `public/assets/css/a4-style.css`, `public/assets/css/pedido.css`):
   - **Estrutura de página de painel/listagem (`beneficiarios/index.html`):** `<main id="conteudo" class="tl-main cg-main-amplo gv-pagina ...">`, importando `style-global.css`, `widgets-globais.css`, `componentes-globais.css`, `governanca-dashboard.css` e `beneficiarios.css` (sem CSS legado duplicado).
   - **Cards e cabeçalhos de seção:** `.tl-secao.tl-card.gv-card` com `.gv-head`, `.gv-tit`, `.gv-sub`, grid `.gv-row` e barras/indicadores `.gv-barras`, `.gv-barra-linha`, `.gv-barra`, `.gv-pills`, `.gv-pill`, `.gv-dot`.
   - **Tabelas:** `.tl-secao.tl-card` com `.tb-cab` (`.tb-cab-tit`, `.tb-contagem`), barra de filtros `.tb-barra-linha` (`.tb-busca`, `.tb-filtro-select`, ou barra retrátil `.cv-filtros-bar.cg-filtros-retravel` quando aplicável) e `.tb-wrap > table.tb-tabela`.
   - **Estado vazio (Empty State) no padrão atual do sistema:**
     - **Quando não há nenhum beneficiário cadastrado na rede (`total === 0`):** ocultar os painéis de agregados e a tabela e exibir o card de roteiro/onboarding padrão `.tl-secao.tl-card.coop-card.gv-card` com `.gv-onb`, `.gv-onb-tit`, `.gv-onb-txt`, `.gv-onb-prog`, `.gv-etapas`, `.gv-etapa`, `.gv-etapa-num`, `.gv-etapa-txt` e botões `.gv-btn.gv-btn--primario` (seguindo exatamente o padrão de `public/assets/js/controllers/orcamento.js` e `public/assets/js/mobilidade-dashboard.js`), orientando os caminhos reais de criação (Indicação de Bolsa, Pedido de Custeio/Missão e complementação em Meus dados).
     - **Quando há registros mas o filtro retorna 0 itens (ou subseção vazia):** usar aviso sóbrio e institucional com `.cgt-sem-registro.cgt-sem-registro--pad` (sem emojis, sem textos informais), respeitando `docs/specs/ESPECIFICACAO.md`.
   - **Formulário em folha A4 (`meus-dados/index.html` e `meus-dados.js`):** usar exclusivamente classes de `a4-style.css` e `style-global.css` (`.a4-page`, `.a4-doc-body`, `.a4-doc-header`, `.a4-doc-footer`, `.fc-form`, `.a4-familias`, `.a4f-familia`, `.a4f-par`, `.a4f-expansivel`, `.a4f-aviso`, `.fc-rot`, `.fc-secao-hr`, `.mb-linha`, `.mb-req`, `.mb-btn`, `.mb-btn-primario`, `.mb-btn-secundario`, `.mb-status`, `.cgt-aviso`, `.md-*`).
   - **Modais / Drawers de detalhe:** seguir o padrão `.cp-overlay` / `.cp-painel` (como em `orcamento.css`) ou `<dialog class="ioc-modal">` (`style-global.css`), com suporte completo a `html.darkmode`, `html.qg-alto-contraste`, escala `rem` e `i18n` (`tr(...)` / `data-t`).

---

### Parte 1 — Pedidos de Bolsas e de Custeio com Dados Mínimos e Comunicação Automática

1. **Pedidos de Custeio (`public/assets/js/pedido-novo.js`)**:
   - Exibir a seção de beneficiário (`#pn-sec-beneficiario`) sempre que a rubrica/categoria de custeio envolver beneficiário ou pessoa física nominal:
     - Sempre em `missoes_trabalho`;
     - Também em itens aplicáveis de `manutencao_projetos` e `acoes_institucionais` (ex.: serviços técnicos especializados pontuais PF, tradução/revisão textual PF, participação/deslocamento de convidado/palestrante ou quando marcado que há beneficiário nominal).
   - Coletar dados mínimos do beneficiário no custeio:
     - `beneficiario` (nome completo — obrigatório quando o bloco estiver visível e o envio não for `rascunho`);
     - `beneficiario_documento` (CPF ou passaporte — obrigatório quando cabível, reutilizando a validação de dígitos de CPF / passaporte de `bolsa-novo.js`);
     - `beneficiario_email` (e-mail institucional/Google — obrigatório quando cabível para permitir acesso e comunicação);
     - `beneficiario_vinculo` (`docente`, `discente`, `tecnico`, `pesquisador`, `externo`).
   - Exibir aviso `.a4f-aviso` informando que ao enviar o pedido o beneficiário receberá comunicação por e-mail com link direto para completar seu cadastro em **Meus dados**.

2. **Backend de Pedidos (`app/schemas/colecoes_onda0.py`, `app/services/hooks/pedido_hooks.py`, `app/services/email_templates.py`, `app/services/mobilidade_service.py`)**:
   - Aceitar/normalizar `beneficiario_documento` em `PedidoPayload`.
   - Extrair para helper compartilhado (reutilizado por `mobilidade_service.py` e `pedido_hooks.py`) a separação de documento `(cpf_hash, passaporte)` e a garantia de acesso na rede (`_garantir_acesso_beneficiario_rede`: criação/atualização em `usuarios` e vínculo ativo em `membros_rede` com papel `beneficiario`).
   - Em `pedido_hooks.fluxo_do_pedido`:
     - Ao criar/vincular `BeneficiarioRede`, persistir também `cpf_hash` / `passaporte`, `nome`, `email`, `vinculo`, `ies`, `tema_id`, `ano`, `origem="pedido"` e `criado_por_pedido=pedido_id`.
     - Quando o pedido sair de `rascunho` e houver `beneficiario_email`, garantir acesso em `usuarios` + `membros_rede` como `beneficiario` (eliminando o erro HTTP 403 em `/meus-dados`).
   - Em `pedido_hooks.notificar_pedido` + `app/services/email_templates.py`:
     - Criar template `build_indicacao_custeio` (no mesmo padrão visual de `build_indicacao_bolsa`) e enviar comunicação ao `beneficiario_email` na submissão do pedido (`momento == "criado"`) avisando do pedido em seu nome e direcionando para `/{rede}/meus-dados`.

---

### Parte 2 — Completude e Padronização de `Meus dados` → Banco `beneficiarios`

Arquivos: `public/assets/js/controllers/meus-dados.js`, `app/schemas/membros.py`, `app/services/membros_service.py`, `app/routers/membros.py`, `app/models/onda0_entidades.py`, nova migration Alembic.

1. **Expor na UI (`meus-dados.js`) e no schema (`MeusDadosPayload`) os campos normativos já existentes no modelo `BeneficiarioRede`**:
   - `vinculo` (`<select>`: `docente`, `discente`, `tecnico`, `externo`) separado de `cargo` em `membros_rede`, persistindo em `beneficiarios.vinculo`.
   - `regime_vinculo` (`<select>` com os valores de `ck_beneficiarios_regime_vinculo`) e `aposentado` (`<select>`/`checkbox`), com orientação sobre a regra do Edital/Manual AUXPE (aposentado não pode bolsa nem coordenação de projeto, mas pode missão de trabalho mediante vínculo formal com PPG e afastamento com ônus CAPES).
   - `endereco_profissional` (exigido pelo Anexo XI Cláusula 6ª XXVI, Anexo XII IV-XIV e Portaria 289/2018 Art. 30 XXVIII).
   - `data_titulacao_doutorado` (necessária para comprovação de doutorado e corte de 10 anos entre PV Júnior e PV Sênior).
   - Dados de procurador no Brasil para bolsistas no exterior (Anexo XI Cláusula 6ª II-III e Portaria 289/2018 Art. 28 I): `procurador_nome`, `procurador_documento` e upload `procuracao_arquivo_id` (categoria `beneficiarios`).

2. **Adicionar campos exigidos pelas normas de `documentos_md` (com colunas em `beneficiarios` via migration Alembic, se ausentes)**:
   - **Endereço estruturado no Brasil** (Anexos XI/XII e envio do Cartão Bolsista na Portaria 289/2018 Art. 64): CEP, cidade e UF (além do logradouro/complemento em `endereco_brasil`) e **endereço no exterior** (para residente no exterior ou bolsista OUT).
   - **Qualificação bancária (Portaria 289/2018 Art. 60 §5º):** tipo de conta (`conta_corrente_individual`) e aviso explícito na UI de que o SIAFI credita exclusivamente em conta corrente individual no Brasil em nome do próprio beneficiário (vedadas poupança, conjunta, universitária ou de terceiros).
   - **Situação migratória / vínculo público:** indicação de visto compatível / autorização de residência permanente no Brasil (para estrangeiros IN ou residentes no Brasil OUT) e indicação de servidor público (para controle de afastamento no DOU vs. autorização do dirigente máximo em missões).
   - **Domicílio eletrônico e consentimento LGPD:** checkbox de ciência de que o e-mail institucional é domicílio eletrônico oficial junto à CAPES (Anexos XI/XII) e autorização de tratamento/compartilhamento de dados cadastrais, gravando `base_legal_tratamento`, `finalidade_tratamento` e `data_consentimento` em `beneficiarios`.

3. **Padronização e integridade na gravação (`membros_service.py` + `meus-dados.js`)**:
   - Converter `raca_cor` e `faixa_socioeconomica` de `<input type="text">` para `<select>` alinhados com os domínios do banco e `cadastro-campos.js` (`A`, `B`, `C`, `D-E`; `branca`, `preta`, `parda`, `amarela`, `indigena`, `nao_declarado`).
   - Padronizar opções de `genero` (`feminino`, `masculino`, `nao_binario`, `outro`, `nao_informado`).
   - Revisar o cálculo de `cadastro_completo` em `atualizar_meus_dados` para exigir o conjunto mínimo real de ficha completa (nome, CPF/passaporte, data de nascimento, telefone, nacionalidade, país de residência, endereço no Brasil e aceite de domicílio eletrônico/LGPD, além de requisitos específicos quando aplicável).
   - Em `atualizar_meus_dados`, chamar `dispatch(db, rede_limpa, "beneficiarios", str(ben.id), antes_ben, depois_ben)` para acionar `on_beneficiario_write` (pendências ORCID/Lattes + sync OpenAlex).
   - Permitir que qualquer pessoa vinculada em `beneficiarios` na rede acesse e salve `/meus-dados` (reconciliando automaticamente o vínculo `beneficiario` em `membros_rede` caso exista ficha em `beneficiarios` sem registro prévio em `membros_rede`).

---

### Parte 3 — Refatoração da Tela `Beneficiários`: Dados Reais, Estilo Atual e Painéis Agregados

Arquivos: `app/routers/colecoes_relacionais.py` (ou endpoint dedicado de listagem/resumo de beneficiários), `public/assets/js/db.js`, `public/redes/beneficiarios/index.html`, `public/assets/js/controllers/beneficiarios.js`, `public/assets/css/beneficiarios.css`.

1. **Integração de Dados (`beneficiarios` ← banco + `bolsas_mobilidade` + `pedidos`)**:
   - Garantir que `GET /api/{rede}/beneficiarios` (e/ou normalização em `db.js`) entregue os campos corretos consumidos pelo frontend:
     - `orcid` (de `orcid_id`), `lattes` (de `lattes_id`), `orcid_valido`, `orcid_divergencias`.
     - `bolsa` (modalidade/fluxo resumido), `bolsa_status` (`ativa` | `expirada` | `sem`) e lista de bolsas vinculadas em `bolsas_mobilidade`.
     - `projeto` / `projetos` derivados das bolsas e pedidos vinculados.
     - `licenca_maternidade` derivada de suspensão por licença parental em `bolsas_mobilidade`.
     - `cadastro_completo`, `origem` (`manual`, `pedido`, `bolsa`), `data_consentimento`, dados de contato/endereço/acadêmicos/bancários (CPF sempre mascarado/hash, nunca em claro).

2. **Refatoração Visual de Cards, Tabela e Estado Vazio**:
   - Atualizar `public/redes/beneficiarios/index.html` e `public/assets/css/beneficiarios.css` para o padrão atual (`.tl-main.cg-main-amplo.gv-pagina`, cards `.tl-secao.tl-card.gv-card`, tabelas `.tb-wrap > table.tb-tabela`, filtros padrão `.tb-barra-linha` / `.cv-filtros-bar`, darkmode completo).
   - Substituir o estado vazio atual (KPIs zerados com `—` e tabela com linha vazia) pelo card de roteiro `.gv-onb` / `.gv-etapas` quando `total === 0`, e `.cgt-sem-registro.cgt-sem-registro--pad` quando o filtro retornar 0 resultados.
   - Na tabela `.tb-tabela`, adicionar coluna de status cadastral (`Completo` / `Pendente em Meus dados`) e **modal/drawer de detalhes da ficha** ao clicar em uma linha (no padrão `.cp-painel` ou `dialog.ioc-modal`), exibindo todos os dados preenchidos pelo beneficiário em `Meus dados`, bolsas/pedidos vinculados e anexos (cartas de anuência, procuração), com botão de cópia de link ou reenvio de lembrete para `Meus dados` quando pendente.

3. **Novos Painéis de Agregados Relevantes (usando `.gv-row`, `.tl-card.gv-card`, `.gv-barras`, `.gv-barra-linha`, `.gv-pills`)**:
   Implementar um bloco superior de painéis analíticos agregados (oculto quando não houver beneficiários, no mesmo padrão de `orcamento.js` e `mobilidade-dashboard.js`):
   - **Painel 1 — Prontidão Cadastral e Conformidade (`Meus dados`)**:
     - Barra de completude (`%` com `cadastro_completo = true` vs. pendentes) e detalhamento das pendências reais (sem ORCID, sem Lattes, sem documento/nascimento, sem dados bancários, sem aceite de domicílio eletrônico), clicáveis para filtrar a tabela abaixo.
   - **Painel 2 — Cobertura por IES, Vínculo e Tipo de Participação**:
     - Barras horizontais (`.gv-barras`) de beneficiários por IES participante da rede, sinalizando **IES sem nenhum beneficiário** (alerta normativo do **item 14.5 do Edital 13/2025**).
     - Quebra por vínculo (`docente`, `discente`, `tecnico`, `externo`) e por modalidade de participação (`Bolsa OUT`, `Bolsa IN`, `Missão/Custeio`).
   - **Painel 3 — Situação das Bolsas, Prazos e Obrigações CAPES**:
     - Contadores em pílulas (`.gv-pills` com `.gv-dot`) para bolsas `planejadas/concedidas`, `ativas/em andamento`, `em interstício/concluídas`, retornos previstos nos próximos 60 dias (`data_retorno_previsto`), em licença parental e com pendência de prestação de contas (`situacao_prestacao_contas`).
   - **Painel 4 — Diversidade, Inclusão e Ações Afirmativas (Anexo III / Edital 6.12 e 14.5)**:
     - Distribuição agregada por Gênero, PcD, Raça/Cor, Faixa Socioeconômica (`A`, `B`, `C`, `D-E`) e Beneficiários de Ações Afirmativas (`beneficiario_acoes_afirmativas`), exibindo separadamente os registros não declarados para clareza estatística.
   - **Painel 5 — Integração Acadêmica (ORCID / Lattes / OpenAlex)**:
     - Indicadores de cobertura ORCID + Lattes, ORCIDs validados (`orcid_valido`) e eventuais divergências de afiliação (`orcid_divergencias`) para revisão do Comitê Administrativo.

---

### Parte 4 — Validação e Testes

1. Atualizar e ampliar testes unitários (`tests/unit/test_mobilidade.py`, `tests/unit/test_pedidos_fluxo.py` e testes específicos de `beneficiarios` / `meus-dados`) cobrindo:
   - Pedido de custeio com dados mínimos → criação em `beneficiarios`, criação de acesso `beneficiario` em `membros_rede` e envio de e-mail para `/{rede}/meus-dados`.
   - Submissão completa em `PUT /api/membros/{rede}/meus-dados` → persistência de todos os campos novos/existentes em `beneficiarios`, cálculo correto de `cadastro_completo` e disparo de `on_beneficiario_write`.
   - Listagem de `beneficiarios` retornando `orcid`, `lattes`, `bolsa`, `bolsa_status`, `projeto`, `licenca_maternidade`, `cadastro_completo` e agregados consistentes.
2. Verificar ausência de estilos inline (`style=`) no código alterado, executar `python3 scripts/unificar_cache_busting.py --check` (se aplicável), lint/ruff e rodar a suíte de testes unitários e E2E relevantes.
```
