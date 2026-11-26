# Onda 6 — Auditoria Normativa Externa e Reconciliação Documental

Este documento consolida a execução da **Onda 6** definida em [auditoria_conformidade_capes_global_gaia.md](auditoria_conformidade_capes_global_gaia.md), separando os pontos **resolvidos e verificados** em fontes oficiais (PDF original do Edital nº 13/2025 e atos normativos da CAPES) das **pendências externas que dependem de acesso institucional autenticado ou confirmação formal da CAPES**.

---

## 6.1 Levantamento das Normas Externas Ausentes da Extração `.md`

| Norma / Documento | Situação Vigente e Achados | Impacto no Sistema (`qaleph/global`) |
|---|---|---|
| **Portaria CAPES nº 59/2013** | **Revogada integralmente** pela Portaria CAPES nº 37/2026. Instituía o Manual de Utilização AUXPE (Anexo I) e o Manual SIPREC (Anexo II), com prazo padrão de 60 dias para prestação de contas após o encerramento da vigência. | Remissões históricas do item 28 do Edital e da `RELATORIOS.md` foram contextualizadas para registrar a revogação pela Portaria nº 37/2026. |
| **Portaria CAPES nº 37, de 26/01/2026** *(DOU 28/01/2026, Seção 1, p. 21; alterada pontualmente pela Portaria CAPES nº 148/2026)* | **Norma vigente** de concessão, utilização e prestação de contas do AUXPE. Pontos principais: (i) remanejamento entre grupos de natureza de despesa (rubricas) de **até 20% do valor total repassado** sem autorização prévia, mantido o objeto; (ii) prestação de contas no **SIPREC** em até **60 dias** do término, com 1 prorrogação justificada; (iii) envio automatizado de NFs no SIPREC; (iv) **Cartão BB Pesquisa** com possibilidade de cartões adicionais. | Regra `F-04` em `orcamento_service.py` bloqueia apenas divergência **entre exercícios** (`FAQ III P24`), não conflitando com a flexibilidade entre rubricas do mesmo exercício. Prestação anual/final em `60 dias` aderente em `governanca_service.py` e `RELATORIOS.md`. |
| **Portaria CAPES nº 33, de 16/02/2023** *(DOU 17/02/2023, efeitos financeiros desde 01/02/2023)* | Reajustou as bolsas no País: Mestrado **R$ 2.100,00**, Doutorado **R$ 3.100,00** e Pós-Doutorado **R$ 5.200,00** (revogando disposições da Portaria Conjunta nº 1/2013). Não alterou Professor Visitante Brasil (**R$ 14.000,00**) nem Jovem Talento (**R$ 8.000,00**) da Portaria nº 1/2020. | **F-12 resolvido e aplicado no banco**: migração `z7u8v9w0x1y2` ativa `POS_DOUTORADO_BRASIL = 5200.00` e `DOUTORADO_SANDUICHE_BRASIL = 3100.00` (`vigencia_inicio = 2023-02-01`) e remove os placeholders incorretos `(A CONFIRMAR)` de `r9m0n1o2p3q4`. |
| **Portaria CAPES nº 202, de 16/10/2017** | Texto-base do **Adicional de Localidade** para cidades de alto custo no exterior (mensal durante toda a bolsa). Alterada e atualizada pela **Portaria CAPES nº 315/2024** (já incorporada na base normativa e semeada em `catalogo_cidade_alto_custo` + `catalogo_valor_beneficio`). | `CONFORME` no sistema por meio da norma alteradora vigente (Portaria 315/2024). |
| **Portaria CAPES nº 5, de 06/01/2017** | Disciplina o **ressarcimento proporcional** de recursos nas hipóteses de cumprimento parcial do período de interstício no âmbito da DRI/CAPES (citada no Anexo XI, Cláusula Terceira, IX). | O sistema monitora o prazo máximo de 60 meses de integralização do interstício (`Onda 5.4 / F-15`); cálculo de guia GRU proporcional permanece administrativo/SIPREC. |
| **Manual do Cartão BB Pesquisa/CAPES** | Confirma os tetos operacionais em Terminais de Autoatendimento (TAA) do Banco do Brasil: até **5 saques/dia** de R$ 1.000,00 com limite mensal de **R$ 40.000,00**; pagamento de boletos/GRU até R$ 20.000,00/dia com teto mensal de **R$ 120.000,00**. | Totalmente aderente à view `vw_uso_cartao_dia_mes` e aos alertas de `GET /api/orcamento/{rede}/uso-cartao` e `registrar_despesa` (`Onda 5.1 / F-07`). |
| **Manual de Prestação de Contas (SIPREC)** | Acesso institucional pelo portal `siprec.capes.gov.br` (login gov.br / CAPES / ORCID, aba "Ajuda"). Normativamente regulado pela Portaria nº 37/2026 (antes Portaria nº 59/2013 Anexo II): prazo de 60 dias e upload de comprovantes fiscais, recibos, extratos e cotações. | **Pendência externa parcial**: obtenção do PDF atualizado do Manual SIPREC 2.0 interno (requer acesso autenticado de beneficiário/coordenador na plataforma CAPES). |
| **Formulário de indicadores de evolução da internacionalização** | Previsto no item 27.4 do Edital nº 13/2025 segundo as 7 Dimensões conceituais do Anexo III; o modelo editável/planilha operacional é distribuído pela DRI/CAPES diretamente às Redes aprovadas após implementação. | **Pendência externa parcial**: obtenção do arquivo/planilha nominal distribuído pela CAPES à Rede GAIA para conferência de campos granulares em nível de subitem. |

