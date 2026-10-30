/**
 * db.js — Camada de dados compartilhada do CAPES Global (teste).
 *
 * Nos modulos originais (/assets/js/*-mock.js) o dado ficava embutido no topo
 * do proprio arquivo, como um objeto por rede:
 *
 *     const RISCOS_POR_REDE = { gaia: [...], riuds: [...], uniclima: [...] };
 *
 * Aqui esse bloco nao existe. Cada modulo chama `carregar('<colecao>')` e
 * recebe os documentos do Firestore.
 *
 * A rede voltou — agora de verdade. Os dados moram em
 * `redes/{rede}/<colecao>`, uma subarvore por cliente, e este arquivo e o
 * UNICO ponto do frontend que sabe disso. Os modulos nao mudaram: continuam
 * pedindo 'beneficiarios' e recebendo a colecao da rede corrente.
 *
 * Exposto como `window.CGT` — global, e nao ES module, porque os controladores
 * portados sao IIFEs classicas carregadas com <script defer>, iguais aos mocks
 * que substituem.
 */
(function () {
  'use strict';

  const PREFIXO = 'cgt_';

  // ── Rede corrente e layout ────────────────────────────────────────────
  //
  // Os dados migraram de `cgt_<colecao>` (plano) para
  // `redes/{rede}/<colecao>` (multi-rede). Este e o unico lugar do frontend
  // que sabe disso: os modulos continuam chamando carregar('beneficiarios').
  //
  // Endereco de cada rede:  global.qaleph.com/{nome}/{modulo}
  //
  //     /gaia/painel      -> redes/gaia/...
  //     /uniclima/riscos  -> redes/uniclima/...
  //
  // Os arquivos continuam em /redes/{modulo}/; o Hosting reescreve
  // /{rede}/{modulo} para la (linhas fixas em firebase.json — criar uma rede
  // nova nao mexe em infra nenhuma).
  //
  // Quem resolve a rede e' o rotas.js, que carrega antes deste. Sem prefixo, o
  // primeiro segmento e' um namespace compartilhado com as rotas do sistema, e
  // a decisao depende de uma lista de reservadas que precisa ser UMA so'.
  const LAYOUT = 'por_rede';   // 'plano' | 'por_rede'

  const REDE = window.CGT_ROTAS.rede();

  let _db = null;
  let _initPromise = null;

  /**
   * Carrega o SDK do Firestore sob demanda. Os modulos sao scripts classicos,
   * entao o import dinamico fica aqui dentro em vez de no topo do arquivo.
   */
  async function firestore() {
    if (_db) return _db;
    if (!_initPromise) {
      _initPromise = (async () => {
        const { db } = await import('/assets/js/firebase-config.js');
        _db = db;
        return _db;
      })();
    }
    return _initPromise;
  }

  /**
   * Le uma colecao inteira e devolve os documentos como array, cada um com
   * `id` preenchido a partir do id do documento.
   *
   * Nunca lanca: em erro de permissao ou rede, loga e devolve []. Os modulos
   * tratam array vazio como "sem dados" e mostram o estado vazio — mesmo
   * caminho de quando a colecao existe mas esta zerada.
   */
  // ── Papel de quem entra, em portugues ─────────────────────────────────
  //
  // `comite_administrativo` e' chave de banco: e' o que a regra do Firestore
  // compara e o que o vinculo guarda. Na tela, e' o nome do orgao — e ele
  // aparecia cru em mais de um lugar, com underline e sem acento, do mesmo
  // jeito que a lista de campos aparecia no estado vazio.
  //
  // A tabela mora AQUI porque tres telas precisam dela e nenhuma delas e' dona
  // do assunto: `membros-ui` (que ja' tinha a sua, e agora bebe desta),
  // Configuracoes e a fila de suporte da plataforma. Duas copias da mesma
  // tabela e' uma que envelhece sozinha.
  const PAPEL_LABEL = {
    comite_administrativo: 'Comitê Administrativo',
    comite_gestor: 'Comitê Gestor',
    coord_tema: 'Coordenação de Tema',
    coord_projeto: 'Coordenação de Projeto',
    plataforma: 'Plataforma',
  };

  /**
   * O nome do papel, ou o proprio id quando ele nao esta' na tabela.
   *
   * Devolver o id cru no caso desconhecido e' de proposito: papel novo que
   * ninguem rotulou ainda aparece feio, e feio se ve'. Devolver vazio o
   * esconderia, e a tela diria que a pessoa nao tem papel nenhum.
   */
  function papelLabel(id) {
    const k = String(id == null ? '' : id).trim();
    return PAPEL_LABEL[k] || k;
  }

  /** Nome curto da colecao, sem prefixo — a chave logica usada pelos modulos. */
  function curto(colecao) {
    return colecao.startsWith(PREFIXO) ? colecao.slice(PREFIXO.length) : colecao;
  }

  /** Caminho legivel, so para log e mensagem de erro. */
  function caminho(colecao) {
    if (LAYOUT !== 'por_rede') return PREFIXO + curto(colecao);
    return `redes/${REDE || '?'}/${curto(colecao)}`;
  }

  /** Referencia da colecao no layout corrente. */
  function refColecao(db, fs, colecao) {
    const c = curto(colecao);
    return LAYOUT === 'por_rede'
      ? fs.collection(db, 'redes', REDE, c)
      : fs.collection(db, PREFIXO + c);
  }

  /**
   * Sem rede na URL nao ha o que carregar.
   *
   * Acontece quando alguem abre /redes/painel/ direto, ou /painel — que e'
   * nome reservado justamente por isso. Melhor devolver vazio com um aviso
   * claro no console do que
   * montar `redes/null/...` e receber permission-denied — que mandaria a
   * pessoa depurar a regra errada.
   */
  let _avisouSemRede = false;
  function semRede() {
    if (LAYOUT === 'por_rede' && !REDE) {
      if (!_avisouSemRede) {
        _avisouSemRede = true;
        console.warn('[CGT] Nenhuma rede na URL. Use /{rede}/{modulo} — '
                   + 'ex.: /{rede}/painel');
      }
      return true;
    }
    return false;
  }


  // ── Faixas de visibilidade ────────────────────────────────────────────
  //
  // Nem toda colecao se lê do mesmo jeito. Sao tres faixas, e elas espelham
  // o que `firestore.rules` decide — aqui e' so' para pedir o que se pode:
  // regra do Firestore NAO filtra consulta, ela autoriza ou nega, entao uma
  // consulta ampla demais e' negada por inteiro em vez de vir aparada.
  //
  //   REDE      todo membro le. E' o contexto sem o qual ninguem trabalha.
  //   RESTRITA  dado pessoal e o dinheiro do repasse: so' a instancia
  //             administrativa, e a associada so' o que e' dela.
  //   escopo    o resto: aparada por IES, tema ou projeto.
  //
  // Contexto da rede: sem ver os temas, os planos de acao e a governanca
  // ninguem trabalha, e o Coord. de Tema nem acharia o proprio tema. Tudo o
  // mais e' de alguma IES e saiu daqui — PEI, diagnostico, dimensoes,
  // comunicacao, contrapartidas, FAPs, termos, reunioes, relatorios,
  // documentos e curriculo passaram a ser aparados pela sigla de quem
  // produziu o registro.
  const FAIXA_REDE = new Set([
    'redes', 'painel', 'governanca', 'temas', 'planos', 'riscos',
    'projetos', 'gestores',
    // As duas colecoes do Anexo III 6.2.3 e 6.2.4. Entram na faixa REDE, e nao
    // na de escopo, por duas razoes: sao o perfil de internacionalizacao da
    // INSTITUICAO — nao ha tema da rede a que amarra-las —, e nao carregam
    // dado pessoal. Na faixa de escopo elas seriam aparadas por um `tema` que
    // nao existe nelas: a consulta seria valida, voltaria zero e a tela diria
    // a um Coord. de Tema que nao ha cotutela nenhuma numa rede que tem.
    'cotutelas', 'projetos_cooperacao', 'governanca_ies',
  ]);
  // Presenca internacional entra na faixa RESTRITA.
    //
    // Nao guarda nome nem documento — so' o identificador institucional
    // (matricula, SIAPE), a categoria, o pais de origem e o periodo. Ainda
    // assim e' uma lista de PESSOAS identificaveis dentro da instituicao, e a
    // origem nacional de cada uma. A LGPD trata origem racial ou etnica como
    // dado sensivel; nacionalidade nao e' a mesma coisa, mas e' vizinha o
    // bastante para nao ficar aberta a toda a rede.
    //
    // Quem nao pode ler nao ve' lista vazia: `db.js` guarda o motivo
    // `faixa_restrita` e a tela diz "Esta lista e' do Comite Administrativo e
    // do Comite Gestor — nao que ela esteja vazia".
  const FAIXA_RESTRITA = new Set([
    'beneficiarios', 'membros', 'repasses', 'presencas_internacionais',
    // Indicacoes do formulario publico de Comite Gestor, ainda sem vinculo
    // nenhum — mesma visibilidade de `membros`, so' a instancia administrativa.
    'solicitacoes_comite_gestor',
  ]);

  // Dentro da faixa restrita, as que nao carregam `ies`/`ies_origem` nenhuma.
  // Quem submete o formulario publico de Comite Gestor nao escolhe uma
  // instituicao "dona" do pedido — a regra do Firestore ja' concede leitura a
  // QUALQUER comite_administrativo da rede, sem olhar `ies`. Sem esta
  // excecao, o filtro por IES logo abaixo pedia um campo que o documento
  // nunca tem, e a consulta voltava vazia sempre — inclusive com pedidos
  // pendentes de verdade no banco.
  const RESTRITA_SEM_IES = new Set(['solicitacoes_comite_gestor']);

  // Ler e escrever deixaram de andar juntos. A faixa REDE encolheu porque a
  // LEITURA passou a ser aparada por IES; quem pode CRIAR um termo de adesao,
  // uma prestacao de contas ou uma ata nao mudou por causa disso. Esta lista
  // e' a permissao de escrita como ela era — espelha `escritaAdministrativa`
  // em firestore.rules, e existe para que estreitar a visibilidade nao
  // alargue, de carona, quem produz as pecas administrativas da rede.
  const ESCRITA_ADMINISTRATIVA = new Set([
    'painel', 'governanca', 'temas', 'planos', 'plano_acao_pei',
    'dimensoes', 'dimensoes_baseline', 'diagnostico', 'diagnostico_swot',
    'termos', 'reunioes', 'relatorios', 'documentos', 'riscos',
    'comunicacao', 'comunicacao_ppgs', 'contrapartidas', 'faps',
    'gestores', 'curriculo_internacional',
  ]);

  /**
   * Quem enxerga a rede inteira.
   *
   * O Comite Gestor e' a instancia de governanca DA REDE, com representantes
   * de todas as instituicoes. O Comite Administrativo e' de cada IES: so' o da
   * coordenadora responde pelo conjunto, e o gate marca isso em `coordenadora`
   * comparando `ies_origem` com `redes.ies_coordenadora`.
   */
  function veTudo(s) {
    return !!s && (s.plataforma
      || s.papel === 'comite_gestor'
      || (s.papel === 'comite_administrativo' && s.coordenadora === true));
  }

  // ── Escopo de leitura de quem coordena ────────────────────────────────
  //
  // `veTudo` responde o que a pessoa PODE ler. Isto responde outra coisa: o
  // que ela ESCOLHEU ler agora. So' o Comite Administrativo da IES
  // coordenadora tem a escolha — o Comite Gestor e' governanca da rede e nao
  // de uma instituicao, e a plataforma nao tem IES nenhuma para estreitar.
  //
  // A tela abre estreita, na propria instituicao, e a rede inteira e' um
  // passo deliberado. Quem coordena passa o dia no proprio orcamento e na
  // propria folha; abrir com todas as IES somadas obriga a filtrar toda vez
  // para chegar ao caso comum, e o numero grande da primeira dobra passa a
  // ser o da rede quando quase sempre a pergunta era da casa.
  //
  // `sessionStorage`, e nao `localStorage`: "abrir na propria IES" e' sobre
  // ABRIR. A escolha vale enquanto se trabalha — ir de Orcamento a
  // Beneficiarios nao a desfaz —, e a aba seguinte comeca de novo no padrao.
  // Em localStorage, um dia em que se olhou a rede toda viraria o padrao
  // permanente sem ninguem ter pedido isso.
  const ESCOPO_KEY = 'cgt-escopo-leitura:' + (REDE || '');

  /** Quem tem a escolha. Os demais papeis nao veem controle nenhum. */
  function podeEscolherEscopo(s) {
    return !!(s && s.papel === 'comite_administrativo'
      && s.coordenadora === true && s.ies_origem);
  }

  /** 'ies' (padrao) | 'rede'. Modo privado, sem storage, cai no padrao. */
  function escopoLeitura() {
    try {
      return sessionStorage.getItem(ESCOPO_KEY) === 'rede' ? 'rede' : 'ies';
    } catch (_) {
      return 'ies';
    }
  }

  /** Grava a escolha e devolve o valor normalizado que ficou valendo. */
  function definirEscopoLeitura(valor) {
    const alvo = valor === 'rede' ? 'rede' : 'ies';
    try { sessionStorage.setItem(ESCOPO_KEY, alvo); } catch (_) { /* modo privado */ }
    return alvo;
  }

  /**
   * Quem coordena, olhando so' a propria casa agora.
   *
   * Quando isto e' verdade a consulta desce pelo MESMO caminho do CA de uma
   * associada — `where('ies', '==', ...)`. Nao ha' segundo caminho de escopo
   * a manter: estreitar e' escolher o filtro que ja' existe, e a regra do
   * Firestore aceita sem mudanca nenhuma, porque consulta mais estreita que a
   * permissao sempre passa.
   */
  function soAPropriaIes(s) {
    return podeEscolherEscopo(s) && escopoLeitura() === 'ies';
  }

  // Depois da normalizacao do schema a ligacao tem UM nome so' em toda a
  // Faixa 2: `tema` (casa com temas.nome) e `projeto_id` (id de projetos).
  // Some o mapa por colecao — a regra do Firestore e o cliente passam a olhar
  // sempre os mesmos dois campos.
  //
  // Nem toda colecao de escopo tem as duas pontas: convenio e parceria sao
  // do TEMA, nao de um projeto. Por isso o filtro escolhe a ligacao mais
  // especifica que a colecao oferece.
  const TEM_PROJETO = new Set([
    'bolsas', 'bolsas_cotas', 'mobilidade', 'despesas',
    'afastamentos', 'orcamento', 'producao_cientifica', 'editais_internos',
    'propriedade_intelectual',
    // `pedidos` entrou quando o Coord. de Projeto ganhou a tela de pedir: sem
    // isso ele caia no filtro por tema e "Meus pedidos" trazia os pedidos de
    // todos os projetos do tema — inclusive valores que nao sao dele. Pedido
    // nasce de um projeto, entao a ligacao existe e e' a especifica.
    //
    // Pedido antigo, gravado antes disto e sem `projeto_id`, some da lista
    // dele: `casa()` exige os dois lados preenchidos. Quem responde pelo tema
    // e pela rede continua vendo todos.
    'pedidos',
  ]);

  // Onde cada colecao guarda a sigla da IES. O padrao e' `ies` — a instituicao
  // dona do registro. Em `membros` o documento E' o vinculo de uma pessoa, e a
  // sigla dela chama-se `ies_origem`; filtrar por `ies` ali devolvia zero, o
  // que na tela e' indistinguivel de "sem permissao".
  const CAMPO_IES = { membros: 'ies_origem' };

  /** Sessao ja resolvida pelo gate, ou null (anonimo / sem vinculo). */
  async function sessao() {
    if (!window.CGT_GATE) return null;
    try { return await window.CGT_GATE.pronta; } catch (_) { return null; }
  }

  /**
   * Filtros que a consulta precisa levar para a regra aceitar.
   * Devolve null quando a colecao esta fechada para este papel.
   */
  function filtrosDoEscopo(colecao, s, fs) {
    const c = curto(colecao);
    // Sem sessao nao se concede nada: a regra ja negaria, e deixar o codigo
    // dizer "sem sessao = ve tudo" seria mentira esperando virar bug.
    if (!s) return FAIXA_RESTRITA.has(c) ? null : [];
    // Quem coordena e escolheu ver so' a propria casa nao sai por aqui: cai
    // no filtro por IES logo abaixo, o mesmo do CA de uma associada.
    if (veTudo(s) && !soAPropriaIes(s)) return [];
    // A faixa da rede segue inteira mesmo estreitado, e nao por descuido: o
    // painel, os temas, os planos de acao e os projetos sao o contexto que
    // todo membro da rede recebe, e a maioria desses documentos nao carrega `ies`
    // nenhuma. Filtra-los pela sigla nao mostraria "so' a minha parte" —
    // devolveria zero, e a tela diria que o sistema esta' vazio.
    if (FAIXA_REDE.has(c)) return [];

    const { where } = fs;

    // Comite Administrativo: a propria instituicao, inclusive na faixa
    // restrita — a folha e o repasse DELA, nao os das outras. Vale para o CA
    // de uma associada, que so' tem isto, e para o da coordenadora enquanto
    // ela estiver com o escopo estreitado.
    if (s.papel === 'comite_administrativo' && s.ies_origem) {
      if (RESTRITA_SEM_IES.has(c)) return [];
      return [where(CAMPO_IES[c] || 'ies', '==', s.ies_origem)];
    }
    // Coordenador nao entra na faixa restrita: dado pessoal e repasse nao sao
    // escopo de tema nem de projeto.
    if (FAIXA_RESTRITA.has(c)) return null;

    // Coord. de Tema: tudo que carrega o tema dele.
    if (s.papel === 'coord_tema' && s.tema_id) {
      return [where('tema', '==', s.tema_id)];
    }

    // Coord. de Projeto: o projeto dele onde a colecao tem projeto_id; onde
    // a colecao e' do tema (convenio, parceria), cai no tema — que o proprio
    // vinculo ja guarda, porque todo projeto pertence a um tema.
    if (s.papel === 'coord_projeto') {
      if (TEM_PROJETO.has(c) && s.projeto_id) {
        return [where('projeto_id', '==', s.projeto_id)];
      }
      if (s.tema_id) return [where('tema', '==', s.tema_id)];
    }

    // Papel desconhecido nao recebe nada: e' mais seguro a tela ficar vazia
    // do que a regra decidir por um enum que o sistema nao conhece.
    console.warn(`[CGT] papel sem regra de escopo: ${s.papel} — ${c} nao carregada.`);
    return null;
  }

  /**
   * O que quem esta logado pode CRIAR nesta colecao, e com que amarras.
   *
   * Espelha `podeEscreverNaRede` + `podeEscreverNaFaixaRede` +
   * `noEscopoDaRede` das regras. Nao substitui nenhuma delas — a regra e' que
   * decide, e vai negar de qualquer jeito. O que isto evita e' oferecer um
   * botao que so' serve para produzir "permission-denied": o formulario que
   * nao pode gravar nao deve aparecer.
   *
   * Devolve `null` quando nao pode, ou um objeto de campos FIXOS que o
   * documento novo precisa carregar para caber no escopo de quem grava. Esses
   * campos saem do formulario: sao decididos pelo vinculo, nao digitados. Sem
   * eles a regra recusaria a criacao de um Coord. de Tema — `noEscopoDaRede`
   * exige que o documento ja nasca com o tema dele.
   *
   * `veTudo` cru aqui, sem `soAPropriaIes`: estreitar a VISTA nao pode
   * estreitar quem grava. Quem coordena olhando so' a propria casa continua
   * podendo lancar em nome da rede — e, o que importa mais, o documento novo
   * continua nascendo com os mesmos campos de sempre. Se o escopo de tela
   * carimbasse `ies` na criacao, a mesma acao gravaria dado diferente
   * conforme a posicao de um seletor, e um lancamento da rede feito com o
   * seletor esquecido em "somente UFG" viraria, no banco, um lancamento da
   * UFG. Ver `escopoLeitura`.
   */
  function escopoDeEscrita(colecao, s) {
    const c = curto(colecao);
    if (!s) return null;

    // ── As duas colecoes com MATCH PROPRIO nas regras ──────────────────
    //
    // `temas` e `projetos` nao passam pelo match generico do `firestore.rules`
    // — sao excluidas dele pelo nome — e a regra de cada uma e' MAIS ESTREITA
    // que a geral: escrevem quem responde pela rede inteira (o CA da IES
    // COORDENADORA e o Comite Gestor) e quem coordena AQUELE tema. O CA de
    // uma associada NAO entra.
    //
    // Elas saem na frente porque a regra geral logo abaixo devolve
    // `{ ies: ... }` para todo comite_administrativo, sem olhar se ele e' da
    // coordenadora. Para estas duas isso errava nas duas pontas: oferecia ao
    // CA de uma associada um formulario que a regra recusa — botao que so'
    // produz permission-denied e' pior que botao ausente, porque o ausente ao
    // menos nao promete — e carimbava uma sigla de IES num documento que nao
    // e' de IES nenhuma. O tema e' da rede.
    //
    // A chave do Coord. de Tema difere entre as duas, e por isso o mapa: em
    // `temas` o proprio documento E' o tema, e o campo comparado e' `nome`;
    // em `projetos` o tema e' uma referencia, e o campo e' `tema`.
    //
    // Criar, editar e apagar nao se separam aqui, e nao precisam: isto decide
    // se o FORMULARIO aparece. O corte fino entre os tres esta' no
    // `match /temas/{temaId}` das regras, que e' quem decide — e a tela que
    // CRIA tema (Configuracoes) ja' e' fechada ao CA da coordenadora por
    // `montaARede()`.
    const CHAVE_DO_TEMA = { temas: 'nome', projetos: 'tema' };
    if (c in CHAVE_DO_TEMA) {
      if (veTudo(s)) return {};
      if (s.papel === 'coord_tema' && s.tema_id) {
        const fixo = {};
        fixo[CHAVE_DO_TEMA[c]] = s.tema_id;
        return fixo;
      }
      return null;
    }

    if (veTudo(s)) return {};

    // CA de associada grava na propria IES — e o documento novo ja nasce com a
    // sigla, senao a regra recusa: `noEscopoDaRede` exige que ele caiba no
    // escopo de quem grava.
    if (s.papel === 'comite_administrativo' && s.ies_origem) {
      return { ies: s.ies_origem };
    }

    // Dado pessoal e dinheiro do repasse nao sao escopo de coordenador.
    if (FAIXA_RESTRITA.has(c)) return null;

    if (ESCRITA_ADMINISTRATIVA.has(c)) {
      // Peca administrativa da rede: quem a produz e' quem a administra. Duas
      // excecoes, e as duas sao de quem coordena um tema:
      //
      //   `temas`   o proprio tema, para completar o que so' ele sabe. A
      //             chave e' `nome` — e' o campo que a regra compara, e por
      //             isso ele nao muda: o formulario nem o oferece.
      //   `planos`  as acoes DO tema dele. A chave e' `tema`, como em todo o
      //             resto da Faixa 2.
      if (s.papel === 'coord_tema' && s.tema_id) {
        if (c === 'temas')  return { nome: s.tema_id };
        if (c === 'planos') return { tema: s.tema_id };
      }
      return null;
    }

    if (s.papel === 'coord_tema' && s.tema_id) return { tema: s.tema_id };

    if (s.papel === 'coord_projeto') {
      // Todo projeto pertence a um tema, entao o vinculo guarda os dois. Gravar
      // as duas pontas deixa o documento visivel tambem para o Coord. de Tema,
      // que responde pelo conjunto.
      if (TEM_PROJETO.has(c) && s.projeto_id) {
        return s.tema_id
          ? { projeto_id: s.projeto_id, tema: s.tema_id }
          : { projeto_id: s.projeto_id };
      }
      if (s.tema_id) return { tema: s.tema_id };
    }

    return null;
  }

  /** Guarda por que a ultima leitura desta colecao voltou vazia. Ver `vazio`. */
  function comMotivo(colecao, motivo) {
    MOTIVOS.set(colecao, motivo);
    return [];
  }

  async function carregar(colecao, opcoes) {
    if (semRede()) return comMotivo(colecao, 'sem_rede');
    const nome = caminho(colecao);
    const s = await sessao();
    try {
      const db = await firestore();
      const fs = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');
      const { getDocs, query, orderBy } = fs;

      const filtros = filtrosDoEscopo(colecao, s, fs);
      if (filtros === null) {
        console.warn(`[CGT] ${nome}: restrita ao Comite Administrativo e ao Comite Gestor.`);
        return comMotivo(colecao, 'sem_escopo');
      }

      const ref = refColecao(db, fs, colecao);
      const clausulas = filtros.slice();
      if (opcoes && opcoes.ordenarPor) {
        clausulas.push(orderBy(opcoes.ordenarPor, opcoes.direcao || 'asc'));
      }
      const q = clausulas.length ? query(ref, ...clausulas) : ref;

      const snap = await getDocs(q);
      const itens = [];
      // Documento com id iniciado por "_" e de sistema, nao dado. O seed grava
      // `_schema` em cada colecao para documentar os campos e fazer a colecao
      // aparecer no console do Firebase (colecao sem documento nenhum nao
      // existe no Firestore). Sem este filtro ele viraria uma linha/card em
      // todas as telas.
      snap.forEach(d => {
        if (d.id.startsWith('_')) return;
        itens.push({ id: d.id, ...d.data() });
      });
      console.log(`[CGT] ${nome}: ${itens.length} doc(s)`);
      MOTIVOS.set(colecao, null);
      return itens;
    } catch (e) {
      console.warn(`[CGT] falha ao ler ${nome}:`, e && e.code ? e.code : e);
      // Negada pela regra e caiu por outro motivo são coisas diferentes para
      // quem lê a tela: a primeira é "não é seu", a segunda é "tente de novo".
      const negada = e && e.code === 'permission-denied';
      return comMotivo(colecao, negada ? 'negado' : 'falhou');
    }
  }

  /** Le um documento unico (para docs de configuracao/resumo). */
  async function carregarDoc(colecao, docId) {
    if (semRede()) return null;
    const nome = caminho(colecao);
    try {
      const db = await firestore();
      const { doc, getDoc } =
        await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');
      const ref = LAYOUT === 'por_rede'
        ? doc(db, 'redes', REDE, curto(colecao), docId)
        : doc(db, PREFIXO + curto(colecao), docId);
      const snap = await getDoc(ref);
      return snap.exists() ? { id: snap.id, ...snap.data() } : null;
    } catch (e) {
      console.warn(`[CGT] falha ao ler ${nome}/${docId}:`, e && e.code ? e.code : e);
      return null;
    }
  }

  /**
   * Configuracao da rede corrente — nome, sigla, modulos contratados.
   *
   * Devolve `null` em dois casos que nao sao o mesmo: a rede nao existe, ou a
   * leitura falhou. Quem so' quer pintar um cabecalho nao precisa distinguir;
   * quem oferece um FORMULARIO precisa — sem isso, uma queda de rede vira
   * "campo vazio", e a tela pede para preencher de novo o que talvez ja'
   * esteja gravado. Por isso `{ estrito: true }`, que propaga a excecao em vez
   * de engoli-la. O comportamento antigo continua sendo o padrao.
   */
  async function configRede(opcoes) {
    if (semRede()) return null;
    try {
      const db = await firestore();
      const { doc, getDoc } =
        await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');
      const snap = await getDoc(doc(db, 'redes', REDE));
      return snap.exists() ? { id: snap.id, ...snap.data() } : null;
    } catch (e) {
      console.warn(`[CGT] falha ao ler redes/${REDE}:`, e && e.code ? e.code : e);
      if (opcoes && opcoes.estrito) throw e;
      return null;
    }
  }

  // ── Utilitarios que os mocks definiam individualmente ──
  // Quase todo *-mock.js tinha a sua propria copia de `esc()`. Centralizado
  // aqui para que os modulos portados nao repitam.

  function esc(s) {
    if (s === null || s === undefined) return '';
    return String(s).replace(/[&<>"']/g, c => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  /** Cor vinda do banco, validada antes de entrar em `style="..."`. */
  function cor(v, fallback) {
    const padrao = fallback || '#999';
    if (typeof v !== 'string') return padrao;
    const s = v.trim();
    if (/^#[0-9a-f]{3,8}$/i.test(s)) return s;
    if (/^rgba?\([\d\s.,%/]+\)$/i.test(s)) return s;
    if (/^[a-z]{3,20}$/i.test(s)) return s;
    return padrao;
  }

  /**
   * Estado vazio padronizado — e nem todo vazio e' o mesmo vazio.
   *
   * A lista voltava `[]` em quatro situacoes diferentes, e a tela dizia "Sem
   * dados ainda." nas quatro: colecao realmente vazia, endereco sem rede,
   * colecao que o papel de quem entrou nao alcanca, e leitura que falhou. As
   * tres ultimas nao sao ausencia de dado — sao problema —, e a mais cara
   * delas e' a terceira: o coordenador le "sem dados" sobre uma colecao cheia
   * e declara a CAPES uma ausencia que nao existe.
   *
   * O motivo da ultima leitura de cada colecao fica em `MOTIVOS`, gravado por
   * `carregar()`. Passe o nome da colecao como segundo argumento e o estado
   * vazio se explica sozinho; sem ele, o texto e' o generico de sempre.
   *
   * O terceiro argumento (`oQue`) diz o que seria um registro ali. As 27
   * chamadas ja' o passavam desde sempre — a funcao e' que o ignorava.
   *
   * Sao DUAS formas, porque sao duas coisas. Os quatro motivos acima ganham o
   * cartao tracejado, que foi desenhado para parar quem le. O quinto — colecao
   * vazia de verdade — ganha uma linha discreta: ele e' o curso normal da
   * implantacao, e o cartao repetido cinco vezes numa tela transforma o normal
   * em alarme. Alarme repetido deixa de ser lido justamente nas quatro vezes
   * em que ele importa.
   */
  const MOTIVOS = new Map();

  function motivoDe(colecao) {
    return MOTIVOS.get(colecao) || null;
  }

  const VAZIO_TEXTO = {
    sem_rede: {
      icone: 'fi-rr-interrogation',
      titulo: 'Endereço sem rede.',
      corpo: 'Este endereço não aponta para nenhuma rede. Abra o endereço da sua.',
    },
    sem_escopo: {
      icone: 'fi-rr-lock',
      titulo: 'Restrito ao seu papel.',
      corpo: 'Esta lista é do Comitê Administrativo e do Comitê Gestor — não que ela esteja vazia.',
    },
    negado: {
      icone: 'fi-rr-lock',
      titulo: 'Sem permissão para ler.',
      corpo: 'A regra do banco negou esta consulta. Se você deveria ver isto, fale com o Comitê Administrativo.',
    },
    falhou: {
      icone: 'fi-rr-info',
      titulo: 'Não foi possível carregar.',
      corpo: 'A leitura falhou — pode ser a conexão. Recarregue a página.',
    },
  };

  function vazio(el, colecao, oQue) {
    if (!el) return;
    const t = VAZIO_TEXTO[motivoDe(colecao)];
    if (t) {
      el.innerHTML =
        '<div class="cgt-vazio">' +
          '<i class="fi ' + t.icone + '" aria-hidden="true"></i>' +
          '<strong>' + esc(t.titulo) + '</strong>' +
          '<span>' + esc(t.corpo) + '</span>' +
        '</div>';
      return;
    }
    // Uma linha, e nao o cartao. O cabecalho do bloco ja' diz o nome da
    // colecao, a contagem em zero e — para quem grava — o botao de cadastrar;
    // o cartao repetia esses tres com peso de aviso. Sobra aqui o unico que
    // nenhum deles da': o que seria um registro ali.
    //
    // `oQue` responde a essa pergunta, e so' a ela. Nao e' lugar para "de onde
    // vem" nem "quem cadastra" — isso entra depois, como oracao, se couber.
    //
    // Nao e' o caminho do Firestore nem o formato do documento — isso era
    // instrucao de programador na tela de quem usa; e' a frase que a propria
    // tela ja' escrevia para si. E vai para todo mundo, nao so' para quem pode
    // gravar: ela diz o que FALTA, nao promete um botao, e quem nao cadastra e'
    // justamente quem precisa saber o que cobrar.
    //
    // ── Duas frases, e um verbo entre elas ──
    //
    // Era "Nenhum registro — <oQue>.", e o travessao pedia ao leitor um verbo
    // que ninguem escreveu. `oQue` e' um sintagma NOMINAL — "um indicador desta
    // dimensao e a linha de base dele", "uma linha por rubrica e exercicio" —,
    // e pendurado num travessao ele nao se liga a coisa nenhuma:
    //
    //     Nenhum registro — um indicador desta dimensao e a linha de base dele.
    //
    // Nao e' frase. Sao dois pedacos parados um ao lado do outro, e quem le'
    // tem de adivinhar se o segundo e' o que falta, o que existe ou onde
    // procurar. "Aqui entra" diz as tres coisas de uma vez, e e' o mesmo verbo
    // que a tela de Instrumentos ja' usava por conta propria ("os termos e
    // documentos da Rede entram aqui").
    el.innerHTML =
      '<p class="cgt-sem-registro">' +
        '<i class="fi fi-rr-file" aria-hidden="true"></i>' +
        '<span>Nada cadastrado ainda.' +
          (oQue ? ' Aqui entra ' + esc(oQue) + '.' : '') + '</span>' +
      '</p>';
  }

  /** Marca um container como "carregando" enquanto a leitura nao volta. */
  function carregando(el, texto) {
    if (!el) return;
    el.innerHTML = '<div class="cgt-carregando">' + esc(texto || 'Carregando…') + '</div>';
  }

  /**
   * Texto de valor -> numero. `null` quando nao da' para ler.
   *
   * Mora aqui, e nao na tela que precisa dele, porque duas telas precisam: o
   * pedido de gasto e o cadastro de orcamento. Duas copias do mesmo parser
   * divergem na primeira correcao — e a correcao ja' aconteceu uma vez.
   *
   * A primeira versao era "se tem virgula, o ponto e' milhar; senao, Number()".
   * Ela acertava "40.000,00" e errava justamente o que o placeholder ensina
   * quando o valor e' redondo: "40.000" virava 40, e "2.000.000" virava 0 —
   * `Number()` devolve NaN com dois pontos, e o NaN caia em zero. Ninguem via:
   * abria-se um pedido de quarenta mil escrito R$ 40,00 e aprovava-se por ele.
   *
   * Agora quem decide e' o ULTIMO separador. Tres digitos depois dele, e so' um
   * tipo de separador no texto, e' milhar — "40.000" e' quarenta mil, que e'
   * como se escreve dinheiro aqui. E o que nao parece dinheiro volta `null` em
   * vez de virar zero: zero e' um numero plausivel, e um valor de R$ 0,00 nao
   * se distingue de um parser que desistiu.
   */
  function moedaParaNumero(txt) {
    const limpo = String(txt || '').trim().replace(/[^\d,.]/g, '');
    if (!/\d/.test(limpo)) return null;

    const virgula = limpo.lastIndexOf(',');
    const ponto = limpo.lastIndexOf('.');
    const sep = Math.max(virgula, ponto);

    let inteiro = limpo;
    let decimal = '';
    if (sep >= 0) {
      const depois = limpo.slice(sep + 1);
      // Com os DOIS tipos de separador, o ultimo e' sempre o decimal:
      // "1.234.567,89" e "1,234,567.89" caem aqui.
      const milhar = depois.length === 3 && !(virgula >= 0 && ponto >= 0);
      if (!milhar) {
        inteiro = limpo.slice(0, sep);
        decimal = depois;
      }
    }
    if (decimal.length > 2) return null;      // "1.2345" nao e' dinheiro
    inteiro = inteiro.replace(/[.,]/g, '');
    if (!inteiro && !decimal) return null;

    const n = Number((inteiro || '0') + (decimal ? '.' + decimal : ''));
    return isFinite(n) && n >= 0 ? n : null;
  }

  /** Numero -> "1.200.000,00". Sem o "R$", que a tela poe' ao lado do campo. */
  function numeroParaMoeda(n) {
    return Number(n || 0).toLocaleString('pt-BR',
      { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtMoeda(v) {
    return (Number(v) || 0).toLocaleString('pt-br', { style: 'currency', currency: 'BRL' });
  }

  /**
   * Data para a tela — e um dia a menos e' um dia a menos.
   *
   * `new Date('2026-03-15')` e' meia-noite UTC, e no Brasil (UTC-3) isso e'
   * 21h do dia 14: TODA data ISO sem hora saia com um dia a menos em todos os
   * modulos. Data de envio, prazo, assinatura — um dia antes do que esta'
   * escrito no documento. Dia puro nao tem fuso, entao nem passa por `Date`.
   */
  function fmtData(iso) {
    if (!iso) return '—';
    if (typeof iso.toDate === 'function') iso = iso.toDate().toISOString().slice(0, 10);
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso).trim());
    if (m) return m[3] + '/' + m[2] + '/' + m[1];
    const d = new Date(iso);
    return isNaN(d) ? String(iso) : d.toLocaleDateString('pt-br');
  }

  window.CGT = {
    PREFIXO,
    REDE,
    LAYOUT,
    caminho,
    sessao,
    FAIXA_REDE,
    FAIXA_RESTRITA,
    veTudo,
    podeEscolherEscopo,
    escopoLeitura,
    definirEscopoLeitura,
    escopoDeEscrita,
    carregar,
    carregarDoc,
    configRede,
    esc,
    cor,
    vazio,
    moedaParaNumero,
    numeroParaMoeda,
    motivoDe,
    papelLabel,
    carregando,
    fmtMoeda,
    fmtData,
  };
})();
