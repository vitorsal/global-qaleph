/* convenios-a4.js — Acordo de cooperação na folha A4.
 *
 * O formulário continua sendo montado pelo form-cadastro (definição em
 * dimensoes-taxonomia.js, envio para /api/cooperacao/{rede}/acordos). Aqui a
 * folha vira quatro famílias (a4-familias.css):
 *   quem e com quem · tipo de vínculo, finalidade e abrangência ·
 *   situação e vigência · objeto, tema e documento.
 * Regras de tela:
 *   - Início: data ou só o ano (os acordos importados da proposta têm só o ano);
 *   - Cotutela (pelo tipo de vínculo ou pela finalidade) abre programa,
 *     modalidade e discentes; abrangência "Um PPG" abre só o programa;
 *   - País mostra região e BRICS, que a API deriva dele.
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

  const OPCIONAIS = ['data_fim', 'descricao', 'tema_id', 'arquivo_id'];

  let estado = null; // { form, modoInicio, cotutela, comPpg }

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

  // Envio: início pela data ou pelo ano; campos que não se aplicam vão vazios
  // (na edição, isso também limpa o que estava gravado).
  function derivar(dados) {
    if (!estado) return {};
    const out = {};
    if (estado.modoInicio === 'ano') {
      const inp = estado.form.elements.ano;
      out.data_inicio = null;
      out.ano = inp && inp.value ? Number(inp.value) : null;
    } else {
      out.ano = anoDe(dados.data_inicio);
    }
    if (!estado.cotutela) {
      out.tipo_titulacao = null;
      out.qtd_alunos_beneficiados = null;
    }
    if (!estado.comPpg) out.ppg_id = null;
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('convenios-a4')) return;
    opts = opts || {};
    const valores = opts.valores || {};
    form.classList.add('convenios-a4', 'a4-familias');
    estado = {
      form,
      modoInicio: valores.data_inicio ? 'data' : (valores.ano ? 'ano' : 'data'),
      cotutela: false,
      comPpg: false,
    };

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Acordo de cooperação');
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

    // 1. Quem e com quem
    const f1 = fam();
    const p1 = par('a4f-par--quem');
    mover(p1, 'instituicao_id');
    mover(p1, 'nome_parceiro');
    f1.appendChild(p1);
    const lPais = mover(f1, 'pais');
    const selPais = controle(lPais);
    const dicaPais = lPais ? dica(lPais, '') : null;
    if (lPais) lPais.classList.add('a4f-campo-medio');
    mover(f1, 'is_parceiro_nao_academico');

    // 2. Tipo de vínculo, finalidade, abrangência (+ programa e cotutela)
    const f2 = fam();
    const p2 = par('a4f-par--vinculo');
    const selInstr = controle(mover(p2, 'instrumento'));
    const selFin = controle(mover(p2, 'finalidade'));
    f2.appendChild(p2);
    const selNivel = segmentar(mover(f2, 'nivel_abrangencia'));
    if (selNivel && !selNivel.value) { selNivel.value = 'institucional'; selNivel.dispatchEvent(new Event('change', { bubbles: true })); }
    const sub = document.createElement('div');
    sub.className = 'a4f-sub';
    const selPpg = controle(mover(sub, 'ppg_id'));
    const pCot = par('a4f-par--cotutela');
    const selTit = segmentar(mover(pCot, 'tipo_titulacao'));
    const inpQtd = controle(mover(pCot, 'qtd_alunos_beneficiados'));
    sub.appendChild(pCot);
    f2.appendChild(sub);

    // 3. Situação e vigência
    const f3 = fam();
    segmentar(mover(f3, 'status'));
    const p3 = par('a4f-par--vigencia');
    const caixaInicio = document.createElement('div');
    caixaInicio.className = 'a4f-inicio';
    const lData = mover(caixaInicio, 'data_inicio');
    const lAno = mover(caixaInicio, 'ano');
    const trocar = document.createElement('button');
    trocar.type = 'button';
    trocar.className = 'a4f-link a4f-dica';
    caixaInicio.appendChild(trocar);
    p3.appendChild(caixaInicio);
    const lFim = mover(p3, 'data_fim');
    if (lFim) dica(lFim, tr('Em branco: sem prazo.'));
    f3.appendChild(p3);
    const inpData = controle(lData);
    const inpAno = controle(lAno);

    // 4. Objeto, tema e documento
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

    // "Todos os temas" no lugar do placeholder (a lista é recarregada depois).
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

    trocar.addEventListener('click', () => {
      estado.modoInicio = estado.modoInicio === 'ano' ? 'data' : 'ano';
      // Ao passar para o ano, aproveita o ano da data já digitada.
      if (estado.modoInicio === 'ano' && inpAno && !inpAno.value) {
        const a = anoDe(inpData && inpData.value);
        if (a) inpAno.value = String(a);
      }
      atualizar();
      const alvo = estado.modoInicio === 'ano' ? inpAno : inpData;
      if (alvo) alvo.focus();
    });

    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar acordo');

    // Região e BRICS a partir do país (mesma lista da derivação no envio).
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
      estado.cotutela = (selInstr && selInstr.value === 'COTUTELA_DUPLA')
        || (selFin && selFin.value === 'COTUTELA_DUPLA_TITULACAO');
      estado.comPpg = estado.cotutela || (selNivel && selNivel.value === 'ppg');
      sub.hidden = !estado.comPpg;
      pCot.hidden = !estado.cotutela;
      if (selPpg) selPpg.required = estado.comPpg;
      if (selTit) selTit.required = estado.cotutela;
      if (inpQtd) inpQtd.required = estado.cotutela;

      const porAno = estado.modoInicio === 'ano';
      if (lData) lData.hidden = porAno;
      if (lAno) lAno.hidden = !porAno;
      if (inpData) inpData.required = !porAno;
      if (inpAno) inpAno.required = porAno;
      trocar.textContent = porAno ? tr('Informar a data') : tr('Só sei o ano');

      if (dicaPais) {
        dicaPais.textContent = leituraPais(selPais && selPais.value);
        dicaPais.hidden = !dicaPais.textContent;
      }
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    // A lista de países (e o valor gravado) chega depois de montada, sem "change".
    if (selPais && selPais.tagName === 'SELECT') new MutationObserver(() => setTimeout(atualizar, 0)).observe(selPais, { childList: true });
    atualizar();
  }

  window.CGT_CONVENIOS_A4 = { ajustar, derivar };
})();
