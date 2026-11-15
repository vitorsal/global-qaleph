
(function () {
  'use strict';

  const { esc, REDE, fmtMoeda } = window.CGT;

  const CAMPOS = [
    { chave: 'tema', label: 'Tema Estratégico', tipo: 'texto', obrigatorio: true },
    { chave: 'plano_acao', label: 'Plano de Ação', tipo: 'texto', obrigatorio: true },

    { chave: 'rubrica', label: 'Rubrica', tipo: 'select', obrigatorio: true,
      opcoes: Object.keys(window.CGT_PEDIDO_RUBRICAS || {}),
      rotulos: window.CGT_PEDIDO_RUBRICAS || {} },

    { chave: 'nome_viajante', label: 'Nome do Viajante', tipo: 'texto', obrigatorio: false },
    { chave: 'pais_destino', label: 'País de Destino', tipo: 'texto', obrigatorio: false },
    { chave: 'cidade_destino', label: 'Cidade', tipo: 'texto', obrigatorio: false },
    { chave: 'data_ida', label: 'Data de Ida', tipo: 'data', obrigatorio: false },
    { chave: 'data_volta', label: 'Data de Volta', tipo: 'data', obrigatorio: false },
    { chave: 'passagem_valor', label: 'Passagem Aérea', tipo: 'moeda', obrigatorio: false },
    { chave: 'diarias_total', label: 'Total de Diárias', tipo: 'moeda', obrigatorio: false },
    { chave: 'seguro_saude', label: 'Seguro Saúde', tipo: 'moeda', obrigatorio: false },

    { chave: 'item', label: 'Categoria de Custeio', tipo: 'select', obrigatorio: false,
      opcoes: [], dependeDe: 'rubrica' },
    { chave: 'ano', label: 'Ano de execução', tipo: 'select', obrigatorio: true, opcoes: [] },
    { chave: 'valor', label: 'Valor Total Solicitado', tipo: 'moeda', obrigatorio: true },
    { chave: 'descricao', label: 'Descrição Específica do Item / Serviço', tipo: 'textarea', obrigatorio: true },

    { chave: 'beneficiario', label: 'Beneficiário (nome)', tipo: 'texto',
      obrigatorio: false },
    { chave: 'beneficiario_email', label: 'E-mail do beneficiário', tipo: 'texto',
      obrigatorio: false },
    { chave: 'beneficiario_vinculo', label: 'Vínculo com a instituição',
      tipo: 'select', obrigatorio: false,
      opcoes: ['discente', 'docente', 'tecnico', 'pesquisador', 'externo'] },
    { chave: 'observacoes', label: 'Observações', tipo: 'textarea', obrigatorio: false },
  ];

  const DOCUMENTOS = [
    { nome: 'Outros documentos', obrigatorio: false },
  ];

  const FISCAL = /nota fiscal|cupom fiscal|comprovante de despesa|\brecibos?\b|\bRPA\b/i;
  const PAGAMENTO = /faturas? do cart|\bGRU\b|\bboletos?\b|comprovante de pagamento|comprovante de transfer|extrato banc/i;
  const MODOS_DESPESA = ['diarias', 'diarias_brasil', 'passagem', 'seguro', 'missao'];

  const DOC_NOTA = 'Nota fiscal ou cupom fiscal (recibo/RPA, quando pessoa física)';
  const DOC_TRANSFERENCIA = 'Comprovante de transferência (fatura do Cartão BB Pesquisa, TED, boleto ou GRU)';

  function docsDaPrestacao(item) {
    if (!item) return [];
    const texto = (item.docs || []).concat(item.contas || []).join('\n');
    const nota = FISCAL.test(texto) || MODOS_DESPESA.indexOf(item.calculo) >= 0;

    if (!nota && !PAGAMENTO.test(texto)) return [];
    return (nota ? [{ nome: DOC_NOTA, obrigatorio: false, daPrestacao: true }] : [])
      .concat([{ nome: DOC_TRANSFERENCIA, obrigatorio: false, daPrestacao: true }]);
  }

  function itemEscolhido(modal) {
    const r = modal.querySelector('#pn-rubrica');
    const i = modal.querySelector('#pn-item');
    if (!r || !i || !i.value) return null;
    return window.CGT_PEDIDO_CATALOGO.acharPorId(i.value)

      || window.CGT_PEDIDO_CATALOGO.achar(r.value, i.value);
  }

  const MAX_BYTES = 10 * 1024 * 1024;
  const TIPOS_OK = /^(application\/pdf|image\/)/;

  function moedaParaNumero(txt) {
    const limpo = String(txt || '').trim().replace(/[^\d,.]/g, '');
    if (!/\d/.test(limpo)) return null;

    const virgula = limpo.lastIndexOf(',');
    const ponto = limpo.lastIndexOf('.');
    const sep = Math.max(virgula, ponto);

    let inteiro = limpo;
    let decimal = '';
    if (sep >= 0) {
      const depois = limpo.slice(sep + 1);

      const milhar = depois.length === 3 && !(virgula >= 0 && ponto >= 0);
      if (!milhar) {
        inteiro = limpo.slice(0, sep);
        decimal = depois;
      }
    }
    if (decimal.length > 2) return null;
    inteiro = inteiro.replace(/[.,]/g, '');
    if (!inteiro && !decimal) return null;

    const n = Number((inteiro || '0') + (decimal ? '.' + decimal : ''));
    return isFinite(n) && n >= 0 ? n : null;
  }

  function anosDe(rede) {

    const v = (rede && rede.vigencia) || '';
    const texto = typeof v === 'string' ? v : [v.inicio, v.fim].filter(Boolean).join(' ');
    const achados = (texto.match(/\d{4}/g) || []).map(Number);
    const hoje = new Date().getFullYear();
    const ini = achados.length ? Math.min.apply(null, achados) : hoje;
    const fim = achados.length > 1 ? Math.max.apply(null, achados) : ini + 3;
    const anos = [];
    for (let a = ini; a <= fim && anos.length < 12; a++) anos.push(String(a));
    return anos;
  }

  function formatarErroApi(errJson, statusCode) {
    if (errJson && Array.isArray(errJson.detail)) {
      const msgs = errJson.detail.map(e => {
        const campo = Array.isArray(e.loc) ? e.loc.filter(x => x !== 'body').join('.') : '';
        const msg = String(e.msg || '').replace(/^Value error,\s*/i, '');
        return campo ? `${campo}: ${msg}` : msg;
      }).filter(Boolean);
      if (msgs.length) return msgs.join(' | ');
    }
    if (errJson && typeof errJson.detail === 'string' && errJson.detail.trim()) {
      return errJson.detail;
    }
    return `Erro HTTP ${statusCode} ao processar solicitação.`;
  }

  async function proximoCodigo() {
    const ts = Date.now().toString().slice(-8);
    return 'P' + ts.padStart(8, '0');
  }

  const temCodigo = (id) => /^P\d{8}$/.test(String(id || ''));

  function campoHTML(c) {
    const req = c.obrigatorio ? ' <span class="pdc-req">*</span>' : '';
    const id = 'pn-' + c.chave;
    const rot = '<label class="srv-form-label" for="' + id + '">' + esc(c.label) + req + '</label>';
    let campo;
    if (c.tipo === 'select') {
      campo = '<select class="srv-form-input" id="' + id + '"'
        + (c.dependeDe ? ' data-depende="' + esc(c.dependeDe) + '"' : '')
        + (c.obrigatorio ? ' required' : '') + '>'
        + '<option value="">Selecione…</option>'
        + (c.opcoes || []).map(o => '<option value="' + esc(o) + '">'
            + esc((c.rotulos && c.rotulos[o]) || o) + '</option>').join('')
        + '</select>';
    } else if (c.tipo === 'textarea') {
      campo = '<textarea class="srv-form-textarea" id="' + id + '" rows="3"'
        + (c.obrigatorio ? ' required' : '') + '></textarea>';
    } else if (c.tipo === 'moeda') {
      campo = '<input type="text" class="srv-form-input" id="' + id + '" inputmode="decimal"'
        + ' placeholder="Ex: 40.000,00"' + (c.obrigatorio ? ' required' : '') + '>';
    } else {
      campo = '<input type="text" class="srv-form-input" id="' + id + '"'
        + (c.obrigatorio ? ' required' : '') + '>';
    }
    return '<div class="srv-form-group">' + rot + campo + '</div>';
  }

  function documentosHTML(item, anexos) {
    const doEdital = (item && item.docs ? item.docs : []).map(nome => ({
      nome: nome, obrigatorio: true, doEdital: true,
    }));
    const daPrestacao = docsDaPrestacao(item);
    const enviados = Array.isArray(anexos) ? anexos : [];
    const doRotulo = (nome, recusado) => enviados.find(a => a
      && (a.label || '') === nome
      && (recusado ? a.status === 'rejeitado' : a.status !== 'rejeitado'));

    const desenhar = (d, i) => {
      const ja = doRotulo(d.nome, false);
      const rej = doRotulo(d.nome, true);
      const arq = (a) => esc((a && (a.nome_original || a.name)) || 'arquivo enviado');

      const rotulo = '<label class="srv-form-label">' + esc(d.nome)
        + (d.obrigatorio ? ' <span class="pdc-req">*</span>' : '')
        + (d.doEdital ? ' <span class="pn-selo">edital</span>' : '')
        + (d.daPrestacao
            ? ' <span class="pn-selo pn-selo--prest">prestação de contas</span>' : '')
        + '</label>';

      const campo = '<input type="file" class="srv-form-input pn-arquivo"'
        + ' id="pn-doc-' + i + '"'
        + ' data-nome="' + esc(d.nome) + '"'
        + (d.obrigatorio && !ja ? ' data-obrigatorio="1"' : '')
        + (ja ? ' hidden' : '')
        + ' accept="application/pdf,image/*">';

      if (ja) {
        const aprovado = ja.status === 'aprovado';
        return '<div class="srv-form-group pn-doc-feito">' + rotulo
          + '<p class="pn-doc-ja">'
            + '<i class="fi ' + (aprovado ? 'fi-rr-check' : 'fi-rr-hourglass-end')
            + ' pn-doc-ic" aria-hidden="true"></i>'
            + '<span class="pn-doc-arq">' + arq(ja) + '</span>'
            + '<span class="pn-doc-sit">'
            + (aprovado ? 'aprovado pelo comitê' : 'entregue, em análise')
            + '</span>'
            + '<button type="button" class="pn-doc-trocar" data-trocar="pn-doc-' + i + '">'
            + 'Substituir</button>'
          + '</p>' + campo + '</div>';
      }

      if (rej) {
        return '<div class="srv-form-group pn-doc-recusado">' + rotulo
          + '<p class="pn-doc-ja pn-doc-ja--recusa">'
            + '<i class="fi fi-rr-cross-circle pn-doc-ic" aria-hidden="true"></i>'
            + '<span class="pn-doc-arq">' + arq(rej) + '</span>'
            + '<span class="pn-doc-sit">recusado'
            + (rej.justificativaRejeicao ? ': ' + esc(rej.justificativaRejeicao) : '')
            + ' — envie outro arquivo</span>'
          + '</p>' + campo + '</div>';
      }

      return '<div class="srv-form-group">' + rotulo + campo + '</div>';
    };

    return doEdital.map(desenhar).join('')
      + (daPrestacao.length
          ? '<p class="pn-doc-antecipa">A prestação de contas vai pedir os '
            + 'documentos abaixo. Se a despesa já foi feita, anexe agora — '
            + '<strong>não é obrigatório</strong> e não segura o envio do pedido.</p>'
          : '')
      + daPrestacao.map((d, i) => desenhar(d, doEdital.length + i)).join('')
      + DOCUMENTOS.map((d, i) =>
          desenhar(d, doEdital.length + daPrestacao.length + i)).join('');
  }

  const MODOS = {
    missao:         { pais: 'destino', datas: 1, pessoas: 1, diarias: 1, seguro: 1, passagem: 1 },
    diarias:        { pais: 'destino', datas: 1, pessoas: 1, diarias: 1 },
    passagem:       { pais: 'destino', datas: 1, pessoas: 1, passagem: 1 },

    seguro:         { datas: 1, pessoas: 1, seguro: 1 },
    diarias_brasil: { pais: 'origem', brasil: 1, datas: 1, pessoas: 1, diarias: 1,
                      grupoFixo: 'B' },
    bolsa_exterior: { pais: 'destino', meses: 1, bolsa: 1 },

    bolsa_brasil:   { meses_tabela: 1 },
  };

  const REF = { paises: [], estados: [], municipios: null, uf: null };

  function chave(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  const PAIS_ALIAS = {
    'bosnia e herzegovina': 'Bósnia-Herzegóvina',
    'brunei': 'Brunei Darussalam',
    'burkina faso': 'Burkina-Fasso',
    'djibouti': 'Djibuti',
    'emirados arabes unidos': 'Emirados Árabes',
    'eslovaquia': 'República Eslovaca',
    'eswatini': 'Suazilândia',
    'ilhas salomao': 'Salomão',
    'kuwait': 'Kuaite',
    'macedonia do norte': 'Macedônia',
    'mianmar': 'Myanmar',
    'quirguistao': 'República Quirguiz',
    'republica centro africana': 'Rep. Centro Africana',
    'republica da coreia': 'Coréia do Sul',
    'republica do congo': 'Congo',
    'russia federacao russa': 'Rússia',
    'seichelles': 'Seicheles',
    'singapura': 'Cingapura',
    'togo': 'República Togolesa',
  };

  function grupoDoPais(nome) {
    const tabela = (window.CGT_TABELAS || {}).paises || {};
    if (tabela[nome]) return tabela[nome];
    const k = chave(nome);
    const porChave = {};
    Object.keys(tabela).forEach(p => { porChave[chave(p)] = tabela[p]; });
    if (porChave[k]) return porChave[k];
    const apelido = PAIS_ALIAS[k];
    return (apelido && tabela[apelido]) || null;
  }

  function paisesParaSelect(papelDoPais) {
    const T = window.CGT_TABELAS || {};
    const doIbge = (REF.paises || []).map(p => p.nome).filter(Boolean);
    const vistos = new Set(doIbge.map(chave));
    const soDaPortaria = Object.keys(T.paises || {})
      .filter(p => !vistos.has(chave(p)) && !PAIS_ALIAS[chave(p)]
                   && !Object.values(PAIS_ALIAS).includes(p));

    const lista = doIbge.length ? doIbge.concat(soDaPortaria)
                                : Object.keys(T.paises || {});

    const podados = papelDoPais === 'destino'
      ? lista.filter(p => chave(p) !== 'brasil') : lista;
    return podados.sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }

  const numBR = n => Number(n || 0).toLocaleString('pt-BR',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const emReais = n => 'R$ ' + numBR(n);

  function semCalculoHTML(item) {
    const corpo = item
      ? '<strong>Este item não tem tabela de cálculo.</strong> O edital não fixa '
        + 'valor para ele, então o <em>Valor</em> é digitado por você, com a '
        + 'cotação anexada. A conta automática — datas, país, diárias e câmbio — '
        + 'existe nos itens de missão, diária, passagem, seguro e bolsa no exterior.'
      : '<strong>Escolha o item acima.</strong> É o item que decide o que a conta '
        + 'pergunta: data de ida e volta, país de destino, número de pessoas — e é '
        + 'dele que sai o câmbio de orçamento do edital. A rubrica sozinha não '
        + 'basta, porque dentro de uma mesma rubrica há item com tabela e item sem.';
    return '<h4 class="pn-secao">Cálculo</h4>'
      + '<div class="pn-calc"><p class="pn-sem-calc">' + corpo + '</p></div>';
  }

  function calculoHTML(item) {
    const m = MODOS[item && item.calculo];
    if (!m) return semCalculoHTML(item);
    const T = window.CGT_TABELAS || {};
    const cx = (r) => '<div class="srv-form-group">' + r + '</div>';
    const rot = (id, t) => '<label class="srv-form-label" for="pn-c-' + id + '">' + t + '</label>';
    let h = '';

    if (m.pais) {

      h += cx(rot('pais', m.pais === 'origem' ? 'País de origem' : 'País de destino')
        + '<select class="srv-form-input" id="pn-c-pais">'
        + '<option value="">Selecione…</option>'
        + paisesParaSelect(m.pais).map(p => {
            const g = grupoDoPais(p);
            const sufixo = (m.grupoFixo || !T.diaria_usd) ? ''
              : (g ? ' — Grupo ' + g + ' · US$ ' + T.diaria_usd[g] + '/dia'
                   : ' — sem grupo na Portaria 132/2016');
            return '<option value="' + esc(p) + '">' + esc(p) + esc(sufixo) + '</option>';
          }).join('')
        + '</select>');
    }

    if (m.brasil) {
      h += '<div class="pn-par">'
        + cx(rot('uf', 'Estado da atividade (Brasil)')
            + '<select class="srv-form-input" id="pn-c-uf">'
            + '<option value="">Selecione…</option>'
            + (REF.estados || []).map(e => '<option value="' + esc(e.sigla) + '">'
                + esc(e.sigla + ' — ' + e.nome) + '</option>').join('')
            + '</select>')
        + cx(rot('municipio', 'Município')
            + '<select class="srv-form-input" id="pn-c-municipio" disabled>'
            + '<option value="">Escolha o estado primeiro…</option>'
            + '</select>')
        + '</div>';
    } else if (m.pais) {
      h += cx(rot('cidade', m.bolsa ? 'Cidade da instituição de destino' : 'Cidade')
        + '<input type="text" class="srv-form-input" id="pn-c-cidade">');
    }

    if (m.datas) {
      h += '<div class="pn-par">'
        + cx(rot('ida', 'Data de ida')
            + '<input type="date" class="srv-form-input" id="pn-c-ida">')
        + cx(rot('volta', 'Data de volta')
            + '<input type="date" class="srv-form-input" id="pn-c-volta">')
        + '</div>';
    }

    if (m.meses_tabela) {
      const tab = (item && item.tabela_meses) || {};

      const chaves = Object.keys(tab).sort((a, b) => Number(a) - Number(b));
      h += '<div class="pn-par">'
        + cx(rot('inicio', 'Início previsto')
            + '<input type="date" class="srv-form-input" id="pn-c-inicio">')
        + cx(rot('meses', 'Tempo de bolsa')
            + '<select class="srv-form-input" id="pn-c-meses">'
            + '<option value="">Escolha…</option>'
            + chaves.map(k => '<option value="' + esc(k) + '">'
                + esc(numBR(Number(k)).replace(',00', ''))
                + (Number(k) === 1 ? ' mês' : ' meses')
                + ' — ' + esc(fmtMoeda(tab[k])) + '</option>').join('')
            + '</select>')
        + '</div>';
    }

    if (m.meses) {
      h += '<div class="pn-par">'
        + cx(rot('inicio', 'Início previsto')
            + '<input type="date" class="srv-form-input" id="pn-c-inicio">')

        + cx(rot('meses', 'Meses de bolsa')
            + '<input type="number" min="0.5" step="0.5" class="srv-form-input" id="pn-c-meses">')
        + '</div>';
    }

    if (m.pessoas) {
      h += cx(rot('pessoas', 'Pessoas nesta missão')
        + '<input type="number" min="1" value="1" class="srv-form-input" id="pn-c-pessoas">');
    }

    if (m.passagem) {
      h += cx(rot('passagem', 'Passagem por pessoa (R$)')
        + '<input type="text" inputmode="decimal" placeholder="Ex: 4.500,00"'
        + ' class="srv-form-input" id="pn-c-passagem">'
        + '<span class="pn-dica">Valor de mercado para o destino — o edital não '
        + 'fixa teto. Classe econômica.</span>');
    }

    if (m.bolsa) {
      h += cx(rot('mensalidade', 'Mensalidade (US$/mês)')
        + '<input type="number" min="0" step="10" class="srv-form-input" id="pn-c-mensalidade"'
        + ' value="' + (item.mensalidade_usd || '') + '">'
        + (item.mensalidade_usd ? '' : '<span class="pn-dica">O levantamento não '
            + 'confirmou o valor desta modalidade — confira na Portaria 1/2020, '
            + 'Anexo I, antes de orçar.</span>'));
      h += cx(rot('regiao', 'Região do destino (auxílio-deslocamento)')
        + '<select class="srv-form-input" id="pn-c-regiao"><option value="">Selecione…</option>'
        + Object.keys(T.deslocamento_usd || {}).map(r =>
            '<option value="' + esc(r) + '">' + esc(r)
            + ' — US$ ' + T.deslocamento_usd[r] + '</option>').join('')
        + '</select>');

      h += '<label class="pn-check"><input type="checkbox" id="pn-c-altocusto">'
        + '<span>O <em>campus</em> de destino fica em cidade de <strong>alto custo</strong>'
        + ' — adicional localidade de US$ ' + (T.adicional_localidade_usd_mes || 400)
        + '/mês (Portaria 315/2024). Vale o endereço do campus, não o da moradia.'
        + '</span></label>';
    }

    const premissa = m.bolsa ? T.cambio_bolsa_exterior : T.cambio_custeio;
    h += cx(rot('cambio', 'Câmbio do pedido — dólar do dia (R$ por US$)')
      + '<input type="text" class="srv-form-input pn-travado" id="pn-c-cambio"'
      + ' readonly tabindex="-1" aria-readonly="true"'
      + ' data-fonte="edital" data-premissa="' + numBR(premissa) + '"'
      + ' title="Cotação do Banco Central — não se digita"'
      + ' value="' + numBR(premissa) + '">'
      + '<span class="pn-dica" id="pn-c-ptax">Consultando o dólar de hoje no '
      + 'Banco Central…</span>');

    return '<h4 class="pn-secao">Cálculo</h4><div class="pn-calc">' + h
      + '<div class="pn-conta" id="pn-conta"></div></div>';
  }

  let ptax = null;

  async function buscarPtax() {
    if (ptax !== null) return ptax;
    const p = n => String(n).padStart(2, '0');
    const fmt = d => p(d.getMonth() + 1) + '-' + p(d.getDate()) + '-' + d.getFullYear();
    const url = 'https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/'
      + 'CotacaoDolarPeriodo(dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)'
      + '?@dataInicial=%27' + fmt(new Date(Date.now() - 10 * 86400000)) + '%27'
      + '&@dataFinalCotacao=%27' + fmt(new Date()) + '%27'
      + '&$format=json&$top=200';
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      const v = (j.value || []).filter(x => x.cotacaoVenda);
      const ultimo = v[v.length - 1];
      if (!ultimo) throw new Error('sem cotação na janela');
      ptax = { valor: Number(ultimo.cotacaoVenda),
               dia: String(ultimo.dataHoraCotacao || '').slice(0, 10) };
    } catch (e) {
      console.warn('[CGT] PTAX indisponível:', e && e.message ? e.message : e);
      ptax = false;
    }
    return ptax;
  }

  async function pintarPtax(modal, item) {
    if (!modal.querySelector('#pn-c-ptax')) return;
    const c = await buscarPtax();

    const alvo = modal.querySelector('#pn-c-ptax');
    const campo = modal.querySelector('#pn-c-cambio');
    if (!alvo || !campo) return;
    const premissa = campo.dataset.premissa || '';

    if (!c) {

      alvo.innerHTML = '<strong>Não foi possível consultar o dólar de hoje</strong> no '
        + 'Banco Central. O valor está fechado em <strong>R$ ' + esc(premissa)
        + '</strong>, a premissa do edital que dimensionou a proposta — não é a taxa '
        + 'do dia. Confira antes de enviar.';
      return;
    }

    const taxa = Number(c.valor).toLocaleString('pt-BR',
      { minimumFractionDigits: 4, maximumFractionDigits: 4 });
    campo.value = taxa;
    campo.dataset.fonte = 'ptax';
    campo.dataset.dia = c.dia;

    const d = c.dia.split('-');
    alvo.innerHTML = 'Cotação de fechamento do Banco Central em <strong>'
      + esc(d[2] + '/' + d[1] + '/' + d[0]) + '</strong> — é por ela que a CAPES '
      + 'converte o pagamento. Para referência, o edital dimensionou a proposta a '
      + 'R$ ' + esc(premissa) + ' por dólar.';

    pintarConta(modal, item);
  }

  function calcular(modal, item) {
    const m = MODOS[item && item.calculo];
    if (!m) return null;
    const T = window.CGT_TABELAS || {};
    const val = k => {
      const e = modal.querySelector('#pn-c-' + k);
      return e ? String(e.value || '') : '';
    };
    const marcado = k => {
      const e = modal.querySelector('#pn-c-' + k);
      return !!(e && e.checked);
    };

    const cambio = moedaParaNumero(val('cambio'))
      || (m.bolsa ? T.cambio_bolsa_exterior : T.cambio_custeio) || 1;

    const campoCambio = modal.querySelector('#pn-c-cambio');
    const cambioFonte = (campoCambio && campoCambio.dataset.fonte) || 'edital';
    const cambioDia = (campoCambio && campoCambio.dataset.dia) || '';
    const pessoas = Math.max(1, parseInt(val('pessoas'), 10) || 1);
    const linhas = [], avisos = [];
    let usd = 0, reais = 0;

    let dias = 0;
    if (m.datas && val('ida') && val('volta')) {
      dias = Math.round((Date.parse(val('volta')) - Date.parse(val('ida'))) / 86400000) + 1;
      if (dias <= 0) { avisos.push('A data de volta está antes da ida.'); dias = 0; }
      else if (dias < T.missao_dias_min || dias > T.missao_dias_max) {
        avisos.push('São ' + dias + ' dias. O edital orienta missões de '
          + T.missao_dias_min + ' a ' + T.missao_dias_max + ' dias.');
      }
    }

    if (m.diarias) {
      const g = m.grupoFixo || grupoDoPais(val('pais'));

      const q = Math.max(0, dias - 1);

      if (!g && !val('pais')) {
        avisos.push('Escolha o país: é ele que decide o valor da diária.');
      } else if (!g) {
        avisos.push('A Portaria 132/2016 não traz grupo de diária para "'
          + val('pais') + '". Confirme o enquadramento com o Comitê '
          + 'Administrativo antes de orçar as diárias.');
      } else if (!q) avisos.push('Informe ida e volta para o sistema contar as diárias.');
      else {
        const dia = (T.diaria_usd || {})[g] || 0;
        usd += q * dia;
        linhas.push({
          rotulo: 'Diárias',
          detalhe: dias + ' dias = ' + q + ' diárias (o 1º e o último valem ½)'
            + ' × US$ ' + dia + (m.grupoFixo
                ? ' — Grupo B, art. 3º da Portaria 132/2016'
                : ' — Grupo ' + g),
          brl: q * dia * cambio,
        });
      }
    }

    if (m.seguro) {
      const s = T.seguro_missao_usd || 0;
      usd += s;
      linhas.push({ rotulo: 'Seguro-saúde',
        detalhe: 'US$ ' + s + ' por missão', brl: s * cambio });
    }

    if (m.passagem) {
      const p = moedaParaNumero(val('passagem')) || 0;
      if (!p) avisos.push('Informe a passagem — o edital pede valor de mercado para o destino.');
      reais += p;
      linhas.push({ rotulo: 'Passagem',
        detalhe: 'valor de mercado, ida e volta', brl: p });
    }

    if (m.meses_tabela) {
      const tab = (item && item.tabela_meses) || {};
      const chave = String(val('meses') || '');
      const valor = Number(tab[chave]) || 0;
      if (!valor) {
        avisos.push('Escolha o tempo de bolsa — o valor sai da tabela do Anexo VII.');
      } else {

        reais += valor;
        linhas.push({
          rotulo: 'Pacote da bolsa',
          detalhe: numBR(Number(chave)).replace(',00', '')
                 + (Number(chave) === 1 ? ' mês' : ' meses')
                 + ' — mensalidade, instalação, deslocamento e seguro (Anexo VII)',
          brl: valor,
        });
      }
    }

    if (m.bolsa) {
      const meses = Number(String(val('meses')).replace(',', '.')) || 0;
      const mens = Number(val('mensalidade')) || 0;
      if (!mens) avisos.push('Informe a mensalidade da modalidade (Portaria 1/2020, Anexo I).');
      if (!meses) avisos.push('Informe quantos meses dura a bolsa.');
      if (meses && mens) {
        usd += meses * mens;
        linhas.push({ rotulo: 'Mensalidades',
          detalhe: numBR(meses).replace(',00', '') + ' × US$ ' + numBR(mens),
          brl: meses * mens * cambio });
      }
      if (mens) {

        usd += mens;
        linhas.push({ rotulo: 'Auxílio-instalação',
          detalhe: 'parcela única, igual à mensalidade', brl: mens * cambio });
      }
      const seg = T.seguro_bolsa_usd || 0;
      usd += seg;
      linhas.push({ rotulo: 'Seguro-saúde',
        detalhe: 'US$ ' + seg + ', parcela única (condição solteiro)', brl: seg * cambio });

      const d = (T.deslocamento_usd || {})[val('regiao')] || 0;
      if (!d) avisos.push('Escolha a região do destino para entrar o auxílio-deslocamento.');
      else {
        usd += d;
        linhas.push({ rotulo: 'Auxílio-deslocamento',
          detalhe: val('regiao') + ' — US$ ' + d, brl: d * cambio });
      }

      if (marcado('altocusto') && meses) {
        const a = meses * (T.adicional_localidade_usd_mes || 0);
        usd += a;
        linhas.push({ rotulo: 'Adicional localidade',
          detalhe: numBR(meses).replace(',00', '') + ' × US$ '
            + T.adicional_localidade_usd_mes + ' — cidade de alto custo',
          brl: a * cambio });
      }

      avisos.push('O teto por bolsa do Anexo VI usa médias ponderadas por '
        + 'destino, e não a soma dos benefícios de uma pessoa: é normal esta '
        + 'conta dar diferente do teto.');
    }

    const porPessoa = usd * cambio + reais;
    return { modo: item.calculo, linhas, avisos, cambio, cambioFonte, cambioDia,
             pessoas, dias, porPessoa, total: porPessoa * pessoas };
  }

  function pintarConta(modal, item) {
    const el = modal.querySelector('#pn-conta');
    if (!el) return;
    const c = calcular(modal, item);
    if (!c) { el.innerHTML = ''; return; }

    const corpo = c.linhas.map(l => '<tr><th>' + esc(l.rotulo) + '</th>'
      + '<td class="pn-conta-det">' + esc(l.detalhe) + '</td>'
      + '<td class="pn-conta-num">' + esc(emReais(l.brl)) + '</td></tr>').join('');

    const fecho = c.pessoas > 1
      ? '<tr class="pn-conta-sub"><th>Por pessoa</th><td></td>'
        + '<td class="pn-conta-num">' + esc(emReais(c.porPessoa)) + '</td></tr>'
        + '<tr class="pn-conta-tot"><th>' + c.pessoas + ' pessoas</th><td></td>'
        + '<td class="pn-conta-num">' + esc(emReais(c.total)) + '</td></tr>'
      : '<tr class="pn-conta-tot"><th>Total</th><td></td>'
        + '<td class="pn-conta-num">' + esc(emReais(c.total)) + '</td></tr>';

    el.innerHTML = (c.linhas.length
        ? '<table class="pn-conta-tab"><tbody>' + corpo + fecho + '</tbody></table>'
        : '<p class="pn-conta-vazio">Preencha os campos acima — o valor aparece aqui.</p>')
      + c.avisos.map(a => '<p class="pn-conta-aviso">' + esc(a) + '</p>').join('')

      + '<p class="pn-conta-nota">Convertido a <strong>R$ '
      + esc(Number(c.cambio).toLocaleString('pt-BR',
          { minimumFractionDigits: 4, maximumFractionDigits: 4 }))
      + '</strong> por dólar — '
      + (c.cambioFonte === 'ptax'
          ? 'cotação de fechamento do Banco Central'
            + (c.cambioDia ? ' em ' + esc(c.cambioDia.split('-').reverse().join('/')) : '')
            + '. A conversão do pagamento usa a taxa da data em que ele sair, '
            + 'então o valor final ainda pode variar.'
          : '<strong>premissa do edital</strong>, e não a taxa do dia: a consulta ao '
            + 'Banco Central não respondeu. Confira o câmbio antes de enviar.')
      + '</p>';

    const campo = modal.querySelector('#pn-valor');
    if (campo && c.total > 0) campo.value = numBR(c.total);
  }

  const AVISO_RUBRICA = {
    bolsas: '<strong>Esta rubrica não move dinheiro da Rede.</strong> A CAPES '
      + 'paga a bolsa direto ao bolsista — mensalidade, passagem e seguro do '
      + 'Anexo VII nunca transitam pela conta do projeto. O que se faz aqui é '
      + '<strong>indicar o bolsista e usar a cota da Rede</strong>; o valor '
      + 'serve para dimensionar e acompanhar, não para desembolsar.',
  };

  function avisoRubricaHTML(rubrica) {
    const t = AVISO_RUBRICA[rubrica];
    return t ? '<div class="pn-guia-rubrica">' + t + '</div>' : '';
  }

  function guiaHTML(rubrica, item, escondidos, procedimentos, donoDosEscondidos) {
    const lista = (t, arr) => arr && arr.length
      ? '<h4>' + t + '</h4><ul>'
        + arr.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>'
      : '';

    if (!item) {
      const ved = (window.CGT_PEDIDO_VEDADOS || {})[rubrica] || [];

      const proc = procedimentos || [];
      const procHTML = proc.length
        ? '<h4>Desta rubrica, mas não se pede aqui</h4>'
          + '<ul class="pn-guia-proc">'
          + proc.map(p => '<li><strong>' + esc(p.item) + '</strong>'
              + (p.porque_nao ? '<span>' + esc(p.porque_nao) + '</span>' : '') + '</li>').join('')
          + '</ul>'
        : '';

      const nota = escondidos
        ? '<div class="guidelines-obs">Outros ' + escondidos + ' item(ns) desta '
          + 'rubrica são pedidos ' + (donoDosEscondidos
              || 'pelo <strong>Comitê Gestor</strong> ou pelo '
                 + '<strong>Comitê Administrativo</strong>')
          + ' — saem de outro envelope do orçamento.</div>'
        : '';
      return avisoRubricaHTML(rubrica) + nota + (ved.length

          ? '<h4>Esta rubrica NÃO paga</h4><ul class="pn-guia-vedados">'
            + ved.map(v => '<li><strong>' + esc(v.item) + '</strong>'
                + (v.porque ? '<span>' + esc(v.porque) + '</span>' : '') + '</li>').join('')
            + '</ul>'
          : '<h4>Escolha a rubrica</h4><p>As regras e os documentos aparecem '
            + 'aqui assim que você escolher o que está pedindo.</p>')
        + procHTML
        + '<h4>Como proceder</h4>'
        + '<ol><li>Escolha a rubrica e o item.</li>'
        + '<li>Anexe os documentos que o edital pede para aquele item.</li>'
        + '<li>O Comitê Administrativo analisa e aprova ou devolve.</li>'
        + '<li>Acompanhe o andamento em Meus pedidos.</li></ol>';
    }

    return avisoRubricaHTML(rubrica) + '<h4>' + esc(item.item) + '</h4>'
      + (item.quem ? '<p><strong>Quem recebe:</strong> ' + esc(item.quem) + '</p>' : '')
      + (item.paga ? '<p><strong>Paga:</strong> ' + esc(item.paga) + '</p>' : '')
      + (item.valor ? '<p><strong>Valor:</strong> ' + esc(item.valor) + '</p>' : '')
      + (item.prazo ? '<p><strong>Prazo:</strong> ' + esc(item.prazo) + '</p>' : '')
      + (item.alerta ? '<p class="pn-guia-alerta">' + esc(item.alerta) + '</p>' : '')
      + lista('Guarde para a prestação de contas', item.contas)

      + '<div class="guidelines-obs"><strong>De onde sai o pedido:</strong> '
      + 'instituição e envelope do orçamento vêm do seu vínculo — não se '
      + 'escolhem aqui.</div>';
  }

  function esqueleto(ctx) {
    const anos = anosDe(ctx.rede);
    const campos = CAMPOS.map(c => c.chave === 'ano' ? Object.assign({}, c, { opcoes: anos }) : c);

    const L = '<div id="pn-guia">' + guiaHTML('', null) + '</div>';

    const anoAtual = new Date().getFullYear();
    const anosOpts = anos.length
      ? anos.map(a => '<option value="' + esc(String(a)) + '"' + (String(a) === String(anoAtual) ? ' selected' : '') + '>' + esc(String(a)) + '</option>').join('')
      : '<option value="' + anoAtual + '" selected>' + anoAtual + '</option>';
    const fixos = ''
      + '<div class="pn-fixos pn-perfil-novo">'
        + '<div><dt>Solicitante</dt><dd>' + esc(ctx.sessao.nome || ctx.sessao.uid || '—') + '</dd></div>'
        + '<div><dt>Instituição</dt><dd>' + esc(ctx.sessao.ies_origem || '—') + '</dd></div>'
        + '<div class="pn-fixos-exercicio"><dt>Exercício</dt><dd>'
            + '<select id="pn-ano" class="pn-ano-select" aria-label="Exercício">' + anosOpts + '</select>'
        + '</dd></div>'
      + '</div>';

    const fRubrica = campos.find(c => c.chave === 'rubrica');
    const fItem    = campos.find(c => c.chave === 'item');
    const fDesc    = campos.find(c => c.chave === 'descricao');
    const fValor   = campos.find(c => c.chave === 'valor');
    const fTema    = campos.find(c => c.chave === 'tema');
    const fPlano   = campos.find(c => c.chave === 'plano_acao');
    const MISSAO_CHAVES = ['nome_viajante','pais_destino','cidade_destino','data_ida','data_volta','passagem_valor','diarias_total','seguro_saude'];
    const BENEF_CHAVES  = ['beneficiario','beneficiario_email','beneficiario_vinculo'];
    const fMissao  = campos.filter(c => MISSAO_CHAVES.includes(c.chave));
    const fBenef   = campos.filter(c => BENEF_CHAVES.includes(c.chave));
    const fOthers  = campos.filter(c => !['rubrica','item','ano','valor','descricao','tema','plano_acao',...MISSAO_CHAVES,...BENEF_CHAVES].includes(c.chave));

    const sec = (num, titulo, corpo) =>
        '<div class="pn-sec">'
        + '<div class="pn-sec-label"><span class="pn-sec-num">' + num + '</span>' + titulo + '</div>'
        + '<div class="pn-sec-corpo">' + corpo + '</div>'
        + '</div>';

    const campo = (id, label, tipo, placeholder, opcoes, obrigatorio) => {
      const req = obrigatorio ? ' <span class="pdc-req">*</span>' : '';
      const cls = 'srv-form-input' + (tipo === 'textarea' ? ' srv-form-textarea' : '');
      let inp;
      if (tipo === 'select') {
        inp = '<select class="' + cls + '" id="' + id + '">'
            + '<option value="">Selecione a categoria…</option>'
            + (opcoes || []).map(o => '<option value="' + esc(o) + '">' + esc(o) + '</option>').join('')
            + '</select>';
      } else if (tipo === 'textarea') {
        inp = '<textarea class="' + cls + '" id="' + id + '" placeholder="' + esc(placeholder || '') + '"></textarea>';
      } else {
        inp = '<input type="' + (tipo === 'data' ? 'date' : tipo === 'moeda' ? 'text' : 'text') + '" class="' + cls + '" id="' + id + '"'
            + (placeholder ? ' placeholder="' + esc(placeholder) + '"' : '')
            + '>';
      }
      return '<div class="srv-form-group">'
           + '<label class="srv-form-label" for="' + id + '">' + esc(label) + req + '</label>'
           + inp
           + '</div>';
    };

    const RUB_DESC = {
      missoes_trabalho:    'Viagens, passagens e diárias no exterior',
      manutencao_projetos: 'Custeio, serviços e material de consumo',
      bolsas:              'Indicação e acompanhamento de bolsistas',
      acoes_institucionais:'Eventos, workshops e ações da rede',
    };

    const rubOpcoes = ((fRubrica && fRubrica.opcoes) || [])
      .filter(o => o !== 'bolsas' && o !== 'acoes_institucionais');
    const rubRotulos = (fRubrica && fRubrica.rotulos) || {};
    const rubricaBloco = '<div class="srv-form-group pn-rub-grupo">'
      + '<select id="pn-rubrica" hidden' + (fRubrica && fRubrica.obrigatorio ? ' required' : '') + '>'
          + '<option value="">Selecione…</option>'
          + rubOpcoes.map(o => '<option value="' + esc(o) + '">' + esc(rubRotulos[o] || o) + '</option>').join('')
      + '</select>'
      + '<div class="pn-rub-cards" role="radiogroup">'
          + rubOpcoes.map(o =>
              '<label class="pn-rub-card">'
              + '<input type="radio" class="pn-rub-radio" name="pn-rub-radio" value="' + esc(o) + '" aria-label="' + esc(rubRotulos[o] || o) + '">'
              + '<div class="pn-rub-card-body">'
                  + '<div class="pn-rub-text">'
                      + '<div class="pn-rub-name">' + esc(rubRotulos[o] || o) + '</div>'
                      + (RUB_DESC[o] ? '<div class="pn-rub-desc">' + esc(RUB_DESC[o]) + '</div>' : '')
                  + '</div>'
                  + '<div class="pn-rub-dot" aria-hidden="true"></div>'
              + '</div>'
              + '</label>'
          ).join('')
      + '</div>'
    + '</div>';

    const blocoMissao = '<div id="pn-bloco-missao" hidden>'
      + campo('pn-nome_viajante', 'Nome do Viajante', 'texto', 'Nome completo do viajante', null, true)
      + '<div class="pn-par">'
          + campo('pn-pais_destino', 'País de Destino', 'texto', 'Ex: Portugal, Alemanha…', null, true)
          + campo('pn-cidade_destino', 'Cidade', 'texto', 'Cidade de destino', null, true)
      + '</div>'
      + '<div class="pn-par">'
          + campo('pn-data_ida', 'Data de Ida', 'data', '', null, true)
          + campo('pn-data_volta', 'Data de Volta', 'data', '', null, true)
      + '</div>'
      + '<div class="pn-par">'
          + campo('pn-passagem_valor', 'Passagem Aérea (R$)', 'moeda', 'R$ 0,00', null, false)
          + campo('pn-diarias_total', 'Total de Diárias (R$)', 'moeda', 'R$ 0,00', null, false)
          + campo('pn-seguro_saude', 'Seguro Saúde (R$)', 'moeda', 'R$', null, false)
      + '</div>'
      + '<div id="pn-calculo" hidden></div>'
    + '</div>';

    const blocoManutencao = '<div id="pn-bloco-manutencao" hidden>'
      + '<div class="srv-form-group">'
          + '<label class="srv-form-label" for="pn-item">Categoria de Custeio <span class="pdc-req">*</span></label>'
          + '<select class="srv-form-input" id="pn-item"><option value="">Selecione a categoria…</option></select>'
      + '</div>'
      + campo('pn-descricao', 'Descrição Específica do Item / Serviço', 'textarea', 'Descreva o item, serviço ou evento…', null, true)
      + campo('pn-valor', 'Valor Total Solicitado', 'moeda', 'R$ 0,00', null, true)
    + '</div>';

    const temasOpts = (ctx.temas || [])
      .map(t => '<option value="' + esc(t.nome || t.id) + '">' + esc(t.titulo || t.nome || t.id) + '</option>')
      .join('');
    const corpoS1 = '<div class="srv-form-group">'
        + '<label class="srv-form-label" for="pn-tema">Tema Estratégico <span class="pdc-req">*</span></label>'
        + '<select class="srv-form-input" id="pn-tema" required>'
            + '<option value="">Selecione o tema…</option>'
            + temasOpts
        + '</select>'
      + '</div>'
      + '<div class="srv-form-group">'
        + '<label class="srv-form-label" for="pn-plano_acao">Plano de Ação <span class="pdc-req">*</span></label>'
        + '<select class="srv-form-input" id="pn-plano_acao" required>'
            + '<option value="">Selecione primeiro o tema…</option>'
        + '</select>'
      + '</div>';

    const corpoS2 = rubricaBloco + blocoMissao + blocoManutencao;

    const uploadInput = (idx, nome, obrigatorio) => {
      const ja  = (ctx.anexos || []).find(a => a && (a.label || '') === nome && a.status !== 'rejeitado');
      const rej = (ctx.anexos || []).find(a => a && (a.label || '') === nome && a.status === 'rejeitado');
      const rot = '<label class="srv-form-label">' + esc(nome)
        + (obrigatorio ? ' <span class="pdc-req">*</span>' : '') + '</label>';
      const inp = '<input type="file" class="srv-form-input pn-arquivo"'
        + ' id="pn-doc-' + idx + '" data-nome="' + esc(nome) + '"'
        + (obrigatorio && !ja ? ' data-obrigatorio="1"' : '')
        + (ja ? ' hidden' : '') + ' accept="application/pdf,image/*">';
      if (ja) {
        const ok = ja.status === 'aprovado';
        return '<div class="srv-form-group pn-doc-feito">' + rot
          + '<p class="pn-doc-ja"><i class="fi ' + (ok ? 'fi-rr-check' : 'fi-rr-hourglass-end') + ' pn-doc-ic" aria-hidden="true"></i>'
          + '<span class="pn-doc-arq">' + esc(ja.nome_original || ja.name || 'arquivo enviado') + '</span>'
          + '<span class="pn-doc-sit">' + (ok ? 'aprovado pelo comitê' : 'entregue, em análise') + '</span>'
          + '<button type="button" class="pn-doc-trocar" data-trocar="pn-doc-' + idx + '">Substituir</button>'
          + '</p>' + inp + '</div>';
      }
      if (rej) {
        return '<div class="srv-form-group pn-doc-recusado">' + rot
          + '<p class="pn-doc-ja pn-doc-ja--recusa"><i class="fi fi-rr-cross-circle pn-doc-ic" aria-hidden="true"></i>'
          + '<span class="pn-doc-arq">' + esc(rej.nome_original || rej.name || 'arquivo') + '</span>'
          + '<span class="pn-doc-sit">recusado' + (rej.justificativaRejeicao ? ': ' + esc(rej.justificativaRejeicao) : '') + ' — envie outro</span>'
          + '</p>' + inp + '</div>';
      }
      return '<div class="srv-form-group">' + rot + inp + '</div>';
    };

    const docsMissao = [
      { nome: 'Plano de Trabalho da Missão (PDF)',               obrigatorio: true  },
      { nome: 'Cotação / Orçamento de Passagem Aérea (PDF)',     obrigatorio: true  },
      { nome: 'Carta de Convite ou Aceite da IES no Exterior (PDF)', obrigatorio: false },
    ];
    const docsManutencao = [
      { nome: 'Cotações / Propostas Comerciais (PDF)',           obrigatorio: true  },
      { nome: 'Termo de Referência ou Justificativa Técnica (PDF)', obrigatorio: true  },
    ];

    const corpo2 = '<div id="pn-anexos">'
      + '<div id="pn-docs-missao" hidden>'
          + docsMissao.map((d, i) => uploadInput(i, d.nome, d.obrigatorio)).join('')
      + '</div>'
      + '<div id="pn-docs-manutencao" hidden>'
          + docsManutencao.map((d, i) => uploadInput(docsMissao.length + i, d.nome, d.obrigatorio)).join('')
      + '</div>'
      + '<p class="pn-docs-aviso" id="pn-docs-aviso">Escolha a rubrica para ver os documentos exigidos.</p>'
    + '</div>';

    const corpo3 = fOthers.map(c => campoHTML(c)).join('');
    const corpo5 = fBenef.map(c => campoHTML(c)).join('');

    return ''
      + '<div class="srv-modal-header pn-header-novo">'
          + '<div class="pn-header-esq">'
              + '<div class="pn-header-icon" aria-hidden="true">'
                  + '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
                  + '<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>'
                  + '</svg>'
              + '</div>'
              + '<h3>Solicitação de Custeio (Missões e Manutenção)</h3>'
          + '</div>'
          + '<div class="srv-modal-actions">'
              + '<button type="button" class="dash-btn-cancelar" id="pn-cancelar">Cancelar</button>'
              + (temCodigo(ctx && ctx.id) ? ''
                 : '<button type="button" class="dash-btn-cancelar pn-btn-rascunho" id="pn-rascunho">'
                   + '<i class="fi fi-rr-disk" aria-hidden="true"></i> Salvar rascunho</button>')
              + '<button type="button" class="dash-btn-nova" id="pn-enviar">'
              + '<i class="fi fi-rr-paper-plane" aria-hidden="true"></i> '
              + (ctx && ctx.statusAnterior === 'devolvido' ? 'Reenviar para análise' : 'Enviar pedido')
              + '</button>'
          + '</div>'
          + '<button type="button" class="srv-modal-close" id="pn-fechar" title="Fechar" aria-label="Fechar">'
              + '<i class="fi fi-rr-cross" aria-hidden="true"></i></button>'
      + '</div>'
      + '<div class="srv-modal-body">'
          + '<div class="srv-panel-left">' + L + '</div>'
          + '<div class="srv-panel-right"><div class="srv-panel-right-inner">'
              + fixos
              + '<form id="pn-form">'
                  + sec(1, 'Escolha o Tema e o Plano de Ação', corpoS1)
                  + sec(2, 'Escolha entre Missões ou Manutenção', corpoS2)
                  + sec(3, 'Documentação e Comprovantes', corpo2)
                  + sec(4, 'Justificativa', corpo3)
                  + '<div id="pn-sec-beneficiario" hidden>' + sec(5, 'Beneficiário', corpo5) + '</div>'
              + '</form>'
              + '<p class="pn-status" id="pn-status" role="status"></p>'
          + '</div></div>'
      + '</div>';
  }

  function coletar(modal, ctx) {
    const anos = anosDe(ctx.rede);
    const campos = CAMPOS.map(c => c.chave === 'ano' ? Object.assign({}, c, { opcoes: anos }) : c);
    const dados = {};
    const faltando = [];
    const ilegiveis = [];
    const rubricaEl = modal.querySelector('#pn-rubrica');
    const rubricaAtual = rubricaEl ? String(rubricaEl.value || '').trim() : '';
    const eMissao = rubricaAtual === 'missoes_trabalho';

    campos.forEach(c => {
      const el = modal.querySelector('#pn-' + c.chave);
      const bruto = el ? String(el.value || '').trim() : '';
      const oculto = el && !!el.closest('[hidden]');
      if (c.obrigatorio && !oculto && !bruto) { faltando.push(c.label); }
      if (c.tipo !== 'moeda') { dados[c.chave] = bruto; return; }

      const n = moedaParaNumero(bruto);
      if (bruto && n === null) ilegiveis.push(c.label);
      dados[c.chave] = n === null ? 0 : n;
    });

    if (eMissao) {
      const reqMissao = [
        ['nome_viajante', 'Nome do Viajante'],
        ['pais_destino', 'País de Destino'],
        ['cidade_destino', 'Cidade'],
        ['data_ida', 'Data de Ida'],
        ['data_volta', 'Data de Volta'],
      ];
      reqMissao.forEach(([k, lbl]) => {
        if (!dados[k]) faltando.push(lbl);
      });
      if (!dados.valor) {
        dados.valor = Math.round(((dados.passagem_valor || 0) + (dados.diarias_total || 0) + (dados.seguro_saude || 0)) * 100) / 100;
      }
      if (!dados.descricao) {
        dados.descricao = `Missão de trabalho: ${dados.nome_viajante || 'Pesquisador'} (${dados.cidade_destino || ''}${dados.cidade_destino && dados.pais_destino ? '/' : ''}${dados.pais_destino || ''})`.trim();
      }
    }

    const item = itemEscolhido(modal);

    dados.item_id = item ? String(item.id || '') : '';
    if (item) dados.item = item.item;

    const conta = calcular(modal, item);
    if (conta) {
      const v = k => {
        const e = modal.querySelector('#pn-c-' + k);
        return e ? String(e.value || '') : '';
      };
      const cent = n => Math.round((n || 0) * 100) / 100;
      Object.assign(dados, {
        destino_pais: v('pais'),

        destino_cidade: v('cidade') || v('municipio'),
        destino_uf: v('uf'),
        data_ida: v('ida'),
        data_volta: v('volta'),
        data_inicio: v('inicio'),
        meses: Number(String(v('meses')).replace(',', '.')) || 0,
        participantes: conta.pessoas,

        calculo_campos: {
          pais: v('pais'), cidade: v('cidade'), uf: v('uf'), municipio: v('municipio'),
          ida: v('ida'), volta: v('volta'), inicio: v('inicio'), meses: v('meses'),
          pessoas: v('pessoas'), passagem: v('passagem'),
          mensalidade: v('mensalidade'), regiao: v('regiao'),
          altocusto: !!(modal.querySelector('#pn-c-altocusto') || {}).checked,
        },
        cambio: conta.cambio,

        cambio_fonte: conta.cambioFonte,
        cambio_data: conta.cambioDia || null,
        memoria_calculo: {
          modo: conta.modo,
          dias: conta.dias,
          cambio: conta.cambio,
          cambio_fonte: conta.cambioFonte,
          cambio_data: conta.cambioDia || null,
          linhas: conta.linhas.map(l => ({
            rotulo: l.rotulo, detalhe: l.detalhe, valor: cent(l.brl),
          })),
          por_pessoa: cent(conta.porPessoa),
          total: cent(conta.total),
        },
      });
    }

    return { dados, faltando, ilegiveis };
  }

  function nomeDoAnexo(rotulo, arquivo) {
    const carimbo = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
    const ext = (arquivo.name.match(/\.[A-Za-z0-9]{1,8}$/) || [''])[0].toLowerCase();
    const base = (rotulo || arquivo.name.replace(/\.[^.]*$/, '') || 'anexo')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Za-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60);
    return (base || 'anexo') + '_' + carimbo + '_'
      + Math.random().toString(36).slice(2, 6) + ext;
  }

  function redeAtual() {
    return (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || REDE || 'default';
  }

  async function subirAnexos(modal, ctx, id) {
    const anexos = (ctx.anexos || []).slice();
    const inputs = modal.querySelectorAll('.pn-arquivo');
    const token = localStorage.getItem('cgt_token');
    const rede = redeAtual();
    for (const inp of inputs) {
      if (!inp.files || !inp.files.length) continue;
      const f = inp.files[0];
      if (f.size >= MAX_BYTES) throw new Error('"' + f.name + '" passa de 10 MB.');
      if (!TIPOS_OK.test(f.type)) throw new Error('"' + f.name + '" não é PDF nem imagem.');
      const rotulo = inp.dataset.nome || '';
      for (let k = anexos.length - 1; k >= 0; k--) {
        const a = anexos[k];
        if (a && a.status === 'rejeitado' && (a.label || '') === rotulo) anexos.splice(k, 1);
      }
      const formData = new FormData();
      formData.append('file', f);
      formData.append('rede', rede);
      formData.append('categoria', 'pedidos');
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: token ? { 'Authorization': `Bearer ${token}` } : {},
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(formatarErroApi(err, res.status));
      }
      const data = await res.json();
      anexos.push({
        id: data.id,
        arquivo_id: data.id,
        label: rotulo,
        nome_original: data.nome_original || f.name,
      });
    }
    return anexos;
  }

  function calcularDiasMissao(dataIda, dataVolta) {
    if (!dataIda || !dataVolta) return 0;
    const d1 = new Date(dataIda + 'T00:00:00Z');
    const d2 = new Date(dataVolta + 'T00:00:00Z');
    if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return 0;
    return Math.round((d2.getTime() - d1.getTime()) / 86400000) + 1;
  }

  async function gravar(modal, ctx, status) {
    const { dados, faltando, ilegiveis } = coletar(modal, ctx);
    const status_el = modal.querySelector('#pn-status');

    if (ilegiveis.length) {
      status_el.textContent = 'Não entendi o valor em: ' + ilegiveis.join(', ')
        + '. Escreva como 40.000,00.';
      status_el.className = 'pn-status pn-erro';
      return false;
    }
    if (status === 'enviado' && faltando.length) {
      status_el.textContent = 'Falta preencher: ' + faltando.join(', ') + '.';
      status_el.className = 'pn-status pn-erro';
      return false;
    }
    if (status === 'enviado') {

      const itemDoModo = itemEscolhido(modal);
      const modoDoItem = MODOS[itemDoModo && itemDoModo.calculo];
      if (modoDoItem && modoDoItem.diarias && !modoDoItem.grupoFixo) {
        const paisEscolhido = (modal.querySelector('#pn-c-pais') || {}).value || '';
        if (paisEscolhido && !grupoDoPais(paisEscolhido)) {
          status_el.textContent = 'A Portaria 132/2016 não traz grupo de diária para "'
            + paisEscolhido + '", e sem grupo o sistema não calcula o valor. '
            + 'Procure o Comitê Administrativo para enquadrar o país antes de enviar.';
          status_el.className = 'pn-status pn-erro';
          return false;
        }
      }

      const jaVeio = new Set((ctx.anexos || [])
        .filter(a => a && a.status !== 'rejeitado')
        .map(a => a.label || ''));
      const semDoc = [...modal.querySelectorAll('.pn-arquivo[data-obrigatorio]')]
        .filter(i => !i.closest('[hidden]') && (!i.files || !i.files.length) && !jaVeio.has(i.dataset.nome))
        .map(i => i.dataset.nome);
      if (semDoc.length) {
        status_el.textContent = 'Falta anexar: ' + semDoc.join(', ') + '.';
        status_el.className = 'pn-status pn-erro';
        return false;
      }

      const recusados = (ctx.anexos || []).filter(a => a && a.status === 'rejeitado');
      if (recusados.length) {
        const campos = [...modal.querySelectorAll('.pn-arquivo')].filter(i => !i.closest('[hidden]'));
        const temCampo = new Set(campos.map(i => i.dataset.nome));
        const comArquivoNovo = new Set(campos.filter(i => i.files && i.files.length)
          .map(i => i.dataset.nome));
        const faltaTrocar = [...new Set(recusados
          .map(a => a.label || a.nome_original || a.name || 'documento'))]
          .filter(r => (temCampo.has(r) ? !comArquivoNovo.has(r) : comArquivoNovo.size === 0));
        if (faltaTrocar.length) {
          status_el.textContent = 'Foi recusado e precisa ser enviado de novo: '
            + faltaTrocar.join(', ') + '.';
          status_el.className = 'pn-status pn-erro';
          return false;
        }
      }
    }

    const escopo = window.CGT.escopoDeEscrita('pedidos', ctx.sessao);
    if (!escopo) {
      status_el.textContent = 'Seu vínculo não permite abrir pedido nesta rede.';
      status_el.className = 'pn-status pn-erro';
      return false;
    }

    status_el.textContent = status === 'enviado' ? 'Enviando…' : 'Salvando…';
    status_el.className = 'pn-status';

    const rede = redeAtual();
    const token = localStorage.getItem('cgt_token');
    let id = ctx.id;

    try {
      if (status === 'enviado' && !temCodigo(id)) {
        id = await proximoCodigo(ctx);
      } else if (!id) {
        id = 'RASC-' + new Date().toISOString().replace(/\D/g, '').slice(0, 14)
          + '-' + Math.random().toString(36).slice(2, 6);
      }

      const anexos = await subirAnexos(modal, ctx, id);
      ctx.anexos = anexos;
      const agora = new Date().toISOString();

      if (dados.rubrica === 'missoes_trabalho' && status === 'enviado') {
        const duracaoDias = (dados.memoria_calculo && Number(dados.memoria_calculo.dias) > 0)
          ? Number(dados.memoria_calculo.dias)
          : calcularDiasMissao(dados.data_ida, dados.data_volta);

        let instituicaoId = null;
        let temaId = null;
        let projetoId = null;
        if (dados.plano_acao || escopo.projeto_id) {
          projetoId = dados.plano_acao || escopo.projeto_id;
        } else if (dados.tema || escopo.tema_id || escopo.tema) {
          temaId = dados.tema || escopo.tema_id || escopo.tema;
        } else {
          instituicaoId = ctx.sessao.ies_origem || escopo.ies || 'COMITE_GESTOR';
        }

        const missaoPayload = {
          titulo: (dados.item || dados.descricao || (`Missão de Trabalho - ${dados.pais_destino || 'Exterior'}`)).slice(0, 255),
          descricao: dados.descricao || dados.observacoes || null,
          membro_nome: dados.nome_viajante || dados.beneficiario || ctx.sessao.nome || 'Pesquisador',
          pais_destino: dados.pais_destino || dados.destino_pais || '',
          duracao_dias: duracaoDias,
          auxilio_deslocamento: Boolean((dados.passagem_valor || 0) > 0),
          seguro_viagem: Boolean((dados.seguro_saude || 0) > 0),
          instituicao_id: instituicaoId,
          tema_id: temaId,
          projeto_id: projetoId,
          data_inicio: dados.data_ida || null,
          data_fim: dados.data_volta || null,
          valor_total: Number(dados.valor) || 0,
          origem_registro: 'SISTEMA_PEDIDOS',
          anexos: anexos.map(a => a.arquivo_id || a.id).filter(Boolean),
        };

        const res = await fetch(`/api/mobilidade/${encodeURIComponent(rede)}/missoes`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(missaoPayload),
        });
        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          throw new Error(formatarErroApi(errJson, res.status));
        }
        const missaoCriada = await res.json();
        ctx.id = (missaoCriada && missaoCriada.id) || id;

        status_el.textContent = `Missão ${ctx.id} registrada com sucesso!`;
        status_el.className = 'pn-status pn-ok';
        return true;
      }

      const nascendo = !ctx.id;
      const nivel = (itemEscolhido(modal) || {}).quem_pede === 'comite_gestor'
        ? 'comite_gestor'
        : (escopo.projeto_id ? 'projeto' : 'tema');

      const doc = Object.assign({},
        nascendo ? escopo : {},
        nascendo ? { ies: ctx.sessao.ies_origem || '', nivel: nivel } : {},
        {
          id: id,
          status: status,
          rubrica: dados.rubrica,
          tema: dados.tema,
          plano_acao: dados.plano_acao,
          ano: dados.ano,
          valor: dados.valor,
          descricao: dados.descricao,
          item: dados.item,
          item_id: dados.item_id,
          beneficiario: dados.beneficiario || dados.nome_viajante || '',
          beneficiario_email: (dados.beneficiario_email || '').trim().toLowerCase(),
          beneficiario_vinculo: dados.beneficiario_vinculo || null,
          obrigacoes: (itemEscolhido(modal) || {}).contas || [],
          observacoes: dados.observacoes,
          ...(dados.data_ida ? { data_ida: dados.data_ida } : {}),
          ...(dados.data_volta ? { data_volta: dados.data_volta } : {}),
          ...(dados.data_inicio ? { data_inicio: dados.data_inicio } : {}),
          ...(Number(dados.meses) > 0 ? { meses: Number(dados.meses) } : {}),
          campos_valores: Object.keys(dados).map(k => ({ nome: k, valor: dados[k] })),
          attachments: anexos,
          clientName: ctx.sessao.nome || '',
          clientContact: ctx.sessao.email || '',
          criadoPor: ctx.sessao.uid,
          ...(nascendo ? { criadoEm: agora } : {}),
          atualizadoEm: agora,
          historico: (ctx.historico || []).concat([{
            acao: status !== 'enviado' ? (nascendo ? 'rascunho_criado' : 'rascunho_salvo')
                : (ctx.statusAnterior === 'devolvido' ? 'pedido_reenviado' : 'pedido_enviado'),
            por: ctx.sessao.uid,
            por_nome: ctx.sessao.nome || '',
            em: agora,
          }]),
          ...(ctx.statusAnterior === 'devolvido' && status === 'enviado'
              ? { motivoDevolucao: null } : {}),
        });

      const url = ctx.id
        ? `/api/${encodeURIComponent(rede)}/pedidos/${encodeURIComponent(ctx.id)}`
        : `/api/${encodeURIComponent(rede)}/pedidos`;
      const method = ctx.id ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(doc),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(formatarErroApi(errJson, res.status));
      }
      const respJson = await res.json();
      ctx.id = (respJson && respJson.id) || id;

      status_el.textContent = status === 'enviado'
        ? 'Pedido ' + ctx.id + ' enviado. O Comitê Administrativo vai analisar.'
        : 'Rascunho salvo.';
      status_el.className = 'pn-status pn-ok';
      return true;
    } catch (e) {
      console.warn('[CGT] falha ao gravar pedido:', e);
      status_el.textContent = 'Não foi possível gravar: ' + (e && e.message ? e.message : String(e));
      status_el.className = 'pn-status pn-erro';
      return false;
    }
  }

  function ligarRubrica(modal, ctx = {}) {
    const rub = modal.querySelector('#pn-rubrica');
    const item = modal.querySelector('#pn-item');
    if (!rub || !item) return;

    function podeEsteItem(i) {
      const s = ctx.sessao || {};
      if (s.plataforma || s.papel === 'comite_administrativo') return true;
      if (s.papel === 'comite_gestor') return i.quem_pede !== 'coordenacao';
      return i.quem_pede !== 'comite_gestor';
    }

    const listaCrua = (r) => (window.CGT_PEDIDO_ITENS && window.CGT_PEDIDO_ITENS[r]) || [];

    function ehGasto(i) { return !!i && i.pedivel !== false; }

    function itensDa(r) {
      return listaCrua(r).filter(ehGasto).filter(podeEsteItem);
    }

    function escondidosEm(r) {
      const todos = listaCrua(r).filter(ehGasto);
      return todos.length - todos.filter(podeEsteItem).length;
    }

    function donoDosEscondidos() {
      return (ctx.sessao || {}).papel === 'comite_gestor'
        ? 'pelo <strong>Coordenador de Tema</strong> ou de <strong>Projeto</strong>'
        : 'pelo <strong>Comitê Gestor</strong>';
    }

    function procedimentosDe(r) {
      return listaCrua(r).filter(i => i && i.pedivel === false);
    }
    function achar() {

      const achado = window.CGT_PEDIDO_CATALOGO.acharPorId(item.value);
      if (achado && itensDa(rub.value).indexOf(achado) !== -1) return achado;
      return itensDa(rub.value).find(i => i.item === item.value) || null;
    }

    function pintarGuia() {
      const i = achar();
      const guia = modal.querySelector('#pn-guia');
      if (guia) guia.innerHTML = guiaHTML(rub.value, i, escondidosEm(rub.value),
                                          procedimentosDe(rub.value), donoDosEscondidos());

      const calc = modal.querySelector('#pn-calculo');
      if (calc) {
        calc.innerHTML = calculoHTML(i);
        pintarConta(modal, i);

        pintarPtax(modal, i);
      }
    }

    async function encherMunicipios(uf) {
      const sel = modal.querySelector('#pn-c-municipio');
      if (!sel) return;
      if (!uf) {
        sel.disabled = true;
        sel.innerHTML = '<option value="">Escolha o estado primeiro…</option>';
        return;
      }
      sel.disabled = true;
      sel.innerHTML = '<option value="">Carregando…</option>';
      const lista = window.CGT_LISTAS
        ? await window.CGT_LISTAS.municipios(uf).catch(() => []) : [];

      const agora = modal.querySelector('#pn-c-uf');
      if (!agora || agora.value !== uf) return;
      sel.innerHTML = '<option value="">Selecione…</option>'
        + lista.map(x => '<option value="' + esc(x.nome) + '">'
            + esc(x.nome) + '</option>').join('');
      sel.disabled = !lista.length;
      if (!lista.length) {
        sel.innerHTML = '<option value="">Não foi possível carregar os municípios</option>';
      }
    }

    const calc = modal.querySelector('#pn-calculo');
    if (calc) {
      const refazer = () => pintarConta(modal, achar());
      calc.addEventListener('input', refazer);
      calc.addEventListener('change', (ev) => {

        if (ev.target && ev.target.id === 'pn-c-uf') encherMunicipios(ev.target.value);
        refazer();
      });
    }

    [...rub.options].forEach(o => {
      if (o.value && !itensDa(o.value).length) o.remove();
    });

    rub.addEventListener('change', () => {
      const itens = itensDa(rub.value);

      item.innerHTML = '<option value="">Selecione…</option>'
        + itens.map(i => '<option value="' + esc(i.id) + '">'
            + esc(i.item) + '</option>').join('');
      item.disabled = !itens.length;
      pintarGuia();
    });
    item.addEventListener('change', pintarGuia);
    item.disabled = true;
  }

  async function preencher(modal, p) {
    if (!p) return;

    const põe = (id, v) => {
      const e = modal.querySelector('#' + id);
      if (!e || v === undefined || v === null || v === '') return e;
      const valor = String(v);
      if (e.tagName === 'SELECT'
          && ![...e.options].some(o => o.value === valor)) {
        const op = document.createElement('option');
        op.value = valor;

        op.textContent = valor + ' — do pedido salvo';
        e.appendChild(op);
      }
      e.value = valor;
      return e;
    };

    const rub = põe('pn-rubrica', p.rubrica);
    if (rub && p.rubrica) rub.dispatchEvent(new Event('change', { bubbles: true }));

    const itemCat = window.CGT_PEDIDO_CATALOGO.achar(p.rubrica, p);
    const item = põe('pn-item', (itemCat && itemCat.id) || p.item_id || p.item);
    if (item && p.item) item.dispatchEvent(new Event('change', { bubbles: true }));

    põe('pn-ano', p.ano);
    põe('pn-valor', typeof p.valor === 'number' ? numBR(p.valor) : p.valor);
    põe('pn-descricao', p.descricao);
    põe('pn-beneficiario', p.beneficiario);
    põe('pn-beneficiario_email', p.beneficiario_email);
    põe('pn-beneficiario_vinculo', p.beneficiario_vinculo);
    põe('pn-observacoes', p.observacoes);

    const c = p.calculo_campos || {};
    põe('pn-c-pais', c.pais || p.destino_pais);
    põe('pn-c-cidade', c.cidade || p.destino_cidade);
    põe('pn-c-ida', c.ida || p.data_ida);
    põe('pn-c-volta', c.volta || p.data_volta);
    põe('pn-c-inicio', c.inicio || p.data_inicio);
    põe('pn-c-meses', c.meses || p.meses);
    põe('pn-c-pessoas', c.pessoas || p.participantes);
    põe('pn-c-passagem', c.passagem);
    põe('pn-c-mensalidade', c.mensalidade);
    põe('pn-c-regiao', c.regiao);
    const alto = modal.querySelector('#pn-c-altocusto');
    if (alto) alto.checked = !!c.altocusto;

    const uf = c.uf || p.destino_uf;
    if (uf && modal.querySelector('#pn-c-uf')) {
      const sel = põe('pn-c-uf', uf);
      if (sel) {
        sel.dispatchEvent(new Event('change', { bubbles: true }));

        for (let i = 0; i < 40; i++) {
          const m = modal.querySelector('#pn-c-municipio');
          if (m && !m.disabled && m.options.length > 1) break;
          await new Promise(r => setTimeout(r, 50));
        }
        põe('pn-c-municipio', c.municipio || p.destino_cidade);
      }
    }

    const calc = modal.querySelector('#pn-calculo');
    if (calc) calc.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function anexosJaEnviadosHTML(anexos, jaEPedido) {
    if (!anexos || !anexos.length) return '';
    const recusados = anexos.filter(a => a && a.status === 'rejeitado');
    const item = (a) => {
      const nome = esc((a && (a.nome_original || a.label || a.name)) || '');
      if (!a || a.status !== 'rejeitado') return '<li>' + nome + '</li>';
      return '<li class="pn-anexo-recusado">' + nome + ' — <strong>recusado</strong>'
        + (a.justificativaRejeicao ? ': ' + esc(a.justificativaRejeicao) : '') + '</li>';
    };

    return (recusados.length
            ? '<div class="pn-anexos-antes pn-anexos-com-recusa">'
            : '<div class="pn-anexos-antes">')
      + '<strong>Já anexado neste ' + (jaEPedido ? 'pedido' : 'rascunho') + ':</strong><ul>'
      + anexos.map(item).join('')
      + '</ul><span>'
      + (recusados.length
          ? 'O que está <strong>recusado</strong> precisa ser enviado de novo — '
            + 'o arquivo antigo não serve, e o pedido não sai enquanto ele não '
            + 'for substituído.'
          : 'Continuam valendo. Só anexe de novo o que quiser acrescentar ou '
            + 'substituir.')
      + '</span></div>';
  }

  function antecipadosDe(p) {
    return ((p && p.attachments) || []).filter(a => a
      && (a.label === DOC_NOTA || a.label === DOC_TRANSFERENCIA));
  }

  function obrigacoesDoPedido(p) {
    const salvas = (p && p.obrigacoes) || [];
    if (salvas.length) return { lista: salvas, doCatalogo: false };

    const cat = window.CGT_PEDIDO_CATALOGO;
    if (!cat || !p) return { lista: [], doCatalogo: false };
    const item = (p.item_id && cat.acharPorId(p.item_id))
      || (p.rubrica && p.item && cat.achar(p.rubrica, p.item))
      || null;
    return { lista: (item && item.contas) || [], doCatalogo: true };
  }

  function prestacaoHTML(p) {
    const doItem = obrigacoesDoPedido(p);
    const obrig = doItem.lista;
    const jaVieram = ((p && p.prestacao && p.prestacao.documentos) || []);
    const recusados = jaVieram.filter(d => d && d.status === 'rejeitado');
    const aprovados = jaVieram.filter(d => d && d.status === 'aprovado');

    const antecipados = antecipadosDe(p);

    const campos = obrig.map((o, i) => ''
      + '<div class="srv-form-group">'
        + '<label class="srv-form-label" for="pn-prest-' + i + '">' + esc(o)
          + ' <span class="pn-selo">edital</span></label>'
        + '<input type="file" class="srv-form-input pn-prest-arquivo" id="pn-prest-' + i + '"'
          + ' data-nome="' + esc(o) + '" accept="application/pdf,image/*">'
      + '</div>').join('');

    const lista = (t, arr) => arr.length
      ? '<div class="pn-prest-ja"><strong>' + t + '</strong><ul>'
        + arr.map(d => '<li>' + esc((d && d.nome) || '')
            + (d && d.justificativaRejeicao
                ? ' — ' + esc(d.justificativaRejeicao) : '')
            + '</li>').join('')
        + '</ul></div>'
      : '';

    return ''
      + '<div class="pn-prest">'
        + '<h4 class="pn-secao">Prestação de contas</h4>'
        + (recusados.length
            ? '<p class="pn-prest-aviso">O Comitê Administrativo recusou o que está '
              + 'abaixo. Envie de novo — o pedido não sai enquanto não for '
              + 'substituído.</p>'
            : '')
        + lista('Recusado, e precisa vir de novo:', recusados)
        + lista('Já aprovado — não precisa reenviar:', aprovados)
        + (antecipados.length
            ? '<div class="pn-prest-ja"><strong>Já veio junto com o pedido — '
              + 'não precisa reenviar:</strong><ul>'
              + antecipados.map(a => '<li>' + esc(a.label || '')
                  + ' — ' + esc(a.nome_original || a.name || '') + '</li>').join('')
              + '</ul></div>'
            : '')
        + (obrig.length
            ? '<p class="pn-prest-nota">O edital pede o que está abaixo para este '
              + 'item. Anexe o que for documento; o que for lançamento em outro '
              + 'sistema, informe em "Outro documento".'

              + (doItem.doCatalogo
                  ? ' <strong>Esta lista é a do catálogo de hoje</strong> — o '
                    + 'pedido é anterior ao registro das obrigações, e por isso '
                    + 'não guardou a sua.'
                  : '')
              + '</p>'
            : '<p class="pn-prest-nota">Anexe os comprovantes da despesa.</p>')
        + campos
        + '<div id="pn-prest-outros">'
          + '<div class="srv-form-group">'
            + '<label class="srv-form-label" for="pn-prest-outro-0">Outro documento</label>'
            + '<input type="file" class="srv-form-input pn-prest-arquivo" id="pn-prest-outro-0"'
              + ' data-nome="Outro documento" accept="application/pdf,image/*">'
          + '</div>'
        + '</div>'
        + '<button type="button" class="dash-btn-cancelar pn-prest-mais" id="pn-prest-mais">'
          + '<i class="fi fi-rr-plus-small" aria-hidden="true"></i> Acrescentar documento</button>'
      + '</div>';
  }

  async function subirPrestacao(modal, ctx, p) {
    const antes = ((p && p.prestacao && p.prestacao.documentos) || [])
      .filter(d => d && d.status !== 'rejeitado');
    const docs = antes.slice();
    const token = localStorage.getItem('cgt_token');

    for (const inp of modal.querySelectorAll('.pn-prest-arquivo')) {
      if (!inp.files || !inp.files.length) continue;
      const f = inp.files[0];
      if (f.size >= MAX_BYTES) throw new Error('"' + f.name + '" passa de 10 MB.');
      if (!TIPOS_OK.test(f.type)) throw new Error('"' + f.name + '" não é PDF nem imagem.');
      const rotulo = inp.dataset.nome || 'Documento';
      const formData = new FormData();
      formData.append('file', f);
      formData.append('rede', REDE || 'default');
      formData.append('categoria', 'prestacao');
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: token ? { 'Authorization': `Bearer ${token}` } : {},
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || 'Falha ao enviar documento da prestação.');
      }
      const data = await res.json();
      docs.push({
        id: data.id,
        arquivo_id: data.id,
        nome: rotulo,
        status: 'pendente',
      });
    }
    return docs;
  }

  async function gravarPrestacao(modal, ctx, p) {
    const status_el = modal.querySelector('#pn-status');

    const comArquivo = [...modal.querySelectorAll('.pn-prest-arquivo')]
      .filter(i => i.files && i.files.length);
    const antes = ((p.prestacao && p.prestacao.documentos) || []);
    const recusados = antes.filter(d => d && d.status === 'rejeitado');

    if (!comArquivo.length && !antecipadosDe(p).length) {
      status_el.textContent = 'Anexe ao menos um comprovante para enviar a prestação.';
      status_el.className = 'pn-status pn-erro';
      return false;
    }

    const novos = new Set(comArquivo.map(i => i.dataset.nome));
    const semTroca = [...new Set(recusados.map(d => (d && d.nome) || ''))]
      .filter(r => !novos.has(r));
    if (semTroca.length) {
      status_el.textContent = 'Foi recusado e precisa vir de novo: ' + semTroca.join(', ') + '.';
      status_el.className = 'pn-status pn-erro';
      return false;
    }

    status_el.textContent = 'Enviando…';
    status_el.className = 'pn-status';
    try {
      const documentos = await subirPrestacao(modal, ctx, p);
      const agora = new Date().toISOString();
      const rede = redeAtual();
      const token = localStorage.getItem('cgt_token');
      const res = await fetch(`/api/${encodeURIComponent(rede)}/pedidos/${encodeURIComponent(p.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          status: 'prest_em_analise',
          prestacao: {
            status: 'em_analise',
            documentos: documentos,
            enviado_em: agora,
          },
          historico: (p.historico || []).concat([{
            acao: 'prestacao_enviada',
            por: ctx.sessao.uid,
            por_nome: ctx.sessao.nome || '',
            em: agora,
          }]),
          atualizadoEm: agora,
        }),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(formatarErroApi(errJson, res.status));
      }
      status_el.textContent = 'Prestação de contas enviada. O Comitê Administrativo vai conferir.';
      status_el.className = 'pn-status pn-ok';
      return true;
    } catch (e) {
      console.warn('[CGT] falha ao enviar prestacao:', e);
      status_el.textContent = 'Não foi possível enviar: ' + (e && e.message ? e.message : String(e));
      status_el.className = 'pn-status pn-erro';
      return false;
    }
  }

  async function abrir(opcoes) {
    const o = opcoes || {};
    const sessao = o.sessao || (window.CGT_GATE && window.CGT_GATE.sessao);
    if (!sessao) return;

    const hostA4 = o.host || null;
    if (!hostA4) {
      document.getElementById('pn-modal')?.remove();
      document.getElementById('pn-overlay')?.remove();
    } else {
      hostA4.innerHTML = '';
    }

    const overlay = hostA4 ? null : document.createElement('div');
    if (overlay) {
      overlay.id = 'pn-overlay';
      overlay.className = 'srv-modal-overlay open';
    }

    const modal = document.createElement('div');
    modal.id = 'pn-modal';
    modal.className = hostA4 ? 'gaia-form-modal a4-gaia-form' : 'srv-modal open gaia-form-modal';
    if (!hostA4) {
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-label', 'Fazer pedido');
    }

    if (window.CGT_LISTAS) {
      const [ps, es] = await Promise.all([
        REF.paises.length ? REF.paises : window.CGT_LISTAS.paises().catch(() => []),
        REF.estados.length ? REF.estados : window.CGT_LISTAS.estados().catch(() => []),
      ]);
      REF.paises = ps || [];
      REF.estados = es || [];
    }

    const [temasDocs, planosDocs] = await Promise.all([
      window.CGT.carregar('temas').catch(() => []),
      window.CGT.carregar('planos').catch(() => []),
    ]);

    const rascunho = o.pedido || null;
    const ctx = { sessao, rede: o.rede || null, sdk: null,
                  id: rascunho ? rascunho.id : null,
                  anexos: (rascunho && rascunho.attachments) || [],
                  temas: temasDocs || [],
                  planos: planosDocs || [],

                  historico: (rascunho && rascunho.historico) || [],
                  statusAnterior: (rascunho && rascunho.status) || null,

                  modo: o.modo || 'pedido',
                  projeto_nome: o.projeto_nome || '' };
    modal.innerHTML = esqueleto(ctx);
    if (hostA4) {
      hostA4.appendChild(modal);
    } else {
      document.body.appendChild(overlay);
      document.body.appendChild(modal);
      document.body.style.overflow = 'hidden';
    }

    modal.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-trocar]');
      if (!b) return;
      const campo = modal.querySelector('#' + b.dataset.trocar);
      if (!campo) return;
      campo.hidden = false;
      campo.focus();

      b.remove();
    });

    function fechar(salvou) {
      if (hostA4) {
        if (salvou && o.aoGravar) o.aoGravar();
        else if (salvou) window.location.href = `/${encodeURIComponent(redeAtual())}/orcamento`;
        else if (!salvou && o.aoCancelar) o.aoCancelar();
        return;
      }
      modal.remove();
      if (overlay) overlay.remove();
      document.body.style.overflow = '';
      if (salvou) {
        if (o.aoGravar) o.aoGravar();
        else window.location.href = `/${encodeURIComponent(redeAtual())}/orcamento`;
      }
    }

    ligarRubrica(modal, ctx);

    (function() {
      const sel    = modal.querySelector('#pn-rubrica');
      const bMiss  = modal.querySelector('#pn-bloco-missao');
      const bManu  = modal.querySelector('#pn-bloco-manutencao');
      const dMiss  = modal.querySelector('#pn-docs-missao');
      const dManu  = modal.querySelector('#pn-docs-manutencao');
      const dAviso = modal.querySelector('#pn-docs-aviso');
      const sBenef = modal.querySelector('#pn-sec-beneficiario');
      if (!sel) return;

      function atualizarBlocos(val) {
        const eMissao = val === 'missoes_trabalho';
        const eManut  = val === 'manutencao_projetos';
        if (bMiss)  bMiss.hidden  = !eMissao;
        if (bManu)  bManu.hidden  = !eManut;
        if (dMiss)  dMiss.hidden  = !eMissao;
        if (dManu)  dManu.hidden  = !eManut;
        if (dAviso) dAviso.hidden = !!(eMissao || eManut);
        if (sBenef) sBenef.hidden = !eMissao;
      }

      modal.querySelectorAll('.pn-rub-radio').forEach(function(r) {
        r.addEventListener('change', function() {
          sel.value = r.value;
          sel.dispatchEvent(new Event('change', { bubbles: true }));
          atualizarBlocos(r.value);
        });
      });
      sel.addEventListener('change', function() {
        modal.querySelectorAll('.pn-rub-radio').forEach(function(r) {
          r.checked = (r.value === sel.value);
        });
        atualizarBlocos(sel.value);
      });
    })();

    (function() {
      const selTema  = modal.querySelector('#pn-tema');
      const selPlano = modal.querySelector('#pn-plano_acao');
      if (!selTema || !selPlano) return;
      const todosPlanos = ctx.planos || [];

      function popularPlanos(temaNome) {
        const filtrados = temaNome
          ? todosPlanos.filter(function(p) { return p.tema === temaNome; })
          : [];
        selPlano.innerHTML = filtrados.length
          ? '<option value="">Selecione o plano…</option>'
            + filtrados.map(function(p) {
                return '<option value="' + esc(p.id || p.nome || '') + '">'
                  + esc(p.titulo || p.nome || p.id || '') + '</option>';
              }).join('')
          : '<option value="">Selecione primeiro o tema…</option>';
      }

      selTema.addEventListener('change', function() {
        popularPlanos(selTema.value);
        selPlano.value = '';
      });

      if (selTema.value) popularPlanos(selTema.value);
    })();

    if (rascunho) {
      const cab = modal.querySelector('.srv-modal-header h3');

      if (cab) cab.textContent = rascunho.status === 'devolvido'
        ? 'Corrigindo o pedido ' + rascunho.id
        : (temCodigo(rascunho.id) ? 'Editando o pedido ' + rascunho.id
                                  : 'Continuando um rascunho — o código sai ao enviar');

      if (rascunho.status === 'devolvido' && rascunho.motivoDevolucao) {
        const corpo = modal.querySelector('.srv-modal-body') || modal;
        corpo.insertAdjacentHTML('afterbegin',
          '<div class="pn-devolvido"><strong>Devolvido para correção</strong>'
          + '<p>' + esc(rascunho.motivoDevolucao) + '</p></div>');
      }
      const anexos = modal.querySelector('#pn-anexos');
      if (anexos) anexos.insertAdjacentHTML('beforebegin',
        anexosJaEnviadosHTML(ctx.anexos, temCodigo(rascunho.id)));

      try {
        await preencher(modal, rascunho);
      } catch (e) {
        console.warn('[CGT] rascunho voltou incompleto:', e && e.message ? e.message : e);
      }

      if (ctx.modo === 'prestacao') {
        const corpo = modal.querySelector('.srv-panel-right-inner');
        const form = modal.querySelector('#pn-form');
        if (corpo && form) {
          form.querySelectorAll('input, select, textarea, button')
            .forEach(el => { el.disabled = true; });
          const dobra = document.createElement('details');
          dobra.className = 'pn-recolhido';
          dobra.innerHTML = '<summary>O pedido — conferir o que foi aprovado</summary>';
          form.parentNode.insertBefore(dobra, form);
          dobra.appendChild(form);
          const antes = modal.querySelector('.pn-anexos-antes');
          if (antes) dobra.appendChild(antes);
          dobra.insertAdjacentHTML('beforebegin', prestacaoHTML(rascunho));

          modal.querySelector('#pn-prest-mais')?.addEventListener('click', () => {
            const caixa = modal.querySelector('#pn-prest-outros');
            if (!caixa) return;
            const n = caixa.children.length;
            caixa.insertAdjacentHTML('beforeend',
              '<div class="srv-form-group">'
              + '<label class="srv-form-label" for="pn-prest-outro-' + n + '">Outro documento</label>'
              + '<input type="file" class="srv-form-input pn-prest-arquivo"'
              + ' id="pn-prest-outro-' + n + '" data-nome="Outro documento"'
              + ' accept="application/pdf,image/*">'
              + '</div>');
          });
        }
        const cabP = modal.querySelector('.srv-modal-header h3');
        if (cabP) cabP.textContent = 'Prestação de contas — ' + (rascunho.id || '');
      }
    }

    if (overlay) overlay.addEventListener('click', () => fechar(false));
    modal.querySelector('#pn-cancelar')?.addEventListener('click', () => fechar(false));
    modal.querySelector('#pn-fechar')?.addEventListener('click', () => fechar(false));
    if (!hostA4) {
      document.addEventListener('keydown', function esc_(ev) {
        if (ev.key !== 'Escape') return;
        document.removeEventListener('keydown', esc_);
        fechar(false);
      });
    }

    if (ctx.modo === 'prestacao') {
      const enviarP = modal.querySelector('#pn-enviar');
      if (enviarP) {
        enviarP.innerHTML = '<i class="fi fi-rr-paper-plane" aria-hidden="true"></i> Enviar prestação de contas';
        enviarP.addEventListener('click', async (ev) => {
          ev.target.disabled = true;
          const ok = await gravarPrestacao(modal, ctx, o.pedido);
          ev.target.disabled = false;
          if (ok) setTimeout(() => fechar(true), 1200);
        });
      }
      const primeiroP = modal.querySelector('.pn-prest-arquivo');
      if (primeiroP) primeiroP.focus();
      return;
    }

    modal.querySelector('#pn-rascunho')?.addEventListener('click', async (ev) => {
      ev.target.disabled = true;
      await gravar(modal, ctx, 'rascunho');
      ev.target.disabled = false;
    });
    modal.querySelector('#pn-enviar').addEventListener('click', async (ev) => {
      ev.target.disabled = true;
      const ok = await gravar(modal, ctx, 'enviado');
      ev.target.disabled = false;
      if (ok) setTimeout(() => fechar(true), 900);
    });

    const primeiro = modal.querySelector('.srv-form-input, .srv-form-textarea');
    if (primeiro) primeiro.focus();
  }

  window.CGT_PEDIDO = { abrir, CAMPOS, DOCUMENTOS, moedaParaNumero, anosDe,
                        ligarRubrica, guiaHTML, documentosHTML, esqueleto,
                        calculoHTML, calcular, pintarConta, MODOS, subirAnexos, preencher,

                        grupoDoPais, paisesParaSelect, PAIS_ALIAS,

                        temCodigo, proximoCodigo, gravar,

                        prestacaoHTML, subirPrestacao, gravarPrestacao };
})();
