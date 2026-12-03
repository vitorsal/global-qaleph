# Orçamento, Repasses, Despesas e Pedidos

O módulo **Orçamento** (`/{rede}/orcamento/`) reúne a visão financeira plurianual da rede, os repasses recebidos, os medidores do Cartão BB, a central de solicitações de custeio, indicações de bolsas, prestação de contas, devoluções via GRU e contrapartidas.

![Orçamento, Repasses e Pedidos](assets/orcamento.png)

---

## Aba Rubricas e visão plurianual

- **Recortes de consulta**: filtre por **Exercício (ano)**, **Fonte** (`CAPES`, `CNPq`, `FAPEG`, outras FAPs ou outras fontes), **PPG** e **Rubrica** (`Missões de trabalho`, `Ações institucionais`, `Manutenção de projetos`, `Bolsas`).
- **"Onde está o dinheiro"**: apresenta a distribuição por IES e a visão **Por PPG**, além da decomposição do valor **Reservado** por estado.
- **Alertas automáticos**:
  - **Corte de orçamento** e **distribuição equitativa entre IES** (`indice_equidade_ies`).
  - **Duplicidade de lançamento**: identifica automaticamente linhas idênticas (mesmo exercício, escopo, IES/tema, rubrica, fonte e valor).
- **Ações rápidas**: utilize **+ Cadastrar orçamento**, **Cotas de Bolsa** e **Registrar Despesa** diretamente no módulo.

---

## Central de Pedidos e Aprovações

A criação e edição de solicitações de custeio abrem no formulário A4 (`/redes/cadastro.html?colecao=pedidos`), com conferência automática de saldo e anexação de comprovantes.

### Fluxo operacional
1. **Solicitação**: conforme a rubrica e o tema escolhidos, o formulário exibe `Projeto vinculado` (quando há orçamento de projeto no exercício), `PPG vinculado` e `Fonte de recurso` (`CAPES`, `FAP`, `Contrapartida da IES`, `Outra`). Missões nacionais são bloqueadas apenas para fonte `CAPES`, e o câmbio PTAX conta com fallback manual (fonte e data de referência).
2. **Análise e decisão**: o **Comitê Administrativo** decide todas as solicitações, e a **Coordenação de Tema** decide indicações de bolsas no escopo do seu Tema/Projeto (com fila unificada de solicitações e bolsas na central).
3. **Execução, Despesas e Cartão BB**: na aba **Repasses & Execução**, acompanhe os KPIs (`Repassado`, `Executado`, `Saldo em Conta/Cartão`, `Devolvido via GRU`) e os medidores bloqueantes do **Cartão BB** (incluindo saques/dia e habilitação no exterior). Ao lançar uma despesa, o sistema valida automaticamente os subtipos vedados pelo Edital 13.5 / Manual AUXPE e possíveis vínculos de parentesco mediante declaração única de ciência.
4. **Prestação de contas e Devolução via GRU**: submeta a prestação de contas (com tipo, protocolo SEI, relatório técnico e valor executado) para parecer/diligência/aprovação com baixa automática da reserva, e registre devoluções via **GRU** (com número único, natureza e comprovante PDF obrigatório).

---

## Indicação de Bolsas (Brasil / Exterior) e Cotas

- **Cotas de Bolsa**: configure cotas por modalidade, instância de alocação e duração dinâmica (**dias** de 15 a 90 para `Capacitação de Curta Duração` e **meses** em passo `0,5` nas demais).
- **Indicação de Bolsas**: registra as indicações associando modalidade, finalidade da capacitação (vedando cursos de idiomas), beneficiário, IES, instância de alocação/tema, país/destino, interstício e documentos exigidos.

---

## Contrapartidas & FAPs

A aba **Contrapartidas & FAPs** distingue os itens **I–V** (**Compromisso da proposta**) dos itens **VI–VIII** (**Contrapartida obrigatória do Edital**), exibindo matriz de cobertura e contagem de itens obrigatórios faltantes para pré-carregamento.
