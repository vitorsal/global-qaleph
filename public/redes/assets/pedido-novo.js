/* ============================================================
 * pedido-novo.js — "Fazer pedido", para o Coordenador de Projeto.
 *
 * Porte do modal da vitrine (/assets/js/pedido-capes-public.js) para dentro
 * da rede. O que veio: a moldura de duas colunas, os campos, as cotações, os
 * anexos e o par rascunho/enviar. O que mudou, e por quê:
 *
 *   - grava em `redes/{rede}/pedidos`, não em `pedidos_capes`. São bancos
 *     diferentes: um é a vitrine com dado de demonstração, o outro é o
 *     sistema do cliente;
 *   - o catálogo de serviços não veio. Na vitrine ele diz quais campos o
 *     pedido tem, por rede; aqui não existe coleção equivalente, e inventar
 *     uma obrigaria alguém a cadastrá-la antes de o primeiro pedido existir.
 *     Os campos são os do FALLBACK que a própria vitrine usa quando o
 *     serviço não está no catálogo;
 *   - IES, tema e projeto NÃO se digitam: saem do vínculo. Quem pede é
 *     coordenador de UM projeto, e é a regra do Firestore que compara o
 *     `projeto_id` do documento com o do vínculo — digitado, o pedido
 *     nasceria fora do próprio escopo e sumiria da lista de quem o criou;
 *   - o seletor de país, o multiselect e os campos condicionais ficaram de
 *     fora: eram do catálogo, e sem ele nenhum campo os usa.
 *
 * O CSS é o mesmo da vitrine (/assets/css/style-coordenador.css) — as classes
 * `srv-*` e `pdc-*` vêm de lá, e a página carrega a folha.
 * ============================================================ */
