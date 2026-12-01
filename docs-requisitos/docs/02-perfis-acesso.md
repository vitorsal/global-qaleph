<!-- GERADO AUTOMATICAMENTE por scripts/gerar_docs_requisitos.py
     Fonte: docs/specs/requisitos.md — não edite este arquivo à mão. -->

# 2. Usuários e Controle de Acesso

## 2.1. Perfis de Usuário (Atores)
O sistema contemplará sete perfis distintos de acesso, alinhados à estrutura de governança do Programa CAPES-Global.edu:

1. **Administrador do Sistema:** Responsável pela configuração técnica da plataforma, parametrização de regras do edital (modalidades, cotas, rubricas), gestão de usuários e manutenção de permissões.
2. **Comitê Gestor:** Instância de governança da Rede, formada obrigatoriamente por um (1) Pró-Reitor de Pesquisa e Pós-Graduação (ou equivalente) e um (1) responsável pelo setor de Relações Internacionais de cada IES/IP participante (Coordenadora e Associadas). Aprova diretrizes, indica o Comitê Administrativo e os Coordenadores de Tema, e acompanha os indicadores globais.
3. **Comitê Administrativo:** Instância administrativa indicada pelo Comitê Gestor, composta por representantes das pró-reitorias de pesquisa e pós-graduação e das áreas de relações internacionais. Apoia a operacionalização dos editais, gerenciamento das bolsas, conferência documental, controle orçamentário e emissão de relatórios.
4. **Coordenação de Tema Estratégico:** Pesquisador/gestor indicado pelo Comitê Gestor (vinculado à IES Coordenadora ou Associada) responsável pela condução e integração das ações de um Tema Estratégico da Rede, validação/aprovação de indicações de bolsas e indicação dos Coordenadores de Projeto.
5. **Representante de Programa (PPG):** Coordenador ou representante de Programa de Pós-Graduação stricto sensu participante da proposta de Rede aprovada, responsável por indicar bolsistas, acompanhar o orçamento/cotas do programa e monitorar as ações de seus docentes, discentes e técnicos.
6. **Coordenador de Projeto / Responsável por Ação:** Docente ou pesquisador indicado pela Coordenação de Tema, responsável pela condução das atividades de ensino, pesquisa, extensão e formação de um Projeto de Pesquisa em Cooperação Internacional ou ação específica (como missões de trabalho e eventos), gerenciando recursos de custeio/auxílio ao pesquisador e prestando contas.
7. **Beneficiário:** Participante contemplado com bolsa ou auxílio nas modalidades do Programa — incluindo Pós-graduandos (mestrado e doutorado, mantida a exigência de doutorado apenas nas modalidades *Doutorado Sanduíche*), Docentes e Pesquisadores (inclusive aposentados formalmente vinculados ao PPG, em missões de trabalho), Técnicos administrativos/técnicos vinculados à pós-graduação e Pesquisadores/Doutores residentes no exterior (modalidades *inbound*). Acessa a plataforma para complementar cadastro, enviar documentos comprobatórios e consultar sua situação.


## 2.2. Cadastro e Autenticação
* **Provedores de Autenticação (MVP):** Login federado via **Google OAuth** e **Microsoft OAuth** (facilitando o uso de contas institucionais acadêmicas e de pesquisadores estrangeiros).
* **Evolução Prevista (Roadmap):** Integração futura com autenticação **Gov.br**.
* **Fluxo de Provisionamento:** Os usuários são vinculados/indicados por perfis de gestão superiores (ex.: Administrador cadastra o Comitê Gestor; Representante de PPG indica o Beneficiário) e recebem convite por e-mail para ativar o acesso com sua conta Google ou Microsoft.

## 2.3. Matriz de Permissões e Visibilidade de Dados

### Regra Geral de Visibilidade
* **Dimensões e Indicadores da Rede (Visão Macro):** Os painéis consolidados das dimensões da internacionalização (fluxos de mobilidade, indicadores de publicação e panorama geral) são visíveis para **todos os perfis autenticados** no nível de **toda a Rede**.
* **Detalhamento Financeiro e Operacional (Visão Restrita):** O acesso aos dados detalhados de gastos, saldos, programas e temas respeita o escopo de vinculação de cada usuário (seu PPG, seu Tema Estratégico ou sua IES), exceto para as instâncias de gestão central da Rede.

