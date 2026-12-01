
(function () {
  'use strict';

  const { esc } = window.CGT;
  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  let _paises = null;
  function paises() {
    if (_paises) return _paises;
    _paises = Promise.resolve(
      window.CGT_LISTAS && window.CGT_LISTAS.paises
        ? window.CGT_LISTAS.paises() : [])
      .then(l => (l || []).map(p => p.nome).filter(Boolean))
      .catch(() => []);
    return _paises;
  }

  let _iesPromise = null;
  function obterIesDaRede() {
    if (_iesPromise) return _iesPromise;
    _iesPromise = Promise.resolve().then(async () => {
      if (window.CGT && typeof window.CGT.carregar === 'function') {
        try {
          const docs = await window.CGT.carregar('diagnostico');
          const vistas = new Set();
          const lista = [];
          (docs || []).forEach(d => {
            const sigla = (d.sigla || d.ies || d.id || '').trim();
            if (sigla && !vistas.has(sigla.toUpperCase())) {
              vistas.add(sigla.toUpperCase());
              lista.push({ valor: sigla, label: d.nome_completo ? `${sigla} — ${d.nome_completo}` : sigla, sigla: sigla });
            }
          });
          if (lista.length) return lista.sort((a, b) => a.sigla.localeCompare(b.sigla));
        } catch (_) {}
      }
      if (window.CGT_LISTAS && typeof window.CGT_LISTAS.instituicoes === 'function') {
        try {
          const insts = await window.CGT_LISTAS.instituicoes();
          return (insts || []).map(i => ({ valor: i.sigla, label: `${i.sigla} — ${i.nome || i.sigla}`, sigla: i.sigla }));
        } catch (_) {}
      }
      return [];
    });
    return _iesPromise;
  }

  let _temasPromise = null;
  function obterTemasDaRede() {
    if (_temasPromise) return _temasPromise;
    _temasPromise = Promise.resolve().then(async () => {
      if (window.CGT_ESTADO_DASH && Array.isArray(window.CGT_ESTADO_DASH.temasRede) && window.CGT_ESTADO_DASH.temasRede.length) {
        return window.CGT_ESTADO_DASH.temasRede.map(t => ({ valor: t.nome || t.chave, label: t.nome || t.chave }));
      }
      if (window.CGT && typeof window.CGT.carregar === 'function') {
        try {
          const docs = await window.CGT.carregar('temas');
          if (Array.isArray(docs) && docs.length) {
            return docs.map(d => {
              const nome = d.nome || d.titulo || d.id;
              return { valor: nome, label: d.numero ? `Tema ${d.numero}: ${nome}` : nome };
            });
          }
        } catch (_) {}
      }
      return [
        { valor: 'Biodiversidade e Sustentabilidade', label: 'Tema 1 — Biodiversidade e Sustentabilidade' },
        { valor: 'Saúde Única', label: 'Tema 2 — Saúde Única' },
        { valor: 'Equidade, Diversidade e Redução das Desigualdades', label: 'Tema 3 — Equidade, Diversidade e Redução das Desigualdades' },
        { valor: 'Ciência e Inovação para o Desenvolvimento Sustentável', label: 'Tema 4 — Ciência e Inovação para o Desenvolvimento Sustentável' }
      ];
    });
    return _temasPromise;
  }

  function ehCampoIes(nome) {
    return nome === 'ies' || nome === 'instituicao_id' || nome === 'ies_origem' || nome === 'instituicao' || nome === 'ies_responsavel' || nome === 'ies_executora' || nome === 'ies_emissora' || nome === 'ies_beneficiaria';
  }

  function chave(x) {
    return String(x || '')
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  let _porChave = null;
  function paisCanonico(v) {
    const t = String(v || '').trim();
    if (!t || !_porChave) return t;
    return _porChave.get(chave(t)) || t;
  }

  const MAPA_LABELS_SELECT = {
    'seminario': 'Seminário',
    'congresso': 'Congresso',
    'conferencia': 'Conferência',
    'reuniao_rede': 'Reunião da Rede',
    'reuniao': 'Reunião',
    'ordinaria': 'Reunião Ordinária',
    'extraordinaria': 'Reunião Extraordinária',
    'checkpoint_semestral': 'Checkpoint Semestral',
    'checkpoint_trimestral_tema': 'Checkpoint Trimestral de Tema',
    'comite_internacionalizacao': 'Comitê de Internacionalização',
    'comite_gestor': 'Comitê Gestor',
    'comite_administrativo': 'Comitê Administrativo',
    'coordenacao_tema': 'Coordenação de Tema',
    'assembleia_rede': 'Assembleia da Rede',
    'aula_magna': 'Aula Magna',
    'coloquio': 'Colóquio',
    'workshop': 'Workshop',
    'simposio': 'Simpósio',
    'oficina': 'Oficina / COIL',
    'curso': 'Curso de Curta Duração',
    'palestra': 'Palestra',
    'outro': 'Outro',
    'outros': 'Outros',
    'presencial': 'Presencial no Campus',
    'virtual': 'Virtual / COIL',
    'hibrido': 'Híbrido',
    'hibrida': 'Híbrida',
    'remota': 'Remota / EAD',
    'online': 'Online',
    'docente': 'Docente Visitante',
    'pesquisador': 'Pesquisador',
    'pos_graduando': 'Pós-Graduando',
    'pos_graduando_mestrado': 'Pós-Graduando (Mestrado)',
    'pos_graduando_doutorado': 'Pós-Graduando (Doutorado)',
    'tecnico': 'Técnico Administrativo',
    'estudante': 'Estudante',
    'discente': 'Discente',
    'contratado': 'Contratado no Quadro',
    'pos_doc': 'Pós-Doutorado',
    'matriculado': 'Matriculado Regular',
    'cooperacao_sem_bolsa': 'Cooperação sem Bolsa',
    'bolsista': 'Bolsista',
    'voluntario': 'Voluntário',
    'convenio': 'Convênio',
    'recepcao': 'Recepção e Orientação',
    'moradia': 'Moradia e Assistência',
    'apoio_linguistico': 'Apoio Linguístico (PLE)',
    'integracao_cultural': 'Integração Cultural',
    'alimentacao': 'Alimentação / RU',
    'apoio_psicossocial': 'Apoio Psicossocial / Guia',
    'saude': 'Apoio à Saúde',
    'continua': 'Contínua',
    'semestral': 'Semestral',
    'anual': 'Anual',
    'pontual': 'Pontual / Eventual',
    'mensal': 'Mensal',
    'bimestral': 'Bimestral',
    'ativo': 'Ativo',
    'inativo': 'Inativo',
    'em_andamento': 'Em Andamento',
    'andamento': 'Em Andamento',
    'concluido': 'Concluído',
    'planejado': 'Planejado',
    'cancelado': 'Cancelado',
    'vigente': 'Vigente',
    'expirado': 'Expirado',
    'suspenso': 'Suspenso',
    'em_tramitacao': 'Em Tramitação',
    'em_analise': 'Em Análise',
    'em_atualizacao': 'Em Atualização',
    'aprovado': 'Aprovado',
  };

  function formatarLabelOpcao(rotulo, valor) {
    if (!rotulo && !valor) return '';
    const texto = String(rotulo || valor || '').trim();
    if (!texto) return '';
    const chaveSlug = texto.toLowerCase().replace(/[\s-]+/g, '_');
    if (MAPA_LABELS_SELECT[chaveSlug]) return tr(MAPA_LABELS_SELECT[chaveSlug]);
    if (valor) {
      const chaveValor = String(valor).toLowerCase().replace(/[\s-]+/g, '_');
      if (MAPA_LABELS_SELECT[chaveValor]) return tr(MAPA_LABELS_SELECT[chaveValor]);
    }
    if (texto.includes('_')) {
      return tr(texto.split('_')
        .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' '));
    }
    if (texto === texto.toLowerCase() && texto.length > 0) {
      return tr(texto.charAt(0).toUpperCase() + texto.slice(1));
    }
    return tr(texto);
  }

  function parLinhaHTML(c, a, b) {
    return '<div class="fc-par">'
      + '<input type="text" class="fc-par-a" value="' + esc(a || '') + '"'
        + ' aria-label="' + esc(tr(c.rotuloA || 'Instituição')) + '">'
      + '<input type="text" class="fc-par-b" list="fc-lista-paises"'
        + ' value="' + esc(b || '') + '" autocomplete="off"'
        + ' aria-label="' + esc(tr(c.rotuloB || 'País')) + '">'
      + '<button type="button" class="fc-par-x" data-par-tirar'
        + ' aria-label="' + esc(tr('Tirar esta linha')) + '">'
        + '<i class="fi fi-rr-cross-small" aria-hidden="true"></i></button>'
      + '</div>';
  }

  function linhaLida(cols, lerBruto) {
    const o = {};
    cols.forEach((col) => {
      const bruto = String(lerBruto(col) || '').trim();
      if (col.tipo === 'numero') {
        const num = Number(bruto.replace(',', '.'));
        o[col.nome] = bruto === '' || !Number.isFinite(num) ? null : num;
      } else {
        o[col.nome] = bruto;
      }
    });
    return o;
  }

  function linhaVale(cols, o) {
    const cheia = (col) => {
      const val = o[col.nome];
      return val !== '' && val !== null && val !== undefined;
    };
    const chave = (cols || []).filter(col => col.identifica);
    return chave.length ? chave.every(cheia) : (cols || []).some(cheia);
  }

  function obterOpcoesCampo(c) {
    if (c && c.enum && window.CGT_LISTAS && typeof window.CGT_LISTAS.enumOpcoes === 'function') {
      const doEnum = window.CGT_LISTAS.enumOpcoes(c.enum, c.enumLabels);
      if (Array.isArray(doEnum) && doEnum.length) return doEnum;
    }
    return (c && c.opcoes) || [];
  }

  function controleColunaHTML(col, v) {
    const temValor = v && v[col.nome] !== undefined && v[col.nome] !== null;
    const bruto = temValor ? String(v[col.nome])
      : (v ? '' : String(col.padrao === undefined ? '' : col.padrao));
    const rot = ' data-col="' + esc(col.nome) + '"'
      + ' aria-label="' + esc(tr(col.label || col.nome)) + '"';
    if (col.tipo === 'select') {
      return '<select class="fc-linha-c"' + rot + '>'
        + '<option value="">—</option>'
        + obterOpcoesCampo(col).map((o) => {
            const ov = typeof o === 'string' ? o : o.valor;
            const ol = typeof o === 'string' ? o : o.label;
            return '<option value="' + esc(ov) + '"'
              + (bruto === String(ov) ? ' selected' : '')
              + '>' + esc(tr(ol)) + '</option>';
          }).join('')
        + '</select>';
    }
    return '<input type="' + (col.tipo === 'numero' ? 'number' : 'text') + '"'
      + ' class="fc-linha-c"' + rot
      + ' value="' + esc(bruto) + '"'
      + (col.placeholder ? ' placeholder="' + esc(tr(col.placeholder)) + '"' : '')
      + '>';
  }

  function linhaHTML(c, v, idx) {
    const cols = c.colunas || [];
    if (c.layoutCartao) {
      const colsL1 = cols.filter(col => col.linha1);
      const colsL2 = cols.filter(col => !col.linha1);
      const numItem = (idx || 0) + 1;
      const rotItem = tr(c.itemTitulo || 'Indicador');
      return '<div class="fc-linha fc-linha-cartao">'
        + '<div class="fc-linha-cartao-topo">'
          + '<span class="fc-linha-cartao-titulo">' + esc(rotItem) + ' #<span class="fc-linha-num">' + numItem + '</span></span>'
          + '<button type="button" class="fc-par-x" data-linha-tirar aria-label="' + esc(tr('Remover %{item}', { item: rotItem.toLowerCase() })) + '">'
            + '<i class="fi fi-rr-cross-small" aria-hidden="true"></i></button>'
        + '</div>'
        + (colsL1.length
            ? '<div class="fc-linha-cartao-linha1">'
                + colsL1.map(col => '<label class="fc-linha-cel fc-col-12">'
                    + '<span class="fc-linha-campo-rot">' + esc(tr(col.label || col.nome)) + '</span>'
                    + controleColunaHTML(col, v)
                  + '</label>').join('')
              + '</div>'
            : '')
        + '<div class="fc-linha-cartao-linha2">'
          + colsL2.map(col => '<label class="fc-linha-cel">'
              + '<span class="fc-linha-campo-rot">' + esc(tr(col.label || col.nome)) + '</span>'
              + controleColunaHTML(col, v)
            + '</label>').join('')
        + '</div>'
        + '</div>';
    }
    return '<div class="fc-linha">'
      + cols.map((col) => controleColunaHTML(col, v)).join('')
      + '<button type="button" class="fc-par-x" data-linha-tirar'
        + ' aria-label="' + esc(tr('Tirar esta linha')) + '">'
        + '<i class="fi fi-rr-cross-small" aria-hidden="true"></i></button>'
      + '</div>';
  }

  function renumerarCartoes(caixa) {
    if (!caixa) return;
    caixa.querySelectorAll('.fc-linha-cartao .fc-linha-num').forEach((el, i) => {
      el.textContent = String(i + 1);
    });
  }

  function brParaIso(v) {
    if (!v) return '';
    const m = String(v).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!m) return /^\d{4}-\d{2}-\d{2}$/.test(String(v).trim()) ? String(v).trim() : '';
    return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }

  function isoParaBr(v) {
    if (!v) return '';
    const m = String(v).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? `${m[3]}/${m[2]}/${m[1]}` : String(v);
  }

  function validarDataInput(input) {
    const val = String(input.value || '').trim();
    if (!val) {
      input.setCustomValidity('');
      return true;
    }
    const m = val.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!m) {
      input.setCustomValidity(tr('Data incompleta (use DD/MM/AAAA)'));
      return false;
    }
    const dia = Number(m[1]);
    const mes = Number(m[2]);
    const ano = Number(m[3]);
    if (mes < 1 || mes > 12) {
      input.setCustomValidity(tr('Mês inválido (1 a 12)'));
      return false;
    }
    if (ano < 1900 || ano > 2100) {
      input.setCustomValidity(tr('Ano inválido'));
      return false;
    }
    const diasNoMes = new Date(ano, mes, 0).getDate();
    if (dia < 1 || dia > diasNoMes) {
      input.setCustomValidity(tr('Dia inválido para este mês'));
      return false;
    }
    input.setCustomValidity('');
    return true;
  }

  function ligarMascarasData(container) {
    if (!container) return;
    const campos = container.querySelectorAll('.fc-data-campo');
    campos.forEach(input => {
      if (input._mascaraDataLigada) return;
      input._mascaraDataLigada = true;

      const wrap = input.closest('.fc-data-wrap');
      const btn = wrap && wrap.querySelector('.fc-data-btn');
      const picker = wrap && wrap.querySelector('.fc-data-picker');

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
        const val = input.value;
        const limpo = val.replace(/\D/g, '').slice(0, 8);
        let formatado = limpo;
        if (limpo.length >= 5) {
          formatado = limpo.slice(0, 2) + '/' + limpo.slice(2, 4) + '/' + limpo.slice(4);
        } else if (limpo.length >= 3) {
          formatado = limpo.slice(0, 2) + '/' + limpo.slice(2);
        }

        if (input.value !== formatado) {
          const posAtual = input.selectionStart || 0;
          const diferenca = formatado.length - val.length;
          input.value = formatado;
          const novaPos = Math.max(0, posAtual + diferenca);
          input.setSelectionRange(novaPos, novaPos);
        }

        if (formatado.length === 10) {
          validarDataInput(input);
        } else {
          input.setCustomValidity('');
        }
      });

      input.addEventListener('blur', () => {
        if (!input.value.trim()) {
          input.setCustomValidity('');
          return;
        }
        validarDataInput(input);
      });

      if (btn && picker) {
        btn.addEventListener('click', (ev) => {
          ev.preventDefault();
          const iso = brParaIso(input.value);
          if (iso) picker.value = iso;

          try {
            if (typeof picker.showPicker === 'function') {
              picker.showPicker();
            } else {
              picker.focus();
              picker.click();
            }
          } catch (_) {
            picker.focus();
          }
        });

        picker.addEventListener('change', () => {
          if (picker.value) {
            input.value = isoParaBr(picker.value);
            input.setCustomValidity('');
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
          }
        });
      }
    });
  }

  function campoHTML(c) {
    if (ehCampoIes(c.nome)) {
      c.tipo = 'select';
      if (!c.placeholder) c.placeholder = 'Selecione a IES…';
    }
    const labelTrad = tr(c.label || c.nome);
    const placeholderTrad = c.placeholder ? tr(c.placeholder) : '';
    const dicaTrad = c.dica ? tr(c.dica) : '';
    const ajudaTrad = c.ajuda ? tr(c.ajuda) : '';
    const req = c.obrigatorio ? '<span class="mb-req">*</span>' : '';
    const roAttr = c.readonly ? ' readonly aria-readonly="true"' : '';
    const roSelectAttr = c.readonly ? ' disabled data-readonly="true" aria-readonly="true"' : '';
    let controle;

    switch (c.tipo) {
      case 'numero':
        controle = '<input type="number" name="' + c.nome + '"'
          + (c.min !== undefined ? ' min="' + c.min + '"' : '')
          + (c.max !== undefined ? ' max="' + c.max + '"' : '')
          + (c.step !== undefined ? ' step="' + c.step + '"' : '')
          + (c.obrigatorio ? ' required' : '')
          + roAttr
          + (placeholderTrad ? ' placeholder="' + esc(placeholderTrad) + '"' : '')
          + ' aria-label="' + esc(labelTrad) + '">';
        break;

      case 'moeda':
        controle = '<span class="fc-moeda"><span class="fc-moeda-simbolo">R$</span>'
          + '<input type="text" inputmode="decimal" class="fc-moeda-campo"'
          + ' name="' + c.nome + '"'
          + (c.obrigatorio ? ' required' : '')
          + roAttr
          + ' placeholder="' + esc(placeholderTrad || '0,00') + '"></span>';
        break;
      case 'data': {
        const maxAttr = c.maxHoje ? ' max="' + new Date().toISOString().slice(0, 10) + '"' : '';
        controle = '<div class="fc-data-wrap">'
          + '<input type="text" inputmode="numeric" class="fc-data-campo" name="' + c.nome + '"'
          + ' placeholder="' + esc(tr('DD/MM/AAAA')) + '" maxlength="10" autocomplete="off"'
          + (c.obrigatorio ? ' required' : '') + roAttr + '>'
          + '<button type="button" class="fc-data-btn" title="' + esc(tr('Abrir calendário')) + '" tabindex="-1" aria-label="' + esc(tr('Abrir calendário')) + '">'
          + '<i class="fi fi-rr-calendar" aria-hidden="true"></i></button>'
          + '<input type="date" class="fc-data-picker" tabindex="-1" aria-hidden="true"' + maxAttr + '>'
          + '</div>';
        break;
      }
      case 'booleano': {
        if (c.semVazio) {
          controle = '<select name="' + c.nome + '" id="' + c.nome + '"' + (c.obrigatorio ? ' required' : '') + roSelectAttr + '>'
            + '<option value="nao">' + esc(tr('Não')) + '</option>'
            + '<option value="sim">' + esc(tr('Sim')) + '</option>'
            + '</select>';
        } else {
          const phBool = placeholderTrad || tr('Não informado');
          controle = '<select name="' + c.nome + '" id="' + c.nome + '"' + (c.obrigatorio ? ' required' : '') + roSelectAttr + '>'
            + '<option value="">' + esc(phBool) + '</option>'
            + '<option value="sim">' + esc(tr('Sim')) + '</option>'
            + '<option value="nao">' + esc(tr('Não')) + '</option>'
            + '</select>';
        }
        break;
      }
      case 'area': {
        const mlAttr = c.maxlength ? ' maxlength="' + c.maxlength + '"' : '';
        const contadorHtml = c.maxlength
          ? '<div class="fc-contador-caracteres" id="fc-count-' + c.nome + '"><span class="fc-count-atual">0</span> / ' + c.maxlength + ' ' + esc(tr('caracteres')) + '</div>'
          : '';
        controle = '<textarea name="' + c.nome + '" rows="' + (c.rows || 3) + '"'
          + (c.obrigatorio ? ' required' : '')
          + roAttr
          + mlAttr
          + (placeholderTrad ? ' placeholder="' + esc(placeholderTrad) + '"' : '') + '></textarea>'
          + contadorHtml;
        break;
      }
      case 'select': {
        const ph = placeholderTrad || (c.nome === 'status' ? tr('Selecione o status...') : (c.nome === 'modalidade' ? tr('Selecione a modalidade...') : tr('Selecione...')));
        controle = '<select name="' + c.nome + '" id="' + c.nome + '"' + (c.obrigatorio ? ' required' : '') + roSelectAttr + '>'
          + '<option value="">' + esc(ph) + '</option>'
          + obterOpcoesCampo(c).map(o => {
              const v = typeof o === 'string' ? o : o.valor;
              const bruto = typeof o === 'string' ? o : (o.label !== undefined ? o.label : o.valor);
              const t = formatarLabelOpcao(bruto, v);
              const des = (typeof o === 'object' && o.desabilitado)
                ? ' disabled data-motivo="' + esc(tr(o.motivo || '')) + '"' : '';
              return '<option value="' + esc(v) + '"' + des + '>' + esc(t) + '</option>';
            }).join('')
          + '</select>';
        break;
      }
      case 'multi':
        controle = '<select name="' + c.nome + '" multiple size="4">'
          + obterOpcoesCampo(c).map(o => {
              const v = typeof o === 'string' ? o : o.valor;
              const bruto = typeof o === 'string' ? o : (o.label !== undefined ? o.label : o.valor);
              const t = formatarLabelOpcao(bruto, v);
              return '<option value="' + esc(v) + '">' + esc(t) + '</option>';
            }).join('')
          + '</select>';
        break;
      case 'chips':

        controle = '<div class="fc-chips" data-campo="' + c.nome + '" role="group">'
          + obterOpcoesCampo(c).map(o => {
              const v = typeof o === 'string' ? o : o.valor;
              const t = tr(typeof o === 'string' ? o : o.label);
              const titulo = (typeof o === 'object' && o.titulo) ? tr(o.titulo) : t;
              return '<button type="button" class="fc-chip ' + (c.chipClasse || '') + '"'
                + ' data-valor="' + esc(v) + '" aria-pressed="false"'
                + ' title="' + esc(titulo) + '">' + esc(t) + '</button>';
            }).join('')
          + '</div>';
        break;

      case 'pares':
        controle = '<div class="fc-pares" data-campo="' + c.nome + '">'
          + '<div class="fc-par-cab" hidden>'
            + '<span>' + esc(tr(c.rotuloA || 'Instituição')) + '</span>'
            + '<span>' + esc(tr(c.rotuloB || 'País')) + '</span>'

          + '</div>'
          + '<button type="button" class="fc-par-mais" data-par-mais>'
            + '<i class="fi fi-rr-plus-small" aria-hidden="true"></i>'
            + esc(tr(c.rotuloMais || 'Acrescentar instituição')) + '</button>'
          + '</div>';
        break;

      case 'linhas': {
        const cols = c.colunas || [];
        if (c.layoutCartao) {
          const colsL2 = cols.filter(col => !col.linha1);
          const temEdicao = colsL2.some(col => col.nome === 'valor');
          const gradeCartao = colsL2.map((col) => {
            const peso = temEdicao && col.pesoEdicao !== undefined ? col.pesoEdicao : (col.peso || 1);
            return 'minmax(' + (col.minWidth || '0') + ', ' + peso + 'fr)';
          }).join(' ');
          controle = '<div class="fc-linhas fc-linhas--cartao" data-campo="' + c.nome + '"'
            + ' data-style-var="--fc-cols-cartao:' + esc(gradeCartao) + '">'
            + linhaHTML(c, null, 0)
            + '<button type="button" class="fc-par-mais" data-linha-mais>'
              + '<i class="fi fi-rr-plus-small" aria-hidden="true"></i>'
              + esc(tr(c.rotuloMais || 'Acrescentar linha')) + '</button>'
            + '</div>';
        } else {
          const grade = cols.map((col) => 'minmax(' + (col.minWidth || '0') + ', ' + (col.peso || 1) + 'fr)')
            .join(' ') + ' 34px';
          controle = '<div class="fc-linhas" data-campo="' + c.nome + '"'
            + ' data-style-var="--fc-cols:' + esc(grade) + '">'
            + '<div class="fc-linha-cab">'
              + cols.map((col) => '<span>' + esc(tr(col.label || col.nome)) + '</span>').join('')
            + '</div>'
            + linhaHTML(c, null, 0)
            + '<button type="button" class="fc-par-mais" data-linha-mais>'
              + '<i class="fi fi-rr-plus-small" aria-hidden="true"></i>'
              + esc(tr(c.rotuloMais || 'Acrescentar linha')) + '</button>'
            + '</div>';
        }
        break;
      }

      case 'checklist': {
        const itensHtml = (c.itens || c.opcoes || []).map((o, i) => {
          const v = typeof o === 'string' ? o : o.valor;
          const t = tr(typeof o === 'string' ? o : o.label);
          const id = 'fc-ck-' + c.nome + '-' + i;
          const busca = String(t + ' ' + v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
          return '<label class="fc-check-item" for="' + id + '" data-filtro-texto="' + esc(busca) + '">'
            + '<input type="checkbox" id="' + esc(id) + '"'
            + ' data-check="' + c.nome + '" value="' + esc(v) + '">'
            + '<span>' + esc(t) + '</span></label>';
        }).join('');
        if (c.listaVertical) {
          controle = '<div class="fc-checklist-box" data-campo-box="' + c.nome + '">'
            + '<div class="fc-checklist-toolbar">'
              + '<input type="search" class="fc-checklist-filtro" data-check-filtro="' + c.nome + '"'
                + ' placeholder="' + esc(tr(c.filtroPlaceholder || 'Filtrar...')) + '"'
                + ' aria-label="' + esc(tr('Filtrar %{campo}', { campo: labelTrad })) + '">'
              + '<span class="fc-checklist-contador" data-check-count="' + c.nome + '">' + esc(tr('0 selecionado(s)')) + '</span>'
            + '</div>'
            + '<div class="fc-check fc-check--vertical" data-campo="' + c.nome + '" role="group"'
              + ' aria-label="' + esc(labelTrad) + '">'
              + itensHtml
            + '</div>'
            + '</div>';
        } else {
          controle = '<div class="fc-check" data-campo="' + c.nome + '" role="group"'
            + ' aria-label="' + esc(labelTrad) + '">'
            + itensHtml
            + '</div>';
        }
        break;
      }
      case 'lista':
        controle = '<input type="text" name="' + c.nome + '"'
          + ' placeholder="' + esc(placeholderTrad || tr('separe por vírgula')) + '">';
        break;

      case 'url':
        controle = '<input type="url" name="' + c.nome + '"'
          + (c.obrigatorio ? ' required' : '')
          + ' placeholder="' + esc(placeholderTrad || 'https://…') + '">';
        break;

      case 'arquivo': {
        const accept = esc(c.accept || 'application/pdf');
        const dica = esc(tr(c.dicaArquivo || 'PDF, até 10 MB.'));
        const idInput = 'fc-arq-' + c.nome + '-' + Math.random().toString(36).slice(2, 7);
        controle = '<div class="fc-arquivo-wrap">'
          + '  <input type="file" id="' + idInput + '" name="' + c.nome + '" class="fc-arquivo fc-arquivo-nativo"'
          + '    accept="' + accept + '"'
          + (c.multiplo ? ' multiple' : '')
          + (c.obrigatorio ? ' required' : '') + ' tabindex="-1" aria-hidden="true">'
          + '  <div class="fc-arquivo-box" data-fc-trigger="' + idInput + '" role="button" tabindex="0" aria-label="' + esc(tr('Escolher arquivo PDF')) + '">'
          + '    <button type="button" class="fc-arquivo-btn" tabindex="-1">'
          + '      <i class="fi fi-rr-upload" aria-hidden="true"></i> ' + esc(tr('Escolher arquivo'))
          + '    </button>'
          + '    <span class="fc-arquivo-nome" id="' + idInput + '-nome">' + esc(tr('Nenhum arquivo selecionado')) + '</span>'
          + (c.dicaInline ? '    <small class="fc-dica-campo fc-dica-inline">' + dica + '</small>' : '')
          + '    <button type="button" class="fc-arquivo-limpar is-hidden" id="' + idInput + '-limpar" title="' + esc(tr('Remover arquivo')) + '" aria-label="' + esc(tr('Remover arquivo')) + '">'
          + '      <i class="fi fi-rr-cross" aria-hidden="true"></i>'
          + '    </button>'
          + '  </div>'
          + (c.dicaInline ? '' : '  <small class="fc-dica-campo">' + dica + '</small>')
          + '</div>';
        break;
      }
      default:

        controle = '<input type="text" name="' + c.nome + '"'
          + (c.lista === 'paises' ? ' list="fc-lista-paises" autocomplete="off"' : '')
          + (c.obrigatorio ? ' required' : '')
          + roAttr
          + (placeholderTrad ? ' placeholder="' + esc(placeholderTrad) + '"' : '') + '>';
    }

    let largura = '';
    if (c.largo) {
      largura = 'fc-largo';
    } else if (c.colSpan) {
      largura = 'fc-col-' + c.colSpan + (c.span ? ' fc-span-' + c.span : '');
    } else if (c.span) {
      largura = 'fc-span-' + c.span;
    } else if (c._colSpanAuto) {
      largura = 'fc-col-' + c._colSpanAuto;
    }
    const secaoHTML = c.secao
      ? (c.secaoHr ? '<hr class="fc-secao-hr">' : '')
        + '<div class="fc-secao-titulo"><span>' + esc(tr(c.secao)) + '</span></div>'
      : '';
    let dicaConteudo = '';
    if (c.dicaHTML) {
      dicaConteudo = tr(c.dicaHTML);
    } else if (dicaTrad) {
      const linhas = String(dicaTrad).split('\n').map(l => l.trim()).filter(Boolean);
      if (linhas.length > 1) {
        dicaConteudo = '<span class="fc-tooltip-list">'
          + linhas.map((linha, idx) => {
              if (idx === 0) {
                return '<span class="fc-tooltip-title">' + esc(linha) + '</span>';
              }
              const p = linha.indexOf(':');
              if (p > 0) {
                return '<span class="fc-tooltip-item"><strong>' + esc(linha.slice(0, p + 1)) + '</strong> ' + esc(linha.slice(p + 1).trim()) + '</span>';
              }
              return '<span class="fc-tooltip-item">' + esc(linha) + '</span>';
            }).join('')
          + '</span>';
      } else {
        dicaConteudo = '<span class="fc-tooltip-item">' + esc(dicaTrad) + '</span>';
      }
    }

    const dicaIcone = (dicaTrad || c.dicaHTML)
      ? ' <span class="fc-campo-ajuda" tabindex="0" role="button" aria-label="' + esc(dicaTrad || tr('Ajuda')) + '">'
          + '<i class="fi fi-rr-interrogation" aria-hidden="true"></i>'
          + '<span class="fc-tooltip" role="tooltip">' + dicaConteudo + '</span>'
        + '</span>'
      : '';
    const sufixoRot = (req || dicaIcone)
      ? '&#8288;<span class="fc-rot-sufixo">' + req + (dicaIcone ? dicaIcone.trimStart() : '') + '</span>'
      : '';
    if (c.tipo === 'checkbox') {
      const idChk = 'fc-cb-' + c.nome + '-' + Math.random().toString(36).slice(2, 7);
      return secaoHTML + '<div class="fc-checkbox-unico-wrap ' + largura + '" data-campo="' + esc(c.nome) + '">'
        + '<label class="fc-check-item fc-checkbox-unico" for="' + idChk + '">'
        + '<input type="checkbox" id="' + idChk + '" name="' + esc(c.nome) + '"'
        + (c.obrigatorio ? ' required' : '') + '>'
        + '<span>' + esc(labelTrad) + sufixoRot + '</span>'
        + '</label></div>';
    }
    return secaoHTML + '<label class="' + largura + '" data-campo="' + esc(c.nome) + '">'
      + '<span class="fc-rot">' + esc(labelTrad) + sufixoRot + '</span>'
      + controle
      + (ajudaTrad ? '<small class="fc-ajuda">' + esc(ajudaTrad) + '</small>' : '')
      + '</label>';
  }


  // Em caixas de diálogo compactas: listas de 2 a 4 opções viram controle
  // segmentado; listas longas (12+) viram busca com sugestões.
  // O controle nativo permanece sincronizado no formulário.
  function emModalPequeno(el) {
    const d = el.closest('dialog');
    return !!d && !d.classList.contains('gov-modal-tela-cheia') && !el.closest('.a4-page');
  }

  function normBusca(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }

  function rotuloDoCampo(sel) {
    const lbl = sel.closest('label');
    const r = lbl && lbl.querySelector('.fc-rot');
    return r ? r.textContent.replace(/[*?]/g, '').trim() : (sel.name || '');
  }

  // "Da coordenadora — Anexo VIII": a parte depois do travessão vira sub-rótulo discreto.
  function rotuloSeg(txt) {
    const p = String(txt || '').split(' — ');
    return p.length === 2 ? esc(p[0]) + ' <span class="fc-seg-sub">' + esc(p[1]) + '</span>' : esc(txt);
  }

  function segmentado(sel) {
    sel._fcEnriquecido = 'seg';
    sel.classList.add('fc-nativo-oculto');
    sel.tabIndex = -1;
    const wrap = document.createElement('div');
    wrap.className = 'fc-seg';
    wrap.setAttribute('role', 'radiogroup');
    wrap.setAttribute('aria-label', rotuloDoCampo(sel));
    sel.insertAdjacentElement('afterend', wrap);
    const montar = () => {
      const ops = Array.from(sel.options).filter(o => o.value !== '');
      wrap.innerHTML = ops.map(o => '<button type="button" role="radio" data-v="' + esc(o.value) + '"'
        + (o.disabled ? ' disabled title="' + esc(o.dataset.motivo || tr('Indisponível')) + '"' : '')
        + '>' + rotuloSeg(o.textContent) + '</button>').join('');
      sincronizar();
    };
    const sincronizar = () => {
      wrap.querySelectorAll('button').forEach(b => {
        const on = b.dataset.v === sel.value;
        b.classList.toggle('on', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
        b.tabIndex = on || (!sel.value && b === wrap.querySelector('button:not([disabled])')) ? 0 : -1;
      });
    };
    // Só uma opção disponível num campo obrigatório: já vem marcada.
    const autoUnica = () => {
      const livres = Array.from(sel.options).filter(o => o.value !== '' && !o.disabled);
      if (!sel.value && sel.required && livres.length === 1) {
        sel.value = livres[0].value;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      }
    };
    wrap.addEventListener('click', ev => {
      const b = ev.target.closest('button[data-v]');
      if (!b || b.disabled) return;
      ev.preventDefault();
      sel.value = b.dataset.v;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    });
    wrap.addEventListener('keydown', ev => {
      if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
      const bs = Array.from(wrap.querySelectorAll('button:not([disabled])'));
      if (!bs.length) return;
      ev.preventDefault();
      const i = Math.max(0, bs.indexOf(document.activeElement));
      const prox = bs[(i + (ev.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length];
      prox.focus(); prox.click();
    });
    sel.addEventListener('change', sincronizar);
    sel.addEventListener('invalid', () => { const b = wrap.querySelector('button:not([disabled])'); if (b) b.focus(); });
    if (sel.form) sel.form.addEventListener('reset', () => setTimeout(sincronizar, 0));
    new MutationObserver(() => { montar(); autoUnica(); }).observe(sel, { childList: true });
    montar();
    autoUnica();
  }

  function buscaComSugestoes(sel) {
    sel._fcEnriquecido = 'busca';
    sel.classList.add('fc-nativo-oculto');
    sel.tabIndex = -1;
    const id = 'fc-lb-' + (sel.name || 'x') + '-' + Math.random().toString(36).slice(2, 6);
    const box = document.createElement('div');
    box.className = 'fc-busca';
    box.innerHTML = '<input type="text" class="fc-busca-inp" role="combobox" aria-autocomplete="list" aria-expanded="false"'
      + ' aria-controls="' + id + '" autocomplete="off" spellcheck="false" placeholder="' + esc(tr(sel.dataset.buscaPlaceholder || 'Buscar por sigla ou nome…')) + '"'
      + ' aria-label="' + esc(rotuloDoCampo(sel)) + '">'
      + '<button type="button" class="fc-busca-limpar" aria-label="' + esc(tr('Limpar escolha')) + '" hidden>×</button>'
      + '<ul class="fc-busca-lista" role="listbox" id="' + id + '" hidden></ul>';
    sel.insertAdjacentElement('afterend', box);
    const inp = box.querySelector('input');
    const lista = box.querySelector('ul');
    const limpar = box.querySelector('.fc-busca-limpar');
    let ativo = -1;
    let itens = [];

    const textoDe = (o) => o ? o.textContent.trim() : '';
    const mostrarEscolha = () => {
      const o = sel.selectedOptions[0];
      const tem = !!(o && o.value);
      inp.value = tem ? textoDe(o) : (inp.dataset.digitando ? inp.value : '');
      limpar.hidden = !tem;
      box.classList.toggle('tem-valor', tem);
    };
    const fechar = () => { lista.hidden = true; inp.setAttribute('aria-expanded', 'false'); ativo = -1; inp.removeAttribute('aria-activedescendant'); };
    const marcarAtivo = (i) => {
      ativo = i;
      lista.querySelectorAll('li').forEach((li, k) => li.classList.toggle('on', k === i));
      const li = lista.children[i];
      if (li) { inp.setAttribute('aria-activedescendant', li.id); li.scrollIntoView({ block: 'nearest' }); }
    };
    const abrir = () => {
      const q = normBusca(inp.value.trim());
      const ops = Array.from(sel.options).filter(o => o.value !== '');
      itens = ops.filter(o => !q || normBusca(o.value + ' ' + o.textContent).includes(q))
        .sort((a, b) => (a.disabled - b.disabled)
          || ((normBusca(b.value).startsWith(q) ? 1 : 0) - (normBusca(a.value).startsWith(q) ? 1 : 0)))
        .slice(0, 8);
      if (!itens.length) {
        lista.innerHTML = '<li class="fc-busca-vazio" role="presentation">' + esc(tr('Nada encontrado para “%{q}”.', { q: inp.value.trim() })) + '</li>';
      } else {
        lista.innerHTML = itens.map((o, k) => {
          const partes = textoDe(o).split(' — ');
          const sigla = partes.length > 1 ? partes[0] : o.value;
          const resto = o.disabled ? (o.dataset.motivo || tr('indisponível')) : (partes.length > 1 ? partes.slice(1).join(' — ') : textoDe(o));
          return '<li role="option" id="' + id + '-' + k + '" data-v="' + esc(o.value) + '"'
            + (o.disabled ? ' aria-disabled="true" class="is-des"' : '') + '>'
            + '<strong>' + esc(sigla) + '</strong><span>' + esc(resto) + '</span></li>';
        }).join('');
      }
      lista.hidden = false;
      inp.setAttribute('aria-expanded', 'true');
      const primeiro = itens.findIndex(o => !o.disabled);
      marcarAtivo(primeiro);
    };
    const escolher = (v) => {
      const o = Array.from(sel.options).find(x => x.value === v);
      if (!o || o.disabled) return;
      sel.value = v;
      delete inp.dataset.digitando;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      mostrarEscolha();
      fechar();
    };
    inp.addEventListener('input', () => {
      inp.dataset.digitando = '1';
      if (sel.value) { sel.value = ''; sel.dispatchEvent(new Event('change', { bubbles: true })); limpar.hidden = true; box.classList.remove('tem-valor'); }
      abrir();
    });
    // A lista só abre quando a pessoa clica no campo ou digita (não ao receber foco).
    inp.addEventListener('click', () => { if (lista.hidden && !sel.value) abrir(); });
    inp.addEventListener('keydown', ev => {
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
        ev.preventDefault();
        if (lista.hidden) { abrir(); return; }
        const passo = ev.key === 'ArrowDown' ? 1 : -1;
        let i = ativo;
        for (let n = 0; n < itens.length; n++) {
          i = (i + passo + itens.length) % itens.length;
          if (!itens[i].disabled) { marcarAtivo(i); break; }
        }
      } else if (ev.key === 'Enter') {
        if (!lista.hidden && ativo >= 0 && itens[ativo]) { ev.preventDefault(); escolher(itens[ativo].value); }
      } else if (ev.key === 'Escape') {
        if (!lista.hidden) { ev.preventDefault(); ev.stopPropagation(); fechar(); }
      }
    });
    lista.addEventListener('mousedown', ev => {
      const li = ev.target.closest('li[data-v]');
      ev.preventDefault();
      if (li && !li.classList.contains('is-des')) escolher(li.dataset.v);
    });
    inp.addEventListener('blur', () => setTimeout(fechar, 120));
    limpar.addEventListener('click', () => {
      sel.value = ''; inp.value = ''; delete inp.dataset.digitando;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      mostrarEscolha(); inp.focus();
    });
    sel.addEventListener('change', mostrarEscolha);
    sel.addEventListener('invalid', () => inp.focus());
    // O modal é reaproveitado entre aberturas: ao fechar, recolhe a lista.
    const dlg = sel.closest('dialog');
    if (dlg) dlg.addEventListener('close', () => { fechar(); if (!sel.value) { inp.value = ''; delete inp.dataset.digitando; } });
    if (sel.form) sel.form.addEventListener('reset', () => setTimeout(() => { delete inp.dataset.digitando; mostrarEscolha(); }, 0));
    new MutationObserver(mostrarEscolha).observe(sel, { childList: true });
    mostrarEscolha();
  }

  // O <label> envolve o <select> escondido: um clique no rótulo (ou numa sugestão)
  // "ativaria" o select e abriria a lista nativa. Desvia para o controle novo.
  function desviarRotulo(sel) {
    const lbl = sel.closest('label');
    if (!lbl || lbl._fcDesviado) return;
    lbl._fcDesviado = true;
    lbl.addEventListener('click', ev => {
      if (!sel._fcEnriquecido) return;
      const t = ev.target;
      if (t.closest('input, button, textarea, a, .fc-campo-ajuda')) return;
      ev.preventDefault();
      if (t.closest('.fc-busca-lista, .fc-seg')) return;
      const proxy = lbl.querySelector('.fc-busca-inp, .fc-seg button.on, .fc-seg button:not([disabled])');
      if (proxy) proxy.focus();
    });
  }

  function enriquecerControles(form) {
    if (!form || !emModalPequeno(form)) return;
    form.classList.add('fc-modal-padrao');
    const tentar = (sel) => {
      if (sel._fcEnriquecido || sel.disabled || sel.dataset.readonly || sel.dataset.semEnriquecer !== undefined) return;
      const n = Array.from(sel.options).filter(o => o.value !== '').length;
      // data-busca: sempre busca com sugestões (lista que varia, ex.: PPGs da instituição).
      if (sel.dataset.busca !== undefined && n >= 1) buscaComSugestoes(sel);
      else if (sel.dataset.seg !== undefined && n >= 2) segmentado(sel);
      else if (n >= 2 && n <= 4) segmentado(sel);
      else if (n >= 12) buscaComSugestoes(sel);
      if (sel._fcEnriquecido) desviarRotulo(sel);
    };
    form.querySelectorAll('select:not([multiple])').forEach(sel => {
      tentar(sel);
      // Opções que chegam depois (listas carregadas da API).
      if (!sel._fcEnriquecido) {
        const obs = new MutationObserver(() => { tentar(sel); if (sel._fcEnriquecido) obs.disconnect(); });
        obs.observe(sel, { childList: true });
      }
    });
    // Dica: no modal pequeno vai por extenso abaixo do campo, sem o ícone "?".
    form.querySelectorAll('.fc-grade > label .fc-campo-ajuda').forEach(ic => {
      const lbl = ic.closest('label');
      const txt = (ic.getAttribute('aria-label') || '').trim();
      ic.remove();
      if (!txt || txt === 'Ajuda' || lbl.querySelector('.fc-ajuda')) return;
      const sm = document.createElement('small');
      sm.className = 'fc-ajuda';
      sm.textContent = txt.charAt(0).toUpperCase() + txt.slice(1);
      lbl.appendChild(sm);
    });
    // Foco inicial no primeiro campo (não no botão de fechar).
    setTimeout(() => {
      const d = form.closest('dialog');
      if (!d || !d.open) return;
      const alvo = form.querySelector('.fc-busca-inp, .fc-seg button.on, .fc-seg button:not([disabled]), input:not([type=hidden]):not([type=file]):not(.fc-data-picker), select:not(.fc-nativo-oculto), textarea');
      const atual = document.activeElement;
      const ruim = !atual || !form.contains(atual) || atual.classList.contains('fc-nativo-oculto');
      if (alvo && ruim) alvo.focus({ preventScroll: true });
    }, 30);
  }

  const ARQ_MAX_BYTES = 10 * 1024 * 1024;

  function resolverEndpointRelacional(colecao, rede, dados, cfg) {
    const r = encodeURIComponent(rede);
    if (colecao === 'convenios') return `/api/cooperacao/${r}/acordos`;
    if (colecao === 'projetos_cooperacao' || colecao === 'projetos_cooperacao_academica') return `/api/cooperacao/${r}/projetos-cooperacao`;
    if (colecao === 'redes_internacionais') return `/api/cooperacao/${r}/redes-internacionais`;
    if (colecao === 'visibilidade_internacional') return `/api/cooperacao/${r}/visibilidade-internacional`;
    if (colecao === 'compartilhamento_infraestrutura') return `/api/governanca/${r}/compartilhamentos`;
    if (colecao === 'cotutelas_dupla_titulacao' || colecao === 'cotutelas') return `/api/cooperacao/${r}/cotutelas`;
    if (colecao === 'bancas_internacionais') return `/api/cooperacao/${r}/bancas`;
    if (colecao === 'presencas_internacionais') return `/api/casa/${r}/estrangeiros`;
    if (colecao === 'producao_cientifica') return `/api/producoes/${r}`;
    if (colecao === 'propriedade_intelectual') return `/api/producoes/${r}/propriedade-intelectual`;
    if (colecao === 'setor_nao_academico' || colecao === 'parceiros_nao_academicos') return `/api/impacto/${r}/parceiros`;
    if (colecao === 'producoes_impacto' || colecao === 'producoes_impacto_sociedade') return `/api/impacto/${r}/producoes`;
    if (colecao === 'contrapartidas') return `/api/orcamento/${r}/contrapartidas`;
    if (colecao === 'faps') return `/api/orcamento/${r}/faps`;
    if (colecao === 'bolsas_cotas') return `/api/orcamento/${r}/bolsas-cotas`;
    if (colecao === 'despesas') return `/api/orcamento/${r}/registrar-despesa`;
    if (colecao === 'comunicacao') return `/api/governanca/${r}/comunicacao`;
    if (colecao === 'plano_governanca_rede' || colecao === 'governanca') return `/api/governanca/${r}/plano`;
    if (colecao === 'marcos_governanca') return `/api/governanca/${r}/marcos`;
    if (colecao === 'planos') return `/api/planejamento/${r}/planos`;
    if (colecao === 'projetos') return `/api/planejamento/${r}/projetos`;
    if (colecao === 'plano_acao_pei') return `/api/planejamento/${r}/pei`;
    if (colecao === 'temas') return `/api/planejamento/${r}/temas`;
    if (colecao === 'tema_ppg') return `/api/rede/${r}/tema_ppgs`;
    if (colecao === 'diagnostico_mobilidade') return `/api/mobilidade/${r}/diagnostico`;
    if (colecao === 'bolsas' || colecao === 'afastamentos') return `/api/mobilidade/${r}/bolsas`;
    if (colecao === 'editais_internos') return `/api/mobilidade/${r}/editais-internos`;
    if (colecao === 'missoes_trabalho') return `/api/mobilidade/${r}/missoes`;
    if (colecao === 'acolhimento_iah') return `/api/casa/${r}/acolhimento`;
    if (colecao === 'relatorios') return `/api/relatorios/${r}`;
    if (colecao === 'orcamento') return `/api/orcamento/${r}`;
    if (colecao === 'governanca_ies') return `/api/diagnostico/${r}/governanca`;
    if (colecao === 'diagnostico') return `/api/diagnostico/${r}`;
    if (colecao === 'dimensoes') return `/api/indicadores/${r}`;
    if (colecao === 'dimensoes_baseline' || colecao === 'dimensao_baseline_item') return `/api/indicadores/${r}/baseline-items`;
    if (colecao === 'curriculo_internacional') {
      const reg = (dados && dados.registro)
        || (cfg && cfg.fixos && cfg.fixos.registro)
        || (cfg && cfg.variante)
        || '';
      if (reg === 'disciplina') return `/api/curriculo/${r}/disciplinas`;
      if (reg === 'curso') return `/api/curriculo/${r}/iniciativas`;
      if (reg === 'evento') return `/api/casa/${r}/eventos`;
      if (reg === 'acolhimento') return `/api/casa/${r}/acolhimento`;
    }
    return `/api/${r}/${encodeURIComponent(colecao)}`;
  }

  let _cachePaisesRegiao = null;
  async function obterPaisesRegiao() {
    if (_cachePaisesRegiao) return _cachePaisesRegiao;
    try {
      const res = await fetch('/assets/dados/paises-regiao.json');
      if (res.ok) _cachePaisesRegiao = await res.json();
    } catch (_) {}
    return _cachePaisesRegiao || { brics: [], regioes: {} };
  }

  async function derivarGeografiaDePaisesRegiao(paisNome) {
    const bruto = String(paisNome || '').trim();
    if (!bruto) return {};
    const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const alvo = norm(bruto);
    let iso3 = /^[A-Za-z]{3}$/.test(bruto) ? bruto.toUpperCase() : '';
    if (!iso3 && window.CGT_LISTAS && typeof window.CGT_LISTAS.paises === 'function') {
      try {
        const lista = await window.CGT_LISTAS.paises();
        const achado = (lista || []).find(p =>
          norm(p.nome) === alvo || norm(p.nome_en) === alvo || String(p.iso3 || '').toUpperCase() === bruto.toUpperCase()
        );
        if (achado && achado.iso3) iso3 = String(achado.iso3).toUpperCase();
      } catch (_) {}
    }
    const pr = await obterPaisesRegiao();
    let regiao = '';
    if (iso3 && pr && pr.regioes) {
      for (const [chaveReg, codigos] of Object.entries(pr.regioes)) {
        if (Array.isArray(codigos) && codigos.includes(iso3)) {
          regiao = chaveReg.toUpperCase();
          break;
        }
      }
    }
    if (!regiao && window.CGT_LISTAS && typeof window.CGT_LISTAS.regiaoDoPais === 'function') {
      const r = await window.CGT_LISTAS.regiaoDoPais(bruto);
      if (r) regiao = String(r).toUpperCase();
    }
    const isBrics = iso3 && Array.isArray(pr && pr.brics) ? pr.brics.includes(iso3) : false;
    const out = { is_brics: isBrics };
    if (regiao) out.regiao_geografica = regiao;
    return out;
  }

  function resolverUrlItemRelacional(colecao, rede, id, dados, cfg) {
    const base = resolverEndpointRelacional(colecao, rede, dados, cfg);
    const encId = encodeURIComponent(id);
    if (colecao === 'diagnostico') return `${base}/ies/${encId}`;
    if (colecao === 'governanca' || colecao === 'plano_governanca_rede') return base;
    if (colecao === 'despesas') return `/api/orcamento/${encodeURIComponent(rede)}/despesas/${encId}`;
    return `${base}/${encId}`;
  }

  async function excluir(colecao, id, dados, cfg) {
    const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
    if (!rede) throw new Error('Sem rede na URL.');
    const token = localStorage.getItem('cgt_token');
    const url = resolverUrlItemRelacional(colecao, rede, id, dados, cfg);
    const res = await fetch(url, {
      method: 'DELETE',
      headers: token ? { 'Authorization': `Bearer ${token}` } : {}
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw erroHttp(res, err, tr('Falha ao excluir.'));
    }
    if (res.status === 204) return { ok: true };
    return await res.json().catch(() => ({ ok: true }));
  }

  // Erro com texto para quem usa: o rodapé do formulário mostra e.usuario.
  function erroUsuario(msg) {
    return Object.assign(new Error(msg), { usuario: msg });
  }

  async function subirArquivos(form, campos, colecao) {
    const daVez = campos.filter(c => c.tipo === 'arquivo');
    if (!daVez.length) return {};

    const pendentes = daVez
      .map(c => {
        const el = form.elements[c.nome];
        const files = el && el.files ? Array.from(el.files) : [];
        return { c, files };
      })
      .filter(x => x.files.length > 0);
    if (!pendentes.length) return {};

    const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE || 'default';

    const token = localStorage.getItem('cgt_token');
    const saida = {};
    for (const { c, files } of pendentes) {
      const ids = [];
      const limiteBytes = c.maxBytes || (colecao === 'termos' ? 5 * 1024 * 1024 : ARQ_MAX_BYTES);
      const limiteMb = Math.round(limiteBytes / (1024 * 1024));
      for (const f of files) {
        if (f.size > limiteBytes) {
          const mb = (f.size / (1024 * 1024)).toFixed(1).replace('.', ',');
          throw erroUsuario(tr('O arquivo tem %{mb} MB; o limite é %{limite} MB.', { mb: mb, limite: limiteMb }));
        }
        const aceito = (c.accept || 'application/pdf').split(',').map(s => s.trim()).filter(Boolean);
        const nomeLow = String(f.name || '').toLowerCase();
        if (!aceito.some(a => {
          if (a === '*/*') return true;
          if (a.startsWith('.')) return nomeLow.endsWith(a.toLowerCase());
          if (a.endsWith('/*')) return f.type && f.type.startsWith(a.slice(0, -1));
          return f.type === a;
        })) {
          throw erroUsuario(tr('"%{nome}" não é do tipo aceito.', { nome: f.name }));
        }
        const formData = new FormData();
        formData.append('file', f);
        formData.append('rede', rede);
        formData.append('categoria', colecao || 'geral');
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: token ? { 'Authorization': `Bearer ${token}` } : {},
          body: formData,
        });
        if (!res.ok) {
          const erroJson = await res.json().catch(() => ({}));
          throw erroUsuario(typeof erroJson.detail === 'string' ? erroJson.detail : tr('Falha ao enviar o arquivo.'));
        }
        const data = await res.json();
        ids.push(data.id);
      }
      saida[c.nome] = (c.multiplo || ids.length > 1) ? ids : ids[0];
      if (colecao === 'plano_acao_pei' && c.nome === 'arquivo' && files.length === 1) {
        const mb = files[0].size / (1024 * 1024);
        saida.tamanho = (mb >= 1 ? mb.toFixed(1) + ' MB' : Math.max(1, Math.round(files[0].size / 1024)) + ' KB').replace('.', ',');
      }
    }
    return saida;
  }

  function valorDe(form, c) {

    if (c.tipo === 'arquivo') return undefined;

    if (c.visivelQuando) {
      if (!condicaoBate(form, c.visivelQuando)) return undefined;
    }

    if (c.tipo === 'pares') {
      const a = c.campoA || 'instituicao';
      const b = c.campoB || 'pais';
      const linhas = [...form.querySelectorAll(
        '.fc-pares[data-campo="' + c.nome + '"] .fc-par')];
      return linhas.map(l => {
        const par = {};
        par[a] = String((l.querySelector('.fc-par-a') || {}).value || '').trim();
        par[b] = paisCanonico((l.querySelector('.fc-par-b') || {}).value);
        return par;
      }).filter(p => p[a] || p[b]);
    }
    if (c.tipo === 'linhas') {
      const cols = c.colunas || [];
      const linhas = [...form.querySelectorAll(
        '.fc-linhas[data-campo="' + c.nome + '"] .fc-linha')];
      return linhas
        .map(l => linhaLida(cols, col => {
          const el = l.querySelector('[data-col="' + col.nome + '"]');
          return String((el || {}).value || '');
        }))
        .filter(o => linhaVale(cols, o));
    }

    if (c.tipo === 'checklist') {
      const marcadas = [...form.querySelectorAll(
        '.fc-check[data-campo="' + c.nome + '"] input[type="checkbox"]:checked')];
      const vals = marcadas.map(i => i.value);
      return c.numerico ? vals.map(v => Number(v)) : vals;
    }
    if (c.tipo === 'chips') {
      const marcados = [...form.querySelectorAll(
        '.fc-chips[data-campo="' + c.nome + '"] .fc-chip[aria-pressed="true"]')];
      const vals = marcados.map(b => b.dataset.valor);
      return vals.map(v => (c.numerico ? Number(v) : v));
    }
    const el = form.elements[c.nome];
    if (!el) return undefined;

    if (c.tipo === 'checkbox') return !!el.checked;
    if (c.tipo === 'multi') {
      const vals = [...el.selectedOptions].map(o => o.value);
      return vals.map(v => (c.numerico ? Number(v) : v));
    }
    const bruto = String(el.value || '').trim();
    if (!bruto) return undefined;

    if (c.tipo === 'booleano') return bruto === 'sim';
    if (c.tipo === 'data') {
      const iso = brParaIso(bruto);
      return iso || undefined;
    }
    if (c.tipo === 'moeda') {

      const n = window.CGT.moedaParaNumero(bruto);
      return n === null ? undefined : n;
    }
    if (c.tipo === 'numero') {
      const n = Number(bruto);
      return isFinite(n) ? n : undefined;
    }

    if (c.lista === 'paises') return paisCanonico(bruto);
    if (c.tipo === 'lista') {
      return bruto.split(',').map(s => s.trim()).filter(Boolean)
        .map(v => (c.numerico ? Number(v) : v));
    }
    return bruto;
  }

  function idDaChave(v) {
    return String(v == null ? '' : v)
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toUpperCase().trim()
      .replace(/[^A-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function toast(msg, tipo) {
    const el = document.createElement('div');
    el.className = 'pa-toast' + (tipo === 'erro' ? ' pa-toast--erro' : '');
    el.setAttribute('role', 'alert');
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 6000);
  }

  const MSG_SESSAO = 'Sessão expirada, faça login novamente.';

  function erroHttp(res, err, padrao) {
    const detalheBruto = err && err.detail;
    const detalhe = Array.isArray(detalheBruto)
      ? detalheBruto.map(d => (d && (d.msg || d.message)) || String(d || '')).filter(Boolean).join('; ')
      : (typeof detalheBruto === 'string' ? detalheBruto : '');
    const e = new Error(detalhe || padrao);
    if (res.status === 401) { e.sessao = true; e.usuario = tr(MSG_SESSAO); }
    else if (res.status === 403) e.usuario = tr('Você não tem permissão para esta operação.');
    return e;
  }

  async function gravar(colecao, dados, id, apagar, chave, cfg) {
    const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
    if (!rede) throw new Error('Sem rede na URL.');
    const token = localStorage.getItem('cgt_token');
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    };

    let targetId = id;
    if (!targetId && chave && colecao !== 'temas' && colecao !== 'diagnostico') {
      targetId = idDaChave(dados[chave]);
    }

    if (colecao === 'diagnostico' && !dados.ies && dados.sigla) {
      dados = Object.assign({}, dados, { ies: dados.sigla });
    }

    // Planos: o formulário edita `indicadores`, mas a base guarda em `indicadores_metas`.
    // Grava sempre no formato canônico e esvazia o outro, para não contar em dobro.
    if (colecao === 'planos' && Array.isArray(dados.indicadores)) {
      dados = Object.assign({}, dados, {
        indicadores_metas: dados.indicadores
          .filter(i => i && String(i.nome || i.titulo || '').trim())
          .map(i => {
            const extra = Object.assign({}, i);
            ['nome', 'natureza', 'meta_5_ano', 'meta_intermediaria', 'valor', 'valor_atingido_2_ano', 'valor_atingido_5_ano'].forEach(k => delete extra[k]);
            return Object.assign(extra, {
              titulo: String(i.nome || i.titulo || '').trim(),
              tipo: String(i.natureza || i.tipo || '').toLowerCase() === 'qualitativo' ? 'Qualitativo' : 'Quantitativo',
              situacao_atual: i.situacao_atual == null ? '' : String(i.situacao_atual),
              meta_2_ano: i.meta_2_ano == null ? '' : String(i.meta_2_ano),
              meta_final: (i.meta_5_ano != null && i.meta_5_ano !== '') ? String(i.meta_5_ano) : (i.meta_final == null ? '' : String(i.meta_final)),
            });
          }),
        indicadores: [],
      });
    }

    if (targetId) {
      const url = resolverUrlItemRelacional(colecao, rede, targetId, dados, cfg);
      const res = await fetch(url, {
        method: 'PUT',
        headers,
        body: JSON.stringify(dados)
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw erroHttp(res, err, tr('Falha ao salvar dados.'));
      }
      return await res.json();
    } else {
      const url = resolverEndpointRelacional(colecao, rede, dados, cfg);
      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(dados)
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw erroHttp(res, err, tr('Falha ao cadastrar registro.'));
      }
      return await res.json();
    }
  }

  function separar(campos, principais, cfg) {
    const visiveis = (campos || []).filter(c => !c.oculto);
    if (cfg && (cfg.exclusivo || cfg.semResto)) {
      return [visiveis, []];
    }
    if (!principais || !principais.length) return [visiveis, []];

    const chave = new Set(principais);
    const naFrente = c => chave.has(c.nome) || c.obrigatorio || c.frente || c.visivelQuando || c.obrigatorioQuando;
    const frente = visiveis.filter(naFrente);
    const resto = visiveis.filter(c => !naFrente(c));

    return frente.length ? [frente, resto] : [visiveis, []];
  }

  // Condição de campo; `e` encadeia uma segunda condição (E lógico).
  function condicaoBate(form, reg) {
    const gatilho = form.elements[reg.campo];
    if (!gatilho) return true;
    const v = String(gatilho.value || '').trim();
    const ok = Array.isArray(reg.valores) ? reg.valores.includes(v) : (reg.valor === v);
    return ok && (reg.e ? condicaoBate(form, reg.e) : true);
  }

  function render(host, cfg) {
    if (!host) return;

    const emA4 = !!(cfg.layoutA4 || (host && typeof host.closest === 'function' && host.closest('.a4-page')));
    const modoEdicao = Boolean(cfg.id);
    const TIPOS_CURTOS = new Set(['numero', 'data', 'moeda', 'booleano', 'select']);
    const valoresAtuais = cfg.valores || cfg.dados || {};
    const camposPrep = (cfg.campos || [])
      .filter(c => !c.somenteEdicao || modoEdicao)
      .map(c => {
        let item = c;
        if (Array.isArray(c.opcoes) && c.opcoes.some(o => o && typeof o === 'object' && o.oculto)) {
          const valAtual = valoresAtuais[c.nome] != null ? String(valoresAtuais[c.nome]) : '';
          item = Object.assign({}, item, {
            opcoes: c.opcoes.filter(o => !(o && typeof o === 'object' && o.oculto && String(o.valor) !== valAtual)),
          });
        }
        if (c.tipo === 'linhas' && Array.isArray(c.colunas)) {
          item = Object.assign({}, item, {
            colunas: item.colunas.filter(col => !col.somenteEdicao || modoEdicao),
          });
        }
        if (emA4 && !item.largo && !item.span && !item.colSpan && TIPOS_CURTOS.has(item.tipo)) {
          return Object.assign({ _colSpanAuto: 6 }, item);
        }
        return item;
      });
    cfg.campos = camposPrep;
    const usa12 = emA4 || camposPrep.some(c => c.colSpan || c._colSpanAuto);

    const [frente, resto] = separar(camposPrep, cfg.principais, cfg);

    const temPares = frente.some(c => c.tipo === 'pares' || c.nome === 'instituicoes');
    const classeMais = 'fc-mais' + (temPares ? ' fc-span-3' : ' fc-largo');
    const abertoGaveta = resto.some(c => cfg.dados && cfg.dados[c.nome] != null && cfg.dados[c.nome] !== '');
    const classeGradeResto = usa12
      ? ' fc-grade-12'
      : (resto.some(c => c.span || c.secao) ? ' fc-grade-6' : '');
    const classeGradeFrente = usa12
      ? ' fc-grade-12'
      : (frente.some(c => c.span || c.secao) ? ' fc-grade-6' : '');
    const htmlMais = resto.length
      ? '<details class="' + classeMais + '"' + (abertoGaveta ? ' open' : '') + '>'
        + '<summary>' + esc(tr('Outros campos (%{n})', { n: resto.length })) + '</summary>'
        + '<div class="fc-grade' + classeGradeResto + '">'
        + resto.map(campoHTML).join('') + '</div>'
        + '</details>'
      : '';

    host.innerHTML = ''
      + '<details class="fc-bloco"' + (cfg.aberto ? ' open' : '') + '>'
        + '<summary>' + esc(cfg.titulo ? tr(cfg.titulo) : tr('Novo em %{colecao}', { colecao: cfg.colecao })) + '</summary>'
        + '<form class="mb-form fc-form" data-colecao="' + esc(cfg.colecao || '') + '"'
          + (cfg.colecao === 'comunicacao_ppgs' || cfg.colecao === 'governanca' ? ' novalidate' : '') + '>'

          + '<div class="fc-grade' + classeGradeFrente
            + '">'
            + frente.map(campoHTML).join('')
            + htmlMais
          + '</div>'
          + '<div class="mb-acoes fc-rodape no-print">'
            + '<span class="mb-status" role="status" aria-live="polite"></span>'
            + (cfg.aoCancelar || cfg.id
                ? '<button type="button" class="mb-btn mb-btn-secundario" data-fc-cancelar>' + esc(tr('Cancelar')) + '</button>'
                : '')
            + '<button type="submit" class="mb-btn mb-btn-primario">' + esc(tr(cfg.textoSalvar || 'Salvar')) + '</button>'
          + '</div>'
        + '</form>'
      + '</details>';

    if ((cfg.campos || []).some(c => c.tipo === 'pares' || c.lista === 'paises')) {
      if (!document.getElementById('fc-lista-paises')) {
        const dl = document.createElement('datalist');
        dl.id = 'fc-lista-paises';
        document.body.appendChild(dl);
      }
      paises().then(nomes => {
        _porChave = new Map(nomes.map(n => [chave(n), n]));
        const dl = document.getElementById('fc-lista-paises');
        if (!dl || dl.childElementCount) return;
        dl.innerHTML = nomes.map(n => '<option value="' + esc(n) + '">').join('');
      });
    }

    const form = host.querySelector('form');
    const status = host.querySelector('.mb-status');

    const camposEndpoint = (cfg.campos || []).filter(c => c.endpoint && c.tipo === 'select');
    if (camposEndpoint.length && typeof fetch === 'function') {
      camposEndpoint.forEach(c => {
        fetch(c.endpoint, { credentials: 'include' })
          .then(r => (r.ok ? r.json() : null))
          .then(lista => {
            if (!Array.isArray(lista) || !lista.length) return;
            const select = form.elements[c.nome];
            if (!select || select.tagName !== 'SELECT') return;
            const valorAtual = select.value || (cfg.valores && cfg.valores[c.nome]) || '';
            let html = '<option value="">' + esc(tr(c.placeholder || 'Selecione...')) + '</option>';
            html += lista.map(item => {
              const v = String(item.codigo || item.valor || item.id || '');
              const lbl = String(item.descricao || item.label || item.nome || v);
              const texto = item.codigo && item.descricao ? (item.codigo + ' — ' + item.descricao) : lbl;
              const sel = v === String(valorAtual) ? ' selected' : '';
              return '<option value="' + esc(v) + '"' + sel + '>' + esc(texto) + '</option>';
            }).join('');
            select.innerHTML = html;
          })
          .catch(() => {});
      });
    }

    if ((cfg.campos || []).some(c => ehCampoIes(c.nome) || (c.nome === 'ies_participantes' && c.tipo === 'checklist'))) {
      obterIesDaRede().then(lista => {
        if (!lista || !lista.length) return;
        (cfg.campos || []).forEach(c => {
          if (c.nome === 'ies_participantes' && c.tipo === 'checklist') {
            const box = form.querySelector('.fc-check[data-campo="ies_participantes"]');
            if (!box) return;
            const atuais = Array.isArray(cfg.valores && cfg.valores.ies_participantes)
              ? cfg.valores.ies_participantes.map(v => String(v || '').trim()).filter(Boolean)
              : [];
            const marcadosUpper = new Set(atuais.map(v => v.toUpperCase()));
            const itensLista = lista.slice();
            atuais.forEach(sigla => {
              if (!itensLista.some(o => String(o.valor).toUpperCase() === sigla.toUpperCase())) {
                itensLista.push({ valor: sigla, label: sigla });
              }
            });
            box.innerHTML = itensLista.map((o, i) => {
              const v = String(o.valor);
              const t = String(o.label || o.valor);
              const id = 'fc-ck-ies_participantes-' + i;
              const busca = String(t + ' ' + v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
              const checked = marcadosUpper.has(v.toUpperCase()) ? ' checked' : '';
              return '<label class="fc-check-item" for="' + esc(id) + '" data-filtro-texto="' + esc(busca) + '">'
                + '<input type="checkbox" id="' + esc(id) + '" data-check="ies_participantes" value="' + esc(v) + '"' + checked + '>'
                + '<span>' + esc(t) + '</span></label>';
            }).join('');
            const countEl = form.querySelector('[data-check-count="ies_participantes"]');
            if (countEl) {
              const n = box.querySelectorAll('input[type="checkbox"]:checked').length;
              countEl.textContent = n === 1 ? tr('%{n} selecionado', { n: n }) : tr('%{n} selecionados', { n: n });
            }
            return;
          }
          if (ehCampoIes(c.nome)) {
            const select = form.elements[c.nome];
            if (select && select.tagName === 'SELECT') {
              const valorAtual = select.value || (cfg.valores && cfg.valores[c.nome]) || '';
              const temValor = valorAtual && !lista.some(o => String(o.valor).toUpperCase() === String(valorAtual).toUpperCase());
              let opcoesHtml = '<option value="">' + esc(tr(c.placeholder || 'Selecione a IES...')) + '</option>';
              if (temValor) {
                opcoesHtml += '<option value="' + esc(valorAtual) + '" selected>' + esc(valorAtual) + '</option>';
              }
              opcoesHtml += lista.map(o => {
                const sel = String(o.valor).toUpperCase() === String(valorAtual).toUpperCase() ? ' selected' : '';
                return '<option value="' + esc(o.valor) + '"' + sel + '>' + esc(o.label) + '</option>';
              }).join('');
              select.innerHTML = opcoesHtml;
              if (valorAtual) select.value = valorAtual;
            }
          }
        });
      });
    }

    if (cfg.colecao === 'editais_internos') {
      const selFluxo = form.elements['tipo_fluxo'];
      const selMod = form.elements['publico_alvo'];
      const chkMod = form.querySelector('.fc-check[data-campo="publico_alvo"]');
      const MODALIDADES_OUT = [
        'Doutorado Sanduíche',
        'Professor Visitante Júnior',
        'Professor Visitante Sênior',
        'Capacitação de Curta Duração',
      ];
      const MODALIDADES_IN = [
        'Professor Visitante no Brasil',
        'Jovem Talento com Experiência no Exterior',
        'Pós-Doutorado com Experiência no Exterior',
        'Doutorado Sanduíche no Brasil',
      ];
      if (selFluxo && chkMod) {
        const filtrarChecklistEdital = (limparOcultas) => {
          const fluxo = String(selFluxo.value || '').toUpperCase();
          const permitidas = fluxo === 'OUT'
            ? new Set(MODALIDADES_OUT)
            : (fluxo === 'IN' ? new Set(MODALIDADES_IN) : null);
          chkMod.querySelectorAll('.fc-check-item').forEach(item => {
            const inp = item.querySelector('input[type="checkbox"]');
            if (!inp) return;
            const visivel = !permitidas || permitidas.has(inp.value);
            item.hidden = !visivel;
            item.style.display = visivel ? '' : 'none';
            if (!visivel && limparOcultas) inp.checked = false;
          });
        };
        selFluxo.addEventListener('change', () => filtrarChecklistEdital(true));
        setTimeout(() => filtrarChecklistEdital(false), 0);
      } else if (selFluxo && selMod) {
        const atualizarModalidadesEdital = () => {
          const fluxo = String(selFluxo.value || '').toUpperCase();
          const atual = selMod.value || (cfg.valores && cfg.valores.publico_alvo) || '';
          const lista = fluxo === 'OUT'
            ? MODALIDADES_OUT
            : (fluxo === 'IN' ? MODALIDADES_IN : MODALIDADES_OUT.concat(MODALIDADES_IN));
          let html = '<option value="">' + esc(tr('Selecione...')) + '</option>';
          if (atual && !lista.includes(atual)) {
            html += '<option value="' + esc(atual) + '" selected>' + esc(tr(atual)) + '</option>';
          }
          html += lista.map(m => '<option value="' + esc(m) + '"' + (m === atual ? ' selected' : '') + '>' + esc(tr(m)) + '</option>').join('');
          selMod.innerHTML = html;
          if (atual && (lista.includes(atual) || selMod.querySelector('option[value="' + atual.replace(/"/g, '\\"') + '"]'))) {
            selMod.value = atual;
          }
        };
        selFluxo.addEventListener('change', atualizarModalidadesEdital);
        setTimeout(atualizarModalidadesEdital, 0);
      }
    }

    if (cfg.colecao === 'comunicacao_ppgs') {
      // Campo complementar breve para "Outro(s)" em Idiomas Disponíveis
      const chkWrap = form.querySelector('.fc-check[data-campo="idiomas"]');
      if (chkWrap && !form.querySelector('.fc-idioma-outro-wrap')) {
        const outroWrap = document.createElement('div');
        outroWrap.className = 'fc-idioma-outro-wrap';
        outroWrap.style.display = 'none';
        outroWrap.innerHTML = '<input type="text" name="idioma_outro" placeholder="' + esc(tr('Especifique outro(s) idioma(s)...')) + '" aria-label="' + esc(tr('Especifique outro(s) idioma(s)')) + '">';
        chkWrap.insertAdjacentElement('afterend', outroWrap);
        const inpOutro = outroWrap.querySelector('input[name="idioma_outro"]');
        if (inpOutro && cfg.valores && cfg.valores.idioma_outro) {
          inpOutro.value = String(cfg.valores.idioma_outro);
        }
        const chkOutro = chkWrap.querySelector('input[type="checkbox"][value="Outro(s)"]');
        const syncOutro = () => {
          outroWrap.style.display = chkOutro && chkOutro.checked ? '' : 'none';
        };
        if (chkOutro) {
          chkOutro.addEventListener('change', syncOutro);
          setTimeout(syncOutro, 0);
        }
      }
    }

    if ((cfg.campos || []).some(c => (c.nome === 'pais' || c.nome === 'pais_origem' || c.nome === 'pais_destino' || c.nome === 'pais_estrangeiro') && c.tipo === 'select')) {
      paises().then(nomes => {
        if (!nomes || !nomes.length) return;
        (cfg.campos || []).forEach(c => {
          if ((c.nome === 'pais' || c.nome === 'pais_origem' || c.nome === 'pais_destino' || c.nome === 'pais_estrangeiro') && c.tipo === 'select') {
            const select = form.elements[c.nome];
            if (select && select.tagName === 'SELECT') {
              const valorAtual = select.value || (cfg.valores && cfg.valores[c.nome]) || '';
              const temValor = valorAtual && !nomes.some(n => chave(n) === chave(valorAtual));
              let opcoesHtml = '<option value="">' + esc(tr(c.placeholder || 'Selecione o país...')) + '</option>';
              if (temValor) {
                opcoesHtml += '<option value="' + esc(valorAtual) + '" selected>' + esc(valorAtual) + '</option>';
              }
              opcoesHtml += nomes.map(n => {
                const sel = chave(n) === chave(valorAtual) ? ' selected' : '';
                return '<option value="' + esc(n) + '"' + sel + '>' + esc(n) + '</option>';
              }).join('');
              select.innerHTML = opcoesHtml;
              if (valorAtual) select.value = valorAtual;
            }
          }
        });
      });
    }

    if ((cfg.campos || []).some(c => (c.nome === 'ppg_id' || c.nome === 'ppg') && c.tipo === 'select' && (!c.opcoes || !c.opcoes.length))) {
      const campoPpg = (cfg.campos || []).find(c => (c.nome === 'ppg_id' || c.nome === 'ppg') && c.tipo === 'select' && (!c.opcoes || !c.opcoes.length));
      const selPpg = form.elements[campoPpg.nome];
      const selIesPpg = form.elements['instituicao_id'] || form.elements['ies'];
      const selNotaPpg = form.elements['nota'];
      const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
      if (selPpg && selPpg.tagName === 'SELECT' && rede) {
        const token = localStorage.getItem('cgt_token');
        const headers = token ? { Authorization: 'Bearer ' + token } : {};
        const listaPpgsLookup = [];
        const usaNomeComoValor = campoPpg.nome === 'ppg';

        const valorOpcaoPpg = (p) => usaNomeComoValor
          ? (p.nome_ppg || p.codigo_ppg || '')
          : (p.codigo_ppg || p.id || '');

        const sincronizarMetaPpg = () => {
          const val = String(selPpg.value || '').trim();
          if (!val) return;
          const iesAtiva = selIesPpg ? String(selIesPpg.value || '').trim().toUpperCase() : '';
          const match = listaPpgsLookup.find(p =>
            valorOpcaoPpg(p) === val && (!iesAtiva || !p.ies || String(p.ies).toUpperCase() === iesAtiva)
          ) || listaPpgsLookup.find(p => valorOpcaoPpg(p) === val);
          if (!match) return;
          if (selNotaPpg && match.nota != null && ['3', '4', '5', '6', '7'].includes(String(match.nota))) {
            selNotaPpg.value = String(match.nota);
            selNotaPpg.dispatchEvent(new Event('change', { bubbles: true }));
          }
          if (match.codigo_ppg) {
            selPpg.dataset.codigoSucupira = String(match.codigo_ppg);
          }
        };

        const popularSelectPpg = () => {
          const iesAtiva = selIesPpg ? String(selIesPpg.value || '').trim().toUpperCase() : '';
          const filtrados = iesAtiva
            ? listaPpgsLookup.filter(p => !p.ies || String(p.ies).toUpperCase() === iesAtiva)
            : listaPpgsLookup;
          const base = filtrados.length ? filtrados : listaPpgsLookup;
          const vistos = new Set();
          const unicos = [];
          base.forEach(p => {
            const val = valorOpcaoPpg(p);
            const k = `${val}|${p.ies || ''}`;
            if (val && !vistos.has(k)) {
              vistos.add(k);
              unicos.push(p);
            }
          });
          const valorAtual = selPpg.value || (cfg.valores && (cfg.valores[campoPpg.nome] || cfg.valores.ppg_id || cfg.valores.ppg)) || '';
          let html = '<option value="">' + esc(tr(campoPpg.placeholder || 'Selecione o PPG…')) + '</option>';
          if (valorAtual && !unicos.some(p => valorOpcaoPpg(p) === valorAtual)) {
            html += '<option value="' + esc(valorAtual) + '" selected>' + esc(valorAtual) + '</option>';
          }
          html += unicos.map(p => {
            const val = valorOpcaoPpg(p);
            const rotBase = p.nome_ppg && p.codigo_ppg && p.nome_ppg !== p.codigo_ppg
              ? `${p.nome_ppg} (${p.codigo_ppg})`
              : (p.nome_ppg || p.codigo_ppg || val);
            const extras = [p.ies, p.nota ? `Nota ${p.nota}` : ''].filter(Boolean).join(' · ');
            const rot = extras ? `${rotBase} — ${extras}` : rotBase;
            const sel = val === valorAtual ? ' selected' : '';
            return '<option value="' + esc(val) + '"' + sel + '>' + esc(rot) + '</option>';
          }).join('');
          selPpg.innerHTML = html;
          if (valorAtual) selPpg.value = valorAtual;
          sincronizarMetaPpg();
        };

        if (selIesPpg) selIesPpg.addEventListener('change', popularSelectPpg);
        selPpg.addEventListener('change', sincronizarMetaPpg);

        fetch(`/api/rede/${encodeURIComponent(rede)}/tema_ppgs`, { headers })
          .then(r => (r.ok ? r.json() : []))
          .then(async ppgs => {
            const arr = Array.isArray(ppgs) ? ppgs : [];
            arr.forEach(p => {
              if (p && (p.codigo_ppg || p.nome_ppg || p.id)) {
                listaPpgsLookup.push({
                  id: p.id ? String(p.id) : '',
                  codigo_ppg: p.codigo_ppg || '',
                  nome_ppg: p.nome_ppg || p.codigo_ppg || '',
                  ies: p.ies || '',
                  nota: p.nota,
                  tema_nome: p.tema_nome || '',
                });
              }
            });
            popularSelectPpg();
          })
          .catch(() => {});
      }
    }

    if ((cfg.campos || []).some(c => (c.nome === 'tema_id' || c.nome === 'tema' || c.nome === 'tema_nome' || c.nome === 'tema_vinculado') && c.tipo === 'select' && (!c.opcoes || !c.opcoes.length))) {
      obterTemasDaRede().then(listaTemas => {
        const temas = Array.isArray(listaTemas) ? listaTemas : [];
        (cfg.campos || []).forEach(c => {
          if ((c.nome === 'tema_id' || c.nome === 'tema' || c.nome === 'tema_nome' || c.nome === 'tema_vinculado') && c.tipo === 'select') {
            if (!temas.length && c.nome !== 'tema_vinculado') return;
            const select = form.elements[c.nome];
            if (select && select.tagName === 'SELECT') {
              const valorAtual = select.value || (cfg.valores && (cfg.valores[c.nome] || cfg.valores.tema_id || cfg.valores.tema || cfg.valores.tema_nome)) || '';
              const usaUuid = c.nome === 'tema_id' || c.nome === 'tema_nome' || c.nome === 'tema';
              const opcoesBase = temas.map(t => {
                const uuid = t.id ? String(t.id) : '';
                const nome = String(t.nome || t.titulo || t.label || uuid).trim();
                return {
                  val: usaUuid ? (uuid || t.valor || nome) : (t.valor || nome || uuid),
                  rot: t.label || nome,
                  nome,
                  uuid,
                };
              });
              if (c.nome === 'tema_vinculado') {
                opcoesBase.push({ val: 'Outro / Não se aplica', rot: tr('Outro / Não se aplica'), nome: 'Outro / Não se aplica', uuid: '' });
              }
              const valLow = String(valorAtual || '').trim().toLowerCase();
              const matchAtual = valLow
                ? opcoesBase.find(o => String(o.val).toLowerCase() === valLow || o.nome.toLowerCase() === valLow || (o.uuid && o.uuid.toLowerCase() === valLow))
                : null;
              const valorResolvido = matchAtual ? matchAtual.val : valorAtual;
              const temValor = valorResolvido && !matchAtual;
              let opcoesHtml = '<option value="">' + esc(tr(c.placeholder || 'Selecione o tema estratégico...')) + '</option>';
              if (temValor) {
                opcoesHtml += '<option value="' + esc(valorResolvido) + '" selected>' + esc(valorResolvido) + '</option>';
              }
              opcoesHtml += opcoesBase.map(o => {
                const sel = String(o.val).toLowerCase() === String(valorResolvido || '').toLowerCase() ? ' selected' : '';
                return '<option value="' + esc(o.val) + '"' + sel + '>' + esc(o.rot) + '</option>';
              }).join('');
              select.innerHTML = opcoesHtml;
              if (valorResolvido) select.value = valorResolvido;
            }
          }
        });
      });
    }

    if ((cfg.campos || []).some(c => c.nome === 'repasse_id' && c.tipo === 'select')) {
      if (window.CGT && typeof window.CGT.carregar === 'function') {
        window.CGT.carregar('repasses').then(repasses => {
          const lista = Array.isArray(repasses) ? repasses : [];
          const select = form.elements.repasse_id;
          if (!select || select.tagName !== 'SELECT') return;
          const valorAtual = select.value || (cfg.valores && cfg.valores.repasse_id) || '';
          let html = '<option value="">' + esc(tr('Selecione o repasse…')) + '</option>';
          if (valorAtual && !lista.some(r => String(r.id) === String(valorAtual))) {
            html += '<option value="' + esc(valorAtual) + '" selected>' + esc(valorAtual) + '</option>';
          }
          html += lista.map(r => {
            const idStr = String(r.id || '');
            const partes = [r.numero_auxpe || r.numero_processo || idStr.slice(0, 8), r.ies, r.ano].filter(Boolean);
            const rot = partes.join(' — ');
            const sel = idStr === String(valorAtual) ? ' selected' : '';
            return '<option value="' + esc(idStr) + '"' + sel + '>' + esc(rot) + '</option>';
          }).join('');
          select.innerHTML = html;
          if (valorAtual) select.value = valorAtual;
        }).catch(() => {});
      }
    }

    const btnCancelar = host.querySelector('[data-fc-cancelar]');
    if (btnCancelar) {
      btnCancelar.addEventListener('click', (ev) => {
        ev.preventDefault();
        if (cfg.aoCancelar) cfg.aoCancelar();
      });
    }

    if (cfg.valores) {
      for (const c of cfg.campos || []) {
        const v = cfg.valores[c.nome];
        if (v === undefined || v === null) continue;
        if (c.tipo === 'pares') {
          const caixa = form.querySelector('.fc-pares[data-campo="' + c.nome + '"]');
          const linhas = Array.isArray(v) ? v : [];
          if (caixa && linhas.length) {
            const cab = caixa.querySelector('.fc-par-cab');
            if (cab) cab.hidden = false;
            caixa.querySelectorAll('.fc-par').forEach(l => l.remove());
            const mais = caixa.querySelector('[data-par-mais]');
            linhas.forEach(p => mais.insertAdjacentHTML('beforebegin',
              parLinhaHTML(c, p[c.campoA || 'instituicao'], p[c.campoB || 'pais'])));
          }
          continue;
        }
        if (c.tipo === 'linhas') {
          const caixa = form.querySelector('.fc-linhas[data-campo="' + c.nome + '"]');
          const itens = Array.isArray(v) ? v : [];
          if (caixa && itens.length) {
            caixa.querySelectorAll('.fc-linha').forEach(l => l.remove());
            const mais = caixa.querySelector('[data-linha-mais]');
            itens.forEach((o, i) => mais.insertAdjacentHTML('beforebegin', linhaHTML(c, o, i)));
            renumerarCartoes(caixa);
          }
          continue;
        }
        if (c.tipo === 'chips') {
          const marcar = new Set((Array.isArray(v) ? v : [v]).map(String));
          form.querySelectorAll('.fc-chips[data-campo="' + c.nome + '"] .fc-chip')
            .forEach(b => {
              if (marcar.has(b.dataset.valor)) b.setAttribute('aria-pressed', 'true');
            });
          continue;
        }
        if (c.tipo === 'checklist') {
          const marcados = new Set((Array.isArray(v) ? v : [v]).map(String));
          form.querySelectorAll('.fc-check[data-campo="' + c.nome + '"] input[type="checkbox"]')
            .forEach(chk => {
              chk.checked = marcados.has(chk.value);
            });
          const countEl = form.querySelector('[data-check-count="' + c.nome + '"]');
          if (countEl) {
            const totalSel = form.querySelectorAll('.fc-check[data-campo="' + c.nome + '"] input[type="checkbox"]:checked').length;
            countEl.textContent = totalSel === 1 ? tr('%{n} selecionado', { n: totalSel }) : tr('%{n} selecionados', { n: totalSel });
          }
          continue;
        }
        const el = form.elements[c.nome];
        if (!el) continue;
        if (c.tipo === 'arquivo') {
          el.required = false;
          if (v && (!Array.isArray(v) || v.length > 0)) {
            const inpCustom = form.querySelector('.fc-arquivo-nativo[name="' + c.nome + '"]');
            if (inpCustom) {
              const nomeEl = document.getElementById(inpCustom.id + '-nome');
              if (nomeEl) {
                const txtArq = Array.isArray(v)
                  ? tr('%{n} comprovante(s) anexado(s)', { n: v.length })
                  : tr('Arquivo cadastrado (%{tam})', { tam: cfg.valores.tamanho || tr('PDF anexado') });
                nomeEl.innerHTML = '<span class="fc-arquivo-existente"><i class="fi fi-rr-file-pdf" aria-hidden="true"></i> ' + esc(txtArq) + '</span>';
                nomeEl.classList.add('fc-arquivo-selecionado');
              }
            }
          }
          continue;
        }
        if (c.tipo === 'area') {
          el.value = Array.isArray(v) ? v.join('\n') : String(v);
          if (c.maxlength) {
            const countBox = form.querySelector('#fc-count-' + c.nome + ' .fc-count-atual');
            if (countBox) countBox.textContent = String(el.value.length);
          }
          continue;
        }
        if (c.tipo === 'checkbox') {
          el.checked = v === true || v === 'true' || v === 'sim' || v === 1;
          continue;
        }
        if (c.tipo === 'booleano') {
          if (v === true || v === 'sim' || v === 'true') el.value = 'sim';
          else if (v === false || v === 'nao' || v === 'não' || v === 'false') el.value = 'nao';
          else el.value = '';
          continue;
        }

        if (c.tipo === 'moeda') { el.value = window.CGT.numeroParaMoeda(v); continue; }

        if (c.tipo === 'data') { el.value = isoParaBr(v); continue; }
        if (el.tagName === 'SELECT') {
          const valStr = String(v);
          el.value = valStr;
          if (!el.value && valStr) {
            const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/_/g, ' ').trim();
            const alvo = norm(valStr);
            for (const opt of el.options) {
              if (norm(opt.value) === alvo || norm(opt.text) === alvo || (alvo.startsWith('portugu') && opt.value === 'portugues') || (alvo.startsWith('remot') && opt.value === 'remota') || (alvo.startsWith('hibrid') && opt.value === 'hibrida')) {
                el.value = opt.value;
                break;
              }
            }
          }
          continue;
        }
        el.value = Array.isArray(v) ? v.join(', ') : String(v);
      }
    }

    form.addEventListener('input', (ev) => {
      const el = ev.target;
      if (el && el.tagName === 'TEXTAREA') {
        const countBox = form.querySelector('#fc-count-' + el.name + ' .fc-count-atual');
        if (countBox) countBox.textContent = String(el.value.length);
      }
      if (!el || !el.classList || !el.classList.contains('fc-moeda-campo')) return;
      const val = el.value;
      if (!val) { el.value = ''; return; }
      const limpo = val.replace(/\D/g, '').slice(0, 14);
      if (!limpo || Number(limpo) === 0) { el.value = ''; return; }
      const num = Number(limpo) / 100;
      const formatado = num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      if (el.value !== formatado) {
        el.value = formatado;
        try { el.setSelectionRange(formatado.length, formatado.length); } catch (_) {}
      }
    });

    form.addEventListener('paste', (ev) => {
      const el = ev.target;
      if (!el || !el.classList || !el.classList.contains('fc-moeda-campo')) return;
      const texto = (ev.clipboardData || window.clipboardData).getData('text');
      if (texto && /^\d+$/.test(texto.trim())) {
        ev.preventDefault();
        const n = parseInt(texto.trim(), 10);
        el.value = n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }, true);

    form.addEventListener('change', (ev) => {
      const inp = ev.target;
      if (inp && inp.classList && inp.classList.contains('fc-arquivo-nativo')) {
        const nomeEl = document.getElementById(inp.id + '-nome');
        const limparEl = document.getElementById(inp.id + '-limpar');
        if (inp.files && inp.files.length) {
          if (nomeEl) {
            if (inp.files.length === 1) {
              const f = inp.files[0];
              const mb = (f.size / (1024 * 1024)).toFixed(1);
              const tamTxt = f.size >= 1048576 ? mb + ' MB' : Math.max(1, Math.round(f.size / 1024)) + ' KB';
              nomeEl.textContent = f.name + ' (' + tamTxt + ')';
            } else {
              const nomes = Array.from(inp.files).map(x => x.name).slice(0, 3).join(', ');
              nomeEl.textContent = tr('%{n} arquivos selecionados (%{nomes})', {
                n: inp.files.length,
                nomes: inp.files.length > 3 ? nomes + '…' : nomes,
              });
            }
            nomeEl.classList.add('fc-arquivo-selecionado');
          }
          if (limparEl) limparEl.classList.remove('is-hidden');
        } else {
          if (nomeEl) {
            nomeEl.textContent = tr('Nenhum arquivo selecionado');
            nomeEl.classList.remove('fc-arquivo-selecionado');
          }
          if (limparEl) limparEl.classList.add('is-hidden');
        }
      }
    });

    form.addEventListener('blur', (ev) => {
      const el = ev.target;
      if (!el || !el.classList || !el.classList.contains('fc-moeda-campo')) return;
      const bruto = String(el.value || '').trim();
      if (!bruto) return;
      const n = window.CGT.moedaParaNumero(bruto);
      if (n !== null) el.value = window.CGT.numeroParaMoeda(n);
    }, true);

    function paresDe(no) {
      const caixa = no.closest('.fc-pares');
      if (!caixa) return null;
      return (cfg.campos || []).find(c => c.nome === caixa.dataset.campo) || {};
    }

    form.addEventListener('click', (ev) => {
      const mais = ev.target.closest('[data-par-mais]');
      if (mais) {
        const campo = paresDe(mais);
        if (!campo) return;
        const caixa = mais.closest('.fc-pares');
        const cab = caixa && caixa.querySelector('.fc-par-cab');
        if (cab) cab.hidden = false;
        mais.insertAdjacentHTML('beforebegin', parLinhaHTML(campo, '', ''));

        const nova = mais.previousElementSibling;
        const alvo = nova && nova.querySelector('.fc-par-a');
        if (alvo) alvo.focus();
        return;
      }

      const tirar = ev.target.closest('[data-par-tirar]');
      if (tirar) {
        const linha = tirar.closest('.fc-par');
        const caixa = tirar.closest('.fc-pares');
        if (!linha || !caixa) return;
        const vizinha = linha.previousElementSibling
          && linha.previousElementSibling.classList.contains('fc-par')
            ? linha.previousElementSibling
            : (linha.nextElementSibling && linha.nextElementSibling.classList.contains('fc-par')
                ? linha.nextElementSibling
                : null);
        linha.remove();
        renumerarCartoes(caixa);
        const linhas = caixa.querySelectorAll('.fc-par');
        const cab = caixa.querySelector('.fc-par-cab');
        if (!linhas.length && cab) cab.hidden = true;

        const seguir = vizinha && vizinha.classList.contains('fc-par')
          ? vizinha.querySelector('.fc-par-a')
          : caixa.querySelector('[data-par-mais]');
        if (seguir) seguir.focus();
        return;
      }

      const linhaMais = ev.target.closest('[data-linha-mais]');
      if (linhaMais) {
        const caixa = linhaMais.closest('.fc-linhas');
        const campo = caixa
          && (cfg.campos || []).find(c => c.nome === caixa.dataset.campo);
        if (!campo) return;
        const totalAtual = caixa.querySelectorAll('.fc-linha').length;
        linhaMais.insertAdjacentHTML('beforebegin', linhaHTML(campo, null, totalAtual));
        renumerarCartoes(caixa);
        const nova = linhaMais.previousElementSibling;
        const alvo = nova && nova.querySelector('.fc-linha-c');
        if (alvo) alvo.focus();
        return;
      }

      const linhaTirar = ev.target.closest('[data-linha-tirar]');
      if (linhaTirar) {
        const linha = linhaTirar.closest('.fc-linha');
        const caixa = linhaTirar.closest('.fc-linhas');
        if (!linha || !caixa) return;
        const todas = [...caixa.querySelectorAll('.fc-linha')];

        if (todas.length === 1) {
          linha.querySelectorAll('input, select').forEach(i => { i.value = ''; });
          const primeiro = linha.querySelector('.fc-linha-c');
          if (primeiro) primeiro.focus();
          return;
        }
        const vizinha = linha.previousElementSibling
          && linha.previousElementSibling.classList.contains('fc-linha')
            ? linha.previousElementSibling
            : linha.nextElementSibling;
        linha.remove();
        renumerarCartoes(caixa);
        const seguir = vizinha && vizinha.classList.contains('fc-linha')
          ? vizinha.querySelector('.fc-linha-c')
          : caixa.querySelector('[data-linha-mais]');
        if (seguir) seguir.focus();
        return;
      }

      const chip = ev.target.closest('.fc-chip');
      if (chip) {
        const marcado = chip.getAttribute('aria-pressed') === 'true';
        chip.setAttribute('aria-pressed', marcado ? 'false' : 'true');
        return;
      }

      const btnLimparArq = ev.target.closest('.fc-arquivo-limpar');
      if (btnLimparArq) {
        ev.preventDefault();
        ev.stopPropagation();
        const id = btnLimparArq.id.replace('-limpar', '');
        const inp = document.getElementById(id);
        if (inp) {
          inp.value = '';
          inp.dispatchEvent(new Event('change', { bubbles: true }));
        }
        return;
      }

      const boxArq = ev.target.closest('.fc-arquivo-box[data-fc-trigger]');
      if (boxArq) {
        ev.preventDefault();
        const inp = document.getElementById(boxArq.dataset.fcTrigger);
        if (inp) inp.click();
        return;
      }
    });

    form.addEventListener('keydown', (ev) => {
      const boxArq = ev.target.closest && ev.target.closest('.fc-arquivo-box[data-fc-trigger]');
      if (boxArq && (ev.key === 'Enter' || ev.key === ' ')) {
        ev.preventDefault();
        const inp = document.getElementById(boxArq.dataset.fcTrigger);
        if (inp) inp.click();
      }
    });

    function ligarObrigatorioApos() {
      const condicionais = (cfg.campos || []).filter(c => c.obrigatorioApos);
      if (!condicionais.length) return;

      function reavaliar() {
        const hoje = new Date().toISOString().slice(0, 10);
        for (const c of condicionais) {
          const gatilho = form.elements[c.obrigatorioApos];
          const alvo = form.elements[c.nome];
          if (!gatilho || !alvo) continue;
          let data = String(gatilho.value || '').trim();
          data = brParaIso(data) || data;
          const passou = !!data && data.length === 10 && data <= hoje;
          alvo.required = passou;

          const rot = alvo.closest('label') && alvo.closest('label').querySelector('.fc-rot');
          if (!rot) continue;
          const marca = rot.querySelector('.mb-req');
          if (passou && !marca) {
            rot.insertAdjacentHTML('beforeend', '<span class="mb-req">*</span>');
          } else if (!passou && marca) {
            marca.remove();
          }
        }
      }

      const nomes = new Set(condicionais.map(c => c.obrigatorioApos));
      const talvez = (ev) => { if (nomes.has(ev.target.name)) reavaliar(); };
      form.addEventListener('input', talvez);
      form.addEventListener('change', talvez);
      reavaliar();
      return reavaliar;
    }
    const reavaliarObrigatorios = ligarObrigatorioApos();

    function ligarCondicionais() {
      const condicionais = (cfg.campos || []).filter(c => c.visivelQuando || c.obrigatorioQuando);
      if (!condicionais.length) return null;

      function reavaliar() {
        for (const c of condicionais) {
          const reg = c.visivelQuando || c.obrigatorioQuando;
          const gatilho = form.elements[reg.campo];
          const alvo = form.elements[c.nome];
          const label = form.querySelector('label[data-campo="' + c.nome + '"]')
            || (alvo && alvo.closest('label'));
          if (!gatilho) continue;

          const valorGatilho = String(gatilho.value || '').trim();
          const numGatilho = valorGatilho === '' ? NaN : Number(valorGatilho);
          let bateu = Array.isArray(reg.valores)
            ? reg.valores.includes(valorGatilho)
            : (reg.menorQue !== undefined
                ? (!Number.isNaN(numGatilho) && numGatilho < Number(reg.menorQue))
                : (reg.valor === valorGatilho));
          if (bateu && reg.e) bateu = condicaoBate(form, reg.e);

          if (c.visivelQuando && label) {
            label.style.display = bateu ? '' : 'none';
          }

          const obrigatorio = bateu && (c.obrigatorio || !!c.obrigatorioQuando);
          c._obrigatorioCondicional = obrigatorio;

          if (alvo) {
            alvo.required = obrigatorio;
            if (c.limitesPorModalidade) {
              const lim = c.limitesPorModalidade[valorGatilho];
              if (lim) {
                if (lim.min !== undefined) { alvo.min = String(lim.min); c.min = lim.min; }
                if (lim.max !== undefined) { alvo.max = String(lim.max); c.max = lim.max; }
              }
            }
          }

          if (label) {
            const rot = label.querySelector('.fc-rot');
            if (rot) {
              const marca = rot.querySelector('.mb-req');
              let sufixo = rot.querySelector('.fc-rot-sufixo');
              if (obrigatorio && !marca) {
                if (!sufixo) {
                  rot.insertAdjacentHTML('beforeend', '<span class="fc-rot-sufixo"><span class="mb-req">*</span></span>');
                } else {
                  sufixo.insertAdjacentHTML('afterbegin', '<span class="mb-req">*</span>');
                }
              } else if (!obrigatorio && marca) {
                marca.remove();
                if (sufixo && !sufixo.children.length && !sufixo.textContent.trim()) {
                  sufixo.remove();
                }
              }
            }
          }
        }
      }

      const gatilhos = new Set();
      condicionais.forEach(c => {
        for (let r = c.visivelQuando || c.obrigatorioQuando; r; r = r.e) gatilhos.add(r.campo);
      });
      const talvez = (ev) => { if (gatilhos.has(ev.target.name)) reavaliar(); };
      form.addEventListener('input', talvez);
      form.addEventListener('change', talvez);
      reavaliar();
      return reavaliar;
    }
    const reavaliarCondicionais = ligarCondicionais();

    ligarMascarasData(form);
    enriquecerControles(form);

    if (cfg.colecao === 'governanca_ies') {
      const chkSem = form.querySelector('input[type="checkbox"][name="sem_recursos"]');
      const grpRecursos = form.querySelector('.fc-check[data-campo="recursos"]');
      const aplicarSemRecursos = () => {
        if (!chkSem || !grpRecursos) return;
        const marcado = !!chkSem.checked;
        grpRecursos.classList.toggle('fc-check-desabilitado', marcado);
        grpRecursos.querySelectorAll('input[type="checkbox"]').forEach(ch => {
          if (marcado) ch.checked = false;
          ch.disabled = marcado;
        });
      };
      if (chkSem && grpRecursos) {
        chkSem.addEventListener('change', aplicarSemRecursos);
        form.addEventListener('reset', () => setTimeout(aplicarSemRecursos, 0));
        aplicarSemRecursos();
      }
    }

    form.querySelectorAll('.fc-checklist-box').forEach(box => {
      const campoNome = box.dataset.campoBox;
      const inpFiltro = box.querySelector('.fc-checklist-filtro');
      const countEl = box.querySelector('[data-check-count="' + campoNome + '"]');
      const atualizarContador = () => {
        if (!countEl) return;
        const n = box.querySelectorAll('input[type="checkbox"]:checked').length;
        countEl.textContent = n === 1 ? tr('%{n} selecionado', { n: n }) : tr('%{n} selecionados', { n: n });
      };
      if (inpFiltro) {
        inpFiltro.addEventListener('input', () => {
          const q = String(inpFiltro.value || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim();
          box.querySelectorAll('.fc-check-item').forEach(item => {
            const txt = item.dataset.filtroTexto || '';
            item.hidden = Boolean(q && !txt.includes(q));
          });
        });
      }
      box.addEventListener('change', e => {
        if (e.target && e.target.type === 'checkbox') atualizarContador();
      });
      form.addEventListener('reset', () => setTimeout(() => {
        if (inpFiltro) {
          inpFiltro.value = '';
          box.querySelectorAll('.fc-check-item').forEach(item => { item.hidden = false; });
        }
        atualizarContador();
      }, 0));
      atualizarContador();
    });

    if (cfg.colecao === 'planos' && modoEdicao) {
      const selStatusPl = form.elements['status'];
      const inpProgPl = form.elements['progresso'];
      const wrapJustPl = form.querySelector('[data-campo="justificativa_nao_execucao"]');
      const txtJustPl = form.elements['justificativa_nao_execucao'];
      const aplicarRegraJustPl = () => {
        if (!wrapJustPl || !txtJustPl) return;
        const st = selStatusPl ? String(selStatusPl.value || '').trim() : '';
        const progRaw = inpProgPl ? String(inpProgPl.value || '').trim() : '';
        const progNum = progRaw !== '' ? Number(progRaw) : NaN;
        const ehPlanejado = st === 'planejado' || st === 'em_planejamento';
        const deveExibir = st === 'cancelado'
          || (progRaw !== '' && Number.isFinite(progNum) && progNum < 100 && !ehPlanejado);
        wrapJustPl.hidden = !deveExibir;
        txtJustPl.required = deveExibir;
        txtJustPl.disabled = !deveExibir;
        const rot = wrapJustPl.querySelector('.fc-rot');
        if (rot) {
          let sufixo = rot.querySelector('.fc-rot-sufixo');
          if (deveExibir) {
            if (!sufixo) {
              sufixo = document.createElement('span');
              sufixo.className = 'fc-rot-sufixo';
              rot.appendChild(sufixo);
            }
            if (!sufixo.querySelector('.mb-req')) {
              sufixo.insertAdjacentHTML('afterbegin', '<span class="mb-req">*</span>');
            }
          } else if (sufixo) {
            const reqEl = sufixo.querySelector('.mb-req');
            if (reqEl) reqEl.remove();
          }
        }
      };
      if (selStatusPl) selStatusPl.addEventListener('change', aplicarRegraJustPl);
      if (inpProgPl) {
        inpProgPl.addEventListener('input', aplicarRegraJustPl);
        inpProgPl.addEventListener('change', aplicarRegraJustPl);
      }
      aplicarRegraJustPl();
    }

    form.addEventListener('reset', () => {

      if (reavaliarObrigatorios) setTimeout(reavaliarObrigatorios, 0);
      if (reavaliarCondicionais) setTimeout(reavaliarCondicionais, 0);
      setTimeout(() => ligarMascarasData(form), 0);
      form.querySelectorAll('.fc-chip[aria-pressed="true"]')
        .forEach(b => b.setAttribute('aria-pressed', 'false'));

      form.querySelectorAll('.fc-pares').forEach(caixa => {
        caixa.querySelectorAll('.fc-par').forEach(l => l.remove());
        const cab = caixa.querySelector('.fc-par-cab');
        if (cab) cab.hidden = true;
      });
      form.querySelectorAll('.fc-linhas').forEach(caixa => {
        const campo = (cfg.campos || []).find(c => c.nome === caixa.dataset.campo) || {};
        caixa.querySelectorAll('.fc-linha').forEach(l => l.remove());
        const mais = caixa.querySelector('[data-linha-mais]');
        if (mais) mais.insertAdjacentHTML('beforebegin', linhaHTML(campo, null));
      });
    });

    let salvando = false;

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (salvando) return;
      const dados = {};
      const apagar = [];
      for (const c of cfg.campos || []) {
        const v = valorDe(form, c);
        if (v !== undefined && !(Array.isArray(v) && !v.length)) dados[c.nome] = v;
      }

      if (cfg.colecao === 'comunicacao_ppgs') {
        form.querySelectorAll('.fc-campo-erro').forEach(el => el.remove());
        form.querySelectorAll('.fc-campo-invalido').forEach(el => el.classList.remove('fc-campo-invalido'));

        const inpOutro = form.elements['idioma_outro'];
        if (inpOutro && Array.isArray(dados.idiomas) && dados.idiomas.includes('Outro(s)')) {
          const outroTxt = String(inpOutro.value || '').trim();
          if (outroTxt) dados.idioma_outro = outroTxt;
        }
        const inpPpgEl = form.elements['ppg'];
        if (inpPpgEl && inpPpgEl.dataset.codigoSucupira && !dados.codigo_sucupira) {
          dados.codigo_sucupira = inpPpgEl.dataset.codigoSucupira;
        }

        const errosPpg = [];
        const addErro = (nome, msg) => {
          errosPpg.push({ nome, msg });
          const wrap = form.querySelector('label[data-campo="' + nome + '"]')
            || form.querySelector('[data-campo="' + nome + '"]');
          if (wrap) {
            wrap.classList.add('fc-campo-invalido');
            const errEl = document.createElement('div');
            errEl.className = 'fc-campo-erro';
            errEl.setAttribute('role', 'alert');
            errEl.textContent = msg;
            wrap.appendChild(errEl);
          }
        };

        if (!String(dados.ies || '').trim()) addErro('ies', tr('Selecione a IES da Rede.'));
        if (!String(dados.ppg || '').trim()) addErro('ppg', tr('Informe o nome oficial do PPG.'));
        if (!['3', '4', '5', '6', '7'].includes(String(dados.nota || '').trim())) {
          addErro('nota', tr('Selecione a Nota CAPES (3 a 7).'));
        }
        if (!Array.isArray(dados.idiomas) || !dados.idiomas.length) {
          addErro('idiomas', tr('Selecione ao menos um idioma disponível.'));
        }
        const linkStr = String(dados.link || '').trim();
        if (!linkStr) {
          addErro('link', tr('Informe o link da página traduzida.'));
        } else if (!/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(linkStr)) {
          addErro('link', tr('Informe uma URL válida iniciando com http:// ou https://.'));
        }
        const dataVerif = String(dados.traducao_verificada_em || '').trim();
        const hojeIso = new Date().toISOString().slice(0, 10);
        if (!dataVerif) {
          addErro('traducao_verificada_em', tr('Informe a data da verificação.'));
        } else if (dataVerif > hojeIso) {
          addErro('traducao_verificada_em', tr('A data da verificação não pode ser futura.'));
        }
        if (!String(dados.situacao_pagina || '').trim()) {
          addErro('situacao_pagina', tr('Selecione a situação da página.'));
        }

        if (errosPpg.length) {
          status.textContent = errosPpg[0].msg;
          status.className = 'mb-status mb-erro';
          const primeiro = errosPpg[0].nome;
          const alvo = primeiro === 'idiomas'
            ? form.querySelector('.fc-check[data-campo="idiomas"] input[type="checkbox"]')
            : form.elements[primeiro];
          if (alvo) alvo.focus();
          return;
        }
      }

      const faltando = (cfg.campos || []).find(c =>
        (c.tipo === 'pares' || c.tipo === 'linhas' || c.tipo === 'checklist')
        && (c.obrigatorio || c._obrigatorioCondicional) && !(dados[c.nome] || []).length);
      if (faltando) {
        status.textContent = tr('Preencha %{campo}.', { campo: tr(faltando.label) });
        status.className = 'mb-status mb-erro';
        const alvo = faltando.tipo === 'pares'
          ? form.querySelector('.fc-pares[data-campo="' + faltando.nome + '"] .fc-par-a')
          : (faltando.tipo === 'checklist'
            ? form.querySelector('.fc-check[data-campo="' + faltando.nome + '"] input[type="checkbox"]')
            : form.querySelector('.fc-linhas[data-campo="' + faltando.nome + '"] .fc-linha-c'));
        if (alvo) alvo.focus();
        return;
      }

      if (cfg.colecao === 'plano_acao_pei') {
        if (dados.ano_inicio && dados.ano_fim && Number(dados.ano_fim) < Number(dados.ano_inicio)) {
          status.textContent = tr('O ano de término da vigência deve ser maior ou igual ao ano de início.');
          status.className = 'mb-status mb-erro';
          const inpFim = form.elements['ano_fim'];
          if (inpFim) inpFim.focus();
          return;
        }
        const statusPub = dados.status === 'Publicado e integrado ao PDI'
          || dados.status === 'Publicado (aguardando integração ao PDI)';
        if (statusPub) {
          const inpArq = form.querySelector('input[type="file"][name="arquivo"]');
          const temNovoArq = !!(inpArq && inpArq.files && inpArq.files.length > 0);
          const temArqSalvo = !!(cfg.id && cfg.valores && (cfg.valores.arquivo || cfg.valores.arquivo_id));
          const temLink = !!(dados.link_publico && String(dados.link_publico).trim());
          if (!temNovoArq && !temArqSalvo && !temLink) {
            status.textContent = tr('Para planos publicados, anexe o arquivo PDF do PEI / PDI ou informe o link público.');
            status.className = 'mb-status mb-erro';
            const inpLink = form.elements['link_publico'];
            if (inpLink) inpLink.focus();
            return;
          }
        }
      }

      if (cfg.colecao === 'governanca' || cfg.colecao === 'riscos' || cfg.colecao === 'comunicacao' || cfg.colecao === 'convenios' || cfg.colecao === 'projetos_cooperacao' || cfg.colecao === 'redes_internacionais' || cfg.colecao === 'visibilidade_internacional' || cfg.colecao === 'curriculo_internacional' || cfg.colecao === 'editais_internos' || cfg.colecao === 'producao_cientifica' || cfg.colecao === 'setor_nao_academico' || cfg.colecao === 'producoes_impacto_sociedade' || cfg.colecao === 'producoes_impacto') {
        const campoVazio = (cfg.campos || []).find((c) => {
          if (!c.obrigatorio) return false;
          if (c.tipo === 'checkbox') return !dados[c.nome];
          if (c.tipo === 'arquivo') {
            const inpArq = form.querySelector(`input[type="file"][name="${c.nome}"]`);
            const temNovoArq = !!(inpArq && inpArq.files && inpArq.files.length > 0);
            const temArqSalvo = !!(cfg.id && cfg.valores && cfg.valores[c.nome]);
            return !temNovoArq && !temArqSalvo;
          }
          return dados[c.nome] === undefined || dados[c.nome] === null || !String(dados[c.nome]).trim();
        });
        if (campoVazio) {
          status.textContent = campoVazio.tipo === 'checkbox'
            ? tr('É obrigatório marcar "%{campo}".', { campo: tr(campoVazio.label) })
            : tr('O campo "%{campo}" é obrigatório.', { campo: tr(campoVazio.label) });
          status.className = 'mb-status mb-erro';
          const alvo = campoVazio.tipo === 'arquivo'
            ? (form.querySelector(`[data-campo="${campoVazio.nome}"] .fc-arquivo-box`) || form.elements[campoVazio.nome])
            : form.elements[campoVazio.nome];
          if (alvo) alvo.focus();
          return;
        }
      }

      if (cfg.colecao === 'governanca' && dados.ano_vigencia !== undefined && dados.ano_vigencia !== null && dados.ano_vigencia !== '') {
        const anoVig = Number(dados.ano_vigencia);
        if (!Number.isInteger(anoVig) || anoVig < 2020 || anoVig > 2040) {
          status.textContent = tr('Informe um ano de vigência inteiro entre 2020 e 2040.');
          status.className = 'mb-status mb-erro';
          const alvo = form.elements['ano_vigencia'];
          if (alvo) alvo.focus();
          return;
        }
      }

      if (cfg.colecao === 'editais_internos') {
        const isoPub = brParaIso(dados.data_publicacao || '') || String(dados.data_publicacao || '').trim();
        const isoRes = brParaIso(dados.data_resultado || '') || String(dados.data_resultado || '').trim();
        const isoLim = brParaIso(dados.data_limite_recurso || '') || String(dados.data_limite_recurso || '').trim();
        const isoResp = brParaIso(dados.data_resposta_recursos || '') || String(dados.data_resposta_recursos || '').trim();
        if (isoPub && isoRes && isoRes < isoPub) {
          status.textContent = tr('A data de resultado não pode ser anterior à data de publicação.');
          status.className = 'mb-status mb-erro';
          const alvo = form.elements['data_resultado'];
          if (alvo) alvo.focus();
          return;
        }
        if (isoPub && isoLim && isoLim < isoPub) {
          status.textContent = tr('A data limite para recurso não pode ser anterior à data de publicação.');
          status.className = 'mb-status mb-erro';
          const alvo = form.elements['data_limite_recurso'];
          if (alvo) alvo.focus();
          return;
        }
        if (isoLim && isoResp && isoResp < isoLim) {
          status.textContent = tr('A data de resposta aos recursos não pode ser anterior à data limite para recurso.');
          status.className = 'mb-status mb-erro';
          const alvo = form.elements['data_resposta_recursos'];
          if (alvo) alvo.focus();
          return;
        }
      }

      if (cfg.colecao === 'curriculo_internacional' && (cfg.variante === 'evento' || (cfg.fixos && cfg.fixos.registro === 'evento'))) {
        const desc = String(dados.descricao || '').trim();
        if (desc.length < 5) {
          status.textContent = tr('A "Descrição das atividades no campus" deve ter pelo menos 5 caracteres.');
          status.className = 'mb-status mb-erro';
          const alvo = form.elements['descricao'];
          if (alvo) alvo.focus();
          return;
        }
        const tot = Number(dados.publico_estimado) || 0;
        const intl = Number(dados.publico_internacional) || 0;
        if (tot > 0 && intl > tot) {
          status.textContent = tr('O "Público internacional" não pode ser maior que o "Público total estimado".');
          status.className = 'mb-status mb-erro';
          const alvo = form.elements['publico_internacional'];
          if (alvo) alvo.focus();
          return;
        }
      }

      if (cfg.colecao === 'convenios' || cfg.colecao === 'projetos_cooperacao' || cfg.colecao === 'presencas_internacionais' || cfg.colecao === 'setor_nao_academico' || (cfg.colecao === 'curriculo_internacional' && (cfg.variante === 'acolhimento' || (cfg.fixos && cfg.fixos.registro === 'acolhimento')))) {
        const iniRaw = dados.data_inicio || dados.inicio || dados.data_assinatura;
        const fimRaw = dados.data_fim || dados.fim;
        if (iniRaw && fimRaw && String(fimRaw).trim() !== '') {
          const isoIni = brParaIso(iniRaw) || String(iniRaw).trim();
          const isoFim = brParaIso(fimRaw) || String(fimRaw).trim();
          if (isoIni && isoFim && isoFim < isoIni) {
            status.textContent = tr('A "Data de término" deve ser maior ou igual à "Data de início".');
            status.className = 'mb-status mb-erro';
            const alvo = form.elements['data_fim'] || form.elements['fim'];
            if (alvo) alvo.focus();
            return;
          }
        }
      }

      if (cfg.colecao === 'comunicacao') {
        // O campo é url_comprovacao (a checagem antiga olhava "link" e nunca rodava).
        const linkVal = String(dados.url_comprovacao || '').trim();
        if (linkVal && !/^https?:\/\/\S+$/i.test(linkVal)) {
          status.textContent = tr('O link da publicação deve começar com http:// ou https://.');
          status.className = 'mb-status mb-erro';
          const alvo = form.elements['url_comprovacao'];
          if (alvo) alvo.focus();
          return;
        }
        // Comprovação: basta o link ou o PDF.
        const inpArq = form.querySelector('input[type="file"][name="arquivo_id"]');
        const temNovoArq = !!(inpArq && inpArq.files && inpArq.files.length);
        const temArqSalvo = !!(cfg.id && cfg.valores && cfg.valores.arquivo_id);
        if (!linkVal && !temNovoArq && !temArqSalvo) {
          status.textContent = tr('Informe o link ou anexe o PDF da publicação.');
          status.className = 'mb-status mb-erro';
          const alvo = form.elements['url_comprovacao'];
          if (alvo) alvo.focus();
          return;
        }
      }

      if (cfg.colecao === 'governanca_ies') {
        for (const k of ['ppgs_nota_5', 'ppgs_nota_6', 'ppgs_nota_7']) {
          if (dados[k] !== undefined && dados[k] !== null && dados[k] !== '') {
            const val = Number(dados[k]);
            if (!Number.isInteger(val) || val < 0) {
              status.textContent = tr('As quantidades de PPGs devem ser números inteiros maiores ou iguais a 0.');
              status.className = 'mb-status mb-erro';
              const inpPpg = form.elements[k];
              if (inpPpg) inpPpg.focus();
              return;
            }
          }
        }
        if (!dados.sem_recursos) {
          const temRecurso = Array.isArray(dados.recursos) && dados.recursos.length > 0;
          const temDesc = !!(dados.recursos_descricao && String(dados.recursos_descricao).trim());
          if (!temRecurso && !temDesc) {
            status.textContent = tr('Selecione ao menos um item em "Recursos e infraestrutura disponíveis" ou preencha "Descrição dos recursos e infraestrutura" (ou marque que não possui recursos).');
            status.className = 'mb-status mb-erro';
            const primeiroChk = form.querySelector('.fc-check[data-campo="recursos"] input[type="checkbox"]');
            if (primeiroChk) primeiroChk.focus();
            return;
          }
        }
      }

      if (cfg.colecao === 'producao_cientifica') {
        const anoVal = Number(dados.ano);
        if (!Number.isInteger(anoVal) || anoVal < 2017 || anoVal > 2031) {
          status.textContent = tr('Informe um ano de publicação válido entre 2017 e 2031.');
          status.className = 'mb-status mb-erro';
          const inpAno = form.elements['ano'];
          if (inpAno) inpAno.focus();
          return;
        }
        if (window.CGT_PRODUCAO_A4 && !window.CGT_PRODUCAO_A4.temEvidenciaD6(dados)) {
          status.textContent = tr('Sem veículo internacional, informe os coautores estrangeiros ou ao menos um país estrangeiro.');
          status.className = 'mb-status mb-erro';
          const inpCoaut = form.elements['coautores_estrangeiros'];
          if (inpCoaut) inpCoaut.focus();
          return;
        }
      }

      if (cfg.colecao === 'setor_nao_academico') {
        const justVal = String(dados.justificativa || '').trim();
        if (justVal.length < 5) {
          status.textContent = tr('A justificativa / objeto deve ter ao menos 5 caracteres.');
          status.className = 'mb-status mb-erro';
          const alvo = form.elements['justificativa'];
          if (alvo) alvo.focus();
          return;
        }
      }

      if ((cfg.colecao === 'producoes_impacto_sociedade' || cfg.colecao === 'producoes_impacto') && dados.ano !== undefined && dados.ano !== null && dados.ano !== '') {
        const anoImp = Number(dados.ano);
        if (!Number.isInteger(anoImp) || anoImp < 2017 || anoImp > 2031) {
          status.textContent = tr('Informe um ano válido entre 2017 e 2031.');
          status.className = 'mb-status mb-erro';
          const alvo = form.elements['ano'];
          if (alvo) alvo.focus();
          return;
        }
      }

      if (cfg.colecao === 'planos') {
        const temaInformado = String(
          dados.tema_nome || dados.tema || (cfg.fixos && (cfg.fixos.tema_nome || cfg.fixos.tema)) || ''
        ).trim();
        if (!temaInformado) {
          status.textContent = tr('O campo "Tema Estratégico" é obrigatório.');
          status.className = 'mb-status mb-erro';
          const alvo = form.elements['tema_nome'];
          if (alvo) alvo.focus();
          return;
        }
        if (!String(dados.titulo || '').trim()) {
          status.textContent = tr('O campo "Título da Ação" é obrigatório.');
          status.className = 'mb-status mb-erro';
          const alvo = form.elements['titulo'];
          if (alvo) alvo.focus();
          return;
        }
        const emailRespPl = String(dados.responsavel_email || '').trim();
        if (emailRespPl && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emailRespPl)) {
          status.textContent = tr('Informe um e-mail válido para o responsável pela ação.');
          status.className = 'mb-status mb-erro';
          const alvo = form.elements['responsavel_email'];
          if (alvo) alvo.focus();
          return;
        }
        const isoIniPl = brParaIso(dados.data_inicio || '') || String(dados.data_inicio || '').trim();
        const isoFimPl = brParaIso(dados.data_fim || '') || String(dados.data_fim || '').trim();
        if (isoIniPl && isoFimPl && isoFimPl < isoIniPl) {
          status.textContent = tr('A data "Término Previsto" deve ser maior ou igual à data "Início".');
          status.className = 'mb-status mb-erro';
          const alvo = form.elements['data_fim'];
          if (alvo) alvo.focus();
          return;
        }
        if (dados.progresso !== undefined && dados.progresso !== null && dados.progresso !== '') {
          const progPl = Number(dados.progresso);
          if (!Number.isFinite(progPl) || progPl < 0 || progPl > 100) {
            status.textContent = tr('O campo "Progresso (%)" deve estar entre 0 e 100.');
            status.className = 'mb-status mb-erro';
            const alvo = form.elements['progresso'];
            if (alvo) alvo.focus();
            return;
          }
        }
        const camposMetasPl = [
          'meta_1_ano', 'valor_atingido_1_ano',
          'meta_2_ano', 'valor_atingido_2_ano',
          'meta_3_ano', 'valor_atingido_3_ano',
          'meta_5_ano', 'valor_atingido_5_ano',
        ];
        const metaNegativa = camposMetasPl.find((k) => {
          const v = dados[k];
          return v !== undefined && v !== null && v !== '' && (!Number.isFinite(Number(v)) || Number(v) < 0);
        });
        if (metaNegativa) {
          status.textContent = tr('As metas e valores atingidos devem ser maiores ou iguais a zero.');
          status.className = 'mb-status mb-erro';
          const grupoExp = form.querySelector('.a4f-expansivel[data-grupo="metas-1-3"]');
          if (grupoExp && (metaNegativa.endsWith('1_ano') || metaNegativa.endsWith('3_ano'))) {
            grupoExp.open = true;
          }
          const alvo = form.elements[metaNegativa];
          if (alvo) alvo.focus();
          return;
        }
        if (cfg.id) {
          const stPl = String(dados.status || '').trim();
          const progRawPl = dados.progresso;
          const progValPl = progRawPl !== undefined && progRawPl !== null && progRawPl !== '' ? Number(progRawPl) : NaN;
          const ehPlanPl = stPl === 'planejado' || stPl === 'em_planejamento';
          const exigeJustPl = stPl === 'cancelado'
            || (Number.isFinite(progValPl) && progValPl < 100 && !ehPlanPl);
          if (exigeJustPl && !String(dados.justificativa_nao_execucao || '').trim()) {
            status.textContent = tr('Informe a justificativa de não execução para ações canceladas ou em andamento abaixo de 100%.');
            status.className = 'mb-status mb-erro';
            const alvo = form.elements['justificativa_nao_execucao'];
            if (alvo) alvo.focus();
            return;
          }
        }
      }

      if (cfg.colecao === 'projetos') {
        const temaProj = String(
          dados.tema_id || dados.tema || (cfg.fixos && (cfg.fixos.tema_id || cfg.fixos.tema)) || ''
        ).trim();
        if (!temaProj) {
          status.textContent = tr('O campo "Tema Estratégico" é obrigatório.');
          status.className = 'mb-status mb-erro';
          const alvo = form.elements['tema_id'];
          if (alvo) alvo.focus();
          return;
        }
        if (!String(dados.titulo || '').trim()) {
          status.textContent = tr('O campo "Título do Projeto" é obrigatório.');
          status.className = 'mb-status mb-erro';
          const alvo = form.elements['titulo'];
          if (alvo) alvo.focus();
          return;
        }
        const cpfProj = String(dados.coordenador_cpf || '').trim();
        const cpfEhMascara = Boolean(cfg.id && cpfProj.includes('*'));
        if (!cpfProj && !cpfEhMascara) {
          status.textContent = tr('O campo "CPF do Coordenador" é obrigatório.');
          status.className = 'mb-status mb-erro';
          const alvo = form.elements['coordenador_cpf'];
          if (alvo) alvo.focus();
          return;
        }
        if (cpfProj && !cpfEhMascara && window.CGT_PROJETOS_REDE_A4 && !window.CGT_PROJETOS_REDE_A4.cpfValido(cpfProj)) {
          status.textContent = tr('Informe um CPF válido para o coordenador do projeto.');
          status.className = 'mb-status mb-erro';
          const alvo = form.elements['coordenador_cpf'];
          if (alvo) alvo.focus();
          return;
        }
        const benefProj = String(dados.coordenador_beneficiario_id || '').trim();
        if (benefProj && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(benefProj)) {
          status.textContent = tr('O ID do coordenador em Beneficiários deve ser um UUID válido.');
          status.className = 'mb-status mb-erro';
          const alvo = form.elements['coordenador_beneficiario_id'];
          if (alvo) alvo.focus();
          return;
        }
        const declFaltando = (cfg.campos || []).find(
          c => c.nome && c.nome.startsWith('declaracao_') && c.obrigatorio && !dados[c.nome]
        );
        if (declFaltando) {
          status.textContent = tr('Confirme todas as declarações do Anexo X ("%{campo}").', { campo: tr(declFaltando.label) });
          status.className = 'mb-status mb-erro';
          const alvo = form.elements[declFaltando.nome];
          if (alvo) alvo.focus();
          return;
        }
        const isoVigIni = brParaIso(dados.vigencia_inicio || '') || String(dados.vigencia_inicio || '').trim();
        const isoVigFim = brParaIso(dados.vigencia_fim || '') || String(dados.vigencia_fim || '').trim();
        if (isoVigIni && isoVigFim && isoVigFim < isoVigIni) {
          status.textContent = tr('O campo "Fim da Vigência" deve ser maior ou igual ao "Início da Vigência".');
          status.className = 'mb-status mb-erro';
          const alvo = form.elements['vigencia_fim'];
          if (alvo) alvo.focus();
          return;
        }
      }

      if (cfg.derivar) Object.assign(dados, (await cfg.derivar(dados)) || {});

      if (cfg.colecao === 'convenios' && dados.pais) {
        const geo = await derivarGeografiaDePaisesRegiao(dados.pais);
        if (geo.regiao_geografica) dados.regiao_geografica = geo.regiao_geografica;
        if (typeof geo.is_brics === 'boolean') dados.is_brics = geo.is_brics;
      }
      if (cfg.colecao === 'convenios') {
        const naoAcad = dados.is_parceiro_nao_academico === true || dados.is_parceiro_nao_academico === 'true';
        dados.tipo_parceria = dados.tipo_parceria || (naoAcad ? 'MULTISSETORIAL_INOVACAO' : 'ACADEMICA_CIENTIFICA');
      }
      if (cfg.colecao === 'comunicacao_ppgs' && !('traduzido' in dados)) {
        dados.traduzido = !!(dados.link || (Array.isArray(dados.idiomas) ? dados.idiomas.length : dados.idiomas));
      }

      Object.assign(dados, cfg.fixos || {});

      if (cfg.id && cfg.valores) {
        for (const c of cfg.campos || []) {
          if (c.tipo === 'arquivo') continue;
          if (c.oculto) {
            if (c.nome in cfg.valores && !(c.nome in dados) && cfg.valores[c.nome] !== undefined) {
              dados[c.nome] = cfg.valores[c.nome];
            }
            continue;
          }
          const tinha = cfg.valores[c.nome];
          const vazio = tinha !== undefined && tinha !== null && tinha !== ''
                     && !(Array.isArray(tinha) && !tinha.length);
          if (vazio && !(c.nome in dados)) apagar.push(c.nome);
        }
        apagar.forEach(k => { dados[k] = null; });
      }

      salvando = true;
      const botao = form.querySelector('button[type="submit"]');
      if (botao) botao.disabled = true;
      status.textContent = tr('Salvando…');
      status.className = 'mb-status';
      try {

        const arqs = await subirArquivos(form, cfg.campos || [], cfg.colecao);
        if (Object.keys(arqs).length) {
          status.textContent = tr('Enviando arquivo…');
          if (
            cfg.colecao === 'reunioes'
            && Array.isArray(arqs.anexos)
            && cfg.valores
            && Array.isArray(cfg.valores.anexos)
            && cfg.valores.anexos.length
          ) {
            const existentes = cfg.valores.anexos
              .filter(a => a && a.arquivo_id)
              .map(a => ({ arquivo_id: a.arquivo_id, tipo_anexo: a.tipo_anexo || 'outro', descricao: a.descricao || null }));
            const novos = arqs.anexos.map(id => ({ arquivo_id: id, tipo_anexo: 'outro' }));
            arqs.anexos = existentes.concat(novos);
          }
          Object.assign(dados, arqs);
        }

        await (cfg.gravar || gravar)(cfg.colecao, dados, cfg.id, apagar, cfg.chave, cfg);
        status.textContent = tr('Salvo.');
        status.className = 'mb-status mb-ok';

        if (!cfg.id) form.reset();
        if (cfg.aoSalvar) cfg.aoSalvar();
      } catch (e) {
        const codigo = (e && e.code) || '';

        if (codigo) console.warn('[form-cadastro] falha ao gravar:', codigo, cfg.colecao);

        status.textContent = (e && e.usuario) ? e.usuario
          : (/permission-denied/.test(codigo)
            ? tr('Você não tem permissão para cadastrar isto. Fale com quem administra a rede.')
            : tr('Não foi possível salvar. Tente de novo — se continuar, fale com quem administra a rede.'));
        status.className = 'mb-status mb-erro';
        toast((e && e.usuario) || status.textContent, 'erro');
      } finally {
        salvando = false;
        if (botao) botao.disabled = false;
      }
    });
  }

  window.CGT_FORM = {
    render,
    gravar,
    excluir,
    toast,
    brParaIso,
    isoParaBr,
    ligarMascarasData,
    resolverEndpointRelacional,
    resolverUrlItemRelacional,
    derivarGeografiaDePaisesRegiao,
    enriquecerControles,
    // Para telas fora do modal pequeno (ex.: folha A4 do PEI) usarem o mesmo controle.
    segmentado: (sel) => { if (sel && !sel._fcEnriquecido) { segmentado(sel); desviarRotulo(sel); } },
  };
  window.CGT_MASCARA_DATA = ligarMascarasData;
})();
