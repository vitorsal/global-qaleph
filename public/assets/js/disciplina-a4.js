/* disciplina-a4.js — Disciplina em língua estrangeira na folha A4.
 *
 * O formulário continua sendo montado pelo form-cadastro (definição em
 * dimensoes-taxonomia.js, envio para /api/curriculo/{rede}/disciplinas).
 * Aqui a folha vira três famílias (a4-familias.css):
 *   a disciplina e o programa (nome, IES, PPG) ·
 *   idioma (com subcampo para "Outro") e oferta (ano, semestre, matriculados) ·
 *   tema e ementa.
 */
(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const IDIOMAS_PADRAO = [
    'Inglês',
    'Espanhol',
    'Francês',
    'Alemão',
    'Italiano',
    'Português (PLE)',
    'Libras',
  ];

  const OPCIONAIS = ['tema_id', 'arquivo_id'];

  const OBRIGATORIOS = [
    ['nome', tr('nome da disciplina')],
    ['instituicao_id', tr('instituição')],
    ['ppg_id', tr('programa')],
    ['idioma', tr('idioma')],
    ['idioma__outro', tr('qual idioma')],
    ['ano_letivo', tr('ano letivo')],
    ['semestre', tr('semestre')],
    ['matriculados', tr('matriculados')],
  ];

  let formAtual = null;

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

  // "Letras e Linguística (52001016004P2) — UFG · Nota 6" → { ies: 'UFG', nota: '6' }
  function lerPpg(sel) {
    const o = sel && sel.selectedOptions && sel.selectedOptions[0];
    if (!o || !o.value) return null;
    const m = String(o.textContent || '').match(/—\s*([^·—]+?)\s*(?:·\s*Nota\s*(\S+))?\s*$/i);
    return m ? { ies: m[1].trim(), nota: m[2] || '' } : null;
  }

  function derivar(dados) {
    const out = {};
    if (dados.idioma === 'Outro' && formAtual) {
      const inp = formAtual.querySelector('input[data-a4f-nome="idioma"]');
      const txt = inp ? inp.value.trim() : '';
      if (txt) out.idioma = txt;
    }
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('disciplina-a4')) return;
    opts = opts || {};
    formAtual = form;
    form.classList.add('disciplina-a4', 'a4-familias');

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Disciplina em língua estrangeira');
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

    // 1. A disciplina e o programa
    const f1 = fam();
    const inpNome = controle(mover(f1, 'nome'));
    const p1 = par('a4f-par--vinculo');
    const selIes = controle(mover(p1, 'instituicao_id'));
    const lPpg = mover(p1, 'ppg_id');
    f1.appendChild(p1);
    const selPpg = controle(lPpg);
    const dicaPpg = lPpg ? dica(lPpg, '') : null;

    // 2. Idioma e oferta
    const f2 = fam();
    const lIdioma = mover(f2, 'idioma');
    if (lIdioma) lIdioma.classList.add('a4f-campo-medio');
    const selIdioma = controle(lIdioma);
    const subOutro = document.createElement('div');
    subOutro.className = 'a4f-sub';
    subOutro.hidden = true;
    const lOutro = document.createElement('label');
    lOutro.className = 'a4f-nome a4f-campo-medio';
    lOutro.dataset.campo = 'idioma__outro';
    const rotOutro = document.createElement('span');
    rotOutro.className = 'fc-rot';
    rotOutro.textContent = tr('Qual idioma');
    const inpOutro = document.createElement('input');
    inpOutro.type = 'text';
    inpOutro.autocomplete = 'off';
    inpOutro.maxLength = 64;
    inpOutro.placeholder = tr('Ex.: Japonês, Mandarim');
    lOutro.appendChild(rotOutro);
    lOutro.appendChild(inpOutro);
    inpOutro.dataset.a4fNome = 'idioma';
    if (opts.valores && opts.valores.idioma_outro) inpOutro.value = String(opts.valores.idioma_outro);
    subOutro.appendChild(lOutro);
    f2.appendChild(subOutro);

    const p2 = par('a4f-par--oferta');
    const inpAno = controle(mover(p2, 'ano_letivo'));
    const selSem = segmentar(mover(p2, 'semestre'));
    const inpMat = controle(mover(p2, 'matriculados'));
    f2.appendChild(p2);

    // 3. Tema e ementa
    const f3 = fam();
    const p3 = par('a4f-par--doc');
    mover(p3, 'tema_id');
    mover(p3, 'arquivo_id');
    f3.appendChild(p3);
    Array.from(grade.children).forEach((resto) => { if (!resto.classList.contains('fc-secao-titulo')) f3.appendChild(resto); });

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
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar disciplina');

    const refs = {
      nome: inpNome,
      instituicao_id: selIes,
      ppg_id: selPpg,
      idioma: selIdioma,
      idioma__outro: inpOutro,
      ano_letivo: inpAno,
      semestre: selSem,
      matriculados: inpMat,
    };

    function atualizar() {
      const ehOutro = Boolean(selIdioma && selIdioma.value === 'Outro');
      subOutro.hidden = !ehOutro;
      inpOutro.required = ehOutro;

      if (dicaPpg) {
        const p = lerPpg(selPpg);
        dicaPpg.textContent = p ? [p.ies, p.nota ? tr('nota %{nota}', { nota: p.nota }) : ''].filter(Boolean).join(' · ') : '';
        dicaPpg.hidden = !dicaPpg.textContent;
      }

      const faltam = OBRIGATORIOS.filter(([campo]) => {
        if (campo === 'idioma__outro' && !ehOutro) return false;
        const el = refs[campo];
        const v = el ? el.value : '';
        return v === undefined || v === null || !String(v).trim();
      }).map(([, rotulo]) => rotulo);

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

  window.CGT_DISCIPLINA_A4 = { ajustar, derivar, IDIOMAS_PADRAO };
})();
