/* projetos-a4.js — Projeto de cooperação internacional na folha A4.
 *
 * O formulário continua sendo montado pelo form-cadastro (definição em
 * dimensoes-taxonomia.js, envio para /api/cooperacao/{rede}/projetos-cooperacao).
 * Aqui a folha vira quatro famílias (a4-familias.css):
 *   o projeto e execução (nome, IES, PPG) · parceiro estrangeiro (IES e país) ·
 *   fomento, financiamento, situação e datas · descrição, tema e termo.
 */
(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const SIMBOLOS_MOEDA = {
    BRL: 'R$',
    USD: 'US$',
    EUR: '€',
    GBP: '£',
    CAD: 'CA$',
    AUD: 'AU$',
    CNY: 'CN¥',
    JPY: '¥',
  };

  const OPCIONAIS = [
    'ppg_id',
    'valor_captado',
    'moeda',
    'data_assinatura',
    'data_fim',
    'descricao',
    'tema_id',
    'arquivo_id',
  ];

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
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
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
    const anoIni = anoDe(dados.data_inicio);
    const anoAss = anoDe(dados.data_assinatura);
    const ano = anoIni || anoAss;
    if (ano) out.ano = ano;
    if (anoIni) out.ano_inicio = anoIni;
    if (!dados.moeda) out.moeda = 'BRL';
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('projetos-a4')) return;
    opts = opts || {};
    form.classList.add('projetos-a4', 'a4-familias');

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
      ['nome_projeto', tr('nome do projeto')],
      ['instituicao_id', tr('instituição')],
      ['ies_estrangeira_parceira', tr('instituição parceira')],
      ['pais_parceiro', tr('país')],
      ['fomento', tr('fomento')],
      ['status', tr('situação')],
      ['data_inicio', tr('data de início')],
    ];

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Projeto de cooperação internacional');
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

    // 1. O projeto e execução
    const f1 = fam();
    const inpNome = controle(mover(f1, 'nome_projeto'));
    const p1 = par('a4f-par--vinculo');
    const selIes = controle(mover(p1, 'instituicao_id'));
    const lPpg = mover(p1, 'ppg_id');
    f1.appendChild(p1);
    const selPpg = controle(lPpg);
    const dicaPpg = lPpg ? dica(lPpg, '') : null;

    // 2. Parceiro estrangeiro
    const f2 = fam();
    const p2 = par('a4f-par--vinculo');
    const inpParceiro = controle(mover(p2, 'ies_estrangeira_parceira'));
    const lPais = mover(p2, 'pais_parceiro');
    f2.appendChild(p2);
    const selPais = controle(lPais);
    const dicaPais = lPais ? dica(lPais, '') : null;

    // 3. Fomento, financiamento, situação e datas
    const f3 = fam();
    const selFomento = segmentar(mover(f3, 'fomento'));

    const pFin = par('a4f-par--financiamento');
    const lValor = mover(pFin, 'valor_captado');
    const selMoeda = controle(mover(pFin, 'moeda'));
    f3.appendChild(pFin);
    const simboloMoeda = lValor && lValor.querySelector('.fc-moeda-simbolo');
    if (selMoeda && !selMoeda.value && !opts.id) {
      selMoeda.value = 'BRL';
      selMoeda.dispatchEvent(new Event('change', { bubbles: true }));
    }

    const selStatus = segmentar(mover(f3, 'status'));
    if (selStatus && !selStatus.value && !opts.id) {
      selStatus.value = 'ativo';
      selStatus.dispatchEvent(new Event('change', { bubbles: true }));
    }

    const pDatas = par('a4f-par--datas3');
    const lIni = mover(pDatas, 'data_inicio');
    const lAss = mover(pDatas, 'data_assinatura');
    const lFim = mover(pDatas, 'data_fim');
    f3.appendChild(pDatas);
    const inpIni = controle(lIni);
    const inpAss = controle(lAss);
    const inpFim = controle(lFim);
    const dicaAno = lIni ? dica(lIni, '') : null;
    if (lFim) dica(lFim, tr('Em branco: sem prazo.'));
    const erroFim = document.createElement('span');
    erroFim.className = 'a4f-erro';
    erroFim.setAttribute('role', 'alert');
    erroFim.hidden = true;
    f3.appendChild(erroFim);

    // 4. Descrição, tema e termo
    const f4 = fam();
    mover(f4, 'descricao');
    const p4 = par('a4f-par--doc');
    mover(p4, 'tema_id');
    mover(p4, 'arquivo_id');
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
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar projeto');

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
      nome_projeto: inpNome,
      instituicao_id: selIes,
      ies_estrangeira_parceira: inpParceiro,
      pais_parceiro: selPais,
      fomento: selFomento,
      status: selStatus,
      data_inicio: inpIni,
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
      if (simboloMoeda && selMoeda) {
        const cod = String(selMoeda.value || 'BRL').toUpperCase();
        simboloMoeda.textContent = SIMBOLOS_MOEDA[cod] || cod;
      }
      const isoIni = isoDe(inpIni && inpIni.value) || isoDe(inpAss && inpAss.value);
      const isoFim = isoDe(inpFim && inpFim.value);
      if (dicaAno) {
        const ano = anoDe(inpIni && inpIni.value) || anoDe(inpAss && inpAss.value);
        dicaAno.textContent = ano ? tr('Entra em %{ano}.', { ano }) : '';
        dicaAno.hidden = !dicaAno.textContent;
      }
      const invertido = !!(isoIni && isoFim && isoFim < isoIni);
      erroFim.hidden = !invertido;
      erroFim.textContent = invertido ? tr('A data de término não pode ser anterior ao início.') : '';
      if (lFim) lFim.classList.toggle('a4f-invalido', invertido);

      const faltam = OBRIGATORIOS
        .filter(([campo]) => !String((refs[campo] && refs[campo].value) || '').trim())
        .map(([, rotulo]) => rotulo);
      if (invertido) {
        resumo.textContent = tr('Corrija as datas antes de salvar.');
        resumo.classList.add('a4f-resumo--falta');
      } else if (faltam.length) {
        resumo.textContent = tr('Faltam: %{itens}.', { itens: faltam.join(', ') });
        resumo.classList.add('a4f-resumo--falta');
      } else {
        resumo.textContent = '';
        resumo.classList.remove('a4f-resumo--falta');
      }
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    [selPpg, selPais, selIes].forEach((sel) => {
      if (sel && sel.tagName === 'SELECT') new MutationObserver(() => setTimeout(atualizar, 0)).observe(sel, { childList: true });
    });
    atualizar();
  }

  window.CGT_PROJETOS_A4 = { ajustar, derivar };
})();
