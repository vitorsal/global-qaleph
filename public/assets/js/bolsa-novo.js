/* bolsa-novo.js — Indicação de Bolsa (Brasil / Exterior) na folha A4.
 *
 * O representante de programa ou coordenador preenche os dados da bolsa e os
 * dados mínimos do beneficiário (nome, documento e e-mail). Ao enviar, a API
 * vincula/cria a ficha em `beneficiarios`, garante acesso na rede e dispara
 * e-mail com link direto para o bolsista completar seu cadastro em Meus dados.
 */
(function () {
  'use strict';

  const { esc } = window.CGT;

  const MODALIDADES = {
    OUT: [
      { valor: 'DOUTORADO_SANDUICHE_EXTERIOR', label: 'Doutorado Sanduíche no Exterior' },
      { valor: 'PROFESSOR_VISITANTE_JUNIOR', label: 'Professor Visitante Júnior' },
      { valor: 'PROFESSOR_VISITANTE_SENIOR', label: 'Professor Visitante Sênior' },
      { valor: 'CAPACITACAO_CURTA_DURACAO', label: 'Capacitação de Curta Duração' },
    ],
    IN: [
      { valor: 'POS_DOUTORADO_BRASIL', label: 'Pós-Doutorado no Brasil' },
      { valor: 'DOUTORADO_SANDUICHE_BRASIL', label: 'Doutorado Sanduíche no Brasil' },
      { valor: 'PROFESSOR_VISITANTE_BRASIL', label: 'Professor Visitante no Brasil' },
      { valor: 'JOVEM_TALENTO_BRASIL', label: 'Jovem Talento no Brasil' },
    ],
  };

  const VIGENCIAS_POR_MODALIDADE = {
    DOUTORADO_SANDUICHE_EXTERIOR: { unidade: 'meses', opcoes: ['4', '5', '6', '7', '8', '9'] },
    PROFESSOR_VISITANTE_JUNIOR: { unidade: 'meses', opcoes: ['2', '3', '4', '5', '6', '7', '8', '9', '10'] },
    PROFESSOR_VISITANTE_SENIOR: { unidade: 'meses', opcoes: ['2', '3', '4', '5', '6', '7', '8', '9', '10'] },
    CAPACITACAO_CURTA_DURACAO: { unidade: 'dias', opcoes: ['15', '30', '45', '60', '75', '90'] },
    POS_DOUTORADO_BRASIL: { unidade: 'meses', opcoes: ['6', '7', '8', '9', '10', '11', '12'] },
    DOUTORADO_SANDUICHE_BRASIL: { unidade: 'meses', opcoes: ['6', '7', '8', '9', '10'] },
    PROFESSOR_VISITANTE_BRASIL: { unidade: 'meses', opcoes: ['0.5', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'] },
    JOVEM_TALENTO_BRASIL: { unidade: 'meses', opcoes: ['6', '7', '8', '9', '10', '11', '12'] },
  };

  const CATEGORIAS = [
    { valor: 'pos_graduando', label: 'Pós-graduando' },
    { valor: 'docente', label: 'Docente' },
    { valor: 'pesquisador', label: 'Pesquisador' },
    { valor: 'tecnico', label: 'Técnico' },
  ];

  const DOCS_EXTERIOR = [
    'Plano de Trabalho no Exterior (PDF)',
    'Carta de Aceite da Instituição Parceira no Exterior (PDF)',
    'Comprovante de Apólice de Seguro-Saúde com Repatriação (PDF)',
    'Autorização de Afastamento Assinada pelo Dirigente (PDF)',
    'Termo de Outorga e Aceite de Bolsa - Anexo XI (PDF)',
  ];

  const DOCS_BRASIL = [
    'Plano de Atividades no Brasil (PDF)',
    'Termo de Outorga e Aceite para Estrangeiro/Visitante - Anexo XII (PDF)',
    'Cópia do Passaporte e Visto de Entrada (PDF)',
  ];

  const MAX_BYTES = 10 * 1024 * 1024;
  const TIPOS_OK = /^(application\/pdf|image\/)/;
  const RE_ORCID = /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/i;

  function cpfValido(cpfStr) {
    const dig = String(cpfStr || '').replace(/\D/g, '');
    if (dig.length !== 11 || /^(\d)\1{10}$/.test(dig)) return false;
    for (let t = 9; t < 11; t++) {
      let soma = 0;
      for (let i = 0; i < t; i++) soma += Number(dig[i]) * (t + 1 - i);
      const dv = ((10 * soma) % 11) % 10;
      if (Number(dig[t]) !== dv) return false;
    }
    return true;
  }

  function isoDe(v) {
    const s = String(v || '').trim();
    if (!s) return '';
    const br = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (br) return br[3] + '-' + br[2] + '-' + br[1];
    const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    return iso ? iso[0] : '';
  }

  function opcoesVigenciaHTML(modalidade) {
    const cfg = VIGENCIAS_POR_MODALIDADE[modalidade];
    const lista = cfg ? cfg.opcoes : ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
    const dias = cfg && cfg.unidade === 'dias';
    return lista.map((v) => {
      const lbl = dias ? (v + ' dias') : (v === '0.5' ? '0,5 mês' : (v + (v === '1' ? ' mês' : ' meses')));
      return '<option value="' + esc(v) + '">' + esc(lbl) + '</option>';
    }).join('');
  }

  function formatarErroApi(errJson, statusCode) {
    if (errJson && Array.isArray(errJson.detail)) {
      const msgs = errJson.detail.map((e) => {
        const campo = Array.isArray(e.loc) ? e.loc.filter((x) => x !== 'body').join('.') : '';
        const msg = String(e.msg || '').replace(/^Value error,\s*/i, '');
        return campo ? `${campo}: ${msg}` : msg;
      }).filter(Boolean);
      if (msgs.length) return msgs.join(' | ');
    }
    if (errJson && typeof errJson.detail === 'string' && errJson.detail.trim()) {
      return errJson.detail;
    }
    return `Erro HTTP ${statusCode} ao processar indicação de bolsa.`;
  }

  function renderUpload(idx, nome, anexos) {
    const ja = (anexos || []).find((a) => a && (a.label || a.tipo_documento || '') === nome && a.status !== 'rejeitado');
    const idInput = 'bn-doc-' + idx;
    return '<label class="a4f-opcional" data-doc-wrap="' + idx + '">'
      + '<span class="fc-rot">' + esc(nome) + '</span>'
      + (ja
        ? '<small class="a4f-dica">Anexo já enviado: ' + esc(ja.nome_original || ja.name || 'arquivo') + '</small>'
        : '')
      + '<div class="fc-arquivo-wrap">'
        + '<input type="file" class="fc-arquivo-nativo bn-arquivo" id="' + idInput + '" data-nome="' + esc(nome) + '" accept="application/pdf,image/*" tabindex="-1" aria-hidden="true">'
        + '<div class="fc-arquivo-box" onclick="event.preventDefault();document.getElementById(\'' + idInput + '\').click()" role="button" tabindex="0" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();document.getElementById(\'' + idInput + '\').click();}" aria-label="Escolher arquivo">'
          + '<button type="button" class="fc-arquivo-btn" tabindex="-1"><i class="fi fi-rr-upload" aria-hidden="true"></i> Escolher arquivo</button>'
          + '<span class="fc-arquivo-nome" id="' + idInput + '-nome">Nenhum arquivo selecionado</span>'
          + '<button type="button" class="fc-arquivo-limpar" id="' + idInput + '-limpar" style="display:none;" title="Remover arquivo" aria-label="Remover arquivo" onclick="event.stopPropagation();"><i class="fi fi-rr-cross" aria-hidden="true"></i></button>'
        + '</div>'
        + '<small class="a4f-dica">PDF ou imagem, até 10 MB.</small>'
      + '</div>'
      + '</label>';
  }

  function construirHTML(ctx) {
    const anoPadrao = Math.min(2030, Math.max(2026, new Date().getFullYear()));
    const anos = [2026, 2027, 2028, 2029, 2030];

    const iesOpts = (ctx.iesLista || []).map((i) => {
      const v = String(i.valor || i.sigla || i.ies || i);
      const lbl = String(i.label || i.nome || v);
      return '<option value="' + esc(v) + '">' + esc(lbl) + '</option>';
    }).join('');

    const temasOpts = (ctx.temas || []).map((t) => {
      const v = String(t.nome || t.id || '');
      const lbl = (t.numero != null && t.numero !== '' ? 'Tema ' + t.numero + ': ' : '') + (t.titulo || t.nome || v);
      return '<option value="' + esc(v) + '">' + esc(lbl) + '</option>';
    }).join('');

    const docsExtHtml = DOCS_EXTERIOR.map((n, i) => renderUpload(i, n, ctx.anexos)).join('');
    const docsBrHtml = DOCS_BRASIL.map((n, i) => renderUpload(DOCS_EXTERIOR.length + i, n, ctx.anexos)).join('');
    const ehEdicao = Boolean(ctx.id);
    const edicaoComBeneficiario = Boolean(ehEdicao && ctx.bolsa && ctx.bolsa.beneficiario_id);

    return '<form id="bn-form" class="fc-form a4-familias" novalidate>'
      + '<h1 class="a4f-titulo">' + (ehEdicao ? 'Editando indicação de bolsa' : 'Indicação de bolsa') + '</h1>'
      + '<div class="fc-grade">'
        // Família 1 — Vínculo e seleção da indicação
        + '<div class="a4f-familia">'
          + '<div class="a4f-par a4f-par--bolsa-vinculo">'
            + '<label data-campo="instituicao_id">'
              + '<span class="fc-rot">IES proponente</span>'
              + '<select name="instituicao_id" id="bn-ies" required>'
                + '<option value="">Selecione a IES…</option>' + iesOpts
              + '</select>'
            + '</label>'
            + '<label data-campo="tema_id">'
              + '<span class="fc-rot">Tema estratégico</span>'
              + '<select name="tema_id" id="bn-tema" required>'
                + '<option value="">Selecione o tema…</option>' + temasOpts
              + '</select>'
            + '</label>'
          + '</div>'
          + '<div class="a4f-par a4f-par--bolsa-mods">'
            + '<label class="a4f-opcional" data-campo="projeto_id">'
              + '<span class="fc-rot">Projeto vinculado</span>'
              + '<select name="projeto_id" id="bn-projeto">'
                + '<option value="">Nenhum projeto específico</option>'
              + '</select>'
              + '<small class="a4f-dica">Projetos cadastrados no tema selecionado.</small>'
            + '</label>'
            + '<label class="a4f-opcional" data-campo="ppg_id">'
              + '<span class="fc-rot">PPG vinculado</span>'
              + '<select name="ppg_id" id="bn-ppg">'
                + '<option value="">Selecione o PPG…</option>'
              + '</select>'
            + '</label>'
          + '</div>'
          + '<div class="a4f-par a4f-par--bolsa-selecao">'
            + '<label data-campo="janela">'
              + '<span class="fc-rot">Janela</span>'
              + '<select name="janela" id="bn-janela" data-seg="1" required>'
                + '<option value="">Selecione…</option>'
                + '<option value="1_janela">1ª janela</option>'
                + '<option value="2_janela">2ª janela</option>'
              + '</select>'
            + '</label>'
            + '<label data-campo="situacao_selecao">'
              + '<span class="fc-rot">Situação</span>'
              + '<select name="situacao_selecao" id="bn-situacao_selecao" data-seg="1" required>'
                + '<option value="">Selecione…</option>'
                + '<option value="aprovado">Aprovado</option>'
                + '<option value="cadastro_reserva">Cadastro reserva</option>'
              + '</select>'
            + '</label>'
          + '</div>'
        + '</div>'

        // Família 2 — Configuração da bolsa
        + '<div class="a4f-familia">'
          + '<label data-campo="tipo_fluxo">'
            + '<span class="fc-rot">Localidade da bolsa</span>'
            + '<select name="tipo_fluxo" id="bn-fluxo" data-seg="1" required>'
              + '<option value="OUT">Bolsa no Exterior (OUT)</option>'
              + '<option value="IN">Bolsa no Brasil (IN)</option>'
            + '</select>'
          + '</label>'
          + '<div class="a4f-par a4f-par--bolsa-mods">'
            + '<label data-campo="modalidade">'
              + '<span class="fc-rot">Modalidade da bolsa</span>'
              + '<select name="modalidade" id="bn-modalidade" required>'
                + '<option value="">Selecione a modalidade…</option>'
              + '</select>'
            + '</label>'
            + '<label data-campo="vigencia">'
              + '<span class="fc-rot" id="bn-vigencia-rot">Vigência (meses)</span>'
              + '<select name="vigencia" id="bn-vigencia" required>'
                + '<option value="">Selecione…</option>'
              + '</select>'
            + '</label>'
          + '</div>'
          + '<div class="a4f-par a4f-par--bolsa-geo">'
            + '<label data-campo="pais">'
              + '<span class="fc-rot" id="bn-pais-rot">País de destino</span>'
              + '<input type="text" name="pais" id="bn-pais" list="bn-dl-paises" placeholder="Ex.: Portugal, Alemanha, Estados Unidos" required>'
              + '<datalist id="bn-dl-paises"></datalist>'
            + '</label>'
            + '<label class="a4f-opcional" data-campo="ano">'
              + '<span class="fc-rot">Ano de referência</span>'
              + '<select name="ano" id="bn-ano">'
                + anos.map((a) => '<option value="' + a + '"' + (a === anoPadrao ? ' selected' : '') + '>' + a + '</option>').join('')
              + '</select>'
            + '</label>'
          + '</div>'
          + '<div class="a4f-par a4f-par--bolsa-datas">'
            + '<label class="a4f-opcional" data-campo="data_inicio">'
              + '<span class="fc-rot">Início previsto</span>'
              + '<input type="date" name="data_inicio" id="bn-data_inicio">'
            + '</label>'
            + '<label class="a4f-opcional" data-campo="data_fim">'
              + '<span class="fc-rot">Término previsto</span>'
              + '<input type="date" name="data_fim" id="bn-data_fim">'
            + '</label>'
          + '</div>'
          + '<div class="a4f-erro" id="bn-erro-datas" hidden></div>'
        + '</div>'

        // Família 3 — Dados mínimos do beneficiário
        + '<div class="a4f-familia">'
          + '<div class="a4f-par a4f-par--bolsa-pessoa">'
            + '<label data-campo="beneficiario_nome">'
              + '<span class="fc-rot">Nome completo do bolsista</span>'
              + '<input type="text" name="beneficiario_nome" id="bn-bolsista_nome" placeholder="Nome completo" required>'
            + '</label>'
            + '<label' + (edicaoComBeneficiario ? ' class="a4f-opcional"' : '') + ' data-campo="beneficiario_documento">'
              + '<span class="fc-rot">CPF ou passaporte</span>'
              + '<input type="text" name="beneficiario_documento" id="bn-bolsista_doc" placeholder="' + (edicaoComBeneficiario ? 'Preencha apenas para alterar' : '000.000.000-00 ou passaporte') + '"' + (edicaoComBeneficiario ? '' : ' required') + '>'
            + '</label>'
          + '</div>'
          + '<div class="a4f-erro" id="bn-erro-doc" hidden></div>'
          + '<div class="a4f-par a4f-par--bolsa-contato">'
            + '<label' + (edicaoComBeneficiario ? ' class="a4f-opcional"' : '') + ' data-campo="beneficiario_email">'
              + '<span class="fc-rot">E-mail institucional / Google do bolsista</span>'
              + '<input type="text" name="beneficiario_email" id="bn-bolsista_email" placeholder="' + (edicaoComBeneficiario ? 'Opcional na edição' : 'bolsista@instituicao.br') + '"' + (edicaoComBeneficiario ? '' : ' required') + '>'
            + '</label>'
            + '<label class="a4f-opcional" data-campo="categoria_beneficiario">'
              + '<span class="fc-rot">Categoria</span>'
              + '<select name="categoria_beneficiario" id="bn-categoria">'
                + '<option value="">Selecione…</option>'
                + CATEGORIAS.map((c) => '<option value="' + esc(c.valor) + '">' + esc(c.label) + '</option>').join('')
              + '</select>'
            + '</label>'
          + '</div>'
          + '<label class="a4f-opcional" data-campo="beneficiario_lattes">'
            + '<span class="fc-rot">Currículo Lattes ou ORCID</span>'
            + '<input type="text" name="beneficiario_lattes" id="bn-bolsista_lattes" placeholder="https://lattes.cnpq.br/... ou 0000-0000-0000-0000">'
          + '</label>'
          + '<div class="a4f-aviso">'
            + '<strong>Cadastro pelo próprio bolsista:</strong> ao enviar a indicação, o beneficiário recebe no e-mail acima um link para entrar com o Google na plataforma e completar os dados pessoais, de endereço, acadêmicos e de diversidade em <strong>Meus dados</strong>.'
          + '</div>'
        + '</div>'

        // Família 4 — Justificativa e documentos (opcionais)
        + '<div class="a4f-familia">'
          + '<label class="a4f-opcional" data-campo="justificativa">'
            + '<span class="fc-rot">Justificativa acadêmica da indicação</span>'
            + '<textarea name="justificativa" id="bn-justificativa" rows="3" placeholder="Descreva brevemente o vínculo com a ação/projeto e a finalidade da bolsa…"></textarea>'
          + '</label>'
          + '<details class="a4f-expansivel" data-grupo="anexos-bolsa">'
            + '<summary>Documentos comprobatórios (opcionais na indicação)</summary>'
            + '<div class="a4f-expansivel-corpo">'
              + '<div id="bn-docs-out" style="display:flex;flex-direction:column;gap:14px;">' + docsExtHtml + '</div>'
              + '<div id="bn-docs-in" style="display:flex;flex-direction:column;gap:14px;" hidden>' + docsBrHtml + '</div>'
            + '</div>'
          + '</details>'
        + '</div>'
      + '</div>'
      + '<div class="mb-acoes">'
        + '<span class="a4f-resumo" id="bn-resumo"></span>'
        + '<span class="mb-status" id="bn-status" role="status" aria-live="polite"></span>'
        + '<button type="button" class="mb-btn mb-btn-secundario" id="bn-cancelar">Cancelar</button>'
        + ((ehEdicao && ctx.bolsa && ctx.bolsa.status !== 'rascunho') ? '' : '<button type="button" class="mb-btn mb-btn-secundario" id="bn-rascunho">Salvar rascunho</button>')
        + '<button type="button" class="mb-btn mb-btn-primario" id="bn-enviar">' + (ehEdicao ? 'Salvar alterações' : 'Enviar indicação') + '</button>'
      + '</div>'
    + '</form>';
  }

  async function subirAnexosBolsa(form, ctx, rede) {
    const anexos = (ctx.anexos || []).slice();
    const inputs = Array.from(form.querySelectorAll('input[type="file"].bn-arquivo'));
    const token = localStorage.getItem('cgt_token');

    for (const inp of inputs) {
      if (inp.closest('[hidden]') || !inp.files || !inp.files[0]) continue;
      const file = inp.files[0];
      if (file.size >= MAX_BYTES) throw new Error('"' + file.name + '" passa de 10 MB.');
      if (!TIPOS_OK.test(file.type)) throw new Error('"' + file.name + '" não é PDF nem imagem.');

      const formData = new FormData();
      formData.append('file', file);
      formData.append('rede', rede || 'default');
      formData.append('categoria', 'bolsas');

      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(formatarErroApi(err, res.status));
      }
      const data = await res.json();
      anexos.push({
        id: data.id,
        arquivo_id: data.id,
        tipo_documento: inp.dataset.nome || file.name,
        nome_original: data.nome_original || file.name,
      });
    }
    return anexos;
  }

  async function carregarIesRede(sessao, rascunho) {
    const vistas = new Set();
    const lista = [];
    const add = (sigla, nome) => {
      const s = String(sigla || '').trim();
      if (!s || vistas.has(s.toUpperCase())) return;
      vistas.add(s.toUpperCase());
      lista.push({ valor: s, label: nome && nome !== s ? `${s} — ${nome}` : s });
    };
    if (window.CGT && typeof window.CGT.carregar === 'function') {
      const diag = await window.CGT.carregar('diagnostico').catch(() => []);
      (diag || []).forEach((d) => add(d.sigla || d.ies || d.id, d.nome_completo));
    }
    if (!lista.length && window.CGT_LISTAS && typeof window.CGT_LISTAS.instituicoes === 'function') {
      const insts = await window.CGT_LISTAS.instituicoes().catch(() => []);
      (insts || []).forEach((i) => add(i.sigla, i.nome));
    }
    if (sessao && sessao.ies_origem) add(sessao.ies_origem, '');
    if (rascunho && rascunho.instituicao_id) add(rascunho.instituicao_id, '');
    return lista.sort((a, b) => a.valor.localeCompare(b.valor, 'pt-BR'));
  }

  async function abrir(opcoes) {
    const o = opcoes || {};
    const sessao = o.sessao || (window.CGT_GATE && window.CGT_GATE.sessao);
    if (!sessao) return;

    const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE || '';
    const token = localStorage.getItem('cgt_token');
    const authHeaders = token ? { Authorization: 'Bearer ' + token } : {};

    const carregarJson = (url) =>
      fetch(url, { headers: authHeaders, credentials: 'same-origin' })
        .then((r) => (r.ok ? r.json() : []))
        .catch(() => []);

    const rascunho = o.bolsa || null;
    const [temasDocs, projetosDocs, ppgsDocs, iesNorm, paisesLista] = await Promise.all([
      window.CGT.carregar('temas').catch(() => []),
      rede ? carregarJson('/api/planejamento/' + encodeURIComponent(rede) + '/projetos') : Promise.resolve([]),
      rede ? carregarJson('/api/rede/' + encodeURIComponent(rede) + '/tema_ppgs') : Promise.resolve([]),
      carregarIesRede(sessao, rascunho),
      (window.CGT_LISTAS && typeof window.CGT_LISTAS.paises === 'function')
        ? window.CGT_LISTAS.paises().catch(() => [])
        : Promise.resolve([]),
    ]);

    const ctx = {
      sessao,
      rede,
      id: rascunho ? rascunho.id : null,
      bolsa: rascunho,
      anexos: (rascunho && rascunho.attachments) || [],
      temas: Array.isArray(temasDocs) ? temasDocs : [],
      projetos: Array.isArray(projetosDocs) ? projetosDocs : [],
      ppgs: Array.isArray(ppgsDocs) ? ppgsDocs : [],
      iesLista: iesNorm,
      aoSalvar: o.aoSalvar || null,
      aoCancelar: o.aoCancelar || null,
    };

    const host = o.host || null;
    let container = host;
    let overlay = null;
    if (!host) {
      document.getElementById('bn-modal')?.remove();
      document.getElementById('bn-overlay')?.remove();
      overlay = document.createElement('div');
      overlay.id = 'bn-overlay';
      overlay.className = 'srv-modal-overlay open';
      const wrap = document.createElement('div');
      wrap.id = 'bn-modal';
      wrap.className = 'srv-modal open gaia-form-modal';
      document.body.appendChild(overlay);
      document.body.appendChild(wrap);
      document.body.style.overflow = 'hidden';
      container = wrap;
    }

    container.innerHTML = host
      ? construirHTML(ctx)
      : '<div id="a4-page"><div class="a4-doc-body">' + construirHTML(ctx) + '</div></div>';

    const form = container.querySelector('#bn-form');
    const selIes = form.querySelector('#bn-ies');
    const selTema = form.querySelector('#bn-tema');
    const selProjeto = form.querySelector('#bn-projeto');
    const selPpg = form.querySelector('#bn-ppg');
    const selJanela = form.querySelector('#bn-janela');
    const selSituacao = form.querySelector('#bn-situacao_selecao');
    const selFluxo = form.querySelector('#bn-fluxo');
    const selMod = form.querySelector('#bn-modalidade');
    const selVig = form.querySelector('#bn-vigencia');
    const rotVig = form.querySelector('#bn-vigencia-rot');
    const inpPais = form.querySelector('#bn-pais');
    const rotPais = form.querySelector('#bn-pais-rot');
    const dlPaises = form.querySelector('#bn-dl-paises');
    const selAno = form.querySelector('#bn-ano');
    const inpIni = form.querySelector('#bn-data_inicio');
    const inpFim = form.querySelector('#bn-data_fim');
    const inpNome = form.querySelector('#bn-bolsista_nome');
    const inpDoc = form.querySelector('#bn-bolsista_doc');
    const inpEmail = form.querySelector('#bn-bolsista_email');
    const selCat = form.querySelector('#bn-categoria');
    const inpLattes = form.querySelector('#bn-bolsista_lattes');
    const txtJust = form.querySelector('#bn-justificativa');
    const docsOut = form.querySelector('#bn-docs-out');
    const docsIn = form.querySelector('#bn-docs-in');
    const erroDatas = form.querySelector('#bn-erro-datas');
    const erroDoc = form.querySelector('#bn-erro-doc');
    const resumo = form.querySelector('#bn-resumo');
    const statusEl = form.querySelector('#bn-status');

    if (dlPaises && Array.isArray(paisesLista)) {
      dlPaises.innerHTML = paisesLista
        .map((p) => {
          const nome = typeof p === 'string' ? p : (p.nome || p.name || '');
          return nome ? '<option value="' + esc(nome) + '">' : '';
        })
        .join('');
    }

    if (sessao.ies_origem && selIes) {
      selIes.value = sessao.ies_origem;
      if (sessao.papel === 'representante_programa') {
        selIes.disabled = true;
      }
    }
    if (sessao.tema_id && selTema && !selTema.value) {
      selTema.value = sessao.tema_id;
    }

    if (window.CGT_FORM && typeof window.CGT_FORM.segmentado === 'function') {
      if (selJanela) window.CGT_FORM.segmentado(selJanela);
      if (selSituacao) window.CGT_FORM.segmentado(selSituacao);
      if (selFluxo) window.CGT_FORM.segmentado(selFluxo);
    }

    function popularProjetos() {
      if (!selProjeto) return;
      const tema = selTema ? selTema.value : '';
      const lista = ctx.projetos.filter((p) => !tema || (p.tema_id || p.tema) === tema);
      const atual = selProjeto.value;
      selProjeto.innerHTML = '<option value="">Nenhum projeto específico</option>'
        + lista.map((p) => '<option value="' + esc(p.id) + '">' + esc(p.titulo || p.id) + '</option>').join('');
      if (atual && lista.some((p) => String(p.id) === String(atual))) selProjeto.value = atual;
    }

    function popularPpgs() {
      if (!selPpg) return;
      const ies = selIes ? String(selIes.value || '').trim().toUpperCase() : '';
      const lista = ctx.ppgs.filter((p) => !ies || String(p.ies || '').trim().toUpperCase() === ies);
      const base = lista.length ? lista : ctx.ppgs;
      const vistos = new Set();
      const ops = [];
      base.forEach((p) => {
        const cod = String(p.codigo_ppg || '').trim();
        if (!cod || vistos.has(cod)) return;
        vistos.add(cod);
        const rot = [p.nome_ppg || cod, cod !== p.nome_ppg ? '(' + cod + ')' : '', p.ies, p.nota ? 'Nota ' + p.nota : ''].filter(Boolean).join(' · ');
        ops.push('<option value="' + esc(cod) + '">' + esc(rot) + '</option>');
      });
      const atual = selPpg.value;
      selPpg.innerHTML = '<option value="">Selecione o PPG…</option>' + ops.join('');
      if (atual && vistos.has(atual)) selPpg.value = atual;
    }

    function atualizarPorFluxo() {
      const fluxo = selFluxo ? selFluxo.value : 'OUT';
      const listaMod = MODALIDADES[fluxo] || MODALIDADES.OUT;
      const modAtual = selMod ? selMod.value : '';
      if (selMod) {
        selMod.innerHTML = '<option value="">Selecione a modalidade…</option>'
          + listaMod.map((m) => '<option value="' + esc(m.valor) + '">' + esc(m.label) + '</option>').join('');
        if (modAtual && listaMod.some((m) => m.valor === modAtual)) selMod.value = modAtual;
      }
      if (rotPais) rotPais.textContent = fluxo === 'IN' ? 'País de origem' : 'País de destino';
      if (docsOut) docsOut.hidden = fluxo === 'IN';
      if (docsIn) docsIn.hidden = fluxo !== 'IN';
      atualizarPorModalidade();
    }

    function atualizarPorModalidade() {
      const mod = selMod ? selMod.value : '';
      const cfg = VIGENCIAS_POR_MODALIDADE[mod];
      if (rotVig) rotVig.textContent = cfg && cfg.unidade === 'dias' ? 'Vigência (dias)' : 'Vigência (meses)';
      const vigAtual = selVig ? selVig.value : '';
      if (selVig) {
        selVig.innerHTML = '<option value="">Selecione…</option>' + opcoesVigenciaHTML(mod);
        if (vigAtual && (!cfg || cfg.opcoes.includes(vigAtual))) selVig.value = vigAtual;
      }
    }

    function atualizarPendencias() {
      const isoIni = isoDe(inpIni && inpIni.value);
      const isoFim = isoDe(inpFim && inpFim.value);
      const datasInv = Boolean(isoIni && isoFim && isoFim < isoIni);
      const lFim = form.querySelector('[data-campo="data_fim"]');
      if (lFim) lFim.classList.toggle('a4f-invalido', datasInv);
      erroDatas.hidden = !datasInv;
      erroDatas.textContent = datasInv ? 'O término previsto não pode ser anterior ao início.' : '';

      const docRaw = String((inpDoc && inpDoc.value) || '').trim();
      const digDoc = docRaw.replace(/\D/g, '');
      const cpfInv = Boolean(docRaw && digDoc && !/[A-Za-z]/.test(docRaw) && !cpfValido(digDoc));
      const lDoc = form.querySelector('[data-campo="beneficiario_documento"]');
      if (lDoc) lDoc.classList.toggle('a4f-invalido', cpfInv);
      erroDoc.hidden = !cpfInv;
      erroDoc.textContent = cpfInv ? 'CPF inválido — verifique os 11 dígitos ou informe o número do passaporte.' : '';

      const emailTxt = String((inpEmail && inpEmail.value) || '').trim();
      const emailInv = Boolean(emailTxt && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emailTxt));

      const edicaoComBeneficiario = Boolean(ctx.id && ctx.bolsa && ctx.bolsa.beneficiario_id);
      const faltam = [];
      if (!selIes || !selIes.value) faltam.push('IES proponente');
      if (!selTema || !selTema.value) faltam.push('tema estratégico');
      if (!selJanela || !selJanela.value) faltam.push('janela');
      if (!selSituacao || !selSituacao.value) faltam.push('situação');
      if (!selMod || !selMod.value) faltam.push('modalidade');
      if (!selVig || !selVig.value) faltam.push('vigência');
      if (!inpPais || !String(inpPais.value || '').trim()) faltam.push('país');
      if (!inpNome || !String(inpNome.value || '').trim()) faltam.push('nome do bolsista');
      if (!edicaoComBeneficiario && !docRaw) faltam.push('CPF ou passaporte');
      else if (cpfInv) faltam.push('CPF válido');
      if (!edicaoComBeneficiario && !emailTxt) faltam.push('e-mail do bolsista');
      else if (emailInv) faltam.push('e-mail válido');
      if (datasInv) faltam.push('datas válidas');

      resumo.textContent = faltam.length ? 'Faltam: ' + faltam.join(', ') + '.' : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
      return { datasInv, cpfInv, emailInv, faltam };
    }

    async function enviar(statusAlvo) {
      const statusTxt = statusAlvo === 'rascunho'
        ? 'rascunho'
        : (ctx.id && ctx.bolsa && ctx.bolsa.status && ctx.bolsa.status !== 'rascunho'
            ? ctx.bolsa.status
            : 'planejada');
      statusEl.textContent = '';
      statusEl.className = 'mb-status';

      const chk = atualizarPendencias();
      if (statusTxt !== 'rascunho' && chk.faltam.length) {
        statusEl.textContent = 'Confira: ' + chk.faltam.join(', ') + '.';
        statusEl.className = 'mb-status mb-erro';
        return;
      }
      if (chk.cpfInv || chk.datasInv || chk.emailInv) {
        statusEl.textContent = 'Corrija os campos inválidos antes de salvar.';
        statusEl.className = 'mb-status mb-erro';
        return;
      }

      const nomeBolsista = String((inpNome && inpNome.value) || '').trim();
      if (statusTxt === 'rascunho' && nomeBolsista.length < 2) {
        statusEl.textContent = 'Informe ao menos o nome do bolsista para salvar o rascunho.';
        statusEl.className = 'mb-status mb-erro';
        if (inpNome) inpNome.focus();
        return;
      }

      const btnEnv = form.querySelector('#bn-enviar');
      const btnRas = form.querySelector('#bn-rascunho');
      if (btnEnv) btnEnv.disabled = true;
      if (btnRas) btnRas.disabled = true;
      statusEl.textContent = statusTxt === 'rascunho'
        ? 'Salvando rascunho…'
        : (ctx.id ? 'Salvando alterações…' : 'Enviando indicação e e-mail…');

      try {
        const escopo = window.CGT.escopoDeEscrita('bolsas', sessao);
        if (!escopo) throw new Error('Seu vínculo não possui permissão para indicar bolsas nesta rede.');
        if (!rede) throw new Error('Rede não identificada.');

        const anexos = await subirAnexosBolsa(form, ctx, rede);
        ctx.anexos = anexos;

        const modVal = selMod ? selMod.value : 'DOUTORADO_SANDUICHE_EXTERIOR';
        const fluxoVal = selFluxo ? selFluxo.value : 'OUT';
        const vigVal = selVig && selVig.value ? Number(selVig.value) : null;
        const ehDias = modVal === 'CAPACITACAO_CURTA_DURACAO';
        const paisVal = String((inpPais && inpPais.value) || '').trim() || null;
        const refLattes = String((inpLattes && inpLattes.value) || '').trim();
        const ehOrcid = RE_ORCID.test(refLattes);

        const payload = {
          instituicao_id: (selIes && selIes.value) || sessao.ies_origem || escopo.ies || 'COMITE_GESTOR',
          tema_id: (selTema && selTema.value) || escopo.tema || null,
          projeto_id: (selProjeto && selProjeto.value) || null,
          ppg_id: (selPpg && selPpg.value) || null,
          janela: (selJanela && selJanela.value) || null,
          situacao_selecao: (selSituacao && selSituacao.value) || null,
          tipo_fluxo: fluxoVal,
          modalidade: modVal,
          duracao_meses: !ehDias && vigVal ? vigVal : null,
          duracao_dias: ehDias && vigVal ? vigVal : null,
          pais_destino: fluxoVal === 'OUT' ? paisVal : null,
          pais_origem: fluxoVal === 'IN' ? paisVal : null,
          ano: selAno && selAno.value ? Number(selAno.value) : null,
          data_inicio: (inpIni && inpIni.value) || null,
          data_fim: (inpFim && inpFim.value) || null,
          beneficiario_nome: nomeBolsista,
          beneficiario_documento: String((inpDoc && inpDoc.value) || '').trim() || null,
          beneficiario_email: String((inpEmail && inpEmail.value) || '').trim().toLowerCase() || null,
          beneficiario_lattes: (!ehOrcid && refLattes) ? refLattes : null,
          beneficiario_orcid: ehOrcid ? refLattes : null,
          categoria_beneficiario: (selCat && selCat.value) || null,
          justificativa_indicacao: String((txtJust && txtJust.value) || '').trim() || null,
          status: statusTxt,
          origem_registro: 'MANUAL_EXTERNO',
          anexos: anexos.map((a) => ({ arquivo_id: a.arquivo_id || a.id, tipo_documento: a.tipo_documento })),
        };

        const url = ctx.id
          ? '/api/mobilidade/' + encodeURIComponent(rede) + '/bolsas/' + encodeURIComponent(ctx.id)
          : '/api/mobilidade/' + encodeURIComponent(rede) + '/bolsas';
        const res = await fetch(url, {
          method: ctx.id ? 'PUT' : 'POST',
          headers: Object.assign({ 'Content-Type': 'application/json' }, authHeaders),
          credentials: 'same-origin',
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          throw new Error(formatarErroApi(errJson, res.status));
        }

        const criada = await res.json();
        ctx.id = criada && criada.id ? criada.id : ctx.id;
        statusEl.textContent = statusTxt === 'rascunho'
          ? 'Rascunho salvo com sucesso.'
          : (o.bolsa ? 'Alterações salvas com sucesso!' : 'Indicação registrada e convite encaminhado ao bolsista!');
        statusEl.className = 'mb-status mb-ok';

        if (statusTxt !== 'rascunho') {
          setTimeout(() => {
            if (!host) {
              document.getElementById('bn-overlay')?.remove();
              document.getElementById('bn-modal')?.remove();
              document.body.style.overflow = '';
            }
            if (typeof ctx.aoSalvar === 'function') {
              ctx.aoSalvar(criada);
            } else {
              window.location.href = '/' + encodeURIComponent(rede) + '/orcamento';
            }
          }, 900);
        } else {
          if (btnEnv) btnEnv.disabled = false;
          if (btnRas) btnRas.disabled = false;
        }
      } catch (err) {
        statusEl.textContent = err && err.message ? err.message : 'Erro ao salvar indicação.';
        statusEl.className = 'mb-status mb-erro';
        if (btnEnv) btnEnv.disabled = false;
        if (btnRas) btnRas.disabled = false;
      }
    }

    if (selTema) selTema.addEventListener('change', () => { popularProjetos(); atualizarPendencias(); });
    if (selIes) selIes.addEventListener('change', () => { popularPpgs(); atualizarPendencias(); });
    if (selFluxo) selFluxo.addEventListener('change', () => { atualizarPorFluxo(); atualizarPendencias(); });
    if (selMod) selMod.addEventListener('change', () => { atualizarPorModalidade(); atualizarPendencias(); });
    form.addEventListener('click', (ev) => {
      const btnLimpar = ev.target.closest('.fc-arquivo-limpar');
      if (!btnLimpar) return;
      ev.stopPropagation();
      const wrap = btnLimpar.closest('.fc-arquivo-wrap');
      const inp = wrap && wrap.querySelector('input[type="file"]');
      const nomeEl = wrap && wrap.querySelector('.fc-arquivo-nome');
      const box = wrap && wrap.querySelector('.fc-arquivo-box');
      if (inp) inp.value = '';
      if (nomeEl) nomeEl.textContent = 'Nenhum arquivo selecionado';
      if (box) box.classList.remove('tem-arquivo');
      btnLimpar.style.display = 'none';
    });
    form.addEventListener('input', atualizarPendencias);
    form.addEventListener('change', (ev) => {
      const inp = ev.target && ev.target.matches('input[type="file"].fc-arquivo-nativo') ? ev.target : null;
      if (inp) {
        const wrap = inp.closest('.fc-arquivo-wrap');
        const nomeEl = wrap && wrap.querySelector('.fc-arquivo-nome');
        const box = wrap && wrap.querySelector('.fc-arquivo-box');
        const limpar = wrap && wrap.querySelector('.fc-arquivo-limpar');
        const f = inp.files && inp.files[0];
        if (nomeEl) nomeEl.textContent = f ? f.name : 'Nenhum arquivo selecionado';
        if (box) box.classList.toggle('tem-arquivo', !!f);
        if (limpar) limpar.style.display = f ? '' : 'none';
      }
      atualizarPendencias();
    });

    form.querySelector('#bn-enviar')?.addEventListener('click', () => enviar('enviado'));
    form.querySelector('#bn-rascunho')?.addEventListener('click', () => enviar('rascunho'));
    form.querySelector('#bn-cancelar')?.addEventListener('click', () => {
      if (!host) {
        document.getElementById('bn-overlay')?.remove();
        document.getElementById('bn-modal')?.remove();
        document.body.style.overflow = '';
      }
      if (typeof ctx.aoCancelar === 'function') ctx.aoCancelar();
    });
    if (overlay) {
      overlay.addEventListener('click', () => {
        document.getElementById('bn-overlay')?.remove();
        document.getElementById('bn-modal')?.remove();
        document.body.style.overflow = '';
        if (typeof ctx.aoCancelar === 'function') ctx.aoCancelar();
      });
    }

    popularProjetos();
    popularPpgs();
    atualizarPorFluxo();

    if (rascunho) {
      const poe = (el, val) => {
        if (!el || val === undefined || val === null || val === '') return;
        const s = String(val);
        if (el.tagName === 'SELECT' && !Array.from(el.options).some((op) => op.value === s)) {
          el.add(new Option(s, s));
        }
        el.value = s;
      };
      poe(selIes, rascunho.instituicao_id);
      popularPpgs();
      poe(selTema, rascunho.tema_id);
      popularProjetos();
      poe(selProjeto, rascunho.projeto_id);
      poe(selPpg, rascunho.ppg_id);
      if (rascunho.janela && selJanela) {
        selJanela.value = rascunho.janela;
        selJanela.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (rascunho.situacao_selecao && selSituacao) {
        selSituacao.value = rascunho.situacao_selecao;
        selSituacao.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (rascunho.tipo_fluxo && selFluxo) {
        selFluxo.value = rascunho.tipo_fluxo;
        selFluxo.dispatchEvent(new Event('change', { bubbles: true }));
      }
      poe(selMod, rascunho.modalidade);
      atualizarPorModalidade();
      const vigSaved = rascunho.duracao_dias != null ? rascunho.duracao_dias : rascunho.duracao_meses;
      if (vigSaved != null) {
        const vNorm = String(vigSaved).replace(/\.0+$/, '');
        poe(selVig, vNorm);
      }
      if (inpPais) inpPais.value = (rascunho.tipo_fluxo === 'IN' ? rascunho.pais_origem : rascunho.pais_destino) || '';
      if (rascunho.ano != null) poe(selAno, rascunho.ano);
      if (inpIni && rascunho.data_inicio) inpIni.value = String(rascunho.data_inicio).slice(0, 10);
      if (inpFim && rascunho.data_fim) inpFim.value = String(rascunho.data_fim).slice(0, 10);
      if (inpNome && rascunho.beneficiario_nome) inpNome.value = rascunho.beneficiario_nome;
      if (rascunho.categoria_beneficiario) poe(selCat, rascunho.categoria_beneficiario);
    }

    atualizarPendencias();
  }

  window.CGT_BOLSA = { abrir };
})();
