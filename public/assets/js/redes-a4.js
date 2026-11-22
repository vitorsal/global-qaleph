/* redes-a4.js — Participação em rede ou consórcio internacional na folha A4.
 *
 * O formulário continua sendo montado pelo form-cadastro (definição em
 * dimensoes-taxonomia.js, envio para /api/cooperacao/{rede}/redes-internacionais).
 * Aqui a folha vira quatro famílias (a4-familias.css):
 *   a rede e a instituição · papel e abrangência · situação e ingresso ·
 *   tema e comprovante.
 */
(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const OPCIONAIS = ['sigla', 'ppg_id', 'qtd_paises', 'tema_id', 'evidencia_arquivo_id'];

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

  // "Letras e Linguística (52001016004P2) — UFG · Nota 6" → { ies: 'UFG', nota: '6' }
  function lerPpg(sel) {
    const o = sel && sel.selectedOptions && sel.selectedOptions[0];
    if (!o || !o.value) return null;
    const m = String(o.textContent || '').match(/—\s*([^·—]+?)\s*(?:·\s*Nota\s*(\S+))?\s*$/i);
    return m ? { ies: m[1].trim(), nota: m[2] || '' } : null;
  }

  function derivar(dados) {
    const out = {};
    if (dados.ano_ingresso != null && dados.ano_ingresso !== '') {
      const ano = Number(dados.ano_ingresso);
      if (Number.isFinite(ano)) out.ano = ano;
    }
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('redes-a4')) return;
    opts = opts || {};
    form.classList.add('redes-a4', 'a4-familias');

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
      ['nome_rede', tr('nome da rede')],
      ['instituicao_id', tr('instituição')],
      ['papel_ies', tr('papel da instituição')],
      ['pais_sede', tr('país-sede')],
      ['status', tr('situação')],
      ['ano_ingresso', tr('ano de ingresso')],
    ];

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Rede ou consórcio internacional');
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

    // 1. A rede e a instituição
    const f1 = fam();
    const p1a = par('a4f-par--rede');
    const inpNome = controle(mover(p1a, 'nome_rede'));
    mover(p1a, 'sigla');
    f1.appendChild(p1a);
    const p1b = par('a4f-par--vinculo');
    const selIes = controle(mover(p1b, 'instituicao_id'));
    const lPpg = mover(p1b, 'ppg_id');
    f1.appendChild(p1b);
    const selPpg = controle(lPpg);
    const dicaPpg = lPpg ? dica(lPpg, '') : null;

    // 2. Papel e abrangência
    const f2 = fam();
    const selPapel = segmentar(mover(f2, 'papel_ies'));
    if (selPapel && !selPapel.value && !opts.id) {
      selPapel.value = 'membro_pleno';
      selPapel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const p2 = par('a4f-par--rede-geo');
    const lPais = mover(p2, 'pais_sede');
    const lQtd = mover(p2, 'qtd_paises');
    f2.appendChild(p2);
    const selPais = controle(lPais);
    const dicaPais = lPais ? dica(lPais, '') : null;
    if (lQtd) dica(lQtd, tr('Total de países na rede.'));

    // 3. Situação e ingresso
    const f3 = fam();
    const p3 = par('a4f-par--situacao-ano');
    const selStatus = segmentar(mover(p3, 'status'));
    if (selStatus && !selStatus.value && !opts.id) {
      selStatus.value = 'ativa';
      selStatus.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const lAno = mover(p3, 'ano_ingresso');
    f3.appendChild(p3);
    const inpAno = controle(lAno);
    const dicaAno = lAno ? dica(lAno, '') : null;

    // 4. Tema e comprovante
    const f4 = fam();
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
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar rede');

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
      nome_rede: inpNome,
      instituicao_id: selIes,
      papel_ies: selPapel,
      pais_sede: selPais,
      status: selStatus,
      ano_ingresso: inpAno,
    };

    function atualizar() {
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
        const ano = Number(inpAno && inpAno.value);
        dicaAno.textContent = (ano >= 1950 && ano <= 2035) ? tr('Entra em %{ano}.', { ano }) : '';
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

  window.CGT_REDES_A4 = { ajustar, derivar };
})();