Adicionalmente, para **F-10** (`auxilio_instalacao` no exterior, Portaria CAPES nº 1/2020 Anexo III Tab. 1), confirmaram-se os valores em `EUR` (`PV Sênior 2.300`, `PV Júnior 2.100`, `Doutorado Sanduíche / Capacitação 1.300`) e `GBP` (`Doutorado Sanduíche / Capacitação 1.300`), semeados em `z7u8v9w0x1y2`. Permanecem dependentes dos Anexos II–IV integrais em tabelas PDF da Portaria CAPES nº 1/2020 as outras 7 moedas (`CAD`, `AUD`, `JPY`, `SEK`, `DKK`, `NOK`, `CHF`) e os valores por moeda de `adicional_dependente_{deslocamento,instalacao,seguro}` (**F-11**).

---

## 6.2 Validação da Equação do Item 14.3 no PDF Oficial (`F-02` — RESOLVIDO)

A auditoria original classificou **F-02** como `NÃO CONSTA NA BASE NORMATIVA` porque o `.md` extraído perdeu a fórmula renderizada como imagem no item 14.3.

A leitura direta do PDF oficial **`CAPES Global.edu - Documentos e Extracao/documentos_pdf/14072025_Edital_2636183_SEI_2634820_Edital_N__13_2025.pdf` (página 9)** confirma literalmente a equação:

$$y_k(x) = 10^5 \cdot \min(x, 200) + 10^6 k$$

em que:
- $y_k(x)$ é o valor máximo anual a ser financiado para uma Rede com $k$ instituições participantes (coordenadora + associadas);
- $x$ é o porte agregado de PPGs stricto sensu recomendados pela CAPES com nota $\ge 3$, limitado a **200**;
- $k$ é a quantidade de IES/IP participantes da Rede ($4 \le k \le 6$).

