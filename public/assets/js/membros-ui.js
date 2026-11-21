(function () {
  'use strict';

  const FUNCOES_REDE = [
    {
      id: 'comite_gestor_prpg',
      label: 'Comitê Gestor — Pró-Reitor(a)',
      badge: 'Comitê Gestor PRPG',
      badgeClass: 'mb-funcao-badge--prpg',
      papel: 'comite_gestor',
      doc: true,
    },
    {
      id: 'comite_gestor_ri',
      label: 'Comitê Gestor — Responsável RI',
      badge: 'Comitê Gestor RI',
      badgeClass: 'mb-funcao-badge--ri',
      papel: 'comite_gestor',
      doc: true,
    },
    {
      id: 'comite_administrativo',
      label: 'Comitê Administrativo',
      badge: 'Comitê Administrativo',
      badgeClass: 'mb-funcao-badge--adm',
      papel: 'comite_administrativo',
      doc: true,
    },
    {
      id: 'coord_tema',
      label: 'Coordenador(a) de Tema',
      badge: 'Coordenador de Tema',
      badgeClass: 'mb-funcao-badge--tema',
      papel: 'coord_tema',
      doc: true,
      exigeTema: true,
    },
    {
      id: 'representante_ppg',
      label: 'Representante de PPG',
      badge: 'Representante de PPG',
      badgeClass: 'mb-funcao-badge--ppg',
      papel: 'representante_ppg',
      doc: false,
      exigePpg: true,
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
    if (m.papel === 'representante_ppg') return 'representante_ppg';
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
    if (f) return { texto: f.badge, cls: f.badgeClass };
    if (fId === 'comite_gestor') return { texto: 'Comitê Gestor', cls: 'mb-funcao-badge--cg' };
    if (fId === 'coord_projeto') return { texto: 'Coord. de Projeto', cls: 'mb-funcao-badge--tema' };
    return { texto: window.CGT.papelLabel(fId) || fId || 'Membro', cls: 'mb-funcao-badge--cg' };
  }

  function rotulo(id) {
    const f = funcaoDe(id);
    if (f) return f.label;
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
      throw new Error('"' + arquivo.name + '" passa de 10 MB.');
    }
    if (!TIPOS_OK.test(arquivo.type)) {
      throw new Error('"' + arquivo.name + '" não é PDF nem imagem.');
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
      throw new Error(err.detail || 'Falha ao subir comprovante.');
    }
    const data = await res.json();
    return data.id;
  }

  function campoIesHTML(iesFixa, ies) {
    if (iesFixa) {
      return '<label>IES de origem<span class="mb-req">*</span>'
        + '<input type="text" name="ies_origem" required value="' + esc(iesFixa) + '"'
        + ' readonly title="Você cadastra na sua instituição">'
        + '</label>';
    }
    if (!ies.length) {
      return '<div class="mb-vazio-dep">'
        + '<strong>Nenhuma IES cadastrada ainda.</strong> '
        + 'Cadastre as IES da Rede na Aba 1 antes de vincular membros.'
        + '</div>';
    }
    return '<label>IES de origem<span class="mb-req">*</span>'
      + '<select name="ies_origem" required>'
      + '<option value="">Selecione a IES…</option>'
      + ies.map(i => '<option value="' + esc(i.sigla) + '">' + esc(i.sigla)
        + (i.nome ? ' — ' + esc(i.nome) : '') + '</option>').join('')
      + '</select>'
      + '</label>';
  }

  function formularioHTML(temas, projetos, iesFixa, ies) {
    return ''
      + '<form class="mb-form" id="mb-form">'
      + '<input type="hidden" name="modo_edicao" value="">'
      + '<input type="hidden" name="uid_edicao" value="">'
      + '<div class="mb-linha">'
        + '<label>E-mail institucional<span class="mb-req">*</span>'
          + '<input type="email" name="email" required placeholder="pessoa@instituicao.br">'
        + '</label>'
        + campoIesHTML(iesFixa, ies)
      + '</div>'
      + '<div class="mb-linha">'
        + '<label>Função na Rede<span class="mb-req">*</span>'
          + '<select name="funcao_rede" id="mb-funcao-rede" required>'
            + '<option value="">Escolha a função…</option>'
            + FUNCOES_REDE.map(f => '<option value="' + f.id + '">' + esc(f.label) + '</option>').join('')
          + '</select>'
        + '</label>'
        + '<label class="mb-somente-edicao" hidden>Nome completo'
          + '<input type="text" name="nome" placeholder="Completado pelo membro em Meus dados">'
        + '</label>'
      + '</div>'
      + '<div class="mb-linha mb-somente-edicao" hidden>'
        + '<label>Cargo na IES de origem'
          + '<input type="text" name="cargo" placeholder="Ex.: Pró-Reitor de Pós-Graduação, Diretor de RI">'
        + '</label>'
        + '<label>Data de início da vigência'
          + '<input type="date" name="data_inicio" value="' + dataHojeISO() + '">'
        + '</label>'
      + '</div>'
      + '<div class="mb-linha" id="mb-escopo-tema" hidden>'
        + (temas.length
          ? '<label>Tema estratégico<span class="mb-req">*</span>'
              + '<select name="tema_id">'
                + '<option value="">Selecione o tema…</option>'
                + temas.map(t => '<option value="' + esc(t) + '">' + esc(t) + '</option>').join('')
              + '</select>'
            + '</label>'
          : '<div class="mb-vazio-dep">'
              + '<strong>Nenhum tema cadastrado ainda.</strong> '
              + 'Cadastre os temas na Aba 1 ou no <a href="../plano-acao/">Plano de Ação</a>.'
            + '</div>')
      + '</div>'
      + '<div class="mb-linha mb-somente-edicao" id="mb-escopo-ppg" hidden>'
        + '<label>PPG vinculado'
          + '<input type="text" name="ppg" placeholder="Ex.: PPG em Ciências Ambientais">'
        + '</label>'
      + '</div>'
      + '<div class="mb-linha mb-somente-edicao" hidden>'
        + '<label>Currículo Lattes (URL)'
          + '<input type="url" name="lattes" placeholder="https://lattes.cnpq.br/...">'
        + '</label>'
        + '<label>ORCID'
          + '<input type="text" name="orcid" placeholder="0000-0000-0000-0000">'
        + '</label>'
      + '</div>'
      + '<fieldset class="mb-doc mb-somente-edicao" id="mb-doc" hidden>'
        + '<legend>Documento comprobatório</legend>'
        + '<div class="mb-linha">'
          + '<label>Tipo'
            + '<select name="documento_tipo">'
              + '<option value="">Enviar depois</option>'
              + TIPOS_DOC.map(t => '<option value="' + t.id + '">' + esc(t.label) + '</option>').join('')
            + '</select>'
          + '</label>'
          + '<label>Arquivo'
            + '<input type="file" name="documento_arquivo" class="mb-arquivo" accept="application/pdf,image/*">'
            + '<small class="mb-dica">PDF ou imagem, até 10 MB.</small>'
          + '</label>'
        + '</div>'
      + '</fieldset>'
      + '<div class="mb-modal-foot">'
        + '<button type="button" class="tb-btn tb-btn-sec" id="mb-btn-cancelar-modal">Cancelar</button>'
        + '<button type="submit" class="tb-btn tb-btn-primario" id="mb-btn-submit-modal">Cadastrar e enviar convite</button>'
        + '<span class="mb-status" id="mb-status" role="status" aria-live="polite"></span>'
      + '</div>'
      + '</form>';
  }

  function modalEncerrarHTML() {
    return ''
      + '<dialog class="mb-modal" id="mb-modal-encerrar" aria-labelledby="mb-modal-encerrar-tit">'
        + '<div class="mb-modal-caixa">'
          + '<div class="mb-modal-header">'
            + '<div>'
              + '<h3 id="mb-modal-encerrar-tit">Encerrar mandato</h3>'
              + '<span class="mb-modal-subt" id="mb-encerrar-subt">Registrar término de vigência do membro na rede</span>'
            + '</div>'
            + '<button type="button" class="mb-modal-fechar" id="mb-btn-fechar-encerrar" aria-label="Fechar modal">'
              + '<i class="fi fi-rr-cross" aria-hidden="true"></i>'
            + '</button>'
          + '</div>'
          + '<div class="mb-modal-body">'
            + '<form class="mb-form" id="mb-form-encerrar">'
              + '<input type="hidden" name="uid" value="">'
              + '<input type="hidden" name="email" value="">'
              + '<div class="mb-linha">'
                + '<label>Data de término<span class="mb-req">*</span>'
                  + '<input type="date" name="data_fim" required value="' + dataHojeISO() + '">'
                + '</label>'
                + '<label>Motivo do encerramento<span class="mb-req">*</span>'
                  + '<input type="text" name="motivo_saida" required placeholder="Ex.: Término de mandato, Substituição na IES">'
                + '</label>'
              + '</div>'
              + '<div class="mb-modal-foot">'
                + '<button type="button" class="tb-btn tb-btn-sec" id="mb-btn-cancelar-encerrar">Cancelar</button>'
                + '<button type="submit" class="tb-btn tb-btn-primario" id="mb-btn-confirmar-encerrar">Confirmar encerramento</button>'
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
      ? ('Tema: ' + m.tema_id)
      : (m.ppg ? ('PPG: ' + m.ppg) : (m.projeto_id ? ('Projeto: ' + m.projeto_id) : ''));

    const inicioFmt = formatarMesAno(m.data_inicio || m.cadastrado_em);
    const fimFmt = formatarMesAno(m.data_fim);

    const pessoaHTML = '<div class="mb-pessoa">'
      + '<div class="mb-pessoa-topo">'
        + (nomeOk
          ? '<span class="mb-pessoa-nome">' + esc(m.nome) + '</span>'
          : '<span class="mb-pessoa-nome mb-pessoa-nome--vazio">Nome não informado</span>')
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
          + '<span class="mb-status-pill mb-status-pill--anterior">Anterior</span>'
          + ((inicioFmt || fimFmt)
            ? '<span class="mb-vigencia-datas">' + esc((inicioFmt || '?') + ' – ' + (fimFmt || '?')) + '</span>'
            : '')
        + '</div>'
      : (pendente
        ? '<div class="mb-vigencia-wrap">'
            + '<span class="mb-badge-pendente">Convite pendente</span>'
          + '</div>'
        : '<div class="mb-vigencia-wrap">'
            + '<span class="mb-status-pill mb-status-pill--ativo">Ativo</span>'
            + (inicioFmt ? '<span class="mb-vigencia-datas">Desde ' + esc(inicioFmt) + '</span>' : '')
          + '</div>');

    const uidAttr = esc(m.id || m.email || '');
    const acoesHTML = '<div class="cf-dropdown-wrap">'
      + '<button type="button" class="cf-dropdown-btn" data-cf-dropdown-trigger aria-haspopup="true" aria-expanded="false" title="Ações">'
        + '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="3" r="1.6"/><circle cx="8" cy="8" r="1.6"/><circle cx="8" cy="13" r="1.6"/></svg>'
      + '</button>'
      + '<div class="cf-dropdown-menu" role="menu" hidden>'
        + '<button type="button" class="cf-dropdown-item" role="menuitem" data-editar="' + uidAttr + '">'
          + '<i class="fi fi-rr-pencil" aria-hidden="true"></i> Editar vínculo'
        + '</button>'
        + (ativo && pendente
          ? '<button type="button" class="cf-dropdown-item" role="menuitem" data-reenviar="' + esc(m.email || m.id) + '">'
              + '<i class="fi fi-rr-envelope" aria-hidden="true"></i> Reenviar convite'
            + '</button>'
          : '')
        + (ativo
          ? '<button type="button" class="cf-dropdown-item cf-dropdown-item-danger" role="menuitem" data-encerrar="' + uidAttr + '">'
              + '<i class="fi fi-rr-user-xmark" aria-hidden="true"></i> Encerrar mandato'
            + '</button>'
          : '')
      + '</div>'
      + '</div>';

    return '<tr' + (!ativo ? ' class="mb-inativo"' : '') + '>'
      + '<td>' + pessoaHTML + '</td>'
      + '<td><span class="mb-funcao-badge ' + badgeInfo.cls + '">' + esc(badgeInfo.texto) + '</span></td>'
      + '<td>' + vinculoHTML + '</td>'
      + '<td>' + vigenciaHTML + '</td>'
      + '<td class="mb-acoes-td" style="text-align: right;">' + acoesHTML + '</td>'
      + '</tr>';
  }

  function listaHTML(membros, iesCatalogo) {
    if (!membros.length) {
      if (window.CGT.motivoDe && window.CGT.motivoDe('membros')) {
        const caixa = document.createElement('div');
        window.CGT.vazio(caixa, 'membros', 'uma pessoa com papel nesta rede');
        return caixa.innerHTML;
      }
      return '<div class="cgt-vazio"><i class="fi fi-rr-users" aria-hidden="true"></i>'
        + '<strong>Nenhum membro registrado.</strong>'
        + '<span>Utilize a opção <b>Cadastrar membro</b> para incluir integrantes do Comitê Gestor e coordenações.</span>'
        + '<button type="button" class="tb-btn tb-btn-primario" id="mb-btn-vazio-cadastrar" style="margin-top: 10px;">'
          + '<i class="fi fi-rr-plus" aria-hidden="true"></i> Cadastrar primeiro membro'
        + '</button>'
        + '</div>';
    }

    const visiveis = filtrarMembros(membros);
    if (!visiveis.length) {
      return '<p class="tb-nada">Nenhum membro encontrado com os filtros selecionados.</p>';
    }

    const grupos = ordenarEAgruparPorIes(visiveis, iesCatalogo);
    const corpoHTML = grupos.map(g => {
      const papelNorm = String(g.papel || '').toLowerCase();
      const badgePapel = g.sigla === 'Sem IES'
        ? ''
        : (papelNorm === 'coordenadora'
          ? '<span class="tb-badge tb-ok">Coordenadora</span>'
          : '<span class="tb-badge tb-neutro">Associada</span>');

      const headerRow = '<tr class="mb-ies-grupo-row">'
        + '<td colspan="5">'
          + '<div class="mb-ies-grupo-cab">'
            + '<div class="mb-ies-grupo-esq">'
              + '<span class="mb-ies-sigla">' + esc(g.sigla) + '</span>'
              + (g.nome ? '<span class="mb-ies-nome">— ' + esc(g.nome) + '</span>' : '')
              + badgePapel
            + '</div>'
            + '<span class="mb-ies-qtd">' + g.itens.length + (g.itens.length === 1 ? ' membro' : ' membros') + '</span>'
          + '</div>'
        + '</td>'
        + '</tr>';

      return headerRow + g.itens.map(renderLinhaMembroHTML).join('');
    }).join('');

    return '<div class="tb-wrap"><table class="tb-tabela mb-tabela">'
      + '<thead><tr>'
        + '<th>Pessoa</th>'
        + '<th>Função na rede</th>'
        + '<th>Vínculo / cargo</th>'
        + '<th>Vigência / status</th>'
        + '<th style="width: 48px; text-align: right;" aria-label="Ações"></th>'
      + '</tr></thead>'
      + '<tbody>' + corpoHTML + '</tbody></table></div>';
  }

  function linhasExport(membros) {
    const cab = [
      'Nome', 'E-mail', 'Lattes', 'Função na Rede', 'IES',
      'Cargo na IES', 'Tema / PPG', 'Vigência', 'Início', 'Término',
    ];
    const linhas = filtrarMembros(membros).map(m => [
      temNomePreenchido(m) ? m.nome : '',
      m.email || '',
      m.lattes || '',
      badgeFuncaoInfo(m).texto,
      m.ies_origem || m.ies || '',
      achatar(m.cargo),
      m.tema_id || m.ppg || m.projeto_id || '',
      m.ativo === false ? 'Anterior' : 'Ativo',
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
      if (!dlg) return;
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

      if (escTema) escTema.hidden = !(f && f.exigeTema);
      if (escPpg) escPpg.hidden = !(modoEdicao && f && f.exigePpg);
      if (docField) docField.hidden = !(modoEdicao && f && f.doc);
    }

    function abrirNovo() {
      if (!form) return;
      form.reset();
      form.elements.modo_edicao.value = '';
      form.elements.uid_edicao.value = '';
      form.elements.email.readOnly = false;
      form.elements.data_inicio.value = dataHojeISO();
      const tit = host.querySelector('#mb-modal-titulo');
      const subt = host.querySelector('#mb-modal-subt');
      const btnSub = host.querySelector('#mb-btn-submit-modal');
      const st = host.querySelector('#mb-status');
      if (tit) tit.textContent = 'Cadastrar membro';
      if (subt) subt.textContent = 'Incluir integrante do Comitê Gestor, Administrativo ou coordenações';
      if (btnSub) btnSub.textContent = 'Cadastrar e enviar convite';
      if (st) { st.textContent = ''; st.className = 'mb-status'; }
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
      form.elements.nome.value = temNomePreenchido(m) ? m.nome : '';
      if (form.elements.ies_origem) {
        form.elements.ies_origem.value = m.ies_origem || m.ies || '';
      }
      const fId = resolverFuncaoId(m);
      form.elements.funcao_rede.value = funcaoDe(fId) ? fId : (m.papel === 'comite_gestor' ? 'comite_gestor_prpg' : '');
      form.elements.cargo.value = achatar(m.cargo) || '';
      form.elements.lattes.value = m.lattes || '';
      if (form.elements.orcid) form.elements.orcid.value = m.orcid || '';
      form.elements.data_inicio.value = (m.data_inicio || (m.cadastrado_em ? m.cadastrado_em.slice(0, 10) : '')) || '';
      if (form.elements.tema_id) form.elements.tema_id.value = m.tema_id || '';
      if (form.elements.ppg) form.elements.ppg.value = m.ppg || '';

      const tit = host.querySelector('#mb-modal-titulo');
      const subt = host.querySelector('#mb-modal-subt');
      const btnSub = host.querySelector('#mb-btn-submit-modal');
      const st = host.querySelector('#mb-status');
      if (tit) tit.textContent = 'Editar vínculo';
      if (subt) subt.textContent = 'Atualizar função, cargo, vínculo ou dados do membro na rede';
      if (btnSub) btnSub.textContent = 'Salvar alterações';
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
      if (subt) subt.textContent = 'Encerrar mandato de ' + (temNomePreenchido(m) ? m.nome : m.email);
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
        const rect = dlg.getBoundingClientRect();
        const inside = rect.top <= ev.clientY && ev.clientY <= rect.top + rect.height
          && rect.left <= ev.clientX && ev.clientX <= rect.left + rect.width;
        if (!inside) fecharDialog(dlg);
      });
    });

    if (form) {
      form.elements.funcao_rede.addEventListener('change', ajustarEscopos);
      ajustarEscopos();

      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const status = host.querySelector('#mb-status');
        const funcaoId = form.elements.funcao_rede.value;
        const f = funcaoDe(funcaoId);
        if (!f) {
          status.textContent = 'Selecione a Função na Rede.';
          status.className = 'mb-status mb-erro';
          return;
        }
        if (!form.elements.ies_origem || !form.elements.ies_origem.value.trim()) {
          status.textContent = 'Selecione a IES de origem.';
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
          dados.nome = form.elements.nome.value.trim() || null;
          dados.cargo = form.elements.cargo.value.trim() || null;
          dados.lattes = form.elements.lattes.value.trim() || null;
          dados.orcid = form.elements.orcid ? (form.elements.orcid.value.trim() || null) : null;
          dados.data_inicio = form.elements.data_inicio.value || null;
        }
        if (f.exigeTema) {
          if (!form.elements.tema_id || !form.elements.tema_id.value) {
            status.textContent = 'Selecione o tema estratégico.';
            status.className = 'mb-status mb-erro';
            return;
          }
          dados.tema_id = form.elements.tema_id.value;
        }
        if (modoEdicao && f.exigePpg && form.elements.ppg) {
          dados.ppg = form.elements.ppg.value.trim() || null;
        }
        if (modoEdicao && f.doc) {
          const campo = form.elements.documento_arquivo;
          const arquivo = campo && campo.files && campo.files[0];
          const tipo = form.elements.documento_tipo.value;
          if (!arquivo && tipo) {
            status.textContent = 'Escolha o arquivo do documento, ou marque "Enviar depois".';
            status.className = 'mb-status mb-erro';
            return;
          }
          if (arquivo && !tipo) {
            status.textContent = 'Informe o tipo do documento anexado.';
            status.className = 'mb-status mb-erro';
            return;
          }
          if (arquivo && tipo) {
            status.textContent = 'Enviando documento…';
            status.className = 'mb-status';
            try {
              const caminho = await subirDocumento(tipo, arquivo, window.CGT.REDE);
              dados.documento = caminho;
              dados.documento_id = caminho;
            } catch (e) {
              status.textContent = 'Falha no upload: ' + (e && e.message ? e.message : e);
              status.className = 'mb-status mb-erro';
              return;
            }
          }
        }

        status.textContent = modoEdicao ? 'Salvando…' : 'Cadastrando…';
        status.className = 'mb-status';
        const r = modoEdicao
          ? await window.CGT_CALL.alterarMembro(dados)
          : await window.CGT_CALL.cadastrarMembro(dados);

        if (r.ok) {
          recado = {
            tipo: 'ok',
            texto: modoEdicao
              ? 'Vínculo atualizado com sucesso.'
              : ('Cadastrado. Convite enviado para ' + dados.email + '.'),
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

        status.textContent = 'Encerrando mandato…';
        status.className = 'mb-status';
        const r = await window.CGT_CALL.desativarMembro({
          rede: window.CGT.REDE,
          uid,
          email,
          data_fim,
          motivo_saida,
        });
        if (r.ok) {
          recado = { tipo: 'ok', texto: 'Mandato encerrado. O membro foi movido para "Membros anteriores".' };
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
        cnt.textContent = n + (n === 1 ? ' vínculo' : ' vínculos');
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
          btnReenviar.textContent = 'Enviando…';
          const r = await window.CGT_CALL.reenviarConvite({
            rede: window.CGT.REDE,
            email: emailAlvo,
          });
          if (r.ok) {
            btnReenviar.textContent = 'Convite reenviado';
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
        + '<h3>Membros da rede</h3></div></div>'
        + '<div class="cf-restrito"><i class="fi fi-rr-lock" aria-hidden="true"></i><div>'
        + '<strong>Cadastro restrito ao Comitê Administrativo.</strong>'
        + '<p>Quem cadastra o Comitê Gestor e os coordenadores é o Comitê '
        + 'Administrativo da rede. Se você deveria ter esse papel, procure quem '
        + 'administra a rede.</p></div></div>';
      return;
    }

    const s = ctx.sessao;
    const iesFixa = (s && s.papel === 'comite_administrativo'
      && s.coordenadora !== true && s.ies_origem) ? s.ies_origem : null;

    const membros = ctx.membros || [];
    const iesCatalogo = ctx.ies || [];
    const listaSiglas = opcoesIesFiltro(membros, iesCatalogo, iesFixa);
    const visiveisCount = filtrarMembros(membros).length;

    host.innerHTML = '<div class="tb-cab">'
        + '<div class="tb-cab-tit">'
          + '<h3>Membros ' + (iesFixa ? 'da ' + esc(iesFixa) : 'da rede') + '</h3>'
          + '<span class="tb-contagem" id="mb-contagem-visiveis">' + visiveisCount + (visiveisCount === 1 ? ' vínculo' : ' vínculos') + '</span>'
        + '</div>'
        + '<div class="tb-cab-acoes">'
          + (membros.length
            ? '<details class="tb-export-menu">'
                + '<summary class="tb-btn tb-export-btn" title="Exportar lista de membros">'
                  + '<i class="fi fi-rr-download" aria-hidden="true"></i> Exportar '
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
          + '<button type="button" class="tb-btn tb-btn-mini tb-btn-primario" id="mb-btn-novo-membro" title="Cadastrar novo membro na rede">'
            + '<i class="fi fi-rr-plus" aria-hidden="true"></i> Cadastrar membro'
          + '</button>'
        + '</div>'
      + '</div>'
      + recadoHTML()
      + '<div class="mb-filtros" role="region" aria-label="Filtros de membros da rede">'
        + '<div class="mb-filtro-item">'
          + '<label for="mb-filtro-ies">IES</label>'
          + '<select id="mb-filtro-ies">'
            + '<option value="">Todas as IES</option>'
            + listaSiglas.map(sig => '<option value="' + esc(sig) + '"' + (filtroIes === sig ? ' selected' : '') + '>' + esc(sig) + '</option>').join('')
          + '</select>'
        + '</div>'
        + '<div class="mb-filtro-item">'
          + '<label for="mb-filtro-funcao">Função na rede</label>'
          + '<select id="mb-filtro-funcao">'
            + '<option value="">Todas as funções</option>'
            + FUNCOES_REDE.map(f => '<option value="' + f.id + '"' + (filtroFuncao === f.id ? ' selected' : '') + '>' + esc(f.label) + '</option>').join('')
          + '</select>'
        + '</div>'
        + '<div class="mb-filtro-item">'
          + '<label for="mb-filtro-vigencia">Vigência</label>'
          + '<select id="mb-filtro-vigencia">'
            + '<option value="ativos"' + (filtroVigencia === 'ativos' ? ' selected' : '') + '>Ativos</option>'
            + '<option value="todos"' + (filtroVigencia === 'todos' ? ' selected' : '') + '>Todos (incluir anteriores)</option>'
            + '<option value="anteriores"' + (filtroVigencia === 'anteriores' ? ' selected' : '') + '>Membros anteriores</option>'
          + '</select>'
        + '</div>'
        + '<div class="mb-filtro-item">'
          + '<label for="mb-busca">Busca rápida</label>'
          + '<input type="search" id="mb-busca" value="' + esc(termo) + '" placeholder="Nome ou e-mail…" aria-label="Buscar por nome ou e-mail">'
        + '</div>'
      + '</div>'
      + '<div id="mb-lista">' + listaHTML(membros, iesCatalogo) + '</div>'
      + '<dialog class="mb-modal" id="mb-modal-cadastro" aria-labelledby="mb-modal-titulo">'
        + '<div class="mb-modal-caixa">'
          + '<div class="mb-modal-header">'
            + '<div>'
              + '<h3 id="mb-modal-titulo">Cadastrar membro</h3>'
              + '<span class="mb-modal-subt" id="mb-modal-subt">Incluir integrante do Comitê Gestor, Administrativo ou coordenações</span>'
            + '</div>'
            + '<button type="button" class="mb-modal-fechar" id="mb-btn-fechar-modal" aria-label="Fechar modal">'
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
