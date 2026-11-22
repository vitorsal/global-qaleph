/* afastamento-a4.js — Afastamento / Concessão de mobilidade na folha A4.
 *
 * O formulário continua sendo montado pelo form-cadastro (definição em
 * dimensoes-taxonomia.js, envio para /api/mobilidade/{rede}/bolsas). Aqui a
 * folha vira quatro famílias (a4-familias.css):
 *   pessoa e vínculo (nome, categoria, IES, PPG opcional) ·
 *   mobilidade, modalidade e país (fluxo e formato segmentados, modalidades
 *   filtradas pelo fluxo, país de destino/origem com leitura região/BRICS, acordo) ·
 *   duração, vigência e situação (meses ou dias conforme a modalidade, datas,
 *   situação e fonte de recurso) ·
 *   tema e comprovante.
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

  const MODALIDADES_POR_FLUXO = {
    OUT: [
      'DOUTORADO_SANDUICHE_EXTERIOR',
      'PROFESSOR_VISITANTE_SENIOR',
      'PROFESSOR_VISITANTE_JUNIOR',
      'CAPACITACAO_CURTA_DURACAO',
      'DOUTORADO_SANDUICHE',
      'PROFESSOR_VISITANTE_OUT',
      'CAPACITACAO_CURTA',
    ],
    IN: [
      'PROFESSOR_VISITANTE_BRASIL',
      'JOVEM_TALENTO_BRASIL',
      'POS_DOUTORADO_BRASIL',
      'DOUTORADO_SANDUICHE_BRASIL',
      'PROFESSOR_VISITANTE_IN',
      'JOVEM_TALENTO',
      'POS_DOC_IN',
    ],
  };

  const REGRAS_DURACAO = {
    DOUTORADO_SANDUICHE_EXTERIOR: { unidade: 'meses', min: 4, max: 9, dica: tr('Entre 4 e 9 meses.') },
    DOUTORADO_SANDUICHE: { unidade: 'meses', min: 4, max: 9, dica: tr('Entre 4 e 9 meses.') },
    PROFESSOR_VISITANTE_SENIOR: { unidade: 'meses', min: 2, max: 10, dica: tr('Entre 2 e 10 meses.') },
    PROFESSOR_VISITANTE_JUNIOR: { unidade: 'meses', min: 2, max: 10, dica: tr('Entre 2 e 10 meses.') },
    PROFESSOR_VISITANTE_OUT: { unidade: 'meses', min: 2, max: 10, dica: tr('Entre 2 e 10 meses.') },
    CAPACITACAO_CURTA_DURACAO: { unidade: 'dias', min: 15, max: 90, dica: tr('Entre 15 e 90 dias.') },
    CAPACITACAO_CURTA: { unidade: 'dias', min: 15, max: 90, dica: tr('Entre 15 e 90 dias.') },
    PROFESSOR_VISITANTE_BRASIL: { unidade: 'meses', min: 0.5, max: 12, dica: tr('De 0,5 a 12 meses.') },
    PROFESSOR_VISITANTE_IN: { unidade: 'meses', min: 0.5, max: 12, dica: tr('De 0,5 a 12 meses.') },
    JOVEM_TALENTO_BRASIL: { unidade: 'meses', min: 6, max: 12, dica: tr('Entre 6 e 12 meses.') },
    JOVEM_TALENTO: { unidade: 'meses', min: 6, max: 12, dica: tr('Entre 6 e 12 meses.') },
    POS_DOUTORADO_BRASIL: { unidade: 'meses', min: 6, max: 12, dica: tr('Entre 6 e 12 meses.') },
    POS_DOC_IN: { unidade: 'meses', min: 6, max: 12, dica: tr('Entre 6 e 12 meses.') },
    DOUTORADO_SANDUICHE_BRASIL: { unidade: 'meses', min: 6, max: 10, dica: tr('Entre 6 e 10 meses.') },
  };

  const OPCIONAIS = ['ppg_id', 'data_fim', 'tema_id', 'arquivo_id'];

  let estado = null; // { form, fluxo, usaDias }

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
    const fluxo = String((dados && dados.tipo_fluxo) || (estado && estado.fluxo) || 'OUT').trim().toUpperCase();
    const mod = String((dados && dados.modalidade) || '').trim().toUpperCase();
    const regra = REGRAS_DURACAO[mod];
    const usaDias = !!(regra && regra.unidade === 'dias');

    out.com_acordo = Boolean(
      dados && (dados.com_acordo === true || dados.com_acordo === 'true' || dados.com_acordo === 'sim')
    );

    if (fluxo === 'IN') {
      out.pais_destino = null;
    } else {
      out.pais_origem = null;
    }

    if (usaDias) {
      out.duracao_meses = null;
      const d = dados && dados.duracao_dias !== '' && dados.duracao_dias != null
        ? parseInt(dados.duracao_dias, 10)
        : null;
      out.duracao_dias = Number.isFinite(d) ? d : null;
    } else {
      out.duracao_dias = null;
      const m = dados && dados.duracao_meses !== '' && dados.duracao_meses != null
        ? Number(String(dados.duracao_meses).replace(',', '.'))
        : null;
      out.duracao_meses = Number.isFinite(m) ? m : null;
    }

    const ano = anoDe(dados && dados.data_inicio);
    out.ano = ano && ano >= 2026 && ano <= 2030 ? ano : null;

    if (!dados || !dados.ppg_id) out.ppg_id = null;
    if (!dados || !dados.tema_id) out.tema_id = null;
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('afastamento-a4')) return;
    opts = opts || {};
    form.classList.add('afastamento-a4', 'a4-familias');

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Afastamento / Concessão');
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

    // 1. Pessoa e vínculo
    const f1 = fam();
    const inpBen = controle(mover(f1, 'beneficiario_nome'));
    const p1 = par('a4f-par--vinculo');
    const selCat = controle(mover(p1, 'categoria_beneficiario'));
    const selIes = controle(mover(p1, 'instituicao_id'));
    f1.appendChild(p1);
    const lPpg = mover(f1, 'ppg_id');
    if (lPpg) lPpg.classList.add('a4f-campo-medio');

    // 2. Mobilidade, modalidade e país
    const f2 = fam();
    const p2a = par('a4f-par--vinculo');
    const selFluxo = segmentar(mover(p2a, 'tipo_fluxo'));
    const selFormato = segmentar(mover(p2a, 'formato'));
    f2.appendChild(p2a);

    const lMod = mover(f2, 'modalidade');
    const selMod = controle(lMod);
    const opcoesMod = selMod
      ? Array.from(selMod.options).map((o) => ({ value: o.value, text: o.textContent }))
      : [];

    const lDest = mover(f2, 'pais_destino');
    const selDest = controle(lDest);
    const dicaDest = lDest ? dica(lDest, '') : null;
    if (lDest) lDest.classList.add('a4f-campo-medio');

    const lOrig = mover(f2, 'pais_origem');
    const selOrig = controle(lOrig);
    const dicaOrig = lOrig ? dica(lOrig, '') : null;
    if (lOrig) lOrig.classList.add('a4f-campo-medio');

    const lAcordo = mover(f2, 'com_acordo');
    segmentar(lAcordo);

    // 3. Duração, vigência e situação
    const f3 = fam();
    const lDurMeses = mover(f3, 'duracao_meses');
    const inpMeses = controle(lDurMeses);
    if (lDurMeses) lDurMeses.classList.add('a4f-campo-curto');
    const dicaMeses = lDurMeses ? dica(lDurMeses, '') : null;

    const lDurDias = mover(f3, 'duracao_dias');
    const inpDias = controle(lDurDias);
    if (lDurDias) lDurDias.classList.add('a4f-campo-curto');
    const dicaDias = lDurDias ? dica(lDurDias, '') : null;

    const erroDur = document.createElement('span');
    erroDur.className = 'a4f-erro';
    erroDur.setAttribute('role', 'alert');
    erroDur.hidden = true;
    f3.appendChild(erroDur);

    const p3a = par('a4f-par--vigencia');
    const lIni = mover(p3a, 'data_inicio');
    const lFim = mover(p3a, 'data_fim');
    f3.appendChild(p3a);
    const inpIni = controle(lIni);
    const inpFim = controle(lFim);
    const dicaAno = lIni ? dica(lIni, '') : null;

    const erroDatas = document.createElement('span');
    erroDatas.className = 'a4f-erro';
    erroDatas.setAttribute('role', 'alert');
    erroDatas.hidden = true;
    p3a.insertAdjacentElement('afterend', erroDatas);

    const p3b = par('a4f-par--vinculo');
    const selStatus = controle(mover(p3b, 'status'));
    const selFonte = controle(mover(p3b, 'fonte_recurso'));
    f3.appendChild(p3b);

    // 4. Tema e comprovante
    const f4 = fam();
    const p4 = par('a4f-par--doc');
    mover(p4, 'tema_id');
    mover(p4, 'arquivo_id');
    f4.appendChild(p4);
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

    let paises = null;
    if (window.CGT_LISTAS && typeof window.CGT_LISTAS.paises === 'function') {
      Promise.resolve(window.CGT_LISTAS.paises()).then((l) => {
        paises = Array.isArray(l) ? l : null;
        atualizar();
      }).catch(() => {});
    }

    function leituraPais(nome) {
      if (!nome || !paises) return '';
      const k = semAcento(nome);
      const p = paises.filter((x) => semAcento(x.nome) === k || semAcento(x.nome_en) === k)[0];
      if (!p) return '';
      const reg = REGIOES[String(p.regiao || '').toUpperCase()] || '';
      return [reg, p.brics ? 'BRICS' : tr('fora do BRICS')].filter(Boolean).join(' · ');
    }

    function filtrarModalidades(fluxo) {
      if (!selMod || !opcoesMod.length) return;
      const permitidas = MODALIDADES_POR_FLUXO[fluxo] || MODALIDADES_POR_FLUXO.OUT;
      const atual = selMod.value;
      const filtradas = opcoesMod.filter((o) => !o.value || permitidas.includes(o.value));
      const chaveNova = filtradas.map((o) => o.value).join('|');
      if (selMod.dataset.filtroChave !== chaveNova) {
        selMod.dataset.filtroChave = chaveNova;
        selMod.innerHTML = '';
        filtradas.forEach((o) => {
          const opt = document.createElement('option');
          opt.value = o.value;
          opt.textContent = o.text;
          selMod.appendChild(opt);
        });
      }
      if (atual && permitidas.includes(atual)) {
        selMod.value = atual;
      } else {
        const primeira = filtradas.find((o) => o.value);
        selMod.value = primeira ? primeira.value : '';
      }
    }

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Registrar afastamento');

    estado = { form: form, fluxo: 'OUT', usaDias: false };

    function atualizar() {
      const fluxo = String((selFluxo && selFluxo.value) || 'OUT').trim().toUpperCase();
      estado.fluxo = fluxo === 'IN' ? 'IN' : 'OUT';
      filtrarModalidades(estado.fluxo);

      const isIn = estado.fluxo === 'IN';
      if (lDest) lDest.hidden = isIn;
      if (lOrig) lOrig.hidden = !isIn;
      if (selDest) selDest.required = !isIn;
      if (selOrig) selOrig.required = isIn;

      if (dicaDest) {
        dicaDest.textContent = !isIn ? leituraPais(selDest && selDest.value) : '';
        dicaDest.hidden = !dicaDest.textContent;
      }
      if (dicaOrig) {
        dicaOrig.textContent = isIn ? leituraPais(selOrig && selOrig.value) : '';
        dicaOrig.hidden = !dicaOrig.textContent;
      }

      const mod = String((selMod && selMod.value) || '').trim().toUpperCase();
      const regra = REGRAS_DURACAO[mod] || { unidade: 'meses', min: 0.5, max: 12, dica: '' };
      const usaDias = regra.unidade === 'dias';
      estado.usaDias = usaDias;

      if (lDurMeses) lDurMeses.hidden = usaDias;
      if (lDurDias) lDurDias.hidden = !usaDias;
      if (inpMeses) {
        inpMeses.required = !usaDias;
        inpMeses.min = String(usaDias ? 0.5 : regra.min);
        inpMeses.max = String(usaDias ? 12 : regra.max);
      }
      if (inpDias) {
        inpDias.required = usaDias;
        inpDias.min = String(regra.min);
        inpDias.max = String(regra.max);
      }
      if (dicaMeses) {
        dicaMeses.textContent = !usaDias ? regra.dica : '';
        dicaMeses.hidden = !dicaMeses.textContent;
      }
      if (dicaDias) {
        dicaDias.textContent = usaDias ? regra.dica : '';
        dicaDias.hidden = !dicaDias.textContent;
      }

      let durInv = false;
      let msgDur = '';
      if (usaDias) {
        const raw = inpDias && String(inpDias.value || '').trim();
        if (raw !== '') {
          const val = Number(raw);
          if (!Number.isFinite(val) || val < regra.min || val > regra.max) {
            durInv = true;
            msgDur = tr('Para esta modalidade, a duração deve estar entre %{min} e %{max} dias.', { min: regra.min, max: regra.max });
          }
        }
        if (lDurDias) lDurDias.classList.toggle('a4f-invalido', durInv);
        if (lDurMeses) lDurMeses.classList.remove('a4f-invalido');
      } else {
        const raw = inpMeses && String(inpMeses.value || '').trim();
        if (raw !== '') {
          const val = Number(raw.replace(',', '.'));
          if (!Number.isFinite(val) || val < regra.min || val > regra.max) {
            durInv = true;
            msgDur = tr('Para esta modalidade, a duração deve estar entre %{min} e %{max} meses.', { min: regra.min, max: regra.max });
          }
        }
        if (lDurMeses) lDurMeses.classList.toggle('a4f-invalido', durInv);
        if (lDurDias) lDurDias.classList.remove('a4f-invalido');
      }
      erroDur.hidden = !durInv;
      erroDur.textContent = msgDur;

      const isoIni = isoDe(inpIni && inpIni.value);
      const isoFim = isoDe(inpFim && inpFim.value);
      const datasInv = !!(isoIni && isoFim && isoFim < isoIni);
      if (lFim) lFim.classList.toggle('a4f-invalido', datasInv);
      erroDatas.hidden = !datasInv;
      erroDatas.textContent = datasInv ? tr('A data de fim não pode ser anterior à data de início.') : '';

      if (dicaAno) {
        const ano = anoDe(inpIni && inpIni.value);
        dicaAno.textContent = ano && ano >= 2026 && ano <= 2030 ? tr('Entra em %{ano}.', { ano: ano }) : '';
        dicaAno.hidden = !dicaAno.textContent;
      }

      const faltam = [];
      const checar = (el, rotulo) => {
        if (!el || !String(el.value || '').trim()) faltam.push(rotulo);
      };
      checar(inpBen, tr('beneficiário'));
      checar(selCat, tr('categoria'));
      checar(selIes, tr('IES'));
      checar(selFluxo, tr('sentido do fluxo'));
      checar(selFormato, tr('formato'));
      checar(selMod, tr('modalidade'));
      if (isIn) checar(selOrig, tr('país de origem'));
      else checar(selDest, tr('país de destino'));
      if (usaDias) checar(inpDias, tr('duração (dias)'));
      else checar(inpMeses, tr('duração (meses)'));
      if (durInv) faltam.push(tr('duração válida'));
      checar(inpIni, tr('data de início'));
      if (datasInv) faltam.push(tr('datas válidas'));
      checar(selStatus, tr('situação'));
      checar(selFonte, tr('fonte de recurso'));

      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    [selIes, selDest, selOrig].forEach((sel) => {
      if (sel && sel.tagName === 'SELECT') {
        new MutationObserver(() => setTimeout(atualizar, 0)).observe(sel, { childList: true });
      }
    });
    atualizar();
  }

  window.CGT_AFASTAMENTO_A4 = { ajustar, derivar };
})();
