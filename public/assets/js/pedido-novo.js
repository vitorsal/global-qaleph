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
    { chave: 'tema', label: 'Tema Estratégico', tipo: 'texto', obrigatorio: true },
    { chave: 'plano_acao', label: 'Plano de Ação', tipo: 'texto', obrigatorio: true },
    // A rubrica mostrava o nome do campo no banco — `missoes_trabalho` — e o
    // que se podia pedir dentro dela não estava em lugar nenhum. Quem pedia
    // descobria o que é financiável tentando: pedia, tinha o pedido devolvido,
    // e o motivo vinha por telefone.
    { chave: 'rubrica', label: 'Rubrica', tipo: 'select', obrigatorio: true,
      opcoes: Object.keys(window.CGT_PEDIDO_RUBRICAS || {}),
      rotulos: window.CGT_PEDIDO_RUBRICAS || {} },
    // Campos específicos de Missões de Trabalho
    { chave: 'nome_viajante', label: 'Nome do Viajante', tipo: 'texto', obrigatorio: false },
    { chave: 'pais_destino', label: 'País de Destino', tipo: 'texto', obrigatorio: false },
    { chave: 'cidade_destino', label: 'Cidade', tipo: 'texto', obrigatorio: false },
    { chave: 'data_ida', label: 'Data de Ida', tipo: 'data', obrigatorio: false },
    { chave: 'data_volta', label: 'Data de Volta', tipo: 'data', obrigatorio: false },
    { chave: 'passagem_valor', label: 'Passagem Aérea', tipo: 'moeda', obrigatorio: false },
    { chave: 'diarias_total', label: 'Total de Diárias', tipo: 'moeda', obrigatorio: false },
    { chave: 'seguro_saude', label: 'Seguro Saúde', tipo: 'moeda', obrigatorio: false },
    // Campos específicos de Manutenção de Projetos
    { chave: 'item', label: 'Categoria de Custeio', tipo: 'select', obrigatorio: false,
      opcoes: [], dependeDe: 'rubrica' },
    { chave: 'ano', label: 'Ano de execução', tipo: 'select', obrigatorio: true, opcoes: [] },
    { chave: 'valor', label: 'Valor Total Solicitado', tipo: 'moeda', obrigatorio: true },
    { chave: 'descricao', label: 'Descrição Específica do Item / Serviço', tipo: 'textarea', obrigatorio: true },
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
  // "Formulario de solicitacao" SAIU, e a razao e' a mais simples possivel:
  // este modal E' o formulario de solicitacao. Pedir que a pessoa anexe um
  // formulario enquanto preenche o formulario e' pedir que ela preencha duas
  // vezes a mesma coisa, uma delas em papel — e, por ser obrigatorio, ele
  // TRAVAVA o envio de quem tinha todos os documentos do edital em maos.
  //
  // Conferido antes de tirar: nenhum dos 84 itens do catalogo pede formulario
  // como anexo. As duas mencoes a "formulario" nos `docs` sao ao formulario de
  // inscricao do ORCID, que nao se anexa aqui.
  //
  // "Outros documentos" fica: nenhum levantamento cobre tudo, e um campo a
  // mais e' melhor que um pedido travado por falta de onde anexar.
  const DOCUMENTOS = [
    { nome: 'Outros documentos', obrigatorio: false },
  ];

  /**
   * Os dois comprovantes da prestacao de contas, abertos ja' no pedido.
   *
   * O ciclo do dinheiro tem dois documentos que sempre voltam: a NOTA FISCAL,
   * que diz o que se comprou de quem, e o COMPROVANTE DE TRANSFERENCIA, que
   * diz que o dinheiro saiu da conta do AUXPE — fatura do Cartao BB Pesquisa
   * quando a compra foi no credito, comprovante de TED, boleto ou GRU nos
   * outros casos. E' o par que o SIPREC cobra em cada lancamento: um entra
   * como "Comprovante de Despesa", o outro no lugar do "Extrato Bancario".
   *
   * Os dois ja' existiam no modal — mas so' no modo prestacao, que abre DEPOIS
   * da aprovacao. Quem compra antes de pedir, ou pede reembolso do que ja'
   * pagou, chegava aqui com a nota na mao e sem onde anexa-la: guardava o PDF
   * por meses e reencontrava-o na hora de prestar contas, se reencontrasse.
   *
   * Agora os dois campos abrem junto com o pedido, e NAO sao obrigatorios. A
   * ausencia de `data-obrigatorio` e' o que garante isso — quem valida o
   * envio so' olha `.pn-arquivo[data-obrigatorio]`. Pedido de despesa futura,
   * que e' a maioria, segue saindo com os dois em branco.
   *
   * QUANDO ABREM. Nao ha' lista a' mao dos itens que pedem nota: ela teria de
   * ser reescrita a cada retificacao do edital, e o que envelhece calado e' o
   * que engana. A pergunta e' feita ao proprio catalogo, em `docs` e
   * `contas` — se o item cita documento fiscal, abre o par; se cita so' GRU
   * (as duas devolucoes de saldo, em Manutencao), abre so' o comprovante.
   *
   * `MODOS_DESPESA` cobre o que o texto nao diz. Os seis itens de missao em
   * pacote descrevem a prestacao como "diarias, passagem e seguro no SIPREC",
   * sem repetir "comprovante de despesa" — mas passagem e seguro sao compra de
   * fornecedor, com nota. Quem calcula despesa, comprova despesa.
   *
   * BOLSA NAO ENTRA, e nao por omissao do levantamento: os valores do Anexo
   * VII sao pagos pela CAPES direto ao beneficiario e nunca transitam pela
   * conta do projeto — a mesma razao que o aviso do `pn-guia` ja' da'.
   * Prestacao de contas de bolsa e' apolice, passaporte e relatorio, nao e'
   * nota. Nenhum dos 21 itens da rubrica cita documento fiscal, entao a
   * derivacao os deixa de fora sozinha.
   *
   * Hoje isto abre em 55 dos 84 itens do catalogo: 14 de 14 em Missoes de
   * trabalho, 29 de 30 em Acoes institucionais (fora a rubrica-mae, que e'
   * guarda-chuva e nao tem despesa propria), 12 de 19 em Manutencao de
   * projetos e nenhum em Bolsas.
   */
  const FISCAL = /nota fiscal|cupom fiscal|comprovante de despesa|\brecibos?\b|\bRPA\b/i;
  const PAGAMENTO = /faturas? do cart|\bGRU\b|\bboletos?\b|comprovante de pagamento|comprovante de transfer|extrato banc/i;
  const MODOS_DESPESA = ['diarias', 'diarias_brasil', 'passagem', 'seguro', 'missao'];

  // Os rotulos sao chave, e nao enfeite: e' por `label` que `subirAnexos`
  // casa o arquivo com o campo, que o comite le o que esta' conferindo, e que
  // a tela de prestacao reconhece o que ja' veio no pedido. Mudar o texto aqui
  // desliga o que foi anexado antes da mudanca.
  const DOC_NOTA = 'Nota fiscal ou cupom fiscal (recibo/RPA, quando pessoa física)';
  const DOC_TRANSFERENCIA = 'Comprovante de transferência (fatura do Cartão BB Pesquisa, TED, boleto ou GRU)';

  function docsDaPrestacao(item) {
    if (!item) return [];
    const texto = (item.docs || []).concat(item.contas || []).join('\n');
    const nota = FISCAL.test(texto) || MODOS_DESPESA.indexOf(item.calculo) >= 0;
    // Onde ha' nota ha' pagamento: o dinheiro saiu da conta do AUXPE, e o
    // SIPREC quer a fatura ou o comprovante no lugar do extrato bancario. O
    // contrario nao vale — devolucao por GRU nao tem fornecedor nem nota.
    if (!nota && !PAGAMENTO.test(texto)) return [];
    return (nota ? [{ nome: DOC_NOTA, obrigatorio: false, daPrestacao: true }] : [])
      .concat([{ nome: DOC_TRANSFERENCIA, obrigatorio: false, daPrestacao: true }]);
  }

  /**
   * O item escolhido no formulário, ou null.
   *
   * O `<option>` vale pelo `id` do catálogo, não mais pelo título por extenso:
   * título é texto do edital, e texto do edital muda — na retificação e na
   * tradução. Ver o cabeçalho de `pedido-catalogo.js`.
   */
  function itemEscolhido(modal) {
    const r = modal.querySelector('#pn-rubrica');
    const i = modal.querySelector('#pn-item');
    if (!r || !i || !i.value) return null;
    return window.CGT_PEDIDO_CATALOGO.acharPorId(i.value)
      // Opção de resgate do `põe`: pedido salvo cujo item saiu do catálogo
      // entra no `<select>` com o TÍTULO no value, não com um id.
      || window.CGT_PEDIDO_CATALOGO.achar(r.value, i.value);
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

  /* ---------- O código do pedido ---------- */

  /**
   * `P00000000`, `P00000001`, e assim por diante — o número É o id do
   * documento.
   *
   * O id anterior era carimbo de tempo com sufixo aleatório
   * (`PED-20260817161253-0jav`): único, ordenável, e impossível de ditar por
   * telefone ou achar numa lista. Quem opera a fila pede "o pedido tal" em voz
   * alta, e essa é a forma que o sistema tem de responder.
   *
   * O contador mora DENTRO da rede — `redes/{rede}/contadores/pedidos` —, e
   * não em `config/`, na raiz. Um contador global entre inquilinos faria duas
   * coisas erradas de uma vez: contaria para uma rede o volume de todas as outras
   * redes (`P00000412` diz quantos pedidos existem no sistema inteiro), e
   * amarraria a numeração de uma rede ao movimento das demais. A subárvore por
   * rede existe justamente para isso não acontecer.
   *
   * A transação é o que impede dois coordenadores pedindo ao mesmo tempo de
   * receberem o mesmo número. E o mesmo número seria pior que um erro: a
   * gravação usa `{ merge: true }`, então o segundo pedido não falharia — ele
   * se fundiria ao primeiro, em silêncio, e o primeiro deixaria de existir sem
   * que ninguém visse acontecer.
   *
   * O número é reservado ANTES de subir anexo e ANTES de gravar. Se algo
   * falhar depois, aquele número fica vago e a sequência ganha um buraco. É o
   * lado certo do erro: pular número é contabilmente inofensivo — a auditoria
   * pergunta e a resposta é "envio que falhou" —, repetir número apaga pedido.
   */
  async function proximoCodigo(ctx) {
    const { db, fs } = ctx.sdk;
    const ref = fs.doc(db, 'redes', REDE, 'contadores', 'pedidos');
    const n = await fs.runTransaction(db, async (tx) => {
      const atual = await tx.get(ref);
      const prox = atual.exists() ? (Number(atual.data().proximo) || 0) : 0;
      tx.set(ref, { proximo: prox + 1 }, { merge: true });
      return prox;
    });
    return 'P' + String(n).padStart(8, '0');
  }

  /** Já tem código de pedido? (Rascunho e pedido antigo não têm.) */
  const temCodigo = (id) => /^P\d{8}$/.test(String(id || ''));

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
   *
   * O PEDIDO DEVOLVIDO NÃO VOLTA COM TUDO EM BRANCO.
   *
   * Até aqui esta função desenhava um campo de arquivo novo para CADA
   * documento exigido, sem olhar o que já tinha sido enviado. Quem recebia um
   * pedido de volta por causa de um documento ilegível via a lista inteira
   * aberta, como se nada tivesse sido entregue — e reanexava os cinco para
   * corrigir um. Pior: reenviar um documento já APROVADO substitui o arquivo
   * sobre o qual o comitê já decidiu, apagando a decisão sem ninguém tomá-la.
   *
   * Agora cada documento sabe em que pé está:
   *
   *   entregue e aprovado    linha travada, com o nome do arquivo e o selo.
   *                          Trocar é possível, mas por decisão explícita —
   *                          o botão "Substituir" abre o campo;
   *   entregue, em análise   igual, com o selo do que ainda não foi avaliado;
   *   RECUSADO               o campo abre, e só ele. O motivo da recusa fica
   *                          ao lado, na linha em que se corrige;
   *   não entregue           campo aberto, como sempre foi.
   *
   * O casamento é por `label`, que é o rótulo com que o arquivo subiu — o
   * mesmo `d.nome` deste desenho. É o que `subirAnexos` já usa para aposentar
   * o recusado quando o substituto chega.
   */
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

      // O campo. Nasce escondido quando o documento já está entregue: quem
      // quiser trocar clica em "Substituir", e a troca passa a ser um ato.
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

    // Os três grupos saem em sequência, e não de um `concat` só, porque entre
    // o segundo e o primeiro entra uma frase: sem ela, dois campos sem asterisco
    // nenhum aparecem no meio dos que o edital exige e parecem esquecimento —
    // ou, pior, parecem obrigatórios que alguém deixou de marcar. O índice
    // segue corrido nos três para o `id` do campo não repetir: é por ele que
    // o botão "Substituir" acha o input que vai revelar.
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
    // O seguro é DE UMA MISSÃO, e missão tem ida e volta. Sem `datas` o pedido
    // nascia sem elas — e duas coisas leem `data_ida`/`data_volta` de fora do
    // formulário: `periodoDeUso`, que classifica o pedido no funil do
    // Orçamento, e o prazo de prestação de contas, que conta 5 dias do fim da
    // missão. Sem as datas, os dois caíam no ano civil: 31 de dezembro para o
    // seguro de uma missão de março.
    seguro:         { datas: 1, pessoas: 1, seguro: 1 },
    diarias_brasil: { pais: 'origem', brasil: 1, datas: 1, pessoas: 1, diarias: 1,
                      grupoFixo: 'B' },
    bolsa_exterior: { pais: 'destino', meses: 1, bolsa: 1 },
    // A BOLSA NO BRASIL NÃO SE MULTIPLICA.
    //
    // As cinco linhas do Anexo VII são pacote fechado por beneficiário, com
    // valor tabelado por tempo de vigência — e a tabela NÃO é linear: o
    // Professor Visitante salta R$ 19.450,00 de 10 para 11 meses, contra
    // R$ 14.400,00 nos degraus anteriores. Uma conta de mensalidade × meses
    // erraria justamente nas pontas, que é onde o pedido é maior.
    //
    // Por isso não há campo de mensalidade aqui, nem câmbio, nem região: o
    // tempo é escolhido numa lista com os tempos que a tabela prevê, e o valor
    // vem dela. Escolher "11 meses" onde a tabela não tem a linha 11 — é o
    // caso do Doutorado Sanduíche — nem chega a ser possível.
    bolsa_brasil:   { meses_tabela: 1 },
  };

  /* ---------- Listas de referência ---------- */

  // Carregadas uma vez por abertura do modal, de `/assets/dados/`. Ficam aqui
  // porque `calculoHTML` é síncrono — ele desenha o formulário inteiro de uma
  // vez, e não pode esperar um `fetch` no meio.
  const REF = { paises: [], estados: [], municipios: null, uf: null };

  /** Sem acento, sem pontuação, minúsculas — para casar nome com nome. */
  function chave(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  /**
   * Onde o IBGE e a Portaria 132/2016 escrevem o mesmo país de formas
   * diferentes.
   *
   * A lista que a pessoa escolhe é a do IBGE (`/assets/dados/paises.json`), que
   * é a lista de referência do sistema. Mas quem decide a DIÁRIA é o grupo da
   * Portaria, e as duas fontes divergem em 19 dos 193 nomes: "Eswatini" e
   * "Suazilândia", "Mianmar" e "Myanmar", "República da Coreia" e "Coréia do
   * Sul". Sem esta ponte, escolher a Coreia daria diária zero — e zero não
   * parece erro, parece um orçamento apertado.
   *
   * Há teste que confere as duas listas inteiras: se uma delas mudar e sobrar
   * país sem grupo, ele falha antes de o orçamento sair errado.
   */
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

  /** O grupo de diária daquele país, ou null se a Portaria não o traz. */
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

  /**
   * A lista do seletor de país.
   *
   * Vem do JSON do IBGE, e não da tabela da Portaria — é a lista de referência
   * do sistema, a mesma que as outras telas usam. Mas a Portaria tem dois
   * destinos que o IBGE não lista, porque não são Estados-membro da ONU: Hong
   * Kong (grupo D) e Taiwan (grupo C). Tirá-los da lista seria tirar da rede
   * dois destinos que o edital paga, então eles entram no fim.
   */
  function paisesParaSelect(papelDoPais) {
    const T = window.CGT_TABELAS || {};
    const doIbge = (REF.paises || []).map(p => p.nome).filter(Boolean);
    const vistos = new Set(doIbge.map(chave));
    const soDaPortaria = Object.keys(T.paises || {})
      .filter(p => !vistos.has(chave(p)) && !PAIS_ALIAS[chave(p)]
                   && !Object.values(PAIS_ALIAS).includes(p));
    // Sem o JSON (falha de rede), a tabela da Portaria segura o formulário:
    // cadastro sem a lista bonita é melhor que cadastro travado.
    const lista = doIbge.length ? doIbge.concat(soDaPortaria)
                                : Object.keys(T.paises || {});
    // O Brasil sai do DESTINO.
    //
    // A lista do IBGE o traz e a Portaria 132/2016 não — ela é tabela de
    // diária INTERNACIONAL. Escolhido "Brasil" como destino, `grupoDoPais`
    // devolve vazio, a conta pula a linha das diárias e o total sai sem elas.
    //
    // E a escolha nem faz sentido: atividade no Brasil é outro modo
    // (`diarias_brasil`, Grupo B fixo, com UF e município). Destino Brasil numa
    // missão internacional é sempre erro de quem preenche — e antes desta
    // linha nem existia, porque a lista da Portaria não tinha o Brasil para
    // oferecer. Ele só apareceu quando a lista do IBGE entrou.
    const podados = papelDoPais === 'destino'
      ? lista.filter(p => chave(p) !== 'brasil') : lista;
    return podados.sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }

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
        + paisesParaSelect(m.pais).map(p => {
            const g = grupoDoPais(p);
            const sufixo = (m.grupoFixo || !T.diaria_usd) ? ''
              : (g ? ' — Grupo ' + g + ' · US$ ' + T.diaria_usd[g] + '/dia'
                   : ' — sem grupo na Portaria 132/2016');
            return '<option value="' + esc(p) + '">' + esc(p) + esc(sufixo) + '</option>';
          }).join('')
        + '</select>');
    }

    // Atividade NO BRASIL: o lugar não é uma cidade digitada, são a UF e o
    // município do IBGE — as mesmas listas que o resto do sistema usa. Vale
    // só aqui: para destino no exterior não existe lista de cidades do mundo
    // em `/assets/dados/`, e inventar uma seria pior que o campo aberto.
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
      // Ordem numérica, e não a de inserção: '10' viria antes de '2' numa
      // ordenação de texto, e a lista de tempos ficaria fora de ordem.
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

    // O câmbio não se digita, e vem do dia.
    //
    // Duas taxas convivem no programa, e servem a momentos diferentes:
    //
    //   R$ 6,00 / R$ 6,59   premissa dos Anexos V e VI. Dimensionou a
    //                       PROPOSTA — é com ela que o teto de cada rubrica
    //                       foi calculado, lá atrás.
    //   PTAX do dia         o que a CAPES paga de verdade. "A conversão será
    //                       feita pela taxa de venda do dólar divulgada pelo
    //                       Banco Central na data do pagamento."
    //
    // A fase do edital passou; a rede está executando. Um pedido de gasto é
    // desembolso, não proposta — então quem fecha o valor é a taxa do dia, e
    // a premissa do edital fica ao lado, como referência de quanto o teto
    // comportava. Fechar hoje a R$ 6,00 pediria mais reais do que os dólares
    // custam, e a diferença voltaria como glosa na prestação de contas.
    //
    // Enquanto o Banco Central não responde, o campo segura a premissa: é
    // melhor um número conhecido e nomeado do que um campo vazio.
    //
    // `readonly`, e não `disabled`: o valor precisa continuar sendo lido pela
    // conta e ir junto na gravação.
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

  /* ---------- O dólar de hoje ---------- */

  // Uma consulta por sessão. `null` = ainda não veio; `false` = tentou e não
  // deu — e os dois se dizem de formas diferentes na tela.
  let ptax = null;

  /**
   * A PTAX de fechamento mais recente, do Banco Central.
   *
   * Janela de dez dias porque a PTAX não publica em fim de semana nem feriado:
   * pedir "a cotação de hoje" num sábado devolve lista vazia, e a tela diria
   * que a consulta falhou quando o que houve foi o calendário.
   *
   * Mesma fonte de `automacao/cambio_ptax.py`, que guarda a série histórica
   * para a prestação de contas — aqui só se lê o último fechamento, e por
   * isso a consulta vai direto ao BCB em vez de passar pelo banco: o valor é
   * público, não é dado da rede, e não precisa de sessão para ser lido.
   */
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

  /**
   * Põe a cotação do dia no campo do câmbio e refaz a conta.
   *
   * A conta é refeita porque o valor mudou embaixo dela: o formulário desenha
   * com a premissa do edital, e o Banco Central responde depois. Sem refazer,
   * o total continuaria o da premissa e ninguém veria o número trocar.
   */
  async function pintarPtax(modal, item) {
    if (!modal.querySelector('#pn-c-ptax')) return;
    const c = await buscarPtax();
    // O bloco pode ter sido redesenhado enquanto a consulta ia e voltava.
    const alvo = modal.querySelector('#pn-c-ptax');
    const campo = modal.querySelector('#pn-c-cambio');
    if (!alvo || !campo) return;
    const premissa = campo.dataset.premissa || '';

    if (!c) {
      // Sem cotação, a premissa do edital segura o pedido — e a tela DIZ que
      // é ela, com todas as letras. Um número que se apresenta como "o dólar
      // de hoje" sem ser é pior do que um número velho assumido.
      alvo.innerHTML = '<strong>Não foi possível consultar o dólar de hoje</strong> no '
        + 'Banco Central. O valor está fechado em <strong>R$ ' + esc(premissa)
        + '</strong>, a premissa do edital que dimensionou a proposta — não é a taxa '
        + 'do dia. Confira antes de enviar.';
      return;
    }

    // Quatro casas: é taxa de câmbio, e o BCB publica assim. Arredondar para
    // dois centavos numa taxa que multiplica dezenas de milhares de dólares
    // esconde diferença de centenas de reais.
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

    // O total muda com a taxa: refazer é o que faz o número na tela ser o
    // número do pedido.
    pintarConta(modal, item);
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
    // De onde saiu a taxa, e de que dia. Vai junto no pedido: quem refizer
    // esta conta na prestação de contas, meses depois, precisa saber se o
    // número veio do Banco Central — e de qual pregão — ou se é a premissa do
    // edital porque a consulta não respondeu naquele momento.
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
      // Dias menos um: o primeiro e o último valem meia diária cada. É a regra
      // do material da CAPES, e o exemplo oficial dela — 10 dias, 9 diárias.
      const q = Math.max(0, dias - 1);
      // Dois motivos diferentes para não haver grupo, e o segundo não se
      // resolve escolhendo de novo: há país na lista do IBGE que a Portaria de
      // 2016 não traz. Dizer "escolha o país" a quem já escolheu manda a
      // pessoa procurar um erro que não é dela.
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
        // Em BRL direto: pacote do Anexo VII não passa por câmbio. Entra em
        // `reais`, e não em `usd`: o total é `usd * cambio + reais`, e uma
        // linha que só aparecesse na tabela sem entrar no acumulador daria um
        // pedido com parcela à vista e total zerado.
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
    return { modo: item.calculo, linhas, avisos, cambio, cambioFonte, cambioDia,
             pessoas, dias, porPessoa, total: porPessoa * pessoas };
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
      // A nota diz de onde veio a taxa, porque as duas origens têm peso
      // diferente na hora de conferir: a do Banco Central é a que a CAPES usa,
      // a do edital é a que dimensionou a proposta e está aqui só porque a
      // consulta não respondeu.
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
  /**
   * O que precisa ser dito da rubrica INTEIRA, com item escolhido ou não.
   *
   * Bolsa não é gasto da Rede: a CAPES paga o bolsista direto, e o dinheiro
   * nunca passa pela conta do projeto. Quem diz isso é o próprio catálogo, na
   * vedação "pagamento de bolsa com recurso de custeio": «nenhum pedido de
   * gasto da Rede deve conter mensalidade, passagem ou seguro de bolsista do
   * Anexo VII — esses valores nunca transitam pela conta da Rede».
   *
   * A rubrica fica no formulário mesmo assim, por decisão de produto: é aqui
   * que a indicação do bolsista é registrada e acompanhada junto com o resto,
   * numa fila só. Só que a tela precisa dizer o que a pessoa está fazendo —
   * senão ela preenche um valor achando que está pedindo dinheiro, e o
   * Comitê aprova achando que está comprometendo orçamento que não existe.
   *
   * Vai ACIMA da regra do item e aparece com item escolhido: é justamente na
   * hora de preencher o valor que o mal-entendido acontece.
   */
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
      // O que a rubrica descreve e não se pede aqui. Sai do seletor, mas
      // continua dito: quem procura "Resposta a diligência no SIPREC" e não
      // acha precisa ler que aquilo existe e não é pedido de gasto — senão
      // conclui que o sistema esqueceu, e abre chamado.
      const proc = procedimentos || [];
      const procHTML = proc.length
        ? '<h4>Desta rubrica, mas não se pede aqui</h4>'
          + '<ul class="pn-guia-proc">'
          + proc.map(p => '<li><strong>' + esc(p.item) + '</strong>'
              + (p.porque_nao ? '<span>' + esc(p.porque_nao) + '</span>' : '') + '</li>').join('')
          + '</ul>'
        : '';
      // Dizer o que foi escondido, e por quê. Lista curta sem explicação faz a
      // pessoa procurar o item que viu no manual e concluir que o sistema
      // quebrou — quando ele está certo e ela é que não pede aquilo.
      //
      // De quem sao os escondidos depende de QUEM OLHA. A frase era fixa —
      // "sao pedidos pelo Comite Gestor ou pelo Comite Administrativo" — e
      // passou a mentir no dia em que o proprio Comite Gestor ganhou a tela:
      // para ele, o que esta escondido e' o envelope de tema e projeto.
      const nota = escondidos
        ? '<div class="guidelines-obs">Outros ' + escondidos + ' item(ns) desta '
          + 'rubrica são pedidos ' + (donoDosEscondidos
              || 'pelo <strong>Comitê Gestor</strong> ou pelo '
                 + '<strong>Comitê Administrativo</strong>')
          + ' — saem de outro envelope do orçamento.</div>'
        : '';
      return avisoRubricaHTML(rubrica) + nota + (ved.length
          // Classe própria: cada vedação é um bloco de três a quatro linhas —
          // o nome em negrito e a norma que proíbe — e precisa respirar mais
          // que uma lista de documentos, que são frases curtas.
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
      // "envelope" em vez de "tema e projeto": para o Comitê Gestor o envelope
      // é a rede, e ele não tem nem tema nem projeto. A frase vale para os
      // dois, e `pn-fixos` diz qual é o de quem está olhando.
      + '<div class="guidelines-obs"><strong>De onde sai o pedido:</strong> '
      + 'instituição e envelope do orçamento vêm do seu vínculo — não se '
      + 'escolhem aqui.</div>';
  }

  function esqueleto(ctx) {
    const anos = anosDe(ctx.rede);
    const campos = CAMPOS.map(c => c.chave === 'ano' ? Object.assign({}, c, { opcoes: anos }) : c);

    // Painel esquerdo: a regra do item, reescrita a cada escolha.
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

    // Campos separados por seção no painel direito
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

    // Radio cards de rubrica + select oculto (JS lê o select)
    // Bolsas e ações institucionais não aparecem neste formulário.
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

    // Bloco condicional: Missões de Trabalho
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

    // Bloco condicional: Manutenção de Projetos
    const blocoManutencao = '<div id="pn-bloco-manutencao" hidden>'
      + '<div class="srv-form-group">'
          + '<label class="srv-form-label" for="pn-item">Categoria de Custeio <span class="pdc-req">*</span></label>'
          + '<select class="srv-form-input" id="pn-item"><option value="">Selecione a categoria…</option></select>'
      + '</div>'
      + campo('pn-descricao', 'Descrição Específica do Item / Serviço', 'textarea', 'Descreva o item, serviço ou evento…', null, true)
      + campo('pn-valor', 'Valor Total Solicitado', 'moeda', 'R$ 0,00', null, true)
    + '</div>';

    // Seção 1: Tema e Plano de Ação — selects com dados cadastrados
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

    // Seção 2: Rubrica + campos condicionais
    const corpoS2 = rubricaBloco + blocoMissao + blocoManutencao;

    // Seção 3: Documentos condicionais por rubrica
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

    // Seção 4: Justificativa + outros campos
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

    // O `<select>` devolve o id; o banco guarda os dois.
    //
    // `item` (o título) continua sendo gravado porque é o que se lê no console
    // do Firestore, é o que a exportação para a CAPES imprime — sempre em
    // português —, e é a única chave que os pedidos anteriores a este campo
    // têm. `item_id` é o que passa a valer para casar com o catálogo.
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
        // Atividade no Brasil grava o município escolhido no MESMO campo da
        // cidade digitada: quem lê o pedido quer o lugar, não a origem do
        // dado. A UF entra à parte porque só existe no caso nacional.
        destino_cidade: v('cidade') || v('municipio'),
        destino_uf: v('uf'),
        data_ida: v('ida'),
        data_volta: v('volta'),
        data_inicio: v('inicio'),
        meses: Number(String(v('meses')).replace(',', '.')) || 0,
        participantes: conta.pessoas,
        // Os campos CRUS da calculadora, para o rascunho poder voltar inteiro.
        //
        // A `memoria_calculo` guarda o RESULTADO em prosa — "9 diárias × US$
        // 370" —, e disso não se remonta o formulário: a passagem, a
        // mensalidade, a região e o alto custo não aparecem lá como número
        // isolado. Sem estes, continuar um rascunho devolvia a tela com o
        // destino e as datas preenchidos e o valor da passagem em branco, e a
        // conta caía sozinha para menos do que já estava salvo.
        calculo_campos: {
          pais: v('pais'), cidade: v('cidade'), uf: v('uf'), municipio: v('municipio'),
          ida: v('ida'), volta: v('volta'), inicio: v('inicio'), meses: v('meses'),
          pessoas: v('pessoas'), passagem: v('passagem'),
          mensalidade: v('mensalidade'), regiao: v('regiao'),
          altocusto: !!(modal.querySelector('#pn-c-altocusto') || {}).checked,
        },
        cambio: conta.cambio,
        // A taxa sozinha não se defende numa prestação de contas: "R$ 5,20"
        // pode ser o fechamento do Banco Central de um dia ou um número que
        // alguém teclou. A origem e a data do pregão vão junto.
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

  /**
   * Sobe os anexos NOVOS e devolve a lista inteira, com os que já estavam.
   *
   * `gravar` escreve com `{ merge: true }`, mas array não se funde: gravar
   * `attachments: [...]` SUBSTITUI o array inteiro. Continuando um rascunho
   * sem anexar nada de novo, isto devolveria `[]` e apagaria do documento os
   * arquivos já enviados — que continuariam no bucket, sem ninguém que os
   * alcançasse, porque o caminho deles só existia ali.
   *
   * Por isso a lista começa no que veio do documento, e não vazia.
   */
  async function subirAnexos(modal, ctx, id) {
    const anexos = (ctx.anexos || []).slice();
    const inputs = modal.querySelectorAll('.pn-arquivo');
    const token = localStorage.getItem('cgt_token');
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
      formData.append('rede', REDE || 'default');
      formData.append('categoria', 'pedidos');
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: token ? { 'Authorization': `Bearer ${token}` } : {},
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || 'Falha ao enviar anexo.');
      }
      const data = await res.json();
      anexos.push({
        id: data.id,
        arquivo_id: data.id,
        label: rotulo,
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
      // O que já subiu num salvamento anterior conta. Sem isto, continuar um
      // rascunho exigiria reanexar tudo — e o campo de arquivo do navegador
      // não se preenche por script, então não haveria como a pessoa "manter" o
      // que já estava lá: ela teria de caçar os PDFs de novo no computador.
      // País sem grupo na Portaria não vira diária zero, calado.
      //
      // `calcular` só empurra um aviso quando o país escolhido não tem grupo,
      // e aviso não segura o envio: o pedido saía com o total sem a linha das
      // diárias — um valor errado, com cara de valor certo, para quem aprova.
      //
      // Não é hipótese: a lista do IBGE tem país que a Portaria de 2016 não
      // traz (hoje, "Sudão do Sul"; amanhã, o próximo país que nascer). O
      // enquadramento é decisão do Comitê Administrativo, não do formulário.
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

      // Documento RECUSADO não conta como entregue. Sem este filtro, o pedido
      // devolvido por documento ilegível podia ser reenviado sem trocar nada:
      // a validação via o rótulo na lista, dava por cumprido, e o comitê
      // reabria para encontrar exatamente o mesmo arquivo que tinha recusado.
      const jaVeio = new Set((ctx.anexos || [])
        .filter(a => a && a.status !== 'rejeitado')
        .map(a => a.label || ''));
      const semDoc = [...modal.querySelectorAll('.pn-arquivo[data-obrigatorio]')]
        .filter(i => (!i.files || !i.files.length) && !jaVeio.has(i.dataset.nome))
        .map(i => i.dataset.nome);
      if (semDoc.length) {
        status_el.textContent = 'Falta anexar: ' + semDoc.join(', ') + '.';
        status_el.className = 'pn-status pn-erro';
        return false;
      }

      // E o recusado tem de ser SUBSTITUÍDO, não só existir.
      //
      // A troca é cobrada pelo rótulo, quando há campo com aquele rótulo na
      // tela. Quando não há — o catálogo do item mudou entre o pedido e a
      // correção, e o campo daquele documento não existe mais —, cobra-se
      // qualquer anexo novo: recusar o reenvio sem oferecer onde anexar
      // deixaria a pessoa presa num pedido que ela não tem como consertar.
      const recusados = (ctx.anexos || []).filter(a => a && a.status === 'rejeitado');
      if (recusados.length) {
        const campos = [...modal.querySelectorAll('.pn-arquivo')];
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

    const { db, fs } = ctx.sdk;

    // O rascunho não gasta número.
    //
    // Id de documento não se renomeia. Como o código só nasce no envio, o
    // documento do rascunho NÃO pode ser o documento do pedido: no envio nasce
    // outro, com o número por nome, e o rascunho morre no mesmo lote.
    //
    // Por isso o rascunho leva um id que ninguém confunde com código — quem vê
    // `RASC-…` no console sabe que aquilo ainda não é pedido, e quem vê a
    // lista não lê um número que pode nunca ser usado.
    //
    // O `enviado` só pede número quando ainda não tem: pedido devolvido que
    // volta a ser enviado mantém o dele. Renumerar quebraria a única coisa que
    // o código promete — que ele identifica o mesmo pedido do começo ao fim.
    let id = ctx.id;
    let rascunhoASubstituir = null;

    try {
      // Dentro do `try`: reservar número fala com o banco, e falar com o banco
      // falha. Fora daqui, um contador que a regra recusasse subiria como
      // exceção não tratada — o modal ficava aberto, com o botão de volta ao
      // normal e nenhuma linha de status dizendo o que houve.
      if (status === 'enviado' && !temCodigo(id)) {
        rascunhoASubstituir = id || null;
        try {
          id = await proximoCodigo(ctx);
        } catch (e) {
          // Um erro com nome, e não `permission-denied` cru.
          //
          // Só há um jeito de o contador negar a quem já podia abrir pedido: a
          // regra que o protege não está publicada. Isso acontece quando o
          // Hosting sai na frente do `firestore.rules` — e quem lê a tela é o
          // coordenador, que não tem como adivinhar que o problema é de
          // publicação e vai reclamar do próprio pedido.
          if (e && e.code === 'permission-denied') {
            throw new Error('o numerador de pedidos ainda não foi liberado nesta '
              + 'rede. Avise a coordenação: falta publicar as regras do banco '
              + '(firebase deploy --only firestore:rules). O rascunho está salvo.');
          }
          throw e;
        }
      } else if (!id) {
        id = 'RASC-' + new Date().toISOString().replace(/\D/g, '').slice(0, 14)
          + '-' + Math.random().toString(36).slice(2, 6);
      }

      const anexos = await subirAnexos(modal, ctx, id);
      const agora = new Date().toISOString();

      // Este documento está NASCENDO, ou já existia?
      //
      // A pergunta não é "tem `ctx.id`?": o rascunho tem id e mesmo assim o
      // envio grava num documento novo, porque o número vira o nome. Nasce
      // quando não havia id nenhum, ou quando há um rascunho sendo trocado
      // pelo pedido numerado.
      //
      // Três campos dependem disso, e os três estavam errados no reenvio de um
      // pedido devolvido — que até agora era impossível, e por isso ninguém
      // tinha visto.
      const nascendo = !ctx.id || !!rascunhoASubstituir;

      /**
       * De qual envelope do orcamento este pedido sai.
       *
       * `orcamento.nivel` sempre existiu — comite_gestor | tema | projeto, e o
       * SCHEMA diz que a chave da linha e' (nivel, rubrica, exercicio). O
       * PEDIDO nunca gravou o campo, e por isso a metade do dinheiro que ele
       * representa nao tinha como achar a linha certa: o Orcamento acabava
       * lancando tudo pela `ies`, que e' a instituicao de quem clicou.
       *
       * Sai do proprio item, que ja' diz quem pede — o mesmo dado que
       * `podeEsteItem` le para montar o formulario. Nao ha' o que perguntar a
       * pessoa: o envelope e' consequencia do que ela escolheu.
       *
       * So' no nascimento, pela mesma razao do escopo: um pedido pertence ao
       * envelope em que nasceu, e o reenvio de um devolvido nao o muda de pote.
       */
      const nivel = (itemEscolhido(modal) || {}).quem_pede === 'comite_gestor'
        ? 'comite_gestor'
        : (escopo.projeto_id ? 'projeto' : 'tema');

      const doc = Object.assign({},
        // O ESCOPO só se grava no nascimento. Ele traz `projeto_id` e `tema`
        // da sessão de HOJE: se a pessoa mudou de projeto entre o pedido e a
        // correção, regravá-lo MOVERIA o pedido de projeto em silêncio — e o
        // Orçamento agrega por `projeto_id`. Um pedido pertence ao projeto em
        // que nasceu.
        nascendo ? escopo : {},
        nascendo ? { ies: ctx.sessao.ies_origem || '', nivel: nivel } : {},
        {
        status: status,
        rubrica: dados.rubrica,
        ano: dados.ano,
        valor: dados.valor,
        descricao: dados.descricao,
        item: dados.item,
        // A chave estável do catálogo, ao lado do título. Ver o cabeçalho de
        // `pedido-catalogo.js`: sem ela, renomear um item do edital desliga do
        // catálogo todo pedido já gravado.
        item_id: dados.item_id,
        beneficiario: dados.beneficiario,
        // No topo do documento, e nao so' dentro de `campos_valores`: e' por
        // `beneficiario_email` que o gatilho cria a ficha da pessoa, e e' por
        // ele que a regra deixa o proprio beneficiario ler o pedido que o cita.
        // Enterrado no array, nenhum dos dois o alcancaria.
        beneficiario_email: (dados.beneficiario_email || '').trim().toLowerCase(),
        beneficiario_vinculo: dados.beneficiario_vinculo || null,
        // O que o BENEFICIÁRIO tem de guardar, copiado do item no momento do
        // pedido. Vai para o e-mail que ele recebe quando o pedido é aprovado.
        //
        // Copiado, e não consultado depois: o servidor não tem o catálogo do
        // edital — ele vive em `pedido-itens.js`, sob `public/` —, e mesmo que
        // tivesse, o edital pode ser retificado entre o pedido e a viagem. O
        // que vale para quem viaja é a regra do dia em que ele pediu, e é essa
        // que a auditoria vai cobrar.
        obrigacoes: (itemEscolhido(modal) || {}).contas || [],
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
        // `criadoEm` é a data de ABERTURA, e ela não se repete.
        //
        // Regravada no reenvio, ela zeraria o relógio: a lista ordena por ela,
        // a linha mostra "há N dias" a partir dela, e o KPI do pedido mais
        // antigo da fila a usa. Um pedido devolvido em março e corrigido em
        // agosto voltaria para a fila como se tivesse nascido em agosto — e a
        // demora que a tela existe para denunciar sumiria.
        ...(nascendo ? { criadoEm: fs.serverTimestamp() } : {}),
        atualizadoEm: fs.serverTimestamp(),
        // A trilha ACRESCENTA. Array não se funde: gravar `historico: [x]`
        // substitui o array inteiro, e no reenvio isso apagaria o envio
        // original, a devolução e o motivo dela — justamente o que a pessoa
        // está corrigindo, e o que a auditoria vai procurar.
        historico: (ctx.historico || []).concat([{
          acao: status !== 'enviado' ? (nascendo ? 'rascunho_criado' : 'rascunho_salvo')
              : (ctx.statusAnterior === 'devolvido' ? 'pedido_reenviado' : 'pedido_enviado'),
          por: ctx.sessao.uid,
          // O NOME, e não só o uid.
          //
          // A tela grava `por_nome` nas ações dela — aprovar, devolver,
          // carimbar documento — e a trilha lê `por_nome || por`. Só o envio
          // não gravava, então a primeira linha do histórico de todo pedido
          // aparecia como vinte caracteres do Firestore.
          //
          // Passou a incomodar de verdade com o Comitê Gestor pedindo: quem
          // decide precisa ver QUEM abriu, porque o `quem` de metade dos itens
          // institucionais exige vínculo formal ao próprio comitê.
          por_nome: ctx.sessao.nome || '',
          em: agora,
        }]),
        // O motivo da devolução descrevia o ciclo que acabou de se fechar.
        // Deixado no documento, ele reapareceria no painel ao lado de um
        // pedido que já foi corrigido, como se a pendência continuasse.
        ...(ctx.statusAnterior === 'devolvido' && status === 'enviado'
            ? { motivoDevolucao: null } : {}),
      });
      const ref = fs.doc(db, 'redes', REDE, 'pedidos', id);
      if (rascunhoASubstituir) {
        // Os dois num LOTE, que no Firestore é atômico: ou o pedido nasce e o
        // rascunho morre, ou nada acontece.
        //
        // Em sequência haveria dois meios-caminhos, e os dois ruins. Se o
        // apagar falhasse depois do gravar, a pessoa veria o mesmo pedido duas
        // vezes — um numerado e um rascunho — e não saberia qual editar. Se
        // fosse na ordem inversa e o gravar falhasse, o rascunho estaria
        // perdido e o pedido não existiria.
        const lote = fs.writeBatch(db);
        lote.set(ref, doc, { merge: true });
        lote.delete(fs.doc(db, 'redes', REDE, 'pedidos', rascunhoASubstituir));
        await lote.commit();
      } else {
        await fs.setDoc(ref, doc, { merge: true });
      }
      // Só depois de gravar: se falhou, `ctx.id` continua apontando para o
      // rascunho, e tentar de novo continua de onde parou em vez de abrir um
      // pedido órfão.
      ctx.id = id;

      status_el.textContent = status === 'enviado'
        ? 'Pedido ' + id + ' enviado. O Comitê Administrativo vai analisar.'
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
     * O Comitê Gestor vê o envelope DELE, e não o catálogo inteiro.
     *
     * Enquanto ele não tinha o botão de pedir, este filtro devolvia `true` e
     * ninguém notava — era ramo morto, decidindo o que mostrar num formulário
     * que aquele papel não conseguia abrir. Com o botão, `true` passaria a
     * significar coisa bem concreta: ele poderia abrir pedido de material de
     * consumo de projeto, sem projeto nenhum, contra o teto que os
     * coordenadores disputam.
     *
     * E não haveria segunda trava. `firestore.rules` não olha rubrica nem
     * item, e `escopoDeEscrita` devolve `{}` para ele: este filtro é o ÚNICO
     * lugar da pilha inteira onde a divisão de três níveis de `orcamento.nivel`
     * ainda existe do lado do pedido.
     *
     * A plataforma e o Comitê Administrativo continuam vendo tudo. Nenhum dos
     * dois tem o botão de pedir; a passagem que resta é reabrir um rascunho
     * antigo, e ali esconder o item seria apagar o que a pessoa escreveu.
     */
    function podeEsteItem(i) {
      const s = ctx.sessao || {};
      if (s.plataforma || s.papel === 'comite_administrativo') return true;
      if (s.papel === 'comite_gestor') return i.quem_pede !== 'coordenacao';
      return i.quem_pede !== 'comite_gestor';
    }

    const listaCrua = (r) => (window.CGT_PEDIDO_ITENS && window.CGT_PEDIDO_ITENS[r]) || [];

    /**
     * Isto é um GASTO, ou é outra coisa que o catálogo também descreve?
     *
     * O catálogo veio do levantamento do edital e alimenta duas coisas: este
     * formulário e a tabela do manual de implantação. O manual quer tudo —
     * inclusive "Resposta a diligência no SIPREC", "Assinatura do AUXPE" e
     * "Taxas acadêmicas — VEDADO". O formulário é PEDIDO DE GASTO, e nenhum
     * dos três é dinheiro saindo: dois são ato administrativo, o terceiro é
     * proibição.
     *
     * Ofertados no seletor, eles fazem a pessoa montar um pedido inteiro —
     * valor, anexos, envio — por algo que não se paga. O pedido volta
     * devolvido, e o motivo não estava em lugar nenhum da tela.
     *
     * `pedivel: false` sai do seletor e vai para o painel da regra, como
     * orientação: a informação não se perde, muda de lugar.
     */
    function ehGasto(i) { return !!i && i.pedivel !== false; }

    function itensDa(r) {
      return listaCrua(r).filter(ehGasto).filter(podeEsteItem);
    }

    /**
     * Quantos itens desta rubrica são de outro papel.
     *
     * Conta só entre os que SÃO gasto: o aviso diz "outros N itens desta
     * rubrica são pedidos pelo Comitê Gestor", e somar aí os procedimentos
     * faria a frase mentir sobre eles.
     */
    function escondidosEm(r) {
      const todos = listaCrua(r).filter(ehGasto);
      return todos.length - todos.filter(podeEsteItem).length;
    }

    /** De quem e' o envelope que ESTE papel nao alcanca. */
    function donoDosEscondidos() {
      return (ctx.sessao || {}).papel === 'comite_gestor'
        ? 'pelo <strong>Coordenador de Tema</strong> ou de <strong>Projeto</strong>'
        : 'pelo <strong>Comitê Gestor</strong>';
    }

    /** O que a rubrica descreve mas não se pede: ato, obrigação, proibição. */
    function procedimentosDe(r) {
      return listaCrua(r).filter(i => i && i.pedivel === false);
    }
    function achar() {
      // Casa por `id` — o `value` do `<option>` — e confere que o item ainda
      // pertence ao que este papel pode pedir nesta rubrica. A conferência
      // importa: `acharPorId` varre o catálogo inteiro de propósito, e aqui a
      // pergunta é sobre a lista filtrada que está na tela.
      const achado = window.CGT_PEDIDO_CATALOGO.acharPorId(item.value);
      if (achado && itensDa(rub.value).indexOf(achado) !== -1) return achado;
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
      if (guia) guia.innerHTML = guiaHTML(rub.value, i, escondidosEm(rub.value),
                                          procedimentosDe(rub.value), donoDosEscondidos());
      // Os uploads são condicionais por rubrica (pn-docs-missao / pn-docs-manutencao)
      // e não dependem do item — não sobrescrever aqui.
      const calc = modal.querySelector('#pn-calculo');
      if (calc) {
        calc.innerHTML = calculoHTML(i);
        pintarConta(modal, i);
        // A cotação do dia chega depois, quando o Banco Central responder — e
        // aí ela entra no campo e a conta se refaz. Até lá o formulário
        // trabalha com a premissa do edital, dita como tal.
        pintarPtax(modal, i);
      }
    }

    /**
     * Escolhido o estado, os municípios dele.
     *
     * `municipios.json` tem 441 KB e 5.571 linhas — só é buscado quando alguém
     * escolhe uma UF, e um `<select>` com o país inteiro não seria escolha, era
     * rolagem. O filtro por UF deixa a maior lista em algumas centenas.
     */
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
      // Trocou de estado enquanto a lista vinha: quem manda é a escolha atual.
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

    // A escuta fica no contêiner, que não é refeito — os campos de dentro são.
    // Religar a cada troca de item empilharia um ouvinte por troca, e a conta
    // passaria a ser refeita uma vez por item já visitado.
    const calc = modal.querySelector('#pn-calculo');
    if (calc) {
      const refazer = () => pintarConta(modal, achar());
      calc.addEventListener('input', refazer);
      calc.addEventListener('change', (ev) => {
        // O estado reescreve a lista de municípios. Ouvido no contêiner, que
        // sobrevive à troca de item — os campos de dentro não.
        if (ev.target && ev.target.id === 'pn-c-uf') encherMunicipios(ev.target.value);
        refazer();
      });
    }

    // Rubrica em que este papel não pede nada sai do select: oferecer uma
    // rubrica que abre vazia é pior do que não oferecê-la.
    [...rub.options].forEach(o => {
      if (o.value && !itensDa(o.value).length) o.remove();
    });

    rub.addEventListener('change', () => {
      const itens = itensDa(rub.value);
      // `value` é o id; o texto é o título. Eram os dois a mesma string até
      // agora, e é isso que amarrava o pedido gravado ao texto do edital.
      item.innerHTML = '<option value="">Selecione…</option>'
        + itens.map(i => '<option value="' + esc(i.id) + '">'
            + esc(i.item) + '</option>').join('');
      item.disabled = !itens.length;
      pintarGuia();
    });
    item.addEventListener('change', pintarGuia);
    item.disabled = true;
  }

  /**
   * Devolve o rascunho ao formulário, campo a campo.
   *
   * A ordem importa e não é arbitrária: a rubrica preenche a lista de itens, e
   * o item desenha o bloco do cálculo. Preencher o país antes de escolher o
   * item seria preencher um campo que ainda não existe.
   *
   * O município espera a lista da UF, que é buscada por rede — daí o `await`
   * no meio: sem ele, o `<select>` ainda estaria com "Carregando…" quando o
   * valor fosse atribuído, e a escolha se perderia em silêncio.
   */
  async function preencher(modal, p) {
    if (!p) return;
    /**
     * Devolve o valor ao campo — e, num `<select>`, GARANTE que ele existe.
     *
     * Este e' o defeito que fazia o rascunho voltar pela metade. Atribuir a um
     * `<select>` um valor que nao esta' entre as opcoes nao da' erro: o
     * navegador simplesmente deixa o campo vazio. E as opcoes de tres campos
     * nao sao fixas —
     *
     *   pais       vem do JSON do IBGE. Se a leitura falhar, a lista cai para
     *              a tabela da Portaria, cujos nomes divergem em 19 dos 193
     *              paises: "Republica da Coreia" salvo, e nao existe na lista
     *   ano        sai da vigencia da rede. Se `configRede` falhar, a lista
     *              vira "ano corrente + 3", e um ano fora disso some
     *   municipio  depende da UF e chega por rede
     *
     * Ou seja: bastava uma leitura lenta entre salvar e reabrir para o pedido
     * voltar sem destino e sem ano — e a conta entao pedia para escolher o
     * pais DE NOVO, como se a pessoa nunca o tivesse escolhido.
     *
     * Preservar o que foi salvo vem antes de manter a lista pura: a opcao e'
     * acrescentada, marcada, e o valor sobrevive. Quem escolheu ja' escolheu.
     */
    const põe = (id, v) => {
      const e = modal.querySelector('#' + id);
      if (!e || v === undefined || v === null || v === '') return e;
      const valor = String(v);
      if (e.tagName === 'SELECT'
          && ![...e.options].some(o => o.value === valor)) {
        const op = document.createElement('option');
        op.value = valor;
        // "do pedido salvo", e nao "do rascunho": este resgate agora vale
        // tambem para o devolvido, que tem codigo e nao e' rascunho.
        op.textContent = valor + ' — do pedido salvo';
        e.appendChild(op);
      }
      e.value = valor;
      return e;
    };

    // A rubrica e o item passam pelo MESMO resgate dos outros campos.
    //
    // Eram os dois únicos atribuídos direto, e a atribuição direta some em
    // silêncio quando a opção não existe. E elas podem não existir: o
    // `<select>` de rubrica descarta a rubrica que ficou sem item para este
    // papel, e o de item só tem o que este papel pode pedir. Um pedido
    // devolvido cujo item saiu do filtro reabria com os dois campos vazios —
    // sem erro, sem aviso.
    //
    // O estrago passava longe de cosmético: sem item, `itemEscolhido` devolve
    // `null`, o bloco de anexos nasce sem nenhum documento obrigatório, a
    // validação do envio não acha o que cobrar, e o reenvio PASSA — gravando
    // `obrigacoes: []` por cima do que o beneficiário recebe no e-mail de
    // aprovação. Um pedido reenviado sem os documentos que o edital exige e
    // sem as obrigações de prestação de contas.
    const rub = põe('pn-rubrica', p.rubrica);
    if (rub && p.rubrica) rub.dispatchEvent(new Event('change', { bubbles: true }));
    // O `<select>` de item passou a valer por `id`. Um pedido gravado antes
    // desse campo só tem o título: acha-se o item por ele e usa-se o id dele.
    // Se o item saiu do catálogo, cai no título e o resgate acima o devolve
    // marcado como "do pedido salvo", igual a qualquer outro campo.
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

    // Os campos do cálculo. `calculo_campos` é o registro cru; pedido antigo
    // não o tem, e aí se aproveita o que está no topo do documento.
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
        // `encherMunicipios` é assíncrono; sem esperar, o valor abaixo cairia
        // num `<select>` que ainda diz "Carregando…".
        for (let i = 0; i < 40; i++) {
          const m = modal.querySelector('#pn-c-municipio');
          if (m && !m.disabled && m.options.length > 1) break;
          await new Promise(r => setTimeout(r, 50));
        }
        põe('pn-c-municipio', c.municipio || p.destino_cidade);
      }
    }

    // A conta se refaz com o que voltou, senão o total mostrado seria o de um
    // formulário vazio enquanto os campos já estão cheios.
    const calc = modal.querySelector('#pn-calculo');
    if (calc) calc.dispatchEvent(new Event('input', { bubbles: true }));
  }

  /** O que já subiu, dito no lugar dos campos de arquivo. */
  /**
   * O que já subiu — e o que foi RECUSADO.
   *
   * Dizia sempre "neste rascunho", e num pedido devolvido isso é falso duas
   * vezes: o documento não é rascunho, e "continuam valendo" é exatamente o
   * contrário do que o comitê acabou de decidir sobre o arquivo recusado.
   *
   * Quem abre um pedido devolvido veio consertar alguma coisa, e o motivo mora
   * aqui: sem esta lista, a pessoa lê "motivo da devolução" numa tela e tem de
   * adivinhar, na outra, qual dos anexos ele descreve.
   */
  function anexosJaEnviadosHTML(anexos, jaEPedido) {
    if (!anexos || !anexos.length) return '';
    const recusados = anexos.filter(a => a && a.status === 'rejeitado');
    const item = (a) => {
      const nome = esc((a && (a.nome_original || a.label || a.name)) || '');
      if (!a || a.status !== 'rejeitado') return '<li>' + nome + '</li>';
      return '<li class="pn-anexo-recusado">' + nome + ' — <strong>recusado</strong>'
        + (a.justificativaRejeicao ? ': ' + esc(a.justificativaRejeicao) : '') + '</li>';
    };
    // As duas classes escritas por extenso, e não montadas com `+` dentro das
    // aspas: há prova que varre `class="…"` deste arquivo e cobra folha de
    // estilo para cada `pn-`. Concatenar ali dentro entrega à varredura um
    // nome com aspa colada — e "consertar" a prova para aceitar isso a
    // deixaria cega justamente para a classe que ninguém estilizou.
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

  /* ---------- Prestação de contas ---------- */

  /**
   * O mesmo modal, no modo de ENTREGAR os comprovantes.
   *
   * Até aqui o ciclo do pedido tinha só a metade de cima: `avaliarDocPrestacao`
   * sabia carimbar documento de prestação como aprovado ou recusado, e nenhum
   * caminho no sistema criava esse documento. O painel do Comitê nem chegava a
   * aparecer — ele exige `documentos.length > 0` para ser desenhado. Era um
   * ciclo fechado sem entrada, e o sistema cobrava por e-mail, com aviso de
   * inadimplência, uma obrigação que ele mesmo não deixava cumprir.
   *
   * NA MESMA TELA, e não numa nova: quem presta contas é quem pediu, e ele já
   * vive nesta lista. Uma tela própria seria mais um endereço para lembrar,
   * mais um item de menu e mais uma cópia da lista de pedidos.
   *
   * O pedido inteiro é RECOLHIDO, não escondido: quem presta contas precisa
   * reler o que pediu — o valor, as datas, o item —, e não precisa poder mexer
   * nisso. Por isso o formulário vai para dentro de um `<details>` fechado e
   * com os campos desabilitados. O que abre em cima é só o que se vem fazer.
   */
  /** Os comprovantes de prestação que subiram no PEDIDO, e não na entrega. */
  function antecipadosDe(p) {
    return ((p && p.attachments) || []).filter(a => a
      && (a.label === DOC_NOTA || a.label === DOC_TRANSFERENCIA));
  }

  /**
   * O que este pedido tem de comprovar.
   *
   * `obrigacoes` e' COPIADO do catalogo no instante do pedido, de proposito: o
   * edital pode ser retificado entre o pedido e a viagem, e o que se cobra de
   * quem viajou e' a regra do dia em que ele pediu. Essa copia esta certa e
   * fica.
   *
   * So' que ela nasceu em 18/08/2026. Todo pedido feito antes disso nao tem o
   * campo — e a tela de prestacao caia na frase generica "Anexe os
   * comprovantes da despesa", com um unico campo "Outro documento". Quem
   * prestava contas de uma missao nao ficava sabendo que o edital pede
   * relatorio de viagem, cartoes de embarque e lancamento no SIPREC, cada um
   * na sua linha.
   *
   * Sem a copia, o catalogo de hoje e' a melhor informacao que existe — e
   * calar seria pior. A tela diz de onde veio: e' a diferenca entre "isto e' o
   * que voce assumiu" e "isto e' o que o edital pede hoje".
   */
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
    // A nota e o comprovante que subiram JUNTO COM O PEDIDO. Sem dizê-lo aqui,
    // quem se adiantou reencontra os dois campos vazios meses depois e anexa
    // tudo de novo — e o Comitê passa a conferir o mesmo PDF duas vezes, uma
    // em cada lista.
    const antecipados = antecipadosDe(p);

    // As obrigações do item viram campo de arquivo, uma a uma.
    //
    // Nenhuma é obrigatória individualmente, e isso não é frouxidão: a lista
    // mistura documento com ATO — "Lançamento da despesa no SIPREC" não é PDF
    // que se anexe aqui, e cobrar arquivo para ele travaria a entrega inteira.
    // O que a tela cobra é pelo menos um documento; o que cada um vale é
    // decisão do Comitê Administrativo, um a um, no painel que já existe.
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
              // A procedência, quando a lista não veio congelada com o pedido.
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

  /**
   * Sobe os comprovantes e devolve a lista inteira da prestação.
   *
   * Vai para `pedidos/{id}/prestacao/`, e não para a raiz do pedido: o anexo
   * DO PEDIDO e o comprovante DA PRESTAÇÃO são avaliados por listas diferentes
   * na tela do Comitê, e misturá-los no bucket faria o nome do arquivo ser a
   * única forma de saber qual é qual.
   *
   * O que já foi APROVADO permanece — substituir documento carimbado apagaria
   * uma decisão. O que foi RECUSADO sai quando vem um substituto com o mesmo
   * rótulo, senão a lista do Comitê ficaria com duas linhas de mesmo nome, uma
   * vermelha que nunca sai: "aprovar todos" só toca no que está pendente.
   */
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

  /**
   * Grava a entrega.
   *
   * Escreve EXATAMENTE quatro chaves, e isso não é economia: a regra do
   * Firestore aceita a entrega do autor com `hasOnly(['status', 'prestacao',
   * 'historico', 'atualizadoEm'])`. Uma quinta chave — mesmo inofensiva —
   * derruba a gravação inteira com permission-denied.
   */
  async function gravarPrestacao(modal, ctx, p) {
    const status_el = modal.querySelector('#pn-status');
    const { db, fs } = ctx.sdk;

    const comArquivo = [...modal.querySelectorAll('.pn-prest-arquivo')]
      .filter(i => i.files && i.files.length);
    const antes = ((p.prestacao && p.prestacao.documentos) || []);
    const recusados = antes.filter(d => d && d.status === 'rejeitado');

    // Quem anexou a nota e o comprovante já no pedido pode não ter nada novo
    // para subir aqui. Travar a entrega por isso prenderia a pessoa numa
    // obrigação que ela cumpriu antes da hora — com o aviso de inadimplência
    // correndo por e-mail enquanto o botão não deixa entregar.
    if (!comArquivo.length && !antecipadosDe(p).length) {
      status_el.textContent = 'Anexe ao menos um comprovante para enviar a prestação.';
      status_el.className = 'pn-status pn-erro';
      return false;
    }
    // Recusado tem de ser SUBSTITUÍDO, e pelo mesmo rótulo — senão a entrega
    // "cumpre" mandando outra coisa e o Comitê recusa de novo.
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
      await fs.updateDoc(fs.doc(db, 'redes', REDE, 'pedidos', p.id), {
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
        atualizadoEm: fs.serverTimestamp(),
      });
      status_el.textContent = 'Prestação de contas enviada. O Comitê Administrativo vai conferir.';
      status_el.className = 'pn-status pn-ok';
      return true;
    } catch (e) {
      console.warn('[CGT] falha ao enviar prestacao:', e && e.code ? e.code : e);
      status_el.textContent = 'Não foi possível enviar: ' + ((e && (e.code || e.message)) || e);
      status_el.className = 'pn-status pn-erro';
      return false;
    }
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
    modal.className = 'srv-modal open gaia-form-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Fazer pedido');

    // As listas de referência ANTES do desenho: `calculoHTML` monta o
    // formulário inteiro de uma vez e não pode esperar um `fetch` no meio.
    // São dois arquivos pequenos, com `max-age=3600` no Hosting, e a falha de
    // qualquer um deixa a tabela da Portaria segurar o formulário.
    // Cada lista com a SUA condição de recarga.
    //
    // A guarda era só `!REF.paises.length`, para as duas. Bastava
    // `estados.json` falhar com `paises.json` chegando para o país encher, a
    // guarda passar a ser falsa e os estados nunca mais serem tentados naquela
    // sessão — o mesmo campo vazio que o defeito da tag produzia, só que
    // intermitente, que é pior de achar.
    if (window.CGT_LISTAS) {
      const [ps, es] = await Promise.all([
        REF.paises.length ? REF.paises : window.CGT_LISTAS.paises().catch(() => []),
        REF.estados.length ? REF.estados : window.CGT_LISTAS.estados().catch(() => []),
      ]);
      REF.paises = ps || [];
      REF.estados = es || [];
    }

    // Carrega temas e planos cadastrados para os selects da seção 1.
    const [temasDocs, planosDocs] = await Promise.all([
      window.CGT.carregar('temas').catch(() => []),
      window.CGT.carregar('planos').catch(() => []),
    ]);

    // Continuando um rascunho, o id vem dele: `gravar` grava com
    // `{ merge: true }` sobre `ctx.id`, então o mesmo documento é atualizado
    // em vez de nascer um segundo pedido a cada "Salvar rascunho".
    const rascunho = o.pedido || null;
    const ctx = { sessao, rede: o.rede || null, sdk: null,
                  id: rascunho ? rascunho.id : null,
                  anexos: (rascunho && rascunho.attachments) || [],
                  temas: temasDocs || [],
                  planos: planosDocs || [],
                  // A trilha e o estado de onde ele veio. `gravar` precisa dos
                  // dois: da trilha para acrescentar em vez de substituir, e do
                  // estado para saber se isto é um envio ou um REENVIO — e um
                  // reenvio não zera a data de abertura nem reescreve o
                  // projeto.
                  historico: (rascunho && rascunho.historico) || [],
                  statusAnterior: (rascunho && rascunho.status) || null,
                  // 'prestacao' entrega comprovante; qualquer outro valor abre
                  // o formulario de pedir, como sempre.
                  modo: o.modo || 'pedido',
                  projeto_nome: o.projeto_nome || '' };
    modal.innerHTML = esqueleto(ctx);
    document.body.appendChild(overlay);
    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';

    // "Substituir", no documento ja entregue.
    //
    // Delegado no modal, e nao ligado botao a botao: `pintarGuia` reescreve o
    // bloco inteiro de anexos toda vez que a pessoa troca de item, e ouvinte
    // presos aos botoes morreriam com o innerHTML anterior — o botao ficaria
    // na tela sem fazer nada, que e' pior do que nao existir.
    modal.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-trocar]');
      if (!b) return;
      const campo = modal.querySelector('#' + b.dataset.trocar);
      if (!campo) return;
      campo.hidden = false;
      campo.focus();
      // O botao sai: com o campo aberto ele nao tem mais o que fazer, e a
      // linha continua dizendo qual arquivo esta la' — que e' o que a pessoa
      // precisa saber para decidir se vale trocar.
      b.remove();
    });

    function fechar(salvou) {
      modal.remove();
      overlay.remove();
      document.body.style.overflow = '';
      if (salvou && o.aoGravar) o.aoGravar();
    }

    ligarRubrica(modal, ctx);

    // Sincroniza radio cards visuais ↔ select#pn-rubrica que o JS usa.
    // Radio → select: propaga change para ligarRubrica ouvir.
    // Select → radio: restaura estado visual ao preencher um rascunho.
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

    // Filtro Tema → Plano de Ação: ao trocar o tema, recarrega as opções de plano.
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

      // Restaura ao abrir rascunho (preencher() atualiza o select antes disso).
      if (selTema.value) popularPlanos(selTema.value);
    })();


    if (rascunho) {
      const cab = modal.querySelector('.srv-modal-header h3');
      // Sem o id: rascunho não tem código, e mostrar `RASC-20260818…` seria
      // ensinar como número um texto que o pedido nunca vai carregar.
      if (cab) cab.textContent = rascunho.status === 'devolvido'
        ? 'Corrigindo o pedido ' + rascunho.id
        : (temCodigo(rascunho.id) ? 'Editando o pedido ' + rascunho.id
                                  : 'Continuando um rascunho — o código sai ao enviar');
      // O motivo da devolução, na tela em que se corrige.
      //
      // Ele já aparece no painel lateral — que o modal cobre. Sem repeti-lo
      // aqui, a pessoa teria de fechar o modal para reler o que o comitê
      // pediu, e reabri-lo perdendo o que digitou.
      if (rascunho.status === 'devolvido' && rascunho.motivoDevolucao) {
        const corpo = modal.querySelector('.srv-modal-body') || modal;
        corpo.insertAdjacentHTML('afterbegin',
          '<div class="pn-devolvido"><strong>Devolvido para correção</strong>'
          + '<p>' + esc(rascunho.motivoDevolucao) + '</p></div>');
      }
      const anexos = modal.querySelector('#pn-anexos');
      if (anexos) anexos.insertAdjacentHTML('beforebegin',
        anexosJaEnviadosHTML(ctx.anexos, temCodigo(rascunho.id)));
      // Um campo que falhe nao pode levar os outros junto: `preencher` roda
      // no meio de `abrir`, e uma excecao ali deixava o modal aberto com so' a
      // rubrica preenchida — que foi como este defeito apareceu primeiro.
      try {
        await preencher(modal, rascunho);
      } catch (e) {
        console.warn('[CGT] rascunho voltou incompleto:', e && e.message ? e.message : e);
      }

      // O pedido RECOLHIDO, e a prestacao aberta em cima dele.
      //
      // O formulario e' preenchido primeiro e desabilitado depois, de
      // proposito: quem presta contas precisa reler o que pediu — valor,
      // datas, item —, e nao precisa poder mexer. Esvaziar seria pior que
      // recolher, porque o dado e' justamente o que ele veio conferir.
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

          // O "+" e' ligado AQUI, e nao junto do botao de enviar: ele e' DOM
          // puro, nao toca no Firebase, e ligado depois do `await sdk()` ficaria
          // inerte durante o download do SDK — quem tem quatro comprovantes
          // clicaria e nada aconteceria, sem erro nenhum na tela.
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

    // `?.` porque o botão não existe quando o pedido já tem código — ver o
    // comentário em `esqueleto`.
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

  //  e  saem para que o teste possa montar o modal sem
  // baixar o SDK do Firebase — o que ele exercita e' a escolha do item, nao a
  // gravacao.
  window.CGT_PEDIDO = { abrir, CAMPOS, DOCUMENTOS, moedaParaNumero, anosDe,
                        ligarRubrica, guiaHTML, documentosHTML, esqueleto,
                        calculoHTML, calcular, pintarConta, MODOS, subirAnexos, preencher,
                        // A ponte entre a lista do IBGE e o grupo de diária da
                        // Portaria é onde um nome novo quebra o orçamento em
                        // silêncio. Sai daqui para o teste poder varrer as
                        // duas listas inteiras a cada mudança.
                        grupoDoPais, paisesParaSelect, PAIS_ALIAS,
                        // `temCodigo` decide se um id é código de pedido ou id
                        // de rascunho, e essa decisão aparece em três telas.
                        // Sai daqui para a prova poder cobrar as duas formas.
                        //
                        // `gravar` e `proximoCodigo` saem pelo mesmo motivo, e
                        // com mais razão: o que eles fazem — reservar número em
                        // transação, trocar o rascunho pelo pedido num lote —
                        // não tem como ser conferido por fora. Ou a prova
                        // enxerga a chamada, ou ninguém sabe se o número
                        // repetiu antes de repetir em produção.
                        temCodigo, proximoCodigo, gravar,
                        // A entrega da prestacao de contas: `gravarPrestacao` grava
                        // EXATAMENTE as quatro chaves que a regra aceita, e uma
                        // quinta derruba tudo com permission-denied. Sai daqui para
                        // a prova poder contar as chaves.
                        prestacaoHTML, subirPrestacao, gravarPrestacao };
})();
