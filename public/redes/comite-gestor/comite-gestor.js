/**
 * comite-gestor.js — formulário público de indicação/atualização do Comitê
 * Gestor OU do Comitê Administrativo, em `/{rede}/comite-gestor`. Sem login.
 *
 * Os dois são papéis "de rede inteira" (ver gerirMembros.ts): quem os tem
 * enxerga e escreve dado de TODAS as IES da rede. Por isso este formulário
 * NÃO cadastra ninguém, para nenhum dos dois — sobe o documento, chama
 * `solicitarComiteGestor` com o papel escolhido, que grava uma solicitação
 * pendente e avisa o Comitê Administrativo. É ele quem confere e cadastra de
 * verdade, em Configurações → Membros da rede.
 */
(function () {
  'use strict';

  const REDE = window.CGT_ROTAS ? window.CGT_ROTAS.rede() : null;
  const conteudo = document.getElementById('cgp-conteudo');

  function esc(s) {
    if (s === null || s === undefined) return '';
    return String(s).replace(/[&<>"']/g, c => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  const TIPOS_DOC = [
    { id: 'declaracao_chefia', label: 'Declaração da chefia imediata' },
    { id: 'portaria_designacao', label: 'Portaria de designação' },
    { id: 'outro', label: 'Outro documento' },
  ];

  // NENHUM PAPEL VEM PRE-ESCOLHIDO — mesma decisão de `membros-ui.js`: os
  // dois decidem pela rede inteira, e nenhum pode entrar por descuido de
  // quem preenche o formulário.
  const PAPEIS = [
    { id: 'comite_gestor', sigla: 'Comitê Gestor',
      desc: 'Governança da rede inteira: todas as instituições.' },
    { id: 'comite_administrativo', sigla: 'Comitê Administrativo',
      desc: 'Cadastra membros e responde pela própria instituição.' },
  ];

  // As duas funções que o Anexo III do edital exige por instituição — 1
  // Pró-Reitoria de Pesquisa e Pós-Graduação + 1 responsável pelas Relações
  // Internacionais. `outro` cobre quem não se encaixa nas duas (ex.: técnico
  // designado, outra unidade).
  const CARGOS = [
    { id: 'pro_reitor_ppg', sigla: 'PRPG', nome: 'Pró-Reitoria de Pesquisa e Pós-Graduação',
      desc: 'Pró-Reitoria de Pesquisa e Pós-Graduação' },
    { id: 'responsavel_ri', sigla: 'SRI', nome: 'Secretaria de Relações Internacionais',
      desc: 'Secretaria de Relações Internacionais (ou equivalente)' },
    { id: 'outro', sigla: 'Outro', nome: 'Outro cargo ou função',
      desc: 'Outra unidade ou designação' },
  ];

  const MAX_BYTES = 10 * 1024 * 1024;
  const TIPOS_OK = /^(application\/pdf|image\/)/;

  /* ---------- Firebase, carregado só quando preciso ---------- */

  async function sdkFirestore() {
    const [{ db }, fs] = await Promise.all([
      import('/assets/js/firebase-config.js'),
      import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js'),
    ]);
    return { db, fs };
  }

  async function sdkStorage() {
    const [{ storage }, st] = await Promise.all([
      import('/assets/js/firebase-config.js'),
      import('https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js'),
    ]);
    return { storage, st };
  }

  /**
   * Nome do objeto no bucket. Sem o e-mail de quem envia — o mesmo motivo de
   * `membros-ui.js`: o vínculo entre arquivo e pessoa fica no documento do
   * Firestore, que é onde ele pertence, atrás da regra que só o Comitê
   * Administrativo lê.
   */
  function nomeDoArquivo(arquivo) {
    const ext = (/\.[a-z0-9]+$/i.exec(arquivo.name) || [''])[0].toLowerCase();
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8) + ext;
  }

  async function subirDocumento(arquivo) {
    if (arquivo.size >= MAX_BYTES) {
      throw new Error('"' + arquivo.name + '" passa de 10 MB.');
    }
    if (!TIPOS_OK.test(arquivo.type)) {
      throw new Error('"' + arquivo.name + '" não é PDF nem imagem.');
    }
    const { storage, st } = await sdkStorage();
    const caminho = 'redes/' + REDE + '/solicitacoes_comite_gestor/' + nomeDoArquivo(arquivo);
    await st.uploadBytes(st.ref(storage, caminho), arquivo);
    return caminho;
  }

  /* ---------- Telas ---------- */

  function pintar(html) { conteudo.innerHTML = html; }

  function telaCarregando() {
    pintar('<p class="cgp-intro">Carregando…</p>');
  }

  function telaSemRede() {
    pintar(''
      + '<div class="cgp-vazio">'
        + '<i class="fi fi-rr-interrogation" aria-hidden="true"></i>'
        + '<strong>Endereço sem rede.</strong>'
        + '<p>Use o endereço completo que você recebeu, com o nome da rede: '
          + 'algo como <code>global.qaleph.com/{rede}/comite-gestor</code>.</p>'
      + '</div>');
  }

  function telaRedeNaoEncontrada() {
    pintar(''
      + '<div class="cgp-vazio">'
        + '<i class="fi fi-rr-cross-circle" aria-hidden="true"></i>'
        + '<strong>Rede "' + esc(REDE) + '" não encontrada.</strong>'
        + '<p>Confira o endereço com quem enviou o link, ou fale com '
          + '<a href="mailto:global@qaleph.com">global@qaleph.com</a>.</p>'
      + '</div>');
  }

  function telaEnviado(redeNome) {
    pintar(''
      + '<div class="cgp-sucesso">'
        + '<i class="fi fi-rr-check" aria-hidden="true"></i>'
        + '<h2>Recebido.</h2>'
        + '<p>Os dados foram enviados ao Comitê Administrativo da '
          + esc(redeNome) + ', que confere e faz o cadastro. Você não '
          + 'precisa fazer mais nada por aqui.</p>'
      + '</div>');
  }

  function documentoOptsHTML() {
    return '<option value="">selecione…</option>'
      + TIPOS_DOC.map(t => '<option value="' + t.id + '">' + esc(t.label) + '</option>').join('');
  }

  /**
   * Grupo de cartões de rádio — usado para "Comitê" e para "Cargo". Cartão
   * porque a escolha é pequena (2 ou 3 itens) e cada um merece ser lido
   * antes de escolhido, ao contrário de um <select> que esconde as opções
   * até o clique.
   */
  function cartoesHTML(campo, opcoes, legenda) {
    // <fieldset>/<legend>, não <div>/<p>: é o que associa a pergunta ao
    // grupo de rádios para quem usa leitor de tela — o mesmo padrão que o
    // fieldset do documento, logo abaixo, já usa.
    return '<fieldset class="cgp-escolha">'
      + '<legend class="cgp-escolha-legenda">' + esc(legenda) + '<span class="mb-req">*</span></legend>'
      + '<div class="cgp-cartoes" data-grupo="' + campo + '">'
        + opcoes.map((o, i) => ''
          + '<label class="cgp-cartao">'
            + '<input type="radio" name="' + campo + '" value="' + o.id + '"'
              + (i === 0 ? ' required' : '') + '>'
            + '<span class="cgp-cartao-corpo">'
              + '<span class="cgp-cartao-sigla">' + esc(o.sigla) + '</span>'
              + '<span class="cgp-cartao-desc">' + esc(o.desc) + '</span>'
            + '</span>'
          + '</label>').join('')
      + '</div>'
    + '</fieldset>';
  }

  /**
   * "rede X" sem repetir a palavra quando o nome já a carrega — mesma regra
   * de `comRede()` em `functions/src/lib/notificar.ts`, portada aqui para o
   * título ler como frase ("Indicação para o Comitê da Rede GAIA"), e não
   * como rótulo solto grudado em cima do título.
   */
  function comRede(nome) {
    const limpo = String(nome || '').trim();
    if (!limpo) return 'rede';
    return /^redes?\b/i.test(limpo) ? limpo : ('rede ' + limpo);
  }

  /**
   * Mesma regra de `comRede()`, com "Rede" maiúsculo — para rótulo solto
   * (marca do cabeçalho), não para o meio de uma frase. `redes/gaia.nome`
   * é só "GAIA"; sem isso o cabeçalho leria "CAPES Global · GAIA" em vez
   * de "CAPES Global · Rede GAIA".
   */
  function nomeDeExibicao(nome) {
    const limpo = String(nome || '').trim();
    if (!limpo) return '';
    return /^redes?\b/i.test(limpo) ? limpo : ('Rede ' + limpo);
  }

  /**
   * Assina o formulário por quem responde por ele. `redes/{rede}` pode
   * declarar `contato_nome`/`contato_email` próprios (ex.: "Rede GAIA" ·
   * capesglobal.prpg@ufg.br) — sem eles, cai na Qaleph, que opera o sistema.
   * O rodapé institucional (links legais, razão social) é outro, fixo no
   * fim da página — ver `<footer class="lp-rodape">` em index.html.
   */
  function rodapeHTML(rede) {
    const nomeContato = (rede && rede.contato_nome) || 'Qaleph Tecnologia';
    const emailContato = (rede && rede.contato_email) || 'global@qaleph.com';
    return '<p class="cgp-rodape">Este formulário é da ' + esc(nomeContato) + '. Dúvidas: '
      + '<a href="mailto:' + esc(emailContato) + '">' + esc(emailContato) + '</a></p>';
  }

  function telaFormulario(rede) {
    const nome = (rede && rede.nome) || REDE.toUpperCase();
    const descricao = rede && rede.descricao;
    // O <h1> já está no fonte (index.html), para existir antes do JS; aqui
    // ele só ganha o nome da rede. textContent, não innerHTML: `nome` vem do
    // banco e não precisa de esc().
    const titulo = document.getElementById('cgp-titulo');
    if (titulo) titulo.textContent = 'Indicação para o Comitê da ' + comRede(nome);
    pintar(''
      + (descricao ? '<p class="cgp-subtitulo">' + esc(descricao) + '</p>' : '')
      + '<p class="cgp-intro">Preencha os dados de quem representa a sua '
        + 'instituição no Comitê Gestor ou no Comitê Administrativo desta rede. '
        + 'Não é preciso login. O Comitê Administrativo confere o documento '
        + 'anexado e faz o cadastro no sistema.</p>'
      + '<form class="mb-form" id="cgp-form">'
        + cartoesHTML('papel', PAPEIS, 'Para qual comitê é a indicação?')
        + cartoesHTML('cargo', CARGOS, 'Cargo ou função na instituição')
        + '<div class="mb-linha">'
          + '<label>Nome completo<span class="mb-req">*</span>'
            + '<input type="text" name="nome" required autocomplete="name">'
          + '</label>'
          + '<label>Vínculo institucional<span class="mb-req">*</span>'
            + '<input type="text" name="vinculo" required '
              + 'placeholder="Ex.: UFG, Pró-Reitoria de Pesquisa e Pós-Graduação">'
          + '</label>'
        + '</div>'
        + '<div class="mb-linha">'
          + '<label>E-mail<span class="mb-req">*</span>'
            + '<input type="email" name="email" required autocomplete="email">'
          + '</label>'
          + '<label>Telefone<span class="mb-req">*</span>'
            + '<input type="tel" name="telefone" required autocomplete="tel" '
              + 'placeholder="(62) 90000-0000">'
          + '</label>'
        + '</div>'
        + '<fieldset class="mb-doc">'
          + '<legend>Declaração da chefia imediata ou portaria de designação'
            + '<span class="mb-req">*</span></legend>'
          + '<div class="mb-linha">'
            + '<label>Tipo de documento<span class="mb-req">*</span>'
              + '<select name="documento_tipo" required>' + documentoOptsHTML() + '</select>'
            + '</label>'
            + '<label>Arquivo<span class="mb-req">*</span>'
              + '<input type="file" name="documento_arquivo" class="mb-arquivo" '
                + 'accept="application/pdf,image/*" required>'
              + '<small class="mb-dica">PDF ou imagem, até 10 MB.</small>'
            + '</label>'
          + '</div>'
        + '</fieldset>'
        + '<div class="mb-acoes">'
          + '<button type="submit" class="mb-btn mb-btn-primario">Enviar</button>'
          + '<span class="mb-status" id="cgp-status" role="status" aria-live="polite"></span>'
        + '</div>'
      + '</form>'
      + rodapeHTML(rede));

    ligarFormulario(nome);
  }

  /**
   * Marca visualmente o cartão escolhido em cada grupo — reforço via JS do
   * que `:has(input:checked)` já faz em CSS, para o navegador sem suporte a
   * `:has()` não deixar a escolha sem nenhum sinal visual (a marca nativa do
   * rádio está escondida de propósito, ver `.cgp-cartao input` no CSS).
   */
  function ligarCartoes(form) {
    form.querySelectorAll('.cgp-cartoes').forEach(grupo => {
      grupo.addEventListener('change', () => {
        grupo.querySelectorAll('.cgp-cartao').forEach(c => {
          c.classList.toggle('cgp-marcado', c.querySelector('input').checked);
        });
      });
    });
  }

  function ligarFormulario(redeNome) {
    const form = document.getElementById('cgp-form');
    const status = document.getElementById('cgp-status');
    if (!form) return;

    ligarCartoes(form);

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();

      const dados = {
        rede: REDE,
        papel: form.elements.papel.value,
        cargo: form.elements.cargo.value,
        nome: form.elements.nome.value.trim(),
        vinculo_institucional: form.elements.vinculo.value.trim(),
        email: form.elements.email.value.trim(),
        telefone: form.elements.telefone.value.trim(),
      };
      if (!dados.papel) {
        status.textContent = 'Escolha para qual comitê é a indicação.';
        status.className = 'mb-status mb-erro';
        return;
      }
      if (!dados.cargo) {
        status.textContent = 'Escolha o cargo ou função na instituição.';
        status.className = 'mb-status mb-erro';
        return;
      }
      const tipo = form.elements.documento_tipo.value;
      const arquivo = form.elements.documento_arquivo.files
        && form.elements.documento_arquivo.files[0];
      if (!tipo || !arquivo) {
        status.textContent = 'Escolha o tipo e anexe o documento.';
        status.className = 'mb-status mb-erro';
        return;
      }

      const botao = form.querySelector('button[type="submit"]');
      botao.disabled = true;
      status.textContent = 'Enviando documento…';
      status.className = 'mb-status';

      let caminho;
      try {
        caminho = await subirDocumento(arquivo);
      } catch (e) {
        status.textContent = 'Não foi possível enviar o documento: '
          + (e && e.message ? e.message : e);
        status.className = 'mb-status mb-erro';
        botao.disabled = false;
        return;
      }

      dados.documento = { tipo, arquivo: caminho, nome_original: arquivo.name };

      status.textContent = 'Enviando…';
      const r = await window.CGT_CALL.solicitarComiteGestor(dados);
      if (!r.ok) {
        status.textContent = r.erro;
        status.className = 'mb-status mb-erro';
        botao.disabled = false;
        return;
      }

      telaEnviado(redeNome);
    });
  }

  /* ---------- Barra institucional ---------- */

  const LOGOS = [
    { classe: 'cgp-l-gov', src: '/assets/img/Gov.br_logo.png', alt: 'gov.br' },
    { classe: 'cgp-l-capes', src: '/assets/img/logo-original-preta.svg', alt: 'CAPES' },
    { classe: 'cgp-l-ufg', src: '/assets/img/UFG_preto_1.svg', alt: 'UFG' },
    { classe: 'cgp-l-prpg', src: '/assets/img/PRPG.svg',
      alt: 'PRPG: Pró-Reitoria de Pesquisa e Pós-Graduação' },
    { classe: 'cgp-l-sri', src: '/assets/img/SRI.svg',
      alt: 'SRI: Secretaria de Relações Internacionais' },
  ];

  /**
   * Só monta a barra quando a rede é coordenada pela UFG — os cinco
   * arquivos são de UMA universidade (o mesmo "logos: false" por padrão que
   * `hero-widget.js` adotou depois de aprender isso da pior forma: antes
   * disso, qualquer rede nova via a marca da UFG na própria porta de
   * entrada). Aqui o dado que decide é o mesmo que a rede já declara —
   * `ies_coordenadora` —, não um `if (REDE === 'gaia')` preso a um slug.
   */
  function logosInstitucionaisHTML(rede) {
    const coordenadora = String((rede && rede.ies_coordenadora) || '').trim().toUpperCase();
    if (coordenadora !== 'UFG') return '';
    return LOGOS.map(l => '<img src="' + l.src + '" alt="' + esc(l.alt) + '" '
      + 'class="cgp-logo-img ' + l.classe + '">').join('');
  }

  function montarLogos(rede) {
    const html = logosInstitucionaisHTML(rede);
    const host = document.getElementById('cgp-logos');
    if (!host || !html) return;
    host.innerHTML = html;
    host.hidden = false;
  }

  /**
   * Troca "Qaleph Tecnologia" pelo nome da rede na marca do cabeçalho, e
   * mostra o nome por extenso (`nome_completo`) numa linha abaixo, quando a
   * rede declara um — mesma queda para o operador da plataforma que
   * `rodapeHTML` já faz para `contato_nome`.
   */
  function montarMarca(rede) {
    const nomeRede = nomeDeExibicao(rede && rede.nome) || 'Qaleph Tecnologia';
    const spanRede = document.getElementById('cgp-marca-rede');
    if (spanRede) spanRede.textContent = nomeRede;

    const completo = rede && rede.nome_completo;
    const linha = document.getElementById('cgp-marca-completo');
    if (linha && completo) {
      linha.textContent = completo;
      linha.hidden = false;
    }
  }

  /* ---------- Instituições da rede ----------
   *
   * Lista fechada: só existe arquivo local para as siglas abaixo. Uma rede
   * que declare uma associada sem entrada aqui simplesmente não a mostra —
   * a mesma queda silenciosa de `logosInstitucionaisHTML`, em vez de um
   * <img> quebrado.
   */
  const INSTITUICOES_LOGO = {
    UFG: '/assets/img/UFG_preto_1.svg',
    UFRRJ: '/assets/img/UFRRJ.png',
    UNIFESP: '/assets/img/UNIFESP.png',
    'IF Goiano': '/assets/img/IF_Goiano.png',
    UNISC: '/assets/img/UNISC.webp',
    URCA: '/assets/img/URCA.png',
  };

  function montarInstituicoes(rede) {
    const siglas = (rede && Array.isArray(rede.instituicoes_associadas))
      ? rede.instituicoes_associadas : [];
    const host = document.getElementById('cgp-instituicoes');
    const coluna = document.getElementById('cgp-instituicoes-col');
    if (!host || !coluna) return;

    const html = siglas
      .filter(sigla => INSTITUICOES_LOGO[sigla])
      .map(sigla => '<div class="cgp-inst-logo">'
        + '<img src="' + INSTITUICOES_LOGO[sigla] + '" alt="' + esc(sigla) + '">'
        + '</div>')
      .join('');
    if (!html) return;
    host.innerHTML = html;
    coluna.hidden = false;
  }

  /* ---------- Globo ----------
   *
   * O mesmo widget da porta de entrada (`hero-globo/hero-widget.js`), como
   * companhia visual ao lado do formulário — não é rede-específico (o mapa é
   * do mundo inteiro), então monta em qualquer rede, ao contrário da barra
   * de logos. Sem áudio, vídeo, CTA nem a barra de logos dele: `mount()`
   * simplesmente não desenha o que as opções desligam, então nada disso
   * pesa no carregamento.
   *
   * Só em telas largas. Three.js + topojson + world.json são uns 700 KB
   * pra quem está só tentando preencher um formulário — no celular isso não
   * se paga, e o container fica `hidden` desde o HTML.
   */
  const GLOBO_LARGURA_MINIMA = 960;

  async function montarGlobo() {
    if (window.innerWidth < GLOBO_LARGURA_MINIMA) return;
    const coluna = document.getElementById('cgp-globo-col');
    const alvo = document.getElementById('cgp-globo');
    if (!coluna || !alvo) return;

    try {
      if (!window.CapesHeroGlobo) {
        await import('/redes/hero-globo/hero-widget.js');
      }
      window.CapesHeroGlobo.mount(alvo, {
        logos: false,
        acao: null,
        audioEnabled: false,
        videoEnabled: false,
        hideNavbarSelector: null,
      });
      coluna.hidden = false;
    } catch (e) {
      // Decorativo — sem ele o formulário continua inteiro. Só registra.
      console.warn('[CGT] globo não carregou:', e);
    }
  }

  /* ---------- Início ---------- */

  async function iniciar() {
    if (!REDE) { telaSemRede(); return; }

    telaCarregando();

    // Leitura pública do doc da rede — mesma regra que `gate.js` já usa em
    // `redeExiste()` (`allow read: if true` em `redes/{rede}`), só que sem
    // Auth nenhuma envolvida: aqui ninguém faz login.
    let rede = null;
    try {
      const { db, fs } = await sdkFirestore();
      const snap = await fs.getDoc(fs.doc(db, 'redes', REDE));
      if (!snap.exists()) { telaRedeNaoEncontrada(); return; }
      rede = snap.data();
    } catch (e) {
      console.warn('[CGT] não foi possível ler a rede:', e && e.code ? e.code : e);
      // Falha de conexão não é prova de que a rede não existe — mesma decisão
      // de `gate.js`: segue para o formulário em vez de travar quem tem
      // endereço legítimo.
    }

    montarMarca(rede);
    montarLogos(rede);
    montarInstituicoes(rede);
    telaFormulario(rede);
    montarGlobo(); // decorativo, não bloqueia o formulário
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
