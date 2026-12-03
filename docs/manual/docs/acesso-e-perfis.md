# Acesso, Autenticação e Perfis

O sistema adota arquitetura **multi-rede**: cada rede opera de forma isolada a partir do primeiro segmento da URL (`/{rede}/painel/`, `/{rede}/estrutura/`, etc.), com controle de acesso baseado no vínculo do usuário com a rede.

---

## Como acessar o sistema

1. Acesse o portal principal e selecione a sua rede (ou entre diretamente pela URL `/{rede}/painel/`).
2. Clique em **Entrar com Google** ou **Entrar com Microsoft** (conforme os provedores ativos na plataforma) utilizando o e-mail cadastrado pelo Comitê Gestor ou Comitê Administrativo na aba **Governança e comitês** de **Estrutura da Rede**.
3. Caso o seu e-mail ainda não esteja vinculado à rede, solicite a inclusão à coordenação da rede.

!!! info "Sessão e segurança"
    A sessão permanece ativa durante o período configurado pela plataforma e conta com proteção automática por inatividade. Em computadores compartilhados, utilize sempre **Menu da conta → Sair** ao encerrar o uso.

---

## Controles da barra superior e lateral

- **Idioma (`PT / EN / ES / FR / 中文`)**: alterna a interface do sistema entre Português, Inglês, Espanhol, Francês e Chinês Simplificado (incluindo tradução completa PT-BR / EN no espaço do beneficiário e em Meus dados).
- **Seletor de contexto multi-papel**: membros com mais de um vínculo na mesma rede podem alternar o contexto ativo; a barra de navegação combina as permissões dos papéis vinculados.
- **Filtro de escopo** *(para membros vinculados a uma IES específica)*: permite alternar a visualização entre **Somente {IES}** (dados da própria instituição) e **Toda a rede**.
- **Sino de avisos**: abre o painel rápido com pendências de cadastro por dimensão e acesso ao roteiro de implantação.
- **Modo escuro**: alterna o tema visual da plataforma no rodapé da barra lateral.
- **Recolher barra lateral**: reduz o menu lateral para ícones, ampliando a área útil de leitura em tabelas e gráficos.

---

## Perfis de acesso e permissões

Cada membro vinculado à rede recebe uma ou mais funções que determinam quais telas ficam visíveis na barra lateral e quais registros podem ser criados ou editados:

| Perfil | Menus principais visíveis | Escopo de atuação |
|---|---|---|
| **Admin do Sistema (Plataforma)** | Todos os módulos + `/plataforma/` | Administração global das redes e configurações da plataforma |
| **Comitê Gestor** *(Pró-Reitoria / RI)* | Painel, Orçamento, Plano de Ação, D1–D7, Relatórios, Estrutura da Rede | Gestão completa da rede, aprovação/parecer de pedidos e prestação de contas, estrutura, termos e relatórios |
| **Comitê Administrativo** | Painel, Orçamento, Plano de Ação, D1–D7, Relatórios, Estrutura da Rede | Operação administrativa completa da rede, aprovação plena de solicitações e gestão de equipe/estrutura |
| **Coordenação de Tema** | Painel, Orçamento, Plano de Ação, D2–D7, Relatórios | Gestão de ações/projetos, reuniões/checkpoints, registros do seu Tema Estratégico e decisão em indicações de bolsas do tema/projeto |
| **Representante de Programa (PPG)** | Painel, Orçamento, D2–D7, Relatórios | Lançamento de evidências operacionais nas dimensões D2–D7 e solicitações no escopo da sua IES |
| **Responsável pelo Plano de Ação** *(Coord. de Projeto)* | Painel, Plano de Ação, Orçamento e Relatórios *(quando há projetos no exercício)* | Acompanhamento das ações/projetos sob sua responsabilidade, solicitações de custeio nas rubricas do projeto e prestação de contas/GRU |
| **Beneficiário(a)** | Minhas Bolsas, Meus Dados | Acompanhamento das próprias bolsas, prazos regulatórios, atualização cadastral pós-retorno, ocorrências e prestação de contas |

!!! note "Formulários no formato A4"
    Os cadastros extensos do sistema abrem na página dedicada em formato **Folha A4** (`/redes/cadastro.html`), com agrupamento por famílias de campos, validação em tempo real, botão **Imprimir / Salvar PDF** na barra superior e retorno automático para a tela de origem ao salvar ou cancelar.