Logo, `calcular_teto_por_porte(x, k)` em [app/services/orcamento_service.py](../../app/services/orcamento_service.py#L117-L137) (`100_000.0 * min(x, 200) + 1_000_000.0 * k` e `teto_total_4_anos = teto_anual * 4.0`) está **100% CONFORME**, encerrando a pendência **F-02**.

---

## 6.3 Reauditoria das Seções 2.4 (`F-12`) e 4

### Seção 2.4 — Valores de Bolsa no Brasil (`F-12` — RESOLVIDO)

A Seção 2.4 da auditoria havia apontado divergência aparente (`14.400 / 8.400 / 5.600 / 3.500`) entre a Portaria nº 1/2020 (`14.000 / 8.000 / 4.100 / 2.200`) e o Anexo VII do Edital nº 13/2025. O cruzamento com a **Portaria CAPES nº 33/2023** e com o item `seguro_saude` (`R$ 400,00/mês` em `BRL/BRASIL/solteiro`) explica **integralmente e até o centavo** todas as linhas do Anexo VII:

| Modalidade | Mensalidade Vigente | Base Legal | Seguro-Saúde (`BRL`) | Total Mensal (`mens. + seg.`) | Deslocamento + Instalação (Base) | Conferência no Anexo VII |
|---|---:|---|---:|---:|---:|---|
| `PROFESSOR_VISITANTE_BRASIL` | **R$ 14.000,00** | Portaria 1/2020 | R$ 400,00 | **R$ 14.400,00** | R$ 5.050,00 + R$ 2.200,00 = **R$ 7.250,00** | `0,5m`: `0,5×14.000 + 400 + 7.250 = 14.650,00`; `1m..10m`: `14.400×n + 7.250`; `11m..12m`: `+ 5.050` retorno (`170.700,00` / `185.100,00`) |
| `JOVEM_TALENTO_BRASIL` | **R$ 8.000,00** | Portaria 1/2020 | R$ 400,00 | **R$ 8.400,00** | **R$ 7.250,00** | `6m..10m`: `8.400×n + 7.250` (`57.650,00..91.250,00`); `11m..12m`: `+ 5.050` retorno (`104.700,00` / `113.100,00`) |
| `POS_DOUTORADO_BRASIL` | **R$ 5.200,00** | **Portaria 33/2023** | R$ 400,00 | **R$ 5.600,00** | **R$ 7.250,00** | `6m..10m`: `5.600×n + 7.250` (`40.850,00..63.250,00`); `11m..12m`: `+ 5.050` retorno (`73.900,00` / `79.500,00`) |
| `DOUTORADO_SANDUICHE_BRASIL` | **R$ 3.100,00** | **Portaria 33/2023** | R$ 400,00 | **R$ 3.500,00** | **R$ 7.250,00** | `6m..10m`: `3.500×n + 7.250` (`28.250,00..42.250,00`) |

> **Observação sobre PVB ≤ 15 dias (`0,5` mês):** Na tabela do Anexo VII, a fração `0,5` aplica metade da mensalidade (`R$ 7.000,00`) mantendo 1 parcela cheia de seguro-saúde (`R$ 400,00`) + `R$ 7.250,00` = `R$ 14.650,00`.

### Seção 4 — Lista Oficial de Indicadores por Dimensão

O sistema cobre integralmente as **7 Dimensões conceituais do Anexo III**, com defeitos críticos anteriores (`DIM-01`, `DIM-02`, `DIM-03`, `K-01..K-03`, `M-01`) já sanados nas Ondas 1–5. Contudo, como o **formulário editável/planilha específica do item 27.4** não está publicado abertamente fora do ambiente restrito das redes aprovadas na CAPES, a verificação campo-a-campo da lista oficial do formulário fica marcada como **pendência institucional externa**.

---

## 6.4 Instrumento de Repasse do Comitê Gestor (`N-02`)

- **Conflito documental registrado**: o `FAQ Atualizado III`, item 20 (`30/09/2025`), vedava o uso de AUXPE para custeio do Comitê Gestor; posteriormente, a **Alteração 3 do Edital nº 13/2025 (`16/04/2026`, SEI 2803147)** alterou expressamente o item 13.1.1 para incluir *"Termo de Outorga de Auxílio Financeiro a Projeto Educacional ou de Pesquisa e Pós-Graduação (AUXPE)"* ao lado de descentralização orçamentária e transferência voluntária, sendo reafirmada pelo **Manual AUXPE v1.0 (`maio/2026`)**.
- **Alinhamento no sistema**: `CONFORME` (`orcamento` e `repasses` admitem `auxpe`, `ted` e `convenio`).
- **Ação institucional externa remanescente**: formalizar consulta/ratificação junto à DRI/CAPES (`capesglobal.edu@capes.gov.br`, item 30.1 do Edital) caso a Coordenação da Rede GAIA opte por AUXPE para ações do Comitê Gestor.