(function () {
  'use strict';

  const { esc, REDE, fmtMoeda } = window.CGT;

  /* ---------- O que o pedido pergunta ---------- */

  // Espelha FALLBACK_CAMPOS da vitrine, menos os três que o vínculo já sabe
  // (IES, tema, projeto). `chave` é o nome do campo em `redes/{rede}/pedidos`,
  // conforme SCHEMA.md — não é derivado do rótulo, para o rótulo poder mudar
  // sem renomear campo no banco.
  const CAMPOS = [
    // A rubrica mostrava o nome do campo no banco — `missoes_trabalho` — e o
    // que se podia pedir dentro dela não estava em lugar nenhum. Quem pedia
    // descobria o que é financiável tentando: pedia, tinha o pedido devolvido,
    // e o motivo vinha por telefone.
    { chave: 'rubrica', label: 'Rubrica', tipo: 'select', obrigatorio: true,
      opcoes: Object.keys(window.CGT_PEDIDO_RUBRICAS || {}),
      rotulos: window.CGT_PEDIDO_RUBRICAS || {} },
    { chave: 'item', label: 'O que está pedindo', tipo: 'select', obrigatorio: true,
      opcoes: [], dependeDe: 'rubrica' },
    { chave: 'ano', label: 'Ano de execução', tipo: 'select', obrigatorio: true, opcoes: [] },
    { chave: 'valor', label: 'Valor', tipo: 'moeda', obrigatorio: true },
    { chave: 'descricao', label: 'Descrição', tipo: 'textarea', obrigatorio: true },
    // O beneficiário era um campo de texto: o nome viajava como string dentro
    // do pedido e a coleção `beneficiarios` não recebia nada. Como esta tela é
    // a única porta de entrada da pessoa no sistema, a coleção ficava sem porta
    // nenhuma — e a bolsa, que aponta para o beneficiário, não tinha para onde
    // apontar.
    //
    // São três campos e só: quem pede sabe o nome, o e-mail e o vínculo. Raça/
    // cor, deficiência, CPF e o resto são do próprio titular, e é ele quem os
    // informa depois — dado sensível declarado por terceiro é o que a LGPD
    // pede para evitar.
    { chave: 'beneficiario', label: 'Beneficiário (nome)', tipo: 'texto',
      obrigatorio: false },
    { chave: 'beneficiario_email', label: 'E-mail do beneficiário', tipo: 'texto',
      obrigatorio: false },
    { chave: 'beneficiario_vinculo', label: 'Vínculo com a instituição',
      tipo: 'select', obrigatorio: false,
      opcoes: ['discente', 'docente', 'tecnico', 'pesquisador', 'externo'] },
    { chave: 'observacoes', label: 'Observações', tipo: 'textarea', obrigatorio: false },
  ];

  // Os anexos de QUALQUER pedido. O que o item exige entra por cima destes,
  // vindo do edital — ver `documentosHTML`.
  //
  // "Outros documentos" fica porque nenhum levantamento cobre tudo, e um
  // campo a mais é melhor que um pedido travado por falta de onde anexar.
  const DOCUMENTOS = [
    { nome: 'Formulário de solicitação', obrigatorio: true },
    { nome: 'Outros documentos', obrigatorio: false },
  ];

  /** O item escolhido no formulário, ou null. */
  function itemEscolhido(modal) {
    const r = modal.querySelector('#pn-rubrica');
    const i = modal.querySelector('#pn-item');
    if (!r || !i || !i.value) return null;
    const lista = (window.CGT_PEDIDO_ITENS || {})[r.value] || [];
    return lista.find(x => x.item === i.value) || null;
  }

  // Mesma trava da regra de Storage. O front recusa antes de subir para a
  // pessoa não esperar o upload de um arquivo que vai voltar negado.
  const MAX_BYTES = 10 * 1024 * 1024;
  const TIPOS_OK = /^(application\/pdf|image\/)/;

  /* ---------- Utilidades ---------- */

  /**
   * Texto de valor -> número. `null` quando não dá para ler.
   *
   * A primeira versão era "se tem vírgula, o ponto é milhar; senão, Number()".
   * Ela acertava "40.000,00" e errava justamente o que o placeholder ensina
   * quando o valor é redondo: "40.000" virava 40, e "2.000.000" virava 0 —
   * Number() devolve NaN com dois pontos, e o NaN caía em zero. Ninguém via:
   * o Comitê Administrativo abria um pedido de quarenta mil escrito R$ 40,00 e
   * aprovava por ele.
   *
   * Agora quem decide é o ÚLTIMO separador. Três dígitos depois dele, e só um
   * tipo de separador no texto, é milhar — "40.000" é quarenta mil, que é como
   * se escreve dinheiro aqui. E o que não parece dinheiro volta `null` em vez
   * de virar zero: zero é um número plausível, e um pedido de R$ 0,00 não se
   * distingue de um parser que desistiu.
   */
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
      // Com os DOIS tipos de separador, o último é sempre o decimal:
      // "1.234.567,89" e "1,234,567.89" caem aqui.
      const milhar = depois.length === 3 && !(virgula >= 0 && ponto >= 0);
      if (!milhar) {
        inteiro = limpo.slice(0, sep);
        decimal = depois;
      }
    }
    if (decimal.length > 2) return null;      // "1.2345" não é dinheiro
    inteiro = inteiro.replace(/[.,]/g, '');
    if (!inteiro && !decimal) return null;

    const n = Number((inteiro || '0') + (decimal ? '.' + decimal : ''));
    return isFinite(n) && n >= 0 ? n : null;
  }

  /**
   * Anos da vigência da rede. É dela que sai o intervalo — pedido de execução
   * fora da vigência não tem contra o que ser medido. Sem vigência cadastrada,
   * o ano corrente e os três seguintes, para o formulário não nascer travado.
   */
  function anosDe(rede) {
    // `vigencia` é um OBJETO `{inicio, fim}` — é assim que `criarRede` e
    // `definirVigencia` gravam. `String({...})` devolve '[object Object]', que
    // não tem grupo nenhum de quatro dígitos: o `match` dava null e esta função
    // caía SEMPRE no fallback do ano corrente. Nenhum pedido jamais foi medido
    // contra a vigência real da rede.
    //
    // O ramo de string continua porque pode haver dado antigo gravado assim.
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

  async function sdk() {
    const [{ db, storage }, fs, st] = await Promise.all([
      import('/assets/js/firebase-config.js'),
      import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js'),
      import('https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js'),
    ]);
    return { db, storage, fs, st };
  }

  /* ---------- Moldura ---------- */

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

  /**
   * Um campo de anexo por documento que o item exige.
   *
   * Sem `item`, só os anexos gerais — é o estado antes de a pessoa escolher.
   * Com item, os documentos do edital entram ANTES dos gerais, marcados como
   * obrigatórios: o edital os exige, e um pedido sem eles volta.
   */
  function documentosHTML(item) {
    const doEdital = (item && item.docs ? item.docs : []).map(nome => ({
      nome: nome, obrigatorio: true, doEdital: true,
    }));
    return doEdital.concat(DOCUMENTOS).map((d, i) => ''
      + '<div class="srv-form-group">'
        + '<label class="srv-form-label">' + esc(d.nome)
          + (d.obrigatorio ? ' <span class="pdc-req">*</span>' : '')
          + (d.doEdital ? ' <span class="pn-selo">edital</span>' : '') + '</label>'
        + '<input type="file" class="srv-form-input pn-arquivo" id="pn-doc-' + i + '"'
          + ' data-nome="' + esc(d.nome) + '"'
          + (d.obrigatorio ? ' data-obrigatorio="1"' : '')
          + ' accept="application/pdf,image/*">'
      + '</div>').join('');
  }

  /* ---------- A conta ---------- */

  /**
   * Que calculadora cada item abre, e o que ela pergunta.
   *
   * Uma missão não é um número que alguém sabe de cabeça: é passagem a valor
   * de mercado, mais as diárias do grupo do país de destino vezes os dias
   * menos um — "o primeiro e o último dia são ½ diária" —, mais o seguro.
   * Quem preenchia chegava aqui com a conta feita à mão numa planilha, ou não
   * fazia e escrevia um número redondo.
   *
   * O edital permite pedir a missão inteira OU cada componente à parte, e por
   * isso há um modo para cada: `diarias`, `passagem` e `seguro` são a mesma
   * conta com uma parcela só.
   *
   * `grupoFixo` é o art. 3º da Portaria 132/2016: quem vem do exterior para
   * atividade curta no Brasil recebe o valor do Grupo B, seja qual for o país
   * de origem. Ali o país é informação, não é o que decide o valor.
   */
  const MODOS = {
    missao:         { pais: 'destino', datas: 1, pessoas: 1, diarias: 1, seguro: 1, passagem: 1 },
    diarias:        { pais: 'destino', datas: 1, pessoas: 1, diarias: 1 },
    passagem:       { pais: 'destino', datas: 1, pessoas: 1, passagem: 1 },
    seguro:         { pessoas: 1, seguro: 1 },
    diarias_brasil: { pais: 'origem', datas: 1, pessoas: 1, diarias: 1, grupoFixo: 'B' },
    bolsa_exterior: { pais: 'destino', meses: 1, bolsa: 1 },
  };

  const numBR = n => Number(n || 0).toLocaleString('pt-BR',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const emReais = n => 'R$ ' + numBR(n);

  /**
   * O que fica no lugar da conta quando não há conta.
   *
   * Antes ficava o vazio, e o vazio mentia. Escolhida a rubrica "Missões de
   * trabalho", quem esperava as datas de ida e volta e o câmbio via a tela
   * não mudar — e concluía, com razão, que o formulário estava quebrado. Não
   * estava: a calculadora é DO ITEM, não da rubrica, e há itens sem tabela
   * nenhuma no edital (material de consumo, serviço de terceiros, e a linha
   * de fronteira de rubrica dentro das próprias missões).
   *
   * Dois vazios diferentes, e a diferença importa: um se resolve escolhendo o
   * item, o outro não se resolve — o valor daquele item é digitado mesmo.
   */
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

  /** Os campos que a conta daquele item precisa. Sem modo, o motivo. */
  function calculoHTML(item) {
    const m = MODOS[item && item.calculo];
    if (!m) return semCalculoHTML(item);
    const T = window.CGT_TABELAS || {};
    const grupo = window.CGT_TABELAS && T.paises || {};
    const cx = (r) => '<div class="srv-form-group">' + r + '</div>';
    const rot = (id, t) => '<label class="srv-form-label" for="pn-c-' + id + '">' + t + '</label>';
    let h = '';

    if (m.pais) {
      // O rótulo do país já diz o grupo e o valor da diária: é a informação
      // que decide o orçamento, e ela estava numa portaria de 2016 que
      // ninguém abre na hora de pedir.
      h += cx(rot('pais', m.pais === 'origem' ? 'País de origem' : 'País de destino')
        + '<select class="srv-form-input" id="pn-c-pais">'
        + '<option value="">Selecione…</option>'
        + Object.keys(grupo).map(p => '<option value="' + esc(p) + '">' + esc(p)
            + (m.grupoFixo || !T.diaria_usd ? ''
               : ' — Grupo ' + grupo[p] + ' · US$ ' + T.diaria_usd[grupo[p]] + '/dia')
            + '</option>').join('')
        + '</select>');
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

    if (m.meses) {
      h += '<div class="pn-par">'
        + cx(rot('inicio', 'Início previsto')
            + '<input type="date" class="srv-form-input" id="pn-c-inicio">')
        // Meia mensalidade existe: a Capacitação de curta duração tem linha de
        // 0,5 mês para estadas de até 15 dias.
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
      // A lista de cidades de alto custo está na Portaria 315/2024 e não é
      // legível no acervo. Quem pede declara; o Comitê confere na portaria.
      h += '<label class="pn-check"><input type="checkbox" id="pn-c-altocusto">'
        + '<span>O <em>campus</em> de destino fica em cidade de <strong>alto custo</strong>'
        + ' — adicional localidade de US$ ' + (T.adicional_localidade_usd_mes || 400)
        + '/mês (Portaria 315/2024). Vale o endereço do campus, não o da moradia.'
        + '</span></label>';
    }

    h += cx(rot('cambio', 'Câmbio do orçamento (R$ por US$)')
      + '<input type="text" inputmode="decimal" class="srv-form-input" id="pn-c-cambio"'
      + ' value="' + numBR(m.bolsa ? T.cambio_bolsa_exterior : T.cambio_custeio) + '">');

    return '<h4 class="pn-secao">Cálculo</h4><div class="pn-calc">' + h
      + '<div class="pn-conta" id="pn-conta"></div></div>';
  }

  /**
   * A conta, parcela por parcela.
   *
   * Devolve as linhas em vez de um número só porque quem aprova precisa ver
   * COMO o valor foi feito — e porque a prestação de contas vai perguntar de
   * onde saiu cada parcela, meses depois, para quem não montou o pedido.
   */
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
      const g = m.grupoFixo || (T.paises || {})[val('pais')];
      // Dias menos um: o primeiro e o último valem meia diária cada. É a regra
      // do material da CAPES, e o exemplo oficial dela — 10 dias, 9 diárias.
      const q = Math.max(0, dias - 1);
      if (!g) avisos.push('Escolha o país: é ele que decide o valor da diária.');
      else if (!q) avisos.push('Informe ida e volta para o sistema contar as diárias.');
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
        // Anexo III: a instalação é parcela única de valor igual ao da
        // mensalidade da modalidade.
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
    return { modo: item.calculo, linhas, avisos, cambio, pessoas, dias,
             porPessoa, total: porPessoa * pessoas };
  }

  /** Escreve a conta e leva o total para o campo Valor. */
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
      + '<p class="pn-conta-nota">Convertido a <strong>R$ ' + esc(numBR(c.cambio))
      + '</strong> por dólar, que é a premissa de orçamento do edital. A CAPES '
      + 'paga pela taxa do Banco Central do dia do pagamento — o valor final '
      + 'muda com o câmbio.</p>';

    // O campo Valor passa a ser o resultado da conta, e continua editável: há
    // caso que a tabela não cobre, e travar o campo obrigaria a pessoa a
    // inventar datas até chegar ao número certo.
    const campo = modal.querySelector('#pn-valor');
    if (campo && c.total > 0) campo.value = numBR(c.total);
  }

  /**
   * O painel esquerdo, que era fixo, vira a regra do item.
   *
   * A vitrine mostrava ali "o que anexar / como proceder", igual para tudo.
   * Aqui é onde a norma cabe: quem pode receber, o que ela paga, o teto, o
   * prazo e a ressalva. Enquanto não há item escolhido, mostra o que a
   * rubrica NÃO paga — que é a informação que faz a pessoa parar antes de
   * montar um pedido que seria devolvido.
   */
  function guiaHTML(rubrica, item, escondidos) {
    const lista = (t, arr) => arr && arr.length
      ? '<h4>' + t + '</h4><ul>'
        + arr.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>'
      : '';

    if (!item) {
      const ved = (window.CGT_PEDIDO_VEDADOS || {})[rubrica] || [];
      // Dizer o que foi escondido, e por quê. Lista curta sem explicação faz a
      // pessoa procurar o item que viu no manual e concluir que o sistema
      // quebrou — quando ele está certo e ela é que não pede aquilo.
      const nota = escondidos
        ? '<div class="guidelines-obs">Outros ' + escondidos + ' item(ns) desta '
          + 'rubrica são pedidos pelo <strong>Comitê Gestor</strong> ou pelo '
          + '<strong>Comitê Administrativo</strong> — saem de outro envelope do '
          + 'orçamento.</div>'
        : '';
      return nota + (ved.length
          // Classe própria: cada vedação é um bloco de três a quatro linhas —
          // o nome em negrito e a norma que proíbe — e precisa respirar mais
          // que uma lista de documentos, que são frases curtas.
          ? '<h4>Esta rubrica NÃO paga</h4><ul class="pn-guia-vedados">'
            + ved.map(v => '<li><strong>' + esc(v.item) + '</strong>'
                + (v.porque ? '<span>' + esc(v.porque) + '</span>' : '') + '</li>').join('')
            + '</ul>'
          : '<h4>Escolha a rubrica</h4><p>As regras e os documentos aparecem '
            + 'aqui assim que você escolher o que está pedindo.</p>')
        + '<h4>Como proceder</h4>'
        + '<ol><li>Escolha a rubrica e o item.</li>'
        + '<li>Anexe os documentos que o edital pede para aquele item.</li>'
        + '<li>O Comitê Administrativo analisa e aprova ou devolve.</li>'
        + '<li>Acompanhe o andamento em Meus pedidos.</li></ol>';
    }

    return '<h4>' + esc(item.item) + '</h4>'
      + (item.quem ? '<p><strong>Quem recebe:</strong> ' + esc(item.quem) + '</p>' : '')
      + (item.paga ? '<p><strong>Paga:</strong> ' + esc(item.paga) + '</p>' : '')
      + (item.valor ? '<p><strong>Valor:</strong> ' + esc(item.valor) + '</p>' : '')
      + (item.prazo ? '<p><strong>Prazo:</strong> ' + esc(item.prazo) + '</p>' : '')
      + (item.alerta ? '<p class="pn-guia-alerta">' + esc(item.alerta) + '</p>' : '')
      + lista('Guarde para a prestação de contas', item.contas)
      + '<div class="guidelines-obs"><strong>De onde sai o pedido:</strong> '
      + 'instituição, tema e projeto vêm do seu vínculo — não se escolhem aqui.</div>';
  }

  function esqueleto(ctx) {
    const anos = anosDe(ctx.rede);
    const campos = CAMPOS.map(c => c.chave === 'ano' ? Object.assign({}, c, { opcoes: anos }) : c);

    // Painel esquerdo: a regra do item, reescrita a cada escolha.
    const L = '<div id="pn-guia">' + guiaHTML('', null) + '</div>';

    // O que o vínculo já decidiu aparece, mas como fato, não como campo.
    // O projeto entra pelo NOME. `sessao.projeto_id` é o id do documento no
    // Firestore — vinte caracteres gerados pelo banco —, e era ele que
    // aparecia aqui: um campo rotulado "Projeto" com uma sequência que não
    // quer dizer nada para quem coordena o projeto. Quem resolve o nome é a
    // tela que abre o modal, que já lê a coleção `projetos`.
    //
    // Sem o nome, o id fica: é o caso em que o cadastro do projeto sumiu, e
    // dizer "—" ali afirmaria que o pedido não tem projeto, quando tem.
    const projeto = ctx.projeto_nome || ctx.sessao.projeto_id || '';
    const fixos = ''
      + '<div class="pn-fixos">'
        + '<div><dt>Instituição</dt><dd>' + esc(ctx.sessao.ies_origem || '—') + '</dd></div>'
        + '<div><dt>Tema</dt><dd>' + esc(ctx.sessao.tema_id || '—') + '</dd></div>'
        + '<div><dt>Projeto</dt><dd'
          + (ctx.sessao.projeto_id ? ' title="' + esc(ctx.sessao.projeto_id) + '"' : '')
          + '>' + esc(projeto || '—') + '</dd></div>'
      + '</div>';

    return ''
      + '<div class="srv-modal-header">'
        + '<h3>Pedido de gasto — ' + esc((ctx.rede && ctx.rede.sigla) || REDE || '') + '</h3>'
        + '<div class="srv-modal-actions">'
          // Mesmas classes do cabecalho da vitrine: `dash-btn-cancelar` para os
          // dois secundarios e `dash-btn-nova` para a acao principal. Sao as
          // unicas duas que a folha define — inventar `dash-btn-salvar` dava
          // botao sem estilo nenhum.
          + '<button type="button" class="dash-btn-cancelar" id="pn-cancelar">Cancelar</button>'
          + '<button type="button" class="dash-btn-cancelar pn-btn-rascunho" id="pn-rascunho">'
            + '<i class="fi fi-rr-disk"></i> Salvar rascunho</button>'
          + '<button type="button" class="dash-btn-nova" id="pn-enviar">'
            + '<i class="fi fi-rr-paper-plane"></i> Enviar pedido</button>'
        + '</div>'
        + '<button type="button" class="srv-modal-close" id="pn-fechar" title="Fechar" aria-label="Fechar">'
          + '<i class="fi fi-rr-cross"></i></button>'
      + '</div>'
      + '<div class="srv-modal-body">'
        + '<div class="srv-panel-left">' + L + '</div>'
        + '<div class="srv-panel-right"><div class="srv-panel-right-inner">'
          + fixos
          + '<form id="pn-form">'
            // A conta entra logo depois do item, e antes do Valor: é ela que
            // preenche o Valor, e um campo que se preenche sozinho precisa
            // vir DEPOIS do que o preenche para a pessoa ver acontecer.
            // O bloco já nasce dizendo o que falta. Vazio, ele era um buraco
            // entre o item e o Valor, e não havia como adivinhar que ali
            // apareceria alguma coisa depois de escolher o item.
            + campos.map(c => campoHTML(c)
                + (c.chave === 'item'
                    ? '<div id="pn-calculo">' + calculoHTML(null) + '</div>'
                    : '')).join('')
            + '<h4 class="pn-secao">Documentos</h4>'
            + '<div id="pn-anexos">' + documentosHTML(null) + '</div>'
          + '</form>'
          + '<p class="pn-status" id="pn-status" role="status"></p>'
        + '</div></div>'
      + '</div>';
  }

  /* ---------- Gravação ---------- */

  function coletar(modal, ctx) {
    const anos = anosDe(ctx.rede);
    const campos = CAMPOS.map(c => c.chave === 'ano' ? Object.assign({}, c, { opcoes: anos }) : c);
    const dados = {};
    const faltando = [];
    const ilegiveis = [];
    campos.forEach(c => {
      const el = modal.querySelector('#pn-' + c.chave);
      const bruto = el ? String(el.value || '').trim() : '';
      if (c.obrigatorio && !bruto) { faltando.push(c.label); }
      if (c.tipo !== 'moeda') { dados[c.chave] = bruto; return; }

      // Valor que não dá para ler não vira zero e não vai para o banco: quem
      // aprova não tem como distinguir "pediram R$ 0,00" de "o parser
      // desistiu", e é dinheiro.
      const n = moedaParaNumero(bruto);
      if (bruto && n === null) ilegiveis.push(c.label);
      dados[c.chave] = n === null ? 0 : n;
    });

    // A conta vai junto com o pedido, e não só o total dela.
    //
    // Quem aprova recebe hoje um número e a palavra do autor. Com a memória,
    // recebe a conta: quantas diárias, de que grupo, a que câmbio. E a
    // prestação de contas, meses depois, é feita por quem não montou o pedido
    // — sem isso, refazer a conta é reabrir a portaria.
    const item = itemEscolhido(modal);
    const conta = calcular(modal, item);
    if (conta) {
      const v = k => {
        const e = modal.querySelector('#pn-c-' + k);
        return e ? String(e.value || '') : '';
      };
      const cent = n => Math.round((n || 0) * 100) / 100;
      Object.assign(dados, {
        destino_pais: v('pais'),
        destino_cidade: v('cidade'),
        data_ida: v('ida'),
        data_volta: v('volta'),
        data_inicio: v('inicio'),
        meses: Number(String(v('meses')).replace(',', '.')) || 0,
        participantes: conta.pessoas,
        cambio: conta.cambio,
        memoria_calculo: {
          modo: conta.modo,
          dias: conta.dias,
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

  /**
   * Nome do objeto no bucket. NÃO é o nome que a pessoa escolheu.
   *
   * O caminho era `.../{id}/{f.name}` cru, e isso dava dois problemas de uma
   * vez. Dentro do mesmo pedido, anexar `documento.pdf` em dois campos fazia o
   * segundo apagar o primeiro — e o array `attachments` ficava com duas
   * entradas apontando para o mesmo arquivo, com rótulos diferentes. E a regra
   * do Storage agora só permite CRIAR: um nome que já existe é recusado.
   *
   * O rótulo do campo entra no nome (é ele que diz o que o arquivo é, na hora
   * de conferir a prestação) e o carimbo de tempo garante que dois envios não
   * colidam. Mesmo padrão da vitrine, que grava `{rotulo}_{timestamp}.pdf`.
   */
  function nomeDoAnexo(rotulo, arquivo) {
    const carimbo = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
    const ext = (arquivo.name.match(/\.[A-Za-z0-9]{1,8}$/) || [''])[0].toLowerCase();
    const base = (rotulo || arquivo.name.replace(/\.[^.]*$/, '') || 'anexo')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')   // sem acento no caminho
      .replace(/[^A-Za-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60);
    return (base || 'anexo') + '_' + carimbo + '_'
      + Math.random().toString(36).slice(2, 6) + ext;
  }

  /** Sobe os anexos e devolve a lista no formato de `attachments`. */
  async function subirAnexos(modal, ctx, id) {
    const { storage, st } = ctx.sdk;
    const anexos = [];
    const inputs = modal.querySelectorAll('.pn-arquivo');
    for (const inp of inputs) {
      if (!inp.files || !inp.files.length) continue;
      const f = inp.files[0];
      if (f.size >= MAX_BYTES) throw new Error('"' + f.name + '" passa de 10 MB.');
      if (!TIPOS_OK.test(f.type)) throw new Error('"' + f.name + '" não é PDF nem imagem.');
      const rotulo = inp.dataset.nome || '';
      const nome = nomeDoAnexo(rotulo, f);
      const ref = st.ref(storage, 'redes/' + REDE + '/pedidos/' + id + '/' + nome);
      await st.uploadBytes(ref, f);
      anexos.push({
        // `name` é o do bucket (é por ele que se acha o objeto) e
        // `nome_original` é o que a pessoa enviou, para a tela mostrar.
        name: nome, nome_original: f.name, label: rotulo,
        type: f.type, size: f.size,
        url: await st.getDownloadURL(ref),
      });
    }
    return anexos;
  }

  /**
   * O documento sai com os campos de escopo que a REGRA exige.
   *
   * `escopoDeEscrita` devolve `{ projeto_id, tema }` para o Coord. de Projeto —
   * é o mesmo par que `noEscopoDaRede` compara com o vínculo. Sem eles a
   * gravação é negada; com o par errado, o pedido nasceria invisível para quem
   * o criou.
   */
  async function gravar(modal, ctx, status) {
    const { dados, faltando, ilegiveis } = coletar(modal, ctx);
    const status_el = modal.querySelector('#pn-status');

    // Vale para rascunho também: guardar um valor que o sistema não entendeu é
    // guardar um número errado, e o rascunho vira o pedido depois.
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
      const semDoc = [...modal.querySelectorAll('.pn-arquivo[data-obrigatorio]')]
        .filter(i => !i.files || !i.files.length)
        .map(i => i.dataset.nome);
      if (semDoc.length) {
        status_el.textContent = 'Falta anexar: ' + semDoc.join(', ') + '.';
        status_el.className = 'pn-status pn-erro';
        return false;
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

    const { db, fs } = ctx.sdk;
    // Id legível e ordenável, no lugar do contador em transação da vitrine:
    // aquele mora em `config/pedidoCapeCounter`, um documento fora da rede, e
    // um contador global entre inquilinos é justamente o que a subárvore por
    // rede existe para não ter.
    const id = ctx.id || ('PED-' + new Date().toISOString().replace(/\D/g, '').slice(0, 14)
      + '-' + Math.random().toString(36).slice(2, 6));
    ctx.id = id;

    try {
      const anexos = await subirAnexos(modal, ctx, id);
      const agora = new Date().toISOString();
      const doc = Object.assign({}, escopo, {
        status: status,
        ies: ctx.sessao.ies_origem || '',
        rubrica: dados.rubrica,
        ano: dados.ano,
        valor: dados.valor,
        descricao: dados.descricao,
        item: dados.item,
        beneficiario: dados.beneficiario,
        // No topo do documento, e nao so' dentro de `campos_valores`: e' por
        // `beneficiario_email` que o gatilho cria a ficha da pessoa, e e' por
        // ele que a regra deixa o proprio beneficiario ler o pedido que o cita.
        // Enterrado no array, nenhum dos dois o alcancaria.
        beneficiario_email: (dados.beneficiario_email || '').trim().toLowerCase(),
        beneficiario_vinculo: dados.beneficiario_vinculo || null,
        observacoes: dados.observacoes,
        // As datas de uso no TOPO do documento, e não só dentro de
        // `campos_valores`.
        //
        // Elas dizem quando o dinheiro é usado, e duas coisas leem isso de
        // fora do array: `periodoDeUso` (orcamento.js), que classifica o
        // pedido no funil, e o cálculo do prazo de prestação de contas, que
        // conta 5 dias do fim da missão ou da bolsa.
        //
        // Enterradas no array, nenhuma das duas as alcançava: `periodoDeUso`
        // caía sempre no ramo do exercício, e o funil do Orçamento
        // classificava a rede inteira por ano civil — 31 de dezembro para
        // todo mundo, inclusive para a missão de março. Mesmo motivo pelo
        // qual `beneficiario_email` já subiu para cá.
        //
        // Só entram quando existem: 20 dos 84 itens do catálogo coletam data
        // (11 de missão/diária/passagem, 7 de bolsa). Para os outros 64 a
        // chave fica ausente, e quem lê distingue "não há data" de "data
        // vazia".
        ...(dados.data_ida ? { data_ida: dados.data_ida } : {}),
        ...(dados.data_volta ? { data_volta: dados.data_volta } : {}),
        ...(dados.data_inicio ? { data_inicio: dados.data_inicio } : {}),
        ...(Number(dados.meses) > 0 ? { meses: Number(dados.meses) } : {}),
        campos_valores: Object.keys(dados).map(k => ({ nome: k, valor: dados[k] })),
        attachments: anexos,
        clientName: ctx.sessao.nome || '',
        clientContact: ctx.sessao.email || '',
        criadoPor: ctx.sessao.uid,
        criadoEm: fs.serverTimestamp(),
        atualizadoEm: fs.serverTimestamp(),
        historico: [{ acao: status === 'enviado' ? 'enviado' : 'rascunho_criado',
                      por: ctx.sessao.uid, em: agora }],
      });
      await fs.setDoc(fs.doc(db, 'redes', REDE, 'pedidos', id), doc, { merge: true });

      status_el.textContent = status === 'enviado'
        ? 'Pedido enviado. O Comitê Administrativo vai analisar.'
        : 'Rascunho salvo.';
      status_el.className = 'pn-status pn-ok';
      return true;
    } catch (e) {
      console.warn('[CGT] falha ao gravar pedido:', e && e.code ? e.code : e);
      status_el.textContent = 'Não foi possível gravar: ' + ((e && (e.code || e.message)) || e);
      status_el.className = 'pn-status pn-erro';
      return false;
    }
  }

  /* ---------- Abertura ---------- */

  /**
   * A rubrica escolhe o que aparece depois.
   *
   * Sem isto o segundo select nasceria com os 84 itens de todas as rubricas
   * juntos — e quem pede uma diária teria de achar "diárias internacionais"
   * no meio de bolsa de doutorado e locação de equipamento.
   *
   * O que a escolha do item revela é o que mais importa: os documentos. A
   * pessoa descobre AGORA o que precisa anexar, e não depois de o pedido
   * voltar devolvido — e vê também o que aquela rubrica NÃO paga, que é a
   * informação que ninguém tinha em lugar nenhum.
   */
  function ligarRubrica(modal, ctx = {}) {
    const rub = modal.querySelector('#pn-rubrica');
    const item = modal.querySelector('#pn-item');
    if (!rub || !item) return;

    /**
     * O que ESTE papel pode pedir nesta rubrica.
     *
     * O envelope do orçamento decide quem gasta o quê: o Comitê Gestor executa
     * as ações institucionais e as missões institucionais; tema e projeto
     * executam a manutenção e as missões da equipe. É a mesma divisão de
     * `orcamento.nivel` no schema.
     *
     * A decisão é por ITEM, e não por rubrica: `missoes_trabalho` tem missão do
     * Comitê Gestor E missão da equipe do projeto. Filtrar a rubrica inteira
     * tiraria do coordenador a missão que é dele.
     *
     * Quem administra a rede vê tudo — é quem aprova, e precisa poder abrir
     * pedido em nome de quem não tem acesso.
     */
    function podeEsteItem(i) {
      const s = ctx.sessao || {};
      if (s.plataforma || s.papel === 'comite_administrativo'
          || s.papel === 'comite_gestor') return true;
      return i.quem_pede !== 'comite_gestor';
    }

    function itensDa(r) {
      return ((window.CGT_PEDIDO_ITENS && window.CGT_PEDIDO_ITENS[r]) || [])
        .filter(podeEsteItem);
    }

    /** Quantos itens desta rubrica são de outro papel. */
    function escondidosEm(r) {
      const todos = (window.CGT_PEDIDO_ITENS && window.CGT_PEDIDO_ITENS[r]) || [];
      return todos.length - todos.filter(podeEsteItem).length;
    }
    function achar() {
      return itensDa(rub.value).find(i => i.item === item.value) || null;
    }

    /**
     * Reescreve a regra E os campos de anexo.
     *
     * Os anexos são refeitos porque cada item pede papel diferente. O que a
     * pessoa já tinha escolhido nos campos gerais se perde ao trocar de item —
     * e tem de se perder: "Formulário de solicitação" do item anterior não é o
     * mesmo documento do novo, e reaproveitar o arquivo em silêncio anexaria a
     * peça errada ao pedido.
     */
    function pintarGuia() {
      const i = achar();
      const guia = modal.querySelector('#pn-guia');
      if (guia) guia.innerHTML = guiaHTML(rub.value, i, escondidosEm(rub.value));
      const anexos = modal.querySelector('#pn-anexos');
      if (anexos) anexos.innerHTML = documentosHTML(i);
      const calc = modal.querySelector('#pn-calculo');
      if (calc) { calc.innerHTML = calculoHTML(i); pintarConta(modal, i); }
    }

    // A escuta fica no contêiner, que não é refeito — os campos de dentro são.
    // Religar a cada troca de item empilharia um ouvinte por troca, e a conta
    // passaria a ser refeita uma vez por item já visitado.
    const calc = modal.querySelector('#pn-calculo');
    if (calc) {
      const refazer = () => pintarConta(modal, achar());
      calc.addEventListener('input', refazer);
      calc.addEventListener('change', refazer);
    }

    // Rubrica em que este papel não pede nada sai do select: oferecer uma
    // rubrica que abre vazia é pior do que não oferecê-la.
    [...rub.options].forEach(o => {
      if (o.value && !itensDa(o.value).length) o.remove();
    });

    rub.addEventListener('change', () => {
      const itens = itensDa(rub.value);
      item.innerHTML = '<option value="">Selecione…</option>'
        + itens.map(i => '<option value="' + esc(i.item) + '">'
            + esc(i.item) + '</option>').join('');
      item.disabled = !itens.length;
      pintarGuia();
    });
    item.addEventListener('change', pintarGuia);
    item.disabled = true;
  }

  async function abrir(opcoes) {
    const o = opcoes || {};
    const sessao = o.sessao || (window.CGT_GATE && window.CGT_GATE.sessao);
    if (!sessao) return;

    document.getElementById('pn-modal')?.remove();
    document.getElementById('pn-overlay')?.remove();

    const overlay = document.createElement('div');
    overlay.id = 'pn-overlay';
    overlay.className = 'srv-modal-overlay open';

    const modal = document.createElement('div');
    modal.id = 'pn-modal';
    modal.className = 'srv-modal open';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Fazer pedido');

    const ctx = { sessao, rede: o.rede || null, id: null, sdk: null };
    modal.innerHTML = esqueleto(ctx);
    document.body.appendChild(overlay);
    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';

    function fechar(salvou) {
      modal.remove();
      overlay.remove();
      document.body.style.overflow = '';
      if (salvou && o.aoGravar) o.aoGravar();
    }

    ligarRubrica(modal, ctx);

    overlay.addEventListener('click', () => fechar(false));
    modal.querySelector('#pn-cancelar').addEventListener('click', () => fechar(false));
    modal.querySelector('#pn-fechar').addEventListener('click', () => fechar(false));
    document.addEventListener('keydown', function esc_(ev) {
      if (ev.key !== 'Escape') return;
      document.removeEventListener('keydown', esc_);
      fechar(false);
    });

    // O SDK entra sob demanda: quem só abre a lista não paga o download do
    // Storage, que é o pedaço mais pesado.
    ctx.sdk = await sdk();

    modal.querySelector('#pn-rascunho').addEventListener('click', async (ev) => {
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

  //  e  saem para que o teste possa montar o modal sem
  // baixar o SDK do Firebase — o que ele exercita e' a escolha do item, nao a
  // gravacao.
  window.CGT_PEDIDO = { abrir, CAMPOS, DOCUMENTOS, moedaParaNumero, anosDe,
                        ligarRubrica, guiaHTML, documentosHTML, esqueleto,
                        calculoHTML, calcular, pintarConta, MODOS };
})();
