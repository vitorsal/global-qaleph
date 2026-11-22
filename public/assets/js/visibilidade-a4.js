/* visibilidade-a4.js — Eventos no exterior e visibilidade internacional na folha A4.
 *
 * O formulário continua sendo montado pelo form-cadastro (definição em
 * dimensoes-taxonomia.js, envio para /api/cooperacao/{rede}/visibilidade-internacional).
 * Aqui a folha vira quatro famílias (a4-familias.css):
 *   o registro (tipo, título, entidade) · quem participou (IES, PPG, categoria, papel) ·
 *   onde e quando (país, cidade, data, público estimado) · detalhes, tema e comprovante.
 */
(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const OPCIONAIS = [
    'entidade_organizadora',
    'ppg_id',
    'categoria_participante',
    'papel_participacao',
    'cidade',
    'publico_estimado',
    'descricao',
    'tema_id',
    'evidencia_arquivo_id',
  ];

  let formAtual = null;

  function campoDe(form, nome) {
    return form.querySelector('.fc-grade [data-campo="' + nome + '"]');
  }

  function semAcento(v) {
    return String(v == null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  }

  function dica(pai, texto, classe) {
    const sm = document.createElement('small');
    sm.className = 'a4f-dica' + (classe ? ' ' + classe : '');
    sm.textContent = texto;
    pai.appendChild(sm);
    return sm;
  }

  function anoDe(v) {
    const s = String(v || '').trim();
    let m = s.match(/^(\d{4})-\d{2}-\d{2}/);
    if (m) return Number(m[1]);
    m = s.match(/^\d{2}\/\d{2}\/(\d{4})$/);
    return m ? Number(m[1]) : null;
  }

  // "Letras e Linguística (52001016004P2) — UFG · Nota 6" → { ies: 'UFG', nota: '6' }
  function lerPpg(sel) {
    const o = sel && sel.selectedOptions && sel.selectedOptions[0];
    if (!o || !o.value) return null;
    const m = String(o.textContent || '').match(/—\s*([^·—]+?)\s*(?:·\s*Nota\s*(\S+))?\s*$/i);
    return m ? { ies: m[1].trim(), nota: m[2] || '' } : null;
  }

  function derivar(dados) {
    const out = {};
    const ano = anoDe(dados.data_evento);
    if (ano) out.ano = ano;
    if (dados.tipo_registro !== 'evento_exterior') {
      out.publico_estimado = 0;
    } else if (dados.publico_estimado == null || dados.publico_estimado === '') {
      out.publico_estimado = 0;
    }
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('visibilidade-a4')) return;
    opts = opts || {};
    formAtual = form;
    form.classList.add('visibilidade-a4', 'a4-familias');

    const REGIOES = {
      AFRICA: tr('África'),
      AMERICA_NORTE: tr('América do Norte'),
      AMERICA_LATINA_CARIBE: tr('América Latina e Caribe'),
      AMERICA_SUL: tr('América Latina e Caribe'),
      ASIA: tr('Ásia'),
      EUROPA: tr('Europa'),
      OCEANIA: tr('Oceania'),
    };

    const OBRIGATORIOS = [
      ['tipo_registro', tr('tipo')],
      ['titulo', tr('título')],
      ['instituicao_id', tr('instituição')],
      ['pais', tr('país')],
      ['data_evento', tr('data')],
    ];

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Visibilidade internacional');
    form.insertBefore(h1, form.firstChild);
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    // ── Famílias ──────────────────────────────────────────────
    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('select, input:not([type="hidden"]):not(.fc-data-picker), textarea');
    const segmentar = (l) => {
      const sel = l && l.querySelector('select');
      if (sel && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
      return sel;
    };

    // 1. O registro
    const f1 = fam();
    const selTipo = segmentar(mover(f1, 'tipo_registro'));
    if (selTipo && !selTipo.value && !opts.id) {
      selTipo.value = 'evento_exterior';
      selTipo.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const inpTitulo = controle(mover(f1, 'titulo'));
    mover(f1, 'entidade_organizadora');

    // 2. Quem participou
    const f2 = fam();
    const p2a = par('a4f-par--vinculo');
    const selIes = controle(mover(p2a, 'instituicao_id'));
    const lPpg = mover(p2a, 'ppg_id');
    f2.appendChild(p2a);
    const selPpg = controle(lPpg);
    const dicaPpg = lPpg ? dica(lPpg, '') : null;

    const p2b = par('a4f-par--vinculo');
    mover(p2b, 'categoria_participante');
    mover(p2b, 'papel_participacao');
    f2.appendChild(p2b);

    // 3. Onde e quando
    const f3 = fam();
    const p3a = par('a4f-par--vinculo');
    const lPais = mover(p3a, 'pais');
    mover(p3a, 'cidade');
    f3.appendChild(p3a);
    const selPais = controle(lPais);
    const dicaPais = lPais ? dica(lPais, '') : null;

    const p3b = par('a4f-par--visib-quando');
    const lData = mover(p3b, 'data_evento');
    const lPub = mover(p3b, 'publico_estimado');
    f3.appendChild(p3b);
    const inpData = controle(lData);
    const dicaAno = lData ? dica(lData, '') : null;

    // 4. Detalhes, tema e comprovante
    const f4 = fam();
    mover(f4, 'descricao');
    const p4 = par('a4f-par--doc');
    mover(p4, 'tema_id');
    mover(p4, 'evidencia_arquivo_id');
    f4.appendChild(p4);
    Array.from(grade.children).forEach((resto) => { if (!resto.classList.contains('fc-secao-titulo')) f4.appendChild(resto); });

    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3, f4].forEach((f) => grade.appendChild(f));

    OPCIONAIS.forEach((n) => { const l = campoDe(form, n); if (l) l.classList.add('a4f-opcional'); });

    const selTema = form.elements.tema_id;
    const txtTodosTemas = tr('Todos os temas');
    if (selTema && selTema.tagName === 'SELECT') {
      const aplicar = () => { const o = selTema.options[0]; if (o && !o.value && o.textContent !== txtTodosTemas) o.textContent = txtTodosTemas; };
      aplicar();
      new MutationObserver(aplicar).observe(selTema, { childList: true });
    }

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar registro');

    let paises = null;
    if (window.CGT_LISTAS && typeof window.CGT_LISTAS.paises === 'function') {
      Promise.resolve(window.CGT_LISTAS.paises()).then((l) => { paises = Array.isArray(l) ? l : null; atualizar(); }).catch(() => {});
    }
    function leituraPais(nome) {
      if (!nome || !paises) return '';
      const k = semAcento(nome);
      const p = paises.filter((x) => semAcento(x.nome) === k || semAcento(x.nome_en) === k)[0];
      if (!p) return '';
      const reg = REGIOES[String(p.regiao || '').toUpperCase()] || '';
      return [reg, p.brics ? 'BRICS' : tr('fora do BRICS')].filter(Boolean).join(' · ');
    }

    const refs = {
      tipo_registro: selTipo,
      titulo: inpTitulo,
      instituicao_id: selIes,
      pais: selPais,
      data_evento: inpData,
    };

    function atualizar() {
      const ehEvento = !selTipo || !selTipo.value || selTipo.value === 'evento_exterior';
      if (lPub) lPub.hidden = !ehEvento;

      if (dicaPpg) {
        const p = lerPpg(selPpg);
        dicaPpg.textContent = p ? [p.ies, p.nota ? tr('nota %{nota}', { nota: p.nota }) : ''].filter(Boolean).join(' · ') : '';
        dicaPpg.hidden = !dicaPpg.textContent;
      }
      if (dicaPais) {
        dicaPais.textContent = leituraPais(selPais && selPais.value);
        dicaPais.hidden = !dicaPais.textContent;
      }
      if (dicaAno) {
        const ano = anoDe(inpData && inpData.value);
        dicaAno.textContent = ano ? tr('Entra em %{ano}.', { ano }) : '';
        dicaAno.hidden = !dicaAno.textContent;
      }

      const faltam = OBRIGATORIOS
        .filter(([campo]) => !String((refs[campo] && refs[campo].value) || '').trim())
        .map(([, rotulo]) => rotulo);
      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    [selPpg, selPais, selIes].forEach((sel) => {
      if (sel && sel.tagName === 'SELECT') new MutationObserver(() => setTimeout(atualizar, 0)).observe(sel, { childList: true });
    });
    atualizar();
  }

  window.CGT_VISIBILIDADE_A4 = { ajustar, derivar };
})();
