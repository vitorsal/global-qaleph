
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

  const PAPEIS = [
    { id: 'comite_gestor', sigla: 'Comitê Gestor',
      desc: 'Governança da rede inteira: todas as instituições.' },
    { id: 'comite_administrativo', sigla: 'Comitê Administrativo',
      desc: 'Cadastra membros e responde pela própria instituição.' },
  ];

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
    const token = localStorage.getItem('cgt_token');
    const formData = new FormData();
    formData.append('file', arquivo);
    formData.append('rede', REDE || 'default');
    formData.append('categoria', 'solicitacoes_comite_gestor');
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Falha ao subir arquivo.');
    }
    const data = await res.json();
    return data.id;
  }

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

  function cartoesHTML(campo, opcoes, legenda) {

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

  function comRede(nome) {
    const limpo = String(nome || '').trim();
    if (!limpo) return 'rede';
    return /^redes?\b/i.test(limpo) ? limpo : ('rede ' + limpo);
  }

  function nomeDeExibicao(nome) {
    const limpo = String(nome || '').trim();
    if (!limpo) return '';
    return /^redes?\b/i.test(limpo) ? limpo : ('Rede ' + limpo);
  }

  function rodapeHTML(rede) {
    const nomeContato = (rede && rede.contato_nome) || 'Qaleph Tecnologia';
    const emailContato = (rede && rede.contato_email) || 'global@qaleph.com';
    return '<p class="cgp-rodape">Este formulário é da ' + esc(nomeContato) + '. Dúvidas: '
      + '<a href="mailto:' + esc(emailContato) + '">' + esc(emailContato) + '</a></p>';
  }

  function telaFormulario(rede) {
    const nome = (rede && rede.nome) || REDE.toUpperCase();
    const descricao = rede && rede.descricao;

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

      dados.documento = caminho;
      dados.documento_id = caminho;
      dados.documento_tipo = tipo;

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

  const LOGOS = [
    { classe: 'cgp-l-gov', src: '/assets/img/Gov.br_logo.png', alt: 'gov.br' },
    { classe: 'cgp-l-capes', src: '/assets/img/logo-original-preta.svg', alt: 'CAPES' },
    { classe: 'cgp-l-ufg', src: '/assets/img/UFG_preto_1.svg', alt: 'UFG' },
    { classe: 'cgp-l-prpg', src: '/assets/img/PRPG.svg',
      alt: 'PRPG: Pró-Reitoria de Pesquisa e Pós-Graduação' },
    { classe: 'cgp-l-sri', src: '/assets/img/SRI.svg',
      alt: 'SRI: Secretaria de Relações Internacionais' },
  ];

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

  const GLOBO_LARGURA_MINIMA = 960;

  async function montarGlobo() {
    if (window.innerWidth < GLOBO_LARGURA_MINIMA) return;
    const coluna = document.getElementById('cgp-globo-col');
    const alvo = document.getElementById('cgp-globo');
    if (!coluna || !alvo) return;

    try {
      if (!window.CapesHeroGlobo) {
        await import('/assets/js/controllers/hero-widget.js');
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

      console.warn('[CGT] globo não carregou:', e);
    }
  }

  async function iniciar() {
    if (!REDE) { telaSemRede(); return; }

    telaCarregando();

    let rede = null;
    try {
      const res = await fetch(`/api/redes/${encodeURIComponent(REDE)}`);
      if (res.status === 404) { telaRedeNaoEncontrada(); return; }
      if (res.ok) rede = await res.json();
    } catch (e) {
      console.warn('[CGT] não foi possível ler a rede:', e);
    }

    montarMarca(rede);
    montarLogos(rede);
    montarInstituicoes(rede);
    telaFormulario(rede);
    montarGlobo();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
