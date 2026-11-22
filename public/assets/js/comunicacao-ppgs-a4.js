/* comunicacao-ppgs-a4.js — Página de PPG em língua estrangeira na folha A4.
 *
 * O formulário continua sendo montado pelo form-cadastro (definição em
 * dimensoes-taxonomia.js, envio para /api/{rede}/comunicacao_ppgs).
 * Aqui a folha vira quatro famílias (a4-familias.css):
 *   o programa (IES, PPG, nota CAPES) · situação e idiomas ·
 *   endereço e verificação · conteúdos e tema.
 */
(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const OPCIONAIS = ['observacoes', 'tema_id'];

  const OBRIGATORIOS = [
    ['ies', tr('instituição')],
    ['ppg', tr('programa')],
    ['nota', tr('nota CAPES')],
    ['situacao_pagina', tr('situação')],
    ['idiomas', tr('idiomas')],
    ['link', tr('link da página')],
    ['traducao_verificada_em', tr('data da verificação')],
  ];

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
    m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    return m ? Number(m[3]) : null;
  }

  function derivar(dados) {
    const out = {};
    const ano = anoDe(dados.traducao_verificada_em);
    if (ano) out.ano = ano;
    const temIdioma = Array.isArray(dados.idiomas) ? dados.idiomas.length > 0 : Boolean(dados.idiomas);
    out.traduzido = Boolean(dados.link || temIdioma);
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('comunicacao-ppgs-a4')) return;
    opts = opts || {};
    form.classList.add('comunicacao-ppgs-a4', 'a4-familias');

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Página de PPG em língua estrangeira');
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

    // 1. O programa
    const f1 = fam();
    const p1 = par('a4f-par--vinculo');
    const selIes = controle(mover(p1, 'ies'));
    const selPpg = controle(mover(p1, 'ppg'));
    f1.appendChild(p1);
    const lNota = mover(f1, 'nota');
    const selNota = segmentar(lNota);
    if (lNota) dica(lNota, tr('Preenchida pelo programa quando cadastrado na rede.'));

    // 2. Situação e idiomas
    const f2 = fam();
    const selSit = segmentar(mover(f2, 'situacao_pagina'));
    if (selSit && !selSit.value && !opts.id) {
      selSit.value = 'ativa';
      selSit.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const lIdiomas = mover(f2, 'idiomas');
    const outroWrap = form.querySelector('.fc-idioma-outro-wrap');
    const subOutro = document.createElement('div');
    subOutro.className = 'a4f-sub';
    subOutro.hidden = true;
    if (outroWrap) {
      outroWrap.style.display = '';
      const lOutro = document.createElement('label');
      lOutro.className = 'a4f-nome';
      const rotOutro = document.createElement('span');
      rotOutro.className = 'fc-rot';
      rotOutro.textContent = tr('Quais idiomas');
      lOutro.appendChild(rotOutro);
      lOutro.appendChild(outroWrap);
      subOutro.appendChild(lOutro);
      f2.appendChild(subOutro);
    }

    // 3. Endereço e verificação
    const f3 = fam();
    const p3 = par('a4f-par--quando');
    const inpLink = controle(mover(p3, 'link'));
    const lData = mover(p3, 'traducao_verificada_em');
    f3.appendChild(p3);
    const inpData = controle(lData);
    const dicaAno = lData ? dica(lData, '') : null;

    // 4. Conteúdos e tema
    const f4 = fam();
    mover(f4, 'observacoes');
    mover(f4, 'tema_id');
    Array.from(grade.children).forEach((resto) => { if (!resto.classList.contains('fc-secao-titulo')) f4.appendChild(resto); });

    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3, f4].forEach((f) => grade.appendChild(f));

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
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar página');

    const chkOutro = lIdiomas && lIdiomas.querySelector('input[type="checkbox"][value="Outro(s)"]');
    function temIdiomasMarcados() {
      return Boolean(lIdiomas && lIdiomas.querySelector('input[type="checkbox"]:checked'));
    }

    function atualizar() {
      if (outroWrap) {
        const ativo = Boolean(chkOutro && chkOutro.checked);
        subOutro.hidden = !ativo;
        outroWrap.style.display = '';
      }
      if (dicaAno) {
        const ano = anoDe(inpData && inpData.value);
        dicaAno.textContent = ano ? tr('Entra em %{ano}.', { ano: ano }) : '';
        dicaAno.hidden = !dicaAno.textContent;
      }

      const faltam = OBRIGATORIOS.filter(([campo]) => {
        if (campo === 'idiomas') return !temIdiomasMarcados();
        const el = campo === 'ies' ? selIes
          : (campo === 'ppg' ? selPpg
            : (campo === 'nota' ? selNota
              : (campo === 'situacao_pagina' ? selSit
                : (campo === 'link' ? inpLink : inpData))));
        return !String((el && el.value) || '').trim();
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

  window.CGT_COMUNICACAO_PPGS_A4 = { ajustar, derivar };
})();
