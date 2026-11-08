/**
 * form-cadastro.js — cadastro manual de um documento de coleção.
 *
 * Vinte das trinta e oito coleções não têm tela de entrada. Escrever um
 * formulário à mão para cada uma seria escrever o mesmo bug vinte vezes; e a
 * planilha de referência já descreve cada campo com tipo e explicação, então
 * o formulário é derivável da mesma descrição.
 *
 * Aqui a escrita vai DIRETO ao Firestore, sem callable — e pode: essas
 * coleções são dado da rede, e a regra já decide quem escreve (`membro com
 * papel`, mais a faixa e o escopo). O que exige callable é o que precisa de
 * validação transacional ou de identidade: membro, rede, projeto.
 *
 *     CGT_FORM.render(host, {
 *       colecao: 'temas',
 *       titulo: 'Novo tema estratégico',
 *       campos: [{ nome:'nome', label:'Nome do tema', obrigatorio:true }],
 *       aoSalvar: recarregar,
 *     });
 *
 * Tipos: texto (padrão), numero, moeda, data, url, area, select, multi,
 * lista, chips, checklist, booleano, pares, linhas.
 *
 * `linhas` é o repetidor de N colunas: grava `object[]`, uma chave por
 * coluna, e é o que sustenta os `indicadores[]` do plano de ação — sete
 * colunas por indicador, quantos indicadores a ação tiver. `pares` é o mesmo
 * campo com duas colunas fixas e canonização de país; ficou porque é o único
 * que canoniza, e generalizá-lo pediria um gancho por coluna.
 *
 * `campos` costuma vir de CGT_CAMPOS (assets/cadastro-campos.js), derivado da
 * planilha de schema. `principais` diz quais abrem à vista; os demais ficam
 * numa gaveta — coleção do edital tem até 43 campos manuais, e mostrar todos
 * de uma vez é o mesmo que não mostrar nenhum.
 */
