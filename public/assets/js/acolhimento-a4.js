/* acolhimento-a4.js — Ação de acolhimento institucional em casa (IaH) na folha A4.
 *
 * O formulário continua sendo montado pelo form-cadastro (definição em
 * dimensoes-taxonomia.js, envio para /api/casa/{rede}/acolhimento).
 * Aqui a folha vira três famílias (a4-familias.css):
 *   a ação (título, eixo segmentado, instituição) ·
 *   funcionamento e alcance (datas, periodicidade, atendidos, unidade responsável, países) ·
 *   descrição, tema e comprovante.
 */
(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const EIXO_DESC = {
    ALJ: tr('Alojamento ou moradia para estudantes e pesquisadores estrangeiros.'),
    AUX: tr('Apoio financeiro, bolsas complementares ou auxílio material.'),
    PSI: tr('Apoio psicossocial, integração e acompanhamento na instituição.'),
    PLE: tr('Ensino de Português como Língua Estrangeira / Adicional.'),
    VAM: tr('Visitas técnicas, recepção e orientação migratória / regularização.'),
  };

  const EIXO_CURTO = {
    ALJ: tr('Moradia'),
    AUX: tr('Auxílio'),
    PSI: tr('Psicossocial'),
    PLE: tr('Português'),
    VAM: tr('Migração'),
    'Moradia (ALJ)': tr('Moradia'),
    'Auxílio (AUX)': tr('Auxílio'),
    'Psicossocial (PSI)': tr('Psicossocial'),
    'Português (PLE)': tr('Português'),
    'Migração (VAM)': tr('Migração'),
  };

  const OPCIONAIS = [
    'data_fim',
    'periodicidade',
    'atendidos',
    'equipe_responsavel',
    'paises_representados',
    'descricao',
    'tema_id',
    'arquivo_id',
  ];

  const OBRIGATORIOS = [
    ['titulo', tr('título')],
    ['tipo', tr('eixo')],
    ['instituicao_id', tr('instituição')],
    ['data_inicio', tr('data de início')],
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
    const out = {};
    const ano = anoDe(dados && dados.data_inicio);
    if (ano) out.ano = ano;
    if (dados && dados.instituicao_id) out.ies = dados.instituicao_id;
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('acolhimento-a4')) return;
    opts = opts || {};
    form.classList.add('acolhimento-a4', 'a4-familias');

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Ação de acolhimento');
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

    // 1. A ação
    const f1 = fam();
    const inpTitulo = controle(mover(f1, 'titulo'));
    const lTipo = mover(f1, 'tipo');
    const selTipoRaw = lTipo && lTipo.querySelector('select');
    if (selTipoRaw) {
      Array.from(selTipoRaw.options).forEach((o) => {
        const curto = EIXO_CURTO[o.value] || EIXO_CURTO[o.textContent];
        if (curto) o.textContent = curto;
      });
    }
    const selTipo = segmentar(lTipo);
    const dicaEixo = lTipo ? dica(lTipo, '') : null;

    const lIes = mover(f1, 'instituicao_id');
    if (lIes) lIes.classList.add('a4f-campo-medio');
    const selIes = controle(lIes);

    // 2. Funcionamento e alcance
    const f2 = fam();
    const p2a = par('a4f-par--vigencia');
    const lIni = mover(p2a, 'data_inicio');
    const lFim = mover(p2a, 'data_fim');
    f2.appendChild(p2a);
    const inpIni = controle(lIni);
    const inpFim = controle(lFim);
    const dicaIni = lIni ? dica(lIni, '') : null;
    if (lFim) dica(lFim, tr('Em branco se for contínua.'));

    const erroFim = document.createElement('span');
    erroFim.className = 'a4f-erro';
    erroFim.setAttribute('role', 'alert');
    erroFim.hidden = true;
    p2a.insertAdjacentElement('afterend', erroFim);

    const p2b = par('a4f-par--vinculo');
    mover(p2b, 'periodicidade');
    const lAtend = mover(p2b, 'atendidos');
    f2.appendChild(p2b);
    if (lAtend) dica(lAtend, tr('Quantas pessoas a ação alcançou.'));

    const p2c = par('a4f-par--vinculo');
    mover(p2c, 'equipe_responsavel');
    const lPaises = mover(p2c, 'paises_representados');
    f2.appendChild(p2c);
    if (lPaises) dica(lPaises, tr('Separe por vírgula.'));

    // 3. Descrição, tema e comprovante
    const f3 = fam();
    mover(f3, 'descricao');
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
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar ação');

    const refs = {
      titulo: inpTitulo,
      tipo: selTipo,
      instituicao_id: selIes,
      data_inicio: inpIni,
    };

    function atualizar() {
      if (dicaEixo) {
        const txt = selTipo && selTipo.value ? (EIXO_DESC[selTipo.value] || '') : '';
        dicaEixo.textContent = txt;
        dicaEixo.hidden = !txt;
      }

      const isoIni = isoDe(inpIni && inpIni.value);
      const isoFim = isoDe(inpFim && inpFim.value);
      const invertido = !!(isoIni && isoFim && isoFim < isoIni);
      if (lFim) lFim.classList.toggle('a4f-invalido', invertido);
      erroFim.hidden = !invertido;
      erroFim.textContent = invertido ? tr('O término não pode ser anterior ao início.') : '';

      if (dicaIni) {
        const ano = anoDe(inpIni && inpIni.value);
        let msg = '';
        if (ano) {
          if (ano >= 2026) msg = tr('Entra em %{ano} · vigência do edital.', { ano: ano });
          else if (ano >= 2017 && ano <= 2024) msg = tr('Entra em %{ano} · período histórico (2017–2024).', { ano: ano });
          else msg = tr('Entra em %{ano}.', { ano: ano });
        }
        dicaIni.textContent = msg;
        dicaIni.hidden = !msg;
      }

      const faltam = OBRIGATORIOS
        .filter(([campo]) => !String((refs[campo] && refs[campo].value) || '').trim())
        .map(([, rotulo]) => rotulo);
      if (invertido) faltam.push(tr('datas válidas'));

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

  window.CGT_ACOLHIMENTO_A4 = { ajustar, derivar };
})();
