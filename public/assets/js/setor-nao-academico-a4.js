/* setor-nao-academico-a4.js — Parceria com o setor não acadêmico na folha A4.
 *
 * O formulário continua sendo montado pelo form-cadastro (definição em
 * dimensoes-taxonomia.js, envio para /api/impacto/{rede}/parceiros). Aqui a
 * folha vira quatro famílias (a4-familias.css):
 *   a entidade e o vínculo · origem e alcance (país e parceria internacional) ·
 *   eixos de atuação, situação e vigência · justificativa e comprovante.
 */
(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const OPCIONAIS = [
    'pais',
    'is_internacional',
    'status',
    'instrumento_formalizacao',
    'data_inicio',
    'data_fim',
    'arquivo_id',
  ];

  function campoDe(form, nome) {
    return form.querySelector('.fc-grade [data-campo="' + nome + '"]');
  }

  function semAcento(v) {
    return String(v == null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  }

  function ehBrasil(pais) {
    const p = semAcento(pais);
    return !p || p === 'brasil' || p === 'brazil' || p === 'br';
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

  function derivar(dados) {
    const out = {};
    const pais = String((dados && dados.pais) || '').trim() || 'Brasil';
    const estrang = !ehBrasil(pais);
    out.pais = pais;
    out.is_internacional = estrang || Boolean(dados && (dados.is_internacional === true || dados.is_internacional === 'sim'));
    const ano = anoDe(dados && dados.data_inicio);
    out.ano = ano || null;
    if (!dados || !String(dados.data_inicio || '').trim()) out.data_inicio = null;
    if (!dados || !String(dados.data_fim || '').trim()) out.data_fim = null;
    if (!dados || !String(dados.instrumento_formalizacao || '').trim()) out.instrumento_formalizacao = null;
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('setor-nao-academico-a4')) return;
    opts = opts || {};
    form.classList.add('setor-nao-academico-a4', 'a4-familias');

    const REGIOES = {
      AFRICA: tr('África'),
      AMERICA_NORTE: tr('América do Norte'),
      AMERICA_LATINA_CARIBE: tr('América Latina e Caribe'),
      AMERICA_SUL: tr('América Latina e Caribe'),
      ASIA: tr('Ásia'),
      EUROPA: tr('Europa'),
      OCEANIA: tr('Oceania'),
    };

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Parceria com o setor não acadêmico');
    form.insertBefore(h1, form.firstChild);
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('select, input:not([type="hidden"]):not(.fc-data-picker), textarea');
    const segmentar = (l) => {
      const sel = l && l.querySelector('select');
      if (sel && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
      return sel;
    };

    // ── Família 1: A entidade e o vínculo ───────────────────────────────────
    const f1 = fam();
    const inpNome = controle(mover(f1, 'nome_entidade'));
    const p1 = par('a4f-par--vinculo');
    const selIes = controle(mover(p1, 'instituicao_id'));
    const selTema = controle(mover(p1, 'tema_id'));
    f1.appendChild(p1);
    const lTipo = mover(f1, 'tipo_entidade');
    if (lTipo) lTipo.classList.add('a4f-campo-medio');
    const selTipo = controle(lTipo);

    // ── Família 2: Origem e alcance ─────────────────────────────────────────
    const f2 = fam();
    const p2 = par('a4f-par--programa');
    const lPais = mover(p2, 'pais');
    const lIntl = mover(p2, 'is_internacional');
    const selIntl = segmentar(lIntl);
    f2.appendChild(p2);
    const selPais = controle(lPais);
    const dicaPais = lPais ? dica(lPais, '') : null;

    // ── Família 3: Eixos de atuação, situação e vigência ────────────────────
    const f3 = fam();
    const lEixos = mover(f3, 'eixos_atuacao');
    const chkEixos = lEixos ? lEixos.querySelector('.fc-check[data-campo="eixos_atuacao"]') : null;
    const selStatus = segmentar(mover(f3, 'status'));
    const lInstr = mover(f3, 'instrumento_formalizacao');
    if (lInstr) lInstr.classList.add('a4f-campo-medio');

    const p3 = par('a4f-par--vigencia');
    const lIni = mover(p3, 'data_inicio');
    const lFim = mover(p3, 'data_fim');
    f3.appendChild(p3);
    const inpIni = controle(lIni);
    const inpFim = controle(lFim);
    const dicaAno = lIni ? dica(lIni, '') : null;

    const erroDatas = document.createElement('span');
    erroDatas.className = 'a4f-erro';
    erroDatas.setAttribute('role', 'alert');
    erroDatas.hidden = true;
    p3.insertAdjacentElement('afterend', erroDatas);

    // ── Família 4: Justificativa e comprovante ──────────────────────────────
    const f4 = fam();
    const lJust = mover(f4, 'justificativa');
    const txtJust = controle(lJust);
    const erroJust = document.createElement('span');
    erroJust.className = 'a4f-erro';
    erroJust.setAttribute('role', 'alert');
    erroJust.hidden = true;
    if (lJust) f4.appendChild(erroJust);
    mover(f4, 'arquivo_id');

    Array.from(grade.children).forEach((resto) => {
      if (!resto.classList.contains('fc-secao-titulo')) f4.appendChild(resto);
    });
    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3, f4].forEach((f) => grade.appendChild(f));

    OPCIONAIS.forEach((n) => {
      const l = campoDe(form, n);
      if (l) l.classList.add('a4f-opcional');
    });

    // Defaults em cadastro novo
    if (!opts.id) {
      if (selStatus && !selStatus.value) {
        selStatus.value = 'ativa';
        selStatus.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (selIntl && !selIntl.value) {
        selIntl.value = 'nao';
        selIntl.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (selPais && !selPais.value) {
        selPais.value = 'Brasil';
      }
    }

    let paises = null;
    if (window.CGT_LISTAS && typeof window.CGT_LISTAS.paises === 'function') {
      Promise.resolve(window.CGT_LISTAS.paises()).then((l) => {
        paises = Array.isArray(l) ? l : null;
        atualizar();
      }).catch(() => {});
    }

    function leituraPais(nome) {
      if (!nome || ehBrasil(nome)) return '';
      if (!paises) return tr('Sede fora do Brasil: marcada como internacional.');
      const k = semAcento(nome);
      const p = paises.filter((x) => semAcento(x.nome) === k || semAcento(x.nome_en) === k)[0];
      if (!p) return tr('Sede fora do Brasil: marcada como internacional.');
      const reg = REGIOES[String(p.regiao || '').toUpperCase()] || '';
      return [reg, p.brics ? 'BRICS' : tr('fora do BRICS'), tr('marcada como internacional')].filter(Boolean).join(' · ');
    }

    // Quando país passa para fora do Brasil, marca internacional automaticamente.
    let ultimoPais = selPais ? selPais.value : '';
    function sincronizarPaisIntl() {
      if (!selPais || !selIntl) return;
      const atual = selPais.value;
      if (!ehBrasil(atual) && selIntl.value !== 'sim') {
        selIntl.value = 'sim';
        selIntl.dispatchEvent(new Event('change', { bubbles: true }));
      } else if (ehBrasil(atual) && !ehBrasil(ultimoPais) && selIntl.value === 'sim') {
        selIntl.value = 'nao';
        selIntl.dispatchEvent(new Event('change', { bubbles: true }));
      }
      ultimoPais = atual;
    }

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar parceria');

    function atualizar() {
      sincronizarPaisIntl();

      if (dicaPais) {
        const lido = leituraPais(selPais && selPais.value);
        dicaPais.textContent = lido || (ehBrasil(selPais && selPais.value)
          ? tr('No Brasil: marque "Sim" ao lado apenas para organismos internacionais (ex.: UNESCO, ACNUR).')
          : '');
        dicaPais.hidden = !dicaPais.textContent;
      }

      if (dicaAno) {
        const ano = anoDe(inpIni && inpIni.value);
        dicaAno.textContent = ano ? tr('Entra em %{ano}.', { ano }) : '';
        dicaAno.hidden = !dicaAno.textContent;
      }

      const isoIni = isoDe(inpIni && inpIni.value);
      const isoFim = isoDe(inpFim && inpFim.value);
      const datasInv = !!(isoIni && isoFim && isoFim < isoIni);
      if (lFim) lFim.classList.toggle('a4f-invalido', datasInv);
      erroDatas.hidden = !datasInv;
      erroDatas.textContent = datasInv ? tr('A data de término não pode ser anterior ao início.') : '';

      const justTxt = String((txtJust && txtJust.value) || '').trim();
      const justCurta = justTxt.length > 0 && justTxt.length < 5;
      if (lJust) lJust.classList.toggle('a4f-invalido', justCurta);
      erroJust.hidden = !justCurta;
      erroJust.textContent = justCurta ? tr('Escreva ao menos 5 caracteres na justificativa.') : '';

      const faltam = [];
      const checar = (el, rotulo) => {
        if (!el || !String(el.value || '').trim()) faltam.push(rotulo);
      };
      checar(inpNome, tr('nome da entidade'));
      checar(selIes, tr('IES'));
      checar(selTema, tr('tema estratégico'));
      checar(selTipo, tr('classificação'));
      const temEixo = Boolean(chkEixos && chkEixos.querySelector('input[type="checkbox"]:checked'));
      if (!temEixo) faltam.push(tr('ao menos um eixo de atuação'));
      if (datasInv) faltam.push(tr('datas válidas'));
      if (justTxt.length < 5) faltam.push(tr('justificativa'));

      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    [selIes, selTema, selPais].forEach((sel) => {
      if (sel && sel.tagName === 'SELECT') {
        new MutationObserver(() => {
          if (sel === selPais && !sel.value && !opts.id) sel.value = 'Brasil';
          setTimeout(atualizar, 0);
        }).observe(sel, { childList: true });
      }
    });
    atualizar();
  }

  window.CGT_SETOR_NAO_ACADEMICO_A4 = { ajustar, derivar };
})();
