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

  async function subirDocumento(tipo, arquivo, rede) {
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
    formData.append('categoria', 'membros');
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

  // Rótulos em .fc-rot: o formulário segue o padrão do modal pequeno
  // (enriquecerControles + CSS de form.fc-modal-padrao), inclusive o "opcional" automático.
  function formularioHTML(temas, projetos, iesFixa, ies) {
    const ts = (temas || []).map(t => (typeof t === 'string' ? { nome: t } : t)).filter(t => t && t.nome);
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
            + FUNCOES_REDE.map(f => '<option value="' + f.id + '">' + esc(tr(f.curto || f.label)) + '</option>').join('')
          + '</select>'
        + '</label>'
      + '</div>'
      + '<div class="mb-linha" id="mb-escopo-tema" hidden>'
        + (ts.length
          // Nomes longos: lista comum, não segmentado (data-sem-enriquecer).
          ? '<label><span class="fc-rot">' + esc(tr('Tema')) + '</span>'
              + '<select name="tema_id" data-sem-enriquecer>'
                + '<option value="">' + esc(tr('Selecione o tema…')) + '</option>'
                + ts.map(t => '<option value="' + esc(t.nome) + '" data-coord="' + esc(t.coordenador || '') + '">'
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
    const escopoTxt = m.tema_id
      ? tr('Tema: %{valor}', { valor: m.tema_id })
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
    const acoesHTML = '<div class="cf-dropdown-wrap">'
      + '<button type="button" class="cf-dropdown-btn" data-cf-dropdown-trigger aria-haspopup="true" aria-expanded="false" title="' + esc(tr('Ações')) + '">'
        + '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="3" r="1.6"/><circle cx="8" cy="8" r="1.6"/><circle cx="8" cy="13" r="1.6"/></svg>'
      + '</button>'
      + '<div class="cf-dropdown-menu" role="menu" hidden>'
        + '<button type="button" class="cf-dropdown-item" role="menuitem" data-editar="' + uidAttr + '">'
          + '<i class="fi fi-rr-pencil" aria-hidden="true"></i> ' + esc(tr('Editar vínculo'))
        + '</button>'
        + (ativo && pendente
          ? '<button type="button" class="cf-dropdown-item" role="menuitem" data-reenviar="' + esc(m.email || m.id) + '">'
              + '<i class="fi fi-rr-envelope" aria-hidden="true"></i> ' + esc(tr('Reenviar convite'))
            + '</button>'
          : '')
        + (ativo
          ? '<button type="button" class="cf-dropdown-item cf-dropdown-item-danger" role="menuitem" data-encerrar="' + uidAttr + '">'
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
      return '<div class="cgt-vazio"><i class="fi fi-rr-users" aria-hidden="true"></i>'
        + '<strong>' + esc(tr('Nenhum membro registrado.')) + '</strong>'
        + '<span>' + tr('Utilize a opção <b>Cadastrar membro</b> para incluir integrantes do Comitê Gestor e coordenações.') + '</span>'
        + '<button type="button" class="tb-btn tb-btn-primario mt-10" id="mb-btn-vazio-cadastrar">'
          + '<i class="fi fi-rr-plus" aria-hidden="true"></i> ' + esc(tr('Cadastrar primeiro membro'))
        + '</button>'
        + '</div>';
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
      if (!dlg) return;
      if (typeof dlg.close === 'function') dlg.close();
      else dlg.removeAttribute('open');
    }

    function abrirDialog(dlg) {
      if (!dlg || dlg.open) return;
      if (typeof dlg.showModal === 'function') dlg.showModal();
      else dlg.setAttribute('open', '');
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
      const modoEdicao = form.elements.modo_edicao.value === 'editar';
      const m = modoEdicao ? null : membroAtivoPorEmail(form.elements.email.value);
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
      const modoEdicao = form.elements.modo_edicao.value === 'editar';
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
        && (modoEdicao || !membroAtivoPorEmail(email.value))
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

    function abrirEncerrar(m) {
      if (!formEncerrar || !m) return;
      formEncerrar.reset();
      formEncerrar.elements.uid.value = m.id || m.email || '';
      formEncerrar.elements.email.value = m.email || '';
      formEncerrar.elements.data_fim.value = dataHojeISO();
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
      if (!dlg) return;
      dlg.addEventListener('click', (ev) => {
        // Só o fundo (alvo = o próprio <dialog>) fecha: o input.click() do campo de arquivo
        // gera um clique sintético em (0,0), que pela posição pareceria "fora".
        if (ev.target !== dlg) return;
        const rect = dlg.getBoundingClientRect();
        const inside = rect.top <= ev.clientY && ev.clientY <= rect.top + rect.height
          && rect.left <= ev.clientX && ev.clientX <= rect.left + rect.width;
        if (!inside) fecharDialog(dlg);
      });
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

        const modoEdicao = form.elements.modo_edicao.value === 'editar';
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

        status.textContent = modoEdicao ? tr('Salvando…') : tr('Cadastrando…');
        status.className = 'mb-status';
        const r = modoEdicao
          ? await window.CGT_CALL.alterarMembro(dados)
          : await window.CGT_CALL.cadastrarMembro(dados);

        if (r.ok) {
          recado = {
            tipo: 'ok',
            texto: modoEdicao
              ? tr('Vínculo atualizado com sucesso.')
              : tr('Cadastrado. Convite enviado para %{email}.', { email: dados.email }),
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

        status.textContent = tr('Encerrando mandato…');
        status.className = 'mb-status';
        const r = await window.CGT_CALL.desativarMembro({
          rede: window.CGT.REDE,
          uid,
          email,
          data_fim,
          motivo_saida,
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

    return { abrirNovo, abrirEdicao, abrirEncerrar };
  }

  function ligarListaEBarra(host, ctx, modais) {
    const lista = host.querySelector('#mb-lista');
    const membros = ctx.membros || [];
    const iesCatalogo = ctx.ies || [];

    const atualizarLista = () => {
      if (lista) lista.innerHTML = listaHTML(membros, iesCatalogo);
      const cnt = host.querySelector('#mb-contagem-visiveis');
      if (cnt) {
        const n = filtrarMembros(membros).length;
        cnt.textContent = n === 1 ? tr('%{n} vínculo', { n }) : tr('%{n} vínculos', { n });
      }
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
    const listaSiglas = opcoesIesFiltro(membros, iesCatalogo, iesFixa);
    const visiveisCount = filtrarMembros(membros).length;

    host.innerHTML = '<div class="tb-cab">'
        + '<div class="tb-cab-tit">'
          + '<h3>' + (iesFixa ? esc(tr('Membros da %{ies}', { ies: iesFixa })) : esc(tr('Membros da rede'))) + '</h3>'
          + '<span class="tb-contagem" id="mb-contagem-visiveis">' + esc(visiveisCount === 1 ? tr('%{n} vínculo', { n: visiveisCount }) : tr('%{n} vínculos', { n: visiveisCount })) + '</span>'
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