(function () {
  'use strict';

  const { esc } = window.CGT;

  /* ---------- Lista de países, para o campo de pares ---------- */

  // Carregada UMA vez e compartilhada por todos os campos que pedem país. A
  // falha vira lista vazia de propósito: o campo continua sendo texto livre, e
  // cadastrar um convênio não para porque um JSON de referência não veio.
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

  /* ---------- Lista de IES da Rede ---------- */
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
      if (window.CGT_DB && typeof window.CGT_DB.lerColecao === 'function') {
        try {
          const docs = await window.CGT_DB.lerColecao('temas');
          if (Array.isArray(docs) && docs.length) {
            return docs.map(d => {
              const nome = d.nome || d.titulo || d.id;
              return { valor: nome, label: d.numero ? `Tema ${d.numero} — ${nome}` : nome };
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
    return nome === 'ies' || nome === 'instituicao_id' || nome === 'ies_origem' || nome === 'instituicao' || nome === 'ies_responsavel' || nome === 'ies_executora';
  }

  /** Sem acento, sem pontuação, minúsculas — para comparar nome com nome. */
  function chave(x) {
    return String(x || '')
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  /**
   * "portugal" vira "Portugal".
   *
   * O país digitado é conferido contra a lista do IBGE e devolvido na grafia
   * dela. Não é preciosismo: é dele que se vai derivar depois se a instituição
   * é do BRICS ou de que região — e "Portugal", "portugal" e "PORTUGAL" seriam
   * três países diferentes para qualquer casamento por nome.
   *
   * Não reconhecido, passa como foi digitado. Recusar seria travar o cadastro
   * por causa de um território que a lista do IBGE não traz.
   */
  let _porChave = null;
  function paisCanonico(v) {
    const t = String(v || '').trim();
    if (!t || !_porChave) return t;
    return _porChave.get(chave(t)) || t;
  }

  /**
   * Dicionário canônico de rótulos formatados para opções de <select>.
   * Garante inicial maiúscula, acentuação correta e elimina slugs como snake_case.
   */
  const MAPA_LABELS_SELECT = {
    'seminario': 'Seminário',
    'congresso': 'Congresso',
    'conferencia': 'Conferência',
    'reuniao_rede': 'Reunião da Rede',
    'reuniao': 'Reunião',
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
  };

  /**
   * Formata o rótulo de uma opção de select:
   * Converte slugs, ajusta acentuação e garante inicial maiúscula.
   */
  function formatarLabelOpcao(rotulo, valor) {
    if (!rotulo && !valor) return '';
    const texto = String(rotulo || valor || '').trim();
    if (!texto) return '';
    const chaveSlug = texto.toLowerCase().replace(/[\s-]+/g, '_');
    if (MAPA_LABELS_SELECT[chaveSlug]) return MAPA_LABELS_SELECT[chaveSlug];
    if (valor) {
      const chaveValor = String(valor).toLowerCase().replace(/[\s-]+/g, '_');
      if (MAPA_LABELS_SELECT[chaveValor]) return MAPA_LABELS_SELECT[chaveValor];
    }
    if (texto.includes('_')) {
      return texto.split('_')
        .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');
    }
    if (texto === texto.toLowerCase() && texto.length > 0) {
      return texto.charAt(0).toUpperCase() + texto.slice(1);
    }
    return texto;
  }

  /** Uma linha do campo de pares: dois campos e o botão de tirar a linha. */
  function parLinhaHTML(c, a, b) {
    return '<div class="fc-par">'
      + '<input type="text" class="fc-par-a" value="' + esc(a || '') + '"'
        + ' aria-label="' + esc(c.rotuloA || 'Instituição') + '">'
      + '<input type="text" class="fc-par-b" list="fc-lista-paises"'
        + ' value="' + esc(b || '') + '" autocomplete="off"'
        + ' aria-label="' + esc(c.rotuloB || 'País') + '">'
      + '<button type="button" class="fc-par-x" data-par-tirar'
        + ' aria-label="Tirar esta linha">'
        + '<i class="fi fi-rr-cross-small" aria-hidden="true"></i></button>'
      + '</div>';
  }

  /**
   * Uma linha de um campo `linhas` — o repetidor de N colunas.
   *
   * `pares` e' este mesmo campo com duas colunas fixas (instituicao e pais) e
   * um `datalist` de paises embutido. Ele fica: e' o unico com canonizacao de
   * pais, e generaliza-lo pediria um gancho por coluna para ganhar uma
   * duplicacao a menos. Este atende o resto — `indicadores[]` do plano de
   * acao sao sete colunas, e escrever a oitava variante de par a mao seria a
   * mesma dupla de <input> pela oitava vez.
   *
   * Duas opcoes por COLUNA, e as duas nasceram do mesmo defeito:
   *
   *   padrao      valor pre-selecionado num `select`. Sem ele a coluna abre em
   *               "—" e a pessoa que nao mexe grava vazio; quem le do outro
   *               lado tem de adivinhar o que vazio quer dizer.
   *   identifica  a coluna que DIZ o que a linha e'. Ver `valorDe`.
   */
  /**
   * Uma linha do repetidor, do texto dos campos para o objeto que se grava.
   *
   * `lerBruto` recebe a coluna e devolve o que o campo dela tem escrito. Sai
   * daqui, e nao de dentro de `valorDe`, porque e' o que da' para provar sem
   * navegador: a conversao de tipo e o corte da linha vazia sao a parte que
   * erra, e o `querySelector` e' a parte que nao erra.
   */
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

  /**
   * A linha entra no documento, ou nao.
   *
   * A coluna que IDENTIFICA a linha manda sozinha, quando declarada.
   * "Alguma coluna preenchida" nao bastava: coluna de `select` com `padrao`
   * ja' nasce preenchida, e um `0` digitado por engano tambem conta. A linha
   * que a pessoa abriu e nao usou sobrevivia so' por causa da natureza
   * escolhida e virava um indicador SEM NOME dentro da acao — que a tela
   * desenha como barra anonima e o relatorio manda a CAPES.
   *
   * Sem `identifica`, vale a regra do `pares`: qualquer coluna preenchida
   * segura a linha. E' o certo para um repetidor cujas colunas pesam igual.
   */
  function linhaVale(cols, o) {
    const cheia = (col) => {
      const val = o[col.nome];
      return val !== '' && val !== null && val !== undefined;
    };
    const chave = (cols || []).filter(col => col.identifica);
    return chave.length ? chave.every(cheia) : (cols || []).some(cheia);
  }

  function linhaHTML(c, v) {
    const cols = c.colunas || [];
    return '<div class="fc-linha">'
      + cols.map((col) => {
          const temValor = v && v[col.nome] !== undefined && v[col.nome] !== null;
          // O padrao vale so' na linha NOVA. Numa linha que veio do banco, o
          // que esta' gravado manda — inclusive o vazio, que pode ter sido
          // escolhido de proposito.
          const bruto = temValor ? String(v[col.nome])
            : (v ? '' : String(col.padrao === undefined ? '' : col.padrao));
          const rot = ' data-col="' + esc(col.nome) + '"'
            + ' aria-label="' + esc(col.label || col.nome) + '"';
          if (col.tipo === 'select') {
            return '<select class="fc-linha-c"' + rot + '>'
              + '<option value="">—</option>'
              + (col.opcoes || []).map((o) => {
                  const ov = typeof o === 'string' ? o : o.valor;
                  const ol = typeof o === 'string' ? o : o.label;
                  return '<option value="' + esc(ov) + '"'
                    + (bruto === String(ov) ? ' selected' : '')
                    + '>' + esc(ol) + '</option>';
                }).join('')
              + '</select>';
          }
          return '<input type="' + (col.tipo === 'numero' ? 'number' : 'text') + '"'
            + ' class="fc-linha-c"' + rot
            + ' value="' + esc(bruto) + '"'
            + (col.placeholder ? ' placeholder="' + esc(col.placeholder) + '"' : '')
            + '>';
        }).join('')
      + '<button type="button" class="fc-par-x" data-linha-tirar'
        + ' aria-label="Tirar esta linha">'
        + '<i class="fi fi-rr-cross-small" aria-hidden="true"></i></button>'
      + '</div>';
  }

  /* ---------- Datas em formato brasileiro (DD/MM/AAAA) ---------- */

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
      input.setCustomValidity('Data incompleta (use DD/MM/AAAA)');
      return false;
    }
    const dia = Number(m[1]);
    const mes = Number(m[2]);
    const ano = Number(m[3]);
    if (mes < 1 || mes > 12) {
      input.setCustomValidity('Mês inválido (1 a 12)');
      return false;
    }
    if (ano < 1900 || ano > 2100) {
      input.setCustomValidity('Ano inválido');
      return false;
    }
    const diasNoMes = new Date(ano, mes, 0).getDate();
    if (dia < 1 || dia > diasNoMes) {
      input.setCustomValidity('Dia inválido para este mês');
      return false;
    }
    input.setCustomValidity('');
    return true;
  }

  /**
   * Liga a máscara fluida de data brasileira (DD/MM/AAAA) aos campos date.
   * Permite apagar tudo direto com Backspace sem travar nas barras,
   * digitar 8 dígitos contínuos e abrir calendário visual via picker.
   */
  function ligarMascarasData(container) {
    if (!container) return;
    const campos = container.querySelectorAll('.fc-data-campo');
    campos.forEach(input => {
      if (input._mascaraDataLigada) return;
      input._mascaraDataLigada = true;

      const wrap = input.closest('.fc-data-wrap');
      const btn = wrap && wrap.querySelector('.fc-data-btn');
      const picker = wrap && wrap.querySelector('.fc-data-picker');

      // 1. Backspace inteligente: ao chegar na barra '/', apaga a barra e o dígito anterior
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

      // 2. Máscara contínua ao digitar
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

      // 3. Validação ao sair do campo
      input.addEventListener('blur', () => {
        if (!input.value.trim()) {
          input.setCustomValidity('');
          return;
        }
        validarDataInput(input);
      });

      // 4. Integração com o seletor visual de calendário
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
    const req = c.obrigatorio ? '<span class="mb-req">*</span>' : '';
    let controle;

    switch (c.tipo) {
      case 'numero':
        controle = '<input type="number" name="' + c.nome + '"'
          + (c.obrigatorio ? ' required' : '')
          + (c.placeholder ? ' placeholder="' + esc(c.placeholder) + '"' : '')
          + ' aria-label="' + esc(c.label || c.nome) + '">';
        break;
      // Dinheiro nao e' `type="number"`.
      //
      // Era, e o campo saia sem separador de milhar e sem R$: para lancar uma
      // linha de orcamento a pessoa digitava `1200000` e tinha de contar os
      // zeros na tela para conferir se eram um milhao e duzentos mil ou doze
      // milhoes. Num campo em que o erro de um zero passa direto pela revisao,
      // contar zero e' o pior jeito de conferir.
      //
      // Agora e' texto com mascara: o `R$` fica colado no campo, e ao sair
      // dele o valor se reescreve em `1.200.000,00`. Aceita o que a pessoa
      // digitar — com ponto, com virgula ou so' os digitos —, porque quem
      // decide o que aquilo vale e' `CGT.moedaParaNumero`, o mesmo parser do
      // pedido de gasto.
      case 'moeda':
        controle = '<span class="fc-moeda"><span class="fc-moeda-simbolo">R$</span>'
          + '<input type="text" inputmode="decimal" class="fc-moeda-campo"'
          + ' name="' + c.nome + '"'
          + (c.obrigatorio ? ' required' : '')
          + ' placeholder="' + esc(c.placeholder || '0,00') + '"></span>';
        break;
      case 'data':
        controle = '<div class="fc-data-wrap">'
          + '<input type="text" inputmode="numeric" class="fc-data-campo" name="' + c.nome + '"'
          + ' placeholder="DD/MM/AAAA" maxlength="10" autocomplete="off"'
          + (c.obrigatorio ? ' required' : '') + '>'
          + '<button type="button" class="fc-data-btn" title="Abrir calendário" tabindex="-1" aria-label="Abrir calendário">'
          + '<i class="fi fi-rr-calendar" aria-hidden="true"></i></button>'
          + '<input type="date" class="fc-data-picker" tabindex="-1" aria-hidden="true">'
          + '</div>';
        break;
      case 'booleano': {
        // Tres estados, e nao uma caixa de marcar: "nao respondido" e' diferente
        // de "nao". A checkbox so' sabe dizer marcada ou desmarcada, e gravaria
        // `false` em todo campo que a pessoa nem leu — mentira que depois conta
        // como resposta no relatorio.
        const phBool = c.placeholder || 'Não informado';
        controle = '<select name="' + c.nome + '" id="' + c.nome + '"' + (c.obrigatorio ? ' required' : '') + '>'
          + '<option value="">' + esc(phBool) + '</option>'
          + '<option value="sim">Sim</option>'
          + '<option value="nao">Não</option>'
          + '</select>';
        break;
      }
      case 'area':
        controle = '<textarea name="' + c.nome + '" rows="3"'
          + (c.obrigatorio ? ' required' : '')
          + (c.placeholder ? ' placeholder="' + esc(c.placeholder) + '"' : '') + '></textarea>';
        break;
      case 'select': {
        const ph = c.placeholder || (c.nome === 'status' ? 'Selecione o status...' : (c.nome === 'modalidade' ? 'Selecione a modalidade...' : 'Selecione...'));
        controle = '<select name="' + c.nome + '" id="' + c.nome + '"' + (c.obrigatorio ? ' required' : '') + '>'
          + '<option value="">' + esc(ph) + '</option>'
          + (c.opcoes || []).map(o => {
              const v = typeof o === 'string' ? o : o.valor;
              const bruto = typeof o === 'string' ? o : (o.label !== undefined ? o.label : o.valor);
              const t = formatarLabelOpcao(bruto, v);
              return '<option value="' + esc(v) + '">' + esc(t) + '</option>';
            }).join('')
          + '</select>';
        break;
      }
      case 'multi':
        controle = '<select name="' + c.nome + '" multiple size="4">'
          + (c.opcoes || []).map(o => {
              const v = typeof o === 'string' ? o : o.valor;
              const bruto = typeof o === 'string' ? o : (o.label !== undefined ? o.label : o.valor);
              const t = formatarLabelOpcao(bruto, v);
              return '<option value="' + esc(v) + '">' + esc(t) + '</option>';
            }).join('')
          + '</select>';
        break;
      case 'chips':
        // Escolher tem a mesma forma de ler: o chip aqui e' o mesmo chip que
        // aparece no cartao do tema depois de salvo. `select multiple` seria
        // mais curto de escrever e pior de usar — com 17 ODS e 49 politicas,
        // ninguem acha nada numa caixa de quatro linhas.
        controle = '<div class="fc-chips" data-campo="' + c.nome + '" role="group">'
          + (c.opcoes || []).map(o => {
              const v = typeof o === 'string' ? o : o.valor;
              const t = typeof o === 'string' ? o : o.label;
              const titulo = (typeof o === 'object' && o.titulo) ? o.titulo : t;
              return '<button type="button" class="fc-chip ' + (c.chipClasse || '') + '"'
                + ' data-valor="' + esc(v) + '" aria-pressed="false"'
                + ' title="' + esc(titulo) + '">' + esc(t) + '</button>';
            }).join('')
          + '</div>';
        break;
      // Lista de pares — uma instituição e o país dela por linha.
      //
      // Nasceu do convênio internacional: "às vezes o convênio é com umas 4
      // universidades, cada uma de um país". Um par `instituicao`/`pais` só
      // guarda a primeira, e uma lista de nomes separada por vírgula guarda as
      // quatro e perde de qual país é cada uma — que é justamente o dado de
      // que a derivação de BRICS e região vai precisar depois.
      //
      // Cabeçalho de coluna à vista, e `aria-label` em cada campo: o rótulo
      // visível serve a quem olha, e o rótulo programático a quem navega por
      // leitor de tela, onde o cabeçalho de uma coluna não alcança o campo.
      case 'pares':
        controle = '<div class="fc-pares" data-campo="' + c.nome + '">'
          + '<div class="fc-par-cab" hidden>'
            + '<span>' + esc(c.rotuloA || 'Instituição') + '</span>'
            + '<span>' + esc(c.rotuloB || 'País') + '</span>'
            // A terceira coluna do cabecalho fica vaga: e' a do botao de tirar,
            // que nao tem rotulo. A grade nao precisa de um <span> vazio para
            // deixa-la em branco — ela ja' fica.
          + '</div>'
          + '<button type="button" class="fc-par-mais" data-par-mais>'
            + '<i class="fi fi-rr-plus-small" aria-hidden="true"></i>'
            + esc(c.rotuloMais || 'Acrescentar instituição') + '</button>'
          + '</div>';
        break;
      // Tabela de objetos: N colunas declaradas, quantas linhas a pessoa
      // quiser. Grava `object[]`, uma chave por coluna.
      //
      // A largura de cada coluna sai de `peso` e entra por variavel CSS, e nao
      // por classe: sao sete colunas nos indicadores e duas noutro campo, e
      // uma classe por combinacao encheria a folha de estilo de nomes que so
      // dizem um numero.
      case 'linhas': {
        const cols = c.colunas || [];
        const grade = cols.map((col) => 'minmax(0, ' + (col.peso || 1) + 'fr)')
          .join(' ') + ' 30px';
        controle = '<div class="fc-linhas" data-campo="' + c.nome + '"'
          + ' style="--fc-cols: ' + grade + '">'
          + '<div class="fc-linha-cab">'
            + cols.map((col) => '<span>' + esc(col.label || col.nome) + '</span>').join('')
          + '</div>'
          + linhaHTML(c, null)
          + '<button type="button" class="fc-par-mais" data-linha-mais>'
            + '<i class="fi fi-rr-plus-small" aria-hidden="true"></i>'
            + esc(c.rotuloMais || 'Acrescentar linha') + '</button>'
          + '</div>';
        break;
      }
      // Lista de itens fixos para ticar — o inventario, e nao a redacao.
      //
      // O que se pergunta aqui e' "a instituicao tem isto?", oito vezes, com a
      // lista vinda pronta do formulario da CAPES. Escrever oito booleanos na
      // grade daria oito linhas de rotulo e caixa, cada uma ocupando a largura
      // de um campo de texto; e um `select multiple` de oito esconde metade
      // atras de rolagem e nao deixa ver o que NAO foi marcado — que e'
      // metade da informacao quando se compara um ano com o outro.
      //
      // Guarda o vetor das chaves marcadas. E' o formato que faz a comparacao
      // anual ser uma diferenca de conjuntos, e nao leitura de texto corrido.
      case 'checklist':
        controle = '<div class="fc-check" data-campo="' + c.nome + '" role="group"'
          + ' aria-label="' + esc(c.label || c.nome) + '">'
          + (c.itens || []).map((o, i) => {
              const v = typeof o === 'string' ? o : o.valor;
              const t = typeof o === 'string' ? o : o.label;
              const id = 'fc-ck-' + c.nome + '-' + i;
              return '<label class="fc-check-item" for="' + id + '">'
                + '<input type="checkbox" id="' + esc(id) + '"'
                + ' data-check="' + c.nome + '" value="' + esc(v) + '">'
                + '<span>' + esc(t) + '</span></label>';
            }).join('')
          + '</div>';
        break;
      case 'lista':
        controle = '<input type="text" name="' + c.nome + '"'
          + ' placeholder="' + esc(c.placeholder || 'separe por vírgula') + '">';
        break;
      // Endereço de página, e não um texto que se parece com um.
      //
      // `type="url"` cobra o esquema (`https://`) no próprio navegador, e o
      // recado sai no campo, antes do envio. Quem lê este dado depois não
      // perdoa a falta: `onLinkPpgCadastrado` tira o domínio com `new URL()`,
      // e "www.ufg.br/ppgedu" devolve vazio — o link fica gravado, a página
      // nunca entra na fila de receitas da plataforma, e o erro aparece como
      // SILÊNCIO meses depois, quando alguém pergunta por que aquele PPG
      // nunca foi verificado.
      case 'url':
        controle = '<input type="url" name="' + c.nome + '"'
          + (c.obrigatorio ? ' required' : '')
          + ' placeholder="' + esc(c.placeholder || 'https://…') + '">';
        break;
      // Arquivo de verdade, e não um campo de texto pedindo link. O que se
      // grava no documento é o CAMINHO no bucket, não a URL de download: a
      // leitura passa pela regra do Storage, que só libera membro ativo da
      // rede — uma URL com token seria link eterno e sem dono.
      case 'arquivo':
        controle = '<input type="file" name="' + c.nome + '" class="fc-arquivo"'
          + ' accept="' + esc(c.accept || 'application/pdf') + '"'
          + (c.multiplo ? ' multiple' : '')
          + (c.obrigatorio ? ' required' : '') + '>'
          + '<small class="fc-dica-campo">'
          + esc(c.dicaArquivo || 'PDF, até 10 MB.') + '</small>';
        break;
      default:
        // `lista: 'paises'` liga o campo ao mesmo <datalist> do campo de pares.
        // Continua sendo texto: 193 países num <select> obrigam a rolar até
        // achar, e o que se quer aqui é digitar "por" e ver Portugal. Quem
        // digitar um território fora da lista do IBGE grava assim mesmo — a
        // sugestão ajuda, não tranca.
        controle = '<input type="text" name="' + c.nome + '"'
          + (c.lista === 'paises' ? ' list="fc-lista-paises" autocomplete="off"' : '')
          + (c.obrigatorio ? ' required' : '')
          + (c.placeholder ? ' placeholder="' + esc(c.placeholder) + '"' : '') + '>';
    }

    // O rótulo e o asterisco vão num filho só. `.fc-grade label` é grid, e
    // cada filho solto vira uma LINHA: o nome do campo numa, o "*" noutra, a
    // dica numa terceira — três linhas de texto antes de o campo aparecer, e
    // um asterisco boiando sozinho debaixo do nome. O sistema já remendou isso
    // com `display: block` em três telas, uma de cada vez; aqui é na raiz, no
    // HTML que serve a todas.
    // `span` e' largura em colunas de uma grade de seis. Sem ele, o campo
    // ocupa duas — tres por linha, que e' o que `auto-fit` ja' dava. Com ele,
    // a tela agrupa o que se le' junto: o nome do parceiro ao lado do pais numa
    // linha, as duas datas e o objeto na seguinte.
    const largura = c.largo ? 'fc-largo'
      : (c.span ? 'fc-span-' + c.span : '');
    const secaoHTML = c.secao
      ? '<div class="fc-secao-titulo"><span>' + esc(c.secao) + '</span></div>'
      : '';
    let dicaConteudo = '';
    if (c.dicaHTML) {
      dicaConteudo = c.dicaHTML;
    } else if (c.dica) {
      const linhas = String(c.dica).split('\n').map(l => l.trim()).filter(Boolean);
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
        dicaConteudo = '<span class="fc-tooltip-item">' + esc(c.dica) + '</span>';
      }
    }

    const dicaIcone = (c.dica || c.dicaHTML)
      ? ' <span class="fc-campo-ajuda" tabindex="0" role="button" aria-label="' + esc(c.dica || 'Ajuda') + '">'
          + '<i class="fi fi-rr-interrogation" aria-hidden="true"></i>'
          + '<span class="fc-tooltip" role="tooltip">' + dicaConteudo + '</span>'
        + '</span>'
      : '';
    return secaoHTML + '<label class="' + largura + '" data-campo="' + esc(c.nome) + '">'
      + '<span class="fc-rot">' + esc(c.label) + req + dicaIcone + '</span>'
      + controle + '</label>';
  }

  /** Os mesmos limites da regra de Storage — o navegador só antecipa o "não". */
  const ARQ_MAX_BYTES = 10 * 1024 * 1024;

  /**
   * Sobe os campos de arquivo e devolve `{ nome: caminho }`.
   *
   * O upload vem ANTES da gravação, e não dentro dela: o arquivo vai do
   * navegador direto para o Storage, sob a regra de `redes/{rede}/{colecao}/`.
   * Se ele falhar, nada é gravado — uma linha apontando para um caminho que
   * não existe é pior que linha nenhuma, porque parece completa.
   *
   * O SDK de Storage é carregado só quando há arquivo para subir: nenhuma das
   * outras coleções tem campo de arquivo, e elas não devem pagar por este.
   */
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
      const limiteBytes = c.maxBytes || (colecao === 'termos' ? 1 * 1024 * 1024 : ARQ_MAX_BYTES);
      const limiteMb = Math.round(limiteBytes / (1024 * 1024));
      for (const f of files) {
        if (f.size > limiteBytes) {
          throw new Error('"' + f.name + '" passa de ' + limiteMb + ' MB.');
        }
        const aceito = (c.accept || 'application/pdf').split(',').map(s => s.trim());
        if (!aceito.some(a => a === '*/*' || (a.endsWith('/*')
            ? f.type.startsWith(a.slice(0, -1)) : f.type === a))) {
          throw new Error('"' + f.name + '" não é do tipo aceito.');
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
          throw new Error(erroJson.detail || 'Falha ao enviar arquivo.');
        }
        const data = await res.json();
        ids.push(data.id);
      }
      saida[c.nome] = (c.multiplo || ids.length > 1) ? ids : ids[0];
    }
    return saida;
  }

  /** Converte o que veio do formulário para o tipo que a coleção espera. */
  function valorDe(form, c) {
    // Arquivo não sai do `value` do campo: o que se grava é o caminho que
    // `subirArquivos` devolve depois do upload.
    if (c.tipo === 'arquivo') return undefined;

    // Se o campo for condicional e não estiver visível para o gatilho atual, não grava.
    if (c.visivelQuando) {
      const reg = c.visivelQuando;
      const gatilho = form.elements[reg.campo];
      if (gatilho) {
        const valGatilho = String(gatilho.value || '').trim();
        const bateu = Array.isArray(reg.valores)
          ? reg.valores.includes(valGatilho)
          : (reg.valor === valGatilho);
        if (!bateu) return undefined;
      }
    }
    // Linha em branco não vira registro: a última linha costuma ficar vazia
    // porque a pessoa clicou em acrescentar e mudou de ideia, e gravá-la poria
    // uma instituição sem nome na lista do convênio.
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
    // Vetor das marcadas — vazio inclusive. `undefined` faria o campo sumir
    // do documento, e "nenhum recurso" e' resposta, nao ausencia de resposta:
    // e' exatamente o que o formulario da CAPES coleta na caixa "a Instituicao
    // nao possui". Um ano sem o campo e um ano com lista vazia se pareceriam
    // na comparacao, e sao coisas diferentes.
    if (c.tipo === 'checklist') {
      const marcadas = [...form.querySelectorAll(
        '.fc-check[data-campo="' + c.nome + '"] input[type="checkbox"]:checked')];
      return marcadas.map(i => i.value);
    }
    if (c.tipo === 'chips') {
      const marcados = [...form.querySelectorAll(
        '.fc-chips[data-campo="' + c.nome + '"] .fc-chip[aria-pressed="true"]')];
      const vals = marcados.map(b => b.dataset.valor);
      return vals.map(v => (c.numerico ? Number(v) : v));
    }
    const el = form.elements[c.nome];
    if (!el) return undefined;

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
      // `undefined` quando nao da' para ler — e nao zero. Zero e' um valor
      // plausivel numa linha de orcamento, e gravar zero por causa de um
      // parser que desistiu poe' na tela um numero que ninguem digitou.
      const n = window.CGT.moedaParaNumero(bruto);
      return n === null ? undefined : n;
    }
    if (c.tipo === 'numero') {
      const n = Number(bruto);
      return isFinite(n) ? n : undefined;
    }
    // A mesma normalização do campo de pares: "portugal" vira "Portugal". É
    // dela que a derivação de BRICS e região vai depender, e três grafias do
    // mesmo país seriam três países para qualquer casamento por nome.
    if (c.lista === 'paises') return paisCanonico(bruto);
    if (c.tipo === 'lista') {
      return bruto.split(',').map(s => s.trim()).filter(Boolean)
        .map(v => (c.numerico ? Number(v) : v));
    }
    return bruto;
  }

  /**
   * Sem `id`, cria. Com `id`, atualiza o que existe, preservando o resto.
   *
   * `apagar` lista os campos que a pessoa esvaziou: com merge, não mandar o
   * campo significa "não mexa nele", e não "apague" — a diferença tem de ser
   * dita explicitamente, com deleteField().
   */
  /**
   * O id que sai de um campo — a CHAVE NATURAL da coleção.
   *
   * Tem de casar, caractere a caractere, com `idDaSigla` do servidor
   * (`diagnostico.ts` e `semearGovernanca.ts`): é a mesma coleção, e um
   * documento gravado por aqui com `UFG` e outro pelo callable com `ufg`
   * seriam duas instituições para o sistema.
   */
  function idDaChave(v) {
    return String(v == null ? '' : v)
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toUpperCase().trim()
      .replace(/[^A-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /**
   * Grava — e, havendo chave natural, o id sai dela.
   *
   * `addDoc` sorteia um id, e por isso a mesma IES cadastrada duas vezes
   * virava dois documentos. Não era um descuido de quem clicou: a tela aceita,
   * responde "Salvo." e a segunda linha aparece igual à primeira.
   *
   * Pior que a duplicata, havia DIVERGÊNCIA DE ESCRITORES. `diagnostico` tem
   * dois: este formulário, com id sorteado, e o callable `salvarDiagnostico`,
   * com id derivado da sigla. Uma IES cadastrada aqui e depois atualizada por
   * lá nascia como dois documentos da mesma instituição — e é por sigla que o
   * vínculo de cada membro, o escopo de leitura e o casamento das coleções se
   * fazem.
   *
   * Com a chave, o segundo cadastro ATUALIZA o primeiro. `merge: true` porque
   * o formulário manual pede dois campos e o documento tem dezenas: sobrescrever
   * apagaria o diagnóstico inteiro da IES para corrigir a sigla dela.
   */
  async function gravar(colecao, dados, id, apagar, chave) {
    const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
    if (!rede) throw new Error('Sem rede na URL.');
    const token = localStorage.getItem('cgt_token');
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    };

    let targetId = id;
    if (!targetId && chave) {
      targetId = idDaChave(dados[chave]);
    }

    if (targetId) {
      const url = `/api/${encodeURIComponent(rede)}/${encodeURIComponent(colecao)}/${encodeURIComponent(targetId)}`;
      const res = await fetch(url, {
        method: 'PUT',
        headers,
        body: JSON.stringify(dados)
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || 'Falha ao salvar dados.');
      }
      return await res.json();
    } else {
      const url = `/api/${encodeURIComponent(rede)}/${encodeURIComponent(colecao)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(dados)
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || 'Falha ao cadastrar registro.');
      }
      return await res.json();
    }
  }

  /**
   * Separa o que a tela ja' mostra do que ela nao mostra.
   *
   * As colecoes do edital tem de 10 a 43 campos manuais. Abrir os 43 de uma vez
   * transforma "cadastrar um convenio" numa parede, e quem preenche desiste no
   * meio — ou pior, preenche errado com pressa. As colunas que a tabela exibe
   * ja' sao a resposta de qual campo identifica o registro; o resto continua
   * ali, a um clique, porque tambem e' exigido em algum momento.
   */
  function separar(campos, principais, cfg) {
    if (cfg && (cfg.exclusivo || cfg.semResto)) {
      return [campos, []];
    }
    if (!principais || !principais.length) return [campos, []];
    // `c.frente` vem do catálogo e marca o que a TELA usa para classificar o
    // registro — a chave de escopo (`ies`, `tema`, `projeto_id`), a região que
    // agrupa, o `escopo` que decide em qual tabela a linha entra. Enterrar
    // esses campos atrás de "Outros campos" produz registro gravado que não
    // aparece em lugar nenhum, e ninguém entende por quê.
    const chave = new Set(principais);
    const naFrente = c => chave.has(c.nome) || c.obrigatorio || c.frente || c.visivelQuando || c.obrigatorioQuando;
    const frente = campos.filter(naFrente);
    const resto = campos.filter(c => !naFrente(c));
    // Todo campo secundario nao e' separacao, e' so' uma gaveta a mais.
    return frente.length ? [frente, resto] : [campos, []];
  }

  function render(host, cfg) {
    if (!host) return;

    const [frente, resto] = separar(cfg.campos || [], cfg.principais, cfg);

    const temPares = frente.some(c => c.tipo === 'pares' || c.nome === 'instituicoes');
    const classeMais = 'fc-mais' + (temPares ? ' fc-span-3' : ' fc-largo');
    const abertoGaveta = resto.some(c => cfg.dados && cfg.dados[c.nome] != null && cfg.dados[c.nome] !== '');
    const htmlMais = resto.length
      ? '<details class="' + classeMais + '"' + (abertoGaveta ? ' open' : '') + '>'
        + '<summary>Outros campos (' + resto.length + ')</summary>'
        + '<div class="fc-grade' + (resto.some(c => c.span || c.secao) ? ' fc-grade-6' : '') + '">'
        + resto.map(campoHTML).join('') + '</div>'
        + '</details>'
      : '';

    host.innerHTML = ''
      + '<details class="fc-bloco"' + (cfg.aberto ? ' open' : '') + '>'
        + '<summary>' + esc(cfg.titulo || ('Novo em ' + cfg.colecao)) + '</summary>'
        + '<form class="mb-form fc-form">'
          // A grade de seis so' entra quando algum campo declara `span` ou `secao`. Os
          // outros formularios do sistema continuam com `auto-fit`, que
          // acomoda de tres a um campo por linha conforme a largura — trocar
          // isso em todos por causa de dois seria mexer em vinte telas para
          // arrumar duas.
          + '<div class="fc-grade' + (frente.some(c => c.span || c.secao) ? ' fc-grade-6' : '')
            + '">'
            + frente.map(campoHTML).join('')
            + htmlMais
          + '</div>'
          + '<div class="mb-acoes">'
            + '<button type="submit" class="mb-btn mb-btn-primario">Salvar</button>'
            + (cfg.aoCancelar || cfg.id
                ? '<button type="button" class="mb-btn mb-btn-secundario" data-fc-cancelar>Cancelar</button>'
                : '')
            + '<span class="mb-status" role="status" aria-live="polite"></span>'
          + '</div>'
        + '</form>'
      + '</details>';

    // O `<datalist>` dos países mora no documento, e não no formulário: vários
    // formulários podem estar montados na mesma tela, e 193 <option> repetidos
    // por formulário é peso sem uso. Um só, com id fixo, serve a todos.
    //
    // Preenchido DEPOIS, e sem travar nada: o campo já funciona como texto
    // livre enquanto o JSON não chega, e chega para virar autocompletar.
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

    if ((cfg.campos || []).some(c => ehCampoIes(c.nome))) {
      obterIesDaRede().then(lista => {
        if (!lista || !lista.length) return;
        (cfg.campos || []).forEach(c => {
          if (ehCampoIes(c.nome)) {
            const select = form.elements[c.nome];
            if (select && select.tagName === 'SELECT') {
              const valorAtual = select.value || (cfg.valores && cfg.valores[c.nome]) || '';
              const temValor = valorAtual && !lista.some(o => String(o.valor).toUpperCase() === String(valorAtual).toUpperCase());
              let opcoesHtml = '<option value="">' + esc(c.placeholder || 'Selecione a IES...') + '</option>';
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

    if ((cfg.campos || []).some(c => c.nome === 'pais' && c.tipo === 'select')) {
      paises().then(nomes => {
        if (!nomes || !nomes.length) return;
        (cfg.campos || []).forEach(c => {
          if (c.nome === 'pais' && c.tipo === 'select') {
            const select = form.elements[c.nome];
            if (select && select.tagName === 'SELECT') {
              const valorAtual = select.value || (cfg.valores && cfg.valores[c.nome]) || '';
              const temValor = valorAtual && !nomes.some(n => chave(n) === chave(valorAtual));
              let opcoesHtml = '<option value="">' + esc(c.placeholder || 'Selecione o país...') + '</option>';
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

    if ((cfg.campos || []).some(c => (c.nome === 'tema_id' || c.nome === 'tema') && c.tipo === 'select' && (!c.opcoes || !c.opcoes.length))) {
      obterTemasDaRede().then(listaTemas => {
        if (!listaTemas || !listaTemas.length) return;
        (cfg.campos || []).forEach(c => {
          if ((c.nome === 'tema_id' || c.nome === 'tema') && c.tipo === 'select') {
            const select = form.elements[c.nome];
            if (select && select.tagName === 'SELECT') {
              const valorAtual = select.value || (cfg.valores && (cfg.valores[c.nome] || cfg.valores.tema_id || cfg.valores.tema)) || '';
              const temValor = valorAtual && !listaTemas.some(t => String(t.valor || t.id || t.nome).toLowerCase() === String(valorAtual).toLowerCase());
              let opcoesHtml = '<option value="">' + esc(c.placeholder || 'Selecione o tema estratégico...') + '</option>';
              if (temValor) {
                opcoesHtml += '<option value="' + esc(valorAtual) + '" selected>' + esc(valorAtual) + '</option>';
              }
              opcoesHtml += listaTemas.map(t => {
                const val = t.valor || t.nome || t.id;
                const rot = t.label || t.nome || t.titulo || val;
                const sel = String(val).toLowerCase() === String(valorAtual).toLowerCase() ? ' selected' : '';
                return '<option value="' + esc(val) + '"' + sel + '>' + esc(rot) + '</option>';
              }).join('');
              select.innerHTML = opcoesHtml;
              if (valorAtual) select.value = valorAtual;
            }
          }
        });
      });
    }

    const btnCancelar = host.querySelector('[data-fc-cancelar]');
    if (btnCancelar) {
      btnCancelar.addEventListener('click', (ev) => {
        ev.preventDefault();
        if (cfg.aoCancelar) cfg.aoCancelar();
      });
    }

    // Edicao: o formulario abre com o que ja esta la. Sem isso a pessoa
    // reescreveria tudo para mudar uma coisa — e o `merge` esconderia o
    // engano, deixando o campo antigo intacto sem ela perceber.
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
            itens.forEach(o => mais.insertAdjacentHTML('beforebegin', linhaHTML(c, o)));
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
        const el = form.elements[c.nome];
        if (!el) continue;
        if (c.tipo === 'arquivo') {
          el.required = false;
          continue;
        }
        if (c.tipo === 'booleano') {
          if (v === true || v === 'sim' || v === 'true') el.value = 'sim';
          else if (v === false || v === 'nao' || v === 'não' || v === 'false') el.value = 'nao';
          else el.value = '';
          continue;
        }
        // Editando: o banco guarda numero, e o campo mostra dinheiro.
        if (c.tipo === 'moeda') { el.value = window.CGT.numeroParaMoeda(v); continue; }
        // Editando: o banco guarda ISO AAAA-MM-DD, e o campo mostra DD/MM/AAAA.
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

    /**
     * A mascara age ao SAIR do campo, e nao a cada tecla.
     *
     * Formatar durante a digitacao obriga a mexer no cursor — e quem digita
     * "1200000" veria o cursor pular a cada milhar, porque o texto cresce por
     * dentro. Ao sair, o valor se reescreve uma vez e a pessoa CONFERE o que
     * entendeu: `1.200.000,00` se le' de relance, `1200000` se conta.
     *
     * O que nao da' para ler fica como esta'. Reescrever "abc" como "0,00"
     * transformaria um erro visivel num valor plausivel — e a gravacao ja'
     * recusa o ilegivel, com o campo em vermelho e o nome dele no aviso.
     */
    form.addEventListener('input', (ev) => {
      const el = ev.target;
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

    form.addEventListener('blur', (ev) => {
      const el = ev.target;
      if (!el || !el.classList || !el.classList.contains('fc-moeda-campo')) return;
      const bruto = String(el.value || '').trim();
      if (!bruto) return;
      const n = window.CGT.moedaParaNumero(bruto);
      if (n !== null) el.value = window.CGT.numeroParaMoeda(n);
    }, true);

    /** O campo de pares a que este nó pertence, para achar os rótulos dele. */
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
        // O foco vai para a linha nova. Sem isto, quem acrescenta pelo teclado
        // apertava o botão e continuava nele, com a linha nova fora de alcance
        // sem uma volta inteira de Tab.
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
        const linhas = caixa.querySelectorAll('.fc-par');
        const cab = caixa.querySelector('.fc-par-cab');
        if (!linhas.length && cab) cab.hidden = true;
        // O foco ia para o `<body>` junto com o botão apagado. Vai para a linha
        // vizinha ou para o botão de acrescentar.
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
        linhaMais.insertAdjacentHTML('beforebegin', linhaHTML(campo, null));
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
        // A ultima esvazia em vez de sumir, pelo mesmo motivo do `pares`: um
        // campo sem linha nenhuma vira um rotulo com um botao embaixo.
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
        const seguir = vizinha && vizinha.classList.contains('fc-linha')
          ? vizinha.querySelector('.fc-linha-c')
          : caixa.querySelector('[data-linha-mais]');
        if (seguir) seguir.focus();
        return;
      }

      const chip = ev.target.closest('.fc-chip');
      if (!chip) return;
      const marcado = chip.getAttribute('aria-pressed') === 'true';
      chip.setAttribute('aria-pressed', marcado ? 'false' : 'true');
    });

    /**
     * Campo que so' passa a ser obrigatorio depois de uma data.
     *
     * Nasceu do resultado da parceria: enquanto ela corre, nao ha resultado a
     * relatar e cobra-lo seria pedir que se invente um; terminada, ele e' a
     * coisa que o edital de fato avalia ("serao considerados os resultados
     * dessas colaboracoes"). O mesmo campo, portanto, e' opcional numa metade
     * da vida do registro e obrigatorio na outra.
     *
     * A cobranca acompanha a data DIGITADA, e nao a gravada: quem cadastra uma
     * parceria que ja' terminou tem o asterisco na hora, sem precisar salvar
     * para descobrir que faltava.
     *
     * Nao ha' trava equivalente na regra do Firestore, e e' de proposito. A
     * regra so' saberia comparar com `request.time`, e exigir o resultado la'
     * impediria de EDITAR qualquer outro campo de uma parceria terminada sem
     * resultado — que e' exatamente o registro que se quer que alguem abra e
     * complete. Quem cobra de fora e' o aviso de prazo, que chama pelo nome.
     */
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

          // O asterisco acompanha. Campo que o navegador vai recusar sem
          // mostrar por que e' o pior dos dois mundos: a pessoa aperta Salvar
          // e leva um "preencha este campo" de um campo que estava sem marca.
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

      // `change` alcanca o seletor de data do navegador, que nem sempre dispara
      // `input` a cada clique no calendario.
      const nomes = new Set(condicionais.map(c => c.obrigatorioApos));
      const talvez = (ev) => { if (nomes.has(ev.target.name)) reavaliar(); };
      form.addEventListener('input', talvez);
      form.addEventListener('change', talvez);
      reavaliar();
      return reavaliar;
    }
    const reavaliarObrigatorios = ligarObrigatorioApos();

    /**
     * Campos com visibilidade ou obrigatoriedade condicional baseada no valor de outro campo.
     * Exemplo: aluno obrigatório quando objeto for 'cotutela' ou 'dupla_titulacao'.
     */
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
          const bateu = Array.isArray(reg.valores)
            ? reg.valores.includes(valorGatilho)
            : (reg.valor === valorGatilho);

          if (c.visivelQuando && label) {
            label.style.display = bateu ? '' : 'none';
          }

          if (alvo) {
            const obrigatorio = bateu && (c.obrigatorio || !!c.obrigatorioQuando);
            alvo.required = obrigatorio;

            if (label) {
              const rot = label.querySelector('.fc-rot');
              if (rot) {
                const marca = rot.querySelector('.mb-req');
                if (obrigatorio && !marca) {
                  rot.insertAdjacentHTML('beforeend', '<span class="mb-req">*</span>');
                } else if (!obrigatorio && marca) {
                  marca.remove();
                }
              }
            }
          }
        }
      }

      const gatilhos = new Set(condicionais.map(c => (c.visivelQuando || c.obrigatorioQuando).campo));
      const talvez = (ev) => { if (gatilhos.has(ev.target.name)) reavaliar(); };
      form.addEventListener('input', talvez);
      form.addEventListener('change', talvez);
      reavaliar();
      return reavaliar;
    }
    const reavaliarCondicionais = ligarCondicionais();

    ligarMascarasData(form);

    // Auto-preenchimento por DOI em producao_cientifica (OpenAlex / Crossref)
    if (cfg.colecao === 'producao_cientifica') {
      const inpDoi = form.querySelector('input[name="doi"]');
      if (inpDoi) {
        let ultimoDoiBuscado = '';
        inpDoi.addEventListener('change', async () => {
          const raw = String(inpDoi.value || '').trim();
          const m = /(10\.\d{4,9}\/[^\s"<>]+)/i.exec(raw);
          if (!m) return;
          const doi = m[1].replace(/[.,;)]+$/, '');
          if (!doi || doi === ultimoDoiBuscado) return;
          ultimoDoiBuscado = doi;

          const inpTit = form.querySelector('[name="titulo"]');
          const inpFonte = form.querySelector('[name="fonte"]');
          const inpAno = form.querySelector('[name="ano"]');
          const chkOa = form.querySelector('input[name="acesso_aberto"]');
          const chkCoaut = form.querySelector('input[name="coautoria_internacional"]');

          if (status) {
            status.textContent = 'Buscando metadados do DOI…';
            status.className = 'mb-status';
          }
          try {
            let titulo = '';
            let periodico = '';
            let ano = '';
            let isOa = null;
            let isIntl = null;

            const rOa = await fetch('https://api.openalex.org/works/doi:' + encodeURIComponent(doi));
            if (rOa.ok) {
              const w = await rOa.json();
              titulo = w.title || w.display_name || '';
              const loc = w.primary_location || {};
              const src = loc.source || {};
              periodico = src.display_name || (w.host_venue && w.host_venue.display_name) || src.host_organization_name || '';
              ano = w.publication_year ? String(w.publication_year) : '';
              if (w.open_access && typeof w.open_access.is_oa === 'boolean') isOa = w.open_access.is_oa;
              const paises = new Set();
              (w.authorships || []).forEach(a => {
                (a.institutions || []).forEach(inst => {
                  if (inst && inst.country_code) paises.add(inst.country_code);
                });
              });
              if (paises.size > 0) {
                isIntl = Array.from(paises).some(p => p !== 'BR');
              }
            } else {
              const rCr = await fetch('https://api.crossref.org/works/' + encodeURIComponent(doi));
              if (rCr.ok) {
                const cr = await rCr.json();
                const msg = (cr && cr.message) || {};
                if (Array.isArray(msg.title) && msg.title[0]) {
                  titulo = String(msg.title[0]).replace(/<[^>]+>/g, '').trim();
                }
                if (Array.isArray(msg['container-title']) && msg['container-title'][0]) {
                  periodico = String(msg['container-title'][0]).trim();
                }
                const parts = msg.issued && msg.issued['date-parts'] && msg.issued['date-parts'][0];
                if (Array.isArray(parts) && parts[0]) ano = String(parts[0]);
              }
            }

            if (titulo && inpTit && (!inpTit.value.trim() || inpTit.value.startsWith('Artigo Científico Internacional ('))) {
              inpTit.value = titulo;
            }
            if (periodico && inpFonte && (!inpFonte.value.trim() || inpFonte.value.includes('Periódico Internacional Indexado'))) {
              inpFonte.value = periodico;
            }
            if (ano && inpAno && !inpAno.value.trim()) {
              inpAno.value = ano;
            }
            if (isOa !== null && chkOa) chkOa.checked = isOa;
            if (isIntl !== null && chkCoaut) chkCoaut.checked = isIntl;

            if (status) {
              status.textContent = titulo ? 'Metadados preenchidos pelo DOI.' : '';
              status.className = 'mb-status';
            }
          } catch (_) {
            if (status && status.textContent === 'Buscando metadados do DOI…') {
              status.textContent = '';
            }
          }
        });
      }
    }

    form.addEventListener('reset', () => {
      // O evento `reset` dispara ANTES de os campos serem limpos: lido aqui,
      // o valor ainda e' o antigo. A reavaliacao vai para a tarefa seguinte,
      // quando o formulario ja' esta' vazio — senao o asterisco do resultado
      // ficava pendurado num formulario sem data de fim nenhuma.
      if (reavaliarObrigatorios) setTimeout(reavaliarObrigatorios, 0);
      if (reavaliarCondicionais) setTimeout(reavaliarCondicionais, 0);
      setTimeout(() => ligarMascarasData(form), 0);
      form.querySelectorAll('.fc-chip[aria-pressed="true"]')
        .forEach(b => b.setAttribute('aria-pressed', 'false'));
      // `form.reset()` devolve o valor de cada campo, mas não desfaz linha que
      // o clique CRIOU: depois de salvar um convênio de quatro instituições, o
      // formulário seguinte abria com quatro linhas em branco.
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

    // Trava de reentrada. Sem ela, dois cliques rapidos em "Salvar" — ou um
    // Enter enquanto o primeiro envio ainda viaja — gravavam DOIS documentos,
    // e num lancamento de orcamento isso dobra o KPI sem deixar rastro de que
    // foi engano.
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

      // `required` não alcança o campo de pares: para o navegador ele é um
      // punhado de <input> soltos numa <div>, e o envio passaria com a lista
      // vazia. A conferência é aqui, e diz QUAL campo falta — erro de formulário
      // que não aponta o campo obriga a pessoa a caçar o que ela errou.
      const faltando = (cfg.campos || []).find(c =>
        (c.tipo === 'pares' || c.tipo === 'linhas')
        && c.obrigatorio && !(dados[c.nome] || []).length);
      if (faltando) {
        status.textContent = 'Preencha ' + faltando.label + '.';
        status.className = 'mb-status mb-erro';
        const alvo = faltando.tipo === 'pares'
          ? form.querySelector('.fc-pares[data-campo="' + faltando.nome + '"] .fc-par-a')
          : form.querySelector('.fc-linhas[data-campo="' + faltando.nome + '"] .fc-linha-c');
        if (alvo) alvo.focus();
        return;
      }
      // Campos que a tela COMPLETA a partir do que foi escolhido, em vez de
      // pedir. Nasceu do cadastro de IES: escolhida a sigla numa lista fechada,
      // o nome por extenso vem do próprio catálogo — pedi-lo de novo é pedir
      // que se digite o que o sistema já sabe, e abre a porta para a segunda
      // grafia do mesmo nome.
      //
      // Roda ANTES dos fixos: fixo é escopo de quem grava e não se negocia.
      // `await`: a derivacao pode precisar de uma lista que chega da rede —
      // a regiao do pais sai de `paises.json` cruzado com
      // `paises-regiao.json`. Sincrona continua funcionando; `await` de um
      // valor que nao e' promessa devolve o proprio valor.
      if (cfg.derivar) Object.assign(dados, (await cfg.derivar(dados)) || {});

      if (cfg.colecao === 'comunicacao_ppgs' && !('traduzido' in dados)) {
        dados.traduzido = !!(dados.link || (Array.isArray(dados.idiomas) ? dados.idiomas.length : dados.idiomas));
      }

      // Campos fixos que a tela conhece e o operador não deveria digitar
      // (o tema de uma linha de orçamento, por exemplo, quando já se sabe).
      Object.assign(dados, cfg.fixos || {});

      // Editando: campo que ESTAVA preenchido e foi esvaziado precisa ser
      // apagado de verdade. `gravar` usa merge, e merge ignora o que não vem —
      // então limpar o campo e salvar respondia "Salvo." com o valor antigo
      // intacto no banco, que é a pior combinação possível: a tela diz que
      // gravou e o dado continua lá.
      if (cfg.id && cfg.valores) {
        for (const c of cfg.campos || []) {
          if (c.tipo === 'arquivo') continue;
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
      status.textContent = 'Salvando…';
      status.className = 'mb-status';
      try {
        // O arquivo sobe primeiro, e o caminho entra no documento. Se o upload
        // falhar, nada e' gravado: uma linha apontando para um arquivo que nao
        // existe parece completa, e e' pior que linha nenhuma.
        //
        // Depois dos fixos, e nao antes: o caminho e' resultado do envio, nao
        // escopo de quem grava, e nao deve ser sobrescrito por eles.
        const arqs = await subirArquivos(form, cfg.campos || [], cfg.colecao);
        if (Object.keys(arqs).length) {
          status.textContent = 'Enviando arquivo…';
          Object.assign(dados, arqs);
        }
        // `cfg.gravar` existe para o teste conseguir ver o que iria ao banco.
        // Sem essa costura, exercitar o formulario ate' o fim exigiria subir o
        // Firestore — e o que mais importa aqui e' justamente o objeto final,
        // depois dos fixos e das conversoes de tipo.
        await (cfg.gravar || gravar)(cfg.colecao, dados, cfg.id, apagar, cfg.chave);
        status.textContent = 'Salvo.';
        status.className = 'mb-status mb-ok';
        // Na edicao o formulario continua mostrando o que foi salvo; limpar
        // apagaria da tela o que a pessoa acabou de gravar.
        if (!cfg.id) form.reset();
        if (cfg.aoSalvar) cfg.aoSalvar();
      } catch (e) {
        const codigo = (e && e.code) || '';
        // O nome da colecao dizia ao usuario onde ele nao pode gravar em termos
        // de banco. O que ele precisa saber e' o que fazer: falar com quem
        // administra a rede. O codigo cru vai para o console, nao para a tela.
        if (codigo) console.warn('[form-cadastro] falha ao gravar:', codigo, cfg.colecao);
        // Recusa que o proprio formulario sabe explicar tem preferencia. Sao as
        // que a pessoa PODE resolver sozinha — e mandar "fale com quem
        // administra a rede" nelas e' mandar abrir um chamado para trocar uma
        // palavra no campo que ela tem na frente.
        status.textContent = (e && e.usuario) ? e.usuario
          : (/permission-denied/.test(codigo)
            ? 'Você não tem permissão para cadastrar isto. Fale com quem administra a rede.'
            : 'Não foi possível salvar. Tente de novo — se continuar, fale com quem administra a rede.');
        status.className = 'mb-status mb-erro';
      } finally {
        salvando = false;
        if (botao) botao.disabled = false;
      }
    });
  }

  window.CGT_FORM = { render, gravar, brParaIso, isoParaBr, ligarMascarasData };
  window.CGT_MASCARA_DATA = ligarMascarasData;
})();