### Permissões por Perfil

| Perfil | Escopo de Dados | Principais Ações e Aprovações |
| :--- | :--- | :--- |
| **Administrador do Sistema** | Toda a Rede | Gerencia usuários, perfis, parâmetros do edital, rubricas e configurações técnicas. |
| **Comitê Gestor** | Toda a Rede | Visualiza todos os dados operacionais e financeiros; delibera sobre ações e solicita gastos de gestão da Rede. |
| **Comitê Administrativo** | Toda a Rede | Operacionaliza editais e bolsas; **aprova os pedidos de custeio dos Temas e Projetos** (item 3.3 B), os **gastos vinculados ao Comitê Gestor** e as **indicações de bolsas de cotas alocadas no Comitê Gestor** (item 3.3 A.4); confere documentos e gera relatórios. |
| **Coordenação de Tema Estratégico** | Seu Tema Estratégico | Visualiza saldos, ações e gastos do seu tema; **aprova indicações de bolsas e ações** vinculadas ao tema; indica coordenadores de projeto. |
| **Representante de Programa (PPG)** | Seu PPG / IES | Visualiza orçamento e ações do seu programa; **realiza indicações de bolsistas e pedidos de custeio**. |
| **Coordenador de Projeto / Ação** | Seu Projeto / Ação | Gerencia atividades e recursos de custeio/auxílio da sua ação; **solicita recursos de custeio** nas rubricas `Manutenção de projetos` e `Missões de trabalho` temáticas (**Formulário 9.3**, item 3.3 B), restrito ao saldo do seu Projeto; acompanha saldos e submete a prestação de contas (**Formulários 9.10 e 9.11**). *Quando a Rede ainda não possuir Projetos de Cooperação cadastrados no exercício, o perfil **não é habilitado** e sua permissão operacional permanece **unificada sob a Coordenação de Tema Estratégico**, que solicita diretamente no saldo do Tema.* |
| **Beneficiário** | Próprio Cadastro | Após receber aviso de indicação, **cadastra/complementa seus dados pessoais**, anexa documentos comprobatórios e acompanha seu status. |

### Regras de Acumulação de Perfis, Segregação de Funções e Privacidade (LGPD)
* **Acumulação de Perfis e Escopos (Multi-Papel):** Um mesmo usuário pode deter múltiplos vínculos simultâneos na Rede (ex.: docente que atua como *Representante de Programa (PPG)* e *Coordenação de Tema Estratégico*, ou *Pró-Reitor* no Comitê Gestor que também atua como *Coordenador de Projeto*, conforme Edital item 17.6). O sistema aplica a **união aditiva de permissões** vinculada ao escopo de cada papel (com seletor rápido de contexto ativo no cabeçalho), preservando **travas obrigatórias de segregação de funções (conflito de interesses)**: nenhum usuário pode aprovar indicação de bolsa ou pedido de custeio em que figure como solicitante, beneficiário ou parente até 3º grau, nem atuar como avaliador em seleção interna na qual concorra (Edital item 17.6 e Anexo X).
* **Mascaramento de Dados Pessoais e Sensíveis nas Visões Abertas:** Embora os painéis consolidados das 7 dimensões sejam visíveis a todos os perfis autenticados da Rede (`Regra Geral de Visibilidade`), as tabelas nominais das abas operacionais (`Estrangeiros`, `Afastamentos e bolsas`, `Missões de trabalho`) **ocultam ou mascaram** identificadores pessoais (`CPF`, `Passaporte`), dados bancários, endereço, telefone, e-mail pessoal e atributos sensíveis (`gênero`, `raça/cor`, `PcD`, `faixa socioeconômica`) para usuários fora do escopo direto de gestão daquele registro. Tais informações permanecem acessíveis exclusivamente ao próprio titular (`Beneficiário`), às instâncias centrais da Rede (`Comitê Gestor`, `Comitê Administrativo`, `Administrador`) e, no limite necessário à conferência documental, ao gestor responsável pelo respectivo PPG, Tema ou Projeto, com registro obrigatório na trilha de auditoria (`Seção 4.3`).


---
