(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const FUNCOES_REDE = [
    {
      id: 'comite_gestor_prpg',
      curto: 'Comitê Gestor · Pró-reitoria', // rótulo em frase do formulário
      label: 'Comitê Gestor — Pró-Reitor(a)',
      badge: 'Comitê Gestor PRPG',
      badgeClass: 'mb-funcao-badge--prpg',
      papel: 'comite_gestor',
      doc: true,
    },
    {
      id: 'comite_gestor_ri',
      curto: 'Comitê Gestor · Relações internacionais', // rótulo em frase do formulário
      label: 'Comitê Gestor — Responsável RI',
      badge: 'Comitê Gestor RI',
      badgeClass: 'mb-funcao-badge--ri',
      papel: 'comite_gestor',
      doc: true,
    },
    {
      id: 'comite_administrativo',
      curto: 'Comitê Administrativo', // rótulo em frase do formulário
      label: 'Comitê Administrativo',
      badge: 'Comitê Administrativo',
      badgeClass: 'mb-funcao-badge--adm',
      papel: 'comite_administrativo',
      doc: true,
    },
    {
      id: 'coord_tema',
      curto: 'Coordenação de tema', // rótulo em frase do formulário
      label: 'Coordenador(a) de Tema',
      badge: 'Coordenador de Tema',
      badgeClass: 'mb-funcao-badge--tema',
      papel: 'coord_tema',
      doc: true,
      exigeTema: true,
    },
    {
      id: 'representante_programa',
      curto: 'Representante de Programa', // rótulo em frase do formulário
      label: 'Representante de Programa',
      badge: 'Representante de Programa',
      badgeClass: 'mb-funcao-badge--ppg',
      papel: 'representante_programa',
      doc: false,
      exibePpg: true,
    },
    {
      id: 'responsavel_plano_acao',
      curto: 'Responsável pelo Plano de Ação',
      label: 'Responsável pelo Plano de Ação',
      badge: 'Resp. Plano de Ação',
      badgeClass: 'mb-funcao-badge--tema',
      papel: 'responsavel_plano_acao',
      doc: false,
    },
    {
      id: 'beneficiario',
      curto: 'Beneficiário',
      label: 'Beneficiário(a)',
      badge: 'Beneficiário',
      badgeClass: 'mb-funcao-badge--cg',
      papel: 'beneficiario',
      doc: false,
    },
  ];

  // Mantido para compatibilidade com chamadas externas
  const PAPEIS = FUNCOES_REDE;

  const TIPOS_DOC = [
    { id: 'ata_cg', label: 'Ata do Comitê Gestor' },
    { id: 'portaria', label: 'Portaria' },
    { id: 'oficio', label: 'Ofício' },
    { id: 'termo_posse', label: 'Termo de posse' },
    { id: 'designacao', label: 'Designação' },
    { id: 'outro', label: 'Outro' },
  ];

  const { esc } = window.CGT;
  const MAX_BYTES = 10 * 1024 * 1024;
  const TIPOS_OK = /^(application\/pdf|image\/)/;

  let recado = null;
  let filtroIes = '';
  let filtroFuncao = '';
  let filtroVigencia = 'ativos';
  let termo = '';
  let temasCatalogo = [];

  function funcaoDe(id) {
    return FUNCOES_REDE.find(f => f.id === id) || null;
  }

  function resolverFuncaoId(m) {
    if (m.funcao_rede && funcaoDe(m.funcao_rede)) return m.funcao_rede;
    if (m.papel === 'comite_administrativo') return 'comite_administrativo';
    if (m.papel === 'coord_tema') return 'coord_tema';
    if (m.papel === 'representante_programa' || m.papel === 'representante_ppg') return 'representante_programa';
    if (m.papel === 'responsavel_plano_acao') return 'responsavel_plano_acao';
    if (m.papel === 'beneficiario') return 'beneficiario';
    if (m.papel === 'comite_gestor') {
      const cargoTxt = String(achatar(m.cargo) || '').toLowerCase();
      if (/ri|relações internacionais|relacoes internacionais|internacional/.test(cargoTxt)) {
        return 'comite_gestor_ri';
      }
      if (/prpg|pró-reitor|pro-reitor|pós-graduação|pos-graduacao/.test(cargoTxt)) {
        return 'comite_gestor_prpg';
      }
      return 'comite_gestor';
    }
    return m.papel || '';
  }

  function badgeFuncaoInfo(m) {
    const fId = resolverFuncaoId(m);
    const f = funcaoDe(fId);
    if (f) return { texto: tr(f.badge), cls: f.badgeClass };
    if (fId === 'comite_gestor') return { texto: tr('Comitê Gestor'), cls: 'mb-funcao-badge--cg' };
    return { texto: window.CGT.papelLabel(fId) || fId || tr('Membro'), cls: 'mb-funcao-badge--cg' };
  }

  function rotulo(id) {
    const f = funcaoDe(id);
    if (f) return tr(f.label);
    return window.CGT.papelLabel(id) || id;
  }

  function achatar(v) {
    return (window.CGT_TABELA ? window.CGT_TABELA.achatar(v) : v) || '';
  }

  function temNomePreenchido(m) {
    const n = (m.nome || '').trim();
    const e = (m.email || '').trim().toLowerCase();
    return Boolean(n && n.toLowerCase() !== e);
  }

  function formatarMesAno(iso) {
    if (!iso) return '';
    const s = String(iso).trim();
    const match = /^(\d{4})-(\d{2})/.exec(s);
    if (match) return match[2] + '/' + match[1];
    return s;
  }

  function dataHojeISO() {
    const d = new Date();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + mm + '-' + dd;
  }

  async function subirDocumento(tipo, arquivo, rede, categoria) {
    if (arquivo.size >= MAX_BYTES) {
      throw new Error(tr('"%{nome}" passa de 10 MB.', { nome: arquivo.name }));
    }
    if (!TIPOS_OK.test(arquivo.type)) {
      throw new Error(tr('"%{nome}" não é PDF nem imagem.', { nome: arquivo.name }));
    }
    const token = localStorage.getItem('cgt_token');
    const formData = new FormData();
    formData.append('file', arquivo);
    formData.append('rede', rede || 'default');
    formData.append('categoria', categoria || 'membros');
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || tr('Falha ao subir comprovante.'));
    }
    const data = await res.json();
    return data.id;
  }

  function campoIesHTML(iesFixa, ies) {
    if (iesFixa) {
      return '<label><span class="fc-rot">' + esc(tr('Instituição')) + '</span>'
        + '<input type="text" name="ies_origem" required value="' + esc(iesFixa) + '"'
        + ' readonly title="' + esc(tr('Você cadastra na sua instituição')) + '">'
        + '</label>';
    }
    if (!ies.length) {
      return '<div class="mb-vazio-dep">'
        + tr('<strong>Nenhuma IES cadastrada ainda.</strong> Cadastre as IES da Rede na Aba 1 antes de vincular membros.')
        + '</div>';
    }
    return '<label><span class="fc-rot">' + esc(tr('Instituição')) + '</span>'
      + '<select name="ies_origem" required>'
      + '<option value="">' + esc(tr('Selecione a instituição…')) + '</option>'
      + ies.map(i => '<option value="' + esc(i.sigla) + '">' + esc(i.sigla)
        + (i.nome ? ' — ' + esc(i.nome) : '') + '</option>').join('')
      + '</select>'
      + '</label>';
  }

  const STATUS_PROJETO_INATIVOS = new Set([
    'encerrado', 'encerrada', 'cancelado', 'cancelada',
    'concluido', 'concluida', 'inativo', 'inativa', 'arquivado', 'arquivada',
  ]);

  function possuiProjetosNoExercicio(projetos) {
    if (!Array.isArray(projetos) || !projetos.length) return false;
    const anoRef = new Date().getFullYear();
    return projetos.some(p => {
      if (!p) return false;
      const st = String(p.status || '').trim().toLowerCase();
      if (st && STATUS_PROJETO_INATIVOS.has(st)) return false;
      const ini = p.vigencia_inicio ? Number(String(p.vigencia_inicio).slice(0, 4)) : null;
      const fim = p.vigencia_fim ? Number(String(p.vigencia_fim).slice(0, 4)) : null;
      if (ini && !Number.isNaN(ini) && ini > anoRef) return false;
      if (fim && !Number.isNaN(fim) && fim < anoRef) return false;
      return true;
    });
  }

  // Rótulos em .fc-rot: o formulário segue o padrão do modal pequeno
  // (enriquecerControles + CSS de form.fc-modal-padrao), inclusive o "opcional" automático.
  function formularioHTML(temas, projetos, iesFixa, ies) {
    const ts = (temas || []).map(t => (typeof t === 'string' ? { nome: t } : t)).filter(t => t && t.nome);
    const funcoesDisponiveis = possuiProjetosNoExercicio(projetos)
      ? FUNCOES_REDE
      : FUNCOES_REDE.filter(f => f.id !== 'responsavel_plano_acao');
    return ''
      + '<form class="mb-form" id="mb-form">'
      + '<input type="hidden" name="modo_edicao" value="">'
      + '<input type="hidden" name="uid_edicao" value="">'
      + '<div class="mb-linha">'
        + '<label><span class="fc-rot">' + esc(tr('E-mail institucional')) + '</span>'
          + '<input type="email" name="email" required placeholder="' + esc(tr('pessoa@instituicao.br')) + '" autocomplete="off">'
          + '<span class="mb-erro-campo" id="mb-email-erro" role="alert" hidden></span>'
        + '</label>'
        + campoIesHTML(iesFixa, ies)
      + '</div>'
      + '<div class="mb-linha">'
        + '<label><span class="fc-rot">' + esc(tr('Função na rede')) + '</span>'
          + '<select name="funcao_rede" id="mb-funcao-rede" required>'
            + '<option value="">' + esc(tr('Selecione a função…')) + '</option>'
            + funcoesDisponiveis.map(f => '<option value="' + f.id + '">' + esc(tr(f.curto || f.label)) + '</option>').join('')
          + '</select>'
        + '</label>'
      + '</div>'
      + '<div class="mb-linha" id="mb-escopo-tema" hidden>'
        + (ts.length
          // Nomes longos: lista comum, não segmentado (data-sem-enriquecer).
          ? '<label><span class="fc-rot">' + esc(tr('Tema')) + '</span>'
              + '<select name="tema_id" data-sem-enriquecer>'
                + '<option value="">' + esc(tr('Selecione o tema…')) + '</option>'
                + ts.map(t => '<option value="' + esc(t.id || t.nome) + '" data-coord="' + esc(t.coordenador || '') + '">'
                  + esc(t.nome) + '</option>').join('')
              + '</select>'
              + '<small class="fc-ajuda" id="mb-tema-coord" hidden></small>'
            + '</label>'
          : '<div class="mb-vazio-dep">'
              + tr('<strong>Nenhum tema cadastrado ainda.</strong> Cadastre os temas na Aba 1 ou no <a href="../plano-acao/">Plano de Ação</a>.')
            + '</div>')
      + '</div>'
      // PPG no cadastro e na edição: busca nos PPGs da instituição vinculados à rede.
      + '<div class="mb-linha" id="mb-escopo-ppg" hidden>'
        + '<label><span class="fc-rot">PPG</span>'
          + '<select name="ppg" id="mb-ppg" data-busca data-busca-placeholder="' + esc(tr('Buscar PPG pelo nome…')) + '">'
            + '<option value="">' + esc(tr('Selecione o PPG…')) + '</option>'
          + '</select>'
          + '<small class="fc-ajuda" id="mb-ppg-dica"></small>'
        + '</label>'
      + '</div>'
      // Edição: documento de designação (não existe em Meus dados). O arquivo
      // aparece quando se escolhe o tipo; "Enviar depois" mantém o prazo.
      + '<div class="mb-doc mb-somente-edicao" id="mb-doc" hidden>'
        + '<label><span class="fc-rot">' + esc(tr('Documento de designação')) + '</span>'
          + '<select name="documento_tipo" data-sem-enriquecer>'
            + '<option value="">' + esc(tr('Enviar depois')) + '</option>'
            + TIPOS_DOC.map(t => '<option value="' + t.id + '">' + esc(tr(t.label)) + '</option>').join('')
          + '</select>'
          + '<small class="fc-ajuda" id="mb-doc-situacao" hidden></small>'
        + '</label>'
        + '<label id="mb-doc-arquivo" hidden><span class="fc-rot">' + esc(tr('Arquivo')) + '</span>'
          + '<div class="fc-arquivo-wrap">'
            + '<input type="file" name="documento_arquivo" class="fc-arquivo fc-arquivo-nativo"'
              + ' accept="application/pdf,image/*" tabindex="-1" aria-hidden="true">'
            + '<div class="fc-arquivo-box" role="button" tabindex="0" aria-label="' + esc(tr('Escolher arquivo do documento')) + '">'
              + '<button type="button" class="fc-arquivo-btn" tabindex="-1">'
                + '<i class="fi fi-rr-upload" aria-hidden="true"></i> ' + esc(tr('Escolher arquivo')) + '</button>'
              + '<span class="fc-arquivo-nome">' + esc(tr('Nenhum arquivo selecionado')) + '</span>'
            + '</div>'
            + '<small class="fc-dica-campo">' + esc(tr('PDF ou imagem, até 10 MB.')) + '</small>'
          + '</div>'
        + '</label>'
      + '</div>'
      // Mesma regra do backend (membros_service): Comitê Gestor, Administrativo e
      // coordenação de tema sem documento ganham prazo de 3 dias.
      + '<div class="mb-aviso" id="mb-aviso-doc" hidden>'
        + '<p>' + tr('<strong>Documento de designação em até 3 dias.</strong> Ata, portaria ou ofício: anexe depois, em “Editar vínculo”.') + '</p>'
      + '</div>'
      + '<div class="mb-acoes fc-rodape">'
        + '<span class="mb-status" id="mb-status" role="status" aria-live="polite"></span>'
        + '<button type="button" class="mb-btn mb-btn-secundario" id="mb-btn-cancelar-modal">' + esc(tr('Cancelar')) + '</button>'
        + '<button type="submit" class="mb-btn mb-btn-primario" id="mb-btn-submit-modal">' + esc(tr('Cadastrar e enviar convite')) + '</button>'
      + '</div>'
      + '</form>';
  }

  function modalEncerrarHTML() {
    return ''
      + '<dialog class="mb-modal" id="mb-modal-encerrar" aria-labelledby="mb-modal-encerrar-tit">'
        + '<div class="mb-modal-caixa">'
          + '<div class="mb-modal-header">'
            + '<div>'
              + '<h3 id="mb-modal-encerrar-tit">' + esc(tr('Encerrar mandato')) + '</h3>'
              + '<span class="mb-modal-subt" id="mb-encerrar-subt">' + esc(tr('Registrar término de vigência do membro na rede')) + '</span>'
            + '</div>'
            + '<button type="button" class="mb-modal-fechar" id="mb-btn-fechar-encerrar" aria-label="' + esc(tr('Fechar modal')) + '">'
              + '<i class="fi fi-rr-cross" aria-hidden="true"></i>'
            + '</button>'
          + '</div>'
          + '<div class="mb-modal-body">'
            + '<form class="mb-form" id="mb-form-encerrar">'
              + '<input type="hidden" name="uid" value="">'
              + '<input type="hidden" name="email" value="">'
              + '<div class="mb-linha">'
                + '<label>' + esc(tr('Data de término')) + '<span class="mb-req">*</span>'
                  + '<input type="date" name="data_fim" required value="' + dataHojeISO() + '">'
                + '</label>'
                + '<label>' + esc(tr('Motivo do encerramento')) + '<span class="mb-req">*</span>'
                  + '<input type="text" name="motivo_saida" required placeholder="' + esc(tr('Ex.: Término de mandato, Substituição na IES')) + '">'
                + '</label>'
              + '</div>'
              // Edital 17.5 / Form. 10.9: o Pró-Reitor encerra o mandato informando a prestação de contas.
              + '<div class="mb-linha" id="mb-encerrar-prestacao" hidden>'
                + '<label>' + esc(tr('Situação da Prestação de Contas')) + '<span class="mb-req">*</span>'
                  + '<select name="situacao_prestacao_contas">'
                    + '<option value="">' + esc(tr('Selecione…')) + '</option>'
                    + '<option value="registrada">' + esc(tr('Registrada')) + '</option>'
                    + '<option value="pendente">' + esc(tr('Pendente — será cobrada pela régua até a regularização')) + '</option>'
                  + '</select>'
                + '</label>'
                + '<label>' + esc(tr('Comprovante (opcional)'))
                  + '<input type="file" name="prestacao_contas_arquivo" accept="application/pdf">'
                + '</label>'
              + '</div>'
              + '<div class="mb-modal-foot">'
                + '<button type="button" class="tb-btn tb-btn-sec" id="mb-btn-cancelar-encerrar">' + esc(tr('Cancelar')) + '</button>'
                + '<button type="submit" class="tb-btn tb-btn-primario" id="mb-btn-confirmar-encerrar">' + esc(tr('Confirmar encerramento')) + '</button>'
                + '<span class="mb-status" id="mb-status-encerrar" role="status" aria-live="polite"></span>'
              + '</div>'
            + '</form>'
          + '</div>'
        + '</div>'
      + '</dialog>';
  }

  function filtrarMembros(membros) {
    const t = termo.trim().toLowerCase();
    return membros.filter(m => {
      const ativo = m.ativo !== false;
      if (filtroVigencia === 'ativos' && !ativo) return false;
      if (filtroVigencia === 'anteriores' && ativo) return false;

      if (filtroIes) {
        const iesM = (m.ies_origem || m.ies || '').trim();
        if (iesM !== filtroIes) return false;
      }

      if (filtroFuncao) {
        const fId = resolverFuncaoId(m);
        if (fId !== filtroFuncao) {
          // Membros legados 'comite_gestor' sem subpapel não casam filtro específico, a menos que igual
          return false;
        }
      }

      if (t) {
        const match = [m.nome, m.email].some(v => v && String(v).toLowerCase().indexOf(t) >= 0);
        if (!match) return false;
      }
      return true;
    });
  }

  function ordenarEAgruparPorIes(visiveis, iesCatalogo) {
    const metaPorSigla = new Map();
    (iesCatalogo || []).forEach(i => {
      metaPorSigla.set(i.sigla, i);
    });

    const gruposMap = new Map();
    visiveis.forEach(m => {
      const sigla = (m.ies_origem || m.ies || '').trim() || 'Sem IES';
      if (!gruposMap.has(sigla)) {
        const meta = metaPorSigla.get(sigla) || {};
        gruposMap.set(sigla, {
          sigla,
          nome: meta.nome || '',
          papel: meta.papel || '',
          itens: [],
        });
      }
      gruposMap.get(sigla).itens.push(m);
    });

    const grupos = Array.from(gruposMap.values());
    grupos.sort((a, b) => {
      const aCoord = String(a.papel).toLowerCase() === 'coordenadora' ? 0 : 1;
      const bCoord = String(b.papel).toLowerCase() === 'coordenadora' ? 0 : 1;
      if (aCoord !== bCoord) return aCoord - bCoord;
      if (a.sigla === 'Sem IES') return 1;
      if (b.sigla === 'Sem IES') return -1;
      return a.sigla.localeCompare(b.sigla);
    });

    grupos.forEach(g => {
      g.itens.sort((a, b) => {
        const aAtivo = a.ativo !== false ? 0 : 1;
        const bAtivo = b.ativo !== false ? 0 : 1;
        if (aAtivo !== bAtivo) return aAtivo - bAtivo;
        const na = (a.nome || a.email || '').toLowerCase();
        const nb = (b.nome || b.email || '').toLowerCase();
        return na.localeCompare(nb);
      });
    });

    return grupos;
  }

  function renderLinhaMembroHTML(m) {
    const ativo = m.ativo !== false;
    const nomeOk = temNomePreenchido(m);
    const pendente = !nomeOk;
    const badgeInfo = badgeFuncaoInfo(m);

    const cargoTxt = achatar(m.cargo);
    const rotTemaMembro = m.tema_nome || (() => {
      if (!m.tema_id) return '';
      const tm = temasCatalogo.find(t => String(t.id || '') === String(m.tema_id) || String(t.nome || '') === String(m.tema_id));
      return (tm && tm.nome) || m.tema_id;
    })();
    const escopoTxt = rotTemaMembro
      ? tr('Tema: %{valor}', { valor: rotTemaMembro })
      : (m.ppg ? tr('PPG: %{valor}', { valor: m.ppg }) : (m.projeto_id ? tr('Projeto: %{valor}', { valor: m.projeto_id }) : ''));

    const inicioFmt = formatarMesAno(m.data_inicio || m.cadastrado_em);
    const fimFmt = formatarMesAno(m.data_fim);

    const pessoaHTML = '<div class="mb-pessoa">'
      + '<div class="mb-pessoa-topo">'
        + (nomeOk
          ? '<span class="mb-pessoa-nome">' + esc(m.nome) + '</span>'
          : '<span class="mb-pessoa-nome mb-pessoa-nome--vazio">' + esc(tr('Nome não informado')) + '</span>')
      + '</div>'
      + '<div class="mb-pessoa-sub">'
        + '<span class="mb-pessoa-email">' + esc(m.email || '—') + '</span>'
        + (m.lattes
          ? '<a class="mb-lattes-link" href="' + esc(m.lattes) + '" target="_blank" rel="noopener noreferrer">'
              + '<i class="fi fi-rr-link-alt" aria-hidden="true"></i> Lattes'
            + '</a>'
          : '')
        + (m.orcid
          ? '<a class="mb-lattes-link" href="https://orcid.org/' + esc(m.orcid.replace(/^https?:\/\/orcid\.org\//i, '')) + '" target="_blank" rel="noopener noreferrer">'
              + '<i class="fi fi-rr-id-badge" aria-hidden="true"></i> ORCID'
            + '</a>'
          : '')
      + '</div>'
      + '</div>';

    const vinculoHTML = '<div class="mb-vinculo-col">'
      + (cargoTxt ? '<span class="mb-vinculo-principal">' + esc(cargoTxt) + '</span>' : '')
      + (escopoTxt ? '<span class="mb-vinculo-sec">' + esc(escopoTxt) + '</span>' : '')
      + (!cargoTxt && !escopoTxt ? '<span class="mb-ficha-vazia">—</span>' : '')
      + '</div>';

    const vigenciaHTML = !ativo
      ? '<div class="mb-vigencia-wrap">'
          + '<span class="mb-status-pill mb-status-pill--anterior">' + esc(tr('Anterior')) + '</span>'
          + ((inicioFmt || fimFmt)
            ? '<span class="mb-vigencia-datas">' + esc((inicioFmt || '?') + ' – ' + (fimFmt || '?')) + '</span>'
            : '')
        + '</div>'
      : (pendente
        ? '<div class="mb-vigencia-wrap">'
            + '<span class="mb-badge-pendente">' + esc(tr('Convite pendente')) + '</span>'
          + '</div>'
        : '<div class="mb-vigencia-wrap">'
            + '<span class="mb-status-pill mb-status-pill--ativo">' + esc(tr('Ativo')) + '</span>'
            + (inicioFmt ? '<span class="mb-vigencia-datas">' + esc(tr('Desde %{data}', { data: inicioFmt })) + '</span>' : '')
          + '</div>');

    const uidAttr = esc(m.id || m.email || '');
    const acoesHTML = '<div class="tb-dropdown-wrap">'
      + '<button type="button" class="tb-dropdown-btn" data-tb-dropdown-trigger aria-haspopup="true" aria-expanded="false" title="' + esc(tr('Ações')) + '">'
        + '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="3" r="1.6"/><circle cx="8" cy="8" r="1.6"/><circle cx="8" cy="13" r="1.6"/></svg>'
      + '</button>'
      + '<div class="tb-dropdown-menu" role="menu" hidden>'
        + '<button type="button" class="tb-dropdown-item" role="menuitem" data-editar="' + uidAttr + '">'
          + '<i class="fi fi-rr-pencil" aria-hidden="true"></i> ' + esc(tr('Editar vínculo'))
        + '</button>'
        + (ativo
          ? '<button type="button" class="tb-dropdown-item" role="menuitem" data-papel-adicional="' + uidAttr + '">'
              + '<i class="fi fi-rr-user-add" aria-hidden="true"></i> ' + esc(tr('Atribuir papel adicional'))
            + '</button>'
          : '')
        + (ativo && pendente
          ? '<button type="button" class="tb-dropdown-item" role="menuitem" data-reenviar="' + esc(m.email || m.id) + '">'
              + '<i class="fi fi-rr-envelope" aria-hidden="true"></i> ' + esc(tr('Reenviar convite'))
            + '</button>'
          : '')
        + (ativo
          ? '<button type="button" class="tb-dropdown-item tb-dropdown-item-danger" role="menuitem" data-encerrar="' + uidAttr + '">'
              + '<i class="fi fi-rr-user-xmark" aria-hidden="true"></i> ' + esc(tr('Encerrar mandato'))
            + '</button>'
          : '')
      + '</div>'
      + '</div>';

    return '<tr' + (!ativo ? ' class="mb-inativo"' : '') + '>'
      + '<td>' + pessoaHTML + '</td>'
      + '<td><span class="mb-funcao-badge ' + badgeInfo.cls + '">' + esc(badgeInfo.texto) + '</span></td>'
      + '<td>' + vinculoHTML + '</td>'
      + '<td>' + vigenciaHTML + '</td>'
      + '<td class="mb-acoes-td text-right">' + acoesHTML + '</td>'
      + '</tr>';
  }

  function listaHTML(membros, iesCatalogo) {
    if (!membros.length) {
      if (window.CGT.motivoDe && window.CGT.motivoDe('membros')) {
        const caixa = document.createElement('div');
        window.CGT.vazio(caixa, 'membros', tr('uma pessoa com papel nesta rede'));
        return caixa.innerHTML;
      }
      return window.CGT.vazioHTML({
        icone: 'fi-rr-users',
        titulo: tr('Nenhum membro registrado.'),
        corpo: tr('Utilize a opção <b>Cadastrar membro</b> para incluir integrantes do Comitê Gestor e coordenações.'),
        corpoHTML: true,
        acaoHTML: '<button type="button" class="tb-btn tb-btn-primario mt-10" id="mb-btn-vazio-cadastrar">'
          + '<i class="fi fi-rr-plus" aria-hidden="true"></i> ' + esc(tr('Cadastrar primeiro membro'))
          + '</button>',
      });
    }

    const visiveis = filtrarMembros(membros);
    if (!visiveis.length) {
      return '<p class="tb-nada">' + esc(tr('Nenhum membro encontrado com os filtros selecionados.')) + '</p>';
    }

    const grupos = ordenarEAgruparPorIes(visiveis, iesCatalogo);
    const corpoHTML = grupos.map(g => {
      const papelNorm = String(g.papel || '').toLowerCase();
      const badgePapel = g.sigla === 'Sem IES'
        ? ''
        : (papelNorm === 'coordenadora'
          ? '<span class="tb-badge tb-ok">' + esc(tr('Coordenadora')) + '</span>'
          : '<span class="tb-badge tb-neutro">' + esc(tr('Associada')) + '</span>');

      const headerRow = '<tr class="mb-ies-grupo-row">'
        + '<td colspan="5">'
          + '<div class="mb-ies-grupo-cab">'
            + '<div class="mb-ies-grupo-esq">'
              + '<span class="mb-ies-sigla">' + esc(g.sigla === 'Sem IES' ? tr('Sem IES') : g.sigla) + '</span>'
              + (g.nome ? '<span class="mb-ies-nome">— ' + esc(g.nome) + '</span>' : '')
              + badgePapel
            + '</div>'
            + '<span class="mb-ies-qtd">' + esc(g.itens.length === 1 ? tr('%{n} membro', { n: g.itens.length }) : tr('%{n} membros', { n: g.itens.length })) + '</span>'
          + '</div>'
        + '</td>'
        + '</tr>';

      return headerRow + g.itens.map(renderLinhaMembroHTML).join('');
    }).join('');

    return '<div class="tb-wrap"><table class="tb-tabela mb-tabela">'
      + '<thead><tr>'
        + '<th>' + esc(tr('Pessoa')) + '</th>'
        + '<th>' + esc(tr('Função na rede')) + '</th>'
        + '<th>' + esc(tr('Vínculo / cargo')) + '</th>'
        + '<th>' + esc(tr('Vigência / status')) + '</th>'
        + '<th class="th-w-48" aria-label="' + esc(tr('Ações')) + '"></th>'
      + '</tr></thead>'
      + '<tbody>' + corpoHTML + '</tbody></table></div>';
  }

  function linhasExport(membros) {
    const cab = [
      tr('Nome'), tr('E-mail'), 'Lattes', tr('Função na Rede'), 'IES',
      tr('Cargo na IES'), tr('Tema / PPG'), tr('Vigência'), tr('Início'), tr('Término'),
    ];
    const linhas = filtrarMembros(membros).map(m => [
      temNomePreenchido(m) ? m.nome : '',
      m.email || '',
      m.lattes || '',
      badgeFuncaoInfo(m).texto,
      m.ies_origem || m.ies || '',
      achatar(m.cargo),
      m.tema_id || m.ppg || m.projeto_id || '',
      m.ativo === false ? tr('Anterior') : tr('Ativo'),
      formatarMesAno(m.data_inicio || m.cadastrado_em),
      formatarMesAno(m.data_fim),
    ]);
    return [cab].concat(linhas);
  }

  function ligarModais(host, ctx) {
    const modal = host.querySelector('#mb-modal-cadastro');
    const form = host.querySelector('#mb-form');
    const btnNovo = host.querySelector('#mb-btn-novo-membro');
    const btnFechar = host.querySelector('#mb-btn-fechar-modal');
    const btnCancelar = host.querySelector('#mb-btn-cancelar-modal');

    const modalEncerrar = host.querySelector('#mb-modal-encerrar');
    const formEncerrar = host.querySelector('#mb-form-encerrar');
    const btnFecharEnc = host.querySelector('#mb-btn-fechar-encerrar');
    const btnCancelarEnc = host.querySelector('#mb-btn-cancelar-encerrar');

    function fecharDialog(dlg) {
      window.CGT.fecharDialog(dlg);
    }

    function abrirDialog(dlg) {
      window.CGT.abrirDialog(dlg);
    }

    function ajustarEscopos() {
      if (!form) return;
      const modoEdicao = form.elements.modo_edicao.value === 'editar';
      const f = funcaoDe(form.elements.funcao_rede.value);
      const escTema = host.querySelector('#mb-escopo-tema');
      const escPpg = host.querySelector('#mb-escopo-ppg');
      const docField = host.querySelector('#mb-doc');

      host.querySelectorAll('.mb-somente-edicao').forEach(el => {
        el.hidden = !modoEdicao;
      });

      const comTema = !!(f && f.exigeTema);
      const comPpg = !!(f && (f.exigePpg || f.exibePpg));
      if (escTema) escTema.hidden = !comTema;
      if (form.elements.tema_id) form.elements.tema_id.required = comTema;
      if (escPpg) escPpg.hidden = !comPpg;
      if (form.elements.ppg) form.elements.ppg.required = !!(f && f.exigePpg);
      if (docField) docField.hidden = !(modoEdicao && f && f.doc);
      const avisoDoc = host.querySelector('#mb-aviso-doc');
      if (avisoDoc) avisoDoc.hidden = !(!modoEdicao && f && f.doc);
      // Cadastro e edição no padrão do modal pequeno (uma coluna).
      if (modal) modal.classList.add('mb-modal--uma-coluna');
      atualizarBotao();
    }

    // PPGs da instituição escolhida (vinculados aos temas da rede); o valor atual
    // entra na lista mesmo se não estiver vinculado (registros antigos).
    function preencherPpgs(valorAtual) {
      const sel = form && form.elements.ppg;
      if (!sel) return;
      const ies = form.elements.ies_origem ? form.elements.ies_origem.value.trim() : '';
      const vistos = new Set();
      let html = '<option value="">' + esc(tr('Selecione o PPG…')) + '</option>';
      (ctx.ppgs || []).filter(p => p.ies === ies && p.nome).forEach(p => {
        if (vistos.has(p.nome)) return;
        vistos.add(p.nome);
        html += '<option value="' + esc(p.nome) + '">' + esc(p.nome)
          + (p.tema ? ' — ' + esc(p.tema) : '') + '</option>';
      });
      const qtd = vistos.size;
      if (valorAtual && !vistos.has(valorAtual)) {
        html += '<option value="' + esc(valorAtual) + '">' + esc(valorAtual) + '</option>';
      }
      sel.innerHTML = html;
      sel.value = valorAtual || '';
      const dica = host.querySelector('#mb-ppg-dica');
      if (dica) {
        dica.textContent = !ies ? tr('Escolha a instituição primeiro.')
          : (qtd ? tr('PPGs da %{ies} vinculados à rede.', { ies })
            : tr('Nenhum PPG da %{ies} vinculado à rede. Vincule em Instituições e temas.', { ies }));
      }
    }

    function mostrarCoordTema() {
      const dica = host.querySelector('#mb-tema-coord');
      const sel = form && form.elements.tema_id;
      if (!dica || !sel) return;
      const o = sel.selectedOptions[0];
      const coord = o && o.value ? (o.dataset.coord || '') : '';
      dica.textContent = coord ? tr('No tema consta como coordenador: %{coord}.', { coord }) : '';
      dica.hidden = !coord;
    }

    function membroAtivoPorEmail(email) {
      const e = String(email || '').trim().toLowerCase();
      if (!e) return null;
      return (ctx.membros || []).find(m => String(m.email || '').toLowerCase() === e && m.ativo !== false) || null;
    }

    // E-mail que já é membro ativo: avisa no campo, com atalho para a edição
    // (a API recusaria só no envio, com mensagem técnica).
    function checarEmail() {
      const erro = host.querySelector('#mb-email-erro');
      if (!form || !erro) return;
      const modo = form.elements.modo_edicao.value;
      const permiteExistente = modo === 'editar' || modo === 'papel_adicional';
      const m = permiteExistente ? null : membroAtivoPorEmail(form.elements.email.value);
      form.elements.email.classList.toggle('mb-invalido', !!m);
      if (!m) { erro.hidden = true; erro.textContent = ''; return; }
      const f = funcaoDe(resolverFuncaoId(m));
      const funcaoTxt = f ? tr(f.curto || f.label) : (m.papel || '');
      const iesTxt = m.ies_origem ? ' · ' + esc(m.ies_origem) : '';
      erro.innerHTML = tr('Já é membro ativo: %{funcao}.', { funcao: esc(funcaoTxt) + iesTxt })
        + ' <button type="button" class="mb-link" data-editar-dup>' + esc(tr('Editar vínculo')) + '</button>';
      erro.hidden = false;
      erro.querySelector('[data-editar-dup]').addEventListener('click', () => abrirEdicao(m));
    }

    // Cadastro: botão principal cinza até o formulário estar válido.
    function atualizarBotao() {
      const btn = host.querySelector('#mb-btn-submit-modal');
      if (!form || !btn) return;
      const modo = form.elements.modo_edicao.value;
      const modoEdicao = modo === 'editar';
      const permiteExistente = modoEdicao || modo === 'papel_adicional';
      const f = funcaoDe(form.elements.funcao_rede.value);
      const email = form.elements.email;
      const tipoDoc = form.elements.documento_tipo;
      const arqDoc = form.elements.documento_arquivo;
      const docOk = !(modoEdicao && f && f.doc && tipoDoc && tipoDoc.value)
        || !!(arqDoc && arqDoc.files && arqDoc.files.length);
      const ok = !!(email.value.trim() && email.checkValidity()
        && form.elements.ies_origem && form.elements.ies_origem.value.trim()
        && f
        && (!f.exigeTema || (form.elements.tema_id && form.elements.tema_id.value))
        && (!f.exigePpg || (form.elements.ppg && form.elements.ppg.value))
        && (permiteExistente || !membroAtivoPorEmail(email.value))
        && docOk);
      btn.disabled = !ok;
    }

    function temDocumento(v) {
      if (!v) return false;
      if (Array.isArray(v)) return v.length > 0;
      if (typeof v === 'object') return Object.keys(v).length > 0;
      return !!String(v).trim();
    }

    // Documento de designação: volta a "Enviar depois" e diz a situação do membro.
    function resetarDoc(m) {
      const lbl = host.querySelector('#mb-doc-arquivo');
      const arq = form.elements.documento_arquivo;
      if (lbl) lbl.hidden = true;
      if (arq) { arq.value = ''; arq.required = false; }
      const nome = lbl && lbl.querySelector('.fc-arquivo-nome');
      if (nome) nome.textContent = tr('Nenhum arquivo selecionado');
      const sit = host.querySelector('#mb-doc-situacao');
      if (!sit) return;
      let txt = '';
      if (m && temDocumento(m.documento)) {
        txt = tr('Documento já enviado. Escolha um tipo só para substituir.');
      } else if (m && m.documento_prazo) {
        const d = String(m.documento_prazo).slice(0, 10).split('-');
        const dataPrazo = d.length === 3 ? d[2] + '/' + d[1] + '/' + d[0] : m.documento_prazo;
        txt = tr('Prazo para envio: até %{data}.', { data: dataPrazo });
      }
      sit.textContent = txt;
      sit.hidden = !txt;
    }

    function abrirNovo() {
      if (!form) return;
      form.reset();
      form.elements.modo_edicao.value = '';
      form.elements.uid_edicao.value = '';
      form.elements.email.readOnly = false;
      resetarDoc(null);
      const tit = host.querySelector('#mb-modal-titulo');
      const subt = host.querySelector('#mb-modal-subt');
      const btnSub = host.querySelector('#mb-btn-submit-modal');
      const st = host.querySelector('#mb-status');
      if (tit) tit.textContent = tr('Cadastrar membro');
      if (subt) subt.textContent = tr('A pessoa recebe um convite por e-mail e completa os próprios dados.');
      if (btnSub) btnSub.textContent = tr('Cadastrar e enviar convite');
      if (st) { st.textContent = ''; st.className = 'mb-status'; }
      preencherPpgs('');
      mostrarCoordTema();
      checarEmail();
      ajustarEscopos();
      abrirDialog(modal);
      const primeiro = modal.querySelector('input:not([type="hidden"]):not([readonly]), select');
      if (primeiro) primeiro.focus();
    }

    function abrirEdicao(m) {
      if (!form || !m) return;
      form.reset();
      form.elements.modo_edicao.value = 'editar';
      form.elements.uid_edicao.value = m.id || m.email || '';
      form.elements.email.value = m.email || '';
      form.elements.email.readOnly = true;
      if (form.elements.ies_origem) {
        form.elements.ies_origem.value = m.ies_origem || m.ies || '';
      }
      const fId = resolverFuncaoId(m);
      form.elements.funcao_rede.value = funcaoDe(fId) ? fId : (m.papel === 'comite_gestor' ? 'comite_gestor_prpg' : '');
      if (form.elements.tema_id) form.elements.tema_id.value = m.tema_id || '';
      preencherPpgs(m.ppg || '');
      mostrarCoordTema();
      checarEmail();
      resetarDoc(m);

      const tit = host.querySelector('#mb-modal-titulo');
      const subt = host.querySelector('#mb-modal-subt');
      const btnSub = host.querySelector('#mb-btn-submit-modal');
      const st = host.querySelector('#mb-status');
      if (tit) tit.textContent = tr('Editar vínculo');
      if (subt) subt.textContent = tr('Nome, CPF, cargo e currículo a pessoa completa em Meus dados.');
      if (btnSub) btnSub.textContent = tr('Salvar alterações');
      if (st) { st.textContent = ''; st.className = 'mb-status'; }
      ajustarEscopos();
      abrirDialog(modal);
    }

    function abrirPapelAdicional(m) {
      if (!form || !m) return;
      form.reset();
      form.elements.modo_edicao.value = 'papel_adicional';
      form.elements.uid_edicao.value = m.id || m.email || '';
      form.elements.email.value = m.email || '';
      form.elements.email.readOnly = true;
      if (form.elements.ies_origem) {
        form.elements.ies_origem.value = m.ies_origem || m.ies || '';
      }
      form.elements.funcao_rede.value = '';
      if (form.elements.tema_id) form.elements.tema_id.value = '';
      preencherPpgs('');
      mostrarCoordTema();
      checarEmail();
      resetarDoc(null);

      const tit = host.querySelector('#mb-modal-titulo');
      const subt = host.querySelector('#mb-modal-subt');
      const btnSub = host.querySelector('#mb-btn-submit-modal');
      const st = host.querySelector('#mb-status');
      if (tit) tit.textContent = tr('Atribuir papel adicional');
      if (subt) {
        subt.textContent = tr('Acrescenta um novo perfil a %{nome} sem substituir os vínculos existentes.', {
          nome: temNomePreenchido(m) ? m.nome : m.email,
        });
      }
      if (btnSub) btnSub.textContent = tr('Atribuir papel');
      if (st) { st.textContent = ''; st.className = 'mb-status'; }
      ajustarEscopos();
      abrirDialog(modal);
      if (form.elements.funcao_rede) form.elements.funcao_rede.focus();
    }

    function abrirEncerrar(m) {
      if (!formEncerrar || !m) return;
      formEncerrar.reset();
      formEncerrar.elements.uid.value = m.id || m.email || '';
      formEncerrar.elements.email.value = m.email || '';
      formEncerrar.elements.data_fim.value = dataHojeISO();
      const blocoPc = host.querySelector('#mb-encerrar-prestacao');
      const ehProReitor = resolverFuncaoId(m) === 'comite_gestor_prpg';
      if (blocoPc) blocoPc.hidden = !ehProReitor;
      formEncerrar.elements.situacao_prestacao_contas.required = ehProReitor;
      const subt = host.querySelector('#mb-encerrar-subt');
      const st = host.querySelector('#mb-status-encerrar');
      if (subt) subt.textContent = tr('Encerrar mandato de %{nome}', { nome: temNomePreenchido(m) ? m.nome : m.email });
      if (st) { st.textContent = ''; st.className = 'mb-status'; }
      abrirDialog(modalEncerrar);
    }

    if (btnNovo) btnNovo.addEventListener('click', abrirNovo);
    if (btnFechar) btnFechar.addEventListener('click', () => fecharDialog(modal));
    if (btnCancelar) btnCancelar.addEventListener('click', () => fecharDialog(modal));
    if (btnFecharEnc) btnFecharEnc.addEventListener('click', () => fecharDialog(modalEncerrar));
    if (btnCancelarEnc) btnCancelarEnc.addEventListener('click', () => fecharDialog(modalEncerrar));

    [modal, modalEncerrar].forEach(dlg => {
      window.CGT.ligarFechamentoDialog(dlg, () => fecharDialog(dlg));
    });

    if (form) {
      // Padrão do modal pequeno: segmentado/busca, dica por extenso, foco no 1º campo.
      if (window.CGT_FORM && window.CGT_FORM.enriquecerControles) window.CGT_FORM.enriquecerControles(form);
      form.elements.funcao_rede.addEventListener('change', ajustarEscopos);
      if (form.elements.ies_origem && form.elements.ies_origem.tagName === 'SELECT') {
        form.elements.ies_origem.addEventListener('change', () => preencherPpgs(''));
      }
      if (form.elements.tema_id) form.elements.tema_id.addEventListener('change', mostrarCoordTema);
      form.elements.email.addEventListener('input', checarEmail);
      form.elements.email.addEventListener('blur', checarEmail);
      form.addEventListener('input', atualizarBotao);
      form.addEventListener('change', atualizarBotao);
      const docTipo = form.elements.documento_tipo;
      const docArq = form.elements.documento_arquivo;
      const lblArq = host.querySelector('#mb-doc-arquivo');
      if (docTipo && docArq && lblArq) {
        docTipo.addEventListener('change', () => {
          lblArq.hidden = !docTipo.value;
          docArq.required = !!docTipo.value;
        });
        const box = lblArq.querySelector('.fc-arquivo-box');
        const nomeArq = lblArq.querySelector('.fc-arquivo-nome');
        // preventDefault: o <label> repassaria um 2º clique ao input (sem gesto do usuário).
        const abrirSeletor = (ev) => { ev.preventDefault(); docArq.click(); };
        box.addEventListener('click', abrirSeletor);
        box.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') abrirSeletor(ev); });
        docArq.addEventListener('change', () => {
          const a = docArq.files && docArq.files[0];
          nomeArq.textContent = a
            ? a.name + ' (' + (a.size / (1024 * 1024)).toFixed(1).replace('.', ',') + ' MB)'
            : tr('Nenhum arquivo selecionado');
        });
      }
      preencherPpgs('');
      ajustarEscopos();

      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const status = host.querySelector('#mb-status');
        const funcaoId = form.elements.funcao_rede.value;
        const f = funcaoDe(funcaoId);
        if (!f) {
          status.textContent = tr('Selecione a Função na Rede.');
          status.className = 'mb-status mb-erro';
          return;
        }
        if (!form.elements.ies_origem || !form.elements.ies_origem.value.trim()) {
          status.textContent = tr('Selecione a IES de origem.');
          status.className = 'mb-status mb-erro';
          return;
        }

        const modo = form.elements.modo_edicao.value;
        const modoEdicao = modo === 'editar';
        const modoPapelAdicional = modo === 'papel_adicional';
        const dados = {
          rede: window.CGT.REDE,
          email: form.elements.email.value.trim(),
          papel: f.papel,
          funcao_rede: f.id,
          ies_origem: form.elements.ies_origem.value.trim(),
        };
        if (modoEdicao) {
          dados.uid = form.elements.uid_edicao.value;
        }
        if (f.exigeTema) {
          if (!form.elements.tema_id || !form.elements.tema_id.value) {
            status.textContent = tr('Selecione o tema estratégico.');
            status.className = 'mb-status mb-erro';
            return;
          }
          dados.tema_id = form.elements.tema_id.value;
        }
        if (form.elements.ppg && (f.exigePpg || f.exibePpg)) {
          if (f.exigePpg && !form.elements.ppg.value) {
            status.textContent = tr('Selecione o PPG.');
            status.className = 'mb-status mb-erro';
            return;
          }
          dados.ppg = form.elements.ppg.value.trim() || null;
        }
        if (modoEdicao && f.doc) {
          const campo = form.elements.documento_arquivo;
          const arquivo = campo && campo.files && campo.files[0];
          const tipo = form.elements.documento_tipo.value;
          if (!arquivo && tipo) {
            status.textContent = tr('Escolha o arquivo do documento, ou marque "Enviar depois".');
            status.className = 'mb-status mb-erro';
            return;
          }
          if (arquivo && !tipo) {
            status.textContent = tr('Informe o tipo do documento anexado.');
            status.className = 'mb-status mb-erro';
            return;
          }
          if (arquivo && tipo) {
            status.textContent = tr('Enviando documento…');
            status.className = 'mb-status';
            try {
              const caminho = await subirDocumento(tipo, arquivo, window.CGT.REDE);
              dados.documento = caminho;
              dados.documento_id = caminho;
            } catch (e) {
              status.textContent = tr('Falha no upload: %{erro}', { erro: e && e.message ? e.message : e });
              status.className = 'mb-status mb-erro';
              return;
            }
          }
        }

        status.textContent = modoPapelAdicional
          ? tr('Atribuindo papel…')
          : (modoEdicao ? tr('Salvando…') : tr('Cadastrando…'));
        status.className = 'mb-status';
        let r;
        if (modoPapelAdicional) {
          try {
            const res = await fetch('/api/membros/' + encodeURIComponent(window.CGT.REDE) + '/papeis-adicionais', {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                email: dados.email,
                papel: dados.papel,
                ies_origem: dados.ies_origem || null,
                tema_id: dados.tema_id || null,
                projeto_id: dados.projeto_id || null,
              }),
            });
            const body = await res.json().catch(() => ({}));
            r = res.ok
              ? { ok: true, dados: body }
              : { ok: false, erro: (body && body.detail) || tr('Não foi possível atribuir o papel adicional.') };
          } catch (_) {
            r = { ok: false, erro: tr('Falha de conexão com o servidor. Verifique sua rede e tente novamente.') };
          }
        } else {
          r = modoEdicao
            ? await window.CGT_CALL.alterarMembro(dados)
            : await window.CGT_CALL.cadastrarMembro(dados);
        }

        if (r.ok) {
          recado = {
            tipo: 'ok',
            texto: modoPapelAdicional
              ? tr('Papel adicional atribuído a %{email}.', { email: dados.email })
              : (modoEdicao
                ? tr('Vínculo atualizado com sucesso.')
                : tr('Cadastrado. Convite enviado para %{email}.', { email: dados.email })),
          };
          fecharDialog(modal);
          if (ctx.aoMudar) ctx.aoMudar();
        } else {
          status.textContent = r.erro;
          status.className = 'mb-status mb-erro';
        }
      });
    }

    if (formEncerrar) {
      formEncerrar.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const status = host.querySelector('#mb-status-encerrar');
        const uid = formEncerrar.elements.uid.value;
        const email = formEncerrar.elements.email.value;
        const data_fim = formEncerrar.elements.data_fim.value;
        const motivo_saida = formEncerrar.elements.motivo_saida.value.trim();

        const situacao_prestacao_contas = formEncerrar.elements.situacao_prestacao_contas.value || null;
        let prestacao_contas_arquivo_id = null;
        const arqPc = formEncerrar.elements.prestacao_contas_arquivo;
        if (situacao_prestacao_contas && arqPc && arqPc.files && arqPc.files[0]) {
          try {
            prestacao_contas_arquivo_id = await subirDocumento('prestacao_contas_fim_mandato', arqPc.files[0], window.CGT.REDE);
          } catch (e) {
            status.textContent = tr('Falha no upload: %{erro}', { erro: e && e.message ? e.message : e });
            status.className = 'mb-status mb-erro';
            return;
          }
        }

        status.textContent = tr('Encerrando mandato…');
        status.className = 'mb-status';
        const r = await window.CGT_CALL.desativarMembro({
          rede: window.CGT.REDE,
          uid,
          email,
          data_fim,
          motivo_saida,
          situacao_prestacao_contas,
          prestacao_contas_arquivo_id,
        });
        if (r.ok) {
          recado = { tipo: 'ok', texto: tr('Mandato encerrado. O membro foi movido para "Membros anteriores".') };
          fecharDialog(modalEncerrar);
          if (ctx.aoMudar) ctx.aoMudar();
        } else {
          status.textContent = r.erro;
          status.className = 'mb-status mb-erro';
        }
      });
    }

    return { abrirNovo, abrirEdicao, abrirPapelAdicional, abrirEncerrar };
  }

  function ligarListaEBarra(host, ctx, modais) {
    const lista = host.querySelector('#mb-lista');
    const membros = ctx.membros || [];
    const iesCatalogo = ctx.ies || [];
    temasCatalogo = ctx.temas || [];

    const atualizarLista = () => {
      if (lista) lista.innerHTML = listaHTML(membros, iesCatalogo);
    };

    const selIes = host.querySelector('#mb-filtro-ies');
    const selFunc = host.querySelector('#mb-filtro-funcao');
    const selVig = host.querySelector('#mb-filtro-vigencia');
    const inpBusca = host.querySelector('#mb-busca');

    if (selIes) selIes.addEventListener('change', () => { filtroIes = selIes.value; atualizarLista(); });
    if (selFunc) selFunc.addEventListener('change', () => { filtroFuncao = selFunc.value; atualizarLista(); });
    if (selVig) selVig.addEventListener('change', () => { filtroVigencia = selVig.value; atualizarLista(); });
    if (inpBusca) inpBusca.addEventListener('input', () => { termo = inpBusca.value; atualizarLista(); });

    const acoes = host.querySelector('.tb-cab-acoes');
    if (acoes) {
      acoes.addEventListener('click', (ev) => {
        const exp = ev.target.closest('[data-exp]');
        if (!exp || !window.CGT_XLSX) return;
        const menu = exp.closest('details.tb-export-menu');
        if (menu) menu.open = false;
        const linhas = linhasExport(membros);
        if (exp.dataset.exp === 'csv') window.CGT_XLSX.baixarCsv('membros.csv', linhas);
        else window.CGT_XLSX.baixar('membros.xlsx', [{ nome: 'membros', linhas }]);
      });
    }

    if (lista) {
      lista.addEventListener('click', async (ev) => {
        const btnVazio = ev.target.closest('#mb-btn-vazio-cadastrar');
        if (btnVazio) {
          modais.abrirNovo();
          return;
        }

        const btnEditar = ev.target.closest('[data-editar]');
        if (btnEditar) {
          const idAlvo = btnEditar.dataset.editar;
          const m = membros.find(x => (x.id || x.email) === idAlvo);
          if (m) modais.abrirEdicao(m);
          return;
        }

        const btnPapel = ev.target.closest('[data-papel-adicional]');
        if (btnPapel) {
          const idAlvo = btnPapel.dataset.papelAdicional;
          const m = membros.find(x => (x.id || x.email) === idAlvo);
          if (m) modais.abrirPapelAdicional(m);
          return;
        }

        const btnReenviar = ev.target.closest('[data-reenviar]');
        if (btnReenviar) {
          const emailAlvo = btnReenviar.dataset.reenviar;
          const rotuloOrig = btnReenviar.textContent;
          btnReenviar.disabled = true;
          btnReenviar.textContent = tr('Enviando…');
          const r = await window.CGT_CALL.reenviarConvite({
            rede: window.CGT.REDE,
            email: emailAlvo,
          });
          if (r.ok) {
            btnReenviar.textContent = tr('Convite reenviado');
          } else {
            window.alert(r.erro);
            btnReenviar.disabled = false;
            btnReenviar.textContent = rotuloOrig;
          }
          return;
        }

        const btnEncerrar = ev.target.closest('[data-encerrar]');
        if (btnEncerrar) {
          const idAlvo = btnEncerrar.dataset.encerrar;
          const m = membros.find(x => (x.id || x.email) === idAlvo);
          if (m) modais.abrirEncerrar(m);
        }
      });
    }
  }

  function recadoHTML() {
    if (!recado) return '';
    const r = recado;
    recado = null;
    return '<div class="cgt-recado cgt-recado-' + (r.tipo === 'ok' ? 'ok' : 'erro') + '"'
      + ' role="status"><i class="fi fi-rr-' + (r.tipo === 'ok' ? 'check' : 'exclamation')
      + '" aria-hidden="true"></i><span>' + esc(r.texto) + '</span></div>';
  }

  function opcoesIesFiltro(membros, iesCatalogo, iesFixa) {
    if (iesFixa) return [iesFixa];
    const vistas = new Set();
    (iesCatalogo || []).forEach(i => { if (i.sigla) vistas.add(i.sigla); });
    (membros || []).forEach(m => {
      const s = (m.ies_origem || m.ies || '').trim();
      if (s) vistas.add(s);
    });
    return Array.from(vistas).sort((a, b) => a.localeCompare(b));
  }

  function render(host, ctx) {
    if (!host) return;

    if (!ctx.podeCadastrar) {
      host.innerHTML = '<div class="tb-cab"><div class="tb-cab-tit">'
        + '<h3>' + esc(tr('Membros da rede')) + '</h3></div></div>'
        + '<div class="cf-restrito"><i class="fi fi-rr-lock" aria-hidden="true"></i><div>'
        + '<strong>' + esc(tr('Cadastro restrito ao Comitê Administrativo.')) + '</strong>'
        + '<p>' + esc(tr('Quem cadastra o Comitê Gestor e os coordenadores é o Comitê Administrativo da rede. Se você deveria ter esse papel, procure quem administra a rede.')) + '</p></div></div>';
      return;
    }

    const s = ctx.sessao;
    const iesFixa = (s && s.papel === 'comite_administrativo'
      && s.coordenadora !== true && s.ies_origem) ? s.ies_origem : null;
    const podeVerBenef = Boolean(s && (s.plataforma || s.papel === 'comite_administrativo' || s.papel === 'comite_gestor'));
    const baseRede = (window.CGT_ROTAS && typeof window.CGT_ROTAS.base === 'function')
      ? window.CGT_ROTAS.base()
      : '../';

    const membros = ctx.membros || [];
    const iesCatalogo = ctx.ies || [];
    temasCatalogo = ctx.temas || [];
    const listaSiglas = opcoesIesFiltro(membros, iesCatalogo, iesFixa);

    host.innerHTML = '<div class="tb-cab">'
        + '<div class="tb-cab-tit">'
          + '<h3>' + (iesFixa ? esc(tr('Membros da %{ies}', { ies: iesFixa })) : esc(tr('Membros da rede'))) + '</h3>'
        + '</div>'
        + '<div class="tb-cab-acoes">'
          + (podeVerBenef
            ? '<a class="tb-btn" id="mb-link-beneficiarios" href="' + esc(baseRede + 'beneficiarios/') + '" title="' + esc(tr('Beneficiários')) + '">'
                + '<i class="fi fi-rr-users" aria-hidden="true"></i> ' + esc(tr('Beneficiários'))
              + '</a>'
            : '')
          + (membros.length
            ? '<details class="tb-export-menu">'
                + '<summary class="tb-btn tb-export-btn" title="' + esc(tr('Exportar lista de membros')) + '">'
                  + '<i class="fi fi-rr-download" aria-hidden="true"></i> ' + esc(tr('Exportar')) + ' '
                  + '<i class="fi fi-rr-angle-small-down tb-export-seta" aria-hidden="true"></i>'
                + '</summary>'
                + '<div class="tb-export-lista" role="menu">'
                  + '<button type="button" class="tb-export-item" data-exp="xlsx" role="menuitem">'
                    + '<i class="fi fi-rr-file-spreadsheet" aria-hidden="true"></i> Excel (.xlsx)'
                  + '</button>'
                  + '<button type="button" class="tb-export-item" data-exp="csv" role="menuitem">'
                    + '<i class="fi fi-rr-file-csv" aria-hidden="true"></i> CSV (.csv)'
                  + '</button>'
                + '</div>'
              + '</details>'
            : '')
          + '<button type="button" class="tb-btn tb-btn-mini tb-btn-primario" id="mb-btn-novo-membro" title="' + esc(tr('Cadastrar novo membro na rede')) + '">'
            + '<i class="fi fi-rr-plus" aria-hidden="true"></i> ' + esc(tr('Cadastrar membro'))
          + '</button>'
        + '</div>'
      + '</div>'
      + recadoHTML()
      + '<div class="mb-filtros" role="region" aria-label="' + esc(tr('Filtros de membros da rede')) + '">'
        + '<div class="mb-filtro-item">'
          + '<label for="mb-filtro-ies">IES</label>'
          + '<select id="mb-filtro-ies">'
            + '<option value="">' + esc(tr('Todas as IES')) + '</option>'
            + listaSiglas.map(sig => '<option value="' + esc(sig) + '"' + (filtroIes === sig ? ' selected' : '') + '>' + esc(sig) + '</option>').join('')
          + '</select>'
        + '</div>'
        + '<div class="mb-filtro-item">'
          + '<label for="mb-filtro-funcao">' + esc(tr('Função na rede')) + '</label>'
          + '<select id="mb-filtro-funcao">'
            + '<option value="">' + esc(tr('Todas as funções')) + '</option>'
            + FUNCOES_REDE.map(f => '<option value="' + f.id + '"' + (filtroFuncao === f.id ? ' selected' : '') + '>' + esc(tr(f.label)) + '</option>').join('')
          + '</select>'
        + '</div>'
        + '<div class="mb-filtro-item">'
          + '<label for="mb-filtro-vigencia">' + esc(tr('Vigência')) + '</label>'
          + '<select id="mb-filtro-vigencia">'
            + '<option value="ativos"' + (filtroVigencia === 'ativos' ? ' selected' : '') + '>' + esc(tr('Ativos')) + '</option>'
            + '<option value="todos"' + (filtroVigencia === 'todos' ? ' selected' : '') + '>' + esc(tr('Todos (incluir anteriores)')) + '</option>'
            + '<option value="anteriores"' + (filtroVigencia === 'anteriores' ? ' selected' : '') + '>' + esc(tr('Membros anteriores')) + '</option>'
          + '</select>'
        + '</div>'
        + '<div class="mb-filtro-item">'
          + '<label for="mb-busca">' + esc(tr('Busca rápida')) + '</label>'
          + '<input type="search" id="mb-busca" value="' + esc(termo) + '" placeholder="' + esc(tr('Nome ou e-mail…')) + '" aria-label="' + esc(tr('Buscar por nome ou e-mail')) + '">'
        + '</div>'
      + '</div>'
      + '<div id="mb-lista">' + listaHTML(membros, iesCatalogo) + '</div>'
      + '<dialog class="mb-modal" id="mb-modal-cadastro" aria-labelledby="mb-modal-titulo">'
        + '<div class="mb-modal-caixa">'
          + '<div class="mb-modal-header">'
            + '<div>'
              + '<h3 id="mb-modal-titulo">' + esc(tr('Cadastrar membro')) + '</h3>'
              + '<span class="mb-modal-subt" id="mb-modal-subt">' + esc(tr('A pessoa recebe um convite por e-mail e completa os próprios dados.')) + '</span>'
            + '</div>'
            + '<button type="button" class="mb-modal-fechar" id="mb-btn-fechar-modal" aria-label="' + esc(tr('Fechar modal')) + '">'
              + '<i class="fi fi-rr-cross" aria-hidden="true"></i>'
            + '</button>'
          + '</div>'
          + '<div class="mb-modal-body">'
            + formularioHTML(ctx.temas || [], ctx.projetos || [], iesFixa, iesCatalogo)
          + '</div>'
        + '</div>'
      + '</dialog>'
      + modalEncerrarHTML();

    const modais = ligarModais(host, ctx);
    ligarListaEBarra(host, ctx, modais);
  }

  window.CGT_MEMBROS_UI = { render, PAPEIS, FUNCOES_REDE, rotulo };
})();

