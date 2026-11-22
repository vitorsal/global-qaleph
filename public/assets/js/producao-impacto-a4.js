/* producao-impacto-a4.js — Produção de impacto na sociedade na folha A4.
 *
 * O formulário continua sendo montado pelo form-cadastro (definição em
 * dimensoes-taxonomia.js, envio para /api/impacto/{rede}/producoes). Aqui a
 * folha vira quatro famílias (a4-familias.css):
 *   identificação e classificação (título, tipo, ano) ·
 *   vínculo na rede (IES, tema, autores) ·
 *   parceiro não acadêmico envolvido (vínculo por ID + nome livre) ·
 *   impacto gerado e comprovante (PDF).
 */
(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const OPCIONAIS = [
    'ano',
    'autores',
    'parceiro_id',
    'nome_parceiro',
    'arquivo_id',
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

  function derivar(dados) {
    const out = {};
    if (!dados || !String(dados.parceiro_id || '').trim()) out.parceiro_id = null;
    if (!dados || !String(dados.nome_parceiro || '').trim()) out.nome_parceiro = null;
    if (!dados || !String(dados.autores || '').trim()) out.autores = null;
    if (dados && dados.ano !== undefined && dados.ano !== null && dados.ano !== '') {
      const n = parseInt(dados.ano, 10);
      out.ano = Number.isFinite(n) ? n : null;
    } else {
      out.ano = null;
    }
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('producao-impacto-a4')) return;
    opts = opts || {};
    const valores = opts.valores || {};
    form.classList.add('producao-impacto-a4', 'a4-familias');

    const ROTULO_TIPO_PARCEIRO = {
      EMPRESA: tr('Empresa'),
      GOVERNO: tr('Governo'),
      SOCIEDADE_CIVIL: tr('Sociedade civil'),
      POLO_INOVACAO: tr('Polo de inovação'),
      POLO_DESENVOLVIMENTO: tr('Polo de desenvolvimento'),
      TERCEIRO_SETOR: tr('Terceiro setor'),
      INSTITUICAO_CULTURAL: tr('Instituição cultural'),
    };

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Produção de impacto na sociedade');
    form.insertBefore(h1, form.firstChild);
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('select, input:not([type="hidden"]):not(.fc-data-picker), textarea');

    // ── Família 1: Identificação e classificação ────────────────────────────
    const f1 = fam();
    const inpTitulo = controle(mover(f1, 'titulo'));
    const p1 = par('a4f-par--rede');
    const selTipo = controle(mover(p1, 'tipo_producao'));
    const lAno = mover(p1, 'ano');
    const inpAno = controle(lAno);
    f1.appendChild(p1);

    // ── Família 2: Vínculo na rede ──────────────────────────────────────────
    const f2 = fam();
    const p2 = par('a4f-par--vinculo');
    const selIes = controle(mover(p2, 'instituicao_id'));
    const selTema = controle(mover(p2, 'tema_id'));
    f2.appendChild(p2);
    mover(f2, 'autores');

    // ── Família 3: Parceiro não acadêmico envolvido ─────────────────────────
    const f3 = fam();
    const lParc = mover(f3, 'parceiro_id');
    const selParc = controle(lParc);
    const dicaParc = lParc ? dica(lParc, '') : null;
    const inpNomeParc = controle(mover(f3, 'nome_parceiro'));

    // ── Família 4: Impacto gerado e comprovante ─────────────────────────────
    const f4 = fam();
    const txtImpacto = controle(mover(f4, 'impacto_gerado'));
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

    if (!opts.id && selTipo && !selTipo.value) {
      selTipo.value = 'tecnica';
    }

    // Carrega parceiros cadastrados na rede para popular parceiro_id
    const mapaParceiros = new Map();
    const rede = (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede())
      || (window.CGT && window.CGT.REDE)
      || new URLSearchParams(window.location.search).get('rede')
      || '';

    if (selParc && rede) {
      const token = localStorage.getItem('cgt_token');
      fetch('/api/impacto/' + encodeURIComponent(rede) + '/parceiros', {
        credentials: 'include',
        headers: token ? { Authorization: 'Bearer ' + token } : {},
      })
        .then((r) => (r.ok ? r.json() : []))
        .then((lista) => {
          const arr = (Array.isArray(lista) ? lista : [])
            .filter((p) => p && p.id && p.nome_entidade)
            .slice()
            .sort((a, b) => String(a.nome_entidade).localeCompare(String(b.nome_entidade), 'pt-BR'));
          const atual = selParc.value || valores.parceiro_id || '';
          selParc.innerHTML = '<option value="">' + tr('Selecione a parceria (opcional)…') + '</option>';
          arr.forEach((p) => {
            const idStr = String(p.id);
            mapaParceiros.set(idStr, p);
            const opt = document.createElement('option');
            opt.value = idStr;
            opt.textContent = p.nome_entidade + (p.instituicao_id ? ' — ' + p.instituicao_id : '');
            if (idStr === String(atual)) opt.selected = true;
            selParc.appendChild(opt);
          });
          if (atual && !mapaParceiros.has(String(atual))) {
            const opt = document.createElement('option');
            opt.value = String(atual);
            opt.textContent = valores.nome_parceiro || String(atual);
            opt.selected = true;
            selParc.appendChild(opt);
          }
          if (atual) selParc.value = String(atual);
          atualizar();
        })
        .catch(() => {});
    }

    if (selParc) {
      selParc.addEventListener('change', () => {
        const p = mapaParceiros.get(String(selParc.value || ''));
        if (p && inpNomeParc && !inpNomeParc.value.trim()) {
          inpNomeParc.value = p.nome_entidade || '';
        }
      });
    }

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar produção');

    function atualizar() {
      if (dicaParc) {
        const p = mapaParceiros.get(String((selParc && selParc.value) || ''));
        if (p) {
          const tipo = ROTULO_TIPO_PARCEIRO[String(p.tipo_entidade || '').toUpperCase()] || p.tipo_entidade || '';
          dicaParc.textContent = [p.instituicao_id, tipo, p.pais].filter(Boolean).join(' · ');
          dicaParc.hidden = false;
        } else {
          dicaParc.textContent = '';
          dicaParc.hidden = true;
        }
      }

      const anoTxt = String((inpAno && inpAno.value) || '').trim();
      const anoNum = anoTxt ? Number(anoTxt) : null;
      const anoInv = Boolean(anoTxt && (!Number.isInteger(anoNum) || anoNum < 2017 || anoNum > 2031));
      if (lAno) lAno.classList.toggle('a4f-invalido', anoInv);

      const faltam = [];
      const checar = (el, rotulo) => {
        if (!el || !String(el.value || '').trim()) faltam.push(rotulo);
      };
      checar(inpTitulo, tr('título'));
      checar(selTipo, tr('tipo de produção'));
      checar(selIes, tr('IES'));
      checar(selTema, tr('tema estratégico'));
      checar(txtImpacto, tr('impacto gerado'));
      if (anoInv) faltam.push(tr('ano entre 2017 e 2031'));

      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    [selIes, selTema].forEach((sel) => {
      if (sel && sel.tagName === 'SELECT') {
        new MutationObserver(() => setTimeout(atualizar, 0)).observe(sel, { childList: true });
      }
    });
    atualizar();
  }

  window.CGT_PRODUCAO_IMPACTO_A4 = { ajustar, derivar };
})();
