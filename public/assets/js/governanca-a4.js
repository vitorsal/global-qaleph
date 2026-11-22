/* governanca-a4.js — Plano de Governança da Rede na folha A4.
 *
 * O formulário continua sendo montado pelo form-cadastro (catálogo
 * plano_governanca_rede em cadastro-campos.js, upload e envio para
 * /api/governanca/{rede}/plano). Aqui a folha vira três famílias
 * (a4-familias.css):
 *   instâncias, recursos e contrapartidas · estratégias transversais ·
 *   vigência e formalização (ano e PDF assinado).
 */
(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const ROTULOS = {
    organograma_deliberativo: tr('Organograma deliberativo e atribuições'),
    politica_distribuicao_recursos: tr('Política de distribuição equitativa de recursos'),
    contrapartidas_institucionais: tr('Contrapartidas institucionais da rede'),
    diretrizes_inclusao_assimetrias: tr('Diretrizes de inclusão e redução de assimetrias'),
    plano_comunicacao_difusao: tr('Plano de comunicação e difusão científica'),
    gestao_riscos_mitigacao: tr('Gestão de riscos, controle e mitigação'),
    ano_vigencia: tr('Ano de vigência'),
    arquivo_id: tr('Plano de governança assinado (PDF)'),
  };

  const DICAS = {
    organograma_deliberativo: tr('Consolida as responsabilidades do Comitê Gestor, Comitê Administrativo, Coordenadores de Temas Estratégicos e justificativa da composição da Rede.'),
    politica_distribuicao_recursos: tr('Regras e critérios transparentes de rateio de recursos e bolsas entre as IES e os Temas Estratégicos.'),
    contrapartidas_institucionais: tr('Compromissos institucionais e aportes das IES consorciadas (Compromissos I a V do Edital).'),
    diretrizes_inclusao_assimetrias: tr('Ações afirmativas, inclusão, compartilhamento e estratégias de superação de assimetrias regionais.'),
    plano_comunicacao_difusao: tr('Estratégias de divulgação científica e comunicação institucional em português e língua estrangeira.'),
    gestao_riscos_mitigacao: tr('Mecanismos de controle, monitoramento de metas e planos de contingência e mitigação de riscos.'),
  };

  const ITENS_RESUMO = [
    ['organograma_deliberativo', tr('organograma e atribuições')],
    ['politica_distribuicao_recursos', tr('distribuição de recursos')],
    ['contrapartidas_institucionais', tr('contrapartidas')],
    ['diretrizes_inclusao_assimetrias', tr('inclusão e assimetrias')],
    ['plano_comunicacao_difusao', tr('comunicação e difusão')],
    ['gestao_riscos_mitigacao', tr('gestão de riscos')],
    ['ano_vigencia', tr('ano de vigência')],
    ['arquivo_id', tr('PDF assinado')],
  ];

  function campoDe(form, nome) {
    return form.querySelector('.fc-grade [data-campo="' + nome + '"]');
  }

  function trocarRotulo(el, texto) {
    const rot = el && el.querySelector('.fc-rot');
    if (!rot) return;
    const sufixo = rot.querySelector('.fc-rot-sufixo');
    rot.textContent = texto;
    if (sufixo) rot.appendChild(sufixo);
  }

  function dica(pai, texto, classe) {
    const sm = document.createElement('small');
    sm.className = 'a4f-dica' + (classe ? ' ' + classe : '');
    sm.textContent = texto;
    pai.appendChild(sm);
    return sm;
  }

  function temConteudoInicial(valores) {
    if (!valores || typeof valores !== 'object') return false;
    return ITENS_RESUMO.some(([nome]) => {
      const v = valores[nome];
      return v != null && String(v).trim() !== '';
    });
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('governanca-a4')) return;
    opts = opts || {};
    form.classList.add('governanca-a4', 'a4-familias');
    form.noValidate = true;

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Plano de Governança da Rede');
    form.insertBefore(h1, form.firstChild);

    Object.keys(ROTULOS).forEach((n) => trocarRotulo(campoDe(form, n), ROTULOS[n]));
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    // Dicas por extenso abaixo do rótulo (no lugar do ícone "?").
    Object.keys(DICAS).forEach((n) => {
      const l = campoDe(form, n);
      const rot = l && l.querySelector('.fc-rot');
      if (rot) {
        const sm = document.createElement('small');
        sm.className = 'a4f-dica';
        sm.textContent = DICAS[n];
        rot.insertAdjacentElement('afterend', sm);
      }
    });

    // ── Famílias ──────────────────────────────────────────────
    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('textarea, input:not([type="hidden"])');

    // 1. Instâncias, recursos e contrapartidas
    const f1 = fam();
    const taOrg = controle(mover(f1, 'organograma_deliberativo'));
    const taPol = controle(mover(f1, 'politica_distribuicao_recursos'));
    const taCon = controle(mover(f1, 'contrapartidas_institucionais'));

    // 2. Estratégias transversais
    const f2 = fam();
    const taDir = controle(mover(f2, 'diretrizes_inclusao_assimetrias'));
    const taCom = controle(mover(f2, 'plano_comunicacao_difusao'));
    const taRis = controle(mover(f2, 'gestao_riscos_mitigacao'));

    // 3. Vigência e formalização
    const f3 = fam();
    const p3 = par('a4f-par--gov-formalizacao');
    const lAno = mover(p3, 'ano_vigencia');
    const lArq = mover(p3, 'arquivo_id');
    f3.appendChild(p3);

    const inpAno = controle(lAno);
    if (inpAno && !inpAno.placeholder) inpAno.placeholder = tr('Ex.: 2025');
    const erroAno = document.createElement('span');
    erroAno.className = 'a4f-erro';
    erroAno.setAttribute('role', 'alert');
    erroAno.hidden = true;
    f3.appendChild(erroAno);
    if (lArq) dica(lArq, tr('Documento oficial assinado do Plano de Governança.'));
    const inpArq = lArq && lArq.querySelector('input[type="file"]');

    Array.from(grade.children).forEach((resto) => {
      if (!resto.classList.contains('fc-secao-titulo')) f3.appendChild(resto);
    });
    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3].forEach((f) => grade.appendChild(f));

    // Pé da folha: progresso/pendências e ação do botão.
    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);

    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = temConteudoInicial(opts.valores) ? tr('Salvar alterações') : tr('Salvar plano');

    const camposTexto = {
      organograma_deliberativo: taOrg,
      politica_distribuicao_recursos: taPol,
      contrapartidas_institucionais: taCon,
      diretrizes_inclusao_assimetrias: taDir,
      plano_comunicacao_difusao: taCom,
      gestao_riscos_mitigacao: taRis,
    };

    function anoValido(raw) {
      if (!raw) return true;
      const n = Number(raw);
      return Number.isInteger(n) && n >= 2020 && n <= 2040;
    }

    function atualizar() {
      const anoRaw = String((inpAno && inpAno.value) || '').trim();
      const anoOk = anoValido(anoRaw);
      erroAno.hidden = anoOk;
      erroAno.textContent = anoOk ? '' : tr('Informe um ano de vigência inteiro entre 2020 e 2040.');
      if (lAno) lAno.classList.toggle('a4f-invalido', !anoOk);

      const temNovoArq = !!(inpArq && inpArq.files && inpArq.files.length > 0);
      const temArq = temNovoArq || !!opts.temArquivo;

      const faltam = ITENS_RESUMO.filter(([nome]) => {
        if (nome === 'arquivo_id') return !temArq;
        if (nome === 'ano_vigencia') return !anoRaw;
        const el = camposTexto[nome];
        return !String((el && el.value) || '').trim();
      }).map(([, rot]) => rot);

      if (!anoOk && faltam.indexOf(tr('ano de vigência')) < 0) faltam.push(tr('ano de vigência'));

      if (faltam.length) {
        resumo.textContent = faltam.length === 1
          ? tr('Falta 1 item: %{itens}.', { itens: faltam.join(', ') })
          : tr('Faltam %{n} itens: %{itens}.', { n: faltam.length, itens: faltam.join(', ') });
        resumo.classList.add('a4f-resumo--falta');
      } else {
        resumo.textContent = tr('Todos os 8 itens do plano preenchidos.');
        resumo.classList.remove('a4f-resumo--falta');
      }
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    atualizar();
  }

  window.CGT_GOVERNANCA_A4 = { ajustar };
})();
