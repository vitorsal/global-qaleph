/* bancas-a4.js — Banca com participação internacional na folha A4.
 *
 * O formulário continua sendo montado pelo form-cadastro (definição em
 * dimensoes-taxonomia.js, envio para /api/cooperacao/{rede}/bancas). Aqui a
 * folha vira quatro famílias (a4-familias.css):
 *   a defesa (programa, nível, trabalho, discente) · o membro estrangeiro ·
 *   data e formato · tema e ata.
 * A instituição da rede vem do programa escolhido (a lista de PPGs já diz a
 * IES) e vai no envio; o painel de Cooperação filtra bancas por IES.
 */
(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const REGIOES = {
    AFRICA: tr('África'),
    AMERICA_NORTE: tr('América do Norte'),
    AMERICA_LATINA_CARIBE: tr('América Latina e Caribe'),
    AMERICA_SUL: tr('América Latina e Caribe'),
    ASIA: tr('Ásia'),
    EUROPA: tr('Europa'),
    OCEANIA: tr('Oceania'),
  };

  const OPCIONAIS = ['tema_id', 'arquivo_id'];

  // O form-cadastro troca "Presencial"/"Remota" pelo vocabulário de eventos
  // ("Presencial no Campus", "Remota / EAD"); aqui vale o da banca.
  const ROTULO_FORMATO = {
    'Presencial': tr('Presencial'),
    'Remota / Videoconferência': tr('Remota'),
    'Híbrida': tr('Híbrida'),
  };

  let formAtual = null;

  function campoDe(form, nome) {
    return form.querySelector('.fc-grade [data-campo="' + nome + '"]');
  }

  function semAcento(v) {
    return String(v == null ? '' : v).normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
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

  // Envio: IES da rede pelo programa; ano pela data da defesa.
  function derivar(dados) {
    const out = {};
    const p = formAtual && lerPpg(formAtual.elements.ppg_id);
    if (p && p.ies) out.instituicao_id = p.ies;
    const ano = anoDe(dados.data_defesa);
    if (ano) out.ano = ano;
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('bancas-a4')) return;
    opts = opts || {};
    formAtual = form;
    form.classList.add('bancas-a4', 'a4-familias');

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Banca internacional');
    form.insertBefore(h1, form.firstChild);
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    // ── Famílias ──────────────────────────────────────────────
    // mover() tira o campo da grade e o põe num container ainda fora do form;
    // até tudo voltar para a grade, form.elements não o enxerga. Os controles
    // são pegos pela referência que mover() devolve.
    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('select, input:not([type="hidden"]):not(.fc-data-picker), textarea');
    const segmentar = (l) => {
      const sel = l && l.querySelector('select');
      if (sel && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
      return sel;
    };

    // 1. A defesa
    const f1 = fam();
    const p1 = par('a4f-par--programa');
    const lPpg = mover(p1, 'ppg_id');
    segmentar(mover(p1, 'nivel'));
    f1.appendChild(p1);
    const selPpg = controle(lPpg);
    const dicaPpg = lPpg ? dica(lPpg, '') : null;
    mover(f1, 'titulo_trabalho');
    mover(f1, 'discente_nome');

    // 2. O membro estrangeiro
    const f2 = fam();
    mover(f2, 'membro_estrangeiro_nome');
    const selPart = segmentar(mover(f2, 'tipo_participacao'));
    // Participação é obrigatória; um cadastro novo começa no padrão da API.
    if (selPart && !selPart.value && !opts.id) {
      selPart.value = 'examinador_externo';
      selPart.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const p2 = par('a4f-par--membro');
    mover(p2, 'ies_estrangeira');
    const lPais = mover(p2, 'pais_estrangeiro');
    f2.appendChild(p2);
    const selPais = controle(lPais);
    const dicaPais = lPais ? dica(lPais, '') : null;

    // 3. Data e formato
    const f3 = fam();
    const p3 = par('a4f-par--defesa');
    const lData = mover(p3, 'data_defesa');
    const lFormato = mover(p3, 'formato');
    const selFormato = lFormato && lFormato.querySelector('select');
    if (selFormato) Array.from(selFormato.options).forEach((o) => { if (ROTULO_FORMATO[o.value]) o.textContent = ROTULO_FORMATO[o.value]; });
    segmentar(lFormato);
    f3.appendChild(p3);
    const inpData = controle(lData);
    const dicaAno = lData ? dica(lData, '') : null;

    // 4. Tema e ata
    const f4 = fam();
    const p4 = par('a4f-par--doc');
    mover(p4, 'tema_id');
    mover(p4, 'arquivo_id');
    f4.appendChild(p4);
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

    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar banca');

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

    function atualizar() {
      if (dicaPpg) {
        const p = lerPpg(selPpg);
        dicaPpg.textContent = p ? p.ies + (p.nota ? ' · ' + tr('nota %{nota}', { nota: p.nota }) : '') : '';
        dicaPpg.hidden = !dicaPpg.textContent;
      }
      if (dicaPais) {
        dicaPais.textContent = leituraPais(selPais && selPais.value);
        dicaPais.hidden = !dicaPais.textContent;
      }
      if (dicaAno) {
        const ano = anoDe(inpData && inpData.value);
        dicaAno.textContent = ano ? tr('Entra em %{ano}.', { ano: ano }) : '';
        dicaAno.hidden = !dicaAno.textContent;
      }
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    // Programa e país recebem as opções (e o valor gravado) depois, sem "change".
    [selPpg, selPais].forEach((sel) => {
      if (sel && sel.tagName === 'SELECT') new MutationObserver(() => setTimeout(atualizar, 0)).observe(sel, { childList: true });
    });
    atualizar();
  }

  window.CGT_BANCAS_A4 = { ajustar, derivar };
})();
