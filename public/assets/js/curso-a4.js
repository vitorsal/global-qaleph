/* curso-a4.js — Curso ou iniciativa formativa (IoC) na folha A4.
 *
 * O formulário continua sendo montado pelo form-cadastro (definição em
 * dimensoes-taxonomia.js, envio para /api/curriculo/{rede}/iniciativas).
 * Aqui a folha vira três famílias (a4-familias.css):
 *   a iniciativa (nome, tipo, instituição, PPG opcional, data de início) ·
 *   público participante (docentes, discentes, técnicos em 3 colunas) ·
 *   tema e comprovante.
 */
(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const OPCIONAIS = ['ppg_id', 'docentes', 'discentes', 'tecnicos', 'tema_id', 'arquivo_id'];

  const OBRIGATORIOS = [
    ['nome', tr('nome')],
    ['tipo', tr('tipo')],
    ['instituicao_id', tr('instituição')],
    ['data_inicio', tr('data de início')],
  ];

  const DICA_TIPO = {
    PLE_PLA_ESTRANGEIROS: tr('Conta em diversificação curricular (Dimensão 3).'),
    REFORMA_MATRIZ_CURRICULAR: tr('Conta em diversificação curricular (Dimensão 3).'),
    COIL_MODULO_INTERNACIONAL: tr('Conta em diversificação curricular (Dimensão 3).'),
    LINGUA_ESTRANGEIRA: tr('Conta em capacitação linguística e intercultural (Dimensão 4).'),
    INTERCULTURALIDADE: tr('Conta em capacitação linguística e intercultural (Dimensão 4).'),
    GESTAO_RI: tr('Conta em capacitação linguística e intercultural (Dimensão 4).'),
  };

  function campoDe(form, nome) {
    return form.querySelector('.fc-grade [data-campo="' + nome + '"]');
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

  function inteiroNaoNegativo(v) {
    if (v === '' || v == null) return 0;
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.trunc(n) : 0;
  }

  function derivar(dados) {
    const out = {
      docentes: inteiroNaoNegativo(dados && dados.docentes),
      discentes: inteiroNaoNegativo(dados && dados.discentes),
      tecnicos: inteiroNaoNegativo(dados && dados.tecnicos),
    };
    const ano = anoDe(dados && dados.data_inicio);
    if (ano) out.ano = ano;
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('curso-a4')) return;
    opts = opts || {};
    form.classList.add('curso-a4', 'a4-familias');

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Curso ou iniciativa formativa');
    form.insertBefore(h1, form.firstChild);
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    // ── Famílias ──────────────────────────────────────────────
    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('select, input:not([type="hidden"]):not(.fc-data-picker), textarea');

    // 1. A iniciativa
    const f1 = fam();
    const inpNome = controle(mover(f1, 'nome'));
    const lTipo = mover(f1, 'tipo');
    const selTipo = controle(lTipo);
    const dicaTipo = lTipo ? dica(lTipo, '') : null;

    const p1 = par('a4f-par--vinculo');
    const selIes = controle(mover(p1, 'instituicao_id'));
    const lPpg = mover(p1, 'ppg_id');
    f1.appendChild(p1);
    const selPpg = controle(lPpg);
    const dicaPpg = lPpg ? dica(lPpg, '') : null;

    const lData = mover(f1, 'data_inicio');
    if (lData) lData.classList.add('a4f-campo-curto');
    const inpData = controle(lData);
    const dicaAno = lData ? dica(lData, '') : null;

    // 2. Público participante (três números lado a lado)
    const f2 = fam();
    const grupoPart = document.createElement('div');
    grupoPart.className = 'a4f-grupo a4f-opcional';
    const rotPart = document.createElement('span');
    rotPart.className = 'a4f-grupo-rot';
    rotPart.textContent = tr('Público participante');
    grupoPart.appendChild(rotPart);
    const num3 = document.createElement('div');
    num3.className = 'a4f-num3';
    const inpDoc = controle(mover(num3, 'docentes'));
    const inpDisc = controle(mover(num3, 'discentes'));
    const inpTec = controle(mover(num3, 'tecnicos'));
    grupoPart.appendChild(num3);
    const dicaPart = dica(grupoPart, '');
    f2.appendChild(grupoPart);

    // 3. Tema e comprovante
    const f3 = fam();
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
    if (selTema && selTema.tagName === 'SELECT') {
      const aplicar = () => {
        const o = selTema.options[0];
        const todos = tr('Todos os temas');
        if (o && !o.value && o.textContent !== todos) o.textContent = todos;
      };
      aplicar();
      new MutationObserver(aplicar).observe(selTema, { childList: true });
    }

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar iniciativa');

    const refs = {
      nome: inpNome,
      tipo: selTipo,
      instituicao_id: selIes,
      data_inicio: inpData,
    };

    function atualizar() {
      if (dicaTipo) {
        const txt = selTipo && selTipo.value ? (DICA_TIPO[selTipo.value] || '') : '';
        dicaTipo.textContent = txt;
        dicaTipo.hidden = !txt;
      }
      if (dicaPpg) {
        const p = lerPpg(selPpg);
        dicaPpg.textContent = p ? [p.ies, p.nota ? tr('nota %{nota}', { nota: p.nota }) : ''].filter(Boolean).join(' · ') : '';
        dicaPpg.hidden = !dicaPpg.textContent;
      }
      if (dicaAno) {
        const ano = anoDe(inpData && inpData.value);
        let msg = '';
        if (ano) {
          if (ano >= 2026) msg = tr('Entra em %{ano} · vigência do edital.', { ano: ano });
          else if (ano >= 2017 && ano <= 2024) msg = tr('Entra em %{ano} · período histórico (2017–2024).', { ano: ano });
          else msg = tr('Entra em %{ano}.', { ano: ano });
        }
        dicaAno.textContent = msg;
        dicaAno.hidden = !msg;
      }
      if (dicaPart) {
        const total = inteiroNaoNegativo(inpDoc && inpDoc.value)
          + inteiroNaoNegativo(inpDisc && inpDisc.value)
          + inteiroNaoNegativo(inpTec && inpTec.value);
        const totalFmt = total.toLocaleString(document.documentElement.lang || 'pt-BR');
        dicaPart.textContent = total > 0
          ? (total === 1 ? tr('Total: %{total} participante.', { total: totalFmt }) : tr('Total: %{total} participantes.', { total: totalFmt }))
          : '';
        dicaPart.hidden = !dicaPart.textContent;
      }

      const faltam = OBRIGATORIOS
        .filter(([campo]) => !String((refs[campo] && refs[campo].value) || '').trim())
        .map(([, rotulo]) => rotulo);
      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    [selIes, selPpg].forEach((sel) => {
      if (sel && sel.tagName === 'SELECT') new MutationObserver(() => setTimeout(atualizar, 0)).observe(sel, { childList: true });
    });
    atualizar();
  }

  window.CGT_CURSO_A4 = { ajustar, derivar };
})();
