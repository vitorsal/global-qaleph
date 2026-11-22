/* planos-a4.js — Ação do Plano de Ação na folha A4.
 *
 * O formulário continua sendo montado pelo form-cadastro (cadastro-campos.js,
 * envio para /api/planejamento/{rede}/planos). Aqui a folha ganha agrupamento em
 * famílias (a4-familias.css), rótulos em frase, controle segmentado em redução
 * de assimetrias, grupo expansível para metas anuais adicionais (1º e 3º ano) e
 * detalhamento estratégico opcional, e resumo de pendências no pé da folha.
 */
(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const OPCIONAIS = [
    'ies',
    'tipo',
    'parceiro',
    'reduz_assimetrias',
    'data_inicio',
    'data_fim',
    'prazo',
    'status',
    'progresso',
    'responsavel',
    'orcamento',
    'descricao',
    'justificativa',
    'objetivos',
    'acoes_inclusao',
    'estrategias_comunicacao_externa',
    'mecanismos_transferencia_conhecimento',
    'ies_participantes',
    'ods',
    'politicas',
    'marco_ano_avaliacao',
    'meta_1_ano',
    'valor_atingido_1_ano',
    'meta_2_ano',
    'valor_atingido_2_ano',
    'meta_3_ano',
    'valor_atingido_3_ano',
    'meta_5_ano',
    'valor_atingido_5_ano',
    'indicadores',
    'arquivo_id',
  ];

  const CAMPOS_METAS_NUM = [
    'meta_2_ano',
    'valor_atingido_2_ano',
    'meta_5_ano',
    'valor_atingido_5_ano',
    'meta_1_ano',
    'valor_atingido_1_ano',
    'meta_3_ano',
    'valor_atingido_3_ano',
  ];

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

  function expansivel(titulo, grupo, abertoInicial, ...itens) {
    const els = itens.filter(Boolean);
    if (!els.length) return null;
    const det = document.createElement('details');
    det.className = 'a4f-expansivel';
    if (grupo) det.dataset.grupo = grupo;
    if (abertoInicial) det.open = true;
    const sum = document.createElement('summary');
    sum.textContent = titulo;
    det.appendChild(sum);
    const corpo = document.createElement('div');
    corpo.className = 'a4f-expansivel-corpo';
    els.forEach((el) => corpo.appendChild(el));
    det.appendChild(corpo);
    return det;
  }

  function temConteudo(el) {
    if (!el) return false;
    const ctrl = el.querySelector('input, select, textarea');
    return !!(ctrl && String(ctrl.value || '').trim() !== '');
  }

  function derivar(dados) {
    const out = {};
    if (dados && !dados.tema_nome && dados.tema) {
      out.tema_nome = String(dados.tema).trim();
    }
    if (dados && typeof dados.reduz_assimetrias === 'string') {
      out.reduz_assimetrias = dados.reduz_assimetrias === 'sim' || dados.reduz_assimetrias === 'true';
    }
    if (dados && Array.isArray(dados.ods)) {
      out.ods = dados.ods
        .map((n) => parseInt(n, 10))
        .filter((n) => Number.isFinite(n));
    }
    if (dados && typeof dados.marco_ano_avaliacao === 'string' && !dados.marco_ano_avaliacao.trim()) {
      out.marco_ano_avaliacao = null;
    }
    CAMPOS_METAS_NUM.forEach((k) => {
      if (dados && dados[k] === '') out[k] = null;
    });
    if (dados && dados.progresso === '') {
      out.progresso = 0;
    }
    if (dados && !String(dados.arquivo_id || '').trim()) {
      out.arquivo_id = null;
    }
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form.fc-form');
    if (!form) return;
    opts = opts || {};
    form.classList.add('a4-familias');

    const ROTULOS_TRAD = {
      tema_nome: tr('Tema estratégico'),
      titulo: tr('Título da ação'),
      ies: tr('IES responsável'),
      tipo: tr('Tipo de ação'),
      parceiro: tr('Instituição estrangeira parceira'),
      reduz_assimetrias: tr('Redução de assimetrias regionais'),
      data_inicio: tr('Início'),
      data_fim: tr('Término previsto'),
      prazo: tr('Prazo'),
      status: tr('Situação'),
      progresso: tr('Progresso (%)'),
      responsavel: tr('Responsável'),
      orcamento: tr('Orçamento previsto'),
      justificativa_nao_execucao: tr('Justificativa de não execução'),
      descricao: tr('Descrição da ação'),
      justificativa: tr('Justificativa estratégica'),
      objetivos: tr('Objetivos e metas estratégicas'),
      acoes_inclusao: tr('Ações afirmativas, redução de assimetrias e inclusão'),
      estrategias_comunicacao_externa: tr('Estratégias de comunicação externa'),
      mecanismos_transferencia_conhecimento: tr('Mecanismos de transferência de conhecimento'),
      ies_participantes: tr('IES participantes na ação'),
      ods: tr('ODS vinculados'),
      politicas: tr('Políticas nacionais (Anexo IV)'),
      marco_ano_avaliacao: tr('Marco de avaliação'),
      meta_1_ano: tr('Meta quantitativa (1º ano)'),
      valor_atingido_1_ano: tr('Valor atingido (1º ano)'),
      meta_2_ano: tr('Meta quantitativa (2º ano)'),
      valor_atingido_2_ano: tr('Valor atingido (2º ano)'),
      meta_3_ano: tr('Meta quantitativa (3º ano)'),
      valor_atingido_3_ano: tr('Valor atingido (3º ano)'),
      meta_5_ano: tr('Meta quantitativa (5º ano)'),
      valor_atingido_5_ano: tr('Valor atingido (5º ano)'),
      indicadores: tr('Indicadores e metas'),
      arquivo_id: tr('PDF comprobatório'),
    };

    const grade = form.querySelector('.fc-grade');
    const acoes = form.querySelector('.mb-acoes');
    if (!grade) return;

    const tituloPage = document.createElement('h1');
    tituloPage.className = 'a4f-titulo';
    tituloPage.textContent = opts.id ? tr('Editar ação do plano de ação') : tr('Cadastrar ação do plano de ação');
    form.insertBefore(tituloPage, grade);

    if (opts.temaFixo) {
      const subTema = document.createElement('p');
      subTema.className = 'a4f-dica';
      subTema.style.margin = '6px 0 0';
      subTema.textContent = tr('Tema estratégico: %{tema}', { tema: opts.temaFixo });
      form.insertBefore(subTema, grade);
    }

    const els = {};
    Object.keys(ROTULOS_TRAD).forEach((nome) => {
      const el = campoDe(form, nome);
      if (!el) return;
      els[nome] = el;
      trocarRotulo(el, ROTULOS_TRAD[nome]);
      if (OPCIONAIS.includes(nome)) el.classList.add('a4f-opcional');
    });

    if (els.ies) dica(els.ies, tr('Quem executa a ação — coordenadora e associadas cadastram no mesmo tema.'));
    if (els.prazo) dica(els.prazo, tr('Data-limite — referência para cálculo de atraso.'));
    if (els.orcamento) dica(els.orcamento, tr('Calculado a partir das dotações em Orçamento.'));
    if (els.justificativa_nao_execucao) dica(els.justificativa_nao_execucao, tr('Obrigatória quando a ação estiver cancelada ou em andamento com progresso abaixo de 100%.'));
    if (els.meta_2_ano) dica(els.meta_2_ano, tr('Base para o gatilho >= 80% no 2º ano.'));
    if (els.meta_5_ano) dica(els.meta_5_ano, tr('Base para a avaliação final >= 80% no 5º ano.'));
    if (els.indicadores) dica(els.indicadores, tr('No quantitativo informe números; no qualitativo descreva a meta.'));

    const erroDatas = document.createElement('div');
    erroDatas.className = 'a4f-erro';
    erroDatas.hidden = true;

    const erroProgresso = document.createElement('div');
    erroProgresso.className = 'a4f-erro';
    erroProgresso.hidden = true;

    const erroMetas = document.createElement('div');
    erroMetas.className = 'a4f-erro';
    erroMetas.hidden = true;

    const erroMetas13 = document.createElement('div');
    erroMetas13.className = 'a4f-erro';
    erroMetas13.hidden = true;

    const familias = [];

    // 1. Identificação da ação
    familias.push([
      els.tema_nome,
      els.titulo,
      par('a4f-par--plano-exec', els.ies, els.tipo),
      par('a4f-par--plano-parceria', els.parceiro, els.reduz_assimetrias),
    ]);

    // 2. Cronograma
    const linhaDatas = els.prazo
      ? par('a4f-par--plano-datas3', els.data_inicio, els.data_fim, els.prazo)
      : par('a4f-par--plano-datas', els.data_inicio, els.data_fim);
    familias.push([linhaDatas, erroDatas]);

    // 3. Acompanhamento (apenas em edição)
    const subJust = els.justificativa_nao_execucao ? document.createElement('div') : null;
    if (subJust && els.justificativa_nao_execucao) {
      subJust.className = 'a4f-sub';
      subJust.appendChild(els.justificativa_nao_execucao);
    }
    if (els.status || els.progresso || els.responsavel || els.orcamento || subJust) {
      familias.push([
        par('a4f-par--plano-status', els.status, els.progresso),
        erroProgresso,
        par('a4f-par--plano-resp', els.responsavel, els.orcamento),
        subJust,
      ]);
    }

    // 4. Descrição e detalhamento estratégico adicional (expansível)
    const estrategiaCampos = [
      els.justificativa,
      els.objetivos,
      els.acoes_inclusao,
      els.estrategias_comunicacao_externa,
      els.mecanismos_transferencia_conhecimento,
    ].filter(Boolean);
    const estrategiaAberta = estrategiaCampos.some(temConteudo);
    const grupoEstrategia = expansivel(
      tr('Detalhamento estratégico adicional (justificativa, objetivos, inclusão e comunicação)'),
      'estrategia-capes',
      estrategiaAberta,
      ...estrategiaCampos
    );
    if (els.descricao || grupoEstrategia) {
      familias.push([els.descricao, grupoEstrategia]);
    }

    // 5. Alinhamento e participação
    if (els.ies_participantes || els.ods || els.politicas) {
      familias.push([els.ies_participantes, els.ods, els.politicas]);
    }

    // 6. Indicadores e metas (2º e 5º ano principais + grupo expansível para 1º e 3º ano)
    const metas13Itens = opts.id
      ? [
          par('a4f-par--plano-metas', els.meta_1_ano, els.valor_atingido_1_ano),
          par('a4f-par--plano-metas', els.meta_3_ano, els.valor_atingido_3_ano),
        ]
      : [par('a4f-par--plano-metas', els.meta_1_ano, els.meta_3_ano)];
    const metas13Aberto = [
      els.meta_1_ano,
      els.valor_atingido_1_ano,
      els.meta_3_ano,
      els.valor_atingido_3_ano,
    ].some(temConteudo);
    const grupoMetas13 = expansivel(
      tr('Metas anuais adicionais (1º e 3º ano)'),
      'metas-1-3',
      metas13Aberto,
      ...metas13Itens,
      erroMetas13
    );

    const metasPrincipais = opts.id
      ? [
          par('a4f-par--plano-metas', els.meta_2_ano, els.valor_atingido_2_ano),
          par('a4f-par--plano-metas', els.meta_5_ano, els.valor_atingido_5_ano),
        ]
      : [par('a4f-par--plano-metas', els.meta_2_ano, els.meta_5_ano)];

    familias.push([
      els.marco_ano_avaliacao,
      ...metasPrincipais,
      erroMetas,
      grupoMetas13,
      els.indicadores,
    ]);

    // 7. Evidência documental
    if (els.arquivo_id) {
      familias.push([els.arquivo_id]);
    }

    grade.innerHTML = '';
    familias.forEach((itens) => {
      const lista = itens.filter(Boolean);
      if (!lista.length) return;
      const fam = document.createElement('div');
      fam.className = 'a4f-familia';
      lista.forEach((el) => fam.appendChild(el));
      grade.appendChild(fam);
    });

    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (acoes) acoes.insertBefore(resumo, acoes.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar ação');

    const selTema = form.elements['tema_nome'];
    const inpTitulo = form.elements['titulo'];
    const inpIni = form.elements['data_inicio'];
    const inpFim = form.elements['data_fim'];
    const selStatus = form.elements['status'];
    const inpProg = form.elements['progresso'];
    const txtJust = form.elements['justificativa_nao_execucao'];

    function numeroInvalido(nome, min, max) {
      const el = form.elements[nome];
      if (!el) return false;
      const raw = String(el.value || '').trim();
      if (!raw) return false;
      const n = Number(raw);
      if (!Number.isFinite(n)) return true;
      if (min !== undefined && n < min) return true;
      if (max !== undefined && n > max) return true;
      return false;
    }

    function atualizar() {
      const isoIni = isoDe(inpIni && inpIni.value);
      const isoFim = isoDe(inpFim && inpFim.value);
      const datasInv = !!(isoIni && isoFim && isoFim < isoIni);
      if (els.data_fim) els.data_fim.classList.toggle('a4f-invalido', datasInv);
      erroDatas.hidden = !datasInv;
      erroDatas.textContent = datasInv ? tr('O término previsto não pode ser anterior ao início.') : '';

      const progInv = numeroInvalido('progresso', 0, 100);
      if (els.progresso) els.progresso.classList.toggle('a4f-invalido', progInv);
      erroProgresso.hidden = !progInv;
      erroProgresso.textContent = progInv ? tr('O progresso deve ficar entre 0% e 100%.') : '';

      const metasPrincKeys = ['meta_2_ano', 'valor_atingido_2_ano', 'meta_5_ano', 'valor_atingido_5_ano'];
      const metasPrincInv = metasPrincKeys.some((k) => {
        const inv = numeroInvalido(k, 0);
        if (els[k]) els[k].classList.toggle('a4f-invalido', inv);
        return inv;
      });
      erroMetas.hidden = !metasPrincInv;
      erroMetas.textContent = metasPrincInv ? tr('As metas e valores atingidos devem ser maiores ou iguais a zero.') : '';

      const metas13Keys = ['meta_1_ano', 'valor_atingido_1_ano', 'meta_3_ano', 'valor_atingido_3_ano'];
      const metas13Inv = metas13Keys.some((k) => {
        const inv = numeroInvalido(k, 0);
        if (els[k]) els[k].classList.toggle('a4f-invalido', inv);
        return inv;
      });
      erroMetas13.hidden = !metas13Inv;
      erroMetas13.textContent = metas13Inv ? tr('As metas e valores atingidos devem ser maiores ou iguais a zero.') : '';
      if (metas13Inv && grupoMetas13) grupoMetas13.open = true;

      if (subJust && els.justificativa_nao_execucao && txtJust) {
        const precisaJust = !els.justificativa_nao_execucao.hidden && txtJust.required;
        subJust.hidden = !precisaJust;
        els.justificativa_nao_execucao.classList.toggle('a4f-opcional', !precisaJust);
      }

      const faltam = [];
      if (selTema && !opts.temaFixo && !String(selTema.value || '').trim()) {
        faltam.push(tr('tema estratégico'));
      }
      if (!inpTitulo || !String(inpTitulo.value || '').trim()) {
        faltam.push(tr('título da ação'));
      }
      if (datasInv) faltam.push(tr('datas válidas'));
      if (progInv) faltam.push(tr('progresso de 0 a 100%'));
      if (metasPrincInv || metas13Inv) faltam.push(tr('metas não negativas'));
      if (txtJust && txtJust.required && !txtJust.disabled && !String(txtJust.value || '').trim()) {
        faltam.push(tr('justificativa de não execução'));
      }

      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    if (selTema) {
      new MutationObserver(() => setTimeout(atualizar, 0)).observe(selTema, { childList: true });
    }
    if (selStatus) selStatus.addEventListener('change', () => setTimeout(atualizar, 0));
    if (inpProg) inpProg.addEventListener('input', () => setTimeout(atualizar, 0));
    atualizar();
  }

  window.CGT_PLANOS_A4 = { ajustar, derivar };
})();
