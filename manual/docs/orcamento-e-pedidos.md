# Orçamento, Repasses e Pedidos

O módulo **Orçamento** (`/{rede}/orcamento/`) reúne a visão financeira plurianual da rede, os repasses recebidos, a central de solicitações de custeio e as indicações de bolsas.

---

## Visão plurianual e rateio orçamentário

- **Recortes de consulta**: filtre por **Exercício (ano)**, **Fonte** (`CAPES`, `CNPq`, `FAPEG`, outras FAPs ou outras fontes) e **Rubrica** (`Missões de trabalho`, `Ações institucionais`, `Manutenção de projetos`, `Bolsas`).
- **Alertas automáticos**:
  - **Corte de orçamento**: quando o valor aprovado for inferior ao solicitado em determinado recorte, o sistema alerta sobre a necessidade de readequação do Plano de Ação.
  - **Duplicidade de lançamento**: identifica automaticamente linhas idênticas (mesmo exercício, escopo, IES/tema, rubrica, fonte e valor) para evitar contagem dupla no rateio.
- **Cadastro e edição**: os lançamentos de rateio orçamentário utilizam a folha A4 dedicada (`/redes/cadastro.html?colecao=orcamento`).

---

## Central de Pedidos (Solicitações de Custeio)

A criação e edição de solicitações de custeio abrem no formulário A4 (`/redes/cadastro.html?colecao=pedidos`), com cálculo automático, conferência de saldo disponível por rubrica e anexação de comprovantes.

### Fluxo operacional típico

1. **Solicitação**: o membro autorizado preenche os dados da missão/despesa ou custeio vinculado a projeto/tema, com valores e documentos comprobatórios.
2. **Análise e decisão**: apenas o **Comitê Gestor** ou **Comitê Administrativo** (além da Plataforma) podem aprovar, devolver ou rejeitar solicitações.
3. **Execução e prestação de contas**: após aprovação e pagamento/execução, o sistema acompanha os comprovantes finais para compor a **Prestação de contas anual** e **final**.

---

## Indicação de Bolsas (Brasil / Exterior)

O formulário A4 de bolsas (`/redes/cadastro.html?colecao=bolsas`) registra as indicações vinculadas às cotas da rede, associando modalidade, beneficiário, IES, tema, país/destino, interstício de vigência e documentos exigidos (como termos de outorga do bolsista).
