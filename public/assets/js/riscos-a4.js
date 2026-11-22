/* riscos-a4.js — Risco institucional na folha A4.
 *
 * O formulário continua sendo montado pelo form-cadastro (catálogo, upload,
 * validação e envio). Aqui a folha é reorganizada em famílias separadas por
 * linhas finas (estilo de a4-familias.css): o risco · classificação (com o
 * nível calculado ao vivo, mesma regra do quadro de riscos do painel de
 * Governança) · escopo (IES/tema/ano) · mitigação (situação e instância
 * responsável segmentadas, "Outra" com campo de texto).
 */
(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const RESPONSAVEIS = [
    { valor: 'comite_gestor', label: 'Comitê Gestor', nomes: ['comite gestor'] },
    { valor: 'comite_administrativo', label: 'Comitê Administrativo', nomes: ['comite administrativo'] },
    { valor: 'coordenacao_tema', label: 'Coordenação de Tema', nomes: ['coordenacao de tema', 'coordenador de tema', 'coordenacao tema'] },
  ];

  // Campos sem a marca "opcional": os exigidos pela API (titulo, categoria,
  // probabilidade, impacto, responsavel, status, mitigacao).
  // "Qual instância" (responsavel__outra) é exigida quando aparece (Outra).
  const SEM_MARCA = ['titulo', 'categoria', 'probabilidade', 'impacto', 'status', 'responsavel', 'responsavel__outra', 'mitigacao'];

  const NIVEL_P = { baixa: 0, media: 1, alta: 2 };
  const NIVEL_I = { baixo: 0, medio: 1, alto: 2 };

  function semAcento(v) {
    return String(v == null ? '' : v).normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
  }

  // Mesma regra do quadro de riscos do painel de Governança (governanca-dashboard.js).
  function nivel(prob, imp) {
    const p = NIVEL_P[prob];
    const i = NIVEL_I[imp];
    if (p == null || i == null) return null;
    const soma = p + i;
    return soma === 4 ? 3 : (soma >= 3 ? 2 : (soma >= 2 ? 1 : 0));
  }

  // Valor gravado (livre) → código do segmentado, ou "outra" quando não bate
  // com nenhuma das três instâncias fixas.
  function codigoResponsavel(v) {
    const s = semAcento(v);
    if (!s) return '';
    const achado = RESPONSAVEIS.filter((r) => r.nomes.indexOf(s) >= 0)[0];
    return achado ? achado.valor : 'outra';
  }

  // O texto livre a restaurar no sub-campo "Outra" (vazio se bateu com uma das fixas).
  function textoResponsavel(v) {
    const s = semAcento(v);
    const bateu = RESPONSAVEIS.some((r) => r.nomes.indexOf(s) >= 0);
    return bateu ? '' : String(v == null ? '' : v).trim();
  }

  function labelDe(form, nome) {
    return form.querySelector('.fc-grade label[data-campo="' + nome + '"]');
  }

  function trocarRotulo(label, texto) {
    const rot = label && label.querySelector('.fc-rot');
    if (!rot) return;
    const sufixo = rot.querySelector('.fc-rot-sufixo');
    rot.textContent = texto;
    if (sufixo) rot.appendChild(sufixo);
  }

  let formAtual = null;

  // Envio: código fixo → grava o nome por extenso (como os registros atuais);
  // "outra" → grava o texto digitado no sub-campo.
  function derivar(dados) {
    const achado = RESPONSAVEIS.filter((r) => r.valor === dados.responsavel)[0];
    if (achado) return { responsavel: achado.label };
    if (dados.responsavel === 'outra') {
      const inp = formAtual && formAtual.querySelector('input[data-a4f-nome="responsavel"]');
      return { responsavel: inp ? inp.value.trim() : '' };
    }
    return {};
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('riscos-a4')) return;
    opts = opts || {};
    formAtual = form;
    form.classList.add('riscos-a4', 'a4-familias');

    const ROTULOS = {
      titulo: tr('Descrição do risco'),
      categoria: tr('Categoria'),
      probabilidade: tr('Probabilidade'),
      impacto: tr('Impacto'),
      instituicao_id: tr('IES'),
      tema_id: tr('Tema'),
      ano_referencia: tr('Ano'),
      status: tr('Situação'),
      responsavel: tr('Instância responsável'),
      mitigacao: tr('Ação de mitigação'),
      prazo_mitigacao: tr('Prazo da mitigação'),
      evidencia_arquivo_id: tr('Evidência'),
    };

    const NIVEL_MSG = [
      tr('<strong>Nível baixo.</strong> Entra no quadro de riscos do painel de Governança.'),
      tr('<strong>Nível médio.</strong> Entra no quadro de riscos do painel de Governança.'),
      tr('<strong>Nível alto.</strong> Enquanto não for mitigado, aparece em destaque no painel de Governança.'),
      tr('<strong>Nível crítico.</strong> Enquanto não for mitigado, aparece em destaque no painel de Governança.'),
    ];

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Risco institucional');
    form.insertBefore(h1, form.firstChild);

    Object.keys(ROTULOS).forEach((n) => trocarRotulo(labelDe(form, n), ROTULOS[n]));
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    // "Toda a rede" / "Todos os temas" no lugar do placeholder genérico.
    const selIes = form.elements.instituicao_id;
    const txtTodaRede = tr('Toda a rede');
    const textoIes = () => {
      const o = selIes && selIes.options && selIes.options[0];
      if (o && !o.value && o.textContent !== txtTodaRede) o.textContent = txtTodaRede;
    };
    if (selIes && selIes.tagName === 'SELECT') { textoIes(); new MutationObserver(textoIes).observe(selIes, { childList: true }); }
    const selTema = form.elements.tema_id;
    const txtTodosTemas = tr('Todos os temas');
    const textoTema = () => {
      const o = selTema && selTema.options && selTema.options[0];
      if (o && !o.value && o.textContent !== txtTodosTemas) o.textContent = txtTodosTemas;
    };
    if (selTema && selTema.tagName === 'SELECT') { textoTema(); new MutationObserver(textoTema).observe(selTema, { childList: true }); }

    // ── Famílias ──────────────────────────────────────────────
    // mover() desloca o <label> (com seu controle) para dentro de um container
    // ainda não anexado ao form; nesse intervalo "form.elements" não o
    // encontra. Por isso cada select que precisa virar segmentado é pego pela
    // referência que mover() devolve (l.querySelector('select')), nunca por
    // form.elements, até tudo ser reanexado à grade no fim da função.
    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const mover = (destino, nome) => { const l = labelDe(form, nome); if (l) destino.appendChild(l); return l; };

    // 1. O risco
    const f1 = fam();
    mover(f1, 'titulo');
    mover(f1, 'categoria');

    // 2. Classificação, com o nível calculado ao vivo.
    const f2 = fam();
    const par2 = document.createElement('div');
    par2.className = 'a4f-par a4f-par--classificacao';
    const lProb = mover(par2, 'probabilidade');
    const lImp = mover(par2, 'impacto');
    f2.appendChild(par2);
    const selProb = lProb && lProb.querySelector('select');
    const selImp = lImp && lImp.querySelector('select');
    if (selProb && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(selProb);
    if (selImp && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(selImp);
    const nivelBox = document.createElement('div');
    nivelBox.className = 'a4f-aviso';
    nivelBox.hidden = true;
    f2.appendChild(nivelBox);

    // 3. Escopo: IES, tema, ano (todos opcionais; vazio = toda a rede/todos os temas).
    const f3 = fam();
    const par3 = document.createElement('div');
    par3.className = 'a4f-par a4f-par--escopo';
    mover(par3, 'instituicao_id');
    mover(par3, 'tema_id');
    mover(par3, 'ano_referencia');
    f3.appendChild(par3);

    // 4. Mitigação e controle: situação e instância segmentadas, "Outra" com campo.
    const f4 = fam();
    const lStatus = mover(f4, 'status');
    const selStatus = lStatus && lStatus.querySelector('select');
    if (selStatus && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(selStatus);

    const lResp = mover(f4, 'responsavel');
    const selResp = lResp && lResp.querySelector('select');
    if (selResp && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(selResp);
    const subResp = document.createElement('div');
    subResp.className = 'a4f-sub';
    subResp.hidden = true;
    const lOutra = document.createElement('label');
    lOutra.className = 'a4f-nome';
    lOutra.dataset.campo = 'responsavel__outra';
    lOutra.innerHTML = '<span class="fc-rot"></span><input type="text" autocomplete="off">';
    lOutra.querySelector('.fc-rot').textContent = tr('Qual instância');
    const inpOutra = lOutra.querySelector('input');
    inpOutra.placeholder = tr('Ex.: Pró-reitoria de pós-graduação da UFG');
    inpOutra.dataset.a4fNome = 'responsavel';
    inpOutra.value = (opts.valores && opts.valores.responsavel_texto) || '';
    subResp.appendChild(lOutra);
    if (lResp) lResp.insertAdjacentElement('afterend', subResp);

    mover(f4, 'mitigacao');
    const par4 = document.createElement('div');
    par4.className = 'a4f-par a4f-par--mitigacaodoc';
    mover(par4, 'prazo_mitigacao');
    mover(par4, 'evidencia_arquivo_id');
    f4.appendChild(par4);

    Array.from(grade.children).forEach((resto) => { if (!resto.classList.contains('fc-secao-titulo')) f4.appendChild(resto); });
    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3, f4].forEach((f) => grade.appendChild(f));

    form.querySelectorAll('.fc-grade label[data-campo]').forEach((l) => {
      const n = l.dataset.campo;
      if (SEM_MARCA.indexOf(n) < 0) l.classList.add('a4f-opcional');
    });

    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar risco');

    function atualizar() {
      if (selResp) {
        const outra = selResp.value === 'outra';
        subResp.hidden = !outra;
        inpOutra.required = outra;
      }

      const n = nivel(selProb && selProb.value, selImp && selImp.value);
      if (n == null) {
        nivelBox.hidden = true;
      } else {
        nivelBox.hidden = false;
        nivelBox.innerHTML = NIVEL_MSG[n];
      }
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    atualizar();
  }

  window.CGT_RISCOS_A4 = { ajustar, derivar, codigoResponsavel, textoResponsavel };
})();
