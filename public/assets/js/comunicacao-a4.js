/* comunicacao-a4.js — Ação de comunicação e divulgação na folha A4.
 *
 * O formulário continua sendo montado pelo form-cadastro (catálogo, upload,
 * validação e envio para /api/governanca/{rede}/comunicacao). Aqui a folha é
 * reorganizada em famílias separadas por linhas finas (a4-familias.css):
 * a publicação · instituição e data · idioma e crédito à CAPES (o que o painel
 * de Governança conta) · comprovação (link ou PDF, basta um) · detalhes.
 * O ano não é pedido: a API o tira da data de publicação.
 */
(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const ROTULOS = {
    titulo_acao: tr('Título'),
    tipo_midia: tr('Tipo'),
    canal: tr('Canal'),
    instituicao_id: tr('Instituição'),
    data_publicacao: tr('Data de publicação'),
    tema_id: tr('Tema'),
    idioma: tr('Idioma'),
    cita_capes: tr('Cita a CAPES'),
    url_comprovacao: tr('Link da publicação'),
    arquivo_id: tr('PDF da publicação'),
    autor: tr('Autor ou setor'),
    resumo: tr('Resumo'),
  };

  // Marcados como "opcional" (os demais são exigidos, ou link/PDF: basta um).
  const OPCIONAIS = ['instituicao_id', 'tema_id', 'autor', 'resumo'];

  // O <label> de cada campo; o checkbox único vem num <div data-campo>.
  function campoDe(form, nome) {
    return form.querySelector('.fc-grade [data-campo="' + nome + '"]');
  }

  function trocarRotulo(el, texto) {
    const rot = el && el.querySelector('.fc-rot');
    if (!rot) return;
    const sufixo = rot.querySelector('.fc-rot-sufixo');
    rot.textContent = texto;
    if (sufixo) rot.appendChild(sufixo);
  }

  function dica(pai, texto, classe) {
    const sm = document.createElement('small');
    sm.className = 'a4f-dica' + (classe ? ' ' + classe : '');
    sm.textContent = texto;
    pai.appendChild(sm);
    return sm;
  }

  function anoDaData(v) {
    const s = String(v || '').trim();
    let m = s.match(/^(\d{4})-\d{2}-\d{2}/);
    if (m) return Number(m[1]);
    m = s.match(/^\d{2}\/\d{2}\/(\d{4})$/);
    return m ? Number(m[1]) : 0;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('comunicacao-a4')) return;
    opts = opts || {};
    form.classList.add('comunicacao-a4', 'a4-familias');

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Ação de comunicação');
    form.insertBefore(h1, form.firstChild);

    Object.keys(ROTULOS).forEach((n) => trocarRotulo(campoDe(form, n), ROTULOS[n]));
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    // Placeholders "Toda a rede" / "Todos os temas" (as listas recarregam depois).
    [['instituicao_id', tr('Toda a rede')], ['tema_id', tr('Todos os temas')]].forEach(([nome, texto]) => {
      const sel = form.elements[nome];
      if (!sel || sel.tagName !== 'SELECT') return;
      const aplicar = () => {
        const o = sel.options[0];
        if (o && !o.value && o.textContent !== texto) o.textContent = texto;
      };
      aplicar();
      new MutationObserver(aplicar).observe(sel, { childList: true });
    });

    // ── Famílias ──────────────────────────────────────────────
    // mover() tira o campo da grade e o põe num container ainda fora do form;
    // até tudo voltar para a grade, form.elements não o enxerga. Por isso os
    // controles são pegos pela referência que mover() devolve.
    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const segmentar = (l) => {
      const sel = l && l.querySelector('select');
      if (sel && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
      return sel;
    };

    // 1. A publicação
    const f1 = fam();
    mover(f1, 'titulo_acao');
    const p1 = par('a4f-par--tipo');
    mover(p1, 'tipo_midia');
    mover(p1, 'canal');
    f1.appendChild(p1);

    // 2. Instituição e data (o ano sai da data); tema
    const f2 = fam();
    const p2 = par('a4f-par--quando');
    mover(p2, 'instituicao_id');
    const lData = mover(p2, 'data_publicacao');
    f2.appendChild(p2);
    const dicaAno = dica(f2, '', 'a4f-dica--par');
    mover(f2, 'tema_id');
    const inpData = lData && lData.querySelector('input:not([type="hidden"]):not(.fc-data-picker)');

    // 3. Idioma e crédito à CAPES (o que o painel conta)
    const f3 = fam();
    const p3 = par('a4f-par--idioma');
    const lIdioma = mover(p3, 'idioma');
    const lCapes = mover(p3, 'cita_capes');
    f3.appendChild(p3);
    segmentar(lIdioma);
    segmentar(lCapes);
    if (lCapes) dica(lCapes, tr('O edital exige o crédito à CAPES.'));

    // 4. Comprovação: link ou PDF, basta um
    const f4 = fam();
    const lLink = mover(f4, 'url_comprovacao');
    const ou = document.createElement('div');
    ou.className = 'a4f-ou';
    ou.textContent = tr('ou');
    f4.appendChild(ou);
    const lArq = mover(f4, 'arquivo_id');
    if (lLink) { lLink.classList.add('a4f-sem-opcional'); dica(lLink, tr('Basta o link ou o PDF.')); }
    if (lArq) lArq.classList.add('a4f-sem-opcional');
    const inpLink = lLink && lLink.querySelector('input');
    const inpArq = lArq && lArq.querySelector('input[type="file"]');

    // 5. Detalhes opcionais (e o que o catálogo vier a acrescentar)
    const f5 = fam();
    mover(f5, 'autor');
    mover(f5, 'resumo');
    mover(f5, 'destaque');
    Array.from(grade.children).forEach((resto) => { if (!resto.classList.contains('fc-secao-titulo')) f5.appendChild(resto); });

    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3, f4, f5].forEach((f) => grade.appendChild(f));

    OPCIONAIS.forEach((n) => { const l = campoDe(form, n); if (l) l.classList.add('a4f-opcional'); });

    // Pé da folha: o que falta, e o botão diz a ação.
    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Registrar ação');

    function atualizar() {
      const ano = anoDaData(inpData && inpData.value);
      dicaAno.textContent = !ano ? '' : (ano <= 2025 ? tr('Entra em %{ano}, no diagnóstico.', { ano: ano }) : tr('Entra em %{ano}, no acompanhamento.', { ano: ano }));
      dicaAno.hidden = !dicaAno.textContent;

      const temLink = !!(inpLink && inpLink.value.trim());
      const temArq = !!(inpArq && inpArq.files && inpArq.files.length) || !!opts.temArquivo;
      const falta = !temLink && !temArq;
      resumo.textContent = falta ? tr('Falta o link ou o PDF da publicação.') : '';
      resumo.classList.toggle('a4f-resumo--falta', falta);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    atualizar();
  }

  window.CGT_COMUNICACAO_A4 = { ajustar };
})();