(() => {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);
    const { carregar, esc, carregando } = window.CGT;

    const PAPEIS_ADMIN = ['comite_administrativo', 'comite_gestor', 'plataforma'];

    const estado = { dados: {}, uid: null, papel: null,
                     liberado: false, sessao: null, rede: null,
                     instituicoes: [],
                     temaPpgs: [],

                     cadastroAberto: new Set(), salvou: null,
                     vinculosParentesco: [],

                     vigenciaAberta: false,
                     orcPaginacao: {},
                     planosPaginacao: { pagina: 1, acumulado: false },
                     abaAtiva: (function () {
                         try {
                             const n = parseInt(new URLSearchParams(window.location.search).get('aba'), 10);
                             return n >= 1 && n <= 3 ? n - 1 : 0;
                         } catch (_) { return 0; }
                     })() };

    const COLECOES = ['membros', 'temas', 'planos', 'projetos',
                      'diagnostico', 'orcamento', 'termos', 'reunioes', 'janelas_indicacao'];

    function abaDaColecao(colecao) {
        if (colecao === 'diagnostico' || colecao === 'temas') return 0;
        if (colecao === 'orcamento') return 1;
        if (colecao === 'termos' || colecao === 'reunioes' || colecao === 'janelas_indicacao') return 2;
        return 0;
    }

    function podeCadastrar() {
        return estado.papel === 'comite_administrativo'
            || estado.papel === 'comite_gestor'
            || estado.plataforma === true;
    }

    async function resolverSessao() {

        const doGate = window.CGT_GATE && await window.CGT_GATE.pronta.catch(() => null);
        if (doGate) {
            estado.sessao = doGate;
            estado.uid = doGate.uid;
            estado.papel = doGate.papel;
            estado.plataforma = doGate.plataforma;
            estado.liberado = PAPEIS_ADMIN.indexOf(doGate.papel) >= 0 || doGate.plataforma;
            return;
        }
        const sessaoLocal = localStorage.getItem('cgt_sessao');
        if (sessaoLocal) {
            try {
                const s = JSON.parse(sessaoLocal);
                estado.sessao = s;
                estado.uid = s.uid || s.email;
                estado.papel = s.papel;
                estado.plataforma = !!s.plataforma;
                estado.liberado = PAPEIS_ADMIN.indexOf(s.papel) >= 0 || estado.plataforma;
                return;
            } catch (_) {}
        }
    }

    const BLOCOS = [];

    function renderNominal() {
        const host = document.getElementById('cf-nominal');
        if (!host) return;

        if (!estado.liberado) {
            host.hidden = false;
            host.innerHTML = ''
                + '<div class="cf-restrito">'
                  + '<i class="fi fi-rr-lock" aria-hidden="true"></i>'
                  + '<div>'
                    + '<strong>' + esc(tr('Dados nominais restritos ao Comitê Administrativo.')) + '</strong>'
                    + '<p>' + esc(tr('Nome, CPF, passaporte, e-mail, situação de adimplência e os campos de diversidade são pessoais — parte deles sensíveis pela LGPD. Quem precisa completar o próprio cadastro recebe link por e-mail; quem precisa do conjunto pede ao Comitê Administrativo.')) + '</p>'
                    + '<p class="cf-restrito-tec">'
                      + esc(estado.uid
                         ? tr('Sessão ativa como %{papel}.', { papel: window.CGT.papelLabel(estado.papel) || tr('sem papel na rede') })
                         : tr('Sem sessão nesta página.'))
                    + '</p>'
                  + '</div>'
                + '</div>';
            return;
        }

        host.innerHTML = '';
        if (!BLOCOS.length) {
            host.hidden = true;
            return;
        }
        host.hidden = false;
        BLOCOS.forEach((b, i) => {
            const sec = document.createElement('section');
            sec.className = 'dm-bloco';
            sec.id = 'cf-bloco-' + i;
            host.appendChild(sec);
            window.CGT_TABELA.render(sec, Object.assign({}, b, {
                docs: estado.dados[b.colecao] || [],
                sessao: estado.sessao,
                aoSalvar: recarregar,
            }));
        });
    }

    function renderRestrito() {
        ['cf-rede', 'cf-implantacao', 'cf-membros'].forEach(id => {
            const el = document.getElementById(id);
            if (el) { el.innerHTML = ''; el.hidden = true; }
        });
        const host = document.getElementById('cf-nominal');
        if (!host) return;
        host.innerHTML = ''
            + '<div class="cf-restrito"><i class="fi fi-rr-lock" aria-hidden="true"></i><div>'
              + '<strong>' + esc(tr('Configurações são do Comitê Administrativo.')) + '</strong>'
              + '<p>' + esc(tr('Aqui ficam o cadastro de membros e os dados nominais dos beneficiários — nome, CPF, passaporte e os campos de diversidade, parte deles sensíveis pela LGPD.')) + '</p>'
              + '<p class="cf-restrito-tec">'
                + esc(estado.uid
                   ? tr('Sessão ativa como %{papel}.', { papel: window.CGT.papelLabel(estado.papel) || tr('sem papel na rede') })
                   : tr('Sem sessão nesta página.'))
              + '</p>'
            + '</div></div>';
    }

    const IMPLANTACAO = [
        {
            colecao: 'diagnostico', titulo: tr('IES da Rede'),

            singular: tr('instituição'), plural: tr('instituições'), acao: tr('IES'), rotulo: 'sigla',

            campos: ['sigla', 'papel'],

            chave: 'sigla',

            obrigatorios: ['sigla', 'papel'],
            lista: 'instituicoes',
            labels: {
                sigla: tr('Instituição'),
                papel: tr('Papel na rede'),
            },
            tipos: {
                papel: [
                    { valor: 'associada', label: tr('Associada') },
                    { valor: 'coordenadora', label: tr('Coordenadora') },
                ],
            },
        },
        {
            colecao: 'temas', titulo: tr('Temas estratégicos'),
            singular: tr('tema'), plural: tr('temas'), rotulo: 'nome',
            campos: ['nome', 'coordenador'],
            obrigatorios: ['nome'],
            labels: { nome: tr('Nome do tema'), coordenador: tr('Coordenador do tema') },
            dicas: {
                nome: tr('Use o nome do tema como está na proposta.'),
                coordenador: tr('Pode ser definido depois.'),
            },
            placeholders: { nome: tr('Ex.: Saúde Única'), coordenador: tr('Nome ou e-mail') },
            chave: 'nome',
            completa: { onde: tr('Plano de Ação'), href: '../plano-acao/' },
            porque: tr('O tema precisa existir antes de alguém coordená-lo.'),
        },
        {
            colecao: 'orcamento', titulo: tr('Orçamento da Rede'),
            singular: tr('linha'), plural: tr('linhas'), rotulo: 'aprovado', acao: tr('orçamento'),
            painel: 'orcamento',
            completa: { onde: tr('Orçamento'), href: '../orcamento/' },
        },
        {
            colecao: 'planos', titulo: tr('Plano de Ação'),
            singular: tr('ação'), plural: tr('ações'), acao: tr('Ação'), rotulo: 'titulo', depende: 'temas',
            campos: ['titulo', 'tema', 'responsavel', 'responsavel_email'],
            obrigatorios: ['titulo', 'tema'],
            labels: {
                titulo: tr('Título da Ação / Projeto'),
                tema: tr('Tema Estratégico'),
                responsavel: tr('Responsável'),
                responsavel_email: tr('E-mail do Responsável (Avisos)'),
            },
            dicas: {
                titulo: tr('Ação estratégica ou projeto da rede vinculado ao tema'),
                tema: tr('Tema ao qual esta ação pertence'),
                responsavel: tr('Coordenador ou pesquisador responsável (opcional)'),
                responsavel_email: tr('Opcional — se informado, passa a receber avisos de prazos e metas'),
            },
            lista: 'temas',
            completa: { onde: tr('Plano de Ação'), href: '../plano-acao/' },
            porque: tr('As ações do plano de ação pertencem a um tema — cadastre os temas primeiro.'),
        },
        {
            colecao: 'termos', titulo: tr('Termo de outorga'),
            singular: tr('termo'), plural: tr('termos'), rotulo: 'tipo',

            // arquivo_id: é a coluna do termo (a API descarta "arquivo" em silêncio).
            campos: ['tipo', 'parte_id', 'data_assinatura', 'data_envio_capes', 'arquivo_id'],
            obrigatorios: ['tipo', 'data_assinatura', 'arquivo_id'],
            labels: {
                tipo: tr('Termo'), parte_id: tr('Instituição associada'),
                data_assinatura: tr('Data de assinatura'),
                data_envio_capes: tr('Data de envio à CAPES'),
                arquivo_id: tr('PDF assinado'),
            },

            // "Rótulo — Anexo": o segmentado mostra o anexo como sub-rótulo.
            tipos: {
                tipo: [
                    { valor: 'adesao_coordenadora',
                      label: tr('Da coordenadora — Anexo VIII') },
                    { valor: 'adesao_associada',
                      label: tr('De associada — Anexo IX') },
                    { valor: 'outorga_comite_gestor',
                      label: tr('Termo de Outorga da Rede (Comitê Gestor)') },
                ],
            },

            dicas: { data_assinatura: '' },
            porque: tr('A data de assinatura é o que faz o sistema calcular TODOS os prazos da Rede.'),
        },
        {
            colecao: 'reunioes', titulo: tr('Reuniões, Atas e Checkpoints'),
            singular: tr('reunião / checkpoint'), plural: tr('reuniões'), acao: tr('reunião / checkpoint'), rotulo: 'data',
            campos: [
                'tipo_reuniao', 'periodo_referencia', 'instancia', 'tema_id',
                'data', 'data_envio_capes', 'pauta', 'deliberacoes',
                'url_gravacao', 'arquivo_id', 'anexos',
            ],
            obrigatorios: ['data'],
            labels: {
                tipo_reuniao: tr('Tipo de Reunião / Checkpoint'),
                periodo_referencia: tr('Período de Referência'),
                instancia: tr('Instância'),
                tema_id: tr('Tema Estratégico'),
                data: tr('Data da reunião'),
                data_envio_capes: tr('Envio à CAPES'),
                pauta: tr('Pauta'),
                deliberacoes: tr('Deliberações'),
                url_gravacao: tr('Link da gravação'),
                arquivo_id: tr('PDF da ata assinada'),
                anexos: tr('Comprovantes complementares (lista, slides, painel)'),
            },
            // A dica do envio vai abaixo do par de datas (ajustarModalAta).
            dicas: { data: '', data_envio_capes: '', pauta: '' },
            placeholders: { pauta: tr('Principais assuntos e decisões da reunião ou checkpoint') },
            porque: tr('Registra as atas do Comitê Gestor (Edital 13/2025, item 25.3) e os checkpoints semestrais/trimestrais com seus comprovantes.'),
        },
    ];

    function camposBasicos(colecao, nomes, escopo) {
        const cat = window.CGT_CAMPOS_DE && window.CGT_CAMPOS_DE(colecao);
        const porNome = {};
        ((cat && cat.campos) || []).forEach(c => { porNome[c.nome] = c; });
        return nomes
            .filter(n => !(n in escopo))
            .map(n => porNome[n] || {
                nome: n, label: window.CGT_TABELA.rotulo(n),
            });
    }

    function comOpcoes(campos, nome, opcoes, extras) {
        return campos.map(c => (c.nome === nome
            ? Object.assign({}, c, { tipo: 'select', opcoes: opcoes, dica: '' },
                            extras || {})
            : c));
    }

    function comoArquivo(campos, b) {
        const ehTermos = b.colecao === 'termos';
        return campos.map(c => ((c.nome === 'arquivo_id' || c.nome === 'arquivo' || c.nome === 'arquivo_ata')
            ? Object.assign({}, c, {
                tipo: 'arquivo',
                label: (b.labels && b.labels[c.nome]) || tr('PDF assinado'),
                accept: 'application/pdf',
                // A dica do catálogo ("PDF da ata"...) repetiria a do campo.
                dica: '',
                // Termos: 5 MB, o mesmo limite da API (storage_service, Edital 20.2).
                maxBytes: ehTermos ? 5 * 1024 * 1024 : undefined,
                dicaArquivo: ehTermos
                    ? tr('PDF com as assinaturas do dirigente máximo e do pró-reitor, até 5 MB.')
                    : tr('PDF, até 10 MB.'),
                obrigatorio: (b.obrigatorios || []).indexOf(c.nome) >= 0,
                largo: true,
            })
            : c));
    }

    function chave(s) {
        return String(s || '')
            .normalize('NFD').replace(/[̀-ͯ]/g, '')
            .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    }

    function redeDoEdital(redes) {
        const alvos = [chave(window.CGT.REDE),
                       chave(estado.rede && estado.rede.sigla),
                       chave(estado.rede && estado.rede.nome)].filter(Boolean);
        if (!alvos.length) return null;

        let melhor = null;
        (redes || []).forEach(r => {
            const palavras = chave(r.nome).split(' ');
            let pontos = 0;
            alvos.forEach((a, i) => {
                if (!a) return;

                if (palavras.indexOf(a) >= 0) pontos += (i < 2 ? 10 : 4);
                else if (a.length > 3 && chave(r.nome).indexOf(a) >= 0) pontos += 2;
            });
            if (!pontos) return;
            if (!melhor || pontos > melhor.pontos
                || (pontos === melhor.pontos && r.nome.length < melhor.r.nome.length)) {
                melhor = { r: r, pontos: pontos };
            }
        });
        return melhor ? melhor.r : null;
    }

    function sugestaoHTML(doEdital, jaTemBruto) {
        if (!doEdital || !doEdital.instituicoes) return '';
        // A sigla do edital nem sempre bate letra a letra com a cadastrada
        // ("IF Goiano" × "IFGOIANO"): compara sem acento, caixa, espaço e
        // pontuação, senão a IES já cadastrada aparece como pendente.
        const sigNorm = s => chave(s).replace(/ /g, '');
        const normCadastradas = new Set([...jaTemBruto].map(sigNorm).filter(Boolean));
        const jaTem = { has: s => normCadastradas.has(sigNorm(s)) };
        const faltam = doEdital.instituicoes.filter(s => !jaTem.has(s));
        if (!faltam.length) return '';

        const porSigla = {};
        (estado.instituicoes || []).forEach(i => { porSigla[i.sigla] = i; });

        return ''
            + '<div class="cf-sugestao">'
              + '<div class="cf-sugestao-cab">'
                + '<strong>' + esc(tr('O edital diz que esta rede tem %{n} instituições.', { n: doEdital.instituicoes.length })) + '</strong> '
                + '<span>' + esc(tr('Confira e cadastre as que faltam.')) + '</span>'
              + '</div>'

              + '<p class="cf-sugestao-fonte">' + esc(tr('Rede %{num} — %{nome}', { num: doEdital.numero, nome: doEdital.nome })) + '</p>'
              + '<div class="cf-sugestao-itens">'
                + doEdital.instituicoes.map(sigla => {
                    const info = porSigla[sigla];
                    const nome = info ? info.nome : '';
                    if (jaTem.has(sigla)) {
                        return '<span class="cf-sug-item cf-sug-ok" title="' + esc(nome) + '">'
                            + esc(tr('%{sigla} · cadastrada', { sigla })) + '</span>';
                    }
                    return '<button type="button" class="cf-sug-item cf-sug-add"'
                        + ' data-sigla="' + esc(sigla) + '" title="' + esc(nome) + '">'
                        + esc(sigla) + '</button>';
                }).join('')
              + '</div>'
            + '</div>';
    }

    function opcoesDoBloco(b) {
        if (b.lista === 'instituicoes') {
            return (estado.instituicoes || []).map(i => ({
                valor: i.sigla, label: i.sigla + ' — ' + i.nome,
            }));
        }
        if (b.lista === 'temas') {
            return (estado.dados.temas || [])
                .map(t => t.nome).filter(Boolean);
        }
        return null;
    }

    function opcoesIesDoTermo() {
        const rede = iesDaRede().filter(i => String(i.papel || '').toLowerCase() !== 'coordenadora');
        let lista = rede.map(i => ({
            valor: i.sigla, label: i.nome ? i.sigla + ' — ' + i.nome : i.sigla,
        }));
        if (!lista.length) {
            const previstas = (estado.doEdital && estado.doEdital.instituicoes) || [];
            const nomes = {};
            (estado.instituicoes || []).forEach(i => { nomes[i.sigla] = i.nome; });
            lista = previstas.map(sigla => ({
                valor: sigla, label: nomes[sigla] ? sigla + ' — ' + nomes[sigla] : sigla,
            }));
        }
        return lista;
    }

    // Quem já tem termo de adesão: a coordenadora (Anexo VIII) e cada associada (Anexo IX).
    // "completo" = não há termo de adesão a cadastrar (o botão some).
    function situacaoTermos() {
        const termos = estado.dados.termos || [];
        const siglaDe = t => String(t.ies_parte || t.parte_id || t.ies || '');
        const coordComTermo = termos.some(t => t.tipo === 'adesao_coordenadora');
        const outorgaCgComTermo = termos.some(t => t.tipo === 'outorga_comite_gestor');
        const siglasComTermo = new Set(termos
            .filter(t => t.tipo === 'adesao_associada').map(siglaDe).filter(Boolean));
        const associadas = opcoesIesDoTermo().map(o => o.valor);
        const livres = associadas.filter(s => !siglasComTermo.has(s)).length;
        return {
            coord: siglaCoordenadora(),
            coordComTermo: coordComTermo,
            outorgaCgComTermo: outorgaCgComTermo,
            siglasComTermo: siglasComTermo,
            associadas: associadas.length,
            associadasLivres: livres,
            completo: coordComTermo && outorgaCgComTermo && livres === 0,
        };
    }

    function siglaCoordenadora() {
        const c = (estado.dados.diagnostico || []).find(
            i => String(i.papel || '').toLowerCase() === 'coordenadora');
        return c ? (c.sigla || c.id || '') : '';
    }

    function derivarDoBloco(b, docEdicao) {
        if (b.colecao === 'termos') {
            return (dados) => {
                if (!dados) return null;
                const tipoEfetivo = docEdicao ? docEdicao.tipo : dados.tipo;
                if (tipoEfetivo === 'outorga_comite_gestor') {
                    const coord = siglaCoordenadora();
                    return {
                        parte_tipo: (docEdicao && docEdicao.parte_tipo) || 'comite',
                        parte_id: (docEdicao && docEdicao.parte_id) || coord || 'comite_gestor',
                        status: (docEdicao && docEdicao.status) || 'enviado',
                    };
                }
                // Sem a dupla assinatura (dirigente máximo e pró-reitor) o banco recusa
                // termo de adesão "assinado"/"enviado"/"vigente" (ck_termos_adesao_dupla_assinatura):
                // o modal não coleta as assinaturas, então grava "pendente".
                const duplaOk = !!(docEdicao && docEdicao.assinatura_dirigente_maximo
                    && docEdicao.assinatura_pro_reitor);
                const situacao = duplaOk ? {} : { status: 'pendente' };
                // Edição: tipo e instituição não mudam (não estão no formulário).
                if (docEdicao) return Object.assign({ parte_tipo: 'ies' }, situacao);
                const sigla = dados.tipo === 'adesao_associada' ? dados.parte_id : siglaCoordenadora();
                // ies_parte preenchido ativa o índice único (rede, tipo, ies_parte): sem termo duplicado.
                return Object.assign({ parte_tipo: 'ies' },
                    sigla ? { parte_id: sigla, ies: sigla, ies_parte: sigla } : {}, situacao);
            };
        }
        if (b.colecao === 'planos') {
            return (dados) => {
                if (!dados) return null;
                return {
                    tema_nome: dados.tema || dados.tema_nome,
                    tema: dados.tema || dados.tema_nome,
                };
            };
        }
        if (b.colecao === 'reunioes') {
            return (dados) => {
                if (!dados) return null;
                const tipoReuniao = dados.tipo_reuniao || (docEdicao && docEdicao.tipo_reuniao) || 'ordinaria';
                const ehCheckpoint = tipoReuniao === 'checkpoint_semestral' || tipoReuniao === 'checkpoint_trimestral_tema';
                const inst = dados.instancia
                    || (tipoReuniao === 'checkpoint_trimestral_tema' ? 'coordenacao_tema' : ((docEdicao && docEdicao.instancia) || 'comite_gestor'));
                const extra = {
                    tipo_reuniao: tipoReuniao,
                    instancia: inst,
                    data_envio_capes: dados.data_envio_capes || dados.data || '',
                };
                // 1ª reunião: só a primeira ata ordinária do Comitê Gestor. Checkpoints nunca marcam 1ª reunião.
                if (!docEdicao && !ehCheckpoint && inst === 'comite_gestor') {
                    extra.primeira_reuniao = !temPrimeiraReuniao();
                } else if (ehCheckpoint) {
                    extra.primeira_reuniao = false;
                }
                return extra;
            };
        }
        if (b.lista !== 'instituicoes') return null;
        return (dados) => {
            const escolhida = (estado.instituicoes || []).find(
                i => String(i.sigla) === String(dados.sigla));
            if (!escolhida) return null;

            const completado = { nome_completo: escolhida.nome, ies: escolhida.sigla };
            if (escolhida.uf) completado.uf = escolhida.uf;
            if (escolhida.municipio) completado.municipio = escolhida.municipio;
            return completado;
        };
    }

    function montaARede() {
        const s = estado.sessao;
        return !!s && (s.plataforma === true
            || s.papel === 'comite_gestor'
            || (s.papel === 'comite_administrativo' && s.coordenadora === true));
    }

    const RE_MES = /^\d{4}-(0[1-9]|1[0-2])$/;

    function mesBR(v) {
        if (!v) return '';
        const s = String(v).trim();
        const mIso = /^(\d{4})-(\d{2})/.exec(s);
        if (mIso) return mIso[2] + '/' + mIso[1];
        const mBr = /^(\d{1,2})\/(\d{4})$/.exec(s);
        if (mBr) return mBr[1].padStart(2, '0') + '/' + mBr[2];
        return s;
    }

    function mesISO(v) {
        if (!v) return '';
        const s = String(v).trim();
        const mIso = /^(\d{4})-(0[1-9]|1[0-2])/.exec(s);
        if (mIso) return mIso[1] + '-' + mIso[2];
        const mBr = /^(\d{1,2})\/(\d{4})$/.exec(s);
        if (mBr) {
            const mes = mBr[1].padStart(2, '0');
            const ano = mBr[2];
            const nMes = Number(mes);
            if (nMes >= 1 && nMes <= 12) {
                return ano + '-' + mes;
            }
        }
        return '';
    }

    function validarMesInput(input) {
        const val = String(input.value || '').trim();
        if (!val) {
            input.setCustomValidity('');
            return true;
        }
        const iso = mesISO(val);
        if (!iso) {
            input.setCustomValidity(tr('Mês e ano inválidos (use MM/AAAA)'));
            return false;
        }
        const ano = Number(iso.slice(0, 4));
        if (ano < 1900 || ano > 2100) {
            input.setCustomValidity(tr('Ano inválido'));
            return false;
        }
        input.setCustomValidity('');
        return true;
    }

    function ligarMascaraMesAno(input) {
        if (!input || input._mascaraMesLigada) return;
        input._mascaraMesLigada = true;

        const wrap = input.closest('.fc-data-wrap');
        const btn = wrap && wrap.querySelector('.fc-data-btn');
        const picker = wrap && wrap.querySelector('.fc-data-picker');

        if (picker && picker.type !== 'month') {
            picker.type = 'date';
        }

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Backspace') {
                const selStart = input.selectionStart;
                const selEnd = input.selectionEnd;
                if (selStart === selEnd && selStart > 0 && input.value[selStart - 1] === '/') {
                    e.preventDefault();
                    const val = input.value;
                    const antes = val.slice(0, selStart - 2);
                    const depois = val.slice(selStart);
                    input.value = antes + depois;
                    const newPos = Math.max(0, selStart - 2);
                    input.setSelectionRange(newPos, newPos);
                    input.dispatchEvent(new Event('input', { bubbles: true }));
                }
            }
        });

        input.addEventListener('input', () => {
            let val = input.value;

            if (/^\d{4}-\d{2}/.test(val)) {
                val = mesBR(val);
            }

            if (/^\d\//.test(val)) {
                val = '0' + val;
            }
            const limpo = val.replace(/\D/g, '').slice(0, 6);
            let formatado = limpo;
            if (limpo.length >= 3) {
                formatado = limpo.slice(0, 2) + '/' + limpo.slice(2);
            }

            if (input.value !== formatado) {
                const posAtual = input.selectionStart || 0;
                const diferenca = formatado.length - val.length;
                input.value = formatado;
                const novaPos = Math.max(0, posAtual + diferenca);
                input.setSelectionRange(novaPos, novaPos);
            }

            if (formatado.length === 7) {
                validarMesInput(input);
            } else {
                input.setCustomValidity('');
            }
        });

        input.addEventListener('blur', () => {
            const val = input.value.trim();
            if (!val) {
                input.setCustomValidity('');
                return;
            }
            const m = val.match(/^(\d)\/(\d{4})$/);
            if (m) {
                input.value = '0' + m[1] + '/' + m[2];
            }
            validarMesInput(input);
        });

        if (btn && picker) {
            btn.addEventListener('click', (ev) => {
                ev.preventDefault();
                const iso = mesISO(input.value);
                if (iso) {
                    if (picker.type === 'month') {
                        picker.value = iso;
                    } else {
                        picker.value = iso + '-01';
                    }
                }
                try {
                    if (typeof picker.showPicker === 'function') {
                        picker.showPicker();
                    } else {
                        picker.focus();
                        picker.click();
                    }
                } catch (_) {
                    input.focus();
                }
            });

            picker.addEventListener('change', () => {
                if (picker.value) {
                    input.value = mesBR(picker.value);
                    input.setCustomValidity('');
                    input.dispatchEvent(new Event('input', { bubbles: true }));
                    input.dispatchEvent(new Event('change', { bubbles: true }));
                }
            });
        }
    }

    function informaVigencia() {
        const s = estado.sessao;
        if (!s) return false;
        if (s.plataforma === true) return true;
        if (!s || (s.papel !== 'comite_administrativo' && s.papel !== 'comite_gestor')) return false;
        return s.coordenadora === true
            || !(estado.rede && estado.rede.ies_coordenadora);
    }

    // Vigência efetiva da Rede. O início vem do Termo de Outorga — adesão da
    // coordenadora (Anexo VIII), o mais antigo — e só cai para a vigência
    // informada manualmente (redes.config.vigencia) quando não há termo. O fim
    // vem do termo, ou da vigência manual. Mesma regra de relatorios.js
    // (resolverVigencia); termos de associadas (Anexo IX) nunca definem vigência.
    function vigenciaEfetiva() {
        const manual = (estado.rede && estado.rede.vigencia) || {};
        const iso = (x) => {
            const m = /^(\d{4}-\d{2}-\d{2})/.exec(String(x || '').trim());
            return m ? m[1] : '';
        };
        const termo = (estado.dados.termos || [])
            .filter(t => t && (t.tipo === 'outorga_rede' || String(t.tipo || '').indexOf('adesao_coordenadora') === 0)
                && iso(t.vigencia_inicio || t.data_assinatura))
            .sort((a, b) => iso(a.vigencia_inicio || a.data_assinatura)
                .localeCompare(iso(b.vigencia_inicio || b.data_assinatura)))[0];
        if (termo) {
            return {
                inicio: iso(termo.vigencia_inicio) || iso(termo.data_assinatura),
                fim: iso(termo.vigencia_fim) || manual.fim || '',
                assinatura: iso(termo.data_assinatura),
                origem: 'termo',
            };
        }
        return { inicio: manual.inicio || '', fim: manual.fim || '', origem: 'manual' };
    }

    function renderVigencia() {
        const host = document.getElementById('cf-rede');
        if (!host) return;
        host.innerHTML = '';

        if (estado.redeIlegivel || estado.abaAtiva !== 2) {
            host.hidden = true;
            return;
        }
        host.hidden = false;

        const v = vigenciaEfetiva();
        const temAmbas = !!(v.inicio && v.fim);
        const sufixoTermo = (v.origem === 'termo' && v.assinatura)
            ? ' <span class="cf-vigencia-origem fw-400 text-dim-75">'
              + esc(tr('(Termo de Outorga assinado em %{data})', { data: window.CGT.fmtData ? window.CGT.fmtData(v.assinatura) : v.assinatura })) + '</span>'
            : '';
        const vigTexto = temAmbas
            ? esc(tr('%{ini} a %{fim}', { ini: mesBR(v.inicio), fim: mesBR(v.fim) })) + sufixoTermo
            : (v.inicio
                ? esc(tr('A partir de %{ini} — término não informado', { ini: mesBR(v.inicio) })) + sufixoTermo
                : esc(tr('Não informada (aguardando Termo de Outorga)')));
        const podeEditar = informaVigencia();
        const idForm = 'cf-vigencia-form';
        const idModal = 'cf-modal-vigencia';

        const wrap = document.createElement('div');
        wrap.className = 'cf-vigencia-wrap';
        wrap.innerHTML = '<header class="cf-vigencia-linha" id="cf-vigencia-linha">'
            + '<span class="cf-vigencia-texto">' + tr('Vigência: <strong>%{vig}</strong>', { vig: vigTexto }) + '</span>'
            + (podeEditar
                ? '<button type="button" class="cf-vigencia-btn-editar" id="cf-btn-toggle-vigencia" data-vigencia aria-haspopup="dialog" title="' + esc(tr('Editar vigência do edital')) + '">'
                  + esc(temAmbas ? tr('Editar') : tr('Definir vigência')) + '</button>'
                : '')
            + '</header>'
            + (podeEditar
                ? '<dialog class="cf-modal mb-modal" id="' + idModal + '" aria-labelledby="cf-modal-tit-vigencia">'
                    + '<div class="cf-modal-caixa mb-modal-caixa">'
                      + '<div class="cf-modal-header mb-modal-header">'
                        + '<div>'
                          + '<h3 id="cf-modal-tit-vigencia">' + esc(tr('Editar Vigência do Edital')) + '</h3>'
                          + '<span class="cf-modal-subt mb-modal-subt">' + esc(tr('Informe o mês e ano de início e fim da vigência da Rede')) + '</span>'
                        + '</div>'
                        + '<button type="button" class="cf-modal-fechar mb-modal-fechar" data-modal-fechar aria-label="' + esc(tr('Fechar modal')) + '">'
                          + '<i class="fi fi-rr-cross" aria-hidden="true"></i>'
                        + '</button>'
                      + '</div>'
                      + '<div class="cf-modal-body mb-modal-body">'
                        + '<form class="mb-form cf-vigencia-form" id="' + idForm + '">'
                          + '<div class="mb-linha">'
                            + '<label>' + esc(tr('Início')) + '<span class="mb-req">*</span>'
                              + '<div class="fc-data-wrap">'
                                + '<input type="text" inputmode="numeric" class="fc-data-campo" name="inicio" required'
                                  + ' placeholder="' + esc(tr('MM/AAAA')) + '" maxlength="7" autocomplete="off"'
                                  + ' value="' + esc(mesBR(v.inicio || '')) + '">'
                                + '<button type="button" class="fc-data-btn" title="' + esc(tr('Abrir calendário')) + '" tabindex="-1" aria-label="' + esc(tr('Abrir calendário')) + '">'
                                  + '<i class="fi fi-rr-calendar" aria-hidden="true"></i></button>'
                                + '<input type="month" class="fc-data-picker" id="' + idForm + '-inicio-picker" name="inicio_picker" tabindex="-1" aria-hidden="true">'
                              + '</div>'
                            + '</label>'
                            + '<label>' + esc(tr('Fim')) + '<span class="mb-req">*</span>'
                              + '<div class="fc-data-wrap">'
                                + '<input type="text" inputmode="numeric" class="fc-data-campo" name="fim" required'
                                  + ' placeholder="' + esc(tr('MM/AAAA')) + '" maxlength="7" autocomplete="off"'
                                  + ' value="' + esc(mesBR(v.fim || '')) + '">'
                                + '<button type="button" class="fc-data-btn" title="' + esc(tr('Abrir calendário')) + '" tabindex="-1" aria-label="' + esc(tr('Abrir calendário')) + '">'
                                  + '<i class="fi fi-rr-calendar" aria-hidden="true"></i></button>'
                                + '<input type="month" class="fc-data-picker" id="' + idForm + '-fim-picker" name="fim_picker" tabindex="-1" aria-hidden="true">'
                              + '</div>'
                            + '</label>'
                          + '</div>'
                          + '<div class="mb-acoes">'
                            + '<button type="button" class="mb-btn mb-btn-secundario" data-modal-cancelar>' + esc(tr('Cancelar')) + '</button>'
                            + '<button type="submit" class="mb-btn mb-btn-primario">' + esc(tr('Salvar')) + '</button>'
                            + '<span class="mb-status" aria-live="polite"></span>'
                          + '</div>'
                        + '</form>'
                      + '</div>'
                    + '</div>'
                  + '</dialog>'
                : '');
        host.appendChild(wrap);

        if (!podeEditar) return;

        const modal = wrap.querySelector('#' + idModal);
        const form = wrap.querySelector('#' + idForm);
        const status = wrap.querySelector('.mb-status');
        const botao = wrap.querySelector('[data-vigencia]');
        const btnFechar = wrap.querySelector('[data-modal-fechar]');
        const btnCancelar = wrap.querySelector('[data-modal-cancelar]');

        if (form) {
            form.querySelectorAll('.fc-data-wrap input.fc-data-campo').forEach(ligarMascaraMesAno);
        }

        function abrirModalVigencia() {
            if (!modal) return;
            window.CGT.abrirDialog(modal);
            if (form) {
                const primeiro = form.querySelector('.fc-data-campo');
                if (primeiro) primeiro.focus({ preventScroll: true });
            }
        }

        function fecharModalVigencia() {
            window.CGT.fecharDialog(modal);
        }

        if (botao) {
            botao.addEventListener('click', (ev) => {
                ev.preventDefault();
                abrirModalVigencia();
            });
        }
        if (btnFechar) {
            btnFechar.addEventListener('click', (ev) => {
                ev.preventDefault();
                fecharModalVigencia();
            });
        }
        if (btnCancelar) {
            btnCancelar.addEventListener('click', (ev) => {
                ev.preventDefault();
                fecharModalVigencia();
            });
        }
        window.CGT.ligarFechamentoDialog(modal, fecharModalVigencia);

        if (form) {
            form.addEventListener('submit', async (ev) => {
                ev.preventDefault();
                const inicioRaw = String(form.inicio.value || '').trim();
                const fimRaw = String(form.fim.value || '').trim();
                const inicio = mesISO(inicioRaw);
                const fim = mesISO(fimRaw);

                if (!inicio || !fim) {
                    status.textContent = tr('Informe o mês e ano no formato MM/AAAA (ex.: 06/2026).');
                    status.className = 'mb-status mb-erro';
                    return;
                }
                if (fim < inicio) {
                    status.textContent = tr('O fim da vigência deve ser posterior ao início.');
                    status.className = 'mb-status mb-erro';
                    return;
                }
                status.textContent = tr('Salvando…');
                status.className = 'mb-status';
                const r = await window.CGT_CALL.definirVigencia({
                    rede: window.CGT.REDE, vigencia: { inicio: inicio, fim: fim },
                });
                if (!r.ok) {
                    status.textContent = r.erro;
                    status.className = 'mb-status mb-erro';
                    return;
                }
                if (estado.rede) estado.rede.vigencia = (r.dados && r.dados.vigencia) || { inicio: inicio, fim: fim };
                fecharModalVigencia();
                renderVigencia();
            });
        }
    }

    function envelopesDoBanco() {
        const todos = estado.dados.orcamento || [];

        const normIes = (l) => {
            const v = String((l && (l.ies || l.instituicao_id)) || '').trim();
            const low = v.toLowerCase();
            if (!v || low === 'comite_gestor' || low === 'geral' || low === 'rede') return '';
            return v;
        };
        const normNivel = (l) => {
            const nv = String((l && (l.nivel || l.escopo)) || '').toLowerCase();
            if (nv === 'tema' || (l && (l.tema_id || l.tema))) return 'tema';
            return 'comite_gestor';
        };

        const grupos = new Map();
        todos.filter(function (l) { return l && !l.envelope && l.ativa !== false; }).forEach(function (l) {
            const nivel = normNivel(l);
            const ies = normIes(l);
            const temaId = l.tema_id ? String(l.tema_id) : '';
            const temaNome = String(l.tema || l.tema_nome || '').trim();
            const exercicio = l.exercicio || 2026;
            const fonte = String(l.fonte || 'capes');
            const fonteNome = String(l.fonte_nome || '').trim();
            const ch = [
                nivel,
                ies.toUpperCase(),
                nivel === 'tema' ? (temaId || temaNome) : '',
                String(exercicio),
                fonte.toLowerCase(),
                fonteNome.toUpperCase(),
            ].join('|');

            if (!grupos.has(ch)) {
                grupos.set(ch, {
                    nivel: nivel,
                    ies: ies,
                    tema_id: temaId,
                    tema: temaNome,
                    exercicio: exercicio,
                    fonte: fonte,
                    fonte_nome: fonteNome,
                    total: 0,
                    executado: 0,
                    linhas: [],
                    ids: [],
                });
            }
            const g = grupos.get(ch);
            g.total += Number(l.aprovado) || 0;
            g.executado += Number(l.executado) || 0;
            g.ids.push(l.id);
            g.linhas.push({
                id: l.id,
                valor: Number(l.aprovado) || 0,
                ano: exercicio ? String(exercicio) : '',
                tema: temaNome,
                tema_id: temaId,
                ies: ies,
                rubrica: l.rubrica || '',
                executado: Number(l.executado) || 0,
            });
        });

        return Array.from(grupos.values()).sort(function (a, b) {
            if (a.nivel !== b.nivel) return a.nivel === 'comite_gestor' ? -1 : 1;
            const cAno = Number(a.exercicio || 0) - Number(b.exercicio || 0);
            if (cAno !== 0) return cAno;
            const nA = (a.nivel === 'tema' ? (a.tema + ' ' + a.ies) : a.ies).trim();
            const nB = (b.nivel === 'tema' ? (b.tema + ' ' + b.ies) : b.ies).trim();
            return nA.localeCompare(nB, 'pt-BR');
        });
    }

    function suavidade() {
        return (window.matchMedia
            && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
            ? 'auto' : 'smooth';
    }

    function metaModalCadastro(b) {
        if (b.colecao === 'diagnostico') {
            return {
                titulo: tr('Cadastrar IES da Rede'),
                subt: tr('Inclua uma instituição associada ou a coordenadora da rede.'),
            };
        }
        if (b.colecao === 'temas') {
            return {
                titulo: tr('Cadastrar tema estratégico'),
                subt: tr('Tema de pesquisa e desenvolvimento da rede.'),
            };
        }
        if (b.colecao === 'orcamento') {
            return {
                titulo: tr('Cadastrar orçamento'),
                subt: tr('Estrutura da Rede · Rateio orçamentário'),
            };
        }
        if (b.colecao === 'termos') {
            return {
                titulo: tr('Cadastrar termo de outorga'),
                subt: tr('A data de assinatura define todos os prazos da rede.'),
            };
        }
        if (b.colecao === 'reunioes') {
            return {
                titulo: tr('Cadastrar reunião ou checkpoint'),
                subt: tr('Atas, checkpoints semestrais/trimestrais e comprovantes.'),
            };
        }
        return {
            titulo: tr('Cadastrar %{item}', { item: b.titulo || b.acao || b.singular }),
            subt: b.porque || tr('Preencha os dados para salvar na Rede'),
        };
    }

    function fecharModalCadastro(colecao) {
        const modal = document.getElementById('cf-modal-' + colecao);
        if (modal) {
            if (typeof modal.close === 'function') modal.close();
            else modal.removeAttribute('open');
        }
        estado.cadastroAberto.delete(colecao);
    }

    function montarCadastro(sec, b, escopo, painel, docEdicao) {
        const modalBloco = (sec && sec.querySelector('#cf-modal-' + b.colecao)) || document.getElementById('cf-modal-' + b.colecao);
        if (!painel) {
            painel = (modalBloco && modalBloco.querySelector('.cf-implant-form')) || document.getElementById('cf-cad-' + b.colecao);
        }
        if (!painel) return painel;
        // Título do modal acompanha o modo (cadastro × edição).
        const titModal = modalBloco && modalBloco.querySelector('#cf-modal-tit-' + b.colecao);
        if (titModal) {
            if (!titModal.dataset.tituloOriginal) titModal.dataset.tituloOriginal = titModal.textContent;
            titModal.textContent = docEdicao
                ? tr('Editar %{item}', { item: b.acao || b.singular })
                : titModal.dataset.tituloOriginal;
        }
        // Edição sempre remonta (valores do registro); e o próximo "Cadastrar"
        // também, para não herdar o formulário em modo edição.
        // Termo e ata: na edição o título diz qual registro é; o subtítulo, o tipo.
        if ((b.colecao === 'termos' || b.colecao === 'reunioes') && modalBloco) {
            const subt = modalBloco.querySelector('.mb-modal-subt');
            if (subt && subt.dataset.subtOriginal === undefined) subt.dataset.subtOriginal = subt.textContent;
            if (docEdicao && b.colecao === 'reunioes') {
                const dataFmt = docEdicao.data
                    ? (window.CGT.fmtData ? window.CGT.fmtData(docEdicao.data) : docEdicao.data) : '';
                if (titModal) {
                    titModal.textContent = (dataFmt ? tr('Ata de %{data}', { data: dataFmt }) : tr('Ata de reunião'))
                        + (docEdicao.primeira_reuniao ? tr(' · 1ª reunião') : '');
                }
                if (subt) subt.textContent = MAPA_INSTANCIAS_REUNIAO[docEdicao.instancia] || tr('Comitê Gestor');
            } else if (docEdicao) {
                const sigla = docEdicao.parte_id || docEdicao.ies_parte || docEdicao.ies || '';
                if (titModal) titModal.textContent = tr('Termo de outorga') + (sigla ? ' · ' + sigla : '');
                if (subt) subt.textContent = docEdicao.tipo === 'adesao_coordenadora'
                    ? tr('Adesão da coordenadora · Anexo VIII')
                    : (docEdicao.tipo === 'adesao_associada' ? tr('Adesão de associada · Anexo IX') : '');
            } else if (subt) {
                subt.textContent = subt.dataset.subtOriginal;
            }
        }
        if (docEdicao || painel.dataset.modoEdicao) {
            painel.innerHTML = '';
            delete painel.dataset.modoEdicao;
        }
        if (docEdicao) painel.dataset.modoEdicao = '1';
        // O seletor de IES do termo depende das IES cadastradas: remonta a cada abertura.
        if (painel.firstChild && b.colecao === 'termos') painel.innerHTML = '';
        if (painel.firstChild) return painel;

        if (b.painel === 'orcamento') {
            irParaOrcamentoA4('novo');
            return painel;
        }
        if (b.colecao === 'reunioes') {
            irParaReuniaoA4(docEdicao && docEdicao.id);
            return painel;
        }

        let campos = camposBasicos(b.colecao, b.campos, escopo);
        const exigidos = new Set(b.obrigatorios || []);
        campos = campos.map(c => (exigidos.has(c.nome)
            ? Object.assign({}, c, { obrigatorio: true })
            : c));
        campos = campos.map(c => ((b.dicas && c.nome in b.dicas)
            ? Object.assign({}, c, { dica: b.dicas[c.nome] })
            : c));
        if (b.placeholders) {
            campos = campos.map(c => (b.placeholders[c.nome]
                ? Object.assign({}, c, { placeholder: b.placeholders[c.nome] })
                : c));
        }
        if (b.labels) {
            campos = campos.map(c => (b.labels[c.nome]
                ? Object.assign({}, c, { label: b.labels[c.nome] })
                : c));
        }
        let opcoes = opcoesDoBloco(b);
        if (b.colecao === 'diagnostico' && opcoes) {
            const k = (v) => chave(v).replace(/ /g, '');
            const naRede = new Map(iesDaRede().map(i => [k(i.sigla), i]));
            const propria = docEdicao ? k(docEdicao.sigla || docEdicao.id) : '';
            opcoes = opcoes.map(o => {
                const ja = naRede.get(k(o.valor));
                return (ja && k(o.valor) !== propria)
                    ? Object.assign({}, o, { desabilitado: true, motivo: tr('já na rede · %{papel}', { papel: ja.papel === 'coordenadora' ? tr('coordenadora') : tr('associada') }) })
                    : o;
            });
        }
        if (opcoes && opcoes.length) {
            const alvo = b.lista === 'instituicoes' ? 'sigla' : 'tema';
            campos = comOpcoes(campos, alvo, opcoes, { obrigatorio: true });
        }
        Object.keys(b.tipos || {}).forEach(nome => {
            let ops = b.tipos[nome];
            let extras = { obrigatorio: true };
            if (b.colecao === 'diagnostico' && nome === 'papel') {
                const coord = iesDaRede().find(i => String(i.papel || '').toLowerCase() === 'coordenadora');
                const propria = docEdicao && String(docEdicao.sigla || docEdicao.id) === (coord && coord.sigla);
                if (coord && !propria) {
                    ops = ops.map(o => (o.valor === 'coordenadora'
                        ? Object.assign({}, o, { desabilitado: true, motivo: tr('%{sigla} já é a coordenadora', { sigla: coord.sigla }) })
                        : o));
                    extras = Object.assign(extras, { ajuda: tr('A %{sigla} já é a coordenadora. Para trocar, edite a %{sigla} primeiro.', { sigla: coord.sigla }) });
                }
            }
            if (b.colecao === 'termos' && nome === 'tipo' && !docEdicao) {
                // Opção sem termo a cadastrar fica indisponível, com o motivo.
                const sit = situacaoTermos();
                const semAssociadaLivre = sit.associadas > 0 && sit.associadasLivres === 0;
                ops = ops.map(o => {
                    if (o.valor === 'adesao_coordenadora' && sit.coordComTermo) {
                        return Object.assign({}, o, { desabilitado: true, motivo: tr('a coordenadora já tem termo') });
                    }
                    if (o.valor === 'adesao_associada' && semAssociadaLivre) {
                        return Object.assign({}, o, { desabilitado: true, motivo: tr('todas as associadas já têm termo') });
                    }
                    if (o.valor === 'outorga_comite_gestor' && sit.outorgaCgComTermo) {
                        return Object.assign({}, o, { desabilitado: true, motivo: tr('a rede já tem termo de outorga do CG') });
                    }
                    return o;
                });
                if (sit.coordComTermo) {
                    extras = Object.assign(extras, {
                        ajuda: tr('A %{coord} (coordenadora) já tem termo cadastrado.', { coord: sit.coord || tr('coordenadora') }),
                    });
                } else if (semAssociadaLivre) {
                    extras = Object.assign(extras, { ajuda: tr('Todas as associadas já têm termo cadastrado.') });
                }
            }
            campos = comOpcoes(campos, nome, ops, extras);
        });
        if (b.colecao === 'termos') {
            if (docEdicao) {
                // Tipo e instituição não mudam depois de cadastrados: viram título e linha fixa.
                campos = campos.filter(c => c.nome !== 'tipo' && c.nome !== 'parte_id');
                if (docEdicao.tipo === 'outorga_comite_gestor') {
                    campos = comOpcoes(campos, 'data_envio_capes', null, { obrigatorio: true });
                } else {
                    campos = campos.filter(c => c.nome !== 'data_envio_capes');
                }
            } else {
                // IES só se aplica à adesão da associada (Anexo IX); quem já tem termo fica indisponível.
                const comTermo = situacaoTermos().siglasComTermo;
                const ops = opcoesIesDoTermo().map(o => (comTermo.has(o.valor)
                    ? Object.assign({}, o, {
                        label: o.label + tr(' · já tem termo'), desabilitado: true, motivo: tr('já tem termo'),
                    })
                    : o));
                campos = comOpcoes(campos, 'parte_id', ops, {
                    obrigatorio: true,
                    placeholder: tr('Selecione a instituição...'),
                    visivelQuando: { campo: 'tipo', valor: 'adesao_associada' },
                });
                campos = comOpcoes(campos, 'data_envio_capes', null, {
                    visivelQuando: { campo: 'tipo', valor: 'outorga_comite_gestor' },
                    obrigatorioQuando: { campo: 'tipo', valor: 'outorga_comite_gestor' },
                });
            }
        }
        campos = comoArquivo(campos, b);

        window.CGT_FORM.render(painel, {
            colecao: b.colecao,
            titulo: docEdicao ? tr('Editar %{item}', { item: b.acao || b.singular }) : tr('Cadastrar %{item}', { item: b.acao || b.singular }),
            id: docEdicao ? docEdicao.id : undefined,
            valores: docEdicao || undefined,
            campos: campos,
            chave: b.chave,
            fixos: escopo,
            derivar: derivarDoBloco(b, docEdicao),
            aberto: true,
            textoSalvar: docEdicao ? tr('Salvar alterações') : tr('Cadastrar %{item}', { item: b.acao || b.singular }),
            aoCancelar: function () {
                fecharModalCadastro(b.colecao);
            },
            aoSalvar: function () {
                estado.salvou = b.colecao;
                fecharModalCadastro(b.colecao);
                return recarregar();
            },
        });
        if (b.colecao === 'termos') ajustarModalTermo(painel, docEdicao);
        if (b.colecao === 'reunioes') ajustarModalAta(painel, docEdicao);
        return painel;
    }

    function temPrimeiraReuniao() {
        return (estado.dados.reunioes || []).some(r => r.primeira_reuniao);
    }

    // "Remover …" discreto à esquerda do rodapé (modal pequeno, edição).
    function adicionarRemover(form, texto, confirmacao, colecao, id) {
        const acoes = form.querySelector('.mb-acoes');
        if (!acoes || acoes.querySelector('.fc-remover')) return;
        const rem = document.createElement('button');
        rem.type = 'button';
        rem.className = 'fc-remover';
        rem.textContent = texto;
        rem.addEventListener('click', async () => {
            if (!window.confirm(confirmacao)) return;
            fecharModalCadastro(colecao);
            try {
                await excluirDocumento(colecao, id);
                await recarregar();
            } catch (err) {
                alert(err.message || tr('Erro ao remover.'));
            }
        });
        acoes.insertBefore(rem, acoes.firstChild);
    }

    // Modal da ata: datas lado a lado com uma dica só, aviso da 1ª reunião,
    // envio não pode ser antes da reunião e, na edição, "Remover ata".
    function ajustarModalAta(painel, doc) {
        const form = painel.querySelector('form');
        const grade = form && form.querySelector('.fc-grade');
        if (!grade) return;
        const lData = grade.querySelector('label[data-campo="data"]');
        const lEnvio = grade.querySelector('label[data-campo="data_envio_capes"]');
        if (lData && lEnvio && !grade.querySelector('.fc-duas-col')) {
            const bloco = document.createElement('div');
            bloco.className = 'fc-par-bloco';
            bloco.innerHTML = '<div class="fc-duas-col"></div>'
                + '<small class="fc-ajuda">' + esc(tr('Sem envio informado, vale a data da reunião.')) + '</small>'
                + '<span class="fc-erro-inline" role="alert" hidden></span>';
            lData.insertAdjacentElement('beforebegin', bloco);
            bloco.firstChild.appendChild(lData);
            bloco.firstChild.appendChild(lEnvio);
            const erro = bloco.querySelector('.fc-erro-inline');
            const inData = lData.querySelector('.fc-data-campo') || form.elements.data;
            const inEnvio = lEnvio.querySelector('.fc-data-campo') || form.elements.data_envio_capes;
            const wrapEnvio = lEnvio.querySelector('.fc-data-wrap') || inEnvio;
            const iso = (el) => {
                const m = String((el && el.value) || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
                return m ? m[3] + '-' + m[2] + '-' + m[1] : '';
            };
            const limpar = () => { erro.hidden = true; if (wrapEnvio) wrapEnvio.classList.remove('fc-invalido'); };
            [inData, inEnvio].forEach(i => { if (i) i.addEventListener('input', limpar); });
            // Captura: roda antes do envio do form-cadastro e o interrompe.
            form.addEventListener('submit', (ev) => {
                const d = iso(inData);
                const e = iso(inEnvio);
                if (d && e && e < d) {
                    ev.preventDefault();
                    ev.stopImmediatePropagation();
                    erro.textContent = tr('O envio não pode ser antes da reunião.');
                    erro.hidden = false;
                    if (wrapEnvio) wrapEnvio.classList.add('fc-invalido');
                    if (inEnvio) inEnvio.focus();
                }
            }, true);
        }
        if (!doc && !temPrimeiraReuniao() && !grade.querySelector('.fc-aviso')) {
            const av = document.createElement('div');
            av.className = 'fc-aviso';
            av.innerHTML = '<p>' + tr('<strong>Primeira reunião do Comitê Gestor.</strong> A ata comprova o início das atividades da rede (Edital 13/2025, item 25.3) e registra a entrega do marco dos 60 dias.') + '</p>';
            grade.insertBefore(av, grade.firstChild);
        }
        if (doc) {
            const dataFmt = doc.data ? (window.CGT.fmtData ? window.CGT.fmtData(doc.data) : doc.data) : '';
            adicionarRemover(form, tr('Remover ata'),
                tr('Deseja realmente remover a ata da reunião de "%{data}"?', { data: dataFmt }), 'reunioes', doc.id);
        }
    }

    // Modal do termo: linha fixa "Instituição" (a coordenadora não se escolhe; na edição,
    // a instituição do termo) e, na edição, "Remover termo" discreto no rodapé.
    function ajustarModalTermo(painel, doc) {
        const form = painel.querySelector('form');
        const grade = form && form.querySelector('.fc-grade');
        if (!grade) return;
        const nomes = {};
        iesDaRede().forEach(i => { nomes[i.sigla] = i.nome; });
        const linha = document.createElement('div');
        linha.className = 'fc-fixo';
        const pintar = (sigla, compl) => {
            linha.innerHTML = '<span class="fc-rot">' + esc(tr('Instituição')) + '</span>'
                + '<span class="fc-fixo-valor"><strong>' + esc(sigla || '—') + '</strong>'
                + (compl ? ' <span>— ' + esc(compl) + '</span>' : '') + '</span>';
        };
        if (doc) {
            const sigla = doc.parte_id || doc.ies_parte || doc.ies || '';
            pintar(sigla, nomes[sigla] || '');
            grade.insertBefore(linha, grade.firstChild);
            const nome = (MAPA_TERMOS[doc.tipo] || tr('Termo')) + (sigla ? ' (' + sigla + ')' : '');
            adicionarRemover(form, tr('Remover termo'),
                tr('Deseja realmente remover o termo "%{nome}"?', { nome }), 'termos', doc.id);
            return;
        }
        const coord = siglaCoordenadora();
        const tipo = form.elements.tipo;
        const labelTipo = form.querySelector('label[data-campo="tipo"]');
        if (!coord || !tipo || !labelTipo) return;
        pintar(coord, nomes[coord] || tr('coordenadora da rede'));
        labelTipo.insertAdjacentElement('afterend', linha);
        const sincronizar = () => { linha.style.display = tipo.value === 'adesao_coordenadora' ? '' : 'none'; };
        tipo.addEventListener('change', sincronizar);
        sincronizar();
    }

    function abrirEdicaoBloco(sec, b, escopo, docId) {
        const doc = (estado.dados[b.colecao] || []).find(d => String(d.id) === String(docId));
        if (!doc) return;
        const modal = (sec && sec.querySelector('#cf-modal-' + b.colecao)) || document.getElementById('cf-modal-' + b.colecao);
        const painel = modal && (modal.querySelector('.cf-implant-form') || document.getElementById('cf-cad-' + b.colecao));
        if (!painel) return;
        montarCadastro(sec, b, escopo, painel, doc);
        window.CGT.abrirDialog(modal);
    }

    function alternarCadastro(sec, b, escopo, abrir) {
        const modal = (sec && sec.querySelector('#cf-modal-' + b.colecao)) || document.getElementById('cf-modal-' + b.colecao);
        if (!modal) return null;
        const painel = modal.querySelector('.cf-implant-form') || document.getElementById('cf-cad-' + b.colecao);
        if (!painel) return null;

        const estaAberto = modal.hasAttribute('open');
        if (abrir === undefined) {
            abrir = !estaAberto;
        }

        if (!abrir) {
            fecharModalCadastro(b.colecao);
            return null;
        }

        montarCadastro(sec, b, escopo, painel);
        window.CGT.abrirDialog(modal);

        return painel.querySelector('form');
    }

    // Ficha completa da IES abre na folha A4 do sistema (redes/cadastro.html?colecao=diagnostico).
    function irParaFichaIesA4(iesSigla) {
        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE || '';
        const p = new URLSearchParams();
        if (rede) p.set('rede', rede);
        p.set('colecao', 'diagnostico');
        if (iesSigla) p.set('id', String(iesSigla));
        p.set('modo', 'edicao');
        p.set('retorno', window.location.pathname);
        window.location.href = '/redes/cadastro.html?' + p.toString();
    }

    // Orçamento abre na folha A4 do sistema (redes/cadastro.html?colecao=orcamento).
    function irParaOrcamentoA4(modo, envIdx, linhaIdx, filtroGrupo) {
        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE || '';
        const p = new URLSearchParams();
        if (rede) p.set('rede', rede);
        p.set('colecao', 'orcamento');
        if (modo === 'edicao') p.set('modo', 'edicao');
        if (envIdx !== undefined && envIdx !== null && envIdx !== '') p.set('env', String(envIdx));
        if (linhaIdx !== undefined && linhaIdx !== null && linhaIdx !== '') p.set('linha', String(linhaIdx));
        if (filtroGrupo && typeof filtroGrupo === 'object') {
            if (filtroGrupo.nivel) p.set('nivel', filtroGrupo.nivel);
            if (filtroGrupo.ies) p.set('ies', filtroGrupo.ies);
            if (filtroGrupo.tema_id) p.set('tema_id', filtroGrupo.tema_id);
            else if (filtroGrupo.tema) p.set('tema', filtroGrupo.tema);
            if (filtroGrupo.exercicio) p.set('exercicio', String(filtroGrupo.exercicio));
            if (filtroGrupo.fonte) p.set('fonte', filtroGrupo.fonte);
            if (filtroGrupo.fonte_nome) p.set('fonte_nome', filtroGrupo.fonte_nome);
        }
        p.set('retorno', window.location.pathname + '?aba=2');
        window.location.href = '/redes/cadastro.html?' + p.toString();
    }

    // Reunião ou checkpoint abre na folha A4 do sistema (redes/cadastro.html?colecao=reunioes).
    function irParaReuniaoA4(reuniaoId) {
        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE || '';
        const p = new URLSearchParams();
        if (rede) p.set('rede', rede);
        p.set('colecao', 'reunioes');
        if (reuniaoId) p.set('id', String(reuniaoId));
        p.set('retorno', window.location.pathname + '?aba=3');
        window.location.href = '/redes/cadastro.html?' + p.toString();
    }

    function abrirPeloBotao(sec, b, escopo) {
        if (b.colecao === 'orcamento') {
            irParaOrcamentoA4('novo');
            return;
        }
        if (b.colecao === 'reunioes') {
            irParaReuniaoA4();
            return;
        }

        const form = alternarCadastro(sec, b, escopo, true);
        if (!form) return;
        const primeiro = form.querySelector('input:not([type="hidden"]):not([disabled]), select, textarea');
        if (primeiro) primeiro.focus({ preventScroll: true });
    }

    function preencherComSugestao(sec, b, escopo, chip) {
        const form = alternarCadastro(sec, b, escopo, true);
        if (!form) return;
        const sigla = String(chip.dataset.sigla || '');
        const sigNorm = s => chave(s).replace(/ /g, '');
        const alvoNorm = sigNorm(sigla);
        const coord = String((estado.rede && estado.rede.ies_coordenadora) || '');

        const selSigla = form.elements.sigla;
        if (selSigla) {
            if (selSigla.tagName === 'SELECT') {
                const ops = Array.from(selSigla.options || []);
                const achada = ops.find(o => o.value === sigla)
                    || ops.find(o => o.value && sigNorm(o.value) === alvoNorm);
                if (achada && !achada.disabled) {
                    selSigla.value = achada.value;
                }
            } else {
                selSigla.value = sigla;
            }
            selSigla.dispatchEvent(new Event('change', { bubbles: true }));
        }

        const selPapel = form.elements.papel;
        if (selPapel) {
            const papelAlvo = alvoNorm && alvoNorm === sigNorm(coord) ? 'coordenadora' : 'associada';
            const ops = selPapel.options ? Array.from(selPapel.options) : [];
            const achado = ops.find(o => o.value === papelAlvo);
            if (!achado || !achado.disabled) {
                selPapel.value = papelAlvo;
                selPapel.dispatchEvent(new Event('change', { bubbles: true }));
            }
        }

        const submit = form.querySelector('button[type="submit"]');
        if (submit) submit.focus();
    }

    async function excluirDocumento(colecao, docId) {
        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
        const token = localStorage.getItem('cgt_token');
        const r = encodeURIComponent(rede);
        const idEnc = encodeURIComponent(docId);
        let url = `/api/${r}/${encodeURIComponent(colecao)}/${idEnc}`;
        if (colecao === 'diagnostico') url = `/api/diagnostico/${r}/ies/${idEnc}`;
        else if (colecao === 'temas') url = `/api/planejamento/${r}/temas/${idEnc}`;
        const res = await fetch(url, {
            method: 'DELETE',
            headers: token ? { 'Authorization': `Bearer ${token}` } : {},
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error((typeof err.detail === 'string' && err.detail) || tr('Falha ao remover registro.'));
        }
        return await res.json();
    }

    function idDaChave(v) {
        return String(v == null ? '' : v)
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .toUpperCase().trim()
            .replace(/[^A-Z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
    }

    async function removerIesDireto(iesId, iesSigla) {
        const conf = window.confirm(tr('Deseja realmente remover a instituição "%{sigla}" da rede?', { sigla: iesSigla }));
        if (!conf) return;
        try {
            await excluirDocumento('diagnostico', iesId);
            await recarregar();
        } catch (err) {
            alert(err.message || tr('Erro ao remover instituição.'));
        }
    }

    // Casca do modal pequeno padrão (mesma do cadastro): cabeçalho branco,
    // campos em uma coluna, rodapé com "Remover" discreto à esquerda.
    function cascaModalPadrao(o) {
        return ''
            + '<div class="cf-modal-caixa mb-modal-caixa">'
              + '<div class="cf-modal-header mb-modal-header">'
                + '<div><h3>' + esc(o.titulo) + '</h3>'
                + (o.subt ? '<span class="cf-modal-subt mb-modal-subt">' + esc(o.subt) + '</span>' : '') + '</div>'
                + '<button type="button" class="cf-modal-fechar mb-modal-fechar" data-modal-fechar aria-label="' + esc(tr('Fechar')) + '">'
                  + '<i class="fi fi-rr-cross" aria-hidden="true"></i></button>'
              + '</div>'
              + '<div class="cf-modal-body mb-modal-body">'
                + '<form class="mb-form fc-form fc-modal-padrao" novalidate>'
                  + '<div class="fc-grade">' + o.corpo + '</div>'
                  + '<div class="mb-acoes fc-rodape">'
                    + (o.remover ? '<button type="button" class="fc-remover" data-modal-remover>' + esc(o.remover) + '</button>' : '')
                    + '<span class="mb-status" role="status" aria-live="polite"></span>'
                    + '<button type="button" class="mb-btn mb-btn-secundario" data-modal-fechar>' + esc(tr('Cancelar')) + '</button>'
                    + '<button type="submit" class="mb-btn mb-btn-primario">' + esc(tr('Salvar alterações')) + '</button>'
                  + '</div>'
                + '</form>'
              + '</div>'
            + '</div>';
    }

    function abrirModalEditarIes(iesId) {
        const doc = (estado.dados.diagnostico || []).find(d => String(d.id || d.sigla) === String(iesId));
        if (!doc) return;

        let modal = document.getElementById('cf-modal-ies');
        if (!modal) {
            modal = document.createElement('dialog');
            modal.className = 'cf-modal';
            modal.id = 'cf-modal-ies';
            document.body.appendChild(modal);
        }

        const porSigla = {};
        (estado.instituicoes || []).forEach(i => { porSigla[i.sigla] = i.nome; });
        const sigla = doc.sigla || doc.id;
        const nomeCompleto = doc.nome_completo || porSigla[sigla] || '';
        const papelAtual = doc.papel || 'associada';

        const coordOutra = iesDaRede().find(i => String(i.papel || '').toLowerCase() === 'coordenadora'
            && String(i.sigla) !== String(sigla));
        modal.className = 'cf-modal mb-modal';
        modal.innerHTML = cascaModalPadrao({
            titulo: tr('Editar instituição'),
            subt: sigla + (nomeCompleto ? ' — ' + nomeCompleto : ''),
            remover: tr('Remover da rede'),
            corpo: ''
                + '<label data-campo="papel"><span class="fc-rot">' + esc(tr('Papel na rede')) + '</span>'
                  + '<select name="papel" required>'
                    + '<option value="associada"' + (papelAtual !== 'coordenadora' ? ' selected' : '') + '>' + esc(tr('Associada')) + '</option>'
                    + '<option value="coordenadora"' + (papelAtual === 'coordenadora' ? ' selected' : '')
                      + (coordOutra ? ' disabled data-motivo="' + esc(tr('%{sigla} já é a coordenadora', { sigla: coordOutra.sigla })) + '"' : '') + '>' + esc(tr('Coordenadora')) + '</option>'
                  + '</select>'
                  + (coordOutra ? '<small class="fc-ajuda">' + esc(tr('A %{sigla} já é a coordenadora. Para trocar, edite a %{sigla} primeiro.', { sigla: coordOutra.sigla })) + '</small>' : '')
                + '</label>',
        });

        const form = modal.querySelector('form');
        const st = modal.querySelector('.mb-status');
        const fecharBtns = modal.querySelectorAll('[data-modal-fechar]');
        fecharBtns.forEach(b => b.addEventListener('click', () => modal.close()));

        modal.addEventListener('click', (ev) => {
            if (ev.target === modal) modal.close();
        });

        const btnRemover = modal.querySelector('[data-modal-remover]');
        if (btnRemover) {
            btnRemover.addEventListener('click', async () => {
                const conf = window.confirm(tr('Deseja realmente remover a instituição "%{sigla}" da rede?', { sigla }));
                if (!conf) return;
                try {
                    st.textContent = tr('Removendo…');
                    st.className = 'mb-status';
                    await excluirDocumento('diagnostico', doc.sigla || doc.ies || doc.id);
                    modal.close();
                    await recarregar();
                } catch (err) {
                    st.textContent = err.message || tr('Erro ao remover instituição.');
                    st.className = 'mb-status mb-erro';
                }
            });
        }

        form.addEventListener('submit', async (ev) => {
            ev.preventDefault();
            const novoPapel = form.papel.value;
            st.textContent = tr('Salvando…');
            st.className = 'mb-status';
            try {
                const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
                const token = localStorage.getItem('cgt_token');
                const targetId = doc.sigla || doc.ies || doc.id;
                const res = await fetch(`/api/diagnostico/${encodeURIComponent(rede)}/ies/${encodeURIComponent(targetId)}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
                    },
                    body: JSON.stringify({ papel: novoPapel }),
                });
                if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    throw new Error(err.detail || tr('Falha ao atualizar instituição.'));
                }
                modal.close();
                await recarregar();
            } catch (err) {
                st.textContent = err.message || tr('Erro ao salvar alterações.');
                st.className = 'mb-status mb-erro';
            }
        });

        if (window.CGT_FORM && window.CGT_FORM.enriquecerControles) window.CGT_FORM.enriquecerControles(form);
        window.CGT.abrirDialog(modal);
    }

    function contagemPpgs(campo) {
        const mapa = {};
        (Array.isArray(estado.temaPpgs) ? estado.temaPpgs : []).forEach(p => {
            const k = String(p[campo] || '').trim();
            if (!k) return;
            (mapa[k] = mapa[k] || new Set()).add(String(p.codigo_ppg || p.id || p.nome_ppg));
        });
        const out = {};
        Object.keys(mapa).forEach(k => { out[k] = mapa[k].size; });
        return out;
    }

    function botaoContagemPpg(n, campo, valor, rotulo) {
        if (!n) return '<span class="cf-ppg-cont cf-ppg-cont--zero">0</span>';
        return '<button type="button" class="cf-ppg-cont" data-cf-ppg-filtro="' + esc(campo) + '"'
            + ' data-cf-ppg-valor="' + esc(valor) + '"'
            + ' title="' + esc(tr('Ver os PPGs de %{rotulo}', { rotulo })) + '">' + n + '</button>';
    }

    function filtrarPpgsPor(campo, valor) {
        estado.ppgFiltro = { ies: '', tema: '', nota: '', pagina: 1 };
        estado.ppgFiltro[campo] = valor;
        renderImplantacao();
        const alvo = document.getElementById('cf-tema-ppgs-secao');
        if (alvo) alvo.scrollIntoView({ behavior: suavidade(), block: 'start' });
    }

    document.addEventListener('click', function (ev) {
        const b = ev.target.closest && ev.target.closest('[data-cf-ppg-filtro]');
        if (!b) return;
        ev.preventDefault();
        ev.stopPropagation();
        filtrarPpgsPor(b.getAttribute('data-cf-ppg-filtro'), b.getAttribute('data-cf-ppg-valor') || '');
    }, true);

    function renderListaIesHTML(itens) {
        if (!itens || !itens.length) return '';

        const porSigla = {};
        (estado.instituicoes || []).forEach(i => { porSigla[i.sigla] = i.nome; });

        return ''
            + '<div class="tb-wrap mt-2 cf-ies-tabela-wrap">'
              + '<table class="tb-tabela cf-ies-tabela">'
                + '<thead class="sr-only"><tr>'
                  + '<th>' + esc(tr('Instituição')) + '</th>'
                  + '<th>' + esc(tr('Papel na rede')) + '</th>'
                  + '<th class="tb-num">' + esc(tr('PPGs vinculados')) + '</th>'
                  + '<th class="tb-col-acao" aria-label="' + esc(tr('Ações')) + '"></th>'
                + '</tr></thead>'
                + '<tbody>'
                  + itens.slice().sort((a, b) => {
                      const ca = String(a.papel).toLowerCase() === 'coordenadora' ? 0 : 1;
                      const cb = String(b.papel).toLowerCase() === 'coordenadora' ? 0 : 1;
                      return ca - cb || String(a.sigla || a.id).localeCompare(String(b.sigla || b.id));
                  }).map(i => {
                      const sigla = esc(i.sigla || i.id);
                      const docId = esc(i.id || i.sigla);
                      const nomeCompleto = esc(i.nome_completo || porSigla[i.sigla] || '');
                      const ehCoord = String(i.papel).toLowerCase() === 'coordenadora';
                      const badgePapel = ehCoord
                          ? '<span class="cf-papel cf-papel--coord">' + esc(tr('Coordenadora')) + '</span>'
                          : '<span class="cf-papel">' + esc(tr('Associada')) + '</span>';
                      const nPpg = contagemPpgs('ies')[String(i.sigla || i.id)] || 0;

                      return '<tr class="cf-ies-linha" data-ies-linha="' + docId + '">'
                          + '<td>'
                            + '<span class="cf-ies-texto">'
                              + '<strong class="cf-ies-sigla">' + sigla + '</strong>'
                              + (nomeCompleto ? ' <span class="cf-ies-nome">— ' + nomeCompleto + '</span>' : '')
                            + '</span>'
                          + '</td>'
                          + '<td class="cf-col-papel">' + badgePapel + '</td>'
                          + '<td class="tb-num cf-col-ppgs">' + botaoContagemPpg(nPpg, 'ies', String(i.sigla || i.id), i.sigla || i.id) + '</td>'
                          + '<td class="tb-col-acao">'
                            + '<div class="tb-dropdown-wrap">'
                              + '<button type="button" class="tb-dropdown-btn" data-tb-dropdown-trigger aria-haspopup="true" aria-expanded="false" title="' + esc(tr('Opções')) + '">'
                                + '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="3" r="1.6"/><circle cx="8" cy="8" r="1.6"/><circle cx="8" cy="13" r="1.6"/></svg>'
                              + '</button>'
                              + '<div class="tb-dropdown-menu" role="menu" hidden>'
                                + '<button type="button" class="tb-dropdown-item cf-btn-editar-ies" role="menuitem" data-ies-id="' + docId + '" data-ies-sigla="' + sigla + '">'
                                  + '<i class="fi fi-rr-edit" aria-hidden="true"></i> ' + esc(tr('Editar'))
                                + '</button>'
                                + '<button type="button" class="tb-dropdown-item cf-btn-ficha-ies" role="menuitem" data-ies-id="' + docId + '" data-ies-sigla="' + sigla + '">'
                                  + '<i class="fi fi-rr-document" aria-hidden="true"></i> ' + esc(tr('Ficha completa'))
                                + '</button>'
                                + '<button type="button" class="tb-dropdown-item tb-dropdown-item-danger cf-btn-remover-ies" role="menuitem" data-ies-id="' + docId + '" data-ies-sigla="' + sigla + '">'
                                  + '<i class="fi fi-rr-trash" aria-hidden="true"></i> ' + esc(tr('Remover'))
                                + '</button>'
                              + '</div>'
                            + '</div>'
                          + '</td>'
                        + '</tr>';
                  }).join('')
                + '</tbody>'
              + '</table>'
            + '</div>';
    }

    async function removerTemaDireto(temaId, temaNome) {
        const projetosVinculados = (estado.dados.projetos || []).filter(p => p.tema === temaNome);
        let msg = tr('Deseja realmente remover o tema "%{nome}" da rede?', { nome: temaNome });
        if (projetosVinculados.length > 0) {
            msg = tr('Atenção: existem %{n} projeto(s) vinculados a este tema. Ao removê-lo, esses projetos ficarão sem tema.\n\nDeseja realmente continuar e remover o tema "%{nome}"?', { n: projetosVinculados.length, nome: temaNome });
        }
        const conf = window.confirm(msg);
        if (!conf) return;
        try {
            await excluirDocumento('temas', temaId);
            await recarregar();
        } catch (err) {
            alert(err.message || tr('Erro ao remover tema.'));
        }
    }

    function abrirModalEditarTema(temaId) {
        const doc = (estado.dados.temas || []).find(d => String(d.id || idDaChave(d.nome) || d.nome) === String(temaId));
        if (!doc) return;

        let modal = document.getElementById('cf-modal-tema');
        if (!modal) {
            modal = document.createElement('dialog');
            modal.className = 'cf-modal';
            modal.id = 'cf-modal-tema';
            document.body.appendChild(modal);
        }

        const temaNome = doc.nome || doc.id || '';
        const temaCoord = doc.coordenador || doc.coordenador_id || '';
        const oldId = doc.id || idDaChave(doc.nome) || doc.nome;

        modal.className = 'cf-modal mb-modal';
        modal.innerHTML = cascaModalPadrao({
            titulo: tr('Editar tema estratégico'),
            subt: temaNome,
            remover: tr('Remover tema'),
            corpo: ''
                + '<label data-campo="nome"><span class="fc-rot">' + esc(tr('Nome do tema')) + '</span>'
                  + '<input type="text" name="nome" value="' + esc(temaNome) + '" required autocomplete="off">'
                  + '<small class="fc-ajuda">' + esc(tr('Ao renomear, as ações do plano passam para o novo nome.')) + '</small>'
                + '</label>'
                + '<label data-campo="coordenador"><span class="fc-rot">' + esc(tr('Coordenador do tema')) + '</span>'
                  + '<input type="text" name="coordenador" value="' + esc(temaCoord) + '" placeholder="' + esc(tr('Nome ou e-mail')) + '" autocomplete="off">'
                + '</label>',
        });

        const form = modal.querySelector('form');
        const st = modal.querySelector('.mb-status');
        const fecharBtns = modal.querySelectorAll('[data-modal-fechar]');
        fecharBtns.forEach(b => b.addEventListener('click', () => modal.close()));

        modal.addEventListener('click', (ev) => {
            if (ev.target === modal) modal.close();
        });

        const btnRemover = modal.querySelector('[data-modal-remover]');
        if (btnRemover) {
            btnRemover.addEventListener('click', async () => {
                const projetosVinculados = (estado.dados.projetos || []).filter(p => (p.tema_id && doc.id && String(p.tema_id) === String(doc.id)) || p.tema === doc.nome);
                let msg = tr('Deseja realmente remover o tema "%{nome}" da rede?', { nome: doc.nome });
                if (projetosVinculados.length > 0) {
                    msg = tr('Atenção: existem %{n} projeto(s) vinculados a este tema.\n\nDeseja continuar com a remoção do tema "%{nome}"?', { n: projetosVinculados.length, nome: doc.nome });
                }
                const conf = window.confirm(msg);
                if (!conf) return;
                try {
                    st.textContent = tr('Removendo…');
                    st.className = 'mb-status';
                    await excluirDocumento('temas', oldId);
                    modal.close();
                    await recarregar();
                } catch (err) {
                    st.textContent = err.message || tr('Erro ao remover tema.');
                    st.className = 'mb-status mb-erro';
                }
            });
        }

        form.addEventListener('submit', async (ev) => {
            ev.preventDefault();
            const novoNome = String(form.nome.value || '').trim();
            if (!novoNome) {
                st.textContent = tr('Informe o nome do tema.');
                st.className = 'mb-status mb-erro';
                return;
            }
            const novoChave = idDaChave(novoNome);
            const existente = (estado.dados.temas || []).find(d => {
                const mesmo = idDaChave(d.nome || '') === novoChave;
                return mesmo && String(d.id || d.nome) !== String(oldId);
            });
            if (existente) {
                st.textContent = tr('Já existe um tema cadastrado com este nome.');
                st.className = 'mb-status mb-erro';
                return;
            }

            st.textContent = tr('Salvando…');
            st.className = 'mb-status';
            try {
                const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
                const token = localStorage.getItem('cgt_token');
                const novoCoord = String((form.coordenador && form.coordenador.value) || '').trim();
                const payload = Object.assign({}, doc, {
                    nome: novoNome,
                    coordenador: novoCoord,
                    coordenador_id: novoCoord,
                    user_id: novoCoord,
                });
                const res = await fetch(`/api/planejamento/${encodeURIComponent(rede)}/temas/${encodeURIComponent(oldId)}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
                    },
                    body: JSON.stringify(payload),
                });
                if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    throw new Error(err.detail || tr('Falha ao salvar tema.'));
                }

                modal.close();
                await recarregar();
            } catch (err) {
                st.textContent = err.message || tr('Erro ao salvar alterações.');
                st.className = 'mb-status mb-erro';
            }
        });

        if (window.CGT_FORM && window.CGT_FORM.enriquecerControles) window.CGT_FORM.enriquecerControles(form);
        window.CGT.abrirDialog(modal);
        const inputNome = form.querySelector('input[name="nome"]');
        if (inputNome) {
            setTimeout(() => {
                inputNome.focus();
                inputNome.select();
            }, 50);
        }
    }

    function renderListaTemasHTML(itens, porque) {
        if (!itens || !itens.length) {
            return porque ? '<p class="cf-implant-vazio">' + esc(porque) + '</p>' : '';
        }

        return ''
            + '<div class="tb-wrap mt-2 cf-temas-tabela-wrap">'
              + '<table class="tb-tabela cf-temas-tabela">'
                + '<thead class="sr-only"><tr>'
                  + '<th>' + esc(tr('Tema estratégico')) + '</th>'
                  + '<th class="tb-num">' + esc(tr('PPGs vinculados')) + '</th>'
                  + '<th class="tb-col-acao" aria-label="' + esc(tr('Ações')) + '"></th>'
                + '</tr></thead>'
                + '<tbody>'
                  + itens.map(t => {
                      const nome = esc(t.nome || t.id || '');
                      const coord = t.coordenador || t.coordenador_id || '';
                      const docId = esc(t.id || idDaChave(t.nome) || t.nome);
                      return '<tr class="cf-temas-linha" data-tema-linha="' + docId + '">'
                          + '<td>'
                            + '<strong class="cf-tema-nome">' + nome + '</strong>'
                            + '<span class="cf-tema-coord">' + esc(coord ? tr('Coordenação: %{coord}', { coord }) : tr('Coordenação não informada')) + '</span>'
                          + '</td>'
                          + '<td class="tb-num cf-col-ppgs">' + botaoContagemPpg(contagemPpgs('tema_nome')[String(t.nome || '').trim()] || 0, 'tema', String(t.nome || '').trim(), t.nome || '') + '</td>'
                          + '<td class="tb-col-acao">'
                            + '<div class="tb-dropdown-wrap">'
                              + '<button type="button" class="tb-dropdown-btn" data-tb-dropdown-trigger aria-haspopup="true" aria-expanded="false" title="' + esc(tr('Opções')) + '">'
                                + '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="3" r="1.6"/><circle cx="8" cy="8" r="1.6"/><circle cx="8" cy="13" r="1.6"/></svg>'
                              + '</button>'
                              + '<div class="tb-dropdown-menu" role="menu" hidden>'
                                + '<button type="button" class="tb-dropdown-item cf-btn-editar-tema" role="menuitem" data-tema-id="' + docId + '" data-tema-nome="' + nome + '">'
                                  + '<i class="fi fi-rr-edit" aria-hidden="true"></i> ' + esc(tr('Editar'))
                                + '</button>'
                                + '<button type="button" class="tb-dropdown-item tb-dropdown-item-danger cf-btn-remover-tema" role="menuitem" data-tema-id="' + docId + '" data-tema-nome="' + nome + '">'
                                  + '<i class="fi fi-rr-trash" aria-hidden="true"></i> ' + esc(tr('Remover'))
                                + '</button>'
                              + '</div>'
                            + '</div>'
                          + '</td>'
                        + '</tr>';
                  }).join('')
                + '</tbody>'
              + '</table>'
            + '</div>';
    }

    function renderListaPlanosHTML(itens, porque) {
        if (!itens || !itens.length) {
            return porque ? '<p class="cf-implant-vazio">' + esc(porque) + '</p>' : '';
        }

        const total = itens.length;
        const pag = estado.planosPaginacao || (estado.planosPaginacao = { pagina: 1, acumulado: false });
        const totalPaginas = Math.max(1, Math.ceil(total / ORC_POR_PAGINA));
        if (pag.pagina > totalPaginas) pag.pagina = totalPaginas;
        if (pag.pagina < 1) pag.pagina = 1;

        const inicioIdx = pag.acumulado ? 0 : (pag.pagina - 1) * ORC_POR_PAGINA;
        const fimIdx = Math.min(
            pag.acumulado ? (pag.pagina * ORC_POR_PAGINA) : (inicioIdx + ORC_POR_PAGINA),
            total
        );
        const mostrados = itens.slice(inicioIdx, fimIdx);
        const numInicio = total === 0 ? 0 : (inicioIdx + 1);
        const numFim = fimIdx;

        const paginacaoHTML = window.CGT.paginacaoHTML({
            pagina: pag.pagina,
            porPagina: ORC_POR_PAGINA,
            total,
            inicioIdx,
            fimIdx,
            attr: 'data-planos-pag',
            unidade: tr('ações'),
            labelNav: tr('Paginação do plano de ação'),
            mostrarMais10: true,
            mais10Titulo: tr('Expandir lista e mostrar mais 10 ações'),
            mostrarRecolher: pag.acumulado && fimIdx > ORC_POR_PAGINA,
            recolherTitulo: tr('Recolher para as 10 primeiras ações'),
        });

        return ''
            + '<div class="tb-wrap cf-planos-tabela-wrap">'
              + '<table class="tb-tabela cf-planos-tabela">'
                + '<thead><tr>'
                  + '<th>' + esc(tr('Ação / Iniciativa')) + '</th>'
                  + '<th>' + esc(tr('Tema Estratégico')) + '</th>'
                  + '<th>' + esc(tr('Responsável')) + '</th>'
                  + '<th class="th-w-140">' + esc(tr('Status')) + '</th>'
                + '</tr></thead>'
                + '<tbody>'
                  + mostrados.map(p => {
                      const tit = esc(p.titulo || p.nome || tr('Ação da Rede'));
                      const tema = esc(p.tema_nome || p.tema || tr('Geral'));
                      const respNome = p.responsavel || p.ies || '—';
                      const resp = esc(p.responsavel_email && p.responsavel ? `${p.responsavel} (${p.responsavel_email})` : (p.responsavel_email || respNome));
                      const st = esc(p.status || 'em_planejamento');
                      return '<tr>'
                          + '<td><strong>' + tit + '</strong></td>'
                          + '<td><span class="tb-badge tb-neutro">' + tema + '</span></td>'
                          + '<td>' + resp + '</td>'
                          + '<td class="text-right"><span class="tb-badge tb-info">' + st + '</span></td>'
                        + '</tr>';
                  }).join('')
                + '</tbody>'
              + '</table>'
            + '</div>'
            + paginacaoHTML;
    }

    const MAPA_TERMOS = {
        adesao_coordenadora: tr('Adesão da coordenadora — Anexo VIII'),
        adesao_associada: tr('Adesão da associada — Anexo IX'),
    };

    function urlArquivoTermo(arq) {
        if (!arq) return '';
        const s = String(arq).trim();
        if (!s) return '';
        if (s.startsWith('http://') || s.startsWith('https://') || s.startsWith('/')) return s;
        return '/api/files/' + encodeURIComponent(s);
    }

    // id: "Falta o PDF" vira botão que abre o registro para anexar o arquivo.
    // tipo: 'termo' (padrão) ou 'reuniao' — usa o mesmo gatilho do "Editar" do menu.
    function arquivoHTML(url, id, tipo) {
        if (url) {
            return '<a class="cf-arq cf-arq--ok" href="' + esc(url) + '" target="_blank" rel="noopener"><span class="cf-dot" aria-hidden="true"></span>' + esc(tr('PDF')) + '</a>';
        }
        const falta = '<span class="cf-dot cf-dot--alerta" aria-hidden="true"></span>' + esc(tr('Falta o PDF'));
        if (!id) return '<span class="cf-arq cf-arq--falta">' + falta + '</span>';
        const ehAta = tipo === 'reuniao';
        return '<button type="button" class="cf-arq cf-arq--falta '
            + (ehAta ? 'cf-btn-editar-reuniao" data-reuniao-id="' : 'cf-btn-editar-termo" data-termo-id="')
            + esc(id) + '" title="' + esc(tr('Anexar o PDF assinado')) + '">' + falta + '</button>';
    }

    function renderListaTermosHTML(itens, porque) {
        if (!itens || !itens.length) {
            return porque ? '<p class="cf-implant-vazio">' + esc(porque) + '</p>' : '';
        }
        const nomes = {};
        (estado.dados.diagnostico || []).forEach(i => { nomes[i.sigla || i.id] = i.nome_completo || ''; });
        const ordenados = itens.slice().sort((a, b) => {
            const ca = String(a.tipo).indexOf('coordenadora') >= 0 ? 0 : 1;
            const cb = String(b.tipo).indexOf('coordenadora') >= 0 ? 0 : 1;
            return ca - cb
                || String(a.parte_id || a.ies || '').localeCompare(String(b.parte_id || b.ies || ''))
                || String(a.data_assinatura || '').localeCompare(String(b.data_assinatura || ''));
        });
        return '<div class="tb-wrap cf-termos-tabela-wrap">'
            + '<table class="tb-tabela cf-termos-tabela">'
              + '<thead><tr>'
                + '<th>' + esc(tr('Instituição')) + '</th>'
                + '<th class="th-w-260">' + esc(tr('Termo')) + '</th>'
                + '<th class="th-w-130">' + esc(tr('Assinatura')) + '</th>'
                + '<th class="th-w-130">' + esc(tr('Arquivo')) + '</th>'
                + '<th class="th-w-44" aria-label="' + esc(tr('Ações')) + '"></th>'
              + '</tr></thead>'
              + '<tbody>'
                + ordenados.map(function (t) {
                    const id = String(t.id || '');
                    const rotuloTipo = MAPA_TERMOS[t.tipo] || t.tipo || tr('Termo');
                    const partes = rotuloTipo.split(' — ');
                    const dataFmt = t.data_assinatura
                        ? (window.CGT.fmtData ? window.CGT.fmtData(t.data_assinatura) : t.data_assinatura)
                        : '—';
                    const url = urlArquivoTermo(t.arquivo_id || t.arquivo);
                    const sigla = t.parte_id || t.ies || '';
                    const nome = nomes[sigla] || '';
                    return '<tr>'
                        + '<td>' + (sigla
                            ? '<strong class="cf-ies-sigla">' + esc(sigla) + '</strong>'
                              + (nome ? ' <span class="cf-ies-nome">— ' + esc(nome) + '</span>' : '')
                            : '—') + '</td>'
                        + '<td>' + esc(partes[0]) + (partes[1] ? ' <span class="cf-sec">· ' + esc(partes[1]) + '</span>' : '') + '</td>'
                        + '<td>' + esc(dataFmt) + '</td>'
                        + '<td>' + arquivoHTML(url, id) + '</td>'
                        + '<td class="text-right">'
                          + '<div class="tb-dropdown-wrap">'
                            + '<button type="button" class="tb-dropdown-btn" data-tb-dropdown-trigger aria-haspopup="true" aria-expanded="false" title="' + esc(tr('Opções')) + '">'
                              + '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="3" r="1.6"/><circle cx="8" cy="8" r="1.6"/><circle cx="8" cy="13" r="1.6"/></svg>'
                            + '</button>'
                            + '<div class="tb-dropdown-menu" role="menu" hidden>'
                              + (url
                                  ? '<a class="tb-dropdown-item" href="' + esc(url) + '" target="_blank" rel="noopener" role="menuitem">'
                                    + '<i class="fi fi-rr-file-pdf" aria-hidden="true"></i> ' + esc(tr('Visualizar anexo'))
                                  + '</a>'
                                  : '')
                              + '<button type="button" class="tb-dropdown-item cf-btn-editar-termo" role="menuitem"'
                                + ' data-termo-id="' + esc(id) + '">'
                                + '<i class="fi fi-rr-pencil" aria-hidden="true"></i> ' + esc(url ? tr('Editar') : tr('Editar / anexar PDF'))
                              + '</button>'
                              + '<button type="button" class="tb-dropdown-item tb-dropdown-item-danger cf-btn-remover-termo" role="menuitem"'
                                + ' data-termo-id="' + esc(id) + '"'
                                + ' data-termo-nome="' + esc(rotuloTipo + (sigla ? ' (' + sigla + ')' : '')) + '">'
                                + '<i class="fi fi-rr-trash" aria-hidden="true"></i> ' + esc(tr('Remover'))
                              + '</button>'
                            + '</div>'
                          + '</div>'
                        + '</td>'
                      + '</tr>';
                }).join('')
              + '</tbody>'
            + '</table>'
          + '</div>';
    }

    async function removerTermoDireto(termoId, termoNome) {
        const conf = window.confirm(tr('Deseja realmente remover o termo "%{nome}"?', { nome: termoNome }));
        if (!conf) return;
        try {
            await excluirDocumento('termos', termoId);
            await recarregar();
        } catch (err) {
            alert(err.message || tr('Erro ao remover termo.'));
        }
    }

    const MAPA_INSTANCIAS_REUNIAO = {
        comite_gestor: tr('Comitê Gestor'),
        comite_administrativo: tr('Comitê Administrativo'),
        coordenacao_tema: tr('Coordenação de Tema'),
        assembleia_rede: tr('Assembleia da Rede'),
        outro: tr('Outra Instância'),
    };

    const MAPA_TIPOS_REUNIAO = {
        ordinaria: tr('Ordinária'),
        extraordinaria: tr('Extraordinária'),
        checkpoint_semestral: tr('Checkpoint Semestral'),
        checkpoint_trimestral_tema: tr('Checkpoint Trimestral'),
        comite_internacionalizacao: tr('Comitê de Internacionalização'),
    };

    function renderListaReunioesHTML(itens, porque) {
        if (!itens || !itens.length) {
            return porque ? '<p class="cf-implant-vazio">' + esc(porque) + '</p>' : '';
        }
        const hojeIso = new Date().toISOString().slice(0, 10);
        return '<div class="tb-wrap cf-reunioes-tabela-wrap">'
            + '<table class="tb-tabela cf-reunioes-tabela">'
              + '<thead><tr>'
                + '<th class="th-w-170">' + esc(tr('Data da reunião')) + '</th>'
                + '<th class="th-w-180">' + esc(tr('Tipo / Instância')) + '</th>'
                + '<th>' + esc(tr('Pauta / Deliberações')) + '</th>'
                + '<th class="th-w-130">' + esc(tr('Envio à CAPES')) + '</th>'
                + '<th class="th-w-130">' + esc(tr('Comprovantes')) + '</th>'
                + '<th class="th-w-44" aria-label="' + esc(tr('Ações')) + '"></th>'
              + '</tr></thead>'
              + '<tbody>'
                + itens.map(function (r) {
                    const id = String(r.id || '');
                    const dataFmt = window.CGT.fmtData ? window.CGT.fmtData(r.data) : (r.data || '—');
                    const envioFmt = r.data_envio_capes
                        ? (window.CGT.fmtData ? window.CGT.fmtData(r.data_envio_capes) : r.data_envio_capes)
                        : '—';
                    const pautaTxt = String(r.pauta || r.deliberacoes || '').trim();
                    const instTxt = MAPA_INSTANCIAS_REUNIAO[r.instancia] || r.instancia || tr('Comitê Gestor');
                    const tipoTxt = MAPA_TIPOS_REUNIAO[r.tipo_reuniao] || tr('Ordinária');
                    const periodoTxt = r.periodo_referencia ? ' · ' + r.periodo_referencia : '';
                    const temaTxt = r.tema_nome ? ' · ' + r.tema_nome : '';
                    const badgePrimeira = r.primeira_reuniao
                        ? '<span class="cf-sec cf-reuniao-badge">' + esc(tr('1ª reunião')) + '</span>'
                        : '';
                    const anexos = Array.isArray(r.anexos) ? r.anexos : [];
                    const url = urlArquivoTermo(r.arquivo_id || r.arquivo_ata || r.arquivo);
                    const semComprovante = !url && anexos.length === 0 && r.data && String(r.data).slice(0, 10) < hojeIso;
                    const badgeSemComp = semComprovante
                        ? ' <span class="tb-badge tb-aviso">' + esc(tr('Falta comprovante')) + '</span>'
                        : '';
                    const extraAnexos = anexos.length
                        ? '<div class="cf-sec">' + esc(tr('%{n} anexo(s) extra(s)', { n: anexos.length })) + '</div>'
                        : '';
                    const linkGrav = r.url_gravacao
                        ? '<div><a href="' + esc(r.url_gravacao) + '" target="_blank" rel="noopener">' + esc(tr('Gravação')) + '</a></div>'
                        : '';
                    return '<tr>'
                        + '<td class="cf-reuniao-data-celula">'
                          + '<div class="cf-reuniao-data-wrap">'
                            + '<strong class="cf-reuniao-data-txt">' + esc(dataFmt) + '</strong>'
                            + badgePrimeira + badgeSemComp
                          + '</div>'
                        + '</td>'
                        + '<td><div><strong>' + esc(tipoTxt + periodoTxt) + '</strong></div><div class="cf-sec">' + esc(instTxt + temaTxt) + '</div></td>'
                        + '<td>' + (pautaTxt ? esc(pautaTxt) : '<span class="cf-sec">' + esc(tr('Pauta não registrada')) + '</span>') + '</td>'
                        + '<td>' + (r.data_envio_capes ? esc(envioFmt) : '<span class="cf-sec">' + esc(tr('Não enviada')) + '</span>') + '</td>'
                        + '<td>' + arquivoHTML(url, id, 'reuniao') + extraAnexos + linkGrav + '</td>'
                        + '<td class="text-right">'
                          + '<div class="tb-dropdown-wrap">'
                            + '<button type="button" class="tb-dropdown-btn" data-tb-dropdown-trigger aria-haspopup="true" aria-expanded="false" title="' + esc(tr('Opções')) + '">'
                              + '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="3" r="1.6"/><circle cx="8" cy="8" r="1.6"/><circle cx="8" cy="13" r="1.6"/></svg>'
                            + '</button>'
                            + '<div class="tb-dropdown-menu" role="menu" hidden>'
                              + (url
                                  ? '<a class="tb-dropdown-item" href="' + esc(url) + '" target="_blank" rel="noopener" role="menuitem">'
                                    + '<i class="fi fi-rr-file-pdf" aria-hidden="true"></i> ' + esc(tr('Visualizar anexo'))
                                  + '</a>'
                                  : '')
                              + '<button type="button" class="tb-dropdown-item cf-btn-editar-reuniao" role="menuitem"'
                                + ' data-reuniao-id="' + esc(id) + '">'
                                + '<i class="fi fi-rr-pencil" aria-hidden="true"></i> ' + esc(tr('Editar'))
                              + '</button>'
                              + '<button type="button" class="tb-dropdown-item tb-dropdown-item-danger cf-btn-remover-reuniao" role="menuitem"'
                                + ' data-reuniao-id="' + esc(id) + '"'
                                + ' data-reuniao-data="' + esc(dataFmt) + '">'
                                + '<i class="fi fi-rr-trash" aria-hidden="true"></i> ' + esc(tr('Remover'))
                              + '</button>'
                            + '</div>'
                          + '</div>'
                        + '</td>'
                      + '</tr>';
                }).join('')
              + '</tbody>'
            + '</table>'
          + '</div>';
    }

    async function removerReuniaoDireto(reuniaoId, reuniaoData) {
        const conf = window.confirm(tr('Deseja realmente remover a ata da reunião de "%{data}"?', { data: reuniaoData }));
        if (!conf) return;
        try {
            await excluirDocumento('reunioes', reuniaoId);
            await recarregar();
        } catch (err) {
            alert(err.message || tr('Erro ao remover ata de reunião.'));
        }
    }

    const MAPA_RUBRICAS = {
        missoes_trabalho: tr('Missões de trabalho'),
        acoes_institucionais: tr('Ações institucionais'),
        manutencao_projetos: tr('Manutenção de projetos'),
        bolsas: tr('Bolsas'),
    };

    function labelDaAgencia(fonte, fonteNome) {
        const f = String(fonte || '').toLowerCase().trim();
        const fn = String(fonteNome || '').trim();
        if (f === 'capes') return 'CAPES';
        if (f === 'cnpq') return 'CNPq';
        if (f === 'fapeg' || (f === 'fap' && fn.toUpperCase() === 'FAPEG')) return 'FAPEG';
        if (f === 'fap') return fn ? ('FAP (' + fn + ')') : 'FAP';
        if (f === 'outra') return fn || tr('Outro');
        return fn || f.toUpperCase() || 'CAPES';
    }

    const ORC_POR_PAGINA = 10;

    function renderResumoOrcamentoHTML(itens) {
        const envelopes = envelopesDoBanco();
        if (!itens || !itens.length || !envelopes.length) {
            return '<p class="cf-implant-vazio">'
                + esc(tr('Nenhum orçamento cadastrado ainda. Use "+ Cadastrar orçamento" para informar recursos do Comitê Gestor (por IES) ou por Tema Estratégico.'))
                + '</p>';
        }

        const totalGeral = envelopes.reduce(function (acc, e) { return acc + e.total; }, 0);

        const menuGrupoHTML = function (idx, grupo) {
            const semExec = !(Number(grupo.executado) > 0);
            const tituloGrupo = grupo.nivel === 'tema'
                ? (grupo.tema || tr('Tema')) + (grupo.ies ? ' · ' + grupo.ies : '')
                : (grupo.ies || tr('Comitê Gestor'));
            return '<div class="tb-dropdown-wrap">'
                + '<button type="button" class="tb-dropdown-btn" data-tb-dropdown-trigger aria-haspopup="true" aria-expanded="false" title="' + esc(tr('Opções')) + '" aria-label="' + esc(tr('Ações de %{tit}', { tit: tituloGrupo })) + '">'
                  + '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="3" r="1.6"/><circle cx="8" cy="8" r="1.6"/><circle cx="8" cy="13" r="1.6"/></svg>'
                + '</button>'
                + '<div class="tb-dropdown-menu" role="menu" hidden>'
                  + '<button type="button" class="tb-dropdown-item" role="menuitem" data-orc-editar-detalhes data-orc-env="' + idx + '">'
                    + '<i class="fi fi-rr-pencil" aria-hidden="true"></i> ' + esc(tr('Editar orçamento'))
                  + '</button>'
                  + (semExec
                      ? '<button type="button" class="tb-dropdown-item tb-dropdown-item-danger" role="menuitem" data-orc-remover-grupo="' + idx + '">'
                        + '<i class="fi fi-rr-trash" aria-hidden="true"></i> ' + esc(tr('Remover alocação'))
                      + '</button>'
                      : '')
                + '</div>'
              + '</div>';
        };

        const gruposComIndice = envelopes.map(function (env, idx) {
            return { env: env, idx: idx };
        });
        const fmtCelValor = function (v) {
            const n = Number(v) || 0;
            return n > 0 ? window.CGT.fmtMoeda(n) : '<span class="cf-sec">—</span>';
        };

        const comiteGrupos = gruposComIndice.filter(function (x) { return x.env.nivel === 'comite_gestor'; });
        const temaGrupos = gruposComIndice.filter(function (x) { return x.env.nivel === 'tema'; });

        function renderSecaoNivelHTML(tituloSecao, listaGrupos, nivel) {
            if (!listaGrupos.length) return '';
            const ehTema = nivel === 'tema';
            const colAcaoLabel = ehTema ? tr('Manutenção de projetos') : tr('Ações institucionais');
            let subMissoes = 0;
            let subAcoes = 0;
            let subBolsas = 0;
            let subTotal = 0;

            const linhasHTML = listaGrupos.map(function (item) {
                const env = item.env;
                const idx = item.idx;
                const agNome = labelDaAgencia(env.fonte, env.fonte_nome);
                const porRub = {};
                env.linhas.forEach(function (l) {
                    const r = String(l.rubrica || '');
                    porRub[r] = (porRub[r] || 0) + (Number(l.valor) || 0);
                });
                const vMissoes = porRub.missoes_trabalho || 0;
                const vAcoes = ehTema
                    ? ((porRub.manutencao_projetos || 0) + (porRub.acoes_institucionais || 0))
                    : ((porRub.acoes_institucionais || 0) + (porRub.manutencao_projetos || 0));
                const vBolsas = porRub.bolsas || 0;
                const total = Number(env.total) || 0;

                subMissoes += vMissoes;
                subAcoes += vAcoes;
                subBolsas += vBolsas;
                subTotal += total;

                const nomePrincipal = ehTema
                    ? esc(env.tema || tr('Tema Estratégico')) + (env.ies ? ' <span class="cf-sec fw-400">· ' + esc(env.ies) + '</span>' : '')
                    : esc(env.ies || tr('Comitê Gestor'));

                return '<tr>'
                    + '<td><strong>' + nomePrincipal + '</strong></td>'
                    + '<td><span class="cf-sec">' + esc(agNome) + '</span></td>'
                    + '<td class="cf-orc-col-valor">' + fmtCelValor(vMissoes) + '</td>'
                    + '<td class="cf-orc-col-valor">' + fmtCelValor(vAcoes) + '</td>'
                    + '<td class="cf-orc-col-valor">' + fmtCelValor(vBolsas) + '</td>'
                    + '<td class="cf-orc-col-valor"><strong>' + window.CGT.fmtMoeda(total) + '</strong></td>'
                    + '<td class="cf-orc-col-acao text-right">' + menuGrupoHTML(idx, env) + '</td>'
                  + '</tr>';
            }).join('');

            return '<div class="cf-orc-nivel-bloco">'
                + '<div class="cf-orc-env-topo">'
                  + '<div class="cf-orc-env-tit">'
                    + '<strong>' + esc(tituloSecao) + '</strong>'
                  + '</div>'
                + '</div>'
                + '<div class="tb-wrap cf-orc-resumo-tabela-wrap">'
                  + '<table class="tb-tabela cf-orc-resumo-tabela">'
                    + '<thead><tr>'
                      + '<th>' + esc(ehTema ? tr('Tema Estratégico') : tr('IES')) + '</th>'
                      + '<th class="th-w-90">' + esc(tr('Agência')) + '</th>'
                      + '<th class="cf-orc-col-valor">' + esc(tr('Missões')) + '</th>'
                      + '<th class="cf-orc-col-valor">' + esc(colAcaoLabel) + '</th>'
                      + '<th class="cf-orc-col-valor">' + esc(tr('Bolsas')) + '</th>'
                      + '<th class="cf-orc-col-valor">' + esc(tr('Total')) + '</th>'
                      + '<th class="cf-orc-col-acao th-w-44" aria-label="' + esc(tr('Ações')) + '"></th>'
                    + '</tr></thead>'
                    + '<tbody>' + linhasHTML + '</tbody>'
                    + (listaGrupos.length > 1
                        ? '<tfoot><tr class="cf-orc-subtotal">'
                            + '<td colspan="2">' + esc(tr('Subtotal')) + '</td>'
                            + '<td class="cf-orc-col-valor">' + fmtCelValor(subMissoes) + '</td>'
                            + '<td class="cf-orc-col-valor">' + fmtCelValor(subAcoes) + '</td>'
                            + '<td class="cf-orc-col-valor">' + fmtCelValor(subBolsas) + '</td>'
                            + '<td class="cf-orc-col-valor">' + window.CGT.fmtMoeda(subTotal) + '</td>'
                            + '<td></td>'
                          + '</tr></tfoot>'
                        : '')
                  + '</table>'
                + '</div>'
              + '</div>';
        }

        const htmlComite = renderSecaoNivelHTML(
            tr('Recursos do Comitê Gestor (por IES)'),
            comiteGrupos,
            'comite_gestor'
        );
        const htmlTema = renderSecaoNivelHTML(
            tr('Recursos por Tema Estratégico'),
            temaGrupos,
            'tema'
        );

        const totalCard = '<div class="cf-orc-total-rede">'
            + '<span class="cf-orc-total-rede-rotulo">' + esc(tr('Total')) + '</span>'
            + '<strong class="cf-orc-total-rede-valor">' + window.CGT.fmtMoeda(totalGeral) + '</strong>'
          + '</div>';

        return htmlComite + htmlTema + totalCard;
    }

    function abrirEdicaoDetalhesOrcamento(sec, b, escopo, linhaIdx, envIdx) {
        const envs = envelopesDoBanco();
        const grupo = envs[Number(envIdx) || 0] || envs[0];
        irParaOrcamentoA4('edicao', envIdx || 0, linhaIdx, grupo ? {
            nivel: grupo.nivel,
            ies: grupo.ies,
            tema_id: grupo.tema_id,
            tema: grupo.tema,
            exercicio: grupo.exercicio,
            fonte: grupo.fonte,
            fonte_nome: grupo.fonte_nome,
        } : null);
    }

    async function removerGrupoOrcamento(envIdx) {
        const envs = envelopesDoBanco();
        const grupo = envs[Number(envIdx)];
        if (!grupo || !grupo.ids || !grupo.ids.length) return;
        const titulo = grupo.nivel === 'tema'
            ? (grupo.tema || tr('Tema')) + (grupo.ies ? ' (' + grupo.ies + ')' : '')
            : (grupo.ies || tr('Comitê Gestor'));
        if (!window.confirm(tr('Remover todas as rubricas de "%{titulo}" (%{ex})?', { titulo: titulo, ex: grupo.exercicio }))) return;
        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
        const token = localStorage.getItem('cgt_token');
        const headers = token ? { Authorization: 'Bearer ' + token } : {};
        for (const id of grupo.ids) {
            await fetch(`/api/orcamento/${encodeURIComponent(rede)}/${encodeURIComponent(id)}`, {
                method: 'DELETE',
                headers: headers,
            });
        }
        await recarregar();
    }

    function fecharMenusCf() {
        if (window.CGT && typeof window.CGT.fecharDropdowns === 'function') window.CGT.fecharDropdowns();
    }

    if (!window._cfGrupoToggleListener) {
        window._cfGrupoToggleListener = true;
        document.addEventListener('keydown', (ev) => {
            if ((ev.key === 'Enter' || ev.key === ' ') && ev.target && ev.target.closest && ev.target.closest('[data-cf-toggle-grupo]')) {
                const tg = ev.target.closest('[data-cf-toggle-grupo]');
                ev.preventDefault();
                tg.click();
            }
        });
    }

    function aoClicarNoBloco(sec, b, escopo, ev) {
        const btnToggleGrupo = ev.target.closest && ev.target.closest('[data-cf-toggle-grupo]');
        if (btnToggleGrupo) {
            ev.preventDefault();
            const slug = btnToggleGrupo.getAttribute('data-cf-toggle-grupo');
            const estaExpandido = btnToggleGrupo.getAttribute('aria-expanded') === 'true';
            const novoEstado = !estaExpandido;
            btnToggleGrupo.setAttribute('aria-expanded', novoEstado ? 'true' : 'false');
            btnToggleGrupo.classList.toggle('recolhido', !novoEstado);

            const tabela = btnToggleGrupo.closest('table');
            if (tabela) {
                const linhasGrupo = tabela.querySelectorAll('[data-cf-grupo-item="' + slug + '"]');
                linhasGrupo.forEach(function (tr) {
                    tr.classList.toggle('is-hidden', !novoEstado);
                });
            }
            return;
        }

        const btnOrcPag = ev.target.closest && ev.target.closest('[data-orc-pag]');
        if (btnOrcPag && !btnOrcPag.disabled) {
            ev.preventDefault();
            const acao = btnOrcPag.getAttribute('data-orc-pag');
            const envIdx = parseInt(btnOrcPag.getAttribute('data-orc-env') || '0', 10);
            if (!estado.orcPaginacao[envIdx]) {
                estado.orcPaginacao[envIdx] = { pagina: 1, acumulado: false };
            }
            const pag = estado.orcPaginacao[envIdx];
            if (acao === 'ant' && pag.pagina > 1) {
                pag.pagina--;
                pag.acumulado = false;
            } else if (acao === 'prox') {
                pag.pagina++;
                pag.acumulado = false;
            } else if (acao === 'mais10') {
                pag.pagina++;
                pag.acumulado = true;
            } else if (acao === 'recolher') {
                pag.pagina = 1;
                pag.acumulado = false;
            }
            const hostResumo = sec.querySelector('.cf-orc-resumo-host');
            if (hostResumo) {
                hostResumo.innerHTML = renderResumoOrcamentoHTML(estado.dados.orcamento || []);
            }
            return;
        }
        const btnPlanosPag = ev.target.closest && ev.target.closest('[data-planos-pag]');
        if (btnPlanosPag && !btnPlanosPag.disabled) {
            ev.preventDefault();
            const acao = btnPlanosPag.getAttribute('data-planos-pag');
            const pag = estado.planosPaginacao || (estado.planosPaginacao = { pagina: 1, acumulado: false });
            if (acao === 'ant' && pag.pagina > 1) {
                pag.pagina--;
                pag.acumulado = false;
            } else if (acao === 'prox') {
                pag.pagina++;
                pag.acumulado = false;
            } else if (acao === 'mais10') {
                pag.pagina++;
                pag.acumulado = true;
            } else if (acao === 'recolher') {
                pag.pagina = 1;
                pag.acumulado = false;
            }
            const hostPlanos = sec.querySelector('.cf-planos-resumo-host');
            if (hostPlanos) {
                hostPlanos.innerHTML = renderListaPlanosHTML(estado.dados.planos || [], b.porque);
            }
            return;
        }

        const btnEditarDetalhes = ev.target.closest && ev.target.closest('[data-orc-editar-detalhes], .cf-btn-editar-detalhes');
        if (btnEditarDetalhes) {
            ev.preventDefault();
            fecharMenusCf();
            abrirEdicaoDetalhesOrcamento(sec, b, escopo, btnEditarDetalhes.dataset.orcLinhaIdx, btnEditarDetalhes.dataset.orcEnv);
            return;
        }
        const btnRemoverGrupo = ev.target.closest && ev.target.closest('[data-orc-remover-grupo]');
        if (btnRemoverGrupo) {
            ev.preventDefault();
            fecharMenusCf();
            removerGrupoOrcamento(btnRemoverGrupo.dataset.orcRemoverGrupo);
            return;
        }
        const btnEditar = ev.target.closest && ev.target.closest('.cf-btn-editar-ies');
        if (btnEditar) {
            ev.preventDefault();
            fecharMenusCf();
            abrirModalEditarIes(btnEditar.dataset.iesId);
            return;
        }
        const btnFicha = ev.target.closest && ev.target.closest('.cf-btn-ficha-ies');
        if (btnFicha) {
            ev.preventDefault();
            fecharMenusCf();
            irParaFichaIesA4(btnFicha.dataset.iesSigla || btnFicha.dataset.iesId);
            return;
        }
        const btnRemover = ev.target.closest && ev.target.closest('.cf-btn-remover-ies');
        if (btnRemover) {
            ev.preventDefault();
            fecharMenusCf();
            removerIesDireto(btnRemover.dataset.iesId, btnRemover.dataset.iesSigla);
            return;
        }
        const btnEditarTema = ev.target.closest && ev.target.closest('.cf-btn-editar-tema');
        if (btnEditarTema) {
            ev.preventDefault();
            fecharMenusCf();
            abrirModalEditarTema(btnEditarTema.dataset.temaId);
            return;
        }
        const btnRemoverTema = ev.target.closest && ev.target.closest('.cf-btn-remover-tema');
        if (btnRemoverTema) {
            ev.preventDefault();
            fecharMenusCf();
            removerTemaDireto(btnRemoverTema.dataset.temaId, btnRemoverTema.dataset.temaNome);
            return;
        }
        const btnEditarTermo = ev.target.closest && ev.target.closest('.cf-btn-editar-termo');
        if (btnEditarTermo) {
            ev.preventDefault();
            fecharMenusCf();
            abrirEdicaoBloco(sec, b, escopo, btnEditarTermo.dataset.termoId);
            return;
        }
        const btnRemoverTermo = ev.target.closest && ev.target.closest('.cf-btn-remover-termo');
        if (btnRemoverTermo) {
            ev.preventDefault();
            fecharMenusCf();
            removerTermoDireto(btnRemoverTermo.dataset.termoId, btnRemoverTermo.dataset.termoNome);
            return;
        }
        const btnEditarReuniao = ev.target.closest && ev.target.closest('.cf-btn-editar-reuniao');
        if (btnEditarReuniao) {
            ev.preventDefault();
            fecharMenusCf();
            irParaReuniaoA4(btnEditarReuniao.dataset.reuniaoId);
            return;
        }
        const btnRemoverReuniao = ev.target.closest && ev.target.closest('.cf-btn-remover-reuniao');
        if (btnRemoverReuniao) {
            ev.preventDefault();
            fecharMenusCf();
            removerReuniaoDireto(btnRemoverReuniao.dataset.reuniaoId, btnRemoverReuniao.dataset.reuniaoData);
            return;
        }

        const alvo = ev.target.closest
            && ev.target.closest('[data-cadastro], .cf-sug-add');
        if (!alvo || !sec.contains(alvo)) return;
        if (alvo.classList.contains('cf-sug-add')) {
            preencherComSugestao(sec, b, escopo, alvo);
        } else {
            abrirPeloBotao(sec, b, escopo);
        }
    }

    function atualizarBannerSinteticoEAbas() {
        window.CGT.integrarAbasTopbar('cf-tabs-nav');
        const kpiVig = document.getElementById('cf-kpi-vigencia');
        const kpiOrc = document.getElementById('cf-kpi-orcamento');
        const kpiIes = document.getElementById('cf-kpi-ies');
        const kpiTem = document.getElementById('cf-kpi-temas');

        const v = vigenciaEfetiva();
        if (kpiVig) {
            if (v.inicio && v.fim) {
                kpiVig.textContent = tr('%{ini} a %{fim}', { ini: mesBR(v.inicio), fim: mesBR(v.fim) });
            } else if (v.inicio) {
                kpiVig.textContent = tr('A partir de %{ini}', { ini: mesBR(v.inicio) });
            } else {
                kpiVig.textContent = tr('Não informada');
            }
        }

        const orcItens = estado.dados.orcamento || [];
        const somaOrc = orcItens.reduce((acc, l) => acc + (Number(l.aprovado) || Number(l.valor) || 0), 0);
        if (kpiOrc) {
            kpiOrc.textContent = somaOrc > 0
                ? window.CGT.fmtMoeda(somaOrc)
                : 'R$ 0,00';
        }

        const iesItens = estado.dados.diagnostico || [];
        if (kpiIes) {
            kpiIes.textContent = iesItens.length === 1 ? tr('1 instituição') : tr('%{n} instituições', { n: iesItens.length });
        }

        const temasItens = estado.dados.temas || [];
        if (kpiTem) {
            kpiTem.textContent = temasItens.length === 1 ? tr('1 tema') : tr('%{n} temas', { n: temasItens.length });
        }

        const count0 = document.getElementById('cf-tab-count-0');
        const count1 = document.getElementById('cf-tab-count-1');
        const count2 = document.getElementById('cf-tab-count-2');
        if (count0) count0.textContent = tr('%{ies} IES · %{temas} Temas', { ies: iesItens.length, temas: temasItens.length });
        if (count1) count1.textContent = orcItens.length === 1 ? tr('1 Linha') : tr('%{n} Linhas', { n: orcItens.length });
        if (count2) count2.textContent = tr('Governança e Comitês');

        const nav = document.getElementById('cf-tabs-nav');
        if (nav) {
            window.CGT.ativarAba({ nav, indice: estado.abaAtiva, attr: 'data-cf-tab', rovingTabindex: false });
            const ativoBtn = nav.querySelector('.ioc-tab-btn.active');
            if (ativoBtn) document.title = tr('%{aba} · Estrutura da Rede · CAPES Global', { aba: ativoBtn.textContent.trim() });

            ligarAbasEstrutura(nav);
        }
    }

    // Liga os cliques das abas. Chamado em iniciar() antes de qualquer await: a nav vai
    // para a topbar (visível) antes dos dados, então o clique não pode depender deles.
    function ligarAbasEstrutura(nav) {
        if (!nav || nav._ligado) return;
        nav._ligado = true;
        nav.querySelectorAll('.ioc-tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const tabIdx = Number(btn.getAttribute('data-cf-tab') || 0);
                if (estado.abaAtiva === tabIdx) return;
                estado.abaAtiva = tabIdx;
                try {
                    const url = new URL(window.location.href);
                    url.searchParams.set('aba', String(tabIdx + 1));
                    window.history.replaceState(null, '', url);
                } catch (_) { /* sem URL API: segue sem persistir */ }
                window.CGT.ativarAba({ nav, indice: tabIdx, attr: 'data-cf-tab', rovingTabindex: false });
                // Antes de os dados chegarem, o 1º render já usa estado.abaAtiva.
                if (!estado.abasProntas) return;
                atualizarBannerSinteticoEAbas();
                renderVigencia();
                renderImplantacao();
            });
        });
    }

    // HTML estático de #cf-tab-pane-2 (estrutura/index.html), capturado antes da 1ª limpeza.
    let TEMPLATE_PANE_GOVERNANCA = null;

    function renderImplantacao() {
        const host = document.getElementById('cf-implantacao');
        if (!host || !window.CGT_FORM || !window.CGT_CAMPOS_DE) return;
        host.innerHTML = '';
        if (!montaARede()) return;

        const pane0 = document.getElementById('cf-tab-pane-0');
        const pane1 = document.getElementById('cf-tab-pane-1');
        const pane2 = document.getElementById('cf-tab-pane-2');

        const panes = [
            { el: pane0, display: 'grid' },
            { el: pane1, display: 'flex' },
            { el: pane2, display: 'flex' }
        ];

        if (pane2 && TEMPLATE_PANE_GOVERNANCA === null) {
            TEMPLATE_PANE_GOVERNANCA = pane2.innerHTML;
        }

        panes.forEach((p, idx) => {
            if (!p.el) return;
            const ativo = (idx === estado.abaAtiva);
            p.el.classList.toggle('active', ativo);
            if (ativo) {
                p.el.innerHTML = '';
                p.el.removeAttribute('hidden');
                p.el.style.display = p.display;
            } else {
                p.el.setAttribute('hidden', '');
                p.el.style.display = 'none';
                p.el.innerHTML = '';
            }
        });

        if (estado.abaAtiva === 2 && pane2) {
            // Restaura o HTML estático da aba (termos/reuniões, paridade, composição regional,
            // janelas de indicação e membros), apagado acima ao limpar o pane.
            pane2.innerHTML = TEMPLATE_PANE_GOVERNANCA;
        }

        const paneInst = document.getElementById('cf-pane-inst-termos-reunioes');

        for (const b of IMPLANTACAO) {
            if (b.colecao === 'planos') continue;

            if (abaDaColecao(b.colecao) !== estado.abaAtiva) continue;

            const escopo = window.CGT.escopoDeEscrita(b.colecao, estado.sessao);
            if (!escopo) continue;

            const itens = estado.dados[b.colecao] || [];

            const antes = (b.depende && !(estado.dados[b.depende] || []).length)
                ? IMPLANTACAO.find(function (x) { return x.colecao === b.depende; })
                : null;
            const idPainel = 'cf-cad-' + b.colecao;

            const meta = metaModalCadastro(b);
            const sec = document.createElement('section');
            sec.className = 'tl-secao tl-card';
            sec.innerHTML = '<div class="tb-cab"><div class="tb-cab-tit">'
                + '<h3>' + esc(b.titulo) + '</h3>'
                + '</div><div class="tb-cab-acoes">'

                  + ((antes || (b.colecao === 'termos' && situacaoTermos().completo)) ? ''
                     : (b.colecao === 'diagnostico' || b.colecao === 'temas')
                        ? '<button type="button" class="cf-btn-icone"'
                          + ' data-cadastro aria-haspopup="dialog" aria-label="' + esc(tr('Cadastrar %{item}', { item: b.acao || b.singular })) + '"'
                          + ' title="' + esc(tr('Cadastrar %{item}', { item: b.acao || b.singular })) + '">'
                          + '<i class="fi fi-rr-plus" aria-hidden="true"></i>'
                          + '</button>'
                        : '<button type="button" class="tb-btn tb-btn-cadastro"'
                          + ' data-cadastro' + (b.colecao === 'orcamento' || b.colecao === 'reunioes' ? '' : ' aria-haspopup="dialog"') + '>'
                          + '<i class="fi fi-rr-plus-small" aria-hidden="true"></i> ' + esc(tr('Cadastrar %{item}', { item: b.acao || b.singular }))
                          + '</button>')
                  + (b.completa
                     ? (b.colecao === 'orcamento'
                        ? '<a class="cf-link-discreto" href="' + esc(b.completa.href)
                          + '">' + esc(tr('Abrir em %{onde}', { onde: b.completa.onde })) + ' <span aria-hidden="true">→</span></a>'
                        : '<a class="cf-link-discreto" href="' + esc(b.completa.href)
                          + '" title="' + esc(tr('Completar em %{onde}', { onde: b.completa.onde })) + '">' + esc(b.completa.onde) + ' <span aria-hidden="true">→</span></a>')
                     : '')
                + '</div></div>'
                + (estado.salvou === b.colecao
                    ? '<div class="mb-status mb-ok mb-status--banner fw-600">'
                      + '<i class="fi fi-rr-check-circle" aria-hidden="true"></i> ' + esc(tr('Salvo com sucesso.'))
                      + '</div>'
                    : '')
                + (b.colecao === 'diagnostico'
                    ? renderListaIesHTML(itens)
                    : (b.colecao === 'temas'
                        ? renderListaTemasHTML(itens, b.porque)
                        : (b.colecao === 'orcamento'
                            ? '<div class="cf-orc-resumo-host">' + renderResumoOrcamentoHTML(itens) + '</div>'
                            : (b.colecao === 'planos'
                                ? '<div class="cf-planos-resumo-host">' + renderListaPlanosHTML(itens, b.porque) + '</div>'
                                : (b.colecao === 'termos'
                                    ? renderListaTermosHTML(itens, b.porque)
                                    : (b.colecao === 'reunioes'
                                        ? renderListaReunioesHTML(itens, b.porque)
                                        : (itens.length
                                            ? '<p class="cf-implant-itens">' + itens.slice(0, 12).map(function (i) {
                                                const cru = i[b.rotulo];
                                                const texto = (cru || i.id);
                                                return '<span class="tb-badge tb-neutro">'
                                                     + esc(texto) + '</span>';
                                              }).join(' ')
                                              + (itens.length > 12
                                                  ? ' <span class="cf-implant-mais">'
                                                    + esc(tr('e mais %{n}', { n: itens.length - 12 })) + '</span>'
                                                  : '')
                                              + '</p>'
                                            : (b.porque ? '<p class="cf-implant-vazio">' + esc(b.porque) + '</p>' : '')
                                          )
                                      )
                                  )
                              )
                          )
                      )
                  )

                + (b.lista === 'instituicoes'
                    ? sugestaoHTML(estado.doEdital,
                        new Set(itens.map(i => i.sigla || i.id)))
                    : '')

                + (antes
                    ? '<p class="cf-implant-vazio">'
                      + esc(tr('Cadastre antes: %{titulo}.', { titulo: antes.titulo })) + '</p>'
                    : '<dialog class="cf-modal mb-modal' + (b.colecao === 'orcamento' ? ' cf-modal-a4' : '') + '" id="cf-modal-' + b.colecao + '" aria-labelledby="cf-modal-tit-' + b.colecao + '">'
                        + '<div class="cf-modal-caixa mb-modal-caixa">'
                          + '<div class="cf-modal-header mb-modal-header">'
                            + '<div>'
                              + '<h3 id="cf-modal-tit-' + b.colecao + '">' + esc(meta.titulo) + '</h3>'
                              + '<span class="cf-modal-subt mb-modal-subt">' + esc(meta.subt) + '</span>'
                            + '</div>'
                            + '<button type="button" class="cf-modal-fechar mb-modal-fechar" data-modal-fechar aria-label="' + esc(tr('Fechar modal')) + '">'
                              + '<i class="fi fi-rr-cross" aria-hidden="true"></i>'
                            + '</button>'
                          + '</div>'
                          + '<div class="cf-modal-body mb-modal-body">'
                            + '<div class="cf-implant-form" id="' + idPainel + '"></div>'
                          + '</div>'
                        + '</div>'
                      + '</dialog>');

            let containerAlvo = host;
            if (pane0 && (b.colecao === 'diagnostico' || b.colecao === 'temas')) {
                containerAlvo = pane0;
            } else if (pane1 && b.colecao === 'orcamento') {
                containerAlvo = pane1;
            } else if (paneInst && (b.colecao === 'termos' || b.colecao === 'reunioes')) {
                containerAlvo = paneInst;
            }
            containerAlvo.appendChild(sec);

            if (antes) continue;

            const modalDialog = sec.querySelector('#cf-modal-' + b.colecao);
            if (modalDialog) {
                const btnFechar = modalDialog.querySelector('[data-modal-fechar]');
                if (btnFechar) {
                    btnFechar.addEventListener('click', () => fecharModalCadastro(b.colecao));
                }
                window.CGT.ligarFechamentoDialog(modalDialog, () => fecharModalCadastro(b.colecao));
            }

            sec.addEventListener('click',
                (ev) => aoClicarNoBloco(sec, b, escopo, ev));
        }

        estado.salvou = null;

        if (estado.abaAtiva === 0 && pane0) {
            renderTemaPpgs(pane0);
        }

        if (estado.abaAtiva === 2) {
            renderAbaGovernanca();
        } else {
            const hostMembros = document.getElementById('cf-membros');
            if (hostMembros) hostMembros.innerHTML = '';
        }

        atualizarBannerSinteticoEAbas();
    }

    function obterContextoRedeApi() {
        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
        const token = localStorage.getItem('cgt_token');
        const headers = token ? { Authorization: 'Bearer ' + token } : {};
        return { rede, headers };
    }

    async function carregarTemaPpgs() {
        const { rede, headers } = obterContextoRedeApi();
        if (!rede) return [];
        const qs = (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.queryString === 'function')
            ? window.CGT_FILTROS_GLOBAIS.queryString()
            : '';
        try {
            const res = await fetch(`/api/rede/${encodeURIComponent(rede)}/tema_ppgs${qs}`, { headers });
            if (!res.ok) return [];
            const data = await res.json();
            return Array.isArray(data) ? data : [];
        } catch (_) {
            return [];
        }
    }

    // Mascara de exibição: alguns PPGs vêm cadastrados em CAIXA ALTA, outros em
    // formato natural. Normaliza para a mesma aparência (só a 1ª letra maiúscula),
    // sem alterar o valor armazenado.
    function nomePpgExibicao(nome) {
        const texto = String(nome || '').trim();
        if (!texto) return texto;
        const minusculo = texto.toLocaleLowerCase('pt-BR');
        return minusculo.charAt(0).toLocaleUpperCase('pt-BR') + minusculo.slice(1);
    }

    function renderTemaPpgs(pane0) {
        const lista = Array.isArray(estado.temaPpgs) ? estado.temaPpgs : [];
        const temasObjs = (estado.dados.temas || []).filter(t => t && (t.nome || t.titulo || t.id));
        const iesLista = iesDaRede();
        const editavel = podeCadastrar();

        // Agrupada por Tema (mesma ordem do card "Temas estratégicos" acima), depois IES → Nota desc.
        const ordemTemas = temasObjs.map(t => t.nome || t.titulo || t.id);
        const posTema = (nome) => {
            const i = ordemTemas.indexOf(nome);
            return i === -1 ? ordemTemas.length : i;
        };
        const ordenados = lista.slice().sort((a, b) => {
            const cTema = posTema(a.tema_nome) - posTema(b.tema_nome);
            if (cTema !== 0) return cTema;
            const cIes = String(a.ies || '').localeCompare(String(b.ies || ''));
            if (cIes !== 0) return cIes;
            return (Number(b.nota) || 0) - (Number(a.nota) || 0);
        });

        if (!estado.ppgFiltro) estado.ppgFiltro = { ies: '', tema: '', nota: '', busca: '', pagina: 1 };
        if (estado.ppgFiltrosAbertos === undefined) estado.ppgFiltrosAbertos = false;
        const PPG_POR_PAGINA = 10;
        const filtro = estado.ppgFiltro;
        const unicos = (campo) => Array.from(new Set(ordenados.map(p => String(p[campo] || '').trim()).filter(Boolean)))
            .sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
        // Descarta filtros cujo valor sumiu da lista (ex.: após remover o último vínculo daquela IES).
        [['ies', 'ies'], ['tema', 'tema_nome'], ['nota', 'nota']].forEach(([k, campo]) => {
            if (filtro[k] && !unicos(campo).includes(filtro[k])) filtro[k] = '';
        });
        const optsFiltro = (valores, atual, rotuloTodos, prefixo) => '<option value="">' + esc(rotuloTodos) + '</option>'
            + valores.map(v => '<option value="' + esc(v) + '"' + (atual === v ? ' selected' : '') + '>' + esc(prefixo === 'Nota ' ? tr('Nota %{v}', { v }) : ((prefixo || '') + v)) + '</option>').join('');

        const colunasTotal = editavel ? 4 : 3;
        const linhaHtml = (p) => {
            const notaStr = String(p.nota || '').trim().toUpperCase();
            const badgeNota = notaStr === 'A'
                ? (p.elegivel_fomento ? 'tb-ok' : 'tb-aviso')
                : (Number(p.nota) >= 5 ? 'tb-ok' : 'tb-neutro');
            const id = esc(String(p.id));
            const selos = [];
            if (p.is_ppg_em_rede) selos.push('<span class="tb-badge tb-neutro">' + esc(tr('Em rede')) + '</span>');
            if (p.idhm_ate_0699) selos.push('<span class="tb-badge tb-ok">' + esc(tr('IDH-M ≤ 0,699')) + '</span>');
            if (notaStr === 'A' && !p.elegivel_fomento) {
                selos.push('<span class="tb-badge tb-aviso">' + esc(tr('Aguarda validação 2021–2024')) + '</span>');
            }
            const subSelos = selos.length ? '<div class="cf-ppg-selos">' + selos.join(' ') + '</div>' : '';
            return '<tr data-id="' + id + '">'
                + '<td>' + esc(p.nome_ppg ? nomePpgExibicao(p.nome_ppg) : '—') + subSelos + '</td>'
                + '<td><span class="tb-badge tb-neutro">' + esc(p.ies || '—') + '</span></td>'
                + '<td class="text-center"><span class="tb-badge ' + badgeNota + '">' + esc(tr('Nota %{v}', { v: notaStr || '—' })) + '</span></td>'
                + (editavel
                    ? '<td class="tb-col-acao">'
                      + '<div class="tb-dropdown-wrap">'
                        + '<button type="button" class="tb-dropdown-btn" data-tb-dropdown-trigger aria-haspopup="true" aria-expanded="false" title="' + esc(tr('Opções')) + '" aria-label="' + esc(tr('Ações para este vínculo')) + '">'
                          + '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="3" r="1.6"/><circle cx="8" cy="8" r="1.6"/><circle cx="8" cy="13" r="1.6"/></svg>'
                        + '</button>'
                        + '<div class="tb-dropdown-menu" role="menu" hidden>'
                          + '<button type="button" class="tb-dropdown-item" role="menuitem" data-editar-tema-ppg="' + id + '">'
                            + '<i class="fi fi-rr-pencil" aria-hidden="true"></i> ' + esc(tr('Editar'))
                          + '</button>'
                          + '<button type="button" class="tb-dropdown-item tb-dropdown-item-danger" role="menuitem" data-remover-tema-ppg="' + id + '">'
                            + '<i class="fi fi-rr-trash" aria-hidden="true"></i> ' + esc(tr('Remover'))
                          + '</button>'
                        + '</div>'
                      + '</div>'
                    + '</td>'
                    : '')
                + '</tr>';
        };
        const filtrados = () => ordenados.filter(p => {
            if (filtro.ies && String(p.ies || '').trim() !== filtro.ies) return false;
            if (filtro.tema && String(p.tema_nome || '').trim() !== filtro.tema) return false;
            if (filtro.nota && String(p.nota || '').trim() !== filtro.nota) return false;
            if (filtro.busca) {
                const alvo = (String(p.nome_ppg || '') + ' ' + String(p.ies || '') + ' ' + String(p.tema_nome || '')).toLowerCase();
                if (alvo.indexOf(String(filtro.busca).toLowerCase().trim()) === -1) return false;
            }
            return true;
        });
        const paginaAtual = () => {
            const total = filtrados().length;
            const totalPaginas = Math.max(1, Math.ceil(total / PPG_POR_PAGINA));
            if (!(filtro.pagina >= 1)) filtro.pagina = 1;
            if (filtro.pagina > totalPaginas) filtro.pagina = totalPaginas;
            return { total, totalPaginas, pagina: filtro.pagina };
        };
        const corpoTabelaHtml = () => {
            const itens = filtrados();
            const { pagina } = paginaAtual();
            const ini = (pagina - 1) * PPG_POR_PAGINA;
            const pageItens = itens.slice(ini, ini + PPG_POR_PAGINA);
            if (!pageItens.length) {
                return '<tr><td colspan="' + colunasTotal + '" class="tb-nada tb-nada--pad">' + esc(tr('Nenhum vínculo encontrado para os filtros selecionados.')) + '</td></tr>';
            }
            let ultimoTema = null;
            return pageItens.map(p => {
                const tema = String(p.tema_nome || '').trim() || tr('Sem tema');
                let cabecalho = '';
                if (tema !== ultimoTema) {
                    ultimoTema = tema;
                    const nTema = itens.filter(x => (String(x.tema_nome || '').trim() || tr('Sem tema')) === tema).length;
                    cabecalho = '<tr class="tb-grupo"><td colspan="' + colunasTotal + '">'
                        + '<span>' + esc(tema) + '</span>'
                        + '<span class="tb-grupo-contagem">' + esc(tr('%{n} PPGs', { n: nTema })) + '</span>'
                        + '</td></tr>';
                }
                return cabecalho + linhaHtml(p);
            }).join('');
        };
        const paginacaoHtml = () => {
            const { total, totalPaginas, pagina } = paginaAtual();
            return window.CGT.paginacaoHTML({
                pagina,
                porPagina: PPG_POR_PAGINA,
                total,
                attr: 'data-ppg-pag',
                classe: 'cf-ppg-paginacao',
                unidade: tr('vínculos'),
                labelNav: tr('Paginação dos PPGs vinculados'),
                mostrarInfo: false,
                setasTexto: true,
                ariaAnt: tr('Página %{atual} de %{total}, ir para a anterior', { atual: pagina, total: totalPaginas }),
                ariaProx: tr('Página %{atual} de %{total}, ir para a próxima', { atual: pagina, total: totalPaginas }),
            });
        };

        let filtrosPpgHtml = '';
        let tabelaHtml = '';
        if (!ordenados.length) {
            tabelaHtml = '<p class="cf-implant-vazio">' + tr('Nenhum Programa de Pós-Graduação (PPG) vinculado a Temas e IES ainda. Use <strong>+ Vincular PPG</strong> para cadastrar os programas participantes da Rede.') + '</p>';
        } else {
            const temFiltroAtivo = !!(filtro.ies || filtro.tema || filtro.nota);
            const painelAberto = estado.ppgFiltrosAbertos || temFiltroAtivo;
            filtrosPpgHtml = '<div class="tb-barra-linha tb-barra-linha--inline cf-ppg-barra">'
                + '<input type="search" id="cf-tema-ppg-busca" class="tb-busca" placeholder="' + esc(tr('Buscar por PPG, IES ou tema')) + '" value="' + esc(filtro.busca || '') + '" aria-label="' + esc(tr('Buscar PPG, IES ou tema')) + '">'
                + '<button type="button" class="tb-btn tb-btn-discreto cf-btn-filtros' + (temFiltroAtivo ? ' cf-btn-filtros--ativo' : '') + '" id="cf-tema-ppg-filtros-toggle" aria-expanded="' + (painelAberto ? 'true' : 'false') + '" aria-controls="cf-tema-ppg-filtros-painel">'
                  + '<i class="fi fi-rr-settings-sliders" aria-hidden="true"></i> ' + esc(tr('Filtros'))
                  + (temFiltroAtivo ? '<span class="cf-busca-contagem">' + [filtro.ies, filtro.tema, filtro.nota].filter(Boolean).length + '</span>' : '')
                + '</button>'
                + '<div class="cf-ppg-filtros-painel" id="cf-tema-ppg-filtros-painel"' + (painelAberto ? '' : ' hidden') + '>'
                  + '<select class="tb-filtro-select" id="cf-tema-ppg-filtro-ies" name="filtro_ppg_ies" data-filtro-tema-ppg="ies" aria-label="' + esc(tr('Filtrar por IES')) + '">'
                    + optsFiltro(unicos('ies'), filtro.ies, tr('Todas as IES')) + '</select>'
                  + '<select class="tb-filtro-select" id="cf-tema-ppg-filtro-tema" name="filtro_ppg_tema" data-filtro-tema-ppg="tema" aria-label="' + esc(tr('Filtrar por Tema')) + '">'
                    + optsFiltro(unicos('tema_nome'), filtro.tema, tr('Todos os temas')) + '</select>'
                  + '<select class="tb-filtro-select" id="cf-tema-ppg-filtro-nota" name="filtro_ppg_nota" data-filtro-tema-ppg="nota" aria-label="' + esc(tr('Filtrar por nota CAPES')) + '">'
                    + optsFiltro(unicos('nota'), filtro.nota, tr('Todas as notas'), 'Nota ') + '</select>'
                + '</div>'
                + '</div>';
            tabelaHtml = '<div class="tb-wrap mt-2">'
                + '<table class="tb-tabela">'
                + '<thead class="sr-only"><tr>'
                + '<th>' + esc(tr('Nome do PPG')) + '</th>'
                + '<th>' + esc(tr('IES')) + '</th>'
                + '<th class="text-center">' + esc(tr('Nota CAPES')) + '</th>'
                + (editavel ? '<th class="tb-col-acao" aria-label="' + esc(tr('Ações')) + '"></th>' : '')
                + '</tr></thead>'
                + '<tbody id="cf-tema-ppgs-tbody">' + corpoTabelaHtml() + '</tbody>'
                + '</table></div>'
                + '<div id="cf-tema-ppgs-paginacao">' + paginacaoHtml() + '</div>';
        }

        const optTemas = ['<option value="">' + esc(tr('Selecione o tema…')) + '</option>']
            .concat(temasObjs.map(t => {
                const v = t.id || t.nome || t.titulo;
                const rot = t.nome || t.titulo || v;
                return '<option value="' + esc(v) + '">' + esc(rot) + '</option>';
            }))
            .join('');
        const optIes = ['<option value="">' + esc(tr('Selecione a IES…')) + '</option>']
            .concat(iesLista.map(i => '<option value="' + esc(i.sigla) + '">' + esc(i.sigla + (i.nome ? ' — ' + i.nome : '')) + '</option>'))
            .join('');
        const optNotas = ['<option value=""></option>']
            .concat(['A', '3', '4', '5', '6', '7'].map(n => '<option value="' + n + '">' + n + '</option>'))
            .join('');
        const UFS_BR = ['AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MG', 'MS', 'MT',
            'PA', 'PB', 'PE', 'PI', 'PR', 'RJ', 'RN', 'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO'];
        const optUfs = ['<option value="">' + esc(tr('UF…')) + '</option>']
            .concat(UFS_BR.map(u => '<option value="' + u + '">' + u + '</option>'))
            .join('');
        const dlIesSucupira = '<datalist id="cf-ppg-ies-sucupira-dl">'
            + iesLista.map(i => '<option value="' + esc(i.sigla) + '">' + esc(i.nome || i.sigla) + '</option>').join('')
            + '</datalist>';

        const modalHtml = '<dialog class="cf-modal mb-modal" id="modal-tema-ppg" aria-labelledby="modal-tema-ppg-tit">'
            + '<div class="cf-modal-caixa mb-modal-caixa">'
              + '<div class="cf-modal-header mb-modal-header">'
                + '<div>'
                  + '<h3 id="modal-tema-ppg-tit">' + esc(tr('Vincular PPG')) + '</h3>'
                  + '<span class="cf-modal-subt mb-modal-subt">' + esc(tr('Programa da Plataforma Sucupira ligado a um tema e a uma IES da rede.')) + '</span>'
                + '</div>'
                + '<button type="button" class="cf-modal-fechar mb-modal-fechar" data-modal-fechar aria-label="' + esc(tr('Fechar')) + '">'
                  + '<i class="fi fi-rr-cross" aria-hidden="true"></i>'
                + '</button>'
              + '</div>'
              + '<div class="cf-modal-body mb-modal-body">'
                + '<form id="form-tema-ppg" class="mb-form fc-form fc-modal-padrao">'
                  + '<input type="hidden" name="vinculo_id" value="">'
                  + '<input type="hidden" name="comprovante_quadrienal_id" value="">'
                  + dlIesSucupira
                  + '<div class="fc-grade">'
                    + '<label data-campo="ies"><span class="fc-rot">' + esc(tr('IES')) + '</span>'
                      + '<select name="ies" required>' + optIes + '</select>'
                    + '</label>'
                    + '<label data-campo="tema_nome"><span class="fc-rot">' + esc(tr('Tema')) + '</span>'
                      + '<select name="tema_nome" required data-sem-enriquecer>' + optTemas + '</select>'
                    + '</label>'
                    + '<label data-campo="codigo_ppg"><span class="fc-rot">' + esc(tr('Código Sucupira')) + '</span>'
                      + '<input type="text" name="codigo_ppg" required placeholder="' + esc(tr('Ex.: 52001016001P0')) + '" autocomplete="off" spellcheck="false">'
                    + '</label>'
                    + '<label data-campo="nome_ppg"><span class="fc-rot">' + esc(tr('Nome do programa')) + '</span>'
                      + '<input type="text" name="nome_ppg" required placeholder="' + esc(tr('Ex.: Engenharia Elétrica')) + '" autocomplete="off">'
                    + '</label>'
                    + '<label data-campo="nota"><span class="fc-rot">' + esc(tr('Nota CAPES')) + '</span>'
                      + '<select name="nota" required data-seg>' + optNotas + '</select>'
                    + '</label>'
                    + '<label data-campo="situacao_ppg"><span class="fc-rot">' + esc(tr('Situação do PPG')) + '</span>'
                      + '<select name="situacao_ppg" required>'
                        + '<option value="em_funcionamento">' + esc(tr('Em funcionamento')) + '</option>'
                        + '<option value="em_desativacao">' + esc(tr('Em desativação')) + '</option>'
                        + '<option value="desativado">' + esc(tr('Desativado')) + '</option>'
                      + '</select>'
                    + '</label>'
                    + '<p class="fc-aviso fc-col-full" id="ppg-situacao-aviso" hidden>' + esc(tr('PPGs em desativação ou desativados não podem compor a proposta nem o cômputo do porte (FAQ III 16–17).')) + '</p>'
                    + '<label data-campo="status_validacao_quadrienal" data-ppg-nota-a hidden><span class="fc-rot">' + esc(tr('Validação Quadrienal (2021–2024)')) + '</span>'
                      + '<select name="status_validacao_quadrienal">'
                        + '<option value="pendente">' + esc(tr('Pendente')) + '</option>'
                        + '<option value="validado">' + esc(tr('Validado (habilita fomento)')) + '</option>'
                        + '<option value="reprovado">' + esc(tr('Reprovado')) + '</option>'
                      + '</select>'
                    + '</label>'
                    + '<label data-campo="comprovante_quadrienal_arquivo" data-ppg-nota-a hidden><span class="fc-rot">' + esc(tr('Comprovante Quadrienal (PDF)')) + '</span>'
                      + '<input type="file" name="comprovante_quadrienal_arquivo" accept="application/pdf">'
                      + '<span class="fc-dica" id="ppg-quadrienal-arquivo-info"></span>'
                    + '</label>'
                    + '<label data-campo="modalidade"><span class="fc-rot">' + esc(tr('Modalidade')) + '</span>'
                      + '<select name="modalidade">'
                        + '<option value="">' + esc(tr('Selecione…')) + '</option>'
                        + '<option value="MESTRADO">' + esc(tr('Mestrado')) + '</option>'
                        + '<option value="DOUTORADO">' + esc(tr('Doutorado')) + '</option>'
                        + '<option value="AMBOS">' + esc(tr('Mestrado e Doutorado')) + '</option>'
                      + '</select>'
                    + '</label>'
                    + '<label class="fc-check" data-campo="is_ppg_em_rede">'
                      + '<input type="checkbox" name="is_ppg_em_rede" value="1"> '
                      + '<span>' + esc(tr('PPG em Rede (programa associado/multicêntrico)')) + '</span>'
                    + '</label>'
                    + '<label data-campo="ies_representante_sucupira" data-ppg-em-rede hidden><span class="fc-rot">' + esc(tr('IES representante Sucupira')) + '</span>'
                      + '<input type="text" name="ies_representante_sucupira" list="cf-ppg-ies-sucupira-dl" placeholder="' + esc(tr('Sigla da IES representante')) + '" autocomplete="off">'
                    + '</label>'
                    + '<label data-campo="municipio_ppg"><span class="fc-rot">' + esc(tr('Município do PPG')) + '</span>'
                      + '<input type="text" name="municipio_ppg" placeholder="' + esc(tr('Ex.: Palmas')) + '" autocomplete="off">'
                    + '</label>'
                    + '<label data-campo="uf_ppg"><span class="fc-rot">' + esc(tr('UF')) + '</span>'
                      + '<select name="uf_ppg">' + optUfs + '</select>'
                    + '</label>'
                    + '<label data-campo="idhm_municipio"><span class="fc-rot">' + esc(tr('IDH-M do município')) + '</span>'
                      + '<input type="number" name="idhm_municipio" min="0" max="1" step="0.001" placeholder="' + esc(tr('Ex.: 0.650')) + '">'
                      + '<span class="fc-dica" id="ppg-idhm-badge"></span>'
                    + '</label>'
                  + '</div>'
                  + '<div class="mb-acoes fc-rodape">'
                    + '<span class="mb-status" id="tema-ppg-status" role="status" aria-live="polite"></span>'
                    + '<button type="button" class="mb-btn mb-btn-secundario" data-modal-cancelar>' + esc(tr('Cancelar')) + '</button>'
                    + '<button type="submit" class="mb-btn mb-btn-primario" id="tema-ppg-salvar">' + esc(tr('Vincular PPG')) + '</button>'
                  + '</div>'
                + '</form>'
              + '</div>'
            + '</div>'
          + '</dialog>';

        const sec = document.createElement('section');
        sec.className = 'tl-secao tl-card';
        sec.id = 'cf-tema-ppgs-secao';
        sec.style.gridColumn = '1 / -1';
        sec.innerHTML = '<div class="tb-cab"><div class="tb-cab-tit">'
            + '<h3>' + esc(tr('Programas de Pós-Graduação (PPGs) Vinculados')) + '</h3>'
            + '</div><div class="tb-cab-acoes">'
            + filtrosPpgHtml
            + (editavel
                ? '<button type="button" class="cf-btn-icone" id="btn-novo-tema-ppg" aria-haspopup="dialog" aria-label="' + esc(tr('Vincular PPG')) + '" title="' + esc(tr('Vincular PPG')) + '"><i class="fi fi-rr-plus" aria-hidden="true"></i></button>'
                : '')
            + '</div></div>'
            + tabelaHtml
            + modalHtml;

        pane0.appendChild(sec);

        const modal = sec.querySelector('#modal-tema-ppg');
        if (window.CGT_FORM && window.CGT_FORM.enriquecerControles) {
            window.CGT_FORM.enriquecerControles(sec.querySelector('#form-tema-ppg'));
        }
        const fecharModal = () => window.CGT.fecharDialog(modal);
        const formModal = sec.querySelector('#form-tema-ppg');
        const atualizarCondicionaisPpg = () => {
            if (!formModal) return;
            const el = formModal.elements;
            const ehNotaA = String(el.nota && el.nota.value || '').trim().toUpperCase() === 'A';
            formModal.querySelectorAll('[data-ppg-nota-a]').forEach(node => { node.hidden = !ehNotaA; });
            const emRede = !!(el.is_ppg_em_rede && el.is_ppg_em_rede.checked);
            formModal.querySelectorAll('[data-ppg-em-rede]').forEach(node => { node.hidden = !emRede; });
            if (el.ies_representante_sucupira) el.ies_representante_sucupira.required = emRede;
            const avisoSit = formModal.querySelector('#ppg-situacao-aviso');
            if (avisoSit && el.situacao_ppg) {
                const s = el.situacao_ppg.value;
                avisoSit.hidden = !(s === 'em_desativacao' || s === 'desativado');
            }
            const badgeIdhm = formModal.querySelector('#ppg-idhm-badge');
            if (badgeIdhm && el.idhm_municipio) {
                const raw = String(el.idhm_municipio.value || '').trim();
                const num = raw === '' ? NaN : Number(raw.replace(',', '.'));
                if (!Number.isNaN(num) && num >= 0 && num <= 1) {
                    badgeIdhm.textContent = num <= 0.699
                        ? tr('IDH-M ≤ 0,699 (município prioritário)')
                        : tr('IDH-M > 0,699');
                } else {
                    badgeIdhm.textContent = '';
                }
            }
        };
        if (formModal) {
            ['nota', 'situacao_ppg', 'is_ppg_em_rede', 'idhm_municipio'].forEach(campo => {
                const ctrl = formModal.elements[campo];
                if (ctrl) {
                    ctrl.addEventListener('change', atualizarCondicionaisPpg);
                    if (campo === 'idhm_municipio') ctrl.addEventListener('input', atualizarCondicionaisPpg);
                }
            });
        }
        const abrirModal = (item) => {
            if (!modal) return;
            const st = modal.querySelector('#tema-ppg-status');
            if (st) { st.textContent = ''; st.className = 'mb-status'; }
            const tit = modal.querySelector('#modal-tema-ppg-tit');
            if (tit) tit.textContent = item ? tr('Editar vínculo de PPG') : tr('Vincular PPG');
            const btnSalvar = modal.querySelector('#tema-ppg-salvar');
            if (btnSalvar) btnSalvar.textContent = item ? tr('Salvar alterações') : tr('Vincular PPG');
            if (formModal) {
                formModal.reset();
                const el = formModal.elements;
                el.vinculo_id.value = item ? String(item.id) : '';
                if (el.comprovante_quadrienal_id) {
                    el.comprovante_quadrienal_id.value = (item && item.comprovante_quadrienal_id) ? String(item.comprovante_quadrienal_id) : '';
                }
                const arqInfo = formModal.querySelector('#ppg-quadrienal-arquivo-info');
                if (arqInfo) {
                    arqInfo.textContent = (item && item.comprovante_quadrienal_id)
                        ? tr('Comprovante PDF já anexado (envie outro para substituir).')
                        : tr('Obrigatório ao validar Nota "A" (Avaliação Quadrienal 2021–2024).');
                }
                if (item) {
                    // Garante que valores legados fora das listas apareçam selecionados.
                    const setSelect = (sel, valor) => {
                        const v = String(valor || '').trim();
                        if (v && !Array.from(sel.options).some(o => o.value === v)) {
                            sel.add(new Option(v, v));
                        }
                        sel.value = v;
                    };
                    const setSelectTema = (sel, idVal, nomeVal) => {
                        const alvos = [idVal, nomeVal].map(x => String(x || '').trim()).filter(Boolean);
                        const match = Array.from(sel.options).find(o =>
                            alvos.includes(String(o.value || '').trim())
                            || alvos.some(a => a.toLowerCase() === String(o.textContent || '').trim().toLowerCase())
                        );
                        if (match) {
                            sel.value = match.value;
                            return;
                        }
                        const v = alvos[0] || '';
                        if (v) sel.add(new Option(nomeVal || v, v));
                        sel.value = v;
                    };
                    setSelectTema(el.tema_nome, item.tema_id, item.tema_nome);
                    setSelect(el.ies, item.ies);
                    setSelect(el.nota, String(item.nota || '').toUpperCase());
                    el.codigo_ppg.value = item.codigo_ppg || '';
                    el.nome_ppg.value = item.nome_ppg || '';
                    if (el.situacao_ppg) setSelect(el.situacao_ppg, item.situacao_ppg || 'em_funcionamento');
                    if (el.modalidade) setSelect(el.modalidade, item.modalidade || '');
                    if (el.status_validacao_quadrienal) {
                        setSelect(el.status_validacao_quadrienal, item.status_validacao_quadrienal || 'pendente');
                    }
                    if (el.is_ppg_em_rede) el.is_ppg_em_rede.checked = !!item.is_ppg_em_rede;
                    if (el.ies_representante_sucupira) el.ies_representante_sucupira.value = item.ies_representante_sucupira || '';
                    if (el.municipio_ppg) el.municipio_ppg.value = item.municipio_ppg || '';
                    if (el.uf_ppg) setSelect(el.uf_ppg, item.uf_ppg || '');
                    if (el.idhm_municipio) {
                        el.idhm_municipio.value = item.idhm_municipio != null ? String(item.idhm_municipio) : '';
                    }
                } else if (el.situacao_ppg) {
                    el.situacao_ppg.value = 'em_funcionamento';
                }
                // Controles do modal padrão (segmentado/busca) acompanham os selects.
                ['ies', 'tema_nome', 'nota'].forEach(n => el[n] && el[n].dispatchEvent(new Event('change')));
                atualizarCondicionaisPpg();
            }
            window.CGT.abrirDialog(modal);
            if (formModal && formModal.elements.ies) formModal.elements.ies.focus();
        };

        const btnNovo = sec.querySelector('#btn-novo-tema-ppg');
        if (btnNovo) btnNovo.addEventListener('click', () => abrirModal(null));

        const tbody = sec.querySelector('#cf-tema-ppgs-tbody');
        const pagHost = sec.querySelector('#cf-tema-ppgs-paginacao');
        const redesenharTabela = () => {
            if (tbody) tbody.innerHTML = corpoTabelaHtml();
            if (pagHost) pagHost.innerHTML = paginacaoHtml();
        };
        sec.querySelectorAll('[data-filtro-tema-ppg]').forEach(sel => {
            sel.addEventListener('change', () => {
                filtro[sel.getAttribute('data-filtro-tema-ppg')] = sel.value;
                filtro.pagina = 1;
                redesenharTabela();
            });
        });
        const buscaInput = sec.querySelector('#cf-tema-ppg-busca');
        if (buscaInput) {
            buscaInput.addEventListener('input', () => {
                filtro.busca = buscaInput.value;
                filtro.pagina = 1;
                redesenharTabela();
            });
        }
        const filtrosToggle = sec.querySelector('#cf-tema-ppg-filtros-toggle');
        const filtrosPainel = sec.querySelector('#cf-tema-ppg-filtros-painel');
        if (filtrosToggle && filtrosPainel) {
            filtrosToggle.addEventListener('click', () => {
                estado.ppgFiltrosAbertos = filtrosPainel.hasAttribute('hidden');
                filtrosPainel.toggleAttribute('hidden', !estado.ppgFiltrosAbertos);
                filtrosToggle.setAttribute('aria-expanded', estado.ppgFiltrosAbertos ? 'true' : 'false');
            });
        }
        if (pagHost) {
            pagHost.addEventListener('click', (ev) => {
                const btn = ev.target.closest('[data-ppg-pag]');
                if (!btn || btn.disabled) return;
                filtro.pagina += btn.getAttribute('data-ppg-pag') === 'prox' ? 1 : -1;
                redesenharTabela();
            });
        }

        const removerVinculo = async (vinculoId) => {
            if (!vinculoId || !window.confirm(tr('Remover este vínculo de PPG?'))) return;
            const { rede, headers } = obterContextoRedeApi();
            try {
                const res = await fetch(`/api/rede/${encodeURIComponent(rede)}/tema_ppgs/${encodeURIComponent(vinculoId)}`, {
                    method: 'DELETE',
                    headers,
                });
                if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    throw new Error(err.detail || tr('Erro ao remover vínculo.'));
                }
                estado.temaPpgs = await carregarTemaPpgs();
                renderImplantacao();
            } catch (err) {
                window.alert(err.message || tr('Não foi possível remover o vínculo.'));
            }
        };

        if (tbody) {
            tbody.addEventListener('click', (ev) => {
                const btnEditar = ev.target.closest('[data-editar-tema-ppg]');
                if (btnEditar) {
                    fecharMenusCf();
                    const id = btnEditar.getAttribute('data-editar-tema-ppg');
                    const item = ordenados.find(p => String(p.id) === String(id));
                    if (item) abrirModal(item);
                    return;
                }
                const btnRemover = ev.target.closest('[data-remover-tema-ppg]');
                if (btnRemover) {
                    fecharMenusCf();
                    removerVinculo(btnRemover.getAttribute('data-remover-tema-ppg'));
                }
            });
        }

        if (modal) {
            const btnFechar = modal.querySelector('[data-modal-fechar]');
            const btnCancelar = modal.querySelector('[data-modal-cancelar]');
            if (btnFechar) btnFechar.addEventListener('click', fecharModal);
            if (btnCancelar) btnCancelar.addEventListener('click', fecharModal);
            window.CGT.ligarFechamentoDialog(modal, fecharModal);
        }

        const form = sec.querySelector('#form-tema-ppg');
        if (form) {
            form.addEventListener('submit', async (ev) => {
                ev.preventDefault();
                const st = sec.querySelector('#tema-ppg-status');
                const { rede, headers } = obterContextoRedeApi();
                const optSelTema = form.elements.tema_nome.options[form.elements.tema_nome.selectedIndex];
                const temaVal = String(form.elements.tema_nome.value || '').trim();
                const temaRotulo = optSelTema && temaVal ? String(optSelTema.textContent || '').trim() : temaVal;
                const notaRaw = String(form.elements.nota.value || '').trim().toUpperCase();
                const notaNum = parseInt(notaRaw, 10);
                const notaValida = notaRaw === 'A' || (notaNum >= 3 && notaNum <= 7);
                const isEmRede = !!(form.elements.is_ppg_em_rede && form.elements.is_ppg_em_rede.checked);
                const iesRep = String((form.elements.ies_representante_sucupira && form.elements.ies_representante_sucupira.value) || '').trim();
                const idhmRaw = String((form.elements.idhm_municipio && form.elements.idhm_municipio.value) || '').trim();
                const idhmNum = idhmRaw === '' ? null : Number(idhmRaw.replace(',', '.'));
                const statusQuad = notaRaw === 'A'
                    ? String((form.elements.status_validacao_quadrienal && form.elements.status_validacao_quadrienal.value) || 'pendente').trim()
                    : null;
                let compQuadId = String((form.elements.comprovante_quadrienal_id && form.elements.comprovante_quadrienal_id.value) || '').trim() || null;

                const mostrarErro = (msg) => {
                    if (st) {
                        st.className = 'mb-status mb-erro';
                        st.textContent = msg;
                    }
                };
                if (!temaVal || !String(form.elements.ies.value || '').trim() || !String(form.elements.codigo_ppg.value || '').trim() || !String(form.elements.nome_ppg.value || '').trim() || !notaValida) {
                    mostrarErro(tr('Preencha IES, tema, código, nome e nota ("A" ou 3 a 7).'));
                    return;
                }
                if (isEmRede && !iesRep) {
                    mostrarErro(tr('PPG em rede exige a IES representante na Plataforma Sucupira.'));
                    return;
                }
                if (idhmNum !== null && (Number.isNaN(idhmNum) || idhmNum < 0 || idhmNum > 1)) {
                    mostrarErro(tr('IDH-M do município deve estar entre 0,000 e 1,000.'));
                    return;
                }

                try {
                    const arqInput = form.elements.comprovante_quadrienal_arquivo;
                    const arquivo = arqInput && arqInput.files && arqInput.files[0];
                    if (notaRaw === 'A' && arquivo) {
                        if (st) { st.className = 'mb-status'; st.textContent = tr('Enviando comprovante PDF…'); }
                        compQuadId = await subirDocumento('quadrienal', arquivo, rede, 'ppgs');
                    }
                    if (notaRaw === 'A' && statusQuad === 'validado' && !compQuadId) {
                        mostrarErro(tr('Validação Quadrienal 2021–2024 exige o comprovante em PDF.'));
                        return;
                    }

                    const payload = {
                        tema_id: temaVal,
                        tema_nome: temaRotulo || temaVal,
                        ies: String(form.elements.ies.value || '').trim(),
                        codigo_ppg: String(form.elements.codigo_ppg.value || '').trim(),
                        nome_ppg: String(form.elements.nome_ppg.value || '').trim(),
                        nota: notaRaw === 'A' ? 'A' : notaNum,
                        situacao_ppg: String((form.elements.situacao_ppg && form.elements.situacao_ppg.value) || 'em_funcionamento'),
                        modalidade: String((form.elements.modalidade && form.elements.modalidade.value) || '').trim() || null,
                        is_ppg_em_rede: isEmRede,
                        ies_representante_sucupira: isEmRede ? iesRep : null,
                        status_validacao_quadrienal: statusQuad,
                        comprovante_quadrienal_id: notaRaw === 'A' ? compQuadId : null,
                        municipio_ppg: String((form.elements.municipio_ppg && form.elements.municipio_ppg.value) || '').trim() || null,
                        uf_ppg: String((form.elements.uf_ppg && form.elements.uf_ppg.value) || '').trim() || null,
                        idhm_municipio: idhmNum,
                        idhm_ate_0699: idhmNum !== null ? idhmNum <= 0.699 : null,
                    };
                    const vinculoId = String(form.elements.vinculo_id.value || '').trim();
                    const original = vinculoId ? ordenados.find(p => String(p.id) === vinculoId) : null;
                    // O POST faz upsert por (rede, tema, código Sucupira). Na edição,
                    // se Tema ou Código mudarem, o upsert cria outro registro — então
                    // o vínculo antigo é removido em seguida.
                    const res = await fetch(`/api/rede/${encodeURIComponent(rede)}/tema_ppgs`, {
                        method: 'POST',
                        headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
                        body: JSON.stringify(payload),
                    });
                    if (!res.ok) {
                        const err = await res.json().catch(() => ({}));
                        throw new Error(err.detail || tr('Erro ao salvar vínculo de PPG.'));
                    }
                    const salvo = await res.json().catch(() => ({}));
                    if (original && salvo && salvo.id && String(salvo.id) !== String(original.id)) {
                        const del = await fetch(`/api/rede/${encodeURIComponent(rede)}/tema_ppgs/${encodeURIComponent(original.id)}`, {
                            method: 'DELETE',
                            headers,
                        });
                        if (!del.ok) {
                            const err = await del.json().catch(() => ({}));
                            throw new Error(err.detail || tr('Vínculo atualizado, mas não foi possível remover o registro anterior.'));
                        }
                    }
                    fecharModal();
                    estado.temaPpgs = await carregarTemaPpgs();
                    renderImplantacao();
                } catch (err) {
                    if (st) {
                        st.className = 'mb-status mb-erro';
                        st.textContent = err.message || tr('Não foi possível salvar o vínculo.');
                    }
                }
            });
        }

    }

    function iesDaRede() {
        const vistas = new Set();
        const lista = [];
        (estado.dados.diagnostico || []).forEach(i => {
            const sigla = i.sigla || i.id;
            if (!sigla || vistas.has(sigla)) return;
            vistas.add(sigla);
            lista.push({ sigla: sigla, nome: i.nome_completo || '', papel: i.papel || '' });
        });
        return lista.sort((a, b) => a.sigla.localeCompare(b.sigla));
    }

    function tokenHeaders() {
        const token = localStorage.getItem('cgt_token');
        return { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
    }

    async function renderParidadeComite() {
        const host = document.getElementById('cf-paridade-conteudo');
        if (!host) return;
        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
        if (!rede) return;
        try {
            const res = await fetch(`/api/governanca/${encodeURIComponent(rede)}/comites/paridade`, { headers: tokenHeaders() });
            const dados = await res.json().catch(() => null);
            if (!res.ok || !dados) {
                host.innerHTML = '<p class="tb-vazio">' + esc(tr('Não foi possível verificar a paridade do Comitê Gestor.')) + '</p>';
                return;
            }
            const ok = !!dados.paridade_completa;
            const dets = Array.isArray(dados.detalhes_por_ies) ? dados.detalhes_por_ies : [];
            const detHtml = dets.length
                ? '<div class="cf-paridade-ies-lista">' + dets.map(d => {
                    const prOk = !!d.possui_prpg;
                    const riOk = !!d.possui_ri;
                    const comp = !!d.completo;
                    return '<div class="cf-paridade-ies-card' + (comp ? '' : ' cf-paridade-ies-card--pend') + '">'
                        + '<div class="cf-paridade-ies-top"><span>' + esc(d.ies) + '</span>'
                        + '<span class="tb-lbl">' + esc(tr('%{n} ativo(s)', { n: d.qtd_membros_ativos || 0 })) + '</span></div>'
                        + '<div class="cf-paridade-ies-badges">'
                        + '<span class="cf-par-chip ' + (prOk ? 'cf-par-chip--ok' : 'cf-par-chip--falta') + '">'
                        + esc(prOk ? tr('Pró-Reitor: OK') : tr('Falta Pró-Reitor')) + '</span>'
                        + '<span class="cf-par-chip ' + (riOk ? 'cf-par-chip--ok' : 'cf-par-chip--falta') + '">'
                        + esc(riOk ? tr('RI: OK') : tr('Falta RI')) + '</span>'
                        + '</div></div>';
                }).join('') + '</div>'
                : '';
            host.innerHTML = '<div class="cf-paridade-resumo">'
                + '<span class="bn-bolsa-status ' + (ok ? 'ativa' : 'expirada') + '">'
                  + esc(ok ? tr('Paridade atendida') : tr('Paridade incompleta')) + '</span>'
                + '<span class="tb-lbl">' + esc(tr('%{n} membros ativos', { n: dados.total_membros_ativos || 0 })) + '</span>'
                + '</div>' + detHtml;
        } catch (_) {
            host.innerHTML = '<p class="tb-vazio">' + esc(tr('Não foi possível verificar a paridade do Comitê Gestor.')) + '</p>';
        }
    }

    function renderComposicaoRegional() {
        const host = document.getElementById('cf-composicao-regional-conteudo');
        if (!host) return;
        const ies = iesDaRede();
        const qtd = ies.length;
        if (!qtd) {
            host.innerHTML = '<p class="tb-vazio">' + esc(tr('Nenhuma IES cadastrada ainda.')) + '</p>';
            return;
        }
        const regioesPorSigla = {};
        (estado.dados.diagnostico || []).forEach(i => { if (i.sigla || i.id) regioesPorSigla[i.sigla || i.id] = i.regiao; });
        const regioes = new Set(ies.map(i => regioesPorSigla[i.sigla]).filter(Boolean));
        const minimas = qtd <= 4 ? 3 : 4;
        const prioritarias = ['norte', 'nordeste', 'centro-oeste'];
        const semAcentoLocal = v => String(v || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
        const possuiPrioritaria = Array.from(regioes).some(r => prioritarias.includes(semAcentoLocal(r)));
        const ok = regioes.size >= minimas && possuiPrioritaria;
        host.innerHTML = '<div class="cf-paridade-resumo">'
            + '<span class="bn-bolsa-status ' + (ok ? 'ativa' : 'expirada') + '">'
              + esc(ok ? tr('Composição regional atendida') : tr('Composição regional pendente')) + '</span>'
            + '<span class="tb-lbl">' + esc(tr('%{qtd} IES · %{n} de %{min} regiões exigidas', { qtd: qtd, n: regioes.size, min: minimas })) + '</span>'
            + (!possuiPrioritaria ? '<span class="tb-lbl">' + esc(tr('Falta IES do Norte, Nordeste ou Centro-Oeste')) + '</span>' : '')
            + '</div>';
    }

    function renderJanelasIndicacao() {
        const host = document.getElementById('cf-janelas-conteudo');
        const count = document.getElementById('cf-janelas-count');
        if (!host) return;
        const lista = (estado.dados.janelas_indicacao || []).slice()
            .sort((a, b) => (b.exercicio - a.exercicio) || String(a.janela).localeCompare(String(b.janela)));
        if (count) count.textContent = lista.length === 1 ? tr('1 registro') : tr('%{n} registros', { n: lista.length });
        const bolsas = Array.isArray(estado.dados.bolsas) ? estado.dados.bolsas : [];
        const pode = podeCadastrar();
        const exercicioDaBolsa = (b) => {
            if (b.exercicio != null && b.exercicio !== '') return Number(b.exercicio);
            if (b.ano != null && b.ano !== '') return Number(b.ano);
            if (b.data_inicio) {
                const y = parseInt(String(b.data_inicio).slice(0, 4), 10);
                if (!Number.isNaN(y)) return y;
            }
            return null;
        };
        const consumidasNaJanela = (j) => bolsas.filter(b => {
            if (!b) return false;
            const st = String(b.status || '').toLowerCase();
            if (st === 'cancelada' || st === 'rejeitada') return false;
            if (String(b.situacao_selecao || '').toLowerCase() === 'cadastro_reserva') return false;
            if (exercicioDaBolsa(b) !== Number(j.exercicio)) return false;
            if (b.janela && j.janela) return String(b.janela) === String(j.janela);
            return true;
        }).length;
        const filaReserva = bolsas.filter(b => b && String(b.situacao_selecao || '').toLowerCase() === 'cadastro_reserva');

        const tabelaJanelas = !lista.length
            ? '<p class="tb-vazio">' + esc(tr('Nenhuma janela parametrizada. As indicações de bolsa ficam livres até a primeira parametrização do exercício.')) + '</p>'
            : '<div class="tb-wrap"><table class="tb-tabela"><thead><tr>'
                + '<th>' + esc(tr('Exercício')) + '</th><th>' + esc(tr('Janela')) + '</th>'
                + '<th>' + esc(tr('Abertura')) + '</th><th>' + esc(tr('Encerramento')) + '</th>'
                + '<th>' + esc(tr('Reaberta até')) + '</th><th>' + esc(tr('Cotas previstas')) + '</th>'
                + '<th>' + esc(tr('Saldo consumido')) + '</th>'
                + '<th class="tb-col-acao" aria-label="' + esc(tr('Ações')) + '"></th></tr></thead><tbody>'
                + lista.map(j => {
                    const cons = consumidasNaJanela(j);
                    const prev = j.cotas_previstas != null ? Number(j.cotas_previstas) : null;
                    const saldoHtml = prev != null
                        ? '<span class="tb-badge ' + (cons >= prev ? 'tb-aviso' : 'tb-ok') + '">'
                          + esc(tr('%{cons} / %{prev} (saldo: %{saldo})', { cons, prev, saldo: Math.max(0, prev - cons) }))
                          + '</span>'
                        : '<span class="tb-badge tb-neutro">' + esc(tr('%{cons} consumida(s)', { cons })) + '</span>';
                    const btnRemover = pode
                        ? ' <button type="button" class="tb-btn tb-btn-perigo" data-remover-janela="' + esc(j.id) + '" aria-label="' + esc(tr('Excluir janela %{ex}', { ex: j.exercicio })) + '">' + esc(tr('Excluir')) + '</button>'
                        : '';
                    return '<tr>'
                        + '<td>' + esc(j.exercicio) + '</td>'
                        + '<td>' + esc(j.janela === '1_janela' ? tr('1ª janela') : tr('2ª janela')) + '</td>'
                        + '<td>' + esc(j.data_abertura || '—') + '</td>'
                        + '<td>' + esc(j.data_encerramento || '—') + '</td>'
                        + '<td>' + esc(j.reaberta_ate || '—') + '</td>'
                        + '<td>' + esc(prev != null ? prev : '—') + '</td>'
                        + '<td>' + saldoHtml + '</td>'
                        + '<td class="tb-col-acao"><button type="button" class="tb-btn tb-btn-secundario" data-editar-janela="' + esc(j.id) + '">' + esc(tr('Editar')) + '</button>' + btnRemover + '</td>'
                        + '</tr>';
                }).join('')
                + '</tbody></table></div>';

        const reservaHtml = '<div class="cf-janelas-reserva mt-3">'
            + '<div class="tb-cab"><div class="tb-cab-tit">'
              + '<h4>' + esc(tr('Fila de cadastro reserva')) + '</h4>'
              + '<span class="tb-contagem">' + esc(filaReserva.length === 1 ? tr('1 candidato') : tr('%{n} candidatos', { n: filaReserva.length })) + '</span>'
            + '</div></div>'
            + (!filaReserva.length
                ? '<p class="tb-vazio">' + esc(tr('Nenhum candidato em fila de cadastro reserva.')) + '</p>'
                : '<div class="tb-wrap"><table class="tb-tabela"><thead><tr>'
                    + '<th>' + esc(tr('Ordem')) + '</th><th>' + esc(tr('Beneficiário')) + '</th>'
                    + '<th>' + esc(tr('IES')) + '</th><th>' + esc(tr('Modalidade')) + '</th>'
                    + '<th>' + esc(tr('Exercício / Janela')) + '</th><th>' + esc(tr('Situação')) + '</th>'
                    + '</tr></thead><tbody>'
                    + filaReserva.map((b, idx) => '<tr>'
                        + '<td>' + (idx + 1) + 'º</td>'
                        + '<td>' + esc(b.beneficiario_nome || b.nome || '—') + '</td>'
                        + '<td>' + esc(b.instituicao_id || b.ies || '—') + '</td>'
                        + '<td>' + esc(b.modalidade || '—') + '</td>'
                        + '<td>' + esc((exercicioDaBolsa(b) || '—') + (b.janela ? ' · ' + (b.janela === '1_janela' ? tr('1ª janela') : tr('2ª janela')) : '')) + '</td>'
                        + '<td><span class="tb-badge tb-aviso">' + esc(tr('Cadastro reserva')) + '</span></td>'
                        + '</tr>').join('')
                    + '</tbody></table></div>')
            + '</div>';

        host.innerHTML = tabelaJanelas + reservaHtml;

        host.querySelectorAll('[data-editar-janela]').forEach(btn => {
            btn.addEventListener('click', () => abrirModalJanela(lista.find(j => String(j.id) === btn.getAttribute('data-editar-janela'))));
        });
        host.querySelectorAll('[data-remover-janela]').forEach(btn => {
            btn.addEventListener('click', async () => {
                const id = btn.getAttribute('data-remover-janela');
                if (!id || !window.confirm(tr('Deseja excluir esta janela de indicação?'))) return;
                const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
                btn.disabled = true;
                try {
                    const res = await fetch(`/api/${encodeURIComponent(rede)}/janelas_indicacao/${encodeURIComponent(id)}`, {
                        method: 'DELETE',
                        headers: tokenHeaders(),
                    });
                    if (!res.ok) {
                        const err = await res.json().catch(() => ({}));
                        throw new Error(err.detail || tr('Não foi possível excluir a janela.'));
                    }
                    await recarregar();
                } catch (e) {
                    btn.disabled = false;
                    window.alert((e && e.message) || tr('Não foi possível excluir a janela.'));
                }
            });
        });
    }

    function abrirModalJanela(janela) {
        const dlg = document.getElementById('cf-modal-janela');
        const form = document.getElementById('cf-form-janela');
        if (!dlg || !form) return;
        form.reset();
        form.id.value = janela ? janela.id : '';
        if (janela) {
            form.exercicio.value = janela.exercicio || '';
            form.janela.value = janela.janela || '1_janela';
            form.data_abertura.value = janela.data_abertura || '';
            form.data_encerramento.value = janela.data_encerramento || '';
            form.reaberta_ate.value = janela.reaberta_ate || '';
            form.cotas_previstas.value = janela.cotas_previstas != null ? janela.cotas_previstas : '';
        }
        if (typeof dlg.showModal === 'function') dlg.showModal();
        else dlg.setAttribute('open', '');
    }

    function ligarJanelasIndicacao() {
        const btn = document.getElementById('cf-btn-nova-janela');
        if (btn && !btn._ligado) {
            btn._ligado = true;
            btn.addEventListener('click', () => abrirModalJanela(null));
        }
        document.querySelectorAll('[data-modal-fechar]').forEach(b => {
            if (b._ligado) return;
            b._ligado = true;
            b.addEventListener('click', () => {
                const dlg = document.getElementById(b.getAttribute('data-modal-fechar'));
                if (dlg) dlg.close();
            });
        });
        const form = document.getElementById('cf-form-janela');
        if (form && !form._ligado) {
            form._ligado = true;
            form.addEventListener('submit', async ev => {
                ev.preventDefault();
                const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
                const fd = new FormData(form);
                const id = fd.get('id');
                const payload = {
                    exercicio: Number(fd.get('exercicio')),
                    janela: fd.get('janela'),
                    data_abertura: fd.get('data_abertura'),
                    data_encerramento: fd.get('data_encerramento'),
                    reaberta_ate: fd.get('reaberta_ate') || null,
                    cotas_previstas: fd.get('cotas_previstas') ? Number(fd.get('cotas_previstas')) : null,
                };
                const url = id
                    ? `/api/${encodeURIComponent(rede)}/janelas_indicacao/${encodeURIComponent(id)}`
                    : `/api/${encodeURIComponent(rede)}/janelas_indicacao`;
                const res = await fetch(url, {
                    method: id ? 'PUT' : 'POST',
                    headers: tokenHeaders(),
                    body: JSON.stringify(payload),
                });
                if (res.ok) {
                    const dlg = document.getElementById('cf-modal-janela');
                    if (dlg) dlg.close();
                    await recarregar();
                } else {
                    const err = await res.json().catch(() => ({}));
                    window.alert(err.detail || tr('Não foi possível salvar a janela.'));
                }
            });
        }
    }

    const ROTULOS_GRAU_PARENTESCO = {
        0: 'Cônjuge / companheiro(a)',
        1: '1º grau (pais, filhos)',
        2: '2º grau (irmãos, avós, netos)',
        3: '3º grau (tios, sobrinhos, bisavós, bisnetos)',
    };

    const ROTULOS_TIPO_PARENTESCO = {
        conjuge: 'Cônjuge / companheiro(a)',
        pai_mae: 'Pai / mãe',
        filho: 'Filho(a)',
        irmao: 'Irmão / irmã',
        avo_neto: 'Avô(ó) / neto(a)',
        tio_sobrinho: 'Tio(a) / sobrinho(a)',
        outro: 'Outro (até 3º grau)',
    };

    async function carregarVinculosParentesco() {
        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
        if (!rede) return [];
        try {
            const res = await fetch('/api/membros/' + encodeURIComponent(rede) + '/vinculos-parentesco', {
                credentials: 'same-origin',
                headers: tokenHeaders(),
            });
            if (!res.ok) return [];
            const dados = await res.json();
            return Array.isArray(dados) ? dados : [];
        } catch (_) {
            return [];
        }
    }

    function atualizarDatalistEmailsParentesco() {
        const dl = document.getElementById('cf-parentesco-emails');
        if (!dl) return;
        const vistos = new Set();
        const opts = [];
        (estado.dados.membros || []).forEach(m => {
            const email = String(m && m.email || '').trim().toLowerCase();
            if (!email || vistos.has(email)) return;
            vistos.add(email);
            const nome = String(m.nome || '').trim();
            opts.push('<option value="' + esc(email) + '">' + esc(nome ? (nome + ' · ' + email) : email) + '</option>');
        });
        dl.innerHTML = opts.join('');
    }

    function renderVinculosParentesco() {
        const host = document.getElementById('cf-parentesco-conteudo');
        const count = document.getElementById('cf-parentesco-count');
        const btnNovo = document.getElementById('cf-btn-novo-parentesco');
        if (!host) return;
        if (btnNovo) btnNovo.hidden = !podeCadastrar();
        const lista = Array.isArray(estado.vinculosParentesco) ? estado.vinculosParentesco : [];
        if (count) count.textContent = lista.length === 1 ? tr('1 registro') : tr('%{n} registros', { n: lista.length });
        atualizarDatalistEmailsParentesco();
        if (!lista.length) {
            host.innerHTML = '<p class="tb-vazio">' + esc(tr('Nenhum vínculo de parentesco declarado. Cadastre vínculos até 3º grau para ativar a trava de conflito de interesses nas indicações de bolsa.')) + '</p>';
            return;
        }
        const pode = podeCadastrar();
        host.innerHTML = '<div class="tb-wrap"><table class="tb-tabela"><thead><tr>'
            + '<th>' + esc(tr('1ª pessoa')) + '</th>'
            + '<th>' + esc(tr('2ª pessoa')) + '</th>'
            + '<th>' + esc(tr('Grau')) + '</th>'
            + '<th>' + esc(tr('Relação')) + '</th>'
            + '<th>' + esc(tr('Declarado por')) + '</th>'
            + (pode ? '<th class="tb-col-acao" aria-label="' + esc(tr('Ações')) + '"></th>' : '')
            + '</tr></thead><tbody>'
            + lista.map(v => {
                const grauRot = tr(ROTULOS_GRAU_PARENTESCO[v.grau] || (String(v.grau) + 'º grau'));
                const tipoRot = v.tipo ? tr(ROTULOS_TIPO_PARENTESCO[v.tipo] || v.tipo) : '—';
                const acao = pode
                    ? '<td class="tb-col-acao"><button type="button" class="tb-btn tb-btn-perigo" data-remover-parentesco="' + esc(v.id) + '" aria-label="' + esc(tr('Remover vínculo entre %{a} e %{b}', { a: v.email_a, b: v.email_b })) + '">' + esc(tr('Remover')) + '</button></td>'
                    : '';
                return '<tr>'
                    + '<td>' + esc(v.email_a) + '</td>'
                    + '<td>' + esc(v.email_b) + '</td>'
                    + '<td>' + esc(grauRot) + '</td>'
                    + '<td>' + esc(tipoRot) + '</td>'
                    + '<td>' + esc(v.declarado_por || '—') + '</td>'
                    + acao
                    + '</tr>';
            }).join('')
            + '</tbody></table></div>';

        host.querySelectorAll('[data-remover-parentesco]').forEach(btn => {
            btn.addEventListener('click', async () => {
                const id = btn.getAttribute('data-remover-parentesco');
                if (!id) return;
                if (!window.confirm(tr('Deseja remover este vínculo de parentesco?'))) return;
                const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
                btn.disabled = true;
                try {
                    const res = await fetch('/api/membros/' + encodeURIComponent(rede) + '/vinculos-parentesco/' + encodeURIComponent(id), {
                        method: 'DELETE',
                        credentials: 'same-origin',
                        headers: tokenHeaders(),
                    });
                    if (!res.ok) {
                        const err = await res.json().catch(() => ({}));
                        throw new Error(err.detail || tr('Não foi possível remover o vínculo.'));
                    }
                    await recarregar();
                } catch (e) {
                    btn.disabled = false;
                    window.alert((e && e.message) || tr('Não foi possível remover o vínculo.'));
                }
            });
        });
    }

    function abrirModalParentesco() {
        const dlg = document.getElementById('cf-modal-parentesco');
        const form = document.getElementById('cf-form-parentesco');
        const erro = document.getElementById('cf-parentesco-erro');
        if (!dlg || !form) return;
        form.reset();
        if (erro) { erro.textContent = ''; erro.hidden = true; }
        atualizarDatalistEmailsParentesco();
        if (typeof dlg.showModal === 'function') dlg.showModal();
        else dlg.setAttribute('open', '');
    }

    function ligarVinculosParentesco() {
        const btn = document.getElementById('cf-btn-novo-parentesco');
        if (btn && !btn._ligado) {
            btn._ligado = true;
            btn.addEventListener('click', abrirModalParentesco);
        }
        const form = document.getElementById('cf-form-parentesco');
        if (form && !form._ligado) {
            form._ligado = true;
            form.addEventListener('submit', async ev => {
                ev.preventDefault();
                const erro = document.getElementById('cf-parentesco-erro');
                const mostrarErro = (msg) => {
                    if (erro) { erro.textContent = msg; erro.hidden = false; }
                    else window.alert(msg);
                };
                if (erro) { erro.textContent = ''; erro.hidden = true; }
                const fd = new FormData(form);
                const emailA = String(fd.get('email_a') || '').trim().toLowerCase();
                const emailB = String(fd.get('email_b') || '').trim().toLowerCase();
                if (!emailA || !emailB) {
                    mostrarErro(tr('Informe os dois e-mails institucionais.'));
                    return;
                }
                if (emailA === emailB) {
                    mostrarErro(tr('Os dois e-mails do vínculo de parentesco devem ser distintos.'));
                    return;
                }
                const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
                const payload = {
                    email_a: emailA,
                    email_b: emailB,
                    grau: Number(fd.get('grau')),
                    tipo: String(fd.get('tipo') || '').trim() || null,
                };
                const btnSub = form.querySelector('button[type="submit"]');
                if (btnSub) btnSub.disabled = true;
                try {
                    const res = await fetch('/api/membros/' + encodeURIComponent(rede) + '/vinculos-parentesco', {
                        method: 'POST',
                        credentials: 'same-origin',
                        headers: tokenHeaders(),
                        body: JSON.stringify(payload),
                    });
                    if (!res.ok) {
                        const err = await res.json().catch(() => ({}));
                        throw new Error(err.detail || tr('Não foi possível salvar o vínculo de parentesco.'));
                    }
                    const dlg = document.getElementById('cf-modal-parentesco');
                    if (dlg) dlg.close();
                    await recarregar();
                } catch (e) {
                    mostrarErro((e && e.message) || tr('Não foi possível salvar o vínculo de parentesco.'));
                } finally {
                    if (btnSub) btnSub.disabled = false;
                }
            });
        }
    }

    let _onbRecolhido = false;

    function irParaAbaEstrutura(idx, alvoId) {
        const btn = document.querySelector('#cf-tabs-nav [data-cf-tab="' + idx + '"]');
        if (btn && estado.abaAtiva !== idx) btn.click();
        if (alvoId) {
            setTimeout(() => {
                const alvo = document.getElementById(alvoId);
                if (alvo) alvo.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 80);
        }
    }

    function renderOnboardingEstrutura() {
        const host = document.getElementById('cf-onboarding');
        if (!host) return;
        const ies = iesDaRede();
        const vig = (estado.rede && estado.rede.vigencia) || {};
        const temVig = Boolean(vig.inicio || vig.vigencia_inicio || (estado.rede && estado.rede.vigencia_inicio));
        const termos = estado.dados.termos || [];
        const membros = (estado.dados.membros || []).filter(m => m && m.ativo !== false);
        const temas = estado.dados.temas || [];
        const ppgs = estado.temaPpgs || [];
        const orc = estado.dados.orcamento || [];
        const janelas = estado.dados.janelas_indicacao || [];

        const etapas = [
            {
                titulo: tr('1. Vigência (2026–2031) e IES participantes'),
                detalhe: ies.length ? tr('%{n} IES cadastradas', { n: ies.length }) : tr('Cadastre as IES da rede e a vigência'),
                ok: temVig && ies.length > 0,
                aba: 0,
                alvo: 'cf-rede',
            },
            {
                titulo: tr('2. Termos de Adesão e Outorga (Anexos VIII e IX)'),
                detalhe: termos.length ? tr('%{n} termo(s) registrado(s)', { n: termos.length }) : tr('Registre o Termo de Outorga da Rede'),
                ok: termos.length > 0,
                aba: 2,
                alvo: 'cf-pane-inst-termos-reunioes',
            },
            {
                titulo: tr('3. Comitê Gestor e Administrativo (paridade)'),
                detalhe: membros.length ? tr('%{n} membro(s) ativo(s)', { n: membros.length }) : tr('Indique Pró-Reitor e RI por IES'),
                ok: membros.length > 0,
                aba: 2,
                alvo: 'cf-paridade-comite',
            },
            {
                titulo: tr('4. Temas Estratégicos e PPGs vinculados'),
                detalhe: temas.length ? tr('%{t} tema(s) · %{p} PPG(s)', { t: temas.length, p: ppgs.length }) : tr('Cadastre os temas e vincule PPGs'),
                ok: temas.length > 0 && ppgs.length > 0,
                aba: 0,
                alvo: 'cf-tab-pane-0',
            },
            {
                titulo: tr('5. Rateio Orçamentário e Janelas de Indicação'),
                detalhe: tr('%{o} lançamento(s) · %{j} janela(s)', { o: orc.length, j: janelas.length }),
                ok: orc.length > 0 && janelas.length > 0,
                aba: orc.length === 0 ? 1 : 2,
                alvo: orc.length === 0 ? 'cf-tab-pane-1' : 'cf-janelas-indicacao',
            },
        ];

        const feitas = etapas.filter(e => e.ok).length;
        const pct = Math.round(feitas / etapas.length * 100);
        const tudoOk = feitas === etapas.length;
        if (tudoOk && _onbRecolhido) {
            host.hidden = false;
            host.innerHTML = '<div class="cf-onb-head">'
                + '<div><h2 class="cf-onb-tit" id="cf-onb-tit">' + esc(tr('Configuração inicial da Rede concluída (5/5)')) + '</h2></div>'
                + '<button type="button" class="tb-btn tb-btn-sec" id="cf-onb-toggle">' + esc(tr('Mostrar roteiro')) + '</button>'
                + '</div>';
            document.getElementById('cf-onb-toggle')?.addEventListener('click', () => {
                _onbRecolhido = false;
                renderOnboardingEstrutura();
            });
            return;
        }

        host.hidden = false;
        host.innerHTML = '<div class="cf-onb-head">'
            + '<div>'
              + '<h2 class="cf-onb-tit" id="cf-onb-tit">' + esc(tr('Onboarding Único da Rede')) + '</h2>'
              + '<p class="cf-onb-sub">' + esc(tr('%{feitas} de %{total} etapas concluídas (%{pct}%)', { feitas, total: etapas.length, pct })) + '</p>'
            + '</div>'
            + (tudoOk ? '<button type="button" class="tb-btn tb-btn-sec" id="cf-onb-toggle">' + esc(tr('Recolher roteiro')) + '</button>' : '')
            + '</div>'
            + '<div class="cf-onb-barra" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100" aria-label="' + esc(tr('Progresso da configuração inicial da rede')) + '"><span data-style-w="' + pct + '%"></span></div>'
            + '<ol class="cf-onb-lista">'
            + etapas.map((e, idx) => '<li class="cf-onb-item' + (e.ok ? ' cf-onb-item--ok' : '') + '">'
                + '<div>'
                  + '<div class="cf-onb-item-top">'
                    + '<span class="cf-onb-num" aria-hidden="true">' + (e.ok ? '✓' : (idx + 1)) + '</span>'
                    + '<span class="cf-onb-item-tit">' + esc(e.titulo) + '</span>'
                  + '</div>'
                  + '<p class="cf-onb-item-det">' + esc(e.detalhe) + '</p>'
                + '</div>'
                + '<button type="button" class="tb-btn tb-btn-sec cf-onb-btn" data-onb-aba="' + e.aba + '" data-onb-alvo="' + esc(e.alvo) + '">'
                  + esc(e.ok ? tr('Revisar') : tr('Configurar'))
                + '</button>'
              + '</li>').join('')
            + '</ol>';

        document.getElementById('cf-onb-toggle')?.addEventListener('click', () => {
            _onbRecolhido = true;
            renderOnboardingEstrutura();
        });
        host.querySelectorAll('[data-onb-aba]').forEach(btn => {
            btn.addEventListener('click', () => {
                irParaAbaEstrutura(Number(btn.getAttribute('data-onb-aba')), btn.getAttribute('data-onb-alvo'));
            });
        });
    }

    const PESSOAS_VISIVEIS_MAX = 8;
    const _pessoasEstado = { busca: '', papel: '', expandido: false };

    const PAPEIS_DIRETORIO = [
        ['', tr('Todos')],
        ['comite_gestor', tr('Comitê Gestor')],
        ['comite_administrativo', tr('Comitê Administrativo')],
        ['coordenacao_tema', tr('Coordenação de Tema')],
        ['representante_ppg', tr('Representante de Programa')],
        ['responsavel_plano_acao', tr('Responsável pelo Plano de Ação')],
        ['beneficiario', tr('Beneficiário')],
    ];

    function iniciaisPessoa(nome) {
        const partes = String(nome || '').trim().split(/\s+/).filter(Boolean);
        if (!partes.length) return '?';
        if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
        return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
    }

    function rotuloPapelDir(papel) {
        const found = PAPEIS_DIRETORIO.find(p => p[0] === papel);
        return found ? found[1] : (papel || tr('Membro'));
    }

    function renderDiretorioPessoas() {
        if (estado.abaAtiva !== 2) return;
        const host = document.getElementById('cf-pessoas-conteudo');
        const countEl = document.getElementById('cf-pessoas-count');
        if (!host) return;

        const todas = (estado.dados.membros || [])
            .map(item => (item && item.dados ? item.dados : item) || {})
            .filter(d => d.ativo !== false && String(d.status || '').toLowerCase() !== 'inativo' && (d.nome || d.email))
            .map(d => ({
                nome: String(d.nome || d.email || '').trim(),
                email: String(d.email || '').trim(),
                ies: String(d.ies || d.ies_origem || '').trim(),
                cargo: String(d.cargo || d.funcao_rede || '').trim(),
                papel: String(d.papel || '').trim(),
            }))
            .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

        if (countEl) {
            countEl.textContent = todas.length === 1
                ? tr('1 pessoa com acesso ativo')
                : tr('%{n} pessoas com acesso ativo', { n: todas.length });
        }

        const q = _pessoasEstado.busca.trim().toLowerCase();
        const filtradas = todas.filter(p => {
            if (_pessoasEstado.papel && p.papel !== _pessoasEstado.papel) return false;
            if (q) {
                const hay = [p.nome, p.ies, p.cargo, p.email, rotuloPapelDir(p.papel)].join(' ').toLowerCase();
                if (hay.indexOf(q) < 0) return false;
            }
            return true;
        });

        const visiveis = _pessoasEstado.expandido ? filtradas : filtradas.slice(0, PESSOAS_VISIVEIS_MAX);
        const temMais = filtradas.length > PESSOAS_VISIVEIS_MAX;

        host.innerHTML = '<div class="cf-pessoas-controles">'
            + '<div class="cf-pessoas-busca-wrap">'
              + '<label for="cf-pessoas-busca" class="gv-sr">' + esc(tr('Buscar pessoa por nome, IES, cargo ou e-mail')) + '</label>'
              + '<input type="search" id="cf-pessoas-busca" class="cf-pessoas-busca" value="' + esc(_pessoasEstado.busca) + '" placeholder="' + esc(tr('Buscar por nome, IES, cargo ou e-mail…')) + '">'
            + '</div>'
            + '<div class="cf-pessoas-chips" role="group" aria-label="' + esc(tr('Filtrar por papel')) + '">'
              + PAPEIS_DIRETORIO.map(([val, lbl]) => {
                  const n = val ? todas.filter(p => p.papel === val).length : todas.length;
                  const ativo = _pessoasEstado.papel === val;
                  return '<button type="button" class="cf-pessoas-chip" data-pessoa-papel="' + esc(val) + '" aria-pressed="' + (ativo ? 'true' : 'false') + '">'
                      + esc(lbl) + ' (' + n + ')</button>';
              }).join('')
            + '</div>'
            + '</div>'
            + (visiveis.length
                ? '<ul class="cf-pessoas-lista">' + visiveis.map(p => {
                    const meta = [p.ies, p.cargo || rotuloPapelDir(p.papel)].filter(Boolean).join(' · ');
                    return '<li class="cf-pessoa-item">'
                        + '<span class="cf-pessoa-av" aria-hidden="true">' + esc(iniciaisPessoa(p.nome)) + '</span>'
                        + '<div class="cf-pessoa-info">'
                          + '<div class="cf-pessoa-nome">' + esc(p.nome) + '</div>'
                          + (meta ? '<div class="cf-pessoa-meta">' + esc(meta) + '</div>' : '')
                          + (p.email
                              ? '<div class="cf-pessoa-email-row"><span class="cf-pessoa-email">' + esc(p.email) + '</span>'
                                + '<button type="button" class="cf-pessoa-copiar" data-copiar-email="' + esc(p.email) + '" aria-label="' + esc(tr('Copiar e-mail de %{nome}', { nome: p.nome })) + '">'
                                + esc(tr('Copiar')) + '</button></div>'
                              : '')
                        + '</div>'
                      + '</li>';
                }).join('') + '</ul>'
                : '<p class="tb-vazio">' + esc(tr('Nenhuma pessoa encontrada para os filtros informados.')) + '</p>')
            + '<div class="cf-pessoas-rodape">'
              + '<p class="cf-pessoas-status" id="cf-pessoas-status" role="status" aria-live="polite"></p>'
              + (temMais
                  ? '<button type="button" class="tb-btn tb-btn-sec" id="cf-pessoas-expandir">'
                      + esc(_pessoasEstado.expandido
                          ? tr('Mostrar menos')
                          : tr('Ver todas (%{n})', { n: filtradas.length }))
                    + '</button>'
                  : '')
            + '</div>';

        const inputBusca = document.getElementById('cf-pessoas-busca');
        inputBusca?.addEventListener('input', () => {
            _pessoasEstado.busca = inputBusca.value;
            _pessoasEstado.expandido = false;
            renderDiretorioPessoas();
            const novo = document.getElementById('cf-pessoas-busca');
            if (novo) {
                novo.focus();
                novo.setSelectionRange(novo.value.length, novo.value.length);
            }
        });

        host.querySelectorAll('[data-pessoa-papel]').forEach(btn => {
            btn.addEventListener('click', () => {
                _pessoasEstado.papel = btn.getAttribute('data-pessoa-papel') || '';
                _pessoasEstado.expandido = false;
                renderDiretorioPessoas();
            });
        });

        document.getElementById('cf-pessoas-expandir')?.addEventListener('click', () => {
            _pessoasEstado.expandido = !_pessoasEstado.expandido;
            renderDiretorioPessoas();
        });

        host.querySelectorAll('[data-copiar-email]').forEach(btn => {
            btn.addEventListener('click', () => {
                const email = btn.getAttribute('data-copiar-email') || '';
                const statusEl = document.getElementById('cf-pessoas-status');
                const avisar = () => {
                    if (statusEl) statusEl.textContent = tr('E-mail copiado: %{email}', { email });
                };
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(email).then(avisar, avisar);
                } else {
                    avisar();
                }
            });
        });
    }

    function renderAbaGovernanca() {
        renderMembros();
        renderDiretorioPessoas();
        renderParidadeComite();
        renderComposicaoRegional();
        renderJanelasIndicacao();
        ligarJanelasIndicacao();
        renderVinculosParentesco();
        ligarVinculosParentesco();
    }

    function renderMembros() {
        if (estado.abaAtiva !== 2) return;
        const host = document.getElementById('cf-membros');
        if (!host || !window.CGT_MEMBROS_UI) return;
        window.CGT_MEMBROS_UI.render(host, {
            membros: estado.dados.membros || [],
            // Nome + coordenador indicado no tema (dica no cadastro de coordenação de tema).
            temas: (estado.dados.temas || []).filter(t => t.nome)
                .map(t => ({ id: t.id, nome: t.nome, coordenador: t.coordenador || '' })),
            // PPGs vinculados aos temas: lista do campo PPG (representante de PPG).
            ppgs: (estado.temaPpgs || []).map(p => ({ ies: p.ies, nome: p.nome_ppg, tema: p.tema_nome })),
            projetos: estado.dados.projetos || [],
            ies: iesDaRede(),
            podeCadastrar: podeCadastrar(),

            sessao: estado.sessao,
            aoMudar: recarregar,
        });
    }

    async function recarregar() {
        const [res, temaPpgs, vinculosParentesco, bolsas] = await Promise.all([
            Promise.all(COLECOES.map(n => carregar(n).catch(() => []))),
            carregarTemaPpgs(),
            carregarVinculosParentesco(),
            carregar('bolsas').catch(() => []),
        ]);
        COLECOES.forEach((n, i) => { estado.dados[n] = res[i] || []; });
        estado.dados.bolsas = Array.isArray(bolsas) ? bolsas : [];
        estado.temaPpgs = temaPpgs || [];
        estado.vinculosParentesco = vinculosParentesco || [];

        try {
            estado.rede = await window.CGT.configRede({ estrito: true });
            estado.redeIlegivel = false;
        } catch (e) {
            estado.rede = null;
            estado.redeIlegivel = true;
        }

        estado.instituicoes = window.CGT_LISTAS
            ? await window.CGT_LISTAS.instituicoes().catch(() => [])
            : [];

        estado.doEdital = window.CGT_LISTAS
            ? redeDoEdital(await window.CGT_LISTAS.redes().catch(() => []))
            : null;

        renderVigencia();
        renderOnboardingEstrutura();
        renderImplantacao();
        renderNominal();
        if (estado.abaAtiva === 2) { renderAbaGovernanca(); }
    }

    async function iniciar() {
        // Abas na topbar antes de qualquer await: no mobile a topbar está no fluxo e, movidas
        // depois dos dados, empurravam a sidebar já pintada (layout shift, tarefa 64).
        if (window.CGT && window.CGT.integrarAbasTopbar) window.CGT.integrarAbasTopbar('cf-tabs-nav');
        ligarAbasEstrutura(document.getElementById('cf-tabs-nav'));

        // Listas públicas de referência podem iniciar em paralelo à validação de sessão.
        const promInstituicoes = window.CGT_LISTAS ? window.CGT_LISTAS.instituicoes().catch(() => []) : Promise.resolve([]);
        const promRedes = window.CGT_LISTAS ? window.CGT_LISTAS.redes().catch(() => []) : Promise.resolve([]);

        await resolverSessao();
        if (!estado.liberado) { renderRestrito(); return; }

        // Fase 1: apenas dados da aba inicial (parentesco e bolsas ficam para Fase 2 em segundo plano).
        const [res, temaPpgs, redeRes, instituicoesRes, redesRes] = await Promise.all([
            Promise.all(COLECOES.map(n => carregar(n).catch(() => []))),
            carregarTemaPpgs(),
            window.CGT.configRede({ estrito: true }).then(r => ({ ok: true, data: r })).catch(() => ({ ok: false, data: null })),
            promInstituicoes,
            promRedes,
        ]);
        COLECOES.forEach((n, i) => { estado.dados[n] = res[i] || []; });
        estado.dados.bolsas = [];
        estado.temaPpgs = temaPpgs || [];
        estado.vinculosParentesco = [];

        estado.rede = redeRes.ok ? redeRes.data : null;
        estado.redeIlegivel = !redeRes.ok;
        estado.instituicoes = Array.isArray(instituicoesRes) ? instituicoesRes : [];
        estado.doEdital = window.CGT_LISTAS ? redeDoEdital(redesRes) : null;

        renderVigencia();
        renderOnboardingEstrutura();
        const estIni = document.getElementById('cf-estado-inicial');
        if (estIni) estIni.remove();
        const tabsSec = document.getElementById('cf-tabs-secao');
        if (tabsSec) tabsSec.hidden = false;
        estado.abasProntas = true;
        renderImplantacao();
        renderNominal();
        if (estado.abaAtiva === 2) { renderAbaGovernanca(); }
        document.dispatchEvent(new CustomEvent('cgt-pagina-pronta'));

        // Fase 2: dados exclusivos da aba Governança e Comitês.
        const [vinculosParentesco, bolsas] = await Promise.all([
            carregarVinculosParentesco(),
            carregar('bolsas').catch(() => []),
        ]);
        estado.dados.bolsas = Array.isArray(bolsas) ? bolsas : [];
        estado.vinculosParentesco = vinculosParentesco || [];
        if (estado.abaAtiva === 2) { renderAbaGovernanca(); }
    }

    if (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.aoMudar === 'function') {
        window.CGT_FILTROS_GLOBAIS.aoMudar(function () { recarregar(); });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
