/* projetos-rede-a4.js — Projeto Estratégico da Rede na folha A4.
 *
 * O formulário continua sendo montado pelo form-cadastro (cadastro-campos.js,
 * envio para /api/planejamento/{rede}/projetos). Aqui a folha vira três famílias:
 *   identificação · coordenação e elegibilidade (Anexo X + autocomplete de PPG) ·
 *   vigência, AUXPE e comprovação em PDF.
 */
(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const OPCIONAIS = [
    'ies_executora',
    'status',
    'descricao',
    'coordenador',
    'regime_vinculo',
    'data_titulacao_doutorado',
    'ppg_vinculado',
    'coordenador_beneficiario_id',
    'vigencia_inicio',
    'vigencia_fim',
    'numero_auxpe',
    'arquivo_id',
  ];

  function cpfValido(cpfStr) {
    const dig = String(cpfStr || '').replace(/\D/g, '');
    if (dig.length !== 11 || /^(\d)\1{10}$/.test(dig)) return false;
    for (let t = 9; t < 11; t++) {
      let soma = 0;
      for (let i = 0; i < t; i++) soma += Number(dig[i]) * (t + 1 - i);
      const dv = ((10 * soma) % 11) % 10;
      if (Number(dig[t]) !== dv) return false;
    }
    return true;
  }

  function mascararCpfDigitado(val) {
    const d = String(val || '').replace(/\D/g, '').slice(0, 11);
    if (d.length <= 3) return d;
    if (d.length <= 6) return d.slice(0, 3) + '.' + d.slice(3);
    if (d.length <= 9) return d.slice(0, 3) + '.' + d.slice(3, 6) + '.' + d.slice(6);
    return d.slice(0, 3) + '.' + d.slice(3, 6) + '.' + d.slice(6, 9) + '-' + d.slice(9);
  }

  function isoDe(v) {
    const s = String(v || '').trim();
    if (!s) return '';
    const br = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (br) return br[3] + '-' + br[2] + '-' + br[1];
    const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    return iso ? iso[0] : '';
  }

  function campoDe(form, nome) {
    return form.querySelector('.fc-grade [data-campo="' + nome + '"]');
  }

  function trocarRotulo(label, texto) {
    const rot = label && label.querySelector('.fc-rot');
    if (!rot) return;
    const sufixo = rot.querySelector('.fc-rot-sufixo');
    rot.textContent = texto;
    if (sufixo) rot.appendChild(sufixo);
  }

  function dica(pai, texto, classe) {
    if (!pai) return null;
    const existente = Array.from(pai.children).find((el) => el.classList && el.classList.contains('fc-dica-campo'));
    if (existente) {
      existente.className = 'a4f-dica' + (classe ? ' ' + classe : '');
      existente.textContent = texto;
      return existente;
    }
    const sm = document.createElement('small');
    sm.className = 'a4f-dica' + (classe ? ' ' + classe : '');
    sm.textContent = texto;
    pai.appendChild(sm);
    return sm;
  }

  function par(classe, ...itens) {
    const els = itens.filter(Boolean);
    if (!els.length) return null;
    if (els.length === 1) return els[0];
    const div = document.createElement('div');
    div.className = 'a4f-par ' + classe;
    els.forEach((el) => div.appendChild(el));
    return div;
  }

  function derivar(dados) {
    const out = {};
    if (dados && !dados.tema_id && dados.tema) {
      out.tema_id = String(dados.tema).trim();
    }
    if (dados && typeof dados.coordenador_cpf === 'string' && dados.coordenador_cpf.includes('*')) {
      delete out.coordenador_cpf;
      dados.coordenador_cpf = undefined;
    }
    ['regime_vinculo', 'ppg_vinculado', 'coordenador_beneficiario_id', 'numero_auxpe', 'arquivo_id'].forEach((k) => {
      if (dados && typeof dados[k] === 'string' && !dados[k].trim()) {
        out[k] = null;
      }
    });
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form.fc-form');
    if (!form) return;
    opts = opts || {};
    form.classList.add('a4-familias');

    const DECLARACOES = [
      ['declaracao_nacionalidade', tr('Nacionalidade brasileira ou situação regular / visto permanente (inciso I)')],
      ['declaracao_saude', tr('Aptidão física e mental para exercício das atividades do projeto (inciso V)')],
      ['declaracao_militar', tr('Quitação com as obrigações militares, quando aplicável (inciso VI)')],
      ['declaracao_eleitoral', tr('Quitação com as obrigações eleitorais (inciso VII)')],
      ['declaracao_sem_impedimento_saida', tr('Ausência de impedimento legal para se ausentar do país (inciso VIII)')],
      ['declaracao_sem_restricao_cadin', tr('Ausência de restrições na Dívida Ativa da União e no CADIN (inciso IX)')],
      ['declaracao_adimplente_capes', tr('Adimplência junto à CAPES para prestação de contas (inciso IX)')],
    ];

    const ROTULOS = {
      tema_id: tr('Tema estratégico'),
      titulo: tr('Título do projeto'),
      ies_executora: tr('IES executora principal'),
      status: tr('Situação'),
      descricao: tr('Descrição e objetivos'),
      coordenador: tr('Coordenador do projeto'),
      coordenador_cpf: tr('CPF do coordenador'),
      regime_vinculo: tr('Regime de vínculo (Anexo X)'),
      data_titulacao_doutorado: tr('Titulação do doutorado'),
      ppg_vinculado: tr('PPG vinculado'),
      coordenador_beneficiario_id: tr('ID do coordenador em Beneficiários (UUID)'),
      vigencia_inicio: tr('Início da vigência'),
      vigencia_fim: tr('Fim da vigência'),
      numero_auxpe: tr('Número do AUXPE'),
      arquivo_id: tr('Termo / Projeto de cooperação (PDF)'),
    };

    const grade = form.querySelector('.fc-grade');
    const acoes = form.querySelector('.mb-acoes');
    if (!grade) return;

    const tituloPage = document.createElement('h1');
    tituloPage.className = 'a4f-titulo';
    tituloPage.textContent = opts.id ? tr('Editar projeto da rede') : tr('Cadastrar projeto da rede');
    form.insertBefore(tituloPage, grade);

    if (opts.temaFixo) {
      const subTema = document.createElement('p');
      subTema.className = 'a4f-dica';
      subTema.style.margin = '6px 0 0';
      subTema.textContent = tr('Tema estratégico: %{tema}', { tema: opts.temaFixo });
      form.insertBefore(subTema, grade);
    }

    const els = {};
    Object.keys(ROTULOS).forEach((nome) => {
      const el = campoDe(form, nome);
      if (!el) return;
      els[nome] = el;
      trocarRotulo(el, ROTULOS[nome]);
      if (OPCIONAIS.includes(nome)) el.classList.add('a4f-opcional');
    });

    if (els.status) {
      const selSt = els.status.querySelector('select');
      if (selSt && !selSt.value) selSt.value = 'ativo';
      if (selSt && window.CGT_FORM && window.CGT_FORM.segmentado) {
        window.CGT_FORM.segmentado(selSt);
      }
    }

    const inpCpf = form.elements['coordenador_cpf'];
    const cpfMascaradoInicial = !!(opts.id && inpCpf && String(inpCpf.value || '').includes('*'));
    if (els.coordenador_cpf) {
      dica(
        els.coordenador_cpf,
        cpfMascaradoInicial
          ? tr('CPF já registrado em sigilo — informe outro apenas se desejar substituir.')
          : tr('Exigido pelo Anexo X (apenas um projeto por coordenador na rede).')
      );
    }
    if (els.coordenador_beneficiario_id) {
      dica(els.coordenador_beneficiario_id, tr('Opcional — vincule o UUID de beneficiário, se aplicável.'));
    }
    if (els.ppg_vinculado) {
      dica(els.ppg_vinculado, tr('Informe o código Sucupira do PPG (autocomplete pelos PPGs da rede).'));
    }

    const erroCpf = document.createElement('div');
    erroCpf.className = 'a4f-erro';
    erroCpf.hidden = true;

    const erroBenef = document.createElement('div');
    erroBenef.className = 'a4f-erro';
    erroBenef.hidden = true;

    const erroVigencia = document.createElement('div');
    erroVigencia.className = 'a4f-erro';
    erroVigencia.hidden = true;

    // Grupo organizado das 7 declarações do Anexo X
    const boxDecl = document.createElement('div');
    boxDecl.className = 'a4f-declaracoes';
    const topoDecl = document.createElement('div');
    topoDecl.className = 'a4f-declaracoes-topo';
    const rotDecl = document.createElement('span');
    rotDecl.className = 'a4f-declaracoes-rot';
    rotDecl.textContent = tr('Declarações de elegibilidade do coordenador (Anexo X, Cláusula 3ª)');
    const btnTodas = document.createElement('button');
    btnTodas.type = 'button';
    btnTodas.className = 'a4f-link';
    btnTodas.style.fontSize = 'var(--a4-fs-sm, 12.5px)';
    btnTodas.textContent = tr('Marcar todas');
    topoDecl.appendChild(rotDecl);
    topoDecl.appendChild(btnTodas);
    boxDecl.appendChild(topoDecl);

    const listaDecl = document.createElement('div');
    listaDecl.className = 'a4f-declaracoes-lista';
    const declCheckboxes = [];
    DECLARACOES.forEach(([nome, rotTexto]) => {
      const wrap = campoDe(form, nome);
      if (!wrap) return;
      const spanTexto = wrap.querySelector('.fc-checkbox-unico span');
      if (spanTexto) {
        const sufixo = spanTexto.querySelector('.fc-rot-sufixo');
        spanTexto.textContent = rotTexto;
        if (sufixo) spanTexto.appendChild(sufixo);
      }
      const chk = wrap.querySelector('input[type="checkbox"]');
      if (chk) declCheckboxes.push(chk);
      listaDecl.appendChild(wrap);
    });
    boxDecl.appendChild(listaDecl);
    const dicaDecl = dica(boxDecl, '');

    btnTodas.addEventListener('click', () => {
      const marcar = declCheckboxes.some((c) => !c.checked);
      declCheckboxes.forEach((c) => {
        c.checked = marcar;
      });
      atualizar();
    });

    const familias = [
      [
        els.tema_id,
        els.titulo,
        par('a4f-par--proj-ies', els.ies_executora, els.status),
        els.descricao,
      ],
      [
        par('a4f-par--proj-coord', els.coordenador, els.coordenador_cpf),
        erroCpf,
        par('a4f-par--proj-vinculo', els.regime_vinculo, els.data_titulacao_doutorado),
        par('a4f-par--proj-ppg', els.ppg_vinculado, els.coordenador_beneficiario_id),
        erroBenef,
        declCheckboxes.length ? boxDecl : null,
      ],
      [
        par('a4f-par--proj-vigencia', els.vigencia_inicio, els.vigencia_fim, els.numero_auxpe),
        erroVigencia,
        els.arquivo_id,
      ],
    ];

    grade.innerHTML = '';
    familias.forEach((itens) => {
      const lista = itens.filter(Boolean);
      if (!lista.length) return;
      const fam = document.createElement('div');
      fam.className = 'a4f-familia';
      lista.forEach((el) => fam.appendChild(el));
      grade.appendChild(fam);
    });

    // Autocomplete de PPGs da rede em tema_ppgs (filtra por IES quando selecionada)
    const inpPpg = form.elements['ppg_vinculado'];
    const selIes = form.elements['ies_executora'];
    let ppgsRede = [];
    let dlPpg = null;
    if (inpPpg) {
      dlPpg = document.createElement('datalist');
      dlPpg.id = 'a4f-dl-ppgs-rede-' + Math.random().toString(36).slice(2, 7);
      inpPpg.setAttribute('list', dlPpg.id);
      inpPpg.insertAdjacentElement('afterend', dlPpg);
    }

    function atualizarDatalistPpg() {
      if (!dlPpg) return;
      const iesSel = selIes ? String(selIes.value || '').trim().toUpperCase() : '';
      const ordenados = ppgsRede
        .slice()
        .sort((a, b) => {
          const aMatch = iesSel && String(a.ies || '').trim().toUpperCase() === iesSel ? 0 : 1;
          const bMatch = iesSel && String(b.ies || '').trim().toUpperCase() === iesSel ? 0 : 1;
          if (aMatch !== bMatch) return aMatch - bMatch;
          return String(a.nome_ppg || '').localeCompare(String(b.nome_ppg || ''), 'pt-BR');
        });
      const vistos = new Set();
      const ops = [];
      ordenados.forEach((p) => {
        const cod = String(p.codigo_ppg || '').trim();
        if (!cod || vistos.has(cod.toUpperCase())) return;
        vistos.add(cod.toUpperCase());
        const meta = [p.nome_ppg, p.ies, p.nota ? tr('Nota %{nota}', { nota: p.nota }) : ''].filter(Boolean).join(' · ');
        const opt = document.createElement('option');
        opt.value = cod;
        if (meta) opt.label = meta;
        ops.push(opt);
      });
      dlPpg.innerHTML = '';
      ops.forEach((o) => dlPpg.appendChild(o));
    }

    const dicaPpg = els.ppg_vinculado ? els.ppg_vinculado.querySelector('.a4f-dica') : null;
    function atualizarDicaPpg() {
      if (!dicaPpg || !inpPpg) return;
      const val = String(inpPpg.value || '').trim();
      if (!val) {
        dicaPpg.textContent = tr('Opcional — selecione ou digite o código Sucupira de um PPG da rede.');
        return;
      }
      const achado = ppgsRede.find((p) => String(p.codigo_ppg || '').trim().toUpperCase() === val.toUpperCase());
      if (achado) {
        dicaPpg.textContent = [achado.nome_ppg, achado.ies, achado.nota ? tr('Nota %{nota}', { nota: achado.nota }) : ''].filter(Boolean).join(' · ');
      } else if (ppgsRede.length) {
        dicaPpg.textContent = tr('Código não encontrado na lista carregada de PPGs da rede.');
      }
    }

    const rede = opts.rede || (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede()) || '';
    if (rede && inpPpg && typeof fetch === 'function') {
      const token = localStorage.getItem('cgt_token');
      fetch('/api/rede/' + encodeURIComponent(rede) + '/tema_ppgs', {
        headers: token ? { Authorization: 'Bearer ' + token } : {},
      })
        .then((r) => (r.ok ? r.json() : []))
        .then((lista) => {
          ppgsRede = Array.isArray(lista) ? lista : [];
          atualizarDatalistPpg();
          atualizarDicaPpg();
        })
        .catch(() => {});
    }

    if (inpCpf) {
      inpCpf.addEventListener('input', () => {
        const raw = String(inpCpf.value || '');
        if (!raw.includes('*')) {
          const formatado = mascararCpfDigitado(raw);
          if (inpCpf.value !== formatado) inpCpf.value = formatado;
        }
      });
    }

    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (acoes) acoes.insertBefore(resumo, acoes.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar projeto');

    const selTema = form.elements['tema_id'];
    const inpTitulo = form.elements['titulo'];
    const inpBenef = form.elements['coordenador_beneficiario_id'];
    const inpIni = form.elements['vigencia_inicio'];
    const inpFim = form.elements['vigencia_fim'];
    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    function atualizar() {
      const cpfTxt = String((inpCpf && inpCpf.value) || '').trim();
      const cpfEhMascara = cpfTxt.includes('*');
      const cpfInvalido = Boolean(cpfTxt && !cpfEhMascara && !cpfValido(cpfTxt));
      if (els.coordenador_cpf) els.coordenador_cpf.classList.toggle('a4f-invalido', cpfInvalido);
      erroCpf.hidden = !cpfInvalido;
      erroCpf.textContent = cpfInvalido ? tr('CPF inválido — confira os 11 dígitos.') : '';

      const benefTxt = String((inpBenef && inpBenef.value) || '').trim();
      const benefInv = Boolean(benefTxt && !UUID_RE.test(benefTxt));
      if (els.coordenador_beneficiario_id) els.coordenador_beneficiario_id.classList.toggle('a4f-invalido', benefInv);
      erroBenef.hidden = !benefInv;
      erroBenef.textContent = benefInv ? tr('Informe um UUID válido (ex.: 550e8400-e29b-41d4-a716-446655440000).') : '';

      const isoIni = isoDe(inpIni && inpIni.value);
      const isoFim = isoDe(inpFim && inpFim.value);
      const vigInv = Boolean(isoIni && isoFim && isoFim < isoIni);
      if (els.vigencia_fim) els.vigencia_fim.classList.toggle('a4f-invalido', vigInv);
      erroVigencia.hidden = !vigInv;
      erroVigencia.textContent = vigInv ? tr('O fim da vigência não pode ser anterior ao início.') : '';

      const marcadas = declCheckboxes.filter((c) => c.checked).length;
      btnTodas.textContent = marcadas === declCheckboxes.length ? tr('Desmarcar todas') : tr('Marcar todas');
      if (dicaDecl) {
        dicaDecl.textContent = tr('%{marcadas} de %{total} declarações confirmadas.', { marcadas, total: declCheckboxes.length });
      }

      const faltam = [];
      if (selTema && !opts.temaFixo && !String(selTema.value || '').trim()) {
        faltam.push(tr('tema estratégico'));
      }
      if (!inpTitulo || !String(inpTitulo.value || '').trim()) {
        faltam.push(tr('título do projeto'));
      }
      if (!cpfTxt && !cpfMascaradoInicial) {
        faltam.push(tr('CPF do coordenador'));
      } else if (cpfInvalido) {
        faltam.push(tr('CPF válido'));
      }
      if (benefInv) faltam.push(tr('UUID válido de beneficiário'));
      if (declCheckboxes.length && marcadas < declCheckboxes.length) {
        faltam.push(tr('declarações do Anexo X (%{n})', { n: declCheckboxes.length - marcadas }));
      }
      if (vigInv) faltam.push(tr('datas de vigência válidas'));

      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    if (inpPpg) {
      inpPpg.addEventListener('input', atualizarDicaPpg);
      inpPpg.addEventListener('change', atualizarDicaPpg);
    }
    if (selIes) selIes.addEventListener('change', atualizarDatalistPpg);
    if (selTema) {
      new MutationObserver(() => setTimeout(atualizar, 0)).observe(selTema, { childList: true });
    }
    atualizar();
  }

  window.CGT_PROJETOS_REDE_A4 = { ajustar, derivar, cpfValido };
})();
