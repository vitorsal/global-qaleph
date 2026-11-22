/* evento-a4.js — Evento internacional no campus (IaH) na folha A4.
 *
 * O formulário continua sendo montado pelo form-cadastro (definição em
 * dimensoes-taxonomia.js, envio para /api/casa/{rede}/eventos).
 * Aqui a folha vira três famílias (a4-familias.css):
 *   o evento (título, tipo segmentado, instituição, data e marcador de seminário anual) ·
 *   público e atividades (público total, público internacional e descrição) ·
 *   tema e comprovante.
 */
(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const OPCIONAIS = ['publico_estimado', 'publico_internacional', 'tema_id', 'arquivo_id'];

  const OBRIGATORIOS = [
    ['titulo', tr('título')],
    ['tipo_evento', tr('tipo')],
    ['instituicao_id', tr('instituição')],
    ['data_realizacao', tr('data')],
    ['descricao', tr('descrição')],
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
    m = s.match(/^\d{2}\/\d{2}\/(\d{4})$/);
    return m ? Number(m[1]) : null;
  }

  function inteiroNaoNegativo(v) {
    if (v === '' || v == null) return 0;
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.trunc(n) : 0;
  }

  function derivar(dados) {
    const out = {
      publico_estimado: inteiroNaoNegativo(dados && dados.publico_estimado),
      publico_internacional: inteiroNaoNegativo(dados && dados.publico_internacional),
      is_seminario_anual_rede: Boolean(
        dados && (
          dados.is_seminario_anual_rede === true
          || dados.is_seminario_anual_rede === 'sim'
          || dados.is_seminario_anual_rede === 'true'
        )
      ),
    };
    const ano = anoDe(dados && dados.data_realizacao);
    if (ano) out.ano = ano;
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('evento-a4')) return;
    opts = opts || {};
    form.classList.add('evento-a4', 'a4-familias');

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Evento internacional no campus');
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

    // 1. O evento
    const f1 = fam();
    const inpTitulo = controle(mover(f1, 'titulo'));
    const selTipo = segmentar(mover(f1, 'tipo_evento'));

    const p1 = par('a4f-par--quando');
    const selIes = controle(mover(p1, 'instituicao_id'));
    const lData = mover(p1, 'data_realizacao');
    f1.appendChild(p1);
    const inpData = controle(lData);
    const dicaAno = lData ? dica(lData, '') : null;

    mover(f1, 'is_seminario_anual_rede');

    // 2. Público e atividades
    const f2 = fam();
    const p2 = par('a4f-par--vinculo');
    const lPubEst = mover(p2, 'publico_estimado');
    const lPubInt = mover(p2, 'publico_internacional');
    f2.appendChild(p2);
    const inpPubEst = controle(lPubEst);
    const inpPubInt = controle(lPubInt);

    const dicaPublico = document.createElement('small');
    dicaPublico.className = 'a4f-dica a4f-dica--par';
    dicaPublico.hidden = true;
    const erroPublico = document.createElement('span');
    erroPublico.className = 'a4f-erro';
    erroPublico.setAttribute('role', 'alert');
    erroPublico.hidden = true;
    p2.insertAdjacentElement('afterend', dicaPublico);
    dicaPublico.insertAdjacentElement('afterend', erroPublico);

    const lDesc = mover(f2, 'descricao');
    const inpDesc = controle(lDesc);
    const dicaDesc = lDesc ? dica(lDesc, '') : null;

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
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar evento');

    const refs = {
      titulo: inpTitulo,
      tipo_evento: selTipo,
      instituicao_id: selIes,
      data_realizacao: inpData,
      descricao: inpDesc,
    };

    function atualizar() {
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

      const tot = inteiroNaoNegativo(inpPubEst && inpPubEst.value);
      const intl = inteiroNaoNegativo(inpPubInt && inpPubInt.value);
      const excede = tot > 0 && intl > tot;
      if (lPubInt) lPubInt.classList.toggle('a4f-invalido', excede);
      erroPublico.hidden = !excede;
      erroPublico.textContent = excede
        ? tr('O público internacional (%{intl}) não pode ser maior que o total (%{tot}).', { intl: intl, tot: tot })
        : '';
      if (!excede && tot > 0 && inpPubInt && inpPubInt.value !== '') {
        const pct = Math.round((intl / tot) * 100);
        dicaPublico.textContent = tr('%{pct}% de público internacional.', { pct: pct });
        dicaPublico.hidden = false;
      } else {
        dicaPublico.textContent = '';
        dicaPublico.hidden = true;
      }

      const descTxt = String((inpDesc && inpDesc.value) || '').trim();
      const descCurta = descTxt.length > 0 && descTxt.length < 5;
      if (dicaDesc) {
        dicaDesc.textContent = descCurta ? tr('Mínimo de 5 caracteres (%{len}/5).', { len: descTxt.length }) : '';
        dicaDesc.hidden = !dicaDesc.textContent;
      }

      const faltam = OBRIGATORIOS
        .filter(([campo]) => !String((refs[campo] && refs[campo].value) || '').trim())
        .map(([, rotulo]) => rotulo);
      if (descCurta && !faltam.includes(tr('descrição'))) faltam.push(tr('descrição (mín. 5 caracteres)'));
      if (excede) faltam.push(tr('público'));

      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    if (selIes && selIes.tagName === 'SELECT') {
      new MutationObserver(() => setTimeout(atualizar, 0)).observe(selIes, { childList: true });
    }
    atualizar();
  }

  window.CGT_EVENTO_A4 = { ajustar, derivar };
})();
