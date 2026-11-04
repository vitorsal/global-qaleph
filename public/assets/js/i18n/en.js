/**
 * en.js — o que a interface diz em inglês.
 *
 * A CHAVE É A FRASE EM PORTUGUÊS. Não há `pt-BR.js`: o português mora no
 * código, e este arquivo é a camada por cima. Chave que não estiver aqui
 * aparece em português, que é um degradar aceitável — ao contrário de uma
 * chave crua tipo `riscos.distrib.titulo` vazando para a tela.
 *
 * Consequência prática ao editar: se alguém mudar a frase em português no
 * código, a entrada correspondente aqui deixa de casar e o texto volta ao
 * português sozinho. Não quebra nada, mas some sem avisar — é para isso que
 * serve o conferidor de cobertura.
 *
 * `%{nome}` é parâmetro e tem de sobreviver à tradução. A ordem das palavras
 * ao redor dele pode mudar à vontade; o `%{nome}` em si, não.
 *
 * NÃO TRADUZIR: nome próprio (Global.Qaleph, Qaleph Tecnologia,
 * CAPES-Global.edu), razão social, CNPJ, e-mail, e o texto normativo do Edital
 * 13/2025, que tem trilha própria.
 */
window.CGT_DIC = window.CGT_DIC || {};
window.CGT_DIC.en = {

  /* A TRAVA CONTRA TRADUÇÃO DEFASADA.
   *
   * Para cada documento, a data do texto em português que esta tradução de
   * fato traduziu. A página declara a sua em `data-doc-data`. Divergindo, o
   * i18n.js NÃO traduz e avisa por quê.
   *
   * Isso não é zelo excessivo: tradução atrasada de política de privacidade é
   * pior que tradução nenhuma — ela afirma, em inglês e com cara de oficial,
   * um compromisso que a empresa já mudou. Quem revisar o português tem de
   * mexer aqui, e é essa fricção que impede o dicionário de apodrecer.
   */
  _base: {
    acessibilidade: '2026-08-19',
  },

  /* Rótulos de enum, por domínio. Substituem os `const *_LABEL` das telas. */
  enum: {
  },

  /* Frases da interface. */
  texto: {
    /* ---- Moldura do painel: barra lateral e títulos de tela (nav.js) ----
       "Comitê Gestor" e "Comitê Administrativo" NÃO se traduzem quando são o
       nome do órgão: são instâncias nomeadas no Edital 13/2025, e traduzi-las
       torna o sistema impesquisável contra a norma e cria dois vocabulários
       para a mesma coisa em reunião bilíngue. Aqui não aparecem; quando
       aparecerem, é essa a regra. */
    'Painel de Acompanhamento': 'Monitoring Dashboard',
    'Governança e compromisso institucional': 'Governance and institutional commitment',
    'Cooperação e visibilidade internacional': 'International cooperation and visibility',
    'Internacionalização do currículo': 'Curriculum internationalisation',
    'Internacionalização em casa': 'Internationalisation at home',
    'Mobilidade acadêmica internacional': 'International academic mobility',
    'Produção intelectual internacionalizada': 'Internationalised intellectual output',
    'Ações com setor não acadêmico': 'Engagement with the non-academic sector',
    'Plano de Ação': 'Action Plan',
    'Orçamento e execução': 'Budget and execution',
    'Pedidos': 'Requests',
    'Relatórios': 'Reports',
    'Instrumentos': 'Instruments',
    'Configurações': 'Settings',
    'Estrutura da Rede': 'Network Structure',
    'Dimensões de avaliação': 'Assessment dimensions',
    'Diagnóstico': 'Diagnosis',
    'Convênios internacionais': 'International agreements',
    'Mobilidade acadêmica': 'Academic mobility',
    'Currículo Internacional': 'International Curriculum',
    'Produção científica': 'Scientific output',
    'Comunicação': 'Communication',
    'Gestão de riscos': 'Risk management',
    'Beneficiários': 'Beneficiaries',

    /* Grupos e rótulos curtos da barra lateral.
       "Prestação de contas" não está aqui: já é chave no bloco da landing, e a
       mesma frase é uma chave só. Repetida, a segunda vence em silêncio. */
    'Painel': 'Dashboard',
    'Avaliação · Anexo III': 'Assessment · Annex III',
    'Governança': 'Governance',
    'Execução': 'Execution',
    'Cooperação': 'Cooperation',

    /* Nomes acessíveis da barra — lidos em voz alta, nunca vistos. */
    'Navegação CAPES Global': 'CAPES Global navigation',
    'Ir para o painel': 'Go to the dashboard',
    'Recolher ou expandir a barra lateral': 'Collapse or expand the sidebar',
    'Recolher / expandir': 'Collapse / expand',
    'Currículo internacional': 'International curriculum',
    'Mobilidade': 'Mobility',
    'Produção intelectual': 'Intellectual output',
    'Setor não acadêmico': 'Non-academic sector',
    'Orçamento': 'Budget',

    /* ---- Escopo dos dados (só para quem coordena) ---- */
    'Escopo dos dados': 'Data scope',
    // `%{sigla}` é a sigla da IES e não se traduz — é nome próprio.
    'Somente %{sigla}': '%{sigla} only',
    'Toda a rede': 'The whole network',
    // A chave é a frase INTEIRA, numa linha só — ver a nota do seletor de idioma.
    'Recorte dos dados nesta tela. O contexto comum da rede — painel, plano de ação, temas e projetos — aparece inteiro nos dois.':
      'How the data on this screen is narrowed. Shared network context — dashboard, action plan, themes and projects — appears in full under either option.',

    /* ---- Seletor de idioma ---- */
    'Idioma: %{idioma}. Escolher outro idioma': 'Language: %{idioma}. Choose another language',
    'Idioma da interface': 'Interface language',
    // A chave é a frase INTEIRA, numa linha só. Concatenação vale no valor,
    // mas não na chave: `'a' + 'b':` é erro de sintaxe em objeto literal.
    'Trocar de idioma recarrega a página, e o que você digitou e ainda não salvou será perdido. Continuar?':
      'Switching language reloads the page, and anything you typed but did not save will be lost. Continue?',

    /* ---- Aviso das peças jurídicas ---- */
    'Esta tradução é oferecida por conveniência. A versão em português é a única juridicamente vinculante; havendo divergência, prevalece o texto em português.':
      'This translation is provided for convenience. The Brazilian Portuguese version is the only legally binding one; in case of divergence, the Portuguese text prevails.',
    'Esta tradução está desatualizada em relação ao texto em português, que foi revisado depois dela. Por segurança, a página é mostrada no original.':
      'This translation is out of date: the Portuguese text was revised after it. For safety, the page is shown in the original language.',

    /* ---- Landing (public/redes/index.html) ---- */
    'Global.Qaleph — gestão de redes do CAPES-Global.edu':
      'Global.Qaleph — network management for CAPES-Global.edu',
    'Sistema de gestão para as redes de internacionalização da pós-graduação do programa CAPES-Global.edu: plano de ação, orçamento, bolsas, indicadores e os prazos de prestação de contas.':
      'Management system for the graduate internationalisation networks of the CAPES-Global.edu programme: action plan, budget, scholarships, indicators and accountability deadlines.',
    'O sistema de gestão das redes do CAPES-Global.edu':
      'The management system for CAPES-Global.edu networks',
    'O <strong>Global.Qaleph</strong> reúne num lugar só o que a gestão de uma rede de internacionalização da pós-graduação hoje espalha por dezenas de planilhas — do plano de ação aos prazos de prestação de contas à CAPES.':
      '<strong>Global.Qaleph</strong> brings together in one place what managing a graduate internationalisation network today scatters across dozens of spreadsheets — from the action plan to the accountability deadlines owed to CAPES.',
    'Ele atende as redes aprovadas no Edital CAPES nº 13/2025, formadas por universidades e institutos federais e estaduais de todo o país. Cada rede tem o seu espaço, e nenhuma enxerga os dados da outra.':
      'It serves the networks approved under CAPES Call for Proposals no. 13/2025, formed by federal and state universities and institutes across Brazil. Each network has its own space, and none can see another\'s data.',
    'Plano de ação': 'Action plan',
    'Temas estratégicos, projetos, instituições participantes, ODS e políticas públicas a que cada tema responde.':
      'Strategic themes, projects, participating institutions, SDGs and the public policies each theme answers to.',
    'Orçamento e pedidos': 'Budget and requests',
    'O recurso aprovado por exercício e rubrica, e os pedidos de missão, diária, passagem e bolsa — do envio à aprovação e à prestação de contas.':
      'Funding approved by financial year and budget line, and requests for work missions, per diems, airfare and scholarships — from submission through approval to accountability.',
    'Pessoas e mobilidade': 'People and mobility',
    'Bolsistas e participantes, com os prazos do termo de outorga que produzem devolução de recurso quando estouram.':
      'Scholarship holders and participants, with the grant agreement deadlines that trigger repayment of funds when missed.',
    'Cooperação e produção': 'Cooperation and output',
    'Convênios, parcerias, currículo internacional e a produção científica vinculada a cada tema.':
      'Agreements, partnerships, international curriculum and the scientific output linked to each theme.',
    'Indicadores': 'Indicators',
    'As sete dimensões do Anexo III do edital, com linha de base e acompanhamento semestral.':
      'The seven dimensions of Annex III of the call, with a baseline and half-yearly monitoring.',
    'Prestação de contas': 'Accountability',
    'O cronograma das peças devidas à CAPES, calculado a partir da vigência, com aviso de prazo a quem responde por ele.':
      'The schedule of documents owed to CAPES, calculated from the term of validity, with deadline reminders to whoever is responsible.',
    '<strong>O acesso é por convite.</strong> Não há autocadastro: quem entra foi cadastrado por quem administra uma das redes, e recebe o endereço por e-mail. Se você deveria ter acesso e ainda não tem, procure o Comitê Administrativo da sua rede.':
      '<strong>Access is by invitation.</strong> There is no self-registration: whoever gets in was registered by someone who administers one of the networks, and receives the address by e-mail. If you should have access and do not yet, contact your network\'s Administrative Committee (Comitê Administrativo).',

    /* ---- Rodapé comum às páginas públicas ---- */
    '<a href="/privacidade">Política de Privacidade</a> · <a href="/termos">Termos de Serviço</a> · <a href="/">Página inicial</a>':
      '<a href="/privacidade">Privacy Policy</a> · <a href="/termos">Terms of Service</a> · <a href="/">Home</a>',
    'Global.Qaleph — sistema de gestão para redes do programa CAPES-Global.edu. Desenvolvido e operado por Qaleph Tecnologia Inova Simples I.S. - ME, CNPJ 66.669.846/0001-27. Dúvidas: <a href="mailto:global@qaleph.com">global@qaleph.com</a>.':
      'Global.Qaleph — management system for networks of the CAPES-Global.edu programme. Developed and operated by Qaleph Tecnologia Inova Simples I.S. - ME, CNPJ 66.669.846/0001-27. Questions: <a href="mailto:global@qaleph.com">global@qaleph.com</a>.',

    /* ---- Página de acessibilidade ----
       Os nomes de norma brasileira NÃO se traduzem: e-MAG, LBI, Libras e os
       números de lei e decreto são o endereço da norma. Traduzi-los tornaria a
       página impesquisável contra a fonte. A glosa entre parênteses explica. */
    'Acessibilidade — Global.Qaleph': 'Accessibility — Global.Qaleph',
    'Acessibilidade': 'Accessibility',
    'Última atualização: 19 de agosto de 2026': 'Last updated: 19 August 2026',
    'Nesta página': 'On this page',
    '<a href="#recursos">Recursos disponíveis</a>': '<a href="#recursos">Available features</a>',
    '<a href="#libras">Tradução para Libras</a>': '<a href="#libras">Translation into Libras</a>',
    '<a href="#atalhos">Atalhos de teclado</a>': '<a href="#atalhos">Keyboard shortcuts</a>',
    '<a href="#leitor">Se você usa leitor de tela</a>': '<a href="#leitor">If you use a screen reader</a>',
    '<a href="#padroes">Padrões que seguimos</a>': '<a href="#padroes">Standards we follow</a>',
    '<a href="#limites">O que ainda não está pronto</a>': '<a href="#limites">What is not ready yet</a>',
    '<a href="#relatar">Encontrou uma barreira?</a>': '<a href="#relatar">Found a barrier?</a>',

    'Recursos disponíveis': 'Available features',
    'Em todas as telas do sistema há um botão de acessibilidade no canto inferior esquerdo. Ele abre um painel com:':
      'Every screen in the system has an accessibility button in the bottom left corner. It opens a panel with:',
    '<strong>Alto contraste</strong> — troca a página para preto e branco com links em amarelo, para quem tem baixa visão ou sensibilidade a contraste baixo.':
      '<strong>High contrast</strong> — switches the page to black and white with yellow links, for people with low vision or sensitivity to low contrast.',
    '<strong>Tamanho do texto</strong> — aumenta ou diminui a página inteira, até 60% acima do tamanho normal.':
      '<strong>Text size</strong> — enlarges or shrinks the whole page, up to 60% above normal size.',
    '<strong>Destacar links</strong> — sublinha e engrossa todos os links, para que não dependam só da cor para serem reconhecidos.':
      '<strong>Highlight links</strong> — underlines and thickens every link, so they do not rely on colour alone to be recognised.',
    '<strong>Leitura em voz alta</strong> — lê o conteúdo da tela usando a voz do seu próprio navegador. Se você selecionar um trecho antes de clicar em «Ouvir», ele lê apenas o trecho selecionado.':
      '<strong>Read aloud</strong> — reads the screen using your own browser\'s voice. If you select a passage before clicking «Listen», it reads only the selected passage.',
    'A sua escolha fica guardada neste navegador e continua valendo nas próximas visitas. Ela é independente do modo claro/escuro: ligar o alto contraste não muda o tema, e mudar o tema não desliga o alto contraste.':
      'Your choice is saved in this browser and carries over to your next visits. It is independent of light/dark mode: turning on high contrast does not change the theme, and changing the theme does not turn off high contrast.',

    'Tradução para Libras': 'Translation into Libras',
    'O sistema usa o <strong>VLibras</strong>, a suíte de tradução para Língua Brasileira de Sinais desenvolvida pelo LAViD/UFPB e mantida pelo Governo Federal. O ícone azul do VLibras aparece no lado direito da tela; ao clicar, um avatar traduz para Libras o texto que você selecionar.':
      'The system uses <strong>VLibras</strong>, the translation suite for Libras — Brazilian Sign Language — developed by LAViD/UFPB and maintained by the Brazilian Federal Government. The blue VLibras icon appears on the right-hand side of the screen; when clicked, an avatar translates the text you select into Libras.',
    'O VLibras é carregado a partir de <strong>vlibras.gov.br</strong>. Se esse serviço estiver indisponível, o ícone não aparece e o restante da página continua funcionando normalmente.':
      'VLibras is loaded from <strong>vlibras.gov.br</strong>. If that service is unavailable, the icon does not appear and the rest of the page keeps working normally.',

    'Atalhos de teclado': 'Keyboard shortcuts',
    'Seguimos as teclas de atalho previstas no e-MAG:':
      'We follow the shortcut keys set out in e-MAG, the Brazilian government accessibility model:',
    '<strong>1</strong> — ir para o conteúdo principal': '<strong>1</strong> — go to the main content',
    '<strong>2</strong> — ir para o menu de navegação': '<strong>2</strong> — go to the navigation menu',
    '<strong>3</strong> — ir para a busca': '<strong>3</strong> — go to search',
    '<strong>4</strong> — ir para o rodapé': '<strong>4</strong> — go to the footer',
    'A combinação depende do navegador e do sistema: no Chrome e no Edge em Windows é <strong>Alt</strong> + número; no Firefox, <strong>Alt&nbsp;+&nbsp;Shift</strong> + número; no Safari em macOS, <strong>Control&nbsp;+&nbsp;Option</strong> + número.':
      'The combination depends on the browser and the operating system: in Chrome and Edge on Windows it is <strong>Alt</strong> + number; in Firefox, <strong>Alt&nbsp;+&nbsp;Shift</strong> + number; in Safari on macOS, <strong>Control&nbsp;+&nbsp;Option</strong> + number.',
    'Os atalhos 2, 3 e 4 só existem nas telas que têm, respectivamente, menu, campo de busca e rodapé — o atalho não é anunciado onde não há destino.':
      'Shortcuts 2, 3 and 4 exist only on screens that have, respectively, a menu, a search field and a footer — a shortcut is not announced where there is nowhere to go.',
    'Além disso, ao carregar qualquer tela, a primeira tecla <strong>Tab</strong> revela o link <em>«Pular para o conteúdo»</em>, que salta a navegação e leva direto ao assunto da página.':
      'In addition, on loading any screen the first <strong>Tab</strong> keystroke reveals the <em>«Skip to content»</em> link, which jumps past the navigation and goes straight to the subject of the page.',

    'Se você usa leitor de tela': 'If you use a screen reader',
    'Os recursos do painel acima — inclusive a leitura em voz alta — foram pensados para baixa visão, dislexia e dificuldade de leitura. Eles <strong>não substituem</strong> um leitor de tela, e não é isso que pretendem.':
      'The features in the panel above — including read aloud — were designed for low vision, dyslexia and reading difficulty. They <strong>are not a substitute</strong> for a screen reader, and they do not intend to be.',
    'Se você é cego ou tem baixa visão severa, continue usando o seu leitor de tela habitual — NVDA, JAWS, VoiceOver ou TalkBack. O que fizemos para você está na estrutura das páginas: marcação semântica, região principal identificada, títulos, rótulos nos campos de formulário e texto alternativo nas imagens. Esse trabalho está em andamento e não está completo; a seção seguinte diz exatamente onde ele ainda falha.':
      'If you are blind or have severe low vision, carry on using your usual screen reader — NVDA, JAWS, VoiceOver or TalkBack. What we did for you is in the structure of the pages: semantic markup, an identified main region, headings, labels on form fields and alternative text on images. That work is under way and is not complete; the next section says exactly where it still falls short.',

    'Padrões que seguimos': 'Standards we follow',
    'O Global.Qaleph busca conformidade com:': 'Global.Qaleph aims to conform to:',
    '<strong>e-MAG 3.1</strong> — Modelo de Acessibilidade em Governo Eletrônico':
      '<strong>e-MAG 3.1</strong> — the Brazilian Electronic Government Accessibility Model',
    '<strong>WCAG 2.1, nível AA</strong> — recomendação do W3C, que é a base técnica do e-MAG':
      '<strong>WCAG 2.1, level AA</strong> — the W3C recommendation, which is the technical basis of e-MAG',
    'Isso atende ao que exigem a Lei Brasileira de Inclusão (Lei&nbsp;13.146/2015, art.&nbsp;63), o Decreto&nbsp;5.296/2004 (art.&nbsp;47) e, no caso da Libras, a Lei&nbsp;10.436/2002 e o Decreto&nbsp;5.626/2005.':
      'This meets the requirements of the Brazilian Inclusion Act (Lei&nbsp;13.146/2015, art.&nbsp;63), Decree&nbsp;5.296/2004 (art.&nbsp;47) and, for Libras, Lei&nbsp;10.436/2002 and Decree&nbsp;5.626/2005.',

    'O que ainda não está pronto': 'What is not ready yet',
    'Preferimos declarar as pendências a afirmar uma conformidade que ainda não temos por inteiro. Na data acima:':
      'We would rather state what is outstanding than claim a conformance we do not yet fully have. As of the date above:',
    '<strong>Contraste de cores (WCAG 1.4.3).</strong> Quatro cores do sistema não alcançam a razão de contraste mínima de 4,5:1 sobre o fundo claro: o azul de informação (4,4:1), o âmbar de alerta (3,1:1), o cinza de texto secundário (2,6:1) e o cinza de texto de exemplo em campos de formulário (2,2:1). A correção foi adiada por decisão de projeto, porque muda a identidade visual do sistema inteiro. <strong>Enquanto isso, o modo de alto contraste é a alternativa conforme</strong> — ele substitui todas essas cores.':
      '<strong>Colour contrast (WCAG 1.4.3).</strong> Four system colours fall short of the minimum 4.5:1 contrast ratio against the light background: the information blue (4.4:1), the warning amber (3.1:1), the secondary text grey (2.6:1) and the placeholder text grey in form fields (2.2:1). The fix was deferred by a project decision, because it changes the visual identity of the whole system. <strong>In the meantime, high contrast mode is the conforming alternative</strong> — it replaces all of these colours.',
    '<strong>Rótulos em formulários (WCAG 1.3.1, 3.3.2).</strong> Parte dos campos ainda não tem rótulo associado corretamente, o que faz o leitor de tela anunciá-los sem dizer o que preencher. A correção está em andamento, tela a tela.':
      '<strong>Form labels (WCAG 1.3.1, 3.3.2).</strong> Some fields still lack a correctly associated label, which makes the screen reader announce them without saying what to fill in. The fix is under way, screen by screen.',
    '<strong>Gráficos (WCAG 1.1.1).</strong> Parte dos gráficos ainda não oferece os dados em forma de texto ou tabela. Se você precisar de um número que só aparece num gráfico, peça pelo contato abaixo e nós enviamos.':
      '<strong>Charts (WCAG 1.1.1).</strong> Some charts do not yet offer their data as text or a table. If you need a figure that appears only in a chart, ask via the contact below and we will send it.',

    'Encontrou uma barreira?': 'Found a barrier?',
    'Se alguma parte do sistema impediu você de fazer o que precisava, queremos saber — inclusive se não estiver na lista acima.':
      'If any part of the system stopped you doing what you needed, we want to know — including if it is not on the list above.',
    'Escreva para <a href="mailto:global@qaleph.com">global@qaleph.com</a>. Ajuda muito se você contar: em que tela estava, o que tentou fazer, e qual tecnologia assistiva usa (leitor de tela, ampliador, navegação só por teclado). Nas telas internas do sistema, o botão «Suporte» no canto inferior direito envia essas informações automaticamente junto com o seu relato.':
      'Write to <a href="mailto:global@qaleph.com">global@qaleph.com</a>. It helps a great deal if you tell us: which screen you were on, what you were trying to do, and which assistive technology you use (screen reader, magnifier, keyboard-only navigation). On the system\'s internal screens, the «Support» button in the bottom right corner sends this information automatically along with your report.',
  },
};
