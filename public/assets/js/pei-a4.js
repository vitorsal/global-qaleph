/* pei-a4.js — Plano Estratégico de Internacionalização (PEI / PDI) na folha A4.
 *
 * O formulário continua sendo montado pelo form-cadastro (catálogo, máscaras,
 * upload, validação e envio). Aqui só se reorganiza a folha: campos agrupados em
 * famílias separadas por linhas finas, rótulos em frase, situação como controle
 * segmentado que decide o resto (publicado exige tudo, em elaboração deixa
 * opcional, não possui esconde) e o pé da folha dizendo o que falta.
 */
(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const PUBLICADOS = ['Publicado e integrado ao PDI', 'Publicado (aguardando integração ao PDI)'];
  const NAO_POSSUI = 'Não possui';

  // Famílias, na ordem da folha. Cada item: nome do campo ou um par de campos.
  const FAMILIAS = [
    ['ies', 'status'],
    [['ato_normativo', 'data_envio']],
    [['ano_inicio', 'ano_fim']],
    ['arquivo', 'link_publico'],
    ['eixos', 'metas_resumo'],
  ];

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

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

  function dica(label, texto, classe) {
    const sm = document.createElement('small');
    sm.className = 'a4f-dica' + (classe ? ' ' + classe : '');
    sm.textContent = texto;
    label.appendChild(sm);
    return sm;
  }

  function valor(form, nome) {
    // Grupos de checkbox (ex.: eixos) não têm name: o form-cadastro lê pelo data-campo.
    const grupo = form.querySelector('.fc-check[data-campo="' + nome + '"]');
    if (grupo) return Array.from(grupo.querySelectorAll('input[type="checkbox"]:checked')).map((i) => i.value);
    const el = form.elements[nome];
    if (!el) return '';
    if (typeof el.length === 'number' && !el.tagName) {
      return Array.from(el).filter((i) => i.checked).map((i) => i.value);
    }
    return String(el.value || '').trim();
  }

  async function iesComPlano(rede) {
    try {
      const token = localStorage.getItem('cgt_token');
      const r = await fetch('/api/planejamento/' + encodeURIComponent(rede) + '/pei', {
        headers: token ? { Authorization: 'Bearer ' + token } : {},
      });
      const lista = r.ok ? await r.json() : [];
      return new Set((Array.isArray(lista) ? lista : []).map((p) => String(p.ies || '')));
    } catch (_) {
      return new Set();
    }
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('pei-a4')) return;
    opts = opts || {};
    form.classList.add('pei-a4', 'a4-familias');

    const ROTULOS = {
      ies: tr('Instituição'),
      status: tr('Situação do plano'),
      ato_normativo: tr('Ato normativo'),
      data_envio: tr('Data de aprovação'),
      ano_inicio: tr('Início'),
      ano_fim: tr('Término'),
      arquivo: tr('PDF do plano'),
      link_publico: tr('Link público'),
      eixos: tr('Eixos contemplados'),
      metas_resumo: tr('Principais metas e indicadores'),
    };

    // Rótulos curtos no segmentado (o valor gravado não muda).
    const SITUACAO_CURTA = {
      'Publicado (aguardando integração ao PDI)': tr('Publicado, sem integração'),
    };

    // Exigidos quando publicado (mesma regra da API: _validar_regras_pei).
    const EXIGIDOS_PUBLICADO = {
      ato_normativo: tr('ato normativo'),
      data_envio: tr('data de aprovação'),
      ano_inicio: tr('início'),
      ano_fim: tr('término'),
      eixos: tr('eixos'),
    };

    // Título da folha (a barra do topo já diz "Cadastrar…").
    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Plano Estratégico de Internacionalização');
    form.insertBefore(h1, form.firstChild);

    Object.keys(ROTULOS).forEach((n) => trocarRotulo(labelDe(form, n), ROTULOS[n]));
    // Dica por extenso no lugar do ícone "?".
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    // Famílias: mover os rótulos existentes (com seus controles e eventos).
    const familias = FAMILIAS.map((itens, i) => {
      const fam = document.createElement('div');
      fam.className = 'a4f-familia';
      fam.dataset.familia = String(i + 1);
      itens.forEach((it) => {
        if (Array.isArray(it)) {
          const par = document.createElement('div');
          par.className = 'a4f-par a4f-par--' + it[0];
          it.forEach((n) => { const l = labelDe(form, n); if (l) par.appendChild(l); });
          fam.appendChild(par);
        } else {
          const l = labelDe(form, it);
          if (l) fam.appendChild(l);
        }
      });
      return fam;
    });
    // Qualquer campo que o catálogo venha a ganhar entra na última família.
    Array.from(grade.children).forEach((resto) => familias[familias.length - 1].appendChild(resto));
    familias.forEach((f) => grade.appendChild(f));

    const lStatus = labelDe(form, 'status');
    const lIes = labelDe(form, 'ies');
    const lFim = labelDe(form, 'ano_fim');
    const lArq = labelDe(form, 'arquivo');
    const lLink = labelDe(form, 'link_publico');

    // A lista de IES pode ser recarregada depois do render: reaplica o texto.
    const selIes = form.elements.ies;
    const txtSelIes = tr('Selecione a instituição…');
    const textoIes = () => {
      const o = selIes && selIes.options && selIes.options[0];
      if (o && !o.value && o.textContent !== txtSelIes) o.textContent = txtSelIes;
    };
    if (selIes && selIes.tagName === 'SELECT') {
      textoIes();
      new MutationObserver(textoIes).observe(selIes, { childList: true });
    }

    // Situação: controle segmentado com rótulos curtos.
    const sel = form.elements.status;
    if (sel && sel.tagName === 'SELECT') {
      Array.from(sel.options).forEach((o) => { if (SITUACAO_CURTA[o.value]) o.textContent = SITUACAO_CURTA[o.value]; });
      if (window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
    }
    const dicaStatus = lStatus ? dica(lStatus, '') : null;
    const aviso = document.createElement('div');
    aviso.className = 'a4f-aviso';
    aviso.hidden = true;
    aviso.innerHTML = tr('<strong>As outras informações não se aplicam.</strong> A instituição conta como sem plano no indicador da Dimensão 1.');
    if (lStatus) lStatus.insertAdjacentElement('afterend', aviso);

    // Vigência: resumo e término antes do início.
    const parVig = form.querySelector('.a4f-par--ano_inicio');
    const resumoVig = document.createElement('small');
    resumoVig.className = 'a4f-dica a4f-dica--par';
    const erroFim = document.createElement('span');
    erroFim.className = 'a4f-erro';
    erroFim.setAttribute('role', 'alert');
    erroFim.hidden = true;
    if (parVig) { parVig.insertAdjacentElement('afterend', resumoVig); resumoVig.insertAdjacentElement('afterend', erroFim); }

    // Documento: PDF ou link (basta um), como a API aceita.
    if (lArq && lLink) {
      const ou = document.createElement('div');
      ou.className = 'a4f-ou';
      ou.textContent = tr('ou');
      lArq.insertAdjacentElement('afterend', ou);
      lArq.classList.add('a4f-sem-opcional');
      lLink.classList.add('a4f-sem-opcional');
      dica(lLink, tr('Basta o PDF ou o link.'));
    }

    // IES que já tem plano: salvar atualiza o existente (um plano por IES).
    const dicaIes = lIes ? dica(lIes, '') : null;
    let comPlano = new Set();
    if (!opts.id && opts.rede) iesComPlano(opts.rede).then((s) => { comPlano = s; atualizar(); });

    // Pé da folha: o que falta, e o botão diz a ação.
    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Salvar plano');

    function atualizar() {
      const st = valor(form, 'status');
      const publicado = PUBLICADOS.indexOf(st) >= 0;
      const naoPossui = st === NAO_POSSUI;

      familias.slice(1).forEach((f) => { f.hidden = naoPossui; });
      aviso.hidden = !naoPossui;
      if (dicaStatus) {
        dicaStatus.textContent = publicado ? tr('Publicado exige aprovação, vigência, eixos e o documento.')
          : (st === 'Em elaboração' ? tr('Em elaboração: tudo abaixo é opcional.') : '');
        dicaStatus.hidden = !dicaStatus.textContent;
      }

      // "opcional" calculado aqui: o grupo de eixos não tem atributo required.
      form.querySelectorAll('.fc-grade label[data-campo]').forEach((l) => {
        const n = l.dataset.campo;
        const exigido = n === 'ies' || n === 'status' || (publicado && n in EXIGIDOS_PUBLICADO);
        l.classList.toggle('a4f-opcional', !exigido && !l.classList.contains('a4f-sem-opcional'));
      });

      const ini = Number(valor(form, 'ano_inicio')) || 0;
      const fim = Number(valor(form, 'ano_fim')) || 0;
      const invertido = !!(ini && fim && fim < ini);
      erroFim.hidden = !invertido;
      erroFim.textContent = invertido ? tr('O término não pode ser antes do início (%{ini}).', { ini }) : '';
      if (lFim) lFim.classList.toggle('a4f-invalido', invertido);
      if (ini && fim && !invertido) {
        const anos = fim - ini + 1;
        const hoje = new Date().getFullYear();
        const situacao = hoje < ini
          ? tr('começa em %{ano}', { ano: ini })
          : (hoje > fim ? tr('encerrada em %{ano}', { ano: fim }) : tr('vigente em %{ano}', { ano: hoje }));
        resumoVig.textContent = anos === 1
          ? tr('%{n} ano · %{situacao}.', { n: anos, situacao })
          : tr('%{n} anos · %{situacao}.', { n: anos, situacao });
      } else {
        resumoVig.textContent = '';
      }
      resumoVig.hidden = !resumoVig.textContent;

      if (dicaIes) {
        const ies = valor(form, 'ies');
        dicaIes.textContent = (!opts.id && ies && comPlano.has(ies))
          ? tr('A %{ies} já tem plano cadastrado: salvar atualiza o existente.', { ies }) : '';
        dicaIes.hidden = !dicaIes.textContent;
      }

      if (publicado) {
        const faltam = Object.keys(EXIGIDOS_PUBLICADO).filter((n) => {
          const v = valor(form, n);
          return Array.isArray(v) ? !v.length : !v;
        }).map((n) => EXIGIDOS_PUBLICADO[n]);
        const inp = form.elements.arquivo;
        const temArq = !!(inp && inp.files && inp.files.length) || !!opts.temArquivo;
        if (!temArq && !valor(form, 'link_publico')) faltam.push(tr('PDF ou link'));
        if (invertido) faltam.push(tr('vigência'));
        resumo.textContent = faltam.length
          ? (faltam.length === 1
            ? tr('Falta 1 item: %{itens}.', { itens: faltam.join(', ') })
            : tr('Faltam %{n} itens: %{itens}.', { n: faltam.length, itens: faltam.join(', ') }))
          : tr('Tudo certo para um plano publicado.');
        resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
      } else {
        resumo.textContent = '';
        resumo.classList.remove('a4f-resumo--falta');
      }
    }

    // "Não possui": o que estiver nas famílias escondidas não vai para a API.
    // Captura: roda antes do envio do form-cadastro.
    form.addEventListener('submit', () => {
      if (valor(form, 'status') !== NAO_POSSUI) return;
      familias.slice(1).forEach((f) => {
        f.querySelectorAll('input, select, textarea').forEach((el) => {
          if (el.type === 'checkbox' || el.type === 'radio') el.checked = false;
          else if (el.type === 'file') el.value = '';
          else el.value = '';
        });
      });
    }, true);

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    atualizar();
  }

  window.CGT_PEI_A4 = { ajustar };
})();
