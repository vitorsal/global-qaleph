# Painel de Acompanhamento e Alertas

O **Painel** (`/{rede}/painel/`) é a página inicial de monitoramento executivo da rede, consolidando indicadores estratégicos, financeiros e prazos regulatórios.

![Painel Executivo da Rede](assets/painel.png)

---

## O que o Painel apresenta

- **Vigência da Rede**: calculada automaticamente a partir do **Termo de Outorga da Rede (Comitê Gestor)** (ou da ata inicial registrada, com fallback para a vigência configurada da rede).
- **Saúde e implantação da rede**: verifica requisitos obrigatórios como PEI/PDI (obrigatório na **IES Coordenadora** e acompanhado como meta em construção nas **IES Associadas**).
- **Radar das 7 Dimensões (D1–D7)**: compara a situação consolidada da rede entre a linha de base histórica e a evolução atual em cada dimensão do Anexo III.
- **Resumo do Plano de Ação e Orçamento**: mostra cobertura dos temas, andamento das metas e execução financeira por fonte e exercício.
- **Marcos de Governança**: ordena cronologicamente as entregas previstas pelo Edital nº 13/2025 (como Ata Inicial de 60 dias e relatórios periódicos).

---

## Sino de Avisos e Pendências

No canto superior direito (barra de ferramentas), o **ícone de sino** centraliza duas ferramentas de acompanhamento:

1. **Primeiros passos da Rede**: lista os 6 passos de implantação inicial com atalhos diretos (inclusive para `/estrutura/?aba=3`) para concluir cada etapa faltante.
2. **Pendências de cadastro**: verifica todas as 7 dimensões e aponta exatamente quais blocos de evidência ainda não possuem registros cadastrados, permitindo navegar diretamente para a dimensão correspondente.

!!! warning "Alertas automáticos de reuniões e prazos"
    O sistema monitora automaticamente a régua unificada de prazos (reuniões/checkpoints, seguro-saúde em 30 dias, retorno de bolsas em 60 dias, atualização cadastral pós-retorno em 10 dias para modalidades `OUT` e casos fortuitos/interrupções em 30 dias) e sinaliza com o selo **Falta comprovante** as reuniões já realizadas sem ata PDF ou anexos comprobatórios vinculados.
