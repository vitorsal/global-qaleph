# As 7 Dimensões (Anexo III)

Cada dimensão da internacionalização definida no **Anexo III do Edital nº 13/2025** possui uma página dedicada (`/{rede}/dimensoes/<slug>/`) com grade comparativa de 4 painéis (*cards*), filtros e tabelas de registros com cadastro e edição em formato **Folha A4**.

---

## Visão geral das 7 dimensões

| # | Dimensão | Rota | Blocos e evidências principais |
|---|---|---|---|
| **D1** | **Governança e compromisso institucional** | `/{rede}/dimensoes/governanca/` | Planos Estratégicos (PEI/PDI, obrigatório na Coordenadora e meta nas Associadas), Infraestrutura por IES, Compartilhamento, Matriz de Governança, Riscos, Comunicação Multilíngue (com verificação diária de links e selo *Fora do Ar*), Marcos e Reuniões/Checkpoints |
| **D2** | **Cooperação e visibilidade internacional** | `/{rede}/dimensoes/cooperacao/` | Acordos e convênios internacionais (incluindo cotutela e dupla titulação na aba *Acordos*), Bancas com Participação Internacional, Projetos de Cooperação, Redes/Consórcios e Eventos no Exterior (destaque BRICS e países parceiros) |
| **D3** | **Internacionalização do currículo (IoC)** | `/{rede}/dimensoes/curriculo/` | Páginas dos PPGs em língua estrangeira, Disciplinas em língua estrangeira (com especificação livre quando *Outro idioma*), evolução Base vs. Ano de Referência e Cursos / Iniciativas de Multilinguismo |
| **D4** | **Internacionalização em casa** | `/{rede}/dimensoes/casa/` | Eventos no Campus e Atividades Virtuais, Estrangeiros Presentes nas IES *(com proteção somente leitura para vínculos originados da mobilidade formal em D5)* e Programas/Ações de Acolhimento |
| **D5** | **Mobilidade acadêmica internacional** | `/{rede}/dimensoes/mobilidade/` | Linha de Base (`2017–2024`, com **importação assistida `CSV`/`XLSX`**), Seleções & Chamadas, Afastamentos/Concessões Ativas (ficha completa da bolsa `OUT`/`IN`, interstício exclusivo `OUT`) e **Missões de trabalho** |
| **D6** | **Produção intelectual internacionalizada** | `/{rede}/dimensoes/producao/` | Base de Produções (índice gerencial interno, busca por DOI, segmentação **Código 001** em `2026+`, até 3 destaques por IES na vigência e **importação assistida `CSV`/`XLSX`**) e aba **Propriedade intelectual** |
| **D7** | **Ações com setor não acadêmico** | `/{rede}/dimensoes/setor-nao-academico/` | Parcerias e Acordos Ativos (7 tipos de atores, incluindo `Polo de Desenvolvimento`) e Produções/Tecnologias de Impacto Social (com espelhamento automático das produções de D6 de impacto ou com parceiro não acadêmico) |

![Dimensão 1 — Governança e Compromisso Institucional](assets/dimensao-governanca.png)

![Dimensão 2 — Cooperação e Visibilidade Internacional](assets/dimensao-cooperacao.png)

![Dimensão 3 — Internacionalização do Currículo (IoC)](assets/dimensao-curriculo.png)

![Dimensão 4 — Internacionalização em Casa](assets/dimensao-casa.png)

![Dimensão 5 — Mobilidade Acadêmica Internacional](assets/dimensao-mobilidade.png)

![Dimensão 6 — Produção Intelectual Internacionalizada](assets/dimensao-producao.png)

![Dimensão 7 — Ações com Setor Não Acadêmico](assets/dimensao-nao-academico.png)

!!! tip "Exportação, importação e enriquecimento automático"
    As tabelas das dimensões contam com busca, filtros por período/IES/PPG/ano e exportação. Em **Estrutura**, **D5 (Mobilidade)** e **D6 (Produção)** também está disponível a **importação assistida via planilhas (`CSV`/`XLSX`)** com modelos padronizados e validação linha a linha. Para Cooperação e Produção Intelectual, coletores do sistema enriquecem metadados via OpenAlex, ORCID e ROR quando aplicável.

---

## Módulos complementares

- **Diagnóstico (`/{rede}/diagnostico/`)**: consolida a ficha institucional de cada IES e permite lançar ou revisar as notas históricas (**Base** e **Atual**, de 0 a 100) de cada uma das 7 dimensões.

![Diagnóstico Institucional](assets/diagnostico.png)

- **Beneficiários (`/{rede}/beneficiarios/`)**: centraliza a busca por CPF/ORCID, filtros por Modalidade e Status cadastral detalhado (`Aguardando beneficiário`, `Pendente seguro-saúde`, `Em interstício`, `Prestação pendente`), coluna de PPG, verificação de consentimento LGPD/apólice e histórico de ocorrências no modal de detalhe.

![Gestão de Beneficiários](assets/beneficiarios.png)
