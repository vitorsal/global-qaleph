/**
 * es.js — o que a interface diz em espanhol.
 *
 * Ver o cabeçalho de `en.js`: a chave é a frase em português, o português mora
 * no código, e chave ausente degrada para o português.
 *
 * O espanhol é traduzido a partir do inglês já revisado, não do português: o
 * inglês passa primeiro pela revisão e é nele que as ambiguidades do original
 * aparecem — quando uma frase em português admite duas leituras, quem traduz
 * para o inglês pergunta, e a resposta serve para os dois idiomas.
 */
window.CGT_DIC = window.CGT_DIC || {};
window.CGT_DIC.es = {

  /* Trava contra tradução defasada. Ver o cabeçalho de `en.js`. */
  _base: {
    acessibilidade: '2026-08-19',
  },

  enum: {
  },

  texto: {
    /* ---- Marco del panel: barra lateral y títulos de pantalla (nav.js) ----
       "Comitê Gestor" y "Comitê Administrativo" NO se traducen cuando son el
       nombre del órgano: son instancias nombradas en la Convocatoria 13/2025.
       Aquí no aparecen; cuando aparezcan, esa es la regla. */
    'Painel de Acompanhamento': 'Panel de Seguimiento',
    'Governança e compromisso institucional': 'Gobernanza y compromiso institucional',
    'Cooperação e visibilidade internacional': 'Cooperación y visibilidad internacional',
    'Internacionalização do currículo': 'Internacionalización del currículo',
    'Internacionalização em casa': 'Internacionalización en casa',
    'Mobilidade acadêmica internacional': 'Movilidad académica internacional',
    'Produção intelectual internacionalizada': 'Producción intelectual internacionalizada',
    'Ações com setor não acadêmico': 'Acciones con el sector no académico',
    'Plano de Ação': 'Plan de Acción',
    'Orçamento e execução': 'Presupuesto y ejecución',
    'Pedidos': 'Solicitudes',
    'Relatórios': 'Informes',
    'Instrumentos': 'Instrumentos',
    'Configurações': 'Configuración',
    'Estrutura da Rede': 'Estructura de la Red',
    'Dimensões de avaliação': 'Dimensiones de evaluación',
    'Diagnóstico': 'Diagnóstico',
    'Convênios internacionais': 'Convenios internacionales',
    'Mobilidade acadêmica': 'Movilidad académica',
    'Currículo Internacional': 'Currículo Internacional',
    'Produção científica': 'Producción científica',
    'Comunicação': 'Comunicación',
    'Gestão de riscos': 'Gestión de riesgos',
    'Beneficiários': 'Beneficiarios',

    /* Grupos y rótulos cortos de la barra lateral. "Prestação de contas" ya es
       clave en el bloque de la landing — la misma frase es una sola clave. */
    'Painel': 'Panel',
    'Avaliação · Anexo III': 'Evaluación · Anexo III',
    'Governança': 'Gobernanza',
    'Execução': 'Ejecución',
    'Cooperação': 'Cooperación',

    /* Nombres accesibles de la barra — se leen en voz alta, no se ven. */
    'Navegação CAPES Global': 'Navegación CAPES Global',
    'Ir para o painel': 'Ir al panel',
    'Recolher ou expandir a barra lateral': 'Contraer o expandir la barra lateral',
    'Recolher / expandir': 'Contraer / expandir',
    'Currículo internacional': 'Currículo internacional',
    'Mobilidade': 'Movilidad',
    'Produção intelectual': 'Producción intelectual',
    'Setor não acadêmico': 'Sector no académico',
    'Orçamento': 'Presupuesto',

    /* ---- Alcance de los datos (solo para quien coordina) ---- */
    'Escopo dos dados': 'Alcance de los datos',
    // `%{sigla}` es la sigla de la IES y no se traduce — es nombre propio.
    'Somente %{sigla}': 'Solo %{sigla}',
    'Toda a rede': 'Toda la red',
    // Chave numa linha só — ver `en.js`.
    'Recorte dos dados nesta tela. O contexto comum da rede — painel, plano de ação, temas e projetos — aparece inteiro nos dois.':
      'Recorte de los datos en esta pantalla. El contexto común de la red — panel, plan de acción, temas y proyectos — aparece entero en las dos opciones.',

    /* ---- Selector de idioma ---- */
    'Idioma: %{idioma}. Escolher outro idioma': 'Idioma: %{idioma}. Elegir otro idioma',
    'Idioma da interface': 'Idioma de la interfaz',
    // Chave numa linha só — ver `en.js`.
    'Trocar de idioma recarrega a página, e o que você digitou e ainda não salvou será perdido. Continuar?':
      'Cambiar de idioma recarga la página, y lo que haya escrito y no haya guardado se perderá. ¿Continuar?',

    /* ---- Aviso de las piezas jurídicas ---- */
    'Esta tradução é oferecida por conveniência. A versão em português é a única juridicamente vinculante; havendo divergência, prevalece o texto em português.':
      'Esta traducción se ofrece por conveniencia. La versión en portugués es la única jurídicamente vinculante; en caso de divergencia, prevalece el texto en portugués.',
    'Esta tradução está desatualizada em relação ao texto em português, que foi revisado depois dela. Por segurança, a página é mostrada no original.':
      'Esta traducción está desactualizada respecto al texto en portugués, que fue revisado después. Por seguridad, la página se muestra en el original.',

    /* ---- Landing ---- */
    'Global.Qaleph — gestão de redes do CAPES-Global.edu':
      'Global.Qaleph — gestión de redes del CAPES-Global.edu',
    'Sistema de gestão para as redes de internacionalização da pós-graduação do programa CAPES-Global.edu: plano de ação, orçamento, bolsas, indicadores e os prazos de prestação de contas.':
      'Sistema de gestión para las redes de internacionalización del posgrado del programa CAPES-Global.edu: plan de acción, presupuesto, becas, indicadores y los plazos de rendición de cuentas.',
    'O sistema de gestão das redes do CAPES-Global.edu':
      'El sistema de gestión de las redes del CAPES-Global.edu',
    'O <strong>Global.Qaleph</strong> reúne num lugar só o que a gestão de uma rede de internacionalização da pós-graduação hoje espalha por dezenas de planilhas — do plano de ação aos prazos de prestação de contas à CAPES.':
      '<strong>Global.Qaleph</strong> reúne en un solo lugar lo que hoy la gestión de una red de internacionalización del posgrado dispersa en decenas de planillas — desde el plan de acción hasta los plazos de rendición de cuentas ante la CAPES.',
    'Ele atende as redes aprovadas no Edital CAPES nº 13/2025, formadas por universidades e institutos federais e estaduais de todo o país. Cada rede tem o seu espaço, e nenhuma enxerga os dados da outra.':
      'Atiende a las redes aprobadas en la Convocatoria CAPES n.º 13/2025, formadas por universidades e institutos federales y estaduales de todo Brasil. Cada red tiene su propio espacio, y ninguna ve los datos de otra.',
    'Plano de ação': 'Plan de acción',
    'Temas estratégicos, projetos, instituições participantes, ODS e políticas públicas a que cada tema responde.':
      'Temas estratégicos, proyectos, instituciones participantes, ODS y políticas públicas a las que responde cada tema.',
    'Orçamento e pedidos': 'Presupuesto y solicitudes',
    'O recurso aprovado por exercício e rubrica, e os pedidos de missão, diária, passagem e bolsa — do envio à aprovação e à prestação de contas.':
      'El recurso aprobado por ejercicio y rubro, y las solicitudes de misión, viático, pasaje y beca — desde el envío hasta la aprobación y la rendición de cuentas.',
    'Pessoas e mobilidade': 'Personas y movilidad',
    'Bolsistas e participantes, com os prazos do termo de outorga que produzem devolução de recurso quando estouram.':
      'Becarios y participantes, con los plazos del convenio de otorgamiento que obligan a devolver recursos cuando se incumplen.',
    'Cooperação e produção': 'Cooperación y producción',
    'Convênios, parcerias, currículo internacional e a produção científica vinculada a cada tema.':
      'Convenios, alianzas, currículo internacional y la producción científica vinculada a cada tema.',
    'Indicadores': 'Indicadores',
    'As sete dimensões do Anexo III do edital, com linha de base e acompanhamento semestral.':
      'Las siete dimensiones del Anexo III de la convocatoria, con línea de base y seguimiento semestral.',
    'Prestação de contas': 'Rendición de cuentas',
    'O cronograma das peças devidas à CAPES, calculado a partir da vigência, com aviso de prazo a quem responde por ele.':
      'El cronograma de los documentos debidos a la CAPES, calculado a partir de la vigencia, con aviso de plazo a quien responde por él.',
    '<strong>O acesso é por convite.</strong> Não há autocadastro: quem entra foi cadastrado por quem administra uma das redes, e recebe o endereço por e-mail. Se você deveria ter acesso e ainda não tem, procure o Comitê Administrativo da sua rede.':
      '<strong>El acceso es por invitación.</strong> No hay autorregistro: quien entra fue registrado por quien administra una de las redes, y recibe la dirección por correo electrónico. Si usted debería tener acceso y aún no lo tiene, contacte al Comité Administrativo (Comitê Administrativo) de su red.',

    /* ---- Pie común de las páginas públicas ---- */
    '<a href="/privacidade">Política de Privacidade</a> · <a href="/termos">Termos de Serviço</a> · <a href="/">Página inicial</a>':
      '<a href="/privacidade">Política de Privacidad</a> · <a href="/termos">Términos de Servicio</a> · <a href="/">Inicio</a>',
    'Global.Qaleph — sistema de gestão para redes do programa CAPES-Global.edu. Desenvolvido e operado por Qaleph Tecnologia Inova Simples I.S. - ME, CNPJ 66.669.846/0001-27. Dúvidas: <a href="mailto:global@qaleph.com">global@qaleph.com</a>.':
      'Global.Qaleph — sistema de gestión para redes del programa CAPES-Global.edu. Desarrollado y operado por Qaleph Tecnologia Inova Simples I.S. - ME, CNPJ 66.669.846/0001-27. Consultas: <a href="mailto:global@qaleph.com">global@qaleph.com</a>.',

    /* ---- Página de accesibilidad ----
       Los nombres de norma brasileña NO se traducen: e-MAG, LBI, Libras y los
       números de ley y decreto son la dirección de la norma. La glosa entre
       paréntesis explica de qué se trata. */
    'Acessibilidade — Global.Qaleph': 'Accesibilidad — Global.Qaleph',
    'Acessibilidade': 'Accesibilidad',
    'Última atualização: 19 de agosto de 2026': 'Última actualización: 19 de agosto de 2026',
    'Nesta página': 'En esta página',
    '<a href="#recursos">Recursos disponíveis</a>': '<a href="#recursos">Recursos disponibles</a>',
    '<a href="#libras">Tradução para Libras</a>': '<a href="#libras">Traducción a Libras</a>',
    '<a href="#atalhos">Atalhos de teclado</a>': '<a href="#atalhos">Atajos de teclado</a>',
    '<a href="#leitor">Se você usa leitor de tela</a>': '<a href="#leitor">Si usa lector de pantalla</a>',
    '<a href="#padroes">Padrões que seguimos</a>': '<a href="#padroes">Estándares que seguimos</a>',
    '<a href="#limites">O que ainda não está pronto</a>': '<a href="#limites">Lo que aún no está listo</a>',
    '<a href="#relatar">Encontrou uma barreira?</a>': '<a href="#relatar">¿Encontró una barrera?</a>',

    'Recursos disponíveis': 'Recursos disponibles',
    'Em todas as telas do sistema há um botão de acessibilidade no canto inferior esquerdo. Ele abre um painel com:':
      'En todas las pantallas del sistema hay un botón de accesibilidad en la esquina inferior izquierda. Abre un panel con:',
    '<strong>Alto contraste</strong> — troca a página para preto e branco com links em amarelo, para quem tem baixa visão ou sensibilidade a contraste baixo.':
      '<strong>Alto contraste</strong> — cambia la página a blanco y negro con enlaces en amarillo, para quienes tienen baja visión o sensibilidad al contraste bajo.',
    '<strong>Tamanho do texto</strong> — aumenta ou diminui a página inteira, até 60% acima do tamanho normal.':
      '<strong>Tamaño del texto</strong> — amplía o reduce toda la página, hasta un 60% por encima del tamaño normal.',
    '<strong>Destacar links</strong> — sublinha e engrossa todos os links, para que não dependam só da cor para serem reconhecidos.':
      '<strong>Destacar enlaces</strong> — subraya y engrosa todos los enlaces, para que no dependan solo del color para ser reconocidos.',
    '<strong>Leitura em voz alta</strong> — lê o conteúdo da tela usando a voz do seu próprio navegador. Se você selecionar um trecho antes de clicar em «Ouvir», ele lê apenas o trecho selecionado.':
      '<strong>Lectura en voz alta</strong> — lee el contenido de la pantalla usando la voz de su propio navegador. Si selecciona un fragmento antes de hacer clic en «Escuchar», lee solo el fragmento seleccionado.',
    'A sua escolha fica guardada neste navegador e continua valendo nas próximas visitas. Ela é independente do modo claro/escuro: ligar o alto contraste não muda o tema, e mudar o tema não desliga o alto contraste.':
      'Su elección queda guardada en este navegador y sigue vigente en las próximas visitas. Es independiente del modo claro/oscuro: activar el alto contraste no cambia el tema, y cambiar el tema no desactiva el alto contraste.',

    'Tradução para Libras': 'Traducción a Libras',
    'O sistema usa o <strong>VLibras</strong>, a suíte de tradução para Língua Brasileira de Sinais desenvolvida pelo LAViD/UFPB e mantida pelo Governo Federal. O ícone azul do VLibras aparece no lado direito da tela; ao clicar, um avatar traduz para Libras o texto que você selecionar.':
      'El sistema usa <strong>VLibras</strong>, la suite de traducción a Libras — la Lengua Brasileña de Señas — desarrollada por el LAViD/UFPB y mantenida por el Gobierno Federal de Brasil. El ícono azul de VLibras aparece en el lado derecho de la pantalla; al hacer clic, un avatar traduce a Libras el texto que usted seleccione.',
    'O VLibras é carregado a partir de <strong>vlibras.gov.br</strong>. Se esse serviço estiver indisponível, o ícone não aparece e o restante da página continua funcionando normalmente.':
      'VLibras se carga desde <strong>vlibras.gov.br</strong>. Si ese servicio no está disponible, el ícono no aparece y el resto de la página sigue funcionando con normalidad.',

    'Atalhos de teclado': 'Atajos de teclado',
    'Seguimos as teclas de atalho previstas no e-MAG:':
      'Seguimos las teclas de atajo previstas en el e-MAG, el modelo de accesibilidad del gobierno brasileño:',
    '<strong>1</strong> — ir para o conteúdo principal': '<strong>1</strong> — ir al contenido principal',
    '<strong>2</strong> — ir para o menu de navegação': '<strong>2</strong> — ir al menú de navegación',
    '<strong>3</strong> — ir para a busca': '<strong>3</strong> — ir a la búsqueda',
    '<strong>4</strong> — ir para o rodapé': '<strong>4</strong> — ir al pie de página',
    'A combinação depende do navegador e do sistema: no Chrome e no Edge em Windows é <strong>Alt</strong> + número; no Firefox, <strong>Alt&nbsp;+&nbsp;Shift</strong> + número; no Safari em macOS, <strong>Control&nbsp;+&nbsp;Option</strong> + número.':
      'La combinación depende del navegador y del sistema: en Chrome y Edge en Windows es <strong>Alt</strong> + número; en Firefox, <strong>Alt&nbsp;+&nbsp;Shift</strong> + número; en Safari en macOS, <strong>Control&nbsp;+&nbsp;Option</strong> + número.',
    'Os atalhos 2, 3 e 4 só existem nas telas que têm, respectivamente, menu, campo de busca e rodapé — o atalho não é anunciado onde não há destino.':
      'Los atajos 2, 3 y 4 solo existen en las pantallas que tienen, respectivamente, menú, campo de búsqueda y pie de página — el atajo no se anuncia donde no hay destino.',
    'Além disso, ao carregar qualquer tela, a primeira tecla <strong>Tab</strong> revela o link <em>«Pular para o conteúdo»</em>, que salta a navegação e leva direto ao assunto da página.':
      'Además, al cargar cualquier pantalla, la primera tecla <strong>Tab</strong> revela el enlace <em>«Saltar al contenido»</em>, que se salta la navegación y lleva directamente al asunto de la página.',

    'Se você usa leitor de tela': 'Si usa lector de pantalla',
    'Os recursos do painel acima — inclusive a leitura em voz alta — foram pensados para baixa visão, dislexia e dificuldade de leitura. Eles <strong>não substituem</strong> um leitor de tela, e não é isso que pretendem.':
      'Los recursos del panel anterior — incluida la lectura en voz alta — fueron pensados para baja visión, dislexia y dificultad de lectura. <strong>No sustituyen</strong> a un lector de pantalla, y no es esa su intención.',
    'Se você é cego ou tem baixa visão severa, continue usando o seu leitor de tela habitual — NVDA, JAWS, VoiceOver ou TalkBack. O que fizemos para você está na estrutura das páginas: marcação semântica, região principal identificada, títulos, rótulos nos campos de formulário e texto alternativo nas imagens. Esse trabalho está em andamento e não está completo; a seção seguinte diz exatamente onde ele ainda falha.':
      'Si usted es ciego o tiene baja visión severa, siga usando su lector de pantalla habitual — NVDA, JAWS, VoiceOver o TalkBack. Lo que hicimos para usted está en la estructura de las páginas: marcado semántico, región principal identificada, encabezados, etiquetas en los campos de formulario y texto alternativo en las imágenes. Ese trabajo está en curso y no está completo; la sección siguiente dice exactamente dónde todavía falla.',

    'Padrões que seguimos': 'Estándares que seguimos',
    'O Global.Qaleph busca conformidade com:': 'Global.Qaleph busca conformidad con:',
    '<strong>e-MAG 3.1</strong> — Modelo de Acessibilidade em Governo Eletrônico':
      '<strong>e-MAG 3.1</strong> — el Modelo de Accesibilidad en Gobierno Electrónico de Brasil',
    '<strong>WCAG 2.1, nível AA</strong> — recomendação do W3C, que é a base técnica do e-MAG':
      '<strong>WCAG 2.1, nivel AA</strong> — la recomendación del W3C, que es la base técnica del e-MAG',
    'Isso atende ao que exigem a Lei Brasileira de Inclusão (Lei&nbsp;13.146/2015, art.&nbsp;63), o Decreto&nbsp;5.296/2004 (art.&nbsp;47) e, no caso da Libras, a Lei&nbsp;10.436/2002 e o Decreto&nbsp;5.626/2005.':
      'Esto cumple con lo que exigen la Ley Brasileña de Inclusión (Lei&nbsp;13.146/2015, art.&nbsp;63), el Decreto&nbsp;5.296/2004 (art.&nbsp;47) y, en el caso de Libras, la Lei&nbsp;10.436/2002 y el Decreto&nbsp;5.626/2005.',

    'O que ainda não está pronto': 'Lo que aún no está listo',
    'Preferimos declarar as pendências a afirmar uma conformidade que ainda não temos por inteiro. Na data acima:':
      'Preferimos declarar lo pendiente antes que afirmar una conformidad que todavía no tenemos por completo. A la fecha indicada arriba:',
    '<strong>Contraste de cores (WCAG 1.4.3).</strong> Quatro cores do sistema não alcançam a razão de contraste mínima de 4,5:1 sobre o fundo claro: o azul de informação (4,4:1), o âmbar de alerta (3,1:1), o cinza de texto secundário (2,6:1) e o cinza de texto de exemplo em campos de formulário (2,2:1). A correção foi adiada por decisão de projeto, porque muda a identidade visual do sistema inteiro. <strong>Enquanto isso, o modo de alto contraste é a alternativa conforme</strong> — ele substitui todas essas cores.':
      '<strong>Contraste de colores (WCAG 1.4.3).</strong> Cuatro colores del sistema no alcanzan la razón de contraste mínima de 4,5:1 sobre el fondo claro: el azul de información (4,4:1), el ámbar de alerta (3,1:1), el gris de texto secundario (2,6:1) y el gris del texto de ejemplo en los campos de formulario (2,2:1). La corrección se aplazó por decisión de proyecto, porque cambia la identidad visual de todo el sistema. <strong>Mientras tanto, el modo de alto contraste es la alternativa conforme</strong> — sustituye todos esos colores.',
    '<strong>Rótulos em formulários (WCAG 1.3.1, 3.3.2).</strong> Parte dos campos ainda não tem rótulo associado corretamente, o que faz o leitor de tela anunciá-los sem dizer o que preencher. A correção está em andamento, tela a tela.':
      '<strong>Etiquetas en formularios (WCAG 1.3.1, 3.3.2).</strong> Parte de los campos aún no tiene una etiqueta asociada correctamente, lo que hace que el lector de pantalla los anuncie sin decir qué completar. La corrección está en curso, pantalla por pantalla.',
    '<strong>Gráficos (WCAG 1.1.1).</strong> Parte dos gráficos ainda não oferece os dados em forma de texto ou tabela. Se você precisar de um número que só aparece num gráfico, peça pelo contato abaixo e nós enviamos.':
      '<strong>Gráficos (WCAG 1.1.1).</strong> Parte de los gráficos aún no ofrece los datos en forma de texto o tabla. Si necesita una cifra que solo aparece en un gráfico, pídala por el contacto de abajo y se la enviamos.',

    'Encontrou uma barreira?': '¿Encontró una barrera?',
    'Se alguma parte do sistema impediu você de fazer o que precisava, queremos saber — inclusive se não estiver na lista acima.':
      'Si alguna parte del sistema le impidió hacer lo que necesitaba, queremos saberlo — incluso si no está en la lista anterior.',
    'Escreva para <a href="mailto:global@qaleph.com">global@qaleph.com</a>. Ajuda muito se você contar: em que tela estava, o que tentou fazer, e qual tecnologia assistiva usa (leitor de tela, ampliador, navegação só por teclado). Nas telas internas do sistema, o botão «Suporte» no canto inferior direito envia essas informações automaticamente junto com o seu relato.':
      'Escriba a <a href="mailto:global@qaleph.com">global@qaleph.com</a>. Ayuda mucho si nos cuenta: en qué pantalla estaba, qué intentaba hacer y qué tecnología de apoyo usa (lector de pantalla, ampliador, navegación solo por teclado). En las pantallas internas del sistema, el botón «Soporte» de la esquina inferior derecha envía esta información automáticamente junto con su reporte.',
  },
};
