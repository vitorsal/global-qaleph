/* gov-ies-a4.js — Infraestrutura institucional da IES na folha A4.
 *
 * O formulário continua sendo montado pelo form-cadastro (catálogo, upload,
 * validação e envio). Aqui a folha é reorganizada em famílias separadas por
 * linhas finas (estilo de a4-familias.css), cada documento fica junto do item
 * que comprova e a unidade de RI / centro linguístico ganham estado + nome:
 *   - "Sim"/"Próprio" com nome grava o nome (como a proposta importou e o
 *     painel de Governança mostra); sem nome, grava "sim";
 *   - "Em inclusão", "Parceria externa" e "Não" gravam o estado.
 */
(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const escHtml = (s) => (window.CGT_I18N && window.CGT_I18N.esc
    ? window.CGT_I18N.esc(s)
    : String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));

  const ESTADOS = ['sim', 'nao', 'em_inclusao', 'parceria_externa'];

  // Textos gravados pela proposta → códigos da lista (mesmo mapa do painel).
  const RECURSO_POR_TEXTO = {
    'escritorio de internacionalizacao': 'escritorio_ri',
    'laboratorio de linguas': 'laboratorio_linguas',
    'centro de apoio a estrangeiros': 'centro_apoio',
    'centro de acolhimento de estrangeiros': 'centro_apoio',
    'collaborative online international learning (coil)': 'coil',
    'plataformas e ferramentas para intercambio': 'plataformas',
    'repositorios e acesso a base de dados internacionais': 'repositorios',
    'programas de mobilidade internacional ofertados pela ies/ip': 'prog_mobilidade',
    'programas de apoio a delegacoes internacionais': 'delegacoes',
    'atividades de imersao cultural': 'imersao',
    'materiais de boas-vindas e instrucionais para estrangeiros': 'boas_vindas',
  };
  const CODIGOS = ['escritorio_ri', 'laboratorio_linguas', 'centro_apoio', 'coil', 'plataformas',
    'repositorios', 'prog_mobilidade', 'delegacoes', 'imersao', 'boas_vindas'];

  const ROTULOS = {
    ies: tr('Instituição'),
    ano: tr('Ano'),
    unidade_ri: tr('Unidade de relações internacionais no organograma'),
    centro_linguistico: tr('Centro de capacitação linguística'),
    recursos: tr('Recursos e infraestrutura disponíveis'),
    recursos_descricao: tr('Descrição dos recursos'),
    unidade_ri_arquivo_id: tr('Organograma ou ato de criação'),
    centro_linguistico_arquivo_id: tr('Ato de criação ou termo'),
    recursos_arquivo_id: tr('Comprovante ou regulamento'),
    ppgs_nota_5: tr('Nota 5'),
    ppgs_nota_6: tr('Nota 6'),
    ppgs_nota_7: tr('Nota 7'),
    observacoes: tr('Observações'),
  };
  const EXIGIDOS = ['ies', 'ano', 'unidade_ri', 'centro_linguistico'];
  // Campos sem a marca "opcional": exigidos ou "um ou outro" (recursos/descrição).
  const SEM_MARCA = EXIGIDOS.concat(['recursos']);

  const ESTRUTURAS = [
    { campo: 'unidade_ri', arquivo: 'unidade_ri_arquivo_id', nome: tr('Nome da unidade'), ph: tr('Ex.: Secretaria de Relações Internacionais (SRI)') },
    { campo: 'centro_linguistico', arquivo: 'centro_linguistico_arquivo_id', nome: tr('Nome do centro'), ph: tr('Ex.: Centro de Línguas (CL)') },
  ];

  let formAtual = null;

  function semAcento(v) {
    return String(v == null ? '' : v).normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
  }

  // Valor gravado → estado conhecido, ou o nome como está.
  function estadoOuNome(v) {
    const t = String(v == null ? '' : v).trim();
    const s = semAcento(t);
    if (!s) return '';
    if (s === 'n' || s === 'nao possui') return 'nao';
    return ESTADOS.indexOf(s) >= 0 ? s : t;
  }

  function codigosRecursos(lista) {
    const out = [];
    (lista || []).forEach((r) => {
      const s = semAcento(r);
      const c = CODIGOS.indexOf(s) >= 0 ? s : RECURSO_POR_TEXTO[s];
      if (c && out.indexOf(c) < 0) out.push(c);
    });
    return out;
  }

  function nomeDe(form, campo) {
    const el = form && form.querySelector('input[data-a4f-nome="' + campo + '"]');
    return el ? el.value.trim() : '';
  }

  // Envio: com "Sim" e nome, grava o nome no lugar de "sim".
  function derivar(dados) {
    const out = {};
    ESTRUTURAS.forEach((e) => {
      if (dados && dados[e.campo] === 'sim') {
        const nome = nomeDe(formAtual, e.campo);
        if (nome) out[e.campo] = nome;
      }
    });
    return out;
  }

  function labelDe(form, nome) {
    return form.querySelector('.fc-grade [data-campo="' + nome + '"]');
  }

  function trocarRotulo(label, texto) {
    const rot = label && label.querySelector('.fc-rot');
    if (!rot) return;
    const sufixo = rot.querySelector('.fc-rot-sufixo');
    rot.textContent = texto;
    if (sufixo) rot.appendChild(sufixo);
  }

  function dica(pai, texto) {
    const sm = document.createElement('small');
    sm.className = 'a4f-dica';
    sm.textContent = texto;
    pai.appendChild(sm);
    return sm;
  }

  function disparar(el, tipo) { if (el) el.dispatchEvent(new Event(tipo || 'change', { bubbles: true })); }

  async function registros(rede) {
    try {
      const token = localStorage.getItem('cgt_token');
      const r = await fetch('/api/diagnostico/' + encodeURIComponent(rede) + '/governanca', {
        headers: token ? { Authorization: 'Bearer ' + token } : {},
      });
      const lista = r.ok ? await r.json() : [];
      return Array.isArray(lista) ? lista : [];
    } catch (_) {
      return [];
    }
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('gov-ies-a4')) return;
    opts = opts || {};
    formAtual = form;
    form.classList.add('gov-ies-a4', 'a4-familias');

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Infraestrutura institucional');
    form.insertBefore(h1, form.firstChild);

    Object.keys(ROTULOS).forEach((n) => trocarRotulo(labelDe(form, n), ROTULOS[n]));
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());
    const semTxt = form.querySelector('[data-campo="sem_recursos"] .fc-checkbox-unico span');
    if (semTxt) semTxt.textContent = tr('A instituição não possui nenhum destes recursos');

    const selIes = form.elements.ies;
    const textoIes = () => {
      const o = selIes && selIes.options && selIes.options[0];
      const phIes = tr('Selecione a instituição…');
      if (o && !o.value && o.textContent !== phIes) o.textContent = phIes;
    };
    if (selIes && selIes.tagName === 'SELECT') { textoIes(); new MutationObserver(textoIes).observe(selIes, { childList: true }); }
    const selAno = form.elements.ano;
    if (selAno && selAno.options && selAno.options[0] && !selAno.options[0].value) selAno.options[0].textContent = tr('Ano…');

    // ── Famílias ──────────────────────────────────────────────
    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const mover = (destino, nome) => { const l = labelDe(form, nome); if (l) destino.appendChild(l); return l; };

    // 1. Instituição e ano
    const f1 = fam();
    const par = document.createElement('div');
    par.className = 'a4f-par a4f-par--ies';
    mover(par, 'ies'); mover(par, 'ano');
    f1.appendChild(par);
    const dicaAno = document.createElement('small');
    dicaAno.className = 'a4f-dica a4f-dica--par';
    f1.appendChild(dicaAno);
    const aviso = document.createElement('div');
    aviso.className = 'a4f-aviso';
    aviso.hidden = true;
    f1.appendChild(aviso);

    // 2 e 3. Unidade de RI e centro linguístico: estado + (nome e documento)
    const subs = {};
    const familiasEstr = ESTRUTURAS.map((e) => {
      const f = fam();
      const l = mover(f, e.campo);
      const sub = document.createElement('div');
      sub.className = 'a4f-sub';
      const lNome = document.createElement('label');
      lNome.className = 'a4f-nome';
      lNome.dataset.campo = e.campo + '__nome';
      lNome.innerHTML = '<span class="fc-rot"></span><input type="text" autocomplete="off">';
      lNome.querySelector('.fc-rot').textContent = e.nome;
      const inp = lNome.querySelector('input');
      inp.dataset.a4fNome = e.campo;
      inp.placeholder = e.ph;
      sub.appendChild(lNome);
      mover(sub, e.arquivo);
      f.appendChild(sub);
      subs[e.campo] = sub;
      // Estado + nome a partir do valor gravado (o select só conhece os estados).
      // Pelo rótulo: a família ainda não está no form, então form.elements não a vê.
      const sel = l && l.querySelector('select');
      const bruto = opts.valores ? estadoOuNome(opts.valores[e.campo]) : '';
      if (sel && bruto) {
        if (ESTADOS.indexOf(bruto) >= 0) sel.value = bruto;
        else { sel.value = 'sim'; inp.value = bruto; }
      }
      if (sel && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
      return f;
    });

    // 4. Recursos
    const f4 = fam();
    mover(f4, 'recursos'); mover(f4, 'sem_recursos'); mover(f4, 'recursos_descricao'); mover(f4, 'recursos_arquivo_id');
    const lDesc = labelDe(form, 'recursos_descricao');
    const taDesc = lDesc && lDesc.querySelector('textarea');
    if (taDesc && !taDesc.placeholder) taDesc.placeholder = tr('O que existe, onde fica, quem atende.');
    if (taDesc) taDesc.placeholder = tr('O que existe, onde fica, quem atende.');

    // 5. PPGs por nota
    const f5 = fam();
    const grupo = document.createElement('div');
    grupo.className = 'a4f-grupo a4f-opcional';
    const grupoRot = document.createElement('span');
    grupoRot.className = 'a4f-grupo-rot';
    grupoRot.textContent = tr('PPGs da instituição por nota CAPES');
    const grupoNum3 = document.createElement('div');
    grupoNum3.className = 'a4f-num3';
    grupo.appendChild(grupoRot);
    grupo.appendChild(grupoNum3);
    ['ppgs_nota_5', 'ppgs_nota_6', 'ppgs_nota_7'].forEach((n) => mover(grupoNum3, n));
    const totalPpg = dica(grupo, '');
    f5.appendChild(grupo);

    // 6. Observações (e o que o catálogo vier a acrescentar)
    const f6 = fam();
    mover(f6, 'observacoes');
    Array.from(grade.children).forEach((resto) => { if (!resto.classList.contains('fc-secao-titulo')) f6.appendChild(resto); });

    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1].concat(familiasEstr, [f4, f5, f6]).forEach((f) => grade.appendChild(f));

    form.querySelectorAll('.fc-grade label[data-campo]').forEach((l) => {
      const n = l.dataset.campo;
      if (SEM_MARCA.indexOf(n) < 0 && !/^ppgs_nota_/.test(n)) l.classList.add('a4f-opcional');
    });

    // Pé da folha
    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Salvar');

    // Registros existentes: mesma IES + ano abre o registro; ano novo pode
    // começar com os dados do ano anterior (preenche a folha, não grava nada).
    let lista = [];
    if (!opts.id && opts.rede) registros(opts.rede).then((l) => { lista = l; atualizar(); });

    function preencher(rec) {
      ESTRUTURAS.forEach((e) => {
        const sel = form.elements[e.campo];
        const v = estadoOuNome(rec[e.campo]);
        const inp = form.querySelector('input[data-a4f-nome="' + e.campo + '"]');
        if (!sel) return;
        if (ESTADOS.indexOf(v) >= 0) { sel.value = v; if (inp) inp.value = ''; }
        else if (v) { sel.value = 'sim'; if (inp) inp.value = v; }
        disparar(sel);
      });
      const cods = codigosRecursos(rec.recursos);
      form.querySelectorAll('.fc-check[data-campo="recursos"] input[type="checkbox"]').forEach((c) => {
        c.checked = cods.indexOf(c.value) >= 0; disparar(c);
      });
      const sem = form.elements.sem_recursos;
      if (sem) { sem.checked = !!rec.sem_recursos; disparar(sem); }
      ['recursos_descricao', 'ppgs_nota_5', 'ppgs_nota_6', 'ppgs_nota_7', 'observacoes'].forEach((n) => {
        const el = form.elements[n];
        if (el) { el.value = rec[n] == null ? '' : rec[n]; disparar(el, 'input'); }
      });
      atualizar();
    }

    function atualizar() {
      ESTRUTURAS.forEach((e) => {
        const sel = form.elements[e.campo];
        if (subs[e.campo]) subs[e.campo].hidden = !(sel && sel.value === 'sim');
      });

      const ano = Number(selAno && selAno.value) || 0;
      dicaAno.textContent = !ano ? '' : (ano <= 2025 ? tr('%{ano} entra no diagnóstico.', { ano: ano }) : tr('%{ano} entra no acompanhamento.', { ano: ano }));
      dicaAno.hidden = !dicaAno.textContent;

      const ies = selIes ? selIes.value : '';
      let bloqueia = false;
      aviso.hidden = true;
      aviso.innerHTML = '';
      if (!opts.id && ies && ano && lista.length) {
        const daIes = lista.filter((r) => String(r.ies) === ies);
        const mesmo = daIes.find((r) => Number(r.ano) === ano);
        const anterior = daIes.filter((r) => Number(r.ano) < ano).sort((a, b) => b.ano - a.ano)[0];
        if (mesmo) {
          bloqueia = true;
          const url = new URL(location.href);
          url.searchParams.set('id', mesmo.id);
          aviso.innerHTML = tr(
            '<strong>A %{ies} já tem %{ano}.</strong> <a class="a4f-link" href="%{href}">Abrir esse registro</a> para alterar.',
            { ies: escHtml(ies), ano: ano, href: escHtml(url.pathname + url.search) }
          );
          aviso.hidden = false;
        } else if (anterior) {
          aviso.innerHTML = tr(
            '<strong>A %{ies} já tem %{ano}.</strong> <button type="button" class="a4f-link">Começar com os dados de %{ano}</button> e ajustar o que mudou.',
            { ies: escHtml(ies), ano: anterior.ano }
          );
          aviso.querySelector('button').addEventListener('click', () => preencher(anterior));
          aviso.hidden = false;
        }
      }

      const n = ['ppgs_nota_5', 'ppgs_nota_6', 'ppgs_nota_7'].map((k) => Number(form.elements[k] && form.elements[k].value) || 0);
      const total = n.reduce((a, b) => a + b, 0);
      totalPpg.textContent = total === 0
        ? tr('todos os da instituição, não só os vinculados à rede.')
        : (total === 1
          ? tr('%{total} PPG nota 5 a 7 · todos os da instituição, não só os vinculados à rede.', { total: total })
          : tr('%{total} PPGs nota 5 a 7 · todos os da instituição, não só os vinculados à rede.', { total: total }));

      if (btn) btn.disabled = bloqueia;
      resumo.textContent = bloqueia ? tr('Esse ano já tem registro: abra-o para alterar.') : '';
      resumo.classList.toggle('a4f-resumo--falta', bloqueia);
    }

    // Envio: "Não"/"Em inclusão" não levam o PDF escolhido antes.
    form.addEventListener('submit', () => {
      ESTRUTURAS.forEach((e) => {
        const sel = form.elements[e.campo];
        if (sel && sel.value !== 'sim') {
          const arq = subs[e.campo] && subs[e.campo].querySelector('input[type="file"]');
          if (arq) arq.value = '';
        }
      });
    }, true);

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    atualizar();
  }

  window.CGT_GOV_IES_A4 = { ajustar, derivar, estadoOuNome, codigosRecursos };
})();
