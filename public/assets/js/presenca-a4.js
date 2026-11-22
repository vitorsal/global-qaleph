/* presenca-a4.js — Estrangeiro presente na instituição (IaH) na folha A4.
 *
 * O formulário continua sendo montado pelo form-cadastro (definição em
 * dimensoes-taxonomia.js, envio para /api/casa/{rede}/estrangeiros).
 * Aqui a folha vira três famílias (a4-familias.css):
 *   a pessoa (nome, país de origem com região/BRICS, identificador, categoria segmentada) ·
 *   vínculo e permanência (instituição, PPG opcional, tipo de vínculo, guarda de mobilidade formal, início/término) ·
 *   observações, tema e comprovante.
 */
(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const OPCIONAIS = ['identificador', 'ppg_id', 'data_fim', 'observacao', 'tema_id', 'arquivo_id'];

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

  function isoDe(v) {
    const s = String(v || '').trim();
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return m[1] + '-' + m[2] + '-' + m[3];
    m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    return m ? m[3] + '-' + m[2] + '-' + m[1] : '';
  }

  function anoDe(v) {
    const iso = isoDe(v);
    return iso ? Number(iso.slice(0, 4)) : null;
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
    const ano = anoDe(dados && dados.data_inicio);
    if (ano) out.ano = ano;
    const ehMob = Boolean(
      dados && (
        dados.tipo_vinculo === 'mobilidade_formal'
        || dados.is_mobilidade_formal === true
        || dados.is_mobilidade_formal === 'sim'
        || dados.is_mobilidade_formal === 'true'
      )
    );
    out.is_mobilidade_formal = ehMob;
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('presenca-a4')) return;
    opts = opts || {};
    form.classList.add('presenca-a4', 'a4-familias');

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
      ['nome', tr('nome')],
      ['pais_origem', tr('país de origem')],
      ['categoria', tr('categoria')],
      ['instituicao_id', tr('instituição')],
      ['tipo_vinculo', tr('tipo de vínculo')],
      ['data_inicio', tr('data de início')],
    ];

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Estrangeiro presente na instituição');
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

    // 1. A pessoa
    const f1 = fam();
    const inpNome = controle(mover(f1, 'nome'));
    const p1 = par('a4f-par--vinculo');
    const lPais = mover(p1, 'pais_origem');
    const lIdent = mover(p1, 'identificador');
    f1.appendChild(p1);
    const selPais = controle(lPais);
    const dicaPais = lPais ? dica(lPais, '') : null;
    if (lIdent) dica(lIdent, tr('Para distinguir pessoas únicas sem expor dados sensíveis.'));
    const selCat = segmentar(mover(f1, 'categoria'));

    // 2. Vínculo e permanência
    const f2 = fam();
    const p2a = par('a4f-par--vinculo');
    const selIes = controle(mover(p2a, 'instituicao_id'));
    const lPpg = mover(p2a, 'ppg_id');
    f2.appendChild(p2a);
    const selPpg = controle(lPpg);
    const dicaPpg = lPpg ? dica(lPpg, '') : null;

    const lVinc = mover(f2, 'tipo_vinculo');
    if (lVinc) lVinc.classList.add('a4f-campo-medio');
    const selVinc = controle(lVinc);

    const wMob = mover(f2, 'is_mobilidade_formal');
    const chkMob = wMob ? wMob.querySelector('input[type="checkbox"]') : null;
    const avisoMob = document.createElement('div');
    avisoMob.className = 'a4f-aviso';
    avisoMob.hidden = true;
    avisoMob.innerHTML = tr('<strong>Excluído da contagem da Dimensão 4.</strong> Vínculos de mobilidade formal são computados na Dimensão 5 para evitar dupla contagem.');
    if (wMob) wMob.insertAdjacentElement('afterend', avisoMob);

    const p2b = par('a4f-par--vigencia');
    const lIni = mover(p2b, 'data_inicio');
    const lFim = mover(p2b, 'data_fim');
    f2.appendChild(p2b);
    const inpIni = controle(lIni);
    const inpFim = controle(lFim);
    const dicaIni = lIni ? dica(lIni, '') : null;
    if (lFim) dica(lFim, tr('Em branco se em andamento.'));

    const erroFim = document.createElement('span');
    erroFim.className = 'a4f-erro';
    erroFim.setAttribute('role', 'alert');
    erroFim.hidden = true;
    p2b.insertAdjacentElement('afterend', erroFim);

    // 3. Observações, tema e comprovante
    const f3 = fam();
    mover(f3, 'observacao');
    const p3 = par('a4f-par--doc');
    mover(p3, 'tema_id');
    mover(p3, 'arquivo_id');
    f3.appendChild(p3);
    Array.from(grade.children).forEach((resto) => {
      if (!resto.classList.contains('fc-secao-titulo')) f3.appendChild(resto);
    });

    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3].forEach((f) => grade.appendChild(f));

    OPCIONAIS.forEach((n) => { const l = campoDe(form, n); if (l) l.classList.add('a4f-opcional'); });

    const selTema = form.elements.tema_id;
    const txtTodosTemas = tr('Todos os temas');
    if (selTema && selTema.tagName === 'SELECT') {
      const aplicar = () => {
        const o = selTema.options[0];
        if (o && !o.value && o.textContent !== txtTodosTemas) o.textContent = txtTodosTemas;
      };
      aplicar();
      new MutationObserver(aplicar).observe(selTema, { childList: true });
    }

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar presença');

    let paises = null;
    if (window.CGT_LISTAS && typeof window.CGT_LISTAS.paises === 'function') {
      Promise.resolve(window.CGT_LISTAS.paises()).then((l) => {
        paises = Array.isArray(l) ? l : null;
        atualizar();
      }).catch(() => {});
    }
    function leituraPais(nome) {
      if (!nome || !paises) return '';
      const k = semAcento(nome);
      const p = paises.filter((x) => semAcento(x.nome) === k || semAcento(x.nome_en) === k)[0];
      if (!p) return '';
      const reg = REGIOES[String(p.regiao || '').toUpperCase()] || '';
      return [reg, p.brics ? 'BRICS' : tr('fora do BRICS')].filter(Boolean).join(' · ');
    }

    if (selVinc && chkMob) {
      selVinc.addEventListener('change', () => {
        if (selVinc.value === 'mobilidade_formal' && !chkMob.checked) {
          chkMob.checked = true;
        }
      });
    }

    const refs = {
      nome: inpNome,
      pais_origem: selPais,
      categoria: selCat,
      instituicao_id: selIes,
      tipo_vinculo: selVinc,
      data_inicio: inpIni,
    };

    function atualizar() {
      if (dicaPais) {
        dicaPais.textContent = leituraPais(selPais && selPais.value);
        dicaPais.hidden = !dicaPais.textContent;
      }
      if (dicaPpg) {
        const p = lerPpg(selPpg);
        dicaPpg.textContent = p ? [p.ies, p.nota ? tr('nota %{nota}', { nota: p.nota }) : ''].filter(Boolean).join(' · ') : '';
        dicaPpg.hidden = !dicaPpg.textContent;
      }

      const ehMob = (selVinc && selVinc.value === 'mobilidade_formal') || (chkMob && chkMob.checked);
      if (chkMob && selVinc && selVinc.value === 'mobilidade_formal') chkMob.checked = true;
      avisoMob.hidden = !ehMob;

      const isoIni = isoDe(inpIni && inpIni.value);
      const isoFim = isoDe(inpFim && inpFim.value);
      const invertido = !!(isoIni && isoFim && isoFim < isoIni);
      if (lFim) lFim.classList.toggle('a4f-invalido', invertido);
      erroFim.hidden = !invertido;
      erroFim.textContent = invertido ? tr('O término não pode ser anterior ao início.') : '';

      if (dicaIni) {
        const ano = anoDe(inpIni && inpIni.value);
        let msg = '';
        if (ano) {
          if (ano >= 2026) msg = tr('Entra em %{ano} · vigência do edital.', { ano });
          else if (ano >= 2017 && ano <= 2024) msg = tr('Entra em %{ano} · período histórico (2017–2024).', { ano });
          else msg = tr('Entra em %{ano}.', { ano });
        }
        dicaIni.textContent = msg;
        dicaIni.hidden = !msg;
      }

      const faltam = OBRIGATORIOS
        .filter(([campo]) => !String((refs[campo] && refs[campo].value) || '').trim())
        .map(([, rotulo]) => rotulo);
      if (invertido) faltam.push(tr('datas válidas'));

      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    [selPais, selIes, selPpg].forEach((sel) => {
      if (sel && sel.tagName === 'SELECT') new MutationObserver(() => setTimeout(atualizar, 0)).observe(sel, { childList: true });
    });
    atualizar();
  }

  window.CGT_PRESENCA_A4 = { ajustar, derivar };
})();
