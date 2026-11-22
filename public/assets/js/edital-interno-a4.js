/* edital-interno-a4.js — Chamada interna de mobilidade (Edital 13/2025, item 16) na folha A4.
 *
 * O formulário continua sendo montado pelo form-cadastro (definição em
 * dimensoes-taxonomia.js, envio para /api/mobilidade/{rede}/editais-internos).
 * Aqui a folha vira quatro famílias (a4-familias.css):
 *   a chamada (número, IES emissora, título, fluxo segmentado, modalidade, vagas) ·
 *   cronograma e divulgação (publicação, resultado, link, PDF do edital, meios) ·
 *   critérios e recursos (mérito, inelegibilidade, prazos/decisão e Lei 15.124/2025) ·
 *   tema.
 */
(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const OPCIONAIS = [
    'data_publicacao',
    'data_resultado',
    'link',
    'arquivo_id',
    'meios_divulgacao',
    'prazo_recurso_dias',
    'data_limite_recurso',
    'qtd_recursos_interpostos',
    'data_resposta_recursos',
    'arquivo_decisao_recursos_id',
    'tema_id',
  ];

  const OBRIGATORIOS = [
    ['numero', tr('número do edital')],
    ['ies_emissora', tr('IES emissora')],
    ['titulo', tr('título da chamada')],
    ['tipo_fluxo', tr('sentido do fluxo')],
    ['publico_alvo', tr('modalidade')],
    ['vagas', tr('cotas / vagas')],
    ['criterios_merito', tr('critérios de mérito')],
    ['criterios_inelegibilidade', tr('critérios de inelegibilidade')],
    ['declaracao_lei_15124', tr('declaração da Lei nº 15.124/2025')],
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
    const out = {
      declaracao_lei_15124: Boolean(
        dados && (
          dados.declaracao_lei_15124 === true
          || dados.declaracao_lei_15124 === 'sim'
          || dados.declaracao_lei_15124 === 'true'
        )
      ),
    };
    const ano = anoDe(dados && dados.data_publicacao);
    if (ano) out.ano = ano;
    if (dados && (dados.qtd_recursos_interpostos === '' || dados.qtd_recursos_interpostos == null)) {
      out.qtd_recursos_interpostos = 0;
    }
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('edital-interno-a4')) return;
    opts = opts || {};
    form.classList.add('edital-interno-a4', 'a4-familias');

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Chamada interna de mobilidade');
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

    // 1. A chamada
    const f1 = fam();
    const p1a = par('a4f-par--vinculo');
    const inpNum = controle(mover(p1a, 'numero'));
    const selIes = controle(mover(p1a, 'ies_emissora'));
    f1.appendChild(p1a);

    const inpTitulo = controle(mover(f1, 'titulo'));
    const selFluxo = segmentar(mover(f1, 'tipo_fluxo'));

    const lMod = mover(f1, 'publico_alvo');
    const chkMod = lMod ? lMod.querySelector('.fc-check[data-campo="publico_alvo"]') : null;
    const lVagas = mover(f1, 'vagas');
    if (lVagas) lVagas.classList.add('a4f-campo-curto');
    const inpVagas = controle(lVagas);

    // 2. Cronograma e divulgação
    const f2 = fam();
    const p2a = par('a4f-par--vigencia');
    const lPub = mover(p2a, 'data_publicacao');
    const lRes = mover(p2a, 'data_resultado');
    f2.appendChild(p2a);
    const inpPub = controle(lPub);
    const inpRes = controle(lRes);
    const dicaAno = lPub ? dica(lPub, '') : null;

    const erroRes = document.createElement('span');
    erroRes.className = 'a4f-erro';
    erroRes.setAttribute('role', 'alert');
    erroRes.hidden = true;
    p2a.insertAdjacentElement('afterend', erroRes);

    const p2b = par('a4f-par--doc');
    mover(p2b, 'link');
    mover(p2b, 'arquivo_id');
    f2.appendChild(p2b);

    const lMeios = mover(f2, 'meios_divulgacao');
    if (lMeios) dica(lMeios, tr('Separe por vírgula (ex.: Portal da IES, Diário Oficial, redes sociais).'));

    // 3. Critérios e recursos (Edital 13/2025, item 16)
    const f3 = fam();
    const inpMerito = controle(mover(f3, 'criterios_merito'));
    const inpIneleg = controle(mover(f3, 'criterios_inelegibilidade'));

    const p3a = par('a4f-par--vinculo');
    mover(p3a, 'prazo_recurso_dias');
    const lLimRec = mover(p3a, 'data_limite_recurso');
    f3.appendChild(p3a);
    const inpLimRec = controle(lLimRec);

    const p3b = par('a4f-par--vinculo');
    mover(p3b, 'qtd_recursos_interpostos');
    const lRespRec = mover(p3b, 'data_resposta_recursos');
    f3.appendChild(p3b);
    const inpRespRec = controle(lRespRec);

    const erroRec = document.createElement('span');
    erroRec.className = 'a4f-erro';
    erroRec.setAttribute('role', 'alert');
    erroRec.hidden = true;
    p3b.insertAdjacentElement('afterend', erroRec);

    mover(f3, 'arquivo_decisao_recursos_id');

    const wLei = mover(f3, 'declaracao_lei_15124');
    const chkLei = wLei ? wLei.querySelector('input[type="checkbox"]') : null;
    if (wLei) {
      dica(wLei, tr('Exigência do item 16.2 do Edital 13/2025 e da Lei nº 15.124/2025.'));
    }

    // 4. Tema
    const f4 = fam();
    const lTema = mover(f4, 'tema_id');
    if (lTema) lTema.classList.add('a4f-campo-medio');
    Array.from(grade.children).forEach((resto) => {
      if (!resto.classList.contains('fc-secao-titulo')) f4.appendChild(resto);
    });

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
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar chamada');

    const refs = {
      numero: inpNum,
      ies_emissora: selIes,
      titulo: inpTitulo,
      tipo_fluxo: selFluxo,
      vagas: inpVagas,
      criterios_merito: inpMerito,
      criterios_inelegibilidade: inpIneleg,
      declaracao_lei_15124: chkLei,
    };

    function atualizar() {
      const isoPub = isoDe(inpPub && inpPub.value);
      const isoRes = isoDe(inpRes && inpRes.value);
      const resInv = !!(isoPub && isoRes && isoRes < isoPub);
      if (lRes) lRes.classList.toggle('a4f-invalido', resInv);
      erroRes.hidden = !resInv;
      erroRes.textContent = resInv ? tr('O resultado não pode ser anterior à publicação.') : '';

      if (dicaAno) {
        const ano = anoDe(inpPub && inpPub.value);
        dicaAno.textContent = ano ? tr('Entra em %{ano}.', { ano: ano }) : '';
        dicaAno.hidden = !dicaAno.textContent;
      }

      const isoLim = isoDe(inpLimRec && inpLimRec.value);
      const isoResp = isoDe(inpRespRec && inpRespRec.value);
      const limInv = !!(isoPub && isoLim && isoLim < isoPub);
      const respInv = !!(isoLim && isoResp && isoResp < isoLim);
      if (lLimRec) lLimRec.classList.toggle('a4f-invalido', limInv);
      if (lRespRec) lRespRec.classList.toggle('a4f-invalido', respInv);
      erroRec.hidden = !(limInv || respInv);
      erroRec.textContent = limInv
        ? tr('O prazo limite para recurso não pode ser anterior à publicação.')
        : (respInv ? tr('A resposta aos recursos não pode ser anterior ao prazo limite.') : '');

      const faltam = OBRIGATORIOS
        .filter(([campo]) => {
          if (campo === 'publico_alvo') {
            return !(chkMod && chkMod.querySelector('input[type="checkbox"]:checked'));
          }
          const el = refs[campo];
          if (!el) return false;
          if (el.type === 'checkbox') return !el.checked;
          return !String(el.value || '').trim();
        })
        .map(([, rotulo]) => rotulo);
      if (resInv || limInv || respInv) faltam.push(tr('datas válidas'));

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

  window.CGT_EDITAL_INTERNO_A4 = { ajustar, derivar };
})();
