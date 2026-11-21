
(function () {
  'use strict';

  const { esc, fmtMoeda } = window.CGT;

  const MODALIDADES = {
    exterior: [
      { valor: 'doutorado_sanduiche_ext',      label: 'Doutorado Sanduíche' },
      { valor: 'professor_visitante_junior',    label: 'Professor Visitante Júnior' },
      { valor: 'professor_visitante_senior',    label: 'Professor Visitante Sênior' },
      { valor: 'capacitacao',                   label: 'Capacitação' },
    ],
    brasil: [
      { valor: 'pos_doutorado',                 label: 'Pós-Doutorado' },
      { valor: 'doutorado_sanduiche_br',         label: 'Doutorado Sanduíche no Brasil' },
      { valor: 'professor_visitante',            label: 'Professor Visitante' },
      { valor: 'jovem_talento',                  label: 'Jovem Talento' },
    ],
  };

  const VIGENCIAS = [
    '0.5','1','2','3','4','5','6','7','8','9','10','11','12'
  ];

  const VIGENCIAS_POR_MODALIDADE = {
    doutorado_sanduiche_ext:    { unidade: 'meses', opcoes: ['4','5','6','7','8','9'] },
    professor_visitante_junior: { unidade: 'meses', opcoes: ['2','3','4','5','6','7','8','9','10'] },
    professor_visitante_senior: { unidade: 'meses', opcoes: ['2','3','4','5','6','7','8','9','10'] },
    capacitacao:                { unidade: 'dias',  opcoes: ['15','30','45','60','75','90'] },
    pos_doutorado:              { unidade: 'meses', opcoes: ['6','7','8','9','10','11','12'] },
    doutorado_sanduiche_br:     { unidade: 'meses', opcoes: ['6','7','8','9','10'] },
    professor_visitante:        { unidade: 'meses', opcoes: ['0.5','1','2','3','4','5','6','7','8','9','10','11','12'] },
    jovem_talento:              { unidade: 'meses', opcoes: ['6','7','8','9','10','11','12'] },
  };

  function opcoesVigenciaHTML(modalidade) {
    const cfg = VIGENCIAS_POR_MODALIDADE[modalidade];
    if (!cfg) {
      return VIGENCIAS.map(v =>
        '<option value="' + v + '">' + (v === '0.5' ? '0,5 mês' : v + (v === '1' ? ' mês' : ' meses')) + '</option>'
      ).join('');
    }
    if (cfg.unidade === 'dias') {
      return cfg.opcoes.map(v => '<option value="' + v + '">' + v + ' dias</option>').join('');
    }
    return cfg.opcoes.map(v =>
      '<option value="' + v + '">' + (v === '0.5' ? '0,5 mês' : v + (v === '1' ? ' mês' : ' meses')) + '</option>'
    ).join('');
  }

  const DOCS_EXTERIOR = [
    { nome: 'Plano de Trabalho no Exterior (PDF)',                              obrigatorio: true  },
    { nome: 'Carta de Aceite da Instituição Parceira no Exterior (PDF)',        obrigatorio: true  },
    { nome: 'Comprovante de Apólice de Seguro-Saúde com Repatriação (PDF)',     obrigatorio: true  },
    { nome: 'Autorização de Afastamento Assinada pelo Dirigente (PDF)',         obrigatorio: true  },
    { nome: 'Termo de Outorga e Aceite de Bolsa - Anexo XI (PDF)',              obrigatorio: true  },
  ];

  const DOCS_BRASIL = [
    { nome: 'Plano de Atividades no Brasil (PDF)',                              obrigatorio: true  },
    { nome: 'Termo de Outorga e Aceite para Estrangeiro/Visitante - Anexo XII (PDF)', obrigatorio: true  },
    { nome: 'Cópia do Passaporte e Visto de Entrada (PDF)',                    obrigatorio: false },
  ];

  function sec(num, titulo, corpo) {
    return '<div class="pn-sec">'
      + '<div class="pn-sec-label"><span class="pn-sec-num">' + num + '</span>' + titulo + '</div>'
      + '<div class="pn-sec-corpo">' + corpo + '</div>'
      + '</div>';
  }

  function grupo(id, label, inp, obrigatorio) {
    const req = obrigatorio ? ' <span class="pdc-req">*</span>' : '';
    return '<div class="srv-form-group">'
      + '<label class="srv-form-label" for="' + id + '">' + esc(label) + req + '</label>'
      + inp
      + '</div>';
  }

  function input(id, type, placeholder, obrigatorio) {
    return grupo(id, placeholder || id, '<input type="' + type + '" class="srv-form-input" id="' + id
      + '" placeholder="' + esc(placeholder || '') + '">', obrigatorio);
  }

  function select(id, label, opcoes, placeholder, obrigatorio) {
    return grupo(id, label,
      '<select class="srv-form-input" id="' + id + '">'
      + '<option value="">' + esc(placeholder || 'Selecione…') + '</option>'
      + opcoes.map(o => '<option value="' + esc(o.valor || o) + '">' + esc(o.label || o) + '</option>').join('')
      + '</select>', obrigatorio);
  }

  function uploadInput(idx, nome, obrigatorio, anexos) {
    const ja  = (anexos || []).find(a => a && (a.label || '') === nome && a.status !== 'rejeitado');
    const rej = (anexos || []).find(a => a && (a.label || '') === nome && a.status === 'rejeitado');
    const rot = '<label class="srv-form-label">' + esc(nome)
      + (obrigatorio ? ' <span class="pdc-req">*</span>' : '') + '</label>';
    const inp = '<input type="file" class="srv-form-input pn-arquivo"'
      + ' id="bn-doc-' + idx + '" data-nome="' + esc(nome) + '"'
      + (obrigatorio && !ja ? ' data-obrigatorio="1"' : '')
      + (ja ? ' hidden' : '') + ' accept="application/pdf,image/*">';
    if (ja) {
      const ok = ja.status === 'aprovado';
      return '<div class="srv-form-group pn-doc-feito">' + rot
        + '<p class="pn-doc-ja"><i class="fi ' + (ok ? 'fi-rr-check' : 'fi-rr-hourglass-end') + ' pn-doc-ic" aria-hidden="true"></i>'
        + '<span class="pn-doc-arq">' + esc(ja.nome_original || ja.name || 'arquivo enviado') + '</span>'
        + '<span class="pn-doc-sit">' + (ok ? 'aprovado pelo comitê' : 'entregue, em análise') + '</span>'
        + '<button type="button" class="pn-doc-trocar" data-trocar="bn-doc-' + idx + '">Substituir</button>'
        + '</p>' + inp + '</div>';
    }
    if (rej) {
      return '<div class="srv-form-group pn-doc-recusado">' + rot
        + '<p class="pn-doc-ja pn-doc-ja--recusa"><i class="fi fi-rr-cross-circle pn-doc-ic" aria-hidden="true"></i>'
        + '<span class="pn-doc-arq">' + esc(rej.nome_original || rej.name || 'arquivo') + '</span>'
        + '<span class="pn-doc-sit">recusado' + (rej.justificativaRejeicao ? ': ' + esc(rej.justificativaRejeicao) : '') + ' — envie outro</span>'
        + '</p>' + inp + '</div>';
    }
    return '<div class="srv-form-group">' + rot + inp + '</div>';
  }

  function esqueleto(ctx) {
    const anoAtual = new Date().getFullYear();
    const fixos = '<div class="pn-fixos pn-perfil-novo">'
      + '<div><dt>Solicitante</dt><dd>' + esc(ctx.sessao.nome || ctx.sessao.uid || '—') + '</dd></div>'
      + '<div><dt>Instituição</dt><dd>' + esc(ctx.sessao.ies_origem || '—') + '</dd></div>'
      + '<div><dt>Exercício Orçamentário</dt><dd>' + anoAtual + '</dd></div>'
      + '</div>';

    const temasOpts = (ctx.temas || [])
      .map(t => '<option value="' + esc(t.nome || t.id) + '">' + esc(t.titulo || t.nome || t.id) + '</option>')
      .join('');
    const corpoS1 = '<div class="srv-form-group">'
        + '<label class="srv-form-label" for="bn-tema">Tema Estratégico <span class="pdc-req">*</span></label>'
        + '<select class="srv-form-input" id="bn-tema" required>'
            + '<option value="">Selecione o tema…</option>' + temasOpts
        + '</select>'
      + '</div>'
      + '<div class="srv-form-group">'
        + '<label class="srv-form-label" for="bn-plano_acao">Plano de Ação <span class="pdc-req">*</span></label>'
        + '<select class="srv-form-input" id="bn-plano_acao" required>'
            + '<option value="">Selecione primeiro o tema…</option>'
        + '</select>'
      + '</div>';

    const localidadeCards = '<div class="srv-form-group pn-rub-grupo">'
      + '<span class="srv-form-label pn-rub-titulo">Localidade da Bolsa <span class="pdc-req">*</span></span>'
      + '<select id="bn-localidade" hidden required>'
          + '<option value="">Selecione…</option>'
          + '<option value="exterior">Bolsa no Exterior</option>'
          + '<option value="brasil">Bolsa no Brasil</option>'
      + '</select>'
      + '<div class="pn-rub-cards" role="radiogroup">'
          + ['exterior','brasil'].map(v =>
              '<label class="pn-rub-card">'
              + '<input type="radio" class="bn-loc-radio" name="bn-loc-radio" value="' + v + '" aria-label="' + (v === 'exterior' ? 'Bolsa no Exterior' : 'Bolsa no Brasil') + '">'
              + '<div class="pn-rub-card-body">'
                  + '<div class="pn-rub-text">'
                      + '<div class="pn-rub-name">' + (v === 'exterior' ? 'Bolsa no Exterior' : 'Bolsa no Brasil') + '</div>'
                      + '<div class="pn-rub-desc">' + (v === 'exterior' ? 'Atividade em instituição parceira no exterior' : 'Atividade em instituição parceira no Brasil') + '</div>'
                  + '</div>'
                  + '<div class="pn-rub-dot" aria-hidden="true"></div>'
              + '</div>'
              + '</label>'
          ).join('')
      + '</div>'
    + '</div>';

    const modalidadeBloco = '<div id="bn-modalidade-grupo" hidden>'
      + '<div class="srv-form-group">'
          + '<label class="srv-form-label" for="bn-modalidade">Modalidade da Bolsa <span class="pdc-req">*</span></label>'
          + '<select class="srv-form-input" id="bn-modalidade" required>'
              + '<option value="">Selecione a modalidade…</option>'
          + '</select>'
      + '</div>'
    + '</div>';

    const vigenciaOpts = opcoesVigenciaHTML('');

    const corpoS2 = localidadeCards
      + modalidadeBloco
      + '<div class="srv-form-group">'
          + '<label class="srv-form-label" for="bn-vigencia" id="bn-vigencia-label">Vigência (Meses) <span class="pdc-req">*</span></label>'
          + '<select class="srv-form-input" id="bn-vigencia" required>'
              + '<option value="">Selecione…</option>' + vigenciaOpts
          + '</select>'
      + '</div>'
      + '<div class="pn-par">'
          + grupo('bn-bolsista_nome', 'Nome Completo',
              '<input type="text" class="srv-form-input" id="bn-bolsista_nome" placeholder="Nome completo do bolsista">', true)
          + grupo('bn-bolsista_doc', 'CPF / Passaporte',
              '<input type="text" class="srv-form-input" id="bn-bolsista_doc" placeholder="000.000.000-00 ou passaporte">', true)
      + '</div>'
      + '<div class="pn-par">'
          + grupo('bn-bolsista_email', 'E-mail',
              '<input type="email" class="srv-form-input" id="bn-bolsista_email" placeholder="email@instituicao.br">', true)
          + grupo('bn-bolsista_lattes', 'Currículo Lattes / ORCID',
              '<input type="url" class="srv-form-input" id="bn-bolsista_lattes" placeholder="http://lattes.cnpq.br/…">', false)
      + '</div>';

    const corpoS3 = '<div id="bn-anexos">'
      + '<div id="bn-docs-exterior" hidden>'
          + DOCS_EXTERIOR.map((d, i) => uploadInput(i, d.nome, d.obrigatorio, ctx.anexos)).join('')
      + '</div>'
      + '<div id="bn-docs-brasil" hidden>'
          + DOCS_BRASIL.map((d, i) => uploadInput(DOCS_EXTERIOR.length + i, d.nome, d.obrigatorio, ctx.anexos)).join('')
      + '</div>'
      + '<p class="pn-docs-aviso" id="bn-docs-aviso">Escolha a localidade da bolsa para ver os documentos exigidos.</p>'
    + '</div>';

    const corpoS4 = '<div class="srv-form-group">'
      + '<label class="srv-form-label" for="bn-justificativa">Justificativa da Indicação <span class="pdc-req">*</span></label>'
      + '<textarea class="srv-form-input srv-form-textarea" id="bn-justificativa" required '
          + 'placeholder="Descreva o impacto da bolsa para o desenvolvimento do projeto…"></textarea>'
    + '</div>';

    return ''
      + '<div class="srv-modal-header pn-header-novo">'
          + '<div class="pn-header-esq">'
              + '<div class="pn-header-icon" aria-hidden="true">'
                  + '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
                  + '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>'
                  + '</svg>'
              + '</div>'
              + '<h3>Indicação de Bolsa (Brasil / Exterior)</h3>'
          + '</div>'
          + '<div class="srv-modal-actions">'
              + '<button type="button" class="dash-btn-cancelar" id="bn-cancelar">Cancelar</button>'
              + '<button type="button" class="dash-btn-cancelar pn-btn-rascunho" id="bn-rascunho">'
                  + '<i class="fi fi-rr-disk" aria-hidden="true"></i> Salvar rascunho</button>'
              + '<button type="button" class="dash-btn-nova" id="bn-enviar">'
                  + '<i class="fi fi-rr-paper-plane" aria-hidden="true"></i> Enviar indicação</button>'
          + '</div>'
          + '<button type="button" class="srv-modal-close" id="bn-fechar" title="Fechar" aria-label="Fechar">'
              + '<i class="fi fi-rr-cross" aria-hidden="true"></i></button>'
      + '</div>'
      + '<div class="srv-modal-body">'
          + '<div class="srv-panel-left"><div id="bn-guia"></div></div>'
          + '<div class="srv-panel-right"><div class="srv-panel-right-inner">'
              + fixos
              + '<form id="bn-form">'
                  + sec(1, 'Vínculo Acadêmico', corpoS1)
                  + sec(2, 'Configuração da Bolsa e Dados do Beneficiário', corpoS2)
                  + sec(3, 'Documentação e Comprovantes', corpoS3)
                  + sec(4, 'Justificativa Acadêmica', corpoS4)
              + '</form>'
              + '<p class="pn-status" id="bn-status" role="status"></p>'
          + '</div></div>'
      + '</div>';
  }

  function coletar(modal) {
    const v = id => { const el = modal.querySelector('#' + id); return el ? String(el.value || '').trim() : ''; };
    return {
      tema:           v('bn-tema'),
      plano_acao:     v('bn-plano_acao'),
      localidade:     v('bn-localidade'),
      modalidade:     v('bn-modalidade'),
      vigencia:       v('bn-vigencia'),
      bolsista_nome:  v('bn-bolsista_nome'),
      bolsista_doc:   v('bn-bolsista_doc'),
      bolsista_email: v('bn-bolsista_email'),
      bolsista_lattes:v('bn-bolsista_lattes'),
      justificativa:  v('bn-justificativa'),
    };
  }

  const MAX_BYTES = 10 * 1024 * 1024;
  const TIPOS_OK = /^(application\/pdf|image\/)/;

  const MAPA_MODALIDADES_CAPES = {
    doutorado_sanduiche_ext:    'DOUTORADO_SANDUICHE',
    professor_visitante_junior: 'PROFESSOR_VISITANTE_OUT',
    professor_visitante_senior: 'PROFESSOR_VISITANTE_OUT',
    capacitacao:                'CAPACITACAO_CURTA',
    pos_doutorado:              'POS_DOC_IN',
    doutorado_sanduiche_br:     'DOUTORADO_SANDUICHE_BRASIL',
    professor_visitante:        'PROFESSOR_VISITANTE_IN',
    jovem_talento:              'JOVEM_TALENTO',
  };

  function mapearModalidadeCapes(valor, localidade) {
    if (MAPA_MODALIDADES_CAPES[valor]) return MAPA_MODALIDADES_CAPES[valor];
    if (valor === 'professor_visitante') {
      return localidade === 'exterior' ? 'PROFESSOR_VISITANTE_OUT' : 'PROFESSOR_VISITANTE_IN';
    }
    return valor;
  }

  function formatarErroApi(errJson, statusCode) {
    if (errJson && Array.isArray(errJson.detail)) {
      const msgs = errJson.detail.map(e => {
        const campo = Array.isArray(e.loc) ? e.loc.filter(x => x !== 'body').join('.') : '';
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

  function validar(modal, dados, status) {
    if (status === 'rascunho') return { faltando: [], semDoc: [] };
    const obrigatorios = [
      ['tema',          'Tema Estratégico'],
      ['plano_acao',    'Plano de Ação'],
      ['localidade',    'Localidade da Bolsa'],
      ['modalidade',    'Modalidade da Bolsa'],
      ['vigencia',      'Vigência'],
      ['bolsista_nome', 'Nome Completo do Bolsista'],
      ['bolsista_doc',  'CPF / Passaporte'],
      ['bolsista_email','E-mail do Bolsista'],
      ['justificativa', 'Justificativa da Indicação'],
    ];
    const faltando = obrigatorios.filter(([k]) => !dados[k]).map(([, l]) => l);
    const semDoc = Array.from(modal.querySelectorAll('input[type="file"].pn-arquivo[data-obrigatorio]'))
      .filter(inp => !inp.closest('[hidden]') && (!inp.files || !inp.files.length))
      .map(inp => inp.dataset.nome || 'Documento obrigatório');
    return { faltando, semDoc };
  }

  async function subirAnexosBolsa(modal, ctx, rede) {
    const anexos = (ctx.anexos || []).slice();
    const inputs = Array.from(modal.querySelectorAll('input[type="file"].pn-arquivo'));
    const token = localStorage.getItem('cgt_token');

    for (const inp of inputs) {
      if (!inp.files || !inp.files[0]) continue;
      const file = inp.files[0];
      if (file.size >= MAX_BYTES) throw new Error('"' + file.name + '" passa de 10 MB.');
      if (!TIPOS_OK.test(file.type)) throw new Error('"' + file.name + '" não é PDF nem imagem.');

      const nome = inp.dataset.nome || file.name;
      const formData = new FormData();
      formData.append('file', file);
      formData.append('rede', rede || 'default');
      formData.append('categoria', 'bolsas');

      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: token ? { 'Authorization': `Bearer ${token}` } : {},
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
        label: nome,
        nome_original: data.nome_original || file.name,
        status: 'pendente',
      });
    }
    return anexos;
  }

  async function gravar(modal, ctx, status) {
    const statusEl = modal.querySelector('#bn-status');
    const dados = coletar(modal);
    const { faltando, semDoc } = validar(modal, dados, status);

    if (faltando.length) {
      statusEl.textContent = 'Falta preencher: ' + faltando.join(', ') + '.';
      statusEl.className = 'pn-status pn-erro';
      return false;
    }
    if (semDoc.length) {
      statusEl.textContent = 'Falta anexar: ' + semDoc.join(', ') + '.';
      statusEl.className = 'pn-status pn-erro';
      return false;
    }

    const btnEnviar  = modal.querySelector('#bn-enviar');
    const btnRascunho = modal.querySelector('#bn-rascunho');
    if (btnEnviar)   btnEnviar.disabled   = true;
    if (btnRascunho) btnRascunho.disabled = true;
    statusEl.textContent = status === 'rascunho' ? 'Salvando rascunho…' : 'Enviando indicação…';
    statusEl.className = 'pn-status';

    try {
      const escopo = window.CGT.escopoDeEscrita('bolsas', ctx.sessao);
      if (!escopo) throw new Error('Vínculo não permite indicar bolsa nesta rede.');

      const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
      if (!rede) throw new Error('Nenhuma rede identificada para envio da bolsa.');

      const anexos = await subirAnexosBolsa(modal, ctx, rede);
      ctx.anexos = anexos;

      const isCapacitacao = dados.modalidade === 'capacitacao';
      const payload = {
        instituicao_id: ctx.sessao.ies_origem || escopo.ies || 'COMITE_GESTOR',
        beneficiario_id: dados.bolsista_doc || null,
        beneficiario_nome: dados.bolsista_nome,
        modalidade: mapearModalidadeCapes(dados.modalidade, dados.localidade),
        duracao_meses: !isCapacitacao && dados.vigencia ? Number(dados.vigencia) : null,
        duracao_dias: isCapacitacao && dados.vigencia ? Number(dados.vigencia) : null,
        tipo_fluxo: dados.localidade === 'brasil' ? 'IN' : 'OUT',
        status: status === 'rascunho' ? 'rascunho' : 'planejada',
        tema_id: dados.tema || escopo.tema || null,
        projeto_id: dados.plano_acao || escopo.projeto_id || null,
        origem_registro: 'MANUAL_EXTERNO',
        anexos: anexos.map(a => a.arquivo_id || a.id).filter(Boolean),
      };

      const token = localStorage.getItem('cgt_token');
      const res = await fetch(`/api/mobilidade/${encodeURIComponent(rede)}/bolsas`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(formatarErroApi(errJson, res.status));
      }

      const criada = await res.json();
      if (criada && criada.id) ctx.id = criada.id;

      statusEl.textContent = status === 'rascunho'
        ? 'Rascunho salvo com sucesso.'
        : 'Indicação enviada! Aguarde a análise do comitê.';
      statusEl.className = 'pn-status pn-ok';

      if (status !== 'rascunho') {
        setTimeout(() => {
          fechar(modal, true);
          if (typeof ctx.aoSalvar === 'function') {
            ctx.aoSalvar(criada);
          } else {
            window.location.href = `/${encodeURIComponent(rede)}/orcamento`;
          }
        }, 1200);
      } else {
        if (btnEnviar)   btnEnviar.disabled   = false;
        if (btnRascunho) btnRascunho.disabled = false;
      }
      return true;
    } catch (e) {
      statusEl.textContent = 'Erro ao salvar: ' + (e.message || String(e));
      statusEl.className = 'pn-status pn-erro';
      if (btnEnviar)   btnEnviar.disabled   = false;
      if (btnRascunho) btnRascunho.disabled = false;
      return false;
    }
  }

  function fechar(modal, salvou, aoCancelar) {
    const overlay = document.getElementById('bn-overlay');
    if (overlay) overlay.remove();
    if (modal)   modal.remove();
    if (overlay) document.body.style.overflow = '';
    if (!salvou && typeof aoCancelar === 'function') aoCancelar();
  }

  async function abrir(opcoes) {
    const o = opcoes || {};
    const sessao = o.sessao || (window.CGT_GATE && window.CGT_GATE.sessao);
    if (!sessao) return;

    const hostA4 = o.host || null;

    document.getElementById('bn-modal')?.remove();
    document.getElementById('bn-overlay')?.remove();

    let overlay = null;
    if (!hostA4) {
      overlay = document.createElement('div');
      overlay.id        = 'bn-overlay';
      overlay.className = 'srv-modal-overlay open';
    }

    const modal = document.createElement('div');
    modal.id        = 'bn-modal';
    modal.className = hostA4
      ? 'gaia-form-modal a4-gaia-form'
      : 'srv-modal open gaia-form-modal';
    if (!hostA4) {
      modal.setAttribute('role',       'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-label', 'Indicação de bolsa');
    }

    const [temasDocs, planosDocs] = await Promise.all([
      window.CGT.carregar('temas').catch(() => []),
      window.CGT.carregar('planos').catch(() => []),
    ]);

    const rascunho = o.bolsa || null;
    const ctx = {
      sessao,
      id:     rascunho ? rascunho.id : null,
      anexos: (rascunho && rascunho.attachments) || [],
      temas:  temasDocs  || [],
      planos: planosDocs || [],
      aoSalvar: o.aoSalvar || null,
    };

    modal.innerHTML = esqueleto(ctx);
    if (hostA4) {
      hostA4.innerHTML = '';
      hostA4.appendChild(modal);
    } else {
      document.body.appendChild(overlay);
      document.body.appendChild(modal);
      document.body.style.overflow = 'hidden';
    }

    const fnFechar = () => fechar(modal, false, o.aoCancelar);
    modal.querySelector('#bn-fechar')?.addEventListener('click', fnFechar);
    modal.querySelector('#bn-cancelar')?.addEventListener('click', fnFechar);
    if (overlay) overlay.addEventListener('click', fnFechar);

    modal.querySelector('#bn-enviar')?.addEventListener('click',   () => gravar(modal, ctx, 'enviado'));
    modal.querySelector('#bn-rascunho')?.addEventListener('click', () => gravar(modal, ctx, 'rascunho'));

    modal.addEventListener('click', ev => {
      const b = ev.target.closest('[data-trocar]');
      if (!b) return;
      const campo = modal.querySelector('#' + b.dataset.trocar);
      if (campo) { campo.hidden = false; campo.focus(); }
    });

    (function () {
      const selTema  = modal.querySelector('#bn-tema');
      const selPlano = modal.querySelector('#bn-plano_acao');
      if (!selTema || !selPlano) return;
      const todosPlanos = ctx.planos;

      function popularPlanos(temaNome) {
        const filtrados = temaNome
          ? todosPlanos.filter(p => p.tema === temaNome)
          : [];
        selPlano.innerHTML = filtrados.length
          ? '<option value="">Selecione o plano…</option>'
            + filtrados.map(p => '<option value="' + esc(p.id || p.nome || '') + '">'
                + esc(p.titulo || p.nome || p.id || '') + '</option>').join('')
          : '<option value="">Selecione primeiro o tema…</option>';
      }

      selTema.addEventListener('change', () => { popularPlanos(selTema.value); selPlano.value = ''; });
      if (selTema.value) popularPlanos(selTema.value);
    })();

    (function () {
      const selLoc  = modal.querySelector('#bn-localidade');
      const modGrupo = modal.querySelector('#bn-modalidade-grupo');
      const selMod  = modal.querySelector('#bn-modalidade');
      const dExt    = modal.querySelector('#bn-docs-exterior');
      const dBr     = modal.querySelector('#bn-docs-brasil');
      const dAviso  = modal.querySelector('#bn-docs-aviso');
      if (!selLoc) return;

      const selVig = modal.querySelector('#bn-vigencia');
      const lblVig = modal.querySelector('#bn-vigencia-label');

      function atualizarVigenciaPorModalidade(modVal) {
        if (!selVig) return;
        const atual = selVig.value;
        const cfg = VIGENCIAS_POR_MODALIDADE[modVal];
        if (lblVig) {
          lblVig.innerHTML = (cfg && cfg.unidade === 'dias' ? 'Vigência (Dias)' : 'Vigência (Meses)')
            + ' <span class="pdc-req">*</span>';
        }
        selVig.innerHTML = '<option value="">Selecione…</option>' + opcoesVigenciaHTML(modVal);
        if (atual && (!cfg || cfg.opcoes.includes(atual))) selVig.value = atual;
      }

      if (selMod) {
        selMod.addEventListener('change', () => atualizarVigenciaPorModalidade(selMod.value));
      }

      function atualizar(val) {
        const eExt = val === 'exterior';
        const eBr  = val === 'brasil';

        if (modGrupo) modGrupo.hidden = !val;
        if (selMod && val) {
          const opts = (MODALIDADES[val] || []);
          selMod.innerHTML = '<option value="">Selecione a modalidade…</option>'
            + opts.map(o => '<option value="' + esc(o.valor) + '">' + esc(o.label) + '</option>').join('');
          atualizarVigenciaPorModalidade(selMod.value);
        }

        if (dExt)   dExt.hidden   = !eExt;
        if (dBr)    dBr.hidden    = !eBr;
        if (dAviso) dAviso.hidden = !!(eExt || eBr);
      }

      modal.querySelectorAll('.bn-loc-radio').forEach(r => {
        r.addEventListener('change', () => {
          selLoc.value = r.value;
          atualizar(r.value);
        });
      });
      selLoc.addEventListener('change', () => {
        modal.querySelectorAll('.bn-loc-radio').forEach(r => { r.checked = (r.value === selLoc.value); });
        atualizar(selLoc.value);
      });

      if (selLoc.value) atualizar(selLoc.value);
    })();

    if (rascunho) {
      const puts = {
        'bn-tema': rascunho.tema, 'bn-plano_acao': rascunho.plano_acao,
        'bn-localidade': rascunho.localidade, 'bn-modalidade': rascunho.modalidade,
        'bn-vigencia': rascunho.vigencia,
        'bn-bolsista_nome': rascunho.bolsista_nome, 'bn-bolsista_doc': rascunho.bolsista_doc,
        'bn-bolsista_email': rascunho.bolsista_email, 'bn-bolsista_lattes': rascunho.bolsista_lattes,
        'bn-justificativa': rascunho.justificativa,
      };
      Object.entries(puts).forEach(([id, val]) => {
        const el = modal.querySelector('#' + id);
        if (el && val) el.value = val;
      });

      ['#bn-tema', '#bn-localidade'].forEach(sel => {
        const el = modal.querySelector(sel);
        if (el && el.value) el.dispatchEvent(new Event('change', { bubbles: true }));
      });
      if (rascunho.plano_acao) {
        const pa = modal.querySelector('#bn-plano_acao');
        if (pa) pa.value = rascunho.plano_acao;
      }
      if (rascunho.modalidade) {
        const mod = modal.querySelector('#bn-modalidade');
        if (mod) {
          mod.value = rascunho.modalidade;
          mod.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
      if (rascunho.vigencia) {
        const vig = modal.querySelector('#bn-vigencia');
        if (vig) vig.value = String(rascunho.vigencia);
      }
    }

    modal.querySelector('#bn-tema')?.focus();
  }

  window.CGT_BOLSA = { abrir };

})();
