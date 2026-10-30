/**
 * pedido-itens.js — o que pode ser pedido, por rubrica.
 *
 * GERADO. Não editar à mão: sai de automacao/dados/itens-pedido.json, que foi
 * levantado do Edital 13/2025 e seus anexos com a citação da norma em cada
 * item. Regenerar com automacao/ferramentas/gerar-itens-pedido-js.py.
 *
 * ATENÇÃO — a fonte NÃO veio na separação do produto: nem
 * `automacao/dados/itens-pedido.json` nem o gerador existem neste
 * repositório. Na prática este arquivo É a fonte aqui, e não há como
 * regenerá-lo. Uma correção foi feita nele à mão e precisa subir para o
 * repositório de origem junto com a próxima retificação do edital:
 *
 *   As cinco bolsas NO BRASIL do Anexo VII tinham `calculo: ""`. Escolhidas
 *   no formulário, não abriam campo nenhum: nem o tempo da bolsa, nem valor.
 *   Ganharam `calculo: "bolsa_brasil"` e `tabela_meses`, com a tabela do
 *   próprio campo `valor` transcrita em número. Ela NÃO é linear — o
 *   Professor Visitante salta R$ 19.450,00 de 10 para 11 meses, contra
 *   R$ 14.400,00 nos degraus anteriores —, e por isso o valor sai da tabela
 *   e nunca de mensalidade × meses, que erraria justamente nas pontas.
 *
 *   "Missão de trabalho internacional — CUSTEIO, não é bolsa (fronteira de
 *   rubrica)" tinha `calculo: ""`. Escolhido no formulário, ele não abria
 *   campo nenhum — nem data de ida e volta, nem país, nem câmbio —, quando o
 *   próprio item descreve o pacote da missão (deslocamento, diárias e seguro)
 *   e manda seguir a Portaria 132/2016 para as diárias. Passou a
 *   `calculo: "missao"`, que é a mesma conta dos outros cinco itens de missão
 *   desta rubrica.
 *
 * ACRÉSCIMO À MÃO — `id` em cada um dos 105 itens (84 aqui, 21 em
 * `CGT_PEDIDO_VEDADOS`). Até então a chave de junção era o próprio `item`, o
 * título em português: `pedido-novo.js` e `capes-pedidos.js` casam o pedido
 * gravado com o catálogo por comparação de string, e é o título que vai para o
 * Firestore. Isso significa que renomear um item — numa retificação do edital,
 * ou ao traduzir a tela — desliga do catálogo TODO pedido já feito: o painel de
 * guia normativa fica vazio e as obrigações deixam de ser derivadas. O `id` foi
 * gerado a partir do título de hoje e está congelado aqui; é ele que passa a
 * ser gravado, em `item_id`, ao lado do título. O título continua indo junto
 * porque os pedidos antigos só têm ele.
 *
 * Os `id` precisam subir para o repositório de origem junto com a próxima
 * retificação, e o gerador precisa passar a emiti-los — se a regeneração os
 * derrubar, a junção volta a depender do título.
 *
 * O mesmo arquivo alimenta a tabela do manual de implantação. Se o formulário
 * tivesse a lista própria, a tela e o documento passariam a dizer coisas
 * diferentes na primeira retificação do edital — e quem preenche não teria
 * como saber qual dos dois está velho.
 *
 * `vedados` é a metade que evita retrabalho: o que não está na lista a pessoa
 * não pede, mas o que é PROIBIDO ela pede, tem o pedido devolvido, e ninguém
 * explica por quê. Aparece como aviso ao escolher a rubrica.
 */
(function () {
  'use strict';

  window.CGT_PEDIDO_RUBRICAS = {
  "missoes_trabalho": "Missões de trabalho",
  "acoes_institucionais": "Ações institucionais",
  "manutencao_projetos": "Manutenção de projetos",
  "bolsas": "Bolsas"
};

  // CORRECAO A MAO — "Missao de trabalho internacional — CUSTEIO, nao e' bolsa
  // (fronteira de rubrica)", em `missoes_trabalho`: `quem_pede` estava como
  // "coordenacao" e passou a "todos".
  //
  // O texto do proprio item o desmente: `quem` abre com "Para missoes do Comite
  // Gestor: exclusivamente membros formalmente vinculados ao Comite Gestor e ao
  // Comite Administrativo da Rede", e o primeiro documento obrigatorio e'
  // "Comprovacao de vinculo formal ao Comite Gestor ou Comite Administrativo".
  // Etiquetado como "coordenacao", ele ficava escondido justamente de quem ele
  // descreve — o que so' passou a doer quando o Comite Gestor ganhou a tela.
  //
  // "todos", e nao "comite_gestor": o `quem` esta' TRUNCADO na geracao (termina
  // em reticencias), entao nao da' para ler se ha' um segundo caso, de
  // coordenacao, na parte que falta. "todos" e' a unica troca que nao esconde o
  // item de ninguem — e este e' o unico item da rubrica que carrega o alerta de
  // fronteira rigida entre bolsa e custeio, que ninguem pode deixar de ler.
  window.CGT_PEDIDO_ITENS = {
    "missoes_trabalho": [
      {
        "id": "mt_missao_de_trabalho_internacional_comite_gestor_acao",
        "item": "Missão de trabalho internacional – Comitê Gestor (ação institucional): diárias internacionais",
        "quem_pede": "comite_gestor",
        "calculo": "diarias",
        "mensalidade_usd": 0,
        "paga": "Despesas de subsistência no exterior durante a missão: alimentação, alojamento e transporte local.",
        "quem": "Somente membros formalmente vinculados ao Comitê Gestor (pró-reitor de pesquisa/pós-graduação + responsável pelas relações internacionais de cada IES/IP) e ao Comitê Administrativo. Pró-reitor(a) PODE. Reitor(a) e demai…",
        "valor": "Teto por dia, por grupo de países (Portaria 132/2016, Tabela II do Anexo V): Grupo A até USD 180,00; Grupo B até USD 260,00; Grupo C até USD 310,00; Grupo D até USD 370,00. Para cálculo de orçamento da proposta converte-se a R$ 6,00 por dólar (mín. R$ 1.080,0…",
        "prazo": "Missão de 7 a 20 dias. Mínimo de 7 dias no país de destino é obrigatório. Não há prazo de antecedência numérico na norma; a missão precisa constar do Plano de Trabalho detalhado e o afastamento tem de estar autorizado a…",
        "docs": [
          "Plano de Trabalho detalhado com a missão prevista (prazos do Ofício Circular 3/2026-DRI)",
          "Ato/portaria de afastamento do país publicado no DOU (ou diário estadual/municipal) quando servidor público; nos demais casos, autorização do dirigente máximo…",
          "Comprovação de que o beneficiário integra formalmente o Comitê Gestor ou o Comitê Administrativo",
          "Destino, período (datas de ida e volta) e número de diárias, com o grupo de países do destino",
          "Memória de cálculo com nº de dias e meia diária no 1º e no último dia",
          "Documento comprobatório de afastamento formal com ônus CAPES por todo o período"
        ],
        "contas": [
          "Lançamento da despesa no SIPREC no subtipo \"Diárias\", com comprovante de despesa em PDF",
          "Justificativa e demonstração na prestação de contas quando houver flexibilização do número de dias ou uso de saldo de outro item da missão",
          "Relatório de cumprimento do objeto descrevendo a atividade realizada",
          "Comprovante de viagem (cartão de embarque/bilhete) que sustente as datas usadas no cálculo",
          "Fatura do Cartão BB Pesquisa/CAPES"
        ],
        "alerta": "ATENÇÃO — a tabela de grupos de países é a da Portaria 132/2016; conferir em qual grupo está o destino antes de fechar o valor (ex.: África do Sul e Argentina = Grupo B; EUA, Alemanha, França, Japão, Portugal, Reino Unido = Grupo D; Canadá, México, Rússia = Grupo C). Os valores são TETO (\"Até\"), nã… […] Quem já recebe diária do serviço público federal/estadual/municipal pela mesma viagem NÃO pode receber o auxílio diário da CAPES; e quem tiver hospedagem, alimentação e deslocamento urbano custeados de outro modo também não. Acumular vira devolução. No SIPREC, \"Diárias\" é o único subtipo dispensado…"
      },
      {
        "id": "mt_missao_de_trabalho_internacional_comite_gestor_passagem_aerea",
        "item": "Missão de trabalho internacional – Comitê Gestor: passagem aérea internacional (auxílio-deslocamento)",
        "quem_pede": "comite_gestor",
        "calculo": "passagem",
        "mensalidade_usd": 0,
        "paga": "Bilhetes aéreos de ida e volta, em classe econômica e tarifa promocional, para o destino da missão.",
        "quem": "Membros do Comitê Gestor e do Comitê Administrativo da Rede, formalmente indicados.",
        "valor": "Valor de mercado praticado para o destino — não há teto fixado. \"A estimativa para os valores das passagens deverá considerar o valor de mercado praticado para o destino das missões.\" (no exemplo oficial da CAPES, R$ 4.500,00 ida e volta para a África do Sul).",
        "prazo": "Vinculada à duração da missão (7 a 20 dias). Sem prazo de antecedência fixado em norma.",
        "docs": [
          "Três cotações de preço da passagem (ou justificativa de fornecedor exclusivo)",
          "Roteiro com trechos, datas e destino",
          "Previsão no Plano de Trabalho aprovado"
        ],
        "contas": [
          "Lançamento no SIPREC do tipo PASSAGEM com comprovante de despesa",
          "Comprovante da viagem anexado em separado: cartão de embarque, bilhetes etc.",
          "Documento de pesquisa de preço quando a despesa superar R$ 17.600,00"
        ],
        "alerta": "Só classe econômica e tarifa promocional. A CAPES NÃO paga remarcação de passagem nem excesso de bagagem (Portaria 08/2018 art. 13 §3º e Manual AUXPE 3.1). Na Portaria 37/2026 (AUXPE) art. 11, VIII, é vedado pagar \"taxas ou multas decorrentes de remarcação ou cancelamento de passagens, exceto nos c…"
      },
      {
        "id": "mt_missao_de_trabalho_internacional_auxilio_seguro_saude_seguro",
        "item": "Missão de trabalho internacional: auxílio seguro-saúde / seguro-viagem",
        "quem_pede": "todos",
        "calculo": "seguro",
        "mensalidade_usd": 0,
        "paga": "Contratação de seguro-saúde ou seguro-viagem cobrindo todo o período de permanência no exterior, com repatriação funerária e acompanhamento de familiar em caso de ocorrência grave.",
        "quem": "Beneficiário da missão de trabalho no exterior (membro do CG/CA na rubrica institucional; docente/pesquisador da equipe na rubrica de temas e projetos).",
        "valor": "USD 90,00 por missão para fins de cálculo do orçamento da proposta. O pagamento efetivo segue a Portaria 1/2020 (Anexo IV, condição \"solteiro\"): US$ 90,00 / € 90,00 / £ 90,00 / CAN 100,00 / A$ 110,00 / ¥ 9.480,00 / SEK 810,00 / DKK 670,00 / NOK 730,00 / CHF 1…",
        "prazo": "Cobertura obrigatória por todo o período de permanência no exterior; parcela única.",
        "docs": [
          "Período exato da permanência no exterior (para dimensionar a cobertura)"
        ],
        "contas": [
          "Comprovante de aquisição e cópia da apólice do seguro-saúde/viagem cobrindo todo o período no exterior",
          "Lançamento da despesa no SIPREC com comprovante em PDF"
        ],
        "alerta": "É PROIBIDO usar o seguro de cortesia que vem junto com a passagem aérea — tem de haver apólice contratada com o valor pago pela CAPES. A contratação é responsabilidade exclusiva do beneficiário e a CAPES não cobre nenhuma despesa médica/hospitalar adicional. No exemplo oficial da CAPES o seguro foi… […] É VEDADO usar o seguro oferecido como cortesia na compra da passagem aérea — o benefício pago pela CAPES tem de ser efetivamente usado para contratar seguro adequado. Usar a cortesia e gastar o recurso em outra coisa é desvio de finalidade."
      },
      {
        "id": "mt_missao_de_pesquisador_estrangeiro_com_destino_ao_brasil_diarias",
        "item": "Missão de pesquisador estrangeiro com destino ao Brasil: diárias nacionais",
        "quem_pede": "coordenacao",
        "calculo": "diarias_brasil",
        "mensalidade_usd": 0,
        "paga": "Despesas de subsistência no Brasil (alimentação, alojamento, transporte local) durante atividade acadêmica ou científica de curta duração.",
        "quem": "Discentes, docentes, pesquisadores, técnicos e convidados provenientes do exterior (pesquisadores estrangeiros residentes no exterior), recebidos no Brasil no âmbito da Rede. Inclui aposentados (Portaria 132/2016, art.…",
        "valor": "Equivalente ao valor do Grupo \"B\" da Tabela de Auxílio Diário no Exterior — USD 260,00 por dia, convertido em reais. A conversão usa a taxa do Banco Central do Brasil no dia do pagamento do auxílio ao beneficiário (para orçamento da proposta, R$ 6,00/USD → R$…",
        "prazo": "Missão de curta duração; a documentação de execução aplica a mesma faixa de 7 a 20 dias das missões de trabalho, com meia diária no primeiro e no último dia.",
        "docs": [
          "Identificação do convidado estrangeiro (nome, passaporte, instituição de vínculo no exterior)",
          "Programação da atividade acadêmica/científica no Brasil, com datas",
          "Previsão no Plano de Trabalho aprovado",
          "Carta-convite / documento que formalize a vinda e as atividades no âmbito da Rede (o Programa exige vínculo com as ações da Rede; formato do convite: não previ…",
          "Memória de cálculo com a conversão pela taxa do BACEN do dia do pagamento"
        ],
        "contas": [
          "Lançamento no SIPREC no subtipo \"Diárias\", com identificação do favorecido pelo número do passaporte quando não houver CPF",
          "Comprovante de despesa em PDF",
          "Comprovante de despesa/recibo assinado pelo beneficiário",
          "Comprovante da conversão cambial usada (taxa BACEN do dia do pagamento)"
        ],
        "alerta": "A conversão para reais é feita pela taxa do BCB NO DIA DO PAGAMENTO (Portaria 132/2016, parágrafo único do art. 3º) — não pela cotação de R$ 6,00, que serve só para orçar a proposta; errar isso vira glosa. O Manual AUXPE e o Manual TED preveem expressamente a rubrica \"Diárias nacionais para estrang… […] Conversão errada é fonte clássica de glosa: a norma manda usar a taxa do Banco Central do DIA DO PAGAMENTO ao beneficiário, não a do dia da viagem nem os R$ 6,00/USD usados só para montar o orçamento da proposta."
      },
      {
        "id": "mt_missao_de_trabalho_internacional_para_execucao_de_projeto_de",
        "item": "Missão de trabalho internacional para execução de projeto de pesquisa em cooperação internacional (rubrica Temas/Projetos)",
        "quem_pede": "coordenacao",
        "calculo": "missao",
        "mensalidade_usd": 0,
        "paga": "Pacote da missão: auxílio-deslocamento (passagem), diárias internacionais e seguro-saúde/viagem, para realizar as atividades do projeto no país da instituição parceira e monitorar bolsistas vinculados.",
        "quem": "Membros docentes/pesquisadores da equipe brasileira do projeto, vinculados a PPG participante da Rede. Aposentados podem, desde que integrem formalmente o corpo docente do PPG. Coordenador(a) do projeto pode.",
        "valor": "Somatório dos itens: passagem a valor de mercado + diárias (USD 180/260/310/370 por dia conforme grupo de países) + seguro USD 90,00 por missão. Não há teto global por missão fixado na norma.",
        "prazo": "7 a 20 dias por missão, com mínimo obrigatório de 7 dias no país de destino. Limite por pessoa: um mesmo docente/pesquisador da equipe (exceto o coordenador) NÃO pode fazer mais de uma missão por ano nem em anos consecu…",
        "docs": [
          "Ato de afastamento do país publicado no DOU (servidor público) ou autorização do dirigente máximo constando o ônus para a CAPES",
          "Declaração/comprovação de vínculo do beneficiário com PPG participante da Rede (e, no caso de aposentado, de que integra formalmente o corpo docente do PPG)",
          "Registro de que o beneficiário não realizou missão no ano corrente nem no ano anterior",
          "Previsão no Plano de Trabalho aprovado, com destino, período e objetivo da missão"
        ],
        "contas": [
          "Prestação de contas da missão no SIPREC (diárias, passagem, seguro)",
          "Comprovante da viagem (cartão de embarque/bilhetes) anexado em separado no lançamento de PASSAGEM",
          "Apólice do seguro-saúde/viagem",
          "Demonstração e justificativa quando houver flexibilização de dias ou uso de saldo entre itens da missão"
        ],
        "alerta": "ALTERAÇÃO DE 16/04/2026: o item 13.1.2 passou a citar também a \"Portaria CAPES nº 37/2026 de 26 de janeiro de 2026\" além das Portarias 59/2013, 132/2016 e 08/2018 — é a Portaria 37/2026 que rege hoje a concessão, uso e prestação de contas do AUXPE. Não confundir esta rubrica com a do Comitê Gestor:…"
      },
      {
        "id": "mt_missao_de_trabalho_para_apresentacao_de_resultados_de_pesquisa",
        "item": "Missão de trabalho para apresentação de resultados de pesquisa em congresso/evento internacional (com visita técnica)",
        "quem_pede": "coordenacao",
        "calculo": "missao",
        "mensalidade_usd": 0,
        "paga": "Deslocamento e permanência para apresentar resultados de pesquisa em congressos e eventos internacionais de maior expressão na área, com possibilidade de visitas técnicas em instituições para prospecção de parcerias. Co…",
        "quem": "Membros docentes/pesquisadores da equipe brasileira do projeto/tema, vinculados a PPG participante da Rede.",
        "valor": "Mesmos parâmetros da missão de trabalho: passagem a valor de mercado + diárias USD 180/260/310/370 por dia conforme grupo de países + seguro USD 90,00 por missão. NÃO cobre a taxa de inscrição do evento.",
        "prazo": "7 a 20 dias por missão, mínimo de 7 dias no destino. Uma missão por ano por docente/pesquisador (exceto coordenador), vedada em anos consecutivos.",
        "docs": [
          "Comprovante de aceite do trabalho / programação do evento internacional",
          "Justificativa de que o evento é de maior expressão na área de conhecimento",
          "Ato de afastamento do país (DOU) ou autorização do dirigente máximo com ônus CAPES",
          "Programação da visita técnica, quando houver"
        ],
        "contas": [
          "Certificado de apresentação/participação no evento",
          "Comprovante da viagem (cartão de embarque/bilhetes)",
          "Lançamentos no SIPREC de diárias, passagem e seguro"
        ],
        "alerta": "NÃO EXISTE na documentação um teto de 10 dias por evento — o único teto de duração é o de 7 a 20 dias por missão (item 13.2 do Edital e Manual AUXPE 3.1). Os 10 dias que circulam vêm de um EXEMPLO do webinário de 21/08/2025 (\"5 membros do Comitê Gestor... para África do Sul... por 10 dias\"), não de…"
      },
      {
        "id": "mt_missao_de_trabalho_do_a_coordenador_a_de_projeto_no_exterior",
        "item": "Missão de trabalho do(a) coordenador(a) de projeto no exterior",
        "quem_pede": "coordenacao",
        "calculo": "missao",
        "mensalidade_usd": 0,
        "paga": "Passagem, diárias e seguro para as missões do coordenador vinculadas ao projeto. O coordenador está expressamente excetuado do limite de uma missão por ano.",
        "quem": "Coordenador(a) de projeto de pesquisa em cooperação internacional. Docente aposentado NÃO pode ser coordenador de projeto.",
        "valor": "Mesmos parâmetros da missão de trabalho (passagem a valor de mercado + diárias por grupo de países + seguro USD 90,00 por missão).",
        "prazo": "TETO DE 180 DIAS: o coordenador não pode se afastar ao exterior por períodos maiores que 180 (cento e oitenta) dias, consecutivos ou intercalados, durante toda a vigência do projeto, a qualquer pretexto. Cada missão con…",
        "docs": [
          "Ato de afastamento do país publicado no DOU com ônus CAPES",
          "Controle acumulado de dias já usufruídos no exterior pelo coordenador na vigência do projeto"
        ],
        "contas": [
          "Prestação de contas da missão no SIPREC",
          "Relatório de atividades parcial/final do projeto"
        ],
        "alerta": "O LIMITE DE 180 DIAS EXISTE E ESTÁ CONFIRMADO em três documentos, com a redação acima. Cuidado: são 180 dias na VIGÊNCIA TODA do projeto (não por ano) e contam períodos intercalados — o formulário precisa acumular o saldo de dias do coordenador ao longo dos anos. O coordenador também não pode ser b…"
      },
      {
        "id": "mt_missao_de_trabalho_de_pro_reitor_a_comite_gestor",
        "item": "Missão de trabalho de pró-reitor(a) (Comitê Gestor)",
        "quem_pede": "comite_gestor",
        "calculo": "missao",
        "mensalidade_usd": 0,
        "paga": "Passagem, diárias e seguro em missão de trabalho internacional custeada com recursos de custeio institucional (viabilização de acordos com parceiros estrangeiros e ações de internacionalização da Rede).",
        "quem": "Pró-reitor(a) de pesquisa e pós-graduação, ou titular de posição equivalente, das instituições participantes da Rede — membro obrigatório do Comitê Gestor.",
        "valor": "Mesmos parâmetros da missão de trabalho do Comitê Gestor (passagem a valor de mercado + diárias por grupo de países + seguro USD 90,00 por missão).",
        "prazo": "7 a 20 dias por missão. A norma não fixa número máximo de missões do pró-reitor.",
        "docs": [],
        "contas": [],
        "alerta": "Esta é a exceção explícita à vedação de auto-indicação: pró-reitor NÃO pode receber bolsa, mas PODE fazer missão de trabalho. Em caso de substituição do pró-reitor, \"o gestor substituído deverá prestar contas à CAPES acerca dos recursos recebidos por ele no âmbito do projeto durante o período de ex…"
      },
      {
        "id": "mt_missao_de_trabalho_de_profissional_aposentado",
        "item": "Missão de trabalho de profissional aposentado",
        "quem_pede": "coordenacao",
        "calculo": "missao",
        "mensalidade_usd": 0,
        "paga": "Passagem, diárias e seguro na missão de trabalho internacional, nas mesmas condições dos demais beneficiários.",
        "quem": "Docentes, pesquisadores, técnicos e convidados aposentados, desde que integrem formalmente o corpo docente do PPG participante da proposta de Rede aprovada.",
        "valor": "Mesmos parâmetros da missão de trabalho (passagem a valor de mercado + diárias por grupo de países + seguro USD 90,00 por missão).",
        "prazo": "7 a 20 dias por missão; uma missão por ano, vedada em anos consecutivos (regra geral da equipe).",
        "docs": [
          "Documento comprobatório de afastamento formal da instituição com ônus CAPES por todo o período da missão",
          "Comprovação de que integra formalmente o corpo docente do PPG participante"
        ],
        "contas": [],
        "alerta": "Aposentado PODE missão, NÃO pode bolsa nem coordenação de projeto. Exige documento comprobatório de afastamento formal com ônus CAPES por TODO o período da missão — sem esse documento a despesa é glosável."
      },
      {
        "id": "mt_missao_de_trabalho_internacional_custeio_nao_e_bolsa_fronteira",
        "item": "Missão de trabalho internacional — CUSTEIO, não é bolsa (fronteira de rubrica)",
        "quem_pede": "todos",
        "calculo": "missao",
        "mensalidade_usd": 0,
        "paga": "Auxílio-deslocamento (passagens), auxílio-diário (diárias) e auxílio referente a seguro-viagem ou saúde, para missões INTERNACIONAIS de viabilização de acordos, execução de projetos, apresentação de resultados em congre…",
        "quem": "Para missões do Comitê Gestor: exclusivamente membros formalmente vinculados ao Comitê Gestor e ao Comitê Administrativo da Rede — outros membros da IES, ainda que Reitores, não estão autorizados, e sua participação dev…",
        "valor": "Não fixado no Anexo VI, que trata só de bolsas. Os valores de diária seguem a Portaria 132/2016; para membros estrangeiros aplica-se o art. 3º dessa Portaria. Os itens financiáveis de custeio estão no Anexo V do Edital, não nesta frente.",
        "prazo": "Diárias de 7 a 20 dias por missão.",
        "docs": [
          "Comprovação de vínculo formal ao Comitê Gestor ou Comitê Administrativo da Rede (missões do Comitê Gestor)",
          "Para aposentados: comprovação de integrar formalmente o corpo docente do PPG participante e documento de afastamento formal da instituição com ônus CAPES por t…"
        ],
        "contas": [
          "Comprovantes de embarque e bilhetes",
          "Relatório da missão / comprovação das atividades realizadas"
        ],
        "alerta": "FRONTEIRA RÍGIDA DE RUBRICA: é vedada a transformação, conversão, compensação, complementação ou transferência de recursos ENTRE bolsas e custeio. Recurso aprovado para bolsas só pode virar bolsa; recurso de custeio só pode virar custeio. Também não é permitido remanejar de um exercício financeiro…"
      },
      {
        "id": "mt_passagens_aereas_internacionais_missao_de_trabalho_execucao_via",
        "item": "Passagens aéreas internacionais (missão de trabalho) — execução via AUXPE",
        "quem_pede": "comite_gestor",
        "calculo": "passagem",
        "mensalidade_usd": 0,
        "paga": "Bilhete aéreo de ida e volta, classe econômica e tarifa promocional, para viagem de curta duração ao exterior.",
        "quem": "Somente membros formalmente indicados do Comitê Gestor e do Comitê Administrativo da Rede. Pesquisadores estrangeiros com destino ao Brasil também podem ser beneficiários. Reitor/outros dirigentes NÃO podem, salvo se es…",
        "valor": "Não há teto fixo por missão na documentação. O Anexo V manda estimar pelo mercado: \"A estimativa para os valores das passagens deverá considerar o valor de mercado praticado para o destino das missões\". Teto individual: não previsto na documentação.",
        "prazo": "Missão de 7 a 20 dias. Despesa só dentro da vigência do AUXPE (vedado executar antes ou depois). Termo aditivo de vigência tem de ser pedido até 30 dias corridos antes do fim.",
        "docs": [
          "Plano de trabalho aprovado com a missão prevista (ou justificativa fundamentada)",
          "No mínimo 3 (três) propostas de preços/cotações ANTES da compra — Portaria 37/2026, art. 8º",
          "Justificativa expressa de fornecedor exclusivo, se quiser dispensar as 3 cotações (única hipótese de dispensa prevista)",
          "Documento comprobatório de afastamento formal da instituição, com ônus CAPES, por todo o período da missão (vedado viajar em férias ou licença)",
          "Ata da 1ª reunião do Comitê Gestor já enviada à CAPES (condição para não suspender liberação de recursos)"
        ],
        "contas": [
          "Comprovante de despesa em PDF (nota fiscal/cupom/recibo da agência ou cia aérea), lançado no SIPREC com nº do comprovante, CNPJ do favorecido, data e valor",
          "Comprovante da VIAGEM anexado EM SEPARADO do comprovante de despesa: cartão de embarque, bilhetes etc. — obrigatório para lançamentos do tipo PASSAGEM",
          "Documento de pesquisa de preço anexado ao lançamento",
          "Fatura do Cartão BB Pesquisa/CAPES (entra no SIPREC no lugar do documento obrigatório \"Extrato Bancário\")"
        ],
        "alerta": "Três armadilhas: (1) remarcação de passagem e excesso de bagagem são VEDADOS — a CAPES não paga e vira glosa; (2) no SIPREC o cartão de embarque é documento SEPARADO da nota — quem anexa só a nota cai em diligência; (3) o Manual do SIPREC (v3.0/2019) só exige pesquisa de preço acima de R$ 17.600,00…"
      },
      {
        "id": "mt_diarias_internacionais_missao_de_trabalho",
        "item": "Diárias internacionais (missão de trabalho)",
        "quem_pede": "comite_gestor",
        "calculo": "diarias",
        "mensalidade_usd": 0,
        "paga": "Despesas de subsistência no exterior: alimentação, alojamento, transporte local.",
        "quem": "Membros do Comitê Gestor e do Comitê Administrativo em missão ao exterior.",
        "valor": "Por grupo de país, em USD, conforme Portaria nº 132/2016: Grupo A até USD 180,00; Grupo B até USD 260,00; Grupo C até USD 310,00; Grupo D até USD 370,00. (No orçamento da proposta converteu-se a R$ 6,00/USD — isso é premissa de cálculo, não taxa de pagamento.)",
        "prazo": "Missão de 7 a 20 dias. Meia diária no primeiro e no último dia da missão, por causa do deslocamento.",
        "docs": [
          "Plano de trabalho / previsão da missão",
          "Documento comprobatório de afastamento formal com ônus CAPES por todo o período",
          "Memória de cálculo com nº de dias e meia diária no 1º e no último dia"
        ],
        "contas": [
          "Lançamento no SIPREC no subtipo \"Diárias\" com comprovante de despesa em PDF",
          "Comprovante de viagem (cartão de embarque/bilhete) que sustente as datas usadas no cálculo",
          "Fatura do Cartão BB Pesquisa/CAPES"
        ],
        "alerta": "Quem já recebe diária do serviço público federal/estadual/municipal pela mesma viagem NÃO pode receber o auxílio diário da CAPES; e quem tiver hospedagem, alimentação e deslocamento urbano custeados de outro modo também não. Acumular vira devolução. No SIPREC, \"Diárias\" é o único subtipo dispensado…",
        "pedivel": false,
        "porque_nao": "Esta despesa se pede pelo item \"Missão de trabalho internacional – Comitê Gestor (ação institucional): diárias internacionais\", que paga as mesmas diárias de subsistência no exterior, pela mesma tabela de grupos de países da Portaria 132/2016. Escolha aquele item."
      },
      {
        "id": "mt_diarias_nacionais_para_pesquisador_estrangeiro_no_brasil",
        "item": "Diárias nacionais para pesquisador estrangeiro no Brasil",
        "quem_pede": "coordenacao",
        "calculo": "diarias_brasil",
        "mensalidade_usd": 0,
        "paga": "Subsistência no Brasil: alimentação, alojamento, transporte local.",
        "quem": "Pesquisadores/docentes/técnicos/convidados provenientes do exterior, em missão de curta duração no Brasil, no âmbito da Rede.",
        "valor": "Equivalente ao valor do Grupo \"B\" da Tabela de Auxílio Diário no Exterior (até USD 260,00), convertido em reais pela taxa do Banco Central do dia do pagamento ao beneficiário. Atenção: o valor de R$ 320,00 do art. 2º da Portaria 132/2016 é a diária NACIONAL c…",
        "prazo": "Curta duração; meia diária no primeiro e no último dia.",
        "docs": [
          "Carta-convite / documento que formalize a vinda e as atividades no âmbito da Rede (o Programa exige vínculo com as ações da Rede; formato do convite: não previ…",
          "Identificação do beneficiário estrangeiro (no SIPREC, o campo aceita \"Número do Passaporte\" quando não há CPF/CNPJ)",
          "Memória de cálculo com a conversão pela taxa do BACEN do dia do pagamento"
        ],
        "contas": [
          "Lançamento no SIPREC com \"Número do Passaporte\" no campo Documento do Favorecido",
          "Comprovante de despesa/recibo assinado pelo beneficiário",
          "Comprovante da conversão cambial usada (taxa BACEN do dia do pagamento)"
        ],
        "alerta": "Conversão errada é fonte clássica de glosa: a norma manda usar a taxa do Banco Central do DIA DO PAGAMENTO ao beneficiário, não a do dia da viagem nem os R$ 6,00/USD usados só para montar o orçamento da proposta.",
        "pedivel": false,
        "porque_nao": "Esta despesa se pede pelo item \"Missão de pesquisador estrangeiro com destino ao Brasil: diárias nacionais\", que paga as mesmas diárias de subsistência no Brasil do convidado vindo do exterior. Escolha aquele item."
      },
      {
        "id": "mt_seguro_saude_da_missao_de_trabalho",
        "item": "Seguro-saúde da missão de trabalho",
        "quem_pede": "todos",
        "calculo": "seguro",
        "mensalidade_usd": 0,
        "paga": "Contratação de seguro-saúde ou seguro-viagem cobrindo todo o período de permanência no exterior.",
        "quem": "Beneficiário da missão de trabalho ao exterior (membro do Comitê Gestor/Administrativo).",
        "valor": "Pago conforme a Portaria nº 1/2020. Para fins de CÁLCULO DO ORÇAMENTO da proposta, usou-se USD 90,00 por missão — esse não é necessariamente o valor de pagamento.",
        "prazo": "Cobertura tem de abranger todo o período de permanência no exterior.",
        "docs": [
          "Indicação do período exato da missão (a apólice tem de cobrir o período todo)"
        ],
        "contas": [
          "Comprovante de aquisição da apólice, com nome do segurado, vigência do seguro, coberturas e valor pago",
          "Nota fiscal/comprovante de despesa lançado no SIPREC"
        ],
        "alerta": "É VEDADO usar o seguro oferecido como cortesia na compra da passagem aérea — o benefício pago pela CAPES tem de ser efetivamente usado para contratar seguro adequado. Usar a cortesia e gastar o recurso em outra coisa é desvio de finalidade.",
        "pedivel": false,
        "porque_nao": "Esta despesa se pede pelo item \"Missão de trabalho internacional: auxílio seguro-saúde / seguro-viagem\", que paga o mesmo seguro para todo o período no exterior. Escolha aquele item."
      }
    ],
    "acoes_institucionais": [
      {
        "id": "ai_recursos_de_custeio_para_acoes_institucionais_comite_gestor",
        "item": "Recursos de custeio para ações institucionais (Comitê Gestor) — rubrica-mãe",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Realização de seminários, simpósios, workshops, reuniões técnicas, encontros relativos às temáticas da Rede e outros eventos/atividades institucionais de internacionalização, ressalvadas as vedações do item 13.5 do Edit…",
        "quem": "IES/IP Coordenadora e Associadas da Rede (repasse institucional). Quem executa é o Comitê Gestor (pró-reitor(a) de Pesquisa e Pós-Graduação + responsável nominal pelo setor de Relações Internacionais de cada instituição…",
        "valor": "Não há valor unitário nem teto por evento na documentação. O limite é o valor anual de 'Ações Institucionais' aprovado para a sua IES no formulário de orçamento (exemplo do manual: Instituição 1 com R$ 265.000,00 de Ações Institucionais + R$ 480.000,00 de Mis…",
        "prazo": "Ciclo anual. Plano de Trabalho Detalhado: maio/2026 (exercício 2026) e janeiro de cada ano para 2027–2030. Repasse: 1 a 30/06/2026 e 1 a 31/03 nos anos seguintes. Uso do recurso via TED/Convênio: até dezembro do próprio…",
        "docs": [
          "Previsão no Plano de Trabalho Detalhado anual da IES",
          "Deliberação do Comitê Gestor sobre a distribuição do custeio entre Missões e Ações Institucionais",
          "Justificativa do vínculo direto da despesa com as ações da Rede"
        ],
        "contas": [
          "Se AUXPE: prestação de contas no SIPREC em até 60 dias após o fim da vigência (Portaria CAPES 37/2026, art. 31)",
          "Se TED: prestação de contas pelo SIMEC, conforme normas da administração pública federal",
          "Relatórios anuais do Comitê Gestor ao término do 1º e do 3º ano de financiamento (Edital 27.3, I)"
        ],
        "alerta": "HOUVE ALTERAÇÃO (16/04/2026): o item 13.1.1 passou a admitir também AUXPE como forma de repasse — antes só descentralização orçamentária/transferência voluntária. O FAQ III de 30/09/2025 (P20: \"Não. O repasse será realizado de forma institucional...\") está SUPERADO nesse ponto. O Ofício Circular 4/…"
      },
      {
        "id": "ai_locacao_de_maquinas_e_equipamentos_servicos_de_terceiros_pj",
        "item": "Locação de máquinas e equipamentos (Serviços de Terceiros PJ)",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Aluguel de máquinas e equipamentos diretamente vinculados às atividades do Programa.",
        "quem": "A Rede/IES contrata empresa com CNPJ; beneficiários finais são os participantes da atividade.",
        "valor": "não previsto na documentação (sem valor de referência; limitado ao saldo anual de Ações Institucionais da IES)",
        "prazo": "Dentro da vigência do instrumento de repasse e do exercício financeiro do recurso; via TED/Convênio, uso até dezembro do exercício.",
        "docs": [
          "Justificativa da necessidade específica para a execução das ações previstas",
          "Previsão/justificativa no plano de trabalho aprovado",
          "Se AUXPE: 3 propostas de preços (Portaria 37/2026, art. 8º)",
          "Se TED: processo de contratação pela Lei 14.133/2021"
        ],
        "contas": [
          "Nota fiscal ou comprovante de despesa (Portaria 37/2026, art. 9º)",
          "Relatório de cumprimento do objeto (Portaria 37/2026, art. 33, I)",
          "Guarda dos comprovantes por 5 anos após aprovação das contas (art. 40)",
          "Nota fiscal da locação em PDF no SIPREC",
          "Pesquisa de preço anexada",
          "Comprovação do uso na atividade (programação/registro do evento)"
        ],
        "alerta": "CUIDADO: é VEDADA a \"Locação de máquinas e equipamentos de uso rotineiro, tais como computadores, impressoras e outros itens de natureza administrativa, que deverão ser considerados como contrapartida institucional\". Locar computador/projetor só se colar em 'locação de equipamentos destinados ao ev…"
      },
      {
        "id": "ai_servicos_de_traducao_e_revisao_de_textos_pessoa_juridica",
        "item": "Serviços de Tradução e Revisão de Textos — Pessoa Jurídica",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Tradução e revisão de textos acadêmicos, técnicos e institucionais voltados à internacionalização das atividades da Rede.",
        "quem": "Empresa/instituição com CNPJ contratada pela IES; produto é da Rede.",
        "valor": "não previsto na documentação",
        "prazo": "Dentro da vigência do instrumento de repasse e do exercício do recurso.",
        "docs": [
          "Justificativa da necessidade e da vinculação a produto/entrega específica da Rede",
          "Previsão ou justificativa no plano de trabalho aprovado",
          "Se AUXPE: 3 propostas de preços (Portaria 37/2026, art. 8º)",
          "Justificativa expressa de fornecedor exclusivo, se dispensar as cotações",
          "Verificação de parentesco: contratado não pode ser cônjuge, companheiro ou parente até 3º grau do outorgado, nem empresa em que estes sejam sócios",
          "No mínimo 3 propostas de preços (AUXPE — Portaria 37/2026, art. 8º); ou procedimento da Lei 14.133/2021 (TED execução direta)"
        ],
        "contas": [
          "Nota fiscal e o produto traduzido/revisado como evidência da entrega",
          "Relatório de cumprimento do objeto (Portaria 37/2026, art. 33, I)",
          "Menção ao apoio da CAPES — Código de Financiamento 001 — em qualquer publicação decorrente (Portaria 206/2018, art. 3º)",
          "Nota fiscal detalhada em PDF, lançada no SIPREC com CNPJ do favorecido",
          "Documento de pesquisa de preço anexado ao lançamento"
        ],
        "alerta": "VEDADO se for tradução/revisão \"de natureza contínua ou institucional, não vinculados a demandas específicas da Rede, produtos ou entregas diretamente relacionadas ao Programa\". Ou seja: tradução do site institucional em geral é contrapartida; tradução de um produto identificável da Rede é financiá… […] É financiável só o serviço PONTUAL e vinculado a entrega da Rede. Tradução/revisão \"de natureza contínua ou institucional\", não vinculada a demanda específica, é VEDADA. E existe vedação de nepotismo explícita: não contratar cônjuge, companheiro ou parente até o 3º grau, nem empresa deles."
      },
      {
        "id": "ai_servicos_de_traducao_e_revisao_textual_pessoa_fisica",
        "item": "Serviços de Tradução e Revisão Textual — Pessoa Física",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Tradução e revisão de materiais acadêmicos, técnicos e institucionais da Rede.",
        "quem": "Profissional autônomo (CPF), sem vínculo empregatício com a IES, em serviço de caráter eventual e não continuado.",
        "valor": "não previsto na documentação",
        "prazo": "Dentro da vigência do instrumento de repasse e do exercício do recurso.",
        "docs": [
          "Justificativa do caráter eventual e não continuado",
          "Declaração de ausência de vínculo empregatício com a IES/IP",
          "Previsão ou justificativa no plano de trabalho aprovado"
        ],
        "contas": [
          "Recibo de pagamento a autônomo (RPA) ou comprovante equivalente (Portaria 37/2026, art. 9º)",
          "Produto traduzido/revisado como evidência",
          "Recolhimentos legais decorrentes da contratação, assumidos pelo outorgado (Portaria 37/2026, art. 10, XVII)"
        ],
        "alerta": "NÃO pode ser servidor ou empregado público, nem pessoa com vínculo profissional ativo com a IES/IP contemplada (Portaria 37/2026, art. 11, XII; vedação III do Manual). NÃO pode ser cônjuge, companheiro ou parente até 3º grau do outorgado. Serviço continuado descaracteriza a despesa."
      },
      {
        "id": "ai_servicos_de_apoio_tecnico_especializado_pj",
        "item": "Serviços de Apoio Técnico Especializado (PJ)",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Desenvolvimento de plataformas, suporte a sistemas, análise de dados, produção de relatórios técnicos, entre outros, necessários à execução das atividades do Programa.",
        "quem": "Empresa com CNPJ contratada pela IES.",
        "valor": "não previsto na documentação",
        "prazo": "Dentro da vigência do instrumento de repasse e do exercício do recurso.",
        "docs": [
          "Justificativa de que o serviço não substitui atividade permanente da instituição",
          "Previsão ou justificativa no plano de trabalho aprovado",
          "Se AUXPE: 3 propostas de preços (Portaria 37/2026, art. 8º)",
          "Justificativa de fornecedor exclusivo, se dispensar as cotações",
          "No mínimo 3 propostas de preços (AUXPE) / procedimento da Lei 14.133/2021 (TED)"
        ],
        "contas": [
          "Nota fiscal e produto/entregável técnico",
          "Relatório de cumprimento do objeto (Portaria 37/2026, art. 33, I)",
          "Nota fiscal detalhada em PDF no SIPREC",
          "Pesquisa de preço anexada"
        ],
        "alerta": "VEDADOS \"Serviços de apoio técnico que caracterizem substituição de atividades permanentes da instituição ou que configurem vínculo continuado\" e a contratação de serviços \"para a realização de atividades que sejam desenvolvidas pela própria instituição coordenadora ou associada, por intermédio de… […] Duas vedações que derrubam este item: serviço que \"caracterize substituição de atividades permanentes da instituição ou que configure vínculo continuado\", e comunicação/divulgação \"de caráter promocional ou institucional genérico\" não ligada às ações da Rede. Brindes e ornamentação são vedados."
      },
      {
        "id": "ai_servicos_tecnicos_especializados_pontuais_pessoa_fisica",
        "item": "Serviços técnicos especializados pontuais — Pessoa Física",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Análise de dados, curadoria de conteúdo, elaboração de relatórios ou produtos técnicos específicos.",
        "quem": "Profissional autônomo (CPF), serviço eventual e não continuado.",
        "valor": "não previsto na documentação",
        "prazo": "Dentro da vigência do instrumento de repasse e do exercício do recurso.",
        "docs": [
          "Descrição do produto técnico específico a ser entregue",
          "Justificativa do caráter pontual",
          "Previsão ou justificativa no plano de trabalho aprovado"
        ],
        "contas": [
          "Recibo/comprovante de pagamento",
          "Produto técnico entregue",
          "Relatório de cumprimento do objeto (Portaria 37/2026, art. 33, I)"
        ],
        "alerta": "Mesmas vedações da tradução PF: nada de servidor/empregado público, de pessoa com vínculo ativo na IES, nem de parente até 3º grau. Também é vedado \"Pagamento de consultoria, gratificação ou remuneração para apresentação de palestras, conferências, simpósios, workshops\" — não use esta linha para pa…"
      },
      {
        "id": "ai_servicos_de_comunicacao_e_divulgacao_pj",
        "item": "Serviços de Comunicação e Divulgação (PJ)",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Criação e manutenção de sites da Rede, produção de conteúdo digital sobre a Rede, design gráfico e outros serviços correlatos de divulgação das ações da Rede.",
        "quem": "Empresa com CNPJ contratada pela IES; público é a comunidade interna e externa às IES/IP.",
        "valor": "não previsto na documentação",
        "prazo": "Dentro da vigência do instrumento de repasse e do exercício do recurso.",
        "docs": [
          "Justificativa da vinculação direta às ações da Rede (e não à comunicação institucional genérica)",
          "Previsão ou justificativa no plano de trabalho aprovado",
          "Se AUXPE: 3 propostas de preços (Portaria 37/2026, art. 8º)"
        ],
        "contas": [
          "Nota fiscal e peças/produtos de comunicação entregues",
          "Menção ao apoio da CAPES — Código de Financiamento 001 (Portaria 206/2018, art. 3º; Edital 17.4)",
          "Relatório de cumprimento do objeto (Portaria 37/2026, art. 33, I)"
        ],
        "alerta": "É AQUI que entra diagramação (design gráfico). VEDADOS \"Serviços de comunicação e divulgação de caráter promocional ou institucional genérico, não diretamente vinculados às ações da Rede, bem como despesas com brindes, ornamentação e itens similares\". Comunicação institucional da UFG em geral = con…"
      },
      {
        "id": "ai_servicos_de_interpretacao_e_traducao_simultanea_pj",
        "item": "Serviços de Interpretação e Tradução Simultânea (PJ)",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Interpretação simultânea ou consecutiva em atividades da Rede com participação internacional.",
        "quem": "Empresa com CNPJ; beneficiários finais são os participantes de atividade com participação internacional.",
        "valor": "não previsto na documentação",
        "prazo": "Dentro da vigência do instrumento de repasse e do exercício do recurso.",
        "docs": [
          "Comprovação/indicação da participação internacional na atividade",
          "Previsão ou justificativa no plano de trabalho aprovado",
          "Se AUXPE: 3 propostas de preços (Portaria 37/2026, art. 8º)"
        ],
        "contas": [
          "Nota fiscal",
          "Relatório de cumprimento do objeto (Portaria 37/2026, art. 33, I)"
        ],
        "alerta": "Condicionado à existência de participação internacional na atividade. Para eventos, há linha específica (tradução simultânea e Libras), inclusive com pagamento direto a tradutor pessoa física."
      },
      {
        "id": "ai_materiais_graficos_e_tecnicos_material_de_consumo",
        "item": "Materiais gráficos e técnicos (Material de Consumo)",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Impressões técnicas, relatórios, manuais, guias e materiais de divulgação científica necessários à produção de conteúdos institucionais e técnicos da Rede.",
        "quem": "A Rede/IES; produtos destinados à comunidade acadêmica e externa.",
        "valor": "não previsto na documentação",
        "prazo": "Dentro da vigência do instrumento de repasse e do exercício do recurso.",
        "docs": [
          "Justificativa de que não é despesa administrativa ordinária da instituição",
          "Previsão ou justificativa no plano de trabalho aprovado",
          "Se AUXPE: 3 propostas de preços (Portaria 37/2026, art. 8º)",
          "No mínimo 3 propostas de preços (AUXPE) / Lei 14.133/2021 (TED)"
        ],
        "contas": [
          "Nota fiscal e amostra/exemplar do material produzido",
          "Menção ao apoio da CAPES — Código de Financiamento 001 (Portaria 206/2018, art. 3º)",
          "Nota fiscal/cupom fiscal em PDF no SIPREC",
          "Pesquisa de preço anexada"
        ],
        "alerta": "Não pode virar material de expediente: \"Despesas de manutenção institucional, incluindo gastos rotineiros de funcionamento, como material de expediente, água, energia elétrica, telefonia, internet e similares\" são contrapartida obrigatória e vedadas. Crachás, pastas e certificados são VEDADOS mesmo… […] Material de expediente e gastos rotineiros de funcionamento (água, energia, telefonia, internet) são contrapartida obrigatória da instituição — VEDADOS. Despesas de CAPITAL (bem permanente) são vedadas em todo o Programa; comprar equipamento e classificar como consumo é glosa e pode virar devolução."
      },
      {
        "id": "ai_passagens_para_palestrantes_e_conferencistas_do_evento",
        "item": "Passagens para palestrantes e conferencistas do evento",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Bilhetes de deslocamento do palestrante/conferencista para participar do evento da Rede.",
        "quem": "Palestrantes e conferencistas do evento (não precisam ser da Rede; a norma não restringe a vínculo).",
        "valor": "não previsto na documentação para esta linha. Para MISSÃO de trabalho, o parâmetro do Anexo V é \"a estimativa para os valores das passagens deverá considerar o valor de mercado praticado para o destino\"; classe econômica e tarifa promocional.",
        "prazo": "Emissão e uso dentro da vigência do instrumento de repasse e do exercício do recurso.",
        "docs": [
          "Identificação do palestrante/conferencista e da sua participação no evento",
          "Três cotações de passagem",
          "Previsão no plano de trabalho aprovado"
        ],
        "contas": [
          "Bilhete/e-ticket, comprovante de embarque e nota fiscal da agência",
          "Relatório de cumprimento do objeto (Portaria 37/2026, art. 33, I)"
        ],
        "alerta": "VEDADOS pagamentos de remarcação de passagem ou excesso de bagagem. Esta linha é para palestrante de EVENTO — não confunda com missão de trabalho, cujos beneficiários só podem ser membros do Comitê Gestor e do Comitê Administrativo. Recomenda-se no mínimo três cotações (Manual TED Parte 1) / três p…"
      },
      {
        "id": "ai_hospedagem_locomocao_urbana_e_alimentacao_de_palestrantes_e",
        "item": "Hospedagem, locomoção urbana e alimentação de palestrantes e conferencistas do evento",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Diária de hotel, transporte urbano e refeições do palestrante/conferencista durante o evento — pagos DIRETAMENTE aos estabelecimentos.",
        "quem": "Palestrantes e conferencistas do evento.",
        "valor": "não previsto na documentação para esta linha (é pagamento a estabelecimento, não diária). Se, alternativamente, for pago auxílio diário a convidado estrangeiro no Brasil, o valor é o do Grupo B da tabela do exterior — \"Até 260,00\" USD convertido em reais.",
        "prazo": "Restrito ao período de participação no evento, dentro da vigência do recurso.",
        "docs": [
          "Identificação do palestrante e do período de participação",
          "Justificativa do pagamento direto ao estabelecimento",
          "Previsão no plano de trabalho aprovado"
        ],
        "contas": [
          "Nota fiscal do hotel/restaurante/transportadora em nome da IES ou do projeto",
          "Declaração de que o beneficiário não recebeu auxílio diário pela mesma viagem",
          "Relatório de cumprimento do objeto (Portaria 37/2026, art. 33, I)"
        ],
        "alerta": "PEGADINHA: o pagamento tem de ser DIRETO ao estabelecimento — não é reembolso ao palestrante nem diária em dinheiro. E a Portaria 132/2016, art. 1º, §2º, impede acumular: \"Aquele que, de outro modo, tiver custeadas despesas de hospedagem, alimentação e deslocamento urbano, relacionadas à mesma viag…"
      },
      {
        "id": "ai_revisao_e_publicacao_de_anais_do_evento",
        "item": "Revisão e publicação de anais do evento",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Serviços de revisão e publicação dos anais do evento.",
        "quem": "A Rede; autores e comunidade acadêmica.",
        "valor": "não previsto na documentação",
        "prazo": "Dentro da vigência do instrumento de repasse e do exercício do recurso.",
        "docs": [
          "Justificativa da vinculação ao evento da Rede",
          "Previsão no plano de trabalho aprovado",
          "Se AUXPE: 3 propostas de preços (Portaria 37/2026, art. 8º)"
        ],
        "contas": [
          "Nota fiscal e exemplar/link dos anais publicados",
          "Comprovação da citação à CAPES — Código de Financiamento 001 (Portaria 206/2018, art. 3º)"
        ],
        "alerta": "VEDADO \"efetuar a editoração de revistas científicas, livros, e-books e materiais didáticos, com fins lucrativos\" (Portaria 37/2026, art. 11, IX). Obrigatória a citação da CAPES nos anais: \"O presente trabalho foi realizado com apoio da Coordenação de Aperfeiçoamento de Pessoal de Nível Superior -…"
      },
      {
        "id": "ai_confeccao_de_material_para_divulgacao_do_evento",
        "item": "Confecção de material para divulgação do evento",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Produção de peças de divulgação do evento.",
        "quem": "A Rede/IES organizadora.",
        "valor": "não previsto na documentação",
        "prazo": "Dentro da vigência do instrumento de repasse e do exercício do recurso.",
        "docs": [
          "Descrição das peças a produzir",
          "Previsão no plano de trabalho aprovado",
          "Se AUXPE: 3 propostas de preços (Portaria 37/2026, art. 8º)"
        ],
        "contas": [
          "Nota fiscal e amostra das peças",
          "Menção ao apoio da CAPES — Código de Financiamento 001 nas peças (Portaria 206/2018, art. 3º)"
        ],
        "alerta": "Linha estreita: divulgação SIM, mas são VEDADOS \"crachás, pastas, certificados, ornamentação\" e \"brindes, ornamentação e itens similares\". Sacola, caneta e camiseta de evento são brinde — voltam glosados."
      },
      {
        "id": "ai_locacao_ou_montagem_de_estrutura_para_o_evento",
        "item": "Locação ou montagem de estrutura para o evento",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Aluguel ou montagem de estrutura física para realização do evento.",
        "quem": "A Rede/IES organizadora.",
        "valor": "não previsto na documentação",
        "prazo": "Período do evento, dentro da vigência do recurso.",
        "docs": [
          "Descrição da estrutura e do período de uso",
          "Previsão no plano de trabalho aprovado",
          "Se AUXPE: 3 propostas de preços (Portaria 37/2026, art. 8º)"
        ],
        "contas": [
          "Nota fiscal e registro fotográfico da estrutura montada",
          "Relatório de cumprimento do objeto (Portaria 37/2026, art. 33, I)"
        ],
        "alerta": "Locação/montagem temporária SIM; \"Realização de obras, reformas ou intervenções em infraestrutura\" NÃO — vedação II do Manual e Edital 13.5, II. Não use esta linha para adaptar sala ou auditório."
      },
      {
        "id": "ai_locacao_de_equipamentos_destinados_ao_evento",
        "item": "Locação de equipamentos destinados ao evento",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Aluguel de computadores, projetor multimídia, telões e equipamentos similares para o evento.",
        "quem": "A Rede/IES organizadora.",
        "valor": "não previsto na documentação",
        "prazo": "Período do evento, dentro da vigência do recurso.",
        "docs": [
          "Vinculação expressa ao evento e às suas datas",
          "Previsão no plano de trabalho aprovado",
          "Se AUXPE: 3 propostas de preços (Portaria 37/2026, art. 8º)"
        ],
        "contas": [
          "Nota fiscal com discriminação do período de locação",
          "Relatório de cumprimento do objeto (Portaria 37/2026, art. 33, I)"
        ],
        "alerta": "CONTRASTE que precisa constar do pedido: locação de computador PARA O EVENTO é permitida, mas \"Locação de máquinas e equipamentos de uso rotineiro, tais como computadores, impressoras e outros itens de natureza administrativa\" é vedada e vira contrapartida. Amarre a locação às datas do evento. Comp…"
      },
      {
        "id": "ai_contratacao_de_servicos_de_tecnologia_da_informacao_para_o",
        "item": "Contratação de serviços de tecnologia da informação para o evento",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Serviços de TI necessários à realização do evento (ex.: transmissão, plataforma, suporte).",
        "quem": "A Rede/IES organizadora.",
        "valor": "não previsto na documentação",
        "prazo": "Período do evento, dentro da vigência do recurso.",
        "docs": [
          "Descrição do serviço e vinculação ao evento",
          "Justificativa de que não substitui atividade do quadro próprio",
          "Se AUXPE: 3 propostas de preços (Portaria 37/2026, art. 8º)"
        ],
        "contas": [
          "Nota fiscal",
          "Relatório de cumprimento do objeto (Portaria 37/2026, art. 33, I)"
        ],
        "alerta": "Não pode substituir atividade que a própria IES executa com seu quadro de pessoal (Portaria 37/2026, art. 11, X) nem configurar vínculo continuado. Internet e telefonia rotineiras são vedadas como contrapartida obrigatória."
      },
      {
        "id": "ai_servicos_para_registro_do_evento_filmagem_e_fotografia",
        "item": "Serviços para registro do evento (filmagem e fotografia)",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Filmagem, fotografia e demais serviços de registro do evento.",
        "quem": "A Rede/IES organizadora.",
        "valor": "não previsto na documentação",
        "prazo": "Período do evento, dentro da vigência do recurso.",
        "docs": [
          "Vinculação ao evento e às suas datas",
          "Previsão no plano de trabalho aprovado",
          "Se AUXPE: 3 propostas de preços (Portaria 37/2026, art. 8º)"
        ],
        "contas": [
          "Nota fiscal e material de registro produzido",
          "Relatório de cumprimento do objeto (Portaria 37/2026, art. 33, I)"
        ],
        "alerta": "O produto do registro serve de evidência na prestação de contas — guarde-o. Se virar peça promocional institucional genérica, cai na vedação XVI."
      },
      {
        "id": "ai_traducao_simultanea_e_libras_no_evento_pessoa_juridica",
        "item": "Tradução simultânea e Libras no evento — Pessoa Jurídica",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Tradução simultânea para outros idiomas e para a Língua Brasileira de Sinais (Libras) durante o evento.",
        "quem": "Participantes do evento, incluindo pessoas surdas e participantes estrangeiros.",
        "valor": "não previsto na documentação",
        "prazo": "Período do evento, dentro da vigência do recurso.",
        "docs": [
          "Vinculação ao evento e indicação dos idiomas/Libras",
          "Previsão no plano de trabalho aprovado",
          "Se AUXPE: 3 propostas de preços (Portaria 37/2026, art. 8º)"
        ],
        "contas": [
          "Nota fiscal",
          "Relatório de cumprimento do objeto (Portaria 37/2026, art. 33, I)"
        ],
        "alerta": "Libras está expressamente prevista — é item de acessibilidade financiável, não precisa de justificativa extraordinária. Diferente da linha 3.2.1.5 (interpretação em atividades da Rede em geral), esta é específica de evento."
      },
      {
        "id": "ai_traducao_simultanea_e_libras_no_evento_pessoa_fisica_pago",
        "item": "Tradução simultânea e Libras no evento — Pessoa Física (pago diretamente ao tradutor)",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Tradução simultânea e Libras durante o evento, pagas diretamente ao tradutor.",
        "quem": "Tradutor/intérprete pessoa física, serviço eventual e não continuado, sem vínculo empregatício.",
        "valor": "não previsto na documentação",
        "prazo": "Período do evento, dentro da vigência do recurso.",
        "docs": [
          "Identificação do tradutor e declaração de ausência de vínculo com a IES",
          "Justificativa do caráter eventual",
          "Previsão no plano de trabalho aprovado"
        ],
        "contas": [
          "Recibo de pagamento a autônomo (RPA) ou comprovante equivalente",
          "Relatório de cumprimento do objeto (Portaria 37/2026, art. 33, I)"
        ],
        "alerta": "Não pode ser servidor/empregado público, nem pessoa com vínculo profissional ativo com a IES/IP contemplada, nem parente até 3º grau do outorgado. O outorgado assume as obrigações legais da contratação (Portaria 37/2026, art. 10, XVII)."
      },
      {
        "id": "ai_servicos_administrativos_para_organizacao_e_logistica_do_evento",
        "item": "Serviços administrativos para organização e logística do evento (PJ e PF)",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Organização e logística do evento (secretaria do evento, recepção, apoio operacional pontual).",
        "quem": "Empresa com CNPJ ou pessoa física autônoma contratada para a logística do evento.",
        "valor": "não previsto na documentação",
        "prazo": "Período do evento, dentro da vigência do recurso.",
        "docs": [
          "Vinculação expressa ao evento e às suas datas",
          "Justificativa do caráter pontual, não de rotina",
          "Se AUXPE: 3 propostas de preços (Portaria 37/2026, art. 8º)"
        ],
        "contas": [
          "Nota fiscal (PJ) ou recibo de autônomo (PF)",
          "Relatório de cumprimento do objeto (Portaria 37/2026, art. 33, I)"
        ],
        "alerta": "CONTRADIÇÃO APARENTE que precisa de cuidado na redação do pedido: o mesmo Manual diz, na seção de missões, que \"São vedados pagamentos de taxas de gerenciamento ou administração de recursos bem como pagamento de apoio administrativo com recursos da CAPES\", e veda \"Contratação ou complementação sala…"
      },
      {
        "id": "ai_coffee_break_lanche_para_intervalos_curtos_do_evento",
        "item": "Coffee break (lanche para intervalos curtos do evento)",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Fornecimento de lanche nos intervalos curtos do evento.",
        "quem": "Participantes do evento.",
        "valor": "não previsto na documentação (sem valor per capita nem teto)",
        "prazo": "Período do evento, dentro da vigência do recurso.",
        "docs": [
          "Vinculação à programação do evento (intervalos)",
          "Previsão no plano de trabalho aprovado",
          "Se AUXPE: 3 propostas de preços (Portaria 37/2026, art. 8º)"
        ],
        "contas": [
          "Nota fiscal discriminando coffee break",
          "Relatório de cumprimento do objeto (Portaria 37/2026, art. 33, I)"
        ],
        "alerta": "É a ÚNICA alimentação coletiva permitida. São VEDADOS \"coquetéis, jantares e similares\" e \"Solenidades, coquetéis, churrascos, festividades, serviços de buffet para eventos comemorativos, como confraternização de dirigentes\". Jantar de encerramento de rede volta glosado. Descreva sempre como 'coffe…"
      },
      {
        "id": "ai_brinquedoteca_no_evento",
        "item": "Brinquedoteca no evento",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Serviço de brinquedoteca durante o evento, para viabilizar a participação de pais ou responsáveis.",
        "quem": "Crianças de até doze anos incompletos, filhas de participantes efetivos do evento.",
        "valor": "não previsto na documentação",
        "prazo": "Período do evento, dentro da vigência do recurso.",
        "docs": [
          "Levantamento prévio da demanda entre os inscritos",
          "Vinculação ao evento e às suas datas",
          "Se AUXPE: 3 propostas de preços (Portaria 37/2026, art. 8º)"
        ],
        "contas": [
          "Nota fiscal",
          "Registro da demanda identificada e do atendimento",
          "Relatório de cumprimento do objeto (Portaria 37/2026, art. 33, I)"
        ],
        "alerta": "Duas condições cumulativas e literais: criança com até DOZE ANOS INCOMPLETOS e pai/responsável EFETIVAMENTE participando do evento, com \"demanda previamente identificada\". Sem levantamento prévio de demanda documentado, o pedido é frágil."
      },
      {
        "id": "ai_assinatura_de_software_item_em_conflito_normativo_pedir",
        "item": "Assinatura de software (item em conflito normativo — pedir confirmação à CAPES antes)",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Assinaturas de softwares destinados às ações de internacionalização.",
        "quem": "A Rede/IES.",
        "valor": "não previsto na documentação",
        "prazo": "A aquisição deve ocorrer durante a vigência do projeto.",
        "docs": [
          "Consulta formal prévia à CAPES (Sistema Linha Direta) com a resposta anexada",
          "Justificativa da destinação às ações de internacionalização",
          "Previsão no plano de trabalho aprovado",
          "No mínimo 3 propostas de preços (AUXPE) / Lei 14.133/2021 (TED)"
        ],
        "contas": [
          "Nota fiscal da assinatura",
          "Resposta da CAPES autorizando o enquadramento",
          "Relatório de cumprimento do objeto (Portaria 37/2026, art. 33, I)",
          "Nota fiscal em PDF no SIPREC",
          "Pesquisa de preço anexada"
        ],
        "alerta": "CONFLITO NORMATIVO. O Manual AUXPE (Maio/2026) e o Manual TED (Abril/2026) vedam, no inciso XII, \"Assinaturas e anuidades, incluindo aquisição de periódicos e pagamento de taxas de filiação a associações, entidades ou organizações, devendo tais despesas ser consideradas como contrapartida instituci… […] Cuidado com a fronteira: assinatura de SOFTWARE é permitida (FAQ Execução, item 6), mas \"assinaturas e anuidades, incluindo aquisição de periódicos e pagamento de taxas de filiação a associações\" são VEDADAS e devem ser contrapartida institucional. Assinatura de periódico não é assinatura de softwa…"
      },
      {
        "id": "ai_servicos_de_terceiros_pessoa_juridica_traducao_e_revisao_de",
        "item": "Serviços de terceiros — Pessoa Jurídica: tradução e revisão de textos",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Tradução e revisão de textos acadêmicos, técnicos e institucionais voltados à internacionalização da Rede.",
        "quem": "Empresa/instituição com CNPJ contratada pela Rede.",
        "valor": "Não previsto na documentação (sem teto fixado para o item).",
        "prazo": "Dentro da vigência do instrumento de repasse. Sem prazo próprio.",
        "docs": [
          "Justificativa expressa da necessidade específica, vinculada a demanda/produto/entrega da Rede",
          "Previsão no plano de trabalho aprovado (ou justificativa)",
          "No mínimo 3 propostas de preços (AUXPE — Portaria 37/2026, art. 8º); ou procedimento da Lei 14.133/2021 (TED execução direta)",
          "Justificativa expressa de fornecedor exclusivo, se dispensar as cotações",
          "Verificação de parentesco: contratado não pode ser cônjuge, companheiro ou parente até 3º grau do outorgado, nem empresa em que estes sejam sócios"
        ],
        "contas": [
          "Nota fiscal detalhada em PDF, lançada no SIPREC com CNPJ do favorecido",
          "Documento de pesquisa de preço anexado ao lançamento",
          "Produto/entrega que comprove o serviço (o material traduzido), como documento técnico"
        ],
        "alerta": "É financiável só o serviço PONTUAL e vinculado a entrega da Rede. Tradução/revisão \"de natureza contínua ou institucional\", não vinculada a demanda específica, é VEDADA. E existe vedação de nepotismo explícita: não contratar cônjuge, companheiro ou parente até o 3º grau, nem empresa deles.",
        "pedivel": false,
        "porque_nao": "Tradução e revisão de textos contratadas de empresa com CNPJ se pedem pelo item \"Serviços de Tradução e Revisão de Textos — Pessoa Jurídica\". É a mesma despesa, com as mesmas exigências — inclusive a verificação de parentesco do contratado."
      },
      {
        "id": "ai_servicos_de_terceiros_pessoa_juridica_apoio_tecnico",
        "item": "Serviços de terceiros — Pessoa Jurídica: apoio técnico especializado, comunicação/divulgação e interpretação simultânea",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Desenvolvimento de plataformas, suporte a sistemas, análise de dados, produção de relatórios técnicos; criação e manutenção do site da Rede, conteúdo digital, design gráfico; interpretação simultânea ou consecutiva.",
        "quem": "Empresa/instituição com CNPJ.",
        "valor": "Não previsto na documentação.",
        "prazo": "Dentro da vigência. Sem prazo próprio.",
        "docs": [
          "Previsão no plano de trabalho aprovado, ou justificativa de vínculo direto com as ações da Rede",
          "No mínimo 3 propostas de preços (AUXPE) / procedimento da Lei 14.133/2021 (TED)",
          "Justificativa de fornecedor exclusivo, se dispensar as cotações",
          "Declaração/verificação de que o serviço não substitui atividade permanente da instituição nem cria vínculo continuado"
        ],
        "contas": [
          "Nota fiscal detalhada em PDF no SIPREC",
          "Pesquisa de preço anexada",
          "Relatório/produto técnico entregue, como documento técnico comprobatório da execução"
        ],
        "alerta": "Duas vedações que derrubam este item: serviço que \"caracterize substituição de atividades permanentes da instituição ou que configure vínculo continuado\", e comunicação/divulgação \"de caráter promocional ou institucional genérico\" não ligada às ações da Rede. Brindes e ornamentação são vedados.",
        "pedivel": false,
        "porque_nao": "Apoio técnico especializado contratado de empresa com CNPJ se pede pelo item \"Serviços de Apoio Técnico Especializado (PJ)\". Os outros dois serviços que este item juntava têm linha própria nesta mesma rubrica: \"Serviços de Comunicação e Divulgação (PJ)\" e \"Serviços de Interpretação e Tradução Simultânea (PJ)\"."
      },
      {
        "id": "ai_servicos_de_terceiros_pessoa_fisica_pf",
        "item": "Serviços de terceiros — Pessoa Física (PF)",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Serviço pontual diretamente vinculado às ações da Rede.",
        "quem": "Pessoa física com CPF, sem vínculo empregatício, em serviço eventual e não continuado (tradução/revisão textual; análise de dados, curadoria, relatórios; tradução simultânea e Libras; apoio administrativo e logística de…",
        "valor": "Não previsto na documentação.",
        "prazo": "Caráter eventual e não continuado — a repetição descaracteriza o item.",
        "docs": [
          "Justificativa do caráter eventual e não continuado, sem vínculo empregatício",
          "Previsão no plano de trabalho aprovado (ou justificativa)",
          "Verificação de que o contratado não é servidor/empregado público sendo pago por prestação de serviço, consultoria ou assistência técnica",
          "Verificação de parentesco até 3º grau com o outorgado",
          "No mínimo 3 propostas de preços (AUXPE, art. 8º da Portaria 37/2026)"
        ],
        "contas": [
          "Recibo (RPA) em PDF lançado no SIPREC com CPF do favorecido",
          "Pesquisa de preço anexada ao lançamento",
          "Comprovante do produto/serviço entregue"
        ],
        "alerta": "Vedações duras que atingem PF: (a) pró-labore, gratificação ou remuneração a quem tem vínculo profissional ativo com a IES/IP contemplada; (b) pagamento a servidor ou empregado público por prestação de serviço, consultoria ou assistência técnica, salvo lei específica; (c) pagamento a si próprio, a…"
      },
      {
        "id": "ai_material_de_consumo_materiais_graficos_e_tecnicos",
        "item": "Material de consumo — materiais gráficos e técnicos",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Impressões técnicas, relatórios, manuais, guias e materiais de divulgação científica.",
        "quem": "A Rede (uso institucional das ações).",
        "valor": "Não previsto na documentação.",
        "prazo": "Aquisição dentro da vigência do instrumento.",
        "docs": [
          "Justificativa de vínculo direto com a execução das ações institucionais da Rede",
          "Demonstração de que NÃO é despesa administrativa ordinária/rotineira da instituição",
          "No mínimo 3 propostas de preços (AUXPE) / Lei 14.133/2021 (TED)"
        ],
        "contas": [
          "Nota fiscal/cupom fiscal em PDF no SIPREC",
          "Pesquisa de preço anexada",
          "Amostra/registro do material produzido, como documento técnico"
        ],
        "alerta": "Material de expediente e gastos rotineiros de funcionamento (água, energia, telefonia, internet) são contrapartida obrigatória da instituição — VEDADOS. Despesas de CAPITAL (bem permanente) são vedadas em todo o Programa; comprar equipamento e classificar como consumo é glosa e pode virar devolução.",
        "pedivel": false,
        "porque_nao": "Impressos técnicos, relatórios, manuais, guias e material de divulgação científica se pedem pelo item \"Materiais gráficos e técnicos (Material de Consumo)\", que é a mesma despesa."
      },
      {
        "id": "ai_organizacao_de_evento_seminario_ou_congresso_servicos_pj_e_pf",
        "item": "Organização de evento, seminário ou congresso — serviços PJ e PF",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Passagens de palestrantes; hospedagem, locomoção urbana e alimentação de palestrantes PAGAS DIRETAMENTE AOS ESTABELECIMENTOS; revisão e publicação de anais; material de divulgação do evento; locação/montagem de estrutur…",
        "quem": "A Rede (evento técnico-científico ou institucional); palestrantes e conferencistas como destinatários de passagem, hospedagem, locomoção e alimentação.",
        "valor": "Não previsto na documentação (sem teto por evento nem por item).",
        "prazo": "Sem prazo próprio; despesa dentro da vigência.",
        "docs": [
          "Justificativa do evento no plano de trabalho, com vínculo direto aos objetivos do Programa",
          "Programação do evento que demonstre o caráter técnico-científico",
          "Carta-convite ao palestrante/conferencista (o manual autoriza custear a vinda dele; formato do convite: não previsto na documentação)",
          "Comprovação da demanda previamente identificada, no caso da brinquedoteca",
          "No mínimo 3 propostas de preços por contratação (AUXPE) / Lei 14.133/2021 (TED)"
        ],
        "contas": [
          "Notas fiscais dos fornecedores (hotel, buffet do coffee break, locação, filmagem) em PDF no SIPREC",
          "Recibo do tradutor/intérprete quando pago diretamente a PF",
          "Pesquisa de preço por contratação",
          "Lista de presença, anais, registro fotográfico ou relatório do evento como documento técnico da execução"
        ],
        "alerta": "O corte fino que gera glosa: hospedagem, locomoção e alimentação de palestrante têm de ser pagas DIRETAMENTE AO ESTABELECIMENTO — não vire dinheiro na mão do convidado. E é VEDADO pagar consultoria, gratificação ou remuneração pela palestra em si; VEDADAS taxas de inscrição em evento, crachás, past…"
      },
      {
        "id": "ai_assinatura_de_software",
        "item": "Assinatura de software",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Assinatura de software destinada às ações de internacionalização.",
        "quem": "A Rede.",
        "valor": "Não previsto na documentação.",
        "prazo": "A aquisição tem de ocorrer DURANTE a vigência do projeto.",
        "docs": [
          "Justificativa da destinação às ações de internacionalização da Rede",
          "No mínimo 3 propostas de preços (AUXPE) / Lei 14.133/2021 (TED)"
        ],
        "contas": [
          "Nota fiscal em PDF no SIPREC",
          "Pesquisa de preço anexada"
        ],
        "alerta": "Cuidado com a fronteira: assinatura de SOFTWARE é permitida (FAQ Execução, item 6), mas \"assinaturas e anuidades, incluindo aquisição de periódicos e pagamento de taxas de filiação a associações\" são VEDADAS e devem ser contrapartida institucional. Assinatura de periódico não é assinatura de softwa…",
        "pedivel": false,
        "porque_nao": "Assinatura de software se pede pelo item \"Assinatura de software (item em conflito normativo — pedir confirmação à CAPES antes)\". É a mesma despesa; o item que ficou é o mais cauteloso, porque exige consulta prévia à CAPES antes de contratar."
      },
      {
        "id": "ai_locacao_de_maquinas_e_equipamentos",
        "item": "Locação de máquinas e equipamentos",
        "quem_pede": "comite_gestor",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Locação vinculada diretamente às atividades do Programa (ex.: equipamento para evento).",
        "quem": "A Rede.",
        "valor": "Não previsto na documentação.",
        "prazo": "Sem prazo próprio; dentro da vigência.",
        "docs": [
          "Justificativa da necessidade ESPECÍFICA para a execução das ações previstas",
          "No mínimo 3 propostas de preços (AUXPE) / Lei 14.133/2021 (TED)"
        ],
        "contas": [
          "Nota fiscal da locação em PDF no SIPREC",
          "Pesquisa de preço anexada",
          "Comprovação do uso na atividade (programação/registro do evento)"
        ],
        "alerta": "Locação de \"máquinas e equipamentos de uso rotineiro, tais como computadores, impressoras e outros itens de natureza administrativa\" é VEDADA e deve ser contrapartida institucional. A mesma locação de computador é permitida se for para o evento e vedada se for para o escritório — a justificativa é…",
        "pedivel": false,
        "porque_nao": "Locação de máquinas e equipamentos se pede pelo item \"Locação de máquinas e equipamentos (Serviços de Terceiros PJ)\". Se for equipamento para um evento — computador, projetor, telão —, use a linha \"Locação de equipamentos destinados ao evento\"."
      }
    ],
    "manutencao_projetos": [
      {
        "id": "mp_material_de_consumo",
        "item": "Material de consumo",
        "quem_pede": "coordenacao",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Compra de material necessário ao funcionamento do projeto (insumos, reagentes, material de laboratório e congêneres consumíveis)",
        "quem": "Projeto de pesquisa (pago pelo coordenador/outorgado com Cartão BB Pesquisa/CAPES)",
        "valor": "não previsto na documentação (nenhuma norma fixa valor mínimo, máximo ou percentual para este item)",
        "prazo": "Despesa deve ocorrer dentro da vigência do AUXPE; é vedado executar despesa em data anterior ou posterior à vigência",
        "docs": [
          "Descrição do item e quantidade",
          "Justificativa da necessidade para a execução do projeto",
          "3 propostas de preços (ou justificativa de fornecedor exclusivo)",
          "Plano de trabalho anual aprovado (a liberação de custeio se dá \"mediante solicitação do proponente, conforme aprovação do Plano de Trabalho Anual\")"
        ],
        "contas": [
          "Nota fiscal ou cupom fiscal em PDF",
          "Pesquisa de preço anexada em separado",
          "Lançamento no SIPREC como despesa de custeio",
          "Fatura do Cartão BB Pesquisa/CAPES no lugar do \"Extrato Bancário\""
        ],
        "alerta": "Não confundir com material de expediente/escritório: este é VEDADO como despesa de contrapartida obrigatória da instituição (Edital 13.5 V e Portaria 08/2018 Art. 19 V). Bens permanentes são despesa de capital e são vedados no Programa. […] Saldo de ano anterior só pode ser usado com discriminação do uso na prestação de contas subsequente e mediante plano de trabalho atualizado — e o FAQ de Execução é taxativo: remanejamento de custeio de um exercício financeiro para outro NÃO é permitido (a exceção foi o remanejamento de 2026 para 20…"
      },
      {
        "id": "mp_servico_de_terceiros_pessoa_juridica_pj",
        "item": "Serviço de terceiros - pessoa jurídica (PJ)",
        "quem_pede": "coordenacao",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Pagamento de fornecedores de material ou serviço, mediante nota fiscal detalhada",
        "quem": "Empresa/instituição com CNPJ fornecedora de material ou serviço ao projeto",
        "valor": "não previsto na documentação (sem teto por contratação nem percentual do projeto)",
        "prazo": "Dentro da vigência do AUXPE",
        "docs": [
          "Objeto do serviço e justificativa de vínculo com o projeto",
          "3 propostas de preços (Portaria 37/2026, Art. 8º) ou justificativa de fornecedor exclusivo",
          "Declaração de inexistência de parentesco até 3º grau com sócios da empresa",
          "Plano de trabalho anual aprovado"
        ],
        "contas": [
          "Nota fiscal DETALHADA em PDF",
          "Comprovante de pesquisa de preço",
          "Lançamento no SIPREC com CNPJ do favorecido"
        ],
        "alerta": "VEDADO contratar PJ para atividade que a própria instituição coordenadora/associada executa com seu quadro de pessoal (Portaria 37/2026, Art. 11, X); VEDADO contratar empresa em que cônjuge/parente até 3º grau seja sócio (Art. 11, XI); VEDADO pagar despesas operacionais/administrativas a fundação d… […] A Portaria 8/2018 exige nota fiscal DETALHADA para PJ. Nota com descrição genérica (\"serviços prestados\") é o motivo mais comum de diligência financeira. Vedado ainda contratar PJ ou PF para atividade que a própria instituição desenvolve com seu quadro de pessoal."
      },
      {
        "id": "mp_servico_de_terceiros_pessoa_fisica_pf",
        "item": "Serviço de terceiros - pessoa física (PF)",
        "quem_pede": "coordenacao",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Pagamento mediante recibo para realização de tarefa específica que contribua para o alcance dos objetivos do projeto",
        "quem": "Pessoa SEM vínculo com a instituição principal ou associada, com a Administração Pública ou com o Programa",
        "valor": "não previsto na documentação",
        "prazo": "Dentro da vigência do AUXPE; caráter eventual e não continuado",
        "docs": [
          "Identificação do prestador (CPF) e descrição da tarefa específica",
          "Declaração de ausência de vínculo com a instituição, com a Administração Pública e com o Programa",
          "Declaração de não parentesco até 3º grau com o outorgado",
          "APROVAÇÃO PRÉVIA DA CAPES (exigência expressa do inciso III)",
          "No mínimo 3 propostas de preços (Portaria 37/2026, art. 8º)"
        ],
        "contas": [
          "Recibo em PDF com CPF do favorecido",
          "Comprovação do produto/tarefa entregue",
          "Lançamento no SIPREC",
          "Pesquisa de preço anexada"
        ],
        "alerta": "PEGADINHA DUPLA: (1) o inciso exige 'desde que aprovado pela Capes' - não é contratação livre; (2) é VEDADO pagamento a qualquer título a servidor ou empregado público (federal, estadual ou municipal) por serviços, consultoria ou assistência técnica (Portaria 37/2026, Art. 11, XII; Portaria 08/2018… […] Este item tem TRÊS filtros cumulativos que quase ninguém cumpre inteiro: sem vínculo com a instituição, sem vínculo com a Administração Pública, e com aprovação prévia da CAPES. Pagar bolsista ou servidor por 'serviço' aqui é irregularidade direta."
      },
      {
        "id": "mp_assinatura_de_software",
        "item": "Assinatura de software",
        "quem_pede": "coordenacao",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Aquisição de assinaturas de softwares destinadas às ações de internacionalização",
        "quem": "Projeto/Rede (aquisição pelo outorgado)",
        "valor": "não previsto na documentação",
        "prazo": "A aquisição deve ocorrer DURANTE a vigência do projeto",
        "docs": [
          "Justificativa do vínculo do software com as ações de internacionalização",
          "3 propostas de preços ou justificativa de fornecedor exclusivo"
        ],
        "contas": [
          "Nota fiscal da assinatura",
          "Comprovação do período de assinatura dentro da vigência"
        ],
        "alerta": "HÁ TENSÃO ENTRE DOCUMENTOS: o FAQ Execução (03/08/2026, o mais NOVO) autoriza assinatura de software; já o Manual AUXPE Global.edu (25/05/2026), item XII das vedações, veda 'Assinaturas e anuidades, incluindo aquisição de periódicos e pagamento de taxas de filiação'. O FAQ é posterior e específico…"
      },
      {
        "id": "mp_servicos_de_traducao_e_revisao_de_textos_pj_ou_pf",
        "item": "Serviços de tradução e revisão de textos (PJ ou PF)",
        "quem_pede": "coordenacao",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Tradução e revisão de textos acadêmicos, técnicos e institucionais voltados à internacionalização",
        "quem": "Empresa com CNPJ ou profissional autônomo com CPF, sem vínculo empregatício",
        "valor": "não previsto na documentação",
        "prazo": "Contratação eventual, não continuada, dentro da vigência",
        "docs": [
          "Justificativa do produto/entrega específica a ser traduzido ou revisado",
          "3 propostas de preços",
          "Identificação do prestador (CNPJ ou CPF)"
        ],
        "contas": [
          "Nota fiscal (PJ) ou recibo (PF)",
          "Produto traduzido/revisado como evidência da entrega"
        ],
        "alerta": "CUIDADO DE ESCOPO: esta previsão está no Manual do COMITÊ GESTOR (ações institucionais), não na norma de manutenção de projetos. Para a rubrica manutenção de projetos, enquadrar como 'serviço de terceiros' da Portaria 08/2018, Art. 18, II ou III. VEDADOS serviços de tradução/revisão 'de natureza co…"
      },
      {
        "id": "mp_suplementacao_de_item_de_missao_de_trabalho_com_recurso_de",
        "item": "Suplementação de item de missão de trabalho com recurso de manutenção",
        "quem_pede": "coordenacao",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Complementa item de missão de trabalho (diária, passagem ou seguro-saúde) insuficiente, usando o recurso de manutenção do projeto",
        "quem": "Beneficiário da missão de trabalho do projeto (docente/pesquisador da equipe brasileira)",
        "valor": "não previsto na documentação (a norma não fixa percentual máximo de transferência)",
        "prazo": "Recurso de manutenção do ano corrente ou saldo dos recursos do ano anterior do projeto",
        "docs": [
          "Consulta prévia formal à CAPES e anuência expressa ANTES do gasto",
          "Demonstração da insuficiência do item de missão"
        ],
        "contas": [
          "Demonstração e justificativa da flexibilização na prestação de contas da missão"
        ],
        "alerta": "EXIGE ANUÊNCIA PRÉVIA DA CAPES. Sem ela, vira glosa. Reforçado pelo Anexo X do Edital (Termo de Outorga), item XVII: 'ter ciência de que o remanejamento de despesas de manutenção de Projeto, se houver, deverá ser prévia e formalmente aprovado pela CAPES'."
      },
      {
        "id": "mp_suplementacao_do_recurso_de_manutencao_com_verba_de_missoes_de",
        "item": "Suplementação do recurso de manutenção com verba de missões de trabalho",
        "pedivel": false,
        "porque_nao": "Move o ENVELOPE, não paga ninguém: o beneficiário deste item é o próprio projeto. A CAPES autoriza o remanejamento antes; autorizado, a despesa entra pelo item de manutenção que a descreve. Não confundir com \"Suplementação de item de missão de trabalho com recurso de manutenção\", que continua no seletor — lá há beneficiário e há desembolso.",
        "quem_pede": "coordenacao",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Reforço do envelope de manutenção do projeto usando parte dos valores destinados a missões de trabalho do ano corrente ou saldo de missões do ano anterior",
        "quem": "Projeto de pesquisa (via coordenador/outorgado)",
        "valor": "não previsto na documentação (não há percentual fixado)",
        "prazo": "Ano corrente ou saldo do ano anterior do projeto",
        "docs": [
          "Consulta prévia e anuência formal da CAPES",
          "Comprovação de que a quantidade mínima de missões anuais já foi realizada",
          "Novo Plano de Aplicação justificado"
        ],
        "contas": [
          "Demonstrativo consolidado das transposições/remanejamentos efetuados (Portaria 37/2026, Art. 33, V)"
        ],
        "alerta": "CONDIÇÃO NÃO QUANTIFICADA: a norma condiciona à 'quantidade mínima de missões anuais definida no instrumento de seleção', mas o Edital 13/2025 NÃO define esse mínimo - não previsto na documentação. Confirmar com a CAPES antes de usar este mecanismo."
      },
      {
        "id": "mp_uso_de_saldo_remanescente_de_manutencao_de_ano_anterior",
        "item": "Uso de saldo remanescente de manutenção de ano anterior",
        "pedivel": false,
        "porque_nao": "Autorização de uso de saldo, e não a despesa. Autorizado o uso, o gasto entra pelo item dele.",
        "quem_pede": "coordenacao",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Ações diretamente pertinentes aos objetivos do projeto, com o saldo não gasto do ano anterior",
        "quem": "Projeto de pesquisa (via coordenador/outorgado)",
        "valor": "não previsto na documentação",
        "prazo": "Somente quando o repasse for feito pelo rito do AUXPE, mediante plano de trabalho atualizado e discriminação do uso na prestação de contas subsequente",
        "docs": [
          "Solicitação do coordenador com plano de trabalho atualizado"
        ],
        "contas": [
          "Discriminação do uso dos saldos na prestação de contas subsequente"
        ],
        "alerta": "CONFLITO DE VERSÃO - CUIDADO MÁXIMO: a Portaria 08/2018 admite uso de saldo do ano anterior, mas o FAQ Execução (03/08/2026, o mais NOVO) e o FAQ III (30/09/2025) dizem: 'O remanejamento de bolsas e custeio de um exercício financeiro para outro não é permitido.' Prevalece a orientação mais nova e e…"
      },
      {
        "id": "mp_nao_previsto_taxa_de_publicacao_de_artigo_apc_article",
        "item": "NÃO PREVISTO - Taxa de publicação de artigo (APC / article processing charge)",
        "quem_pede": "coordenacao",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "não previsto na documentação",
        "quem": "não previsto na documentação",
        "valor": "não previsto na documentação",
        "prazo": "não previsto na documentação",
        "docs": [],
        "contas": [],
        "alerta": "NÃO PREVISTO NA DOCUMENTAÇÃO - não pedir sem consulta formal prévia à CAPES (capesglobal.edu@capes.gov.br ou Linha Direta). O Manual AUXPE do Comitê Gestor autoriza 'revisão e publicação de anais' de evento da Rede, mas isso não é APC de artigo em periódico. Registrar a resposta da CAPES antes de e…"
      },
      {
        "id": "mp_nao_previsto_expressamente_manutencao_conserto_de_equipamento",
        "item": "NÃO PREVISTO EXPRESSAMENTE - Manutenção/conserto de equipamento",
        "quem_pede": "coordenacao",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "não previsto na documentação como item nominado; teria de ser enquadrado como serviço de terceiros PJ essencial à execução do projeto",
        "quem": "Empresa com CNPJ (se enquadrado como serviço de terceiros PJ)",
        "valor": "não previsto na documentação",
        "prazo": "Dentro da vigência do AUXPE",
        "docs": [],
        "contas": [],
        "alerta": "Zona cinzenta: não há vedação explícita nem autorização explícita. Como o Programa veda despesa de capital, o conserto não pode configurar melhoria/incorporação patrimonial. Exigir consulta prévia à CAPES e justificativa de essencialidade antes de aprovar o pedido."
      },
      {
        "id": "mp_material_de_consumo_do_projeto_de_pesquisa_em_cooperacao",
        "item": "Material de consumo do projeto de pesquisa em cooperação internacional",
        "quem_pede": "coordenacao",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Material necessário ao funcionamento do projeto.",
        "quem": "Coordenador do projeto (outorgado do AUXPE), para o funcionamento do projeto.",
        "valor": "Valores flexíveis. Referência sugerida: BRL 10.000,00 por ano por projeto de pesquisa em cooperação internacional — \"valores diferentes poderão ser apresentados\".",
        "prazo": "Uso dentro do ano originalmente previsto na proposta, mesmo quando o repasse vier em parcela única; prestação de contas parcial anual.",
        "docs": [
          "Plano de trabalho anual aprovado (a liberação de custeio se dá \"mediante solicitação do proponente, conforme aprovação do Plano de Trabalho Anual\")",
          "No mínimo 3 propostas de preços — Portaria 37/2026, art. 8º",
          "Justificativa expressa de fornecedor exclusivo, se dispensar as cotações"
        ],
        "contas": [
          "Nota fiscal/cupom fiscal em PDF, lançado no SIPREC",
          "Pesquisa de preço anexada ao lançamento",
          "Fatura do Cartão BB Pesquisa/CAPES no lugar do \"Extrato Bancário\""
        ],
        "alerta": "Saldo de ano anterior só pode ser usado com discriminação do uso na prestação de contas subsequente e mediante plano de trabalho atualizado — e o FAQ de Execução é taxativo: remanejamento de custeio de um exercício financeiro para outro NÃO é permitido (a exceção foi o remanejamento de 2026 para 20…",
        "pedivel": false,
        "porque_nao": "Mesma despesa do item \"Material de consumo\", que continua no seletor — é o material de custeio do projeto descrito com outras palavras. Peça por lá: o plano de trabalho anual, a fatura do Cartão BB e a regra de saldo de ano anterior já foram levadas para aquele item."
      },
      {
        "id": "mp_servico_de_terceiros_pessoa_juridica_manutencao_do_projeto",
        "item": "Serviço de terceiros — pessoa jurídica (manutenção do projeto)",
        "quem_pede": "coordenacao",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Pagamento a fornecedores de material ou serviço.",
        "quem": "Fornecedor de material ou serviço com CNPJ, contratado pelo coordenador do projeto.",
        "valor": "Dentro do teto de manutenção do projeto (referência: BRL 10.000,00/ano/projeto). Teto por contratação: não previsto na documentação.",
        "prazo": "Dentro da vigência do AUXPE; vedado executar despesa em data anterior ou posterior à vigência.",
        "docs": [
          "Plano de trabalho anual aprovado",
          "No mínimo 3 propostas de preços (Portaria 37/2026, art. 8º)",
          "Justificativa expressa de fornecedor exclusivo, se for o caso"
        ],
        "contas": [
          "NOTA FISCAL DETALHADA — a norma exige detalhamento, não basta nota genérica",
          "Lançamento no SIPREC com CNPJ do favorecido, nº do comprovante, data e valor",
          "Pesquisa de preço anexada"
        ],
        "alerta": "A Portaria 8/2018 exige nota fiscal DETALHADA para PJ. Nota com descrição genérica (\"serviços prestados\") é o motivo mais comum de diligência financeira. Vedado ainda contratar PJ ou PF para atividade que a própria instituição desenvolve com seu quadro de pessoal.",
        "pedivel": false,
        "porque_nao": "Mesma despesa do item \"Serviço de terceiros - pessoa jurídica (PJ)\", que continua no seletor. Peça por lá: a exigência de plano de trabalho anual aprovado e o aviso sobre nota fiscal com descrição genérica já foram levados para aquele item."
      },
      {
        "id": "mp_servico_de_terceiros_pessoa_fisica_manutencao_do_projeto",
        "item": "Serviço de terceiros — pessoa física (manutenção do projeto)",
        "quem_pede": "coordenacao",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Tarefa específica que contribua para os objetivos do projeto.",
        "quem": "Pessoa SEM vínculo com a instituição principal ou associada, com a Administração Pública ou com o Programa, para tarefa específica — e desde que aprovado pela CAPES.",
        "valor": "Dentro do teto de manutenção do projeto. Valor unitário: não previsto na documentação.",
        "prazo": "Dentro da vigência do AUXPE.",
        "docs": [
          "Aprovação prévia da CAPES (a norma condiciona: \"desde que aprovado pela Capes\")",
          "Declaração/comprovação de ausência de vínculo com a instituição principal ou associada, com a Administração Pública e com o Programa",
          "Verificação de parentesco até 3º grau com o coordenador/outorgado",
          "No mínimo 3 propostas de preços (Portaria 37/2026, art. 8º)"
        ],
        "contas": [
          "RECIBO em PDF lançado no SIPREC com CPF do favorecido",
          "Pesquisa de preço anexada",
          "Comprovação da tarefa entregue"
        ],
        "alerta": "Este item tem TRÊS filtros cumulativos que quase ninguém cumpre inteiro: sem vínculo com a instituição, sem vínculo com a Administração Pública, e com aprovação prévia da CAPES. Pagar bolsista ou servidor por 'serviço' aqui é irregularidade direta.",
        "pedivel": false,
        "porque_nao": "Mesma despesa do item \"Serviço de terceiros - pessoa física (PF)\", que continua no seletor. Peça por lá: a exigência de 3 propostas de preços, a pesquisa de preço na prestação de contas e o aviso de que bolsista também não pode receber já foram levados para aquele item."
      },
      {
        "id": "mp_assinatura_e_implementacao_do_auxpe_termo_de_outorga_pacote",
        "item": "Assinatura e implementação do AUXPE (Termo de Outorga) — pacote documental de abertura",
        "pedivel": false,
        "porque_nao": "Pacote documental de abertura do Termo de Outorga. É ato administrativo junto à CAPES: não há desembolso a autorizar aqui.",
        "quem_pede": "coordenacao",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Não é gasto: é o documento que habilita a gastar. Sem ele assinado e sem a ata, o recurso não flui.",
        "quem": "Outorgado pessoa física (coordenador de projeto / responsável pelo recurso), vinculado à instituição coordenadora ou associada.",
        "valor": "Não se aplica.",
        "prazo": "Início das atividades da Rede em até 60 (sessenta) dias da assinatura e envio do Termo de Outorga, comprovado pelo envio da cópia da ata da 1ª reunião do Comitê Gestor. Sem isso, a liberação dos recursos pode ser SUSPEN…",
        "docs": [
          "Termo de Outorga AUXPE assinado pelo outorgado (Anexo I da Portaria 37/2026)",
          "ATENÇÃO — versão nova: pela Portaria nº 148, de 02/04/2026, o Anexo I passou a exigir também a assinatura do DIRIGENTE MÁXIMO da instituição, da ÁREA FINALÍSTI…",
          "Termo de Aceite no SCBA para geração do Cartão BB Pesquisa/CAPES, com indicação de agência do Banco do Brasil e endereço de entrega",
          "Anuência formal da instituição coordenadora ou associada",
          "Cópia da ata da primeira reunião do Comitê Gestor",
          "Plano de trabalho (descrição qualitativa e quantitativa de objetivos, cronograma, orçamento, metas, indicadores e plano de aplicação)"
        ],
        "contas": [
          "Termo de Outorga arquivado; comprovantes guardados por 5 anos após a aprovação final das contas pelo TCU"
        ],
        "alerta": "MUDANÇA RECENTE: a Portaria 148/2026 (02/04/2026) alterou o Anexo I da Portaria 37/2026 para incluir três assinaturas institucionais além da do outorgado (dirigente máximo, área finalística e ordenador de despesa). Termo de Outorga no modelo antigo, só com a assinatura do pesquisador, está desatual…"
      },
      {
        "id": "mp_prestacao_de_contas_final_do_auxpe_no_siprec_pacote_documental",
        "item": "Prestação de contas final do AUXPE no SIPREC — pacote documental",
        "pedivel": false,
        "porque_nao": "Obrigação de prestar contas do que já foi gasto — e cada gasto entrou por um item próprio. Não é despesa nova.",
        "quem_pede": "coordenacao",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Não é gasto: é a obrigação de comprovar tudo o que foi gasto.",
        "quem": "Outorgado do AUXPE (responsabilidade EXCLUSIVA dele, inclusive pelos gastos de cartões adicionais).",
        "valor": "Não se aplica.",
        "prazo": "Até 60 (sessenta) dias após o encerramento da vigência OU após a conclusão da execução do objeto, o que ocorrer PRIMEIRO. Prorrogável UMA única vez, por igual período, a pedido feito ANTES do vencimento, exclusivamente…",
        "docs": [
          "Dados complementares do beneficiário preenchidos no SIPREC (e-mail, telefones, endereço) — sem isso o sistema NÃO deixa finalizar",
          "Para liberação de parcelas subsequentes: \"Extrato Bancário Parcial\" e \"Relatório de Execução\" referentes ao valor parcial recebido"
        ],
        "contas": [
          "Relatório de cumprimento do objeto: descrição das atividades, demonstração e comparativo das metas com os resultados, e justificativa das discrepâncias",
          "Declaração de que utilizou os recursos exclusivamente na execução do projeto",
          "Comprovante da devolução dos recursos não utilizados (GRU), quando houver",
          "Relação de bens adquiridos, desenvolvidos ou produzidos, quando houver",
          "Avaliação de resultados",
          "Demonstrativo consolidado das transposições, remanejamentos ou transferências de recursos, quando houver",
          "Lançamentos individuais com comprovante de despesa em PDF (nº do comprovante, documento do favorecido, data, valor, descrição)",
          "Documento de pesquisa de preço nos lançamentos que exigem"
        ],
        "alerta": "O QUE ACONTECE SE ESTOURAR: não enviar no prazo (ou não responder diligência) inscreve o auxílio AUTOMATICAMENTE em INADIMPLÊNCIA no SIPREC — o outorgado fica impedido de receber qualquer recurso da CAPES até regularizar, o processo vai para Cobrança Administrativa, fica BLOQUEADO para inserir docu…"
      },
      {
        "id": "mp_resposta_a_diligencia_no_siprec",
        "item": "Resposta a diligência no SIPREC",
        "pedivel": false,
        "porque_nao": "Ato processual dentro do SIPREC, com prazo de 30 dias. Não há dinheiro a liberar.",
        "quem_pede": "coordenacao",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Não é gasto: é a correção de inconsistência apontada pela CAPES.",
        "quem": "Outorgado do AUXPE.",
        "valor": "Não se aplica.",
        "prazo": "Até 30 (trinta) dias corridos, contados do recebimento da notificação eletrônica, prorrogável UMA vez por igual período, desde que solicitado pelo outorgado no SIPREC. A opção de prorrogar só fica disponível até o últim…",
        "docs": [
          "Solicitação de prorrogação no SIPREC dentro do prazo (uma única vez, e vale tanto para a PC quanto para a diligência)"
        ],
        "contas": [
          "Documentos técnicos/financeiros rejeitados, reenviados corrigidos (só os rejeitados aparecem na aba)",
          "Lançamento copiado do rejeitado, com o novo PDF de resposta anexado (procedimento recomendado)",
          "Quando a resposta for devolução de recurso: lançamento com \"Tipo de Despesa = Devolução\", indicação do \"Lançamento de Origem\" e comprovante de pagamento da GRU…"
        ],
        "alerta": "O prazo de prorrogação é UM SÓ por processo: se você já usou a prorrogação para enviar a prestação de contas, não terá outra para responder a diligência. Esgotado o prazo sem manifestação, a inadimplência é automática."
      },
      {
        "id": "mp_devolucao_de_saldo_remanescente_ou_de_recurso_glosado_gru",
        "item": "Devolução de saldo remanescente ou de recurso glosado (GRU)",
        "pedivel": false,
        "porque_nao": "Dinheiro VOLTANDO para a CAPES por GRU, não saindo da Rede.",
        "quem_pede": "coordenacao",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Recolhimento de saldo não aplicado, de recurso usado em desconformidade ou de valor glosado.",
        "quem": "CAPES / erário. Quem executa é o outorgado.",
        "valor": "Faixa operacional da GRU: até R$ 10.000,00 usa-se GRU Simples, emitida na página da CAPES e paga em terminal de autoatendimento; acima de R$ 10.000,00 é GRU Cobrança, solicitada à CAPES/DGES/CGOF/CCONT pelo e-mail ccon@capes.gov.br e paga no caixa do Banco do…",
        "prazo": "Rescisão do AUXPE: saldos devolvidos em até 30 (trinta) dias corridos, sob pena de cobrança administrativa. Perda de vínculo do outorgado com a instituição: devolução em até 15 (quinze) dias corridos do ato que gerou a…",
        "docs": [
          "Para GRU Cobrança acima de R$ 10 mil, informar à CAPES: nome completo, nome que consta no cartão, CPF, endereço completo com bairro e CEP, e o valor"
        ],
        "contas": [
          "Comprovante de pagamento da GRU anexado no SIPREC",
          "Lançamento da DEVOLUÇÃO cadastrado no SIPREC como um lançamento próprio (tipo de despesa \"Devolução\")",
          "Comprovante de cartão encerrado após a devolução"
        ],
        "alerta": "Depois do fim da vigência, a ÚNICA movimentação permitida no Cartão BB Pesquisa/CAPES é o pagamento da GRU de devolução de saldo. E o cartão só pode ser encerrado pela CAPES — o Banco do Brasil não cancela a pedido do pesquisador; peça por cgofi@capes.gov.br. A devolução não é 'devolver o dinheiro…"
      },
      {
        "id": "mp_uso_do_cartao_bb_pesquisa_capes_regras_operacionais_e",
        "item": "Uso do Cartão BB Pesquisa/CAPES — regras operacionais e comprovação",
        "pedivel": false,
        "porque_nao": "Regra de COMO se paga, não do que se paga. A despesa entra pelo item dela; o cartão é o meio.",
        "quem_pede": "coordenacao",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "É o ÚNICO meio de pagamento das despesas do AUXPE; opera exclusivamente na função crédito.",
        "quem": "Outorgado do AUXPE (e portadores de cartão adicional, quando admitido em regulamento/edital e após aprovação da CAPES).",
        "valor": "Limites operacionais: até 5 saques diários de R$ 1.000,00 cada, limitados a R$ 40.000,00/mês, só em terminais de autoatendimento do Banco do Brasil; boletos, títulos e GRU Simples até R$ 20.000,00/dia, limitado a R$ 120.000,00/mês, nos TAA; GRU Cobrança sem l…",
        "prazo": "Limite válido até o fim da vigência do projeto. Contestação de transação não reconhecida: até 90 (noventa) dias corridos contados da data da transação — passou disso, não há estorno e o prejuízo é do usuário.",
        "docs": [
          "Solicitação prévia de habilitação para uso no exterior, por e-mail a cgofi@capes.gov.br, indicando o prazo necessário",
          "Solicitação formal de cartão adicional pelo próprio outorgado, quando previsto no regulamento/edital e aprovado pela CAPES"
        ],
        "contas": [
          "Faturas do cartão inseridas no SIPREC no lugar do \"Extrato Bancário\"",
          "Comprovante de cartão encerrado no lugar do \"Comprovante de Encerramento da Conta Pesquisador\"",
          "Comprovante de despesa individual para cada transação, mesmo as feitas por cartão adicional",
          "Comprovante da conversão cambial quando a despesa for em moeda estrangeira (taxa de venda do dólar turismo do dia do pagamento, divulgada pelo BB)"
        ],
        "alerta": "Pontos que viram glosa: (1) é VEDADA transferência para conta do MESMO titular — o outorgado não pode se autotransferir; (2) o outorgado responde EXCLUSIVAMENTE também pelos gastos dos cartões adicionais; (3) saques só em TAA do Banco do Brasil, nunca Banco 24 Horas, e a norma manda priorizar pagam…"
      },
      {
        "id": "mp_alteracao_de_vigencia_remanejamento_entre_naturezas_de_despesa",
        "item": "Alteração de vigência, remanejamento entre naturezas de despesa e substituição de outorgado",
        "pedivel": false,
        "porque_nao": "Alteração do instrumento junto à CAPES. Autorizada, a despesa continua entrando pelo item que a descreve.",
        "quem_pede": "coordenacao",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Não é gasto: são os atos que mantêm a execução regular.",
        "quem": "Outorgado / instituição coordenadora ou associada.",
        "valor": "Remanejamento entre grupos de natureza de despesa até 20% do valor total do projeto dispensa anuência prévia da CAPES (basta comunicar); acima de 20%, depende de anuência prévia e expressa.",
        "prazo": "Aditivo: proposta apresentada por aceite expresso nos sistemas da CAPES em até 30 (trinta) dias corridos ANTES do término da vigência. Falecimento, incapacidade, afastamento definitivo ou perda de vínculo: a instituição…",
        "docs": [
          "Aceite expresso nos sistemas eletrônicos da CAPES (ou, excepcionalmente, ofício datado e assinado digitalmente pelo outorgado)",
          "Justificativa do caráter excepcional da alteração",
          "Novo Plano de Aplicação justificado, sempre que houver remanejamento entre grupos de despesa de custeio e de capital",
          "Para substituição de outorgado: assinatura de NOVO Termo de Outorga pelo substituto, comprometendo-se com todas as condições e prazos do termo original"
        ],
        "contas": [
          "Demonstrativo consolidado das transposições, remanejamentos ou transferências de recursos, na prestação de contas"
        ],
        "alerta": "É VEDADO termo aditivo que descaracterize o objeto pactuado. E, ocorrida a morte/incapacidade/afastamento/perda de vínculo, é VEDADA a realização de qualquer despesa — o cartão é bloqueado. Na substituição, não há transferência de recursos cujos pagamentos tenham sido feitos em ano fiscal anterior."
      }
    ],
    "bolsas": [
      {
        "id": "bo_doutorado_sanduiche_no_brasil",
        "item": "Doutorado Sanduíche no Brasil",
        "quem_pede": "todos",
        "calculo": "bolsa_brasil",
        "tabela_meses": {
          "6": 28250,
          "7": 31750,
          "8": 35250,
          "9": 38750,
          "10": 42250
        },
        "mensalidade_usd": 0,
        "paga": "Pacote fechado por beneficiário: mensalidade + auxílio deslocamento + auxílio instalação + seguro-saúde. Pago diretamente pela CAPES.",
        "quem": "Pós-graduando de doutorado ESTRANGEIRO, regularmente matriculado em curso de doutorado no exterior e vinculado a IES estrangeira, residente no exterior, para realizar estágio de doutorado em PPG brasileiro.",
        "valor": "Tabela literal (BRL, por beneficiário): 6 meses R$ 28.250,00; 7 R$ 31.750,00; 8 R$ 35.250,00; 9 R$ 38.750,00; 10 R$ 42.250,00. Mínimo R$ 28.250,00, máximo R$ 42.250,00. Não existem linhas de 11 e 12 meses.",
        "prazo": "Vigência mínima de 6 meses e máxima de 10 meses, dentro da duração da Rede. NÃO é renovável (diferente de Jovem Talento e Pós-doutorado). Interstício: ter permanecido no país de origem/residência por pelo menos 2 anos a…",
        "docs": [
          "Comprovante de matrícula regular em curso de doutorado no exterior",
          "Cadastro de Pessoa Física (CPF)",
          "Comprovação de residência no exterior",
          "Comprovação de nacionalidade estrangeira (passaporte) e declaração de não possuir nacionalidade brasileira, dupla nacionalidade brasileira nem direito a nacion…",
          "Declaração de não ser portador de autorização de residência permanente para o Brasil",
          "Comprovante de conclusão de curso equiparável, no sistema brasileiro, a graduação",
          "Identificador ORCID (cadastro em https://orcid.org) informado no formulário de inscrição da CAPES",
          "Declaração de não estar em inadimplência junto à CAPES nem inscrito em cadastros de inadimplentes da Administração Pública Federal",
          "Declaração de não estar realizando no Brasil curso no mesmo nível pretendido",
          "Comprovação do interstício de 2 anos, quando aplicável"
        ],
        "contas": [
          "Termo de Outorga Anexo XII assinado e enviado à CAPES",
          "Comprovante de compra e cópia da apólice do seguro-saúde em até 30 dias da chegada ao Brasil",
          "Visto adequado para todo o período",
          "Autorização prévia da CAPES (mínimo 30 dias) para viagens durante a vigência",
          "Citação da CAPES / Financing Code 001",
          "Retorno ao país de origem em até 60 dias após o término da bolsa",
          "Comprovante de seguro-saúde válido por todo o período no Brasil",
          "Relatório de atividades conforme o instrumento de seleção"
        ],
        "alerta": "É A ÚNICA modalidade do Anexo VII fechada a brasileiros — PVB, Jovem Talento e Pós-doutorado aceitam 'brasileiros ou estrangeiros' residentes no exterior, esta não. Um brasileiro (ou filho de brasileiro com direito a nacionalidade) indicado aqui é indeferimento certo. Também é a única sem renovação… […] É a modalidade com a lista de inelegibilidade mais longa do Programa — 17 requisitos, incluindo o ORCID obrigatório e o interstício de 2 anos para egressos de PEC-G/PEC-PG. Checar item a item ANTES de indicar; indicação recusada por inelegibilidade consome cota."
      },
      {
        "id": "bo_professor_visitante_senior_no_exterior",
        "item": "Professor Visitante Sênior (no exterior)",
        "quem_pede": "todos",
        "calculo": "bolsa_exterior",
        "mensalidade_usd": 2300,
        "paga": "Mensalidade + Auxílio Instalação + Auxílio Deslocamento + Auxílio Seguro-Saúde + Adicional Localidade quando couber. A Capes NÃO paga taxas acadêmicas e administrativas nesta modalidade.",
        "quem": "Professor(a) ou pesquisador(a) com vínculo empregatício em Instituição de Educação Superior, instituto ou centro de pesquisa do Brasil, com título de doutor obtido há MAIS de dez anos contados da data de inscrição, com…",
        "valor": "Mensalidade US$ 2.300,00/mês (Portaria 1/2020, Anexo I, Tab.1). Outras moedas: € 2.300 / £ 1.900 / CAN 3.060 / A$ 3.420 / ¥ 311.300 / SEK 20.780 / DKK 17.160 / NOK 18.670 / CHF 2.810. Teto orçamentário por bolsa (Anexo VI, R$ 6,59/US$): 2 meses = US$ 8.900,00…",
        "prazo": "Mínimo 2 meses, máximo 10 meses. Interstício de entrada: não ter realizado estudos no exterior da mesma natureza ou modalidade nos últimos 24 meses.",
        "docs": [
          "Diploma de Doutorado com data de titulação (para comprovar mais de dez anos de doutoramento na data da inscrição)",
          "Comprovante de vínculo empregatício em instituição brasileira de educação ou pesquisa",
          "Comprovante de residência no Brasil",
          "Carta-convite ou aceite da instituição de destino no exterior",
          "Autorização de afastamento do órgão/instituição de vínculo, com publicação no Diário Oficial quando servidor público, constando o apoio da CAPES",
          "Declaração de não realização de estudos no exterior da mesma natureza/modalidade nos últimos 24 meses",
          "Termo de Outorga e Aceite de Bolsa no Exterior (Anexo XI) datado e assinado",
          "Comprovante de nacionalidade brasileira ou visto permanente"
        ],
        "contas": [
          "Comprovação de chegada em até 30 dias: passaporte com carimbo de entrada, comprovantes de embarque, bilhete eletrônico, carta da instituição atestando início d…",
          "Comprovante de aquisição e cópia da apólice do seguro-saúde em até 30 dias da chegada",
          "Prestação de contas de retorno em até 60 dias improrrogáveis",
          "Relatórios periódicos do período de interstício",
          "RETORNO: comprovante de retorno, relatório final de atividades, atualização de contatos, certidão de movimentos migratórios",
          "RETORNO — específico: parecer do colaborador estrangeiro"
        ],
        "alerta": "Professor Visitante Sênior e Júnior são tipologias INDEPENDENTES: não é permitido remanejamento nem intercâmbio de uma para a outra, porque o tempo de doutorado exigido é diferente. Errar a tipologia na indicação não é corrigível por transformação. Pró-reitor(a) não pode ser bolsista enquanto no ca… […] O corte é a DATA DA INSCRIÇÃO, não a data do início da bolsa: candidato com 9 anos e 11 meses de doutorado na inscrição é Júnior, e não pode ser transformado em Sênior depois. Docentes aposentados NÃO são elegíveis a bolsa de estudos (só a missão de trabalho, com afastamento formal comprovado)."
      },
      {
        "id": "bo_professor_visitante_junior_no_exterior",
        "item": "Professor Visitante Júnior (no exterior)",
        "quem_pede": "todos",
        "calculo": "bolsa_exterior",
        "mensalidade_usd": 2100,
        "paga": "Mensalidade + Auxílio Instalação + Auxílio Deslocamento + Auxílio Seguro-Saúde + Adicional Localidade quando couber. A Capes NÃO paga taxas acadêmicas e administrativas nesta modalidade.",
        "quem": "Professor(a) ou pesquisador(a) com vínculo empregatício em Instituição de Educação Superior, instituto ou centro de pesquisa do Brasil, com título de doutor obtido há NO MÁXIMO dez anos contados da data de inscrição, co…",
        "valor": "Mensalidade US$ 2.100,00/mês (Portaria 1/2020, Anexo I, Tab.1). Outras moedas: € 2.100 / £ 1.700 / CAN 2.660 / A$ 3.000 / ¥ 270.700 / SEK 18.980 / DKK 15.670 / NOK 17.050 / CHF 2.570. Teto orçamentário por bolsa (Anexo VI, R$ 6,59/US$): 2 meses = US$ 8.300,00…",
        "prazo": "Mínimo 2 meses, máximo 10 meses. Interstício de entrada: não ter realizado estudos no exterior da mesma natureza ou modalidade nos últimos 24 meses.",
        "docs": [
          "Diploma de Doutorado com data de titulação (para comprovar até dez anos de doutoramento na data da inscrição)",
          "Comprovante de vínculo empregatício em instituição brasileira de educação ou pesquisa",
          "Comprovante de residência no Brasil",
          "Carta-convite ou aceite da instituição de destino no exterior",
          "Autorização de afastamento do órgão/instituição de vínculo, com publicação no Diário Oficial quando servidor público, constando o apoio da CAPES",
          "Declaração de não realização de estudos no exterior da mesma natureza/modalidade nos últimos 24 meses",
          "Termo de Outorga e Aceite de Bolsa no Exterior (Anexo XI) datado e assinado",
          "Comprovante de nacionalidade brasileira ou de visto permanente no Brasil",
          "Edital interno de seleção da Rede, com critérios de mérito e direito a recurso"
        ],
        "contas": [
          "Comprovação de chegada em até 30 dias: passaporte com carimbo de entrada, comprovantes de embarque, bilhete eletrônico, carta da instituição atestando início d…",
          "Comprovante de aquisição e cópia da apólice do seguro-saúde em até 30 dias da chegada",
          "Prestação de contas de retorno em até 60 dias improrrogáveis",
          "Relatórios periódicos do período de interstício",
          "RETORNO: comprovante de retorno (cartão de embarque ou declaração da aérea + bilhete eletrônico), relatório final de atividades, atualização de contatos no Bra…",
          "RETORNO — específico: PARECER DO COLABORADOR ESTRANGEIRO"
        ],
        "alerta": "O corte é a DATA DA INSCRIÇÃO, não a data da viagem: candidato com 10 anos e 1 mês de titulação na inscrição deixa de ser Júnior. Tipologia Júnior e Sênior são independentes — não é permitido remanejamento nem intercâmbio de uma para a outra. Pró-reitor(a) não pode ser bolsista enquanto no cargo; a… […] Declaração de fluência linguística NÃO está listada nos requisitos de PV Júnior no Guia de Bolsas — é exigida para Doutorado Sanduíche e para Capacitação. Exigir a mais não é erro grave; exigir a menos onde é obrigatória, sim. Outro alerta: Júnior e Sênior são tipologias INDEPENDENTES, sem remaneja…"
      },
      {
        "id": "bo_capacitacao_de_curta_duracao_no_exterior",
        "item": "Capacitação de curta duração (no exterior)",
        "quem_pede": "coordenacao",
        "calculo": "bolsa_exterior",
        "mensalidade_usd": 1300,
        "paga": "½ Mensalidade (até 15 dias) ou Mensalidade integral (acima de 15 dias) + Auxílio Instalação + Auxílio Deslocamento + Auxílio Seguro-Saúde + Adicional Localidade quando couber.",
        "quem": "Técnicos com vínculo empregatício OU pós-graduandos vinculados aos PPGs das instituições participantes da proposta. Pós-graduandos = discentes regularmente matriculados em PPG stricto sensu de MESTRADO OU DOUTORADO rela…",
        "valor": "Mensalidade US$ 1.300,00/mês (Portaria 1/2020, Anexo I, Tab.1 — mesmo grupo do Doutorado Sanduíche). Outras moedas: € 1.300 / £ 1.300 / CAN 1.470 / A$ 1.650 / ¥ 148.890 / SEK 11.750 / DKK 9.700 / NOK 10.550 / CHF 1.590. Meia mensalidade para estadas de até 15…",
        "prazo": "Mínimo 15 dias, máximo 3 meses. Interstício de entrada: não ter realizado estudos no Brasil ou no exterior financiados pela Capes, da mesma modalidade, nos últimos 24 meses.",
        "docs": [
          "Comprovante do aperfeiçoamento a ser realizado no exterior (carta de aceite, convite, inscrição no treinamento ou equivalente)",
          "Declaração de reconhecimento de fluência linguística assinada pelo(a) superior imediato ou supervisor(a) no exterior (modelo Anexo III do Guia), em papel timbr…",
          "Comprovante de vínculo empregatício (técnicos) ou de matrícula em PPG stricto sensu de mestrado ou doutorado da Rede (pós-graduandos)",
          "Declaração de não realização de estudos financiados pela Capes na mesma modalidade nos últimos 24 meses",
          "Termo de Outorga e Aceite de Bolsa no Exterior (Anexo XI) datado e assinado",
          "Comprovante de nacionalidade brasileira ou visto permanente"
        ],
        "contas": [
          "Comprovação de chegada em até 30 dias: passaporte com carimbo de entrada, comprovantes de embarque, bilhete eletrônico, documento da instituição atestando iníc…",
          "Comprovante de aquisição e cópia da apólice do seguro-saúde em até 30 dias da chegada",
          "Prestação de contas de retorno em até 60 dias improrrogáveis",
          "Certificado ou comprovante de conclusão do aperfeiçoamento realizado",
          "RETORNO: comprovante de retorno, relatório final de atividades, atualização de contatos, certidão de movimentos migratórios"
        ],
        "alerta": "ATENÇÃO À VERSÃO: a definição de pós-graduando foi ampliada pela alteração do Anexo I publicada em 27/07/2026 — passou de \"PPG de doutorado\" para \"mestrado ou doutorado\". Mestrandos que eram inelegíveis passaram a ser elegíveis; usar a redação original barra candidato legítimo. Mesmo em estada de 1… […] Capacitação LINGUÍSTICA está EXPRESSAMENTE fora: a definição do Anexo I do Edital exclui capacitação linguística, e as despesas com cursos de idiomas e atividades correlatas são vedação expressa do custeio. Aqui é UMA declaração de fluência (Anexo III), não duas."
      },
      {
        "id": "bo_taxas_academicas_e_administrativas_tuition_fees_e_bench_fees",
        "item": "Taxas acadêmicas e administrativas (tuition/fees e bench fees) — VEDADO",
        "pedivel": false,
        "porque_nao": "VEDADO pelo edital — nem com recurso de custeio, nem com bolsa. Está na lista do que esta rubrica não paga.",
        "quem_pede": "todos",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Nada. O Edital veda expressamente pagamento de taxas administrativas e acadêmicas (tuition and fees) ou taxas de bancada (bench fees) às instituições parceiras estrangeiras.",
        "quem": "Nenhum. Nenhuma das quatro modalidades no exterior do CAPES-Global.edu tem taxas acadêmicas cobertas.",
        "valor": "NÃO PREVISTO — vedado. A Portaria 1/2020 (art. 3º, VII) e a Portaria 289/2018 (art. 30) admitem taxas apenas \"quando previsto em instrumento de seleção\", e o instrumento de seleção aqui — o Edital 13/2025 — as veda no item 13.5.IV.",
        "prazo": "Não aplicável.",
        "docs": [],
        "contas": [],
        "alerta": "Vedação em três camadas, sem brecha: (1) Edital 13/2025, item 13.5.IV veda tuition/fees e bench fees; (2) para Doutorado Sanduíche, a instituição receptora DEVE isentar o doutorando de taxas acadêmicas e de bancada, e a CAPES não se responsabiliza por elas; (3) para Professor Visitante, a CAPES não…"
      },
      {
        "id": "bo_professor_visitante_no_brasil_pvb_vigencia_0_5_ate_15_dias",
        "item": "Professor Visitante no Brasil (PVB) — vigência 0,5 (até 15 dias)",
        "quem_pede": "todos",
        "calculo": "bolsa_brasil",
        "tabela_meses": {
          "0.5": 14650
        },
        "mensalidade_usd": 0,
        "paga": "Pacote fechado por beneficiário, para cálculo do orçamento: ½ mensalidade + auxílio deslocamento + auxílio instalação + seguro-saúde. Pagamento feito DIRETAMENTE pela CAPES ao bolsista, não pela Rede.",
        "quem": "Docente ou pesquisador doutor RESIDENTE NO EXTERIOR e vinculado a instituição no exterior, com reconhecida trajetória acadêmica, indicado pela Rede. Pode ser brasileiro ou estrangeiro — o Anexo VII não exige nacionalida…",
        "valor": "R$ 14.650,00 (valor único da linha 0,5). Não há valor menor previsto.",
        "prazo": "Estadias de até 15 dias, inclusive. A vinda é indicada no sistema da CAPES no momento da indicação da bolsa. Indicação de bolsistas: janela de 1 a 31 de outubro (cotas 2027: 1 a 30 de outubro de 2026). Início da bolsa d…",
        "docs": [
          "Comprovante de título de doutor ou equivalente",
          "Comprovação de residência no exterior",
          "Currículo/comprovação de reconhecida competência como pesquisador na área",
          "Comprovação de produção acadêmica relevante, principalmente dos últimos 5 anos",
          "Indicação pela Rede no SCBA (Sistema de Controle de Bolsas e Auxílios)",
          "Resultado do processo seletivo interno da Rede (edital com ampla divulgação, critérios de mérito e direito a recurso — item 16.1 do Edital)"
        ],
        "contas": [
          "Termo de Outorga e Aceite de Bolsa para Estrangeiro no Brasil (Anexo XII) datado e assinado, enviado à CAPES",
          "Comprovante de compra e cópia da apólice do seguro-saúde, em até 30 dias da chegada ao Brasil, sob pena de suspensão dos pagamentos",
          "Visto de entrada no Brasil na categoria correspondente às atividades e com validade compatível com o período de permanência",
          "Citação da CAPES nas publicações: 'The present work was carried out with the support of Coordenação de Aperfeiçoamento de Pessoal de Nível Superior - CAPES - B…"
        ],
        "alerta": "ARMADILHA DE NOME: a linha do Anexo VII se chama só 'Professor Visitante', mas é o 'Professor Visitante no Brasil' do item 13.4-I do Edital — NÃO é o Professor Visitante Sênior/Júnior do Anexo VI (esses são brasileiros indo ao exterior). O Guia de Bolsas v2 (Maio/2026) fixa duração mínima de 15 dia…"
      },
      {
        "id": "bo_professor_visitante_no_brasil_pvb_vigencia_de_1_a_12_meses",
        "item": "Professor Visitante no Brasil (PVB) — vigência de 1 a 12 meses",
        "quem_pede": "coordenacao",
        "calculo": "bolsa_brasil",
        "tabela_meses": {
          "1": 21650,
          "2": 36050,
          "3": 50450,
          "4": 64850,
          "5": 79250,
          "6": 93650,
          "7": 108050,
          "8": 122450,
          "9": 136850,
          "10": 151250,
          "11": 170700,
          "12": 185100
        },
        "mensalidade_usd": 0,
        "paga": "Pacote fechado por beneficiário: mensalidade + auxílio deslocamento + auxílio instalação + seguro-saúde, conforme meses de vigência. Pago diretamente pela CAPES.",
        "quem": "Docente ou pesquisador doutor residente no exterior e vinculado a instituição no exterior, com reconhecida trajetória acadêmica. Vedado a pró-reitor(a) em exercício, a coordenador(a) de projeto e a seu cônjuge/dependent…",
        "valor": "Tabela literal (BRL, por beneficiário): 1 mês R$ 21.650,00; 2 R$ 36.050,00; 3 R$ 50.450,00; 4 R$ 64.850,00; 5 R$ 79.250,00; 6 R$ 93.650,00; 7 R$ 108.050,00; 8 R$ 122.450,00; 9 R$ 136.850,00; 10 R$ 151.250,00; 11 R$ 170.700,00; 12 R$ 185.100,00. Mínimo R$ 21.6…",
        "prazo": "Vigência de até 12 meses, podendo ser fracionada em até três períodos de estadia no país ao longo de um ano. Indicação no SCBA em abril e outubro de cada ano; início da bolsa destino Brasil em março–junho ou julho–novem…",
        "docs": [
          "Comprovante de título de doutor ou equivalente",
          "Comprovação de residência no exterior",
          "Comprovação de reconhecida competência como pesquisador na área de atuação",
          "Comprovação de produção acadêmica relevante, principalmente dos últimos 5 anos",
          "Indicação da IES brasileira no sistema da CAPES informando os até 3 períodos de vinda",
          "Registro da bolsa (modalidade, duração e quantidade) na aba Modalidades de Bolsa da plataforma CAPES-Global.edu"
        ],
        "contas": [
          "Termo de Outorga Anexo XII assinado e devolvido à CAPES",
          "Apólice e comprovante de compra do seguro-saúde em até 30 dias da chegada ao Brasil",
          "Visto compatível com todo o período de permanência (a CAPES trata isso como requisito de prestação de contas)",
          "Autorização prévia da CAPES, com pelo menos 30 dias de antecedência, para qualquer viagem durante a vigência",
          "Citação da CAPES / Financing Code 001 em toda produção resultante",
          "Comprovação de permanência efetiva no Brasil no período das parcelas",
          "Comprovante de contratação de seguro-saúde válido para TODO o período de permanência no Brasil"
        ],
        "alerta": "NÃO INTERPOLE a tabela: a linha de 11 meses (R$ 170.700,00) sobe R$ 19.450,00 sobre a de 10 meses, enquanto os demais degraus sobem R$ 14.400,00 — isso porque acima de 10 meses entra uma segunda parcela de auxílio deslocamento (Portaria nº 1/2020, art. 3º, II, 'b'). Calcular por regra de três produ… […] Este é o valor de PAGAMENTO ao bolsista; o valor de ORÇAMENTO é o da linha do Anexo VII, que embute mensalidade + seguro-saúde + deslocamento + instalação. Os dois não batem e não devem ser somados. A Portaria 1/2020 também lista 'Professor Convidado R$ 24.000,00' — essa modalidade NÃO existe no An… […] DOIS RISCOS DE DEVOLUÇÃO: (1) o recebimento do auxílio seguro-saúde obriga a contratar o seguro por todo o período no Brasil — o descumprimento \"poderá acarretar a devolução integral do valor recebido a esse título\"; (2) o visto é responsabilidade do próprio professor estrangeiro, e sem ele a prest…"
      },
      {
        "id": "bo_professor_visitante_no_brasil_fracionamento_em_ate_3_periodos",
        "item": "Professor Visitante no Brasil — fracionamento em até 3 períodos de estadia",
        "pedivel": false,
        "porque_nao": "O próprio item diz: \"Não é um item adicional: é a regra de como o pacote é pago quando fracionado\", e não há valor próprio. O pedido é o do Professor Visitante no Brasil.",
        "quem_pede": "todos",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Não é um item adicional: é a regra de como o pacote é pago quando fracionado. O bolsista terá direito a APENAS UM auxílio deslocamento e UM auxílio instalação no total, e as mensalidades só correm durante os períodos de…",
        "quem": "Mesmo bolsista PVB, quando a permanência no Brasil for dividida ao longo de um ano.",
        "valor": "Não há valor próprio — o teto continua sendo o da linha do Anexo VII correspondente ao total de meses de permanência efetiva.",
        "prazo": "Até 3 períodos de estadia dentro de 1 (um) ano. A IES brasileira indica os até 3 períodos no momento da indicação da bolsa no sistema da CAPES — depois disso, alterar exige autorização expressa da CAPES (aditivo ao Term…",
        "docs": [
          "Indicação dos até 3 períodos no sistema da CAPES no ato da indicação do bolsista",
          "Plano de atividades compatível com a fragmentação"
        ],
        "contas": [
          "Comprovação das datas de efetiva permanência no Brasil em cada período",
          "Aditivo ao Termo de Outorga (Anexo XII) para qualquer alteração de período"
        ],
        "alerta": "Erro clássico de orçamento: somar deslocamento e instalação por período. São pagos UMA vez só, mesmo com 3 idas e voltas. Quem orçar 3 passagens está pedindo o que a norma não paga."
      },
      {
        "id": "bo_jovem_talento_com_experiencia_no_exterior",
        "item": "Jovem Talento com experiência no exterior",
        "quem_pede": "todos",
        "calculo": "bolsa_brasil",
        "tabela_meses": {
          "6": 57650,
          "7": 66050,
          "8": 74450,
          "9": 82850,
          "10": 91250,
          "11": 104700,
          "12": 113100
        },
        "mensalidade_usd": 0,
        "paga": "Pacote fechado por beneficiário: mensalidade + auxílio deslocamento + auxílio instalação + seguro-saúde. Pago diretamente pela CAPES.",
        "quem": "Jovem pesquisador doutor RESIDENTE NO EXTERIOR, brasileiro ou estrangeiro, com produção científica internacional relevante, para atividades no Brasil. […] Jovem pesquisador brasileiro ou estrangeiro RESIDENTE NO EXTERIOR, com mestrado ou doutorado plenos, ou mestrado/doutorado sanduíche superior a doze meses, e destacada produção científica ou tecnológica.",
        "valor": "Tabela literal (BRL, por beneficiário): 6 meses R$ 57.650,00; 7 R$ 66.050,00; 8 R$ 74.450,00; 9 R$ 82.850,00; 10 R$ 91.250,00; 11 R$ 104.700,00; 12 R$ 113.100,00. Mínimo R$ 57.650,00, máximo R$ 113.100,00 por concessão anual.",
        "prazo": "Vigência mínima de 6 meses e máxima de 12 meses, renováveis até o máximo de 36 meses, dentro da vigência das atividades da Rede. Não há linha na tabela para menos de 6 meses — 6 é piso absoluto. Indicação no SCBA em abr…",
        "docs": [
          "Comprovação de mestrado ou doutorado pleno, OU mestrado/doutorado sanduíche superior a doze meses",
          "Comprovação de residência no exterior",
          "Cadastro de Pessoa Física (CPF) brasileiro",
          "Comprovação de reconhecida competência como pesquisador na sua área de atuação",
          "Indicação pela Rede no SCBA, com resultado do processo seletivo interno"
        ],
        "contas": [
          "Termo de Outorga Anexo XII assinado e enviado à CAPES",
          "Comprovante de compra e cópia da apólice do seguro-saúde em até 30 dias da chegada ao Brasil",
          "Visto compatível com o período de permanência",
          "Citação da CAPES / Financing Code 001",
          "Devolução de benefícios pagos e não utilizados em caso de conclusão antecipada",
          "Comprovação de permanência e de desempenho acadêmico satisfatório, conforme critérios do instrumento de seleção",
          "Comprovante de contratação de seguro-saúde válido para todo o período no Brasil (quando estrangeiro, sob pena de devolução integral do auxílio)",
          "Relatório de atividades conforme regras da CAPES e do instrumento de seleção",
          "Visto compatível com as atividades e com o período de permanência, quando estrangeiro"
        ],
        "alerta": "O CPF é exigência de INSCRIÇÃO, não de chegada: o candidato residente no exterior precisa já ter CPF ao ser indicado. Sem CPF a indicação não passa no SCBA. A renovação até 36 meses NÃO é automática nem cabe no mesmo orçamento — cada renovação consome nova cota do exercício seguinte. Igual ao PVB,… […] A Portaria nº 1/2020 é de 2020 e não foi reajustada para esta modalidade nos documentos disponíveis. Se a CAPES publicar reajuste, o valor de pagamento muda, mas o valor de ORÇAMENTO da proposta continua sendo o do Anexo VII (congelado no Edital). Não corrija a tabela do Anexo VII por conta própria. […] O CPF é requisito de INSCRIÇÃO, não de chegada — sem CPF não se indica o candidato, e obter CPF de quem mora fora leva tempo; comece cedo. A renovação até 36 meses tem de caber dentro da vigência das atividades da Rede: bolsa iniciada tarde não se estica além do Programa."
      },
      {
        "id": "bo_pos_doutorado_com_experiencia_no_exterior",
        "item": "Pós-doutorado com experiência no exterior",
        "quem_pede": "todos",
        "calculo": "bolsa_brasil",
        "tabela_meses": {
          "6": 40850,
          "7": 46450,
          "8": 52050,
          "9": 57650,
          "10": 63250,
          "11": 73900,
          "12": 79500
        },
        "mensalidade_usd": 0,
        "paga": "Pacote fechado por beneficiário: mensalidade + auxílio deslocamento + auxílio instalação + seguro-saúde. Pago diretamente pela CAPES.",
        "quem": "Pesquisador ou docente, brasileiro ou estrangeiro, RESIDENTE NO EXTERIOR, com relevante experiência acadêmico-científica no exterior (doutorado pleno ou pós-doutorado por no mínimo doze meses), para realizar atividades…",
        "valor": "Tabela literal (BRL, por beneficiário): 6 meses R$ 40.850,00; 7 R$ 46.450,00; 8 R$ 52.050,00; 9 R$ 57.650,00; 10 R$ 63.250,00; 11 R$ 73.900,00; 12 R$ 79.500,00. Mínimo R$ 40.850,00, máximo R$ 79.500,00 por concessão anual.",
        "prazo": "Vigência mínima de 6 meses e máxima de 12 meses, renováveis até o máximo de 36 meses, dentro da vigência da Rede. Indicação no SCBA em abril e outubro; início destino Brasil em março–junho ou julho–novembro.",
        "docs": [
          "Comprovação de residência no exterior",
          "Cadastro de Pessoa Física (CPF)",
          "Comprovação de Doutorado Pleno OU de Pós-Doutorado por no mínimo doze meses no exterior",
          "Indicação pela Rede no SCBA, com resultado do processo seletivo interno",
          "Termo de Outorga e Aceite de Bolsa (Anexo XI ou XII, conforme o caso)"
        ],
        "contas": [
          "Termo de Outorga Anexo XII assinado e enviado à CAPES",
          "Comprovante e apólice do seguro-saúde em até 30 dias da chegada",
          "Visto compatível com o período de permanência",
          "Autorização prévia da CAPES (mínimo 30 dias) para viagens durante a vigência",
          "Citação da CAPES / Financing Code 001",
          "Comprovação de permanência e das atividades de pesquisa/docência realizadas",
          "Seguro-saúde válido por todo o período de permanência no Brasil (estrangeiros)",
          "Parecer do colaborador estrangeiro, quando a concessão seguir o rito de bolsa no exterior da Portaria 289/2018",
          "Relatório de atividades conforme o instrumento de seleção"
        ],
        "alerta": "ATENÇÃO À CONTRADIÇÃO NO PRÓPRIO GUIA v2: o texto descritivo diz 'com vigência mínima de 6 meses e máxima de 36 meses', mas a linha 'Duração' logo abaixo diz 'Mínimo de 6 meses e máximo de 12 meses, renováveis até o máximo de 36 meses'. Vale a segunda, que é a redação do Edital (13.4-III) e a única… […] NÃO use R$ 4.100,00 em nenhum documento de pedido ou prestação de contas: o próprio Anexo VII avisa que pós-doutorado segue a Portaria 33/2023, que não está no acervo. Antes de preencher qualquer campo com valor mensal de pós-doutorado, obter a Portaria 33/2023 junto à CAPES. Para orçar, use exclus… […] Há um descompasso no próprio Guia: o texto corrido do item 1.2 fala em \"vigência mínima de 6 meses e máxima de 36 meses\", enquanto o campo Duração logo abaixo fixa \"Mínimo de 6 meses e máximo de 12 meses, renováveis até o máximo de 36 meses\". Use a redação da Duração (12 meses renováveis até 36) e…"
      },
      {
        "id": "bo_mensalidade_professor_visitante_bolsa_no_pais",
        "item": "Mensalidade — Professor Visitante (bolsa no país)",
        "quem_pede": "todos",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Parcela mensal de manutenção do bolsista no Brasil, componente do pacote do Anexo VII.",
        "quem": "Bolsista Professor Visitante no Brasil.",
        "valor": "R$ 14.000,00 por mês (Portaria nº 1/2020, Anexo I, Tabela 2 — Bolsas no País). Metade (½ mensalidade) para estadias de até 15 dias.",
        "prazo": "Paga apenas durante os períodos de efetiva permanência no Brasil; até 12 meses.",
        "docs": [
          "Não se pede isoladamente — é componente do pacote da modalidade, e o pedido à CAPES é feito pela linha do Anexo VII"
        ],
        "contas": [
          "Comprovação de permanência efetiva no Brasil no período das parcelas"
        ],
        "alerta": "Este é o valor de PAGAMENTO ao bolsista; o valor de ORÇAMENTO é o da linha do Anexo VII, que embute mensalidade + seguro-saúde + deslocamento + instalação. Os dois não batem e não devem ser somados. A Portaria 1/2020 também lista 'Professor Convidado R$ 24.000,00' — essa modalidade NÃO existe no An…",
        "pedivel": false,
        "porque_nao": "A mensalidade não é um pedido próprio: é componente do pacote fechado da bolsa. Peça por \"Professor Visitante no Brasil (PVB) — vigência de 1 a 12 meses\" (ou pela linha de vigência 0,5, se a estada for de até 15 dias), cuja linha do Anexo VII já embute mensalidade, deslocamento, instalação e seguro-saúde."
      },
      {
        "id": "bo_mensalidade_jovem_talento_bolsa_no_pais",
        "item": "Mensalidade — Jovem Talento (bolsa no país)",
        "quem_pede": "todos",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Parcela mensal de manutenção do bolsista no Brasil.",
        "quem": "Bolsista Jovem Talento com experiência no exterior.",
        "valor": "R$ 8.000,00 por mês (Portaria nº 1/2020, Anexo I, Tabela 2 — Bolsas no País).",
        "prazo": "6 a 12 meses por concessão, renovável até 36 meses.",
        "docs": [
          "Componente do pacote — não se pede isoladamente"
        ],
        "contas": [
          "Comprovação de permanência e de desempenho acadêmico satisfatório, conforme critérios do instrumento de seleção"
        ],
        "alerta": "A Portaria nº 1/2020 é de 2020 e não foi reajustada para esta modalidade nos documentos disponíveis. Se a CAPES publicar reajuste, o valor de pagamento muda, mas o valor de ORÇAMENTO da proposta continua sendo o do Anexo VII (congelado no Edital). Não corrija a tabela do Anexo VII por conta própria.",
        "pedivel": false,
        "porque_nao": "A mensalidade do Jovem Talento não se pede sozinha — é componente do pacote fechado pago diretamente pela CAPES. Peça por \"Jovem Talento com experiência no exterior\", cuja linha do Anexo VII já inclui mensalidade, deslocamento, instalação e seguro-saúde."
      },
      {
        "id": "bo_mensalidade_pos_doutorado_bolsa_no_pais",
        "item": "Mensalidade — Pós-Doutorado (bolsa no país)",
        "quem_pede": "todos",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Parcela mensal de manutenção do bolsista no Brasil.",
        "quem": "Bolsista de Pós-doutorado com experiência no exterior.",
        "valor": "NÃO PREVISTO NA DOCUMENTAÇÃO em sua versão vigente. A Portaria nº 1/2020, Anexo I, Tabela 2, traz 'Pós-Doutorado 4.100,00', mas o próprio Anexo VII declara que para pós-doutorado vale a Portaria nº 33, de 16 de fevereiro de 2023 — e essa portaria NÃO consta d…",
        "prazo": "6 a 12 meses por concessão, renovável até 36 meses.",
        "docs": [
          "Componente do pacote — não se pede isoladamente"
        ],
        "contas": [
          "Comprovação de permanência e das atividades de pesquisa/docência realizadas"
        ],
        "alerta": "NÃO use R$ 4.100,00 em nenhum documento de pedido ou prestação de contas: o próprio Anexo VII avisa que pós-doutorado segue a Portaria 33/2023, que não está no acervo. Antes de preencher qualquer campo com valor mensal de pós-doutorado, obter a Portaria 33/2023 junto à CAPES. Para orçar, use exclus…",
        "pedivel": false,
        "porque_nao": "A mensalidade do pós-doutorado não é pedido próprio: é componente do pacote fechado pago pela CAPES. Peça por \"Pós-doutorado com experiência no exterior\", que traz a linha do Anexo VII — e leia ali o aviso sobre não usar o valor mensal de R$ 4.100,00."
      },
      {
        "id": "bo_doutorado_sanduiche_no_exterior_mensalidade_e_demais_beneficios",
        "item": "Doutorado Sanduíche no exterior — mensalidade e demais benefícios",
        "quem_pede": "todos",
        "calculo": "bolsa_exterior",
        "mensalidade_usd": 0,
        "paga": "Mensalidade + Auxílio Instalação + Auxílio Deslocamento + Auxílio Seguro-Saúde + Adicional Localidade quando couber. Pagos DIRETAMENTE pela CAPES ao bolsista, após indicação da Rede.",
        "quem": "Pós-graduando regularmente matriculado em curso de Doutorado no Brasil reconhecido pela CAPES, vinculado a PPG participante da Rede aprovada. Brasileiro ou estrangeiro com autorização de residência/antigo visto permanen…",
        "valor": "Definido pela Portaria CAPES nº 1, de 03/01/2020 (e Anexo VI do Edital, para o exterior). Não confirmo o número aqui — é frente de valores; usar tabela vigente para não gerar glosa.",
        "prazo": "Mínimo 4 meses, máximo 9 meses. Retorno ao Brasil com antecedência mínima de 6 meses da data prevista para a defesa da tese.",
        "docs": [
          "Comprovante de matrícula regular em curso de Doutorado no Brasil reconhecido pela CAPES",
          "Comprovação de créditos integralizados compatíveis com a conclusão do curso em tempo hábil após o estágio",
          "Aprovação no exame de qualificação OU comprovação de dois períodos letivos cursados",
          "Carta de aceite do orientador do exterior ou da instituição de destino, CONSTANDO MÊS/ANO DE INÍCIO E TÉRMINO do estágio",
          "DUAS declarações de fluência linguística: (1) Anexo I, assinada pelo COORIENTADOR NO EXTERIOR; (2) Anexo II, assinada pelo ORIENTADOR NO BRASIL",
          "As declarações em papel timbrado da IES, datadas e assinadas; se assinatura digital, com link de verificação de autenticidade e código verificador; a do exteri…",
          "Declaração de não ter sido contemplado com Doutorado Sanduíche antes",
          "Termo de Outorga e Aceite de Bolsa no Exterior (Anexo XI) datado, assinado e digitalizado + aceite eletrônico + complementação de dados + dados de conta bancár…"
        ],
        "contas": [
          "CHEGADA (até 30 dias após o início das atividades): cópia das páginas do passaporte com identificação e carimbo de entrada; comprovante(s) de embarque; documen…",
          "SEGURO-SAÚDE (até 30 dias da chegada): comprovante de aquisição da apólice com nome do segurado, vigência, coberturas e valor pago",
          "RETORNO: comprovante de retorno (cartão de embarque ou declaração da empresa aérea + bilhete eletrônico); relatório final de atividades no sistema; atualização…",
          "RETORNO — específicos do Doutorado Sanduíche: parecer do orientador brasileiro; parecer do coorientador estrangeiro; declaração da coordenação do curso informa…"
        ],
        "alerta": "PRAZOS QUE MATAM: a prestação de contas de RETORNO é de até 60 dias, IMPRORROGÁVEIS, após o término da concessão ou a conclusão dos trabalhos, o que ocorrer primeiro (Portaria 289/2018, art. 22); o art. 96 conta os 60 dias do envio da primeira cobrança de documentos pela CAPES. O ex-bolsista deve r…"
      },
      {
        "id": "bo_professor_visitante_junior_no_exterior_mensalidade_e_beneficios",
        "item": "Professor Visitante Júnior no exterior — mensalidade e benefícios",
        "quem_pede": "todos",
        "calculo": "bolsa_exterior",
        "mensalidade_usd": 0,
        "paga": "Mensalidade + Auxílio Instalação + Auxílio Deslocamento + Auxílio Seguro-Saúde + Adicional Localidade quando couber.",
        "quem": "Professor/pesquisador com vínculo empregatício em IES, instituto ou centro de pesquisa do Brasil, residente no Brasil, com doutorado obtido há ATÉ dez anos contados da data de inscrição, vinculado a PPG participante da…",
        "valor": "Portaria CAPES nº 1/2020 e Anexo VI do Edital. Valor: frente de valores — não confirmo o número aqui.",
        "prazo": "Mínimo 2 meses, máximo 10 meses. Interstício: não ter realizado estudos no exterior da mesma natureza ou modalidade nos últimos 24 meses, ou o prazo do instrumento de seleção.",
        "docs": [
          "Comprovante de nacionalidade brasileira ou de visto permanente no Brasil",
          "Comprovação de residência no Brasil",
          "Diploma de Doutorado com data de titulação (para provar o corte de até 10 anos na data da inscrição)",
          "Comprovante de vínculo empregatício em instituição brasileira de educação ou pesquisa",
          "Declaração de não ter realizado estudos no exterior da mesma natureza/modalidade nos últimos 24 meses",
          "Termo de Outorga e Aceite de Bolsa no Exterior (Anexo XI) assinado + aceite eletrônico + dados bancários",
          "Edital interno de seleção da Rede, com critérios de mérito e direito a recurso"
        ],
        "contas": [
          "CHEGADA (30 dias): passaporte com carimbo de entrada, comprovante de embarque, carta da instituição atestando o início das atividades, comprovante do seguro-sa…",
          "Comprovante da apólice de seguro-saúde (30 dias da chegada)",
          "RETORNO: comprovante de retorno (cartão de embarque ou declaração da aérea + bilhete eletrônico), relatório final de atividades, atualização de contatos no Bra…",
          "RETORNO — específico: PARECER DO COLABORADOR ESTRANGEIRO"
        ],
        "alerta": "Declaração de fluência linguística NÃO está listada nos requisitos de PV Júnior no Guia de Bolsas — é exigida para Doutorado Sanduíche e para Capacitação. Exigir a mais não é erro grave; exigir a menos onde é obrigatória, sim. Outro alerta: Júnior e Sênior são tipologias INDEPENDENTES, sem remaneja…",
        "pedivel": false,
        "porque_nao": "É a mesma bolsa, descrita duas vezes. Peça por \"Professor Visitante Júnior (no exterior)\", que é a redação com os valores do Anexo VI (US$ 2.100/mês) e já reúne todos os documentos e as contas das duas versões."
      },
      {
        "id": "bo_professor_visitante_senior_no_exterior_mensalidade_e_beneficios",
        "item": "Professor Visitante Sênior no exterior — mensalidade e benefícios",
        "quem_pede": "todos",
        "calculo": "bolsa_exterior",
        "mensalidade_usd": 0,
        "paga": "Mensalidade + Auxílio Instalação + Auxílio Deslocamento + Auxílio Seguro-Saúde + Adicional Localidade quando couber.",
        "quem": "Professor/pesquisador com vínculo empregatício em IES, instituto ou centro de pesquisa do Brasil, residente no Brasil, com doutorado obtido há MAIS de dez anos contados da data de inscrição.",
        "valor": "Portaria CAPES nº 1/2020 e Anexo VI do Edital. Valor: frente de valores — não confirmo o número aqui.",
        "prazo": "Mínimo 2 meses, máximo 10 meses. Interstício de 24 meses para a mesma natureza/modalidade.",
        "docs": [
          "Comprovante de nacionalidade brasileira ou visto permanente",
          "Comprovação de residência no Brasil",
          "Diploma de Doutorado com data que comprove MAIS de dez anos de titulação",
          "Comprovante de vínculo empregatício em instituição brasileira de educação ou pesquisa",
          "Declaração de interstício (24 meses)",
          "Termo de Outorga e Aceite de Bolsa no Exterior (Anexo XI) assinado + aceite eletrônico + dados bancários"
        ],
        "contas": [
          "CHEGADA (30 dias): passaporte carimbado, comprovante de embarque, carta da instituição atestando o início das atividades, comprovante do seguro-saúde, bilhete…",
          "Comprovante da apólice (30 dias da chegada)",
          "RETORNO: comprovante de retorno, relatório final de atividades, atualização de contatos, certidão de movimentos migratórios",
          "RETORNO — específico: parecer do colaborador estrangeiro"
        ],
        "alerta": "O corte é a DATA DA INSCRIÇÃO, não a data do início da bolsa: candidato com 9 anos e 11 meses de doutorado na inscrição é Júnior, e não pode ser transformado em Sênior depois. Docentes aposentados NÃO são elegíveis a bolsa de estudos (só a missão de trabalho, com afastamento formal comprovado).",
        "pedivel": false,
        "porque_nao": "É a mesma bolsa, descrita duas vezes. Peça por \"Professor Visitante Sênior (no exterior)\", que é a redação com os valores do Anexo VI (US$ 2.300/mês) e já reúne os documentos e as contas das duas versões."
      },
      {
        "id": "bo_capacitacao_de_curta_duracao_no_exterior_mensalidade_e",
        "item": "Capacitação de curta duração no exterior — mensalidade e benefícios",
        "quem_pede": "todos",
        "calculo": "bolsa_exterior",
        "mensalidade_usd": 0,
        "paga": "Auxílio Instalação + Auxílio Deslocamento + Auxílio Seguro-Saúde + meia mensalidade (até 15 dias) ou mensalidade integral (acima de 15 dias).",
        "quem": "Técnicos com vínculo administrativo/técnico com as instituições da Rede, atuantes em atividades vinculadas à pós-graduação, e pós-graduandos regularmente matriculados em PPG stricto sensu relacionado na proposta da Rede…",
        "valor": "Portaria CAPES nº 1/2020 e alterações. Valor: frente de valores — não confirmo o número aqui. Regra estrutural: ½ mensalidade até 15 dias; mensalidade acima de 15 dias.",
        "prazo": "Mínimo 15 dias, máximo 3 meses.",
        "docs": [
          "Comprovante de nacionalidade brasileira ou visto permanente",
          "Comprovante do APERFEIÇOAMENTO a ser realizado no exterior (inscrição/aceite no curso ou treinamento)",
          "UMA declaração de reconhecimento de fluência linguística, conforme Anexo III, assinada pelo superior imediato no Brasil OU pelo supervisor no exterior, em pape…",
          "Declaração de não ter realizado, no Brasil ou no exterior, estudos financiados pela CAPES na mesma modalidade nos últimos 24 meses",
          "Comprovante de vínculo (técnico) ou de matrícula em PPG stricto sensu da Rede",
          "Termo de Outorga e Aceite de Bolsa no Exterior (Anexo XI) assinado + aceite eletrônico"
        ],
        "contas": [
          "CHEGADA (30 dias): passaporte carimbado, comprovante de embarque, comprovante de matrícula/carta atestando o início das atividades, comprovante do seguro-saúde…",
          "Comprovante da apólice de seguro-saúde (30 dias da chegada)",
          "RETORNO: comprovante de retorno, relatório final de atividades, atualização de contatos, certidão de movimentos migratórios",
          "Certificado/comprovante de conclusão do aperfeiçoamento (a norma admite exigência de outros documentos pelo instrumento de seleção)"
        ],
        "alerta": "Capacitação LINGUÍSTICA está EXPRESSAMENTE fora: a definição do Anexo I do Edital exclui capacitação linguística, e as despesas com cursos de idiomas e atividades correlatas são vedação expressa do custeio. Aqui é UMA declaração de fluência (Anexo III), não duas.",
        "pedivel": false,
        "porque_nao": "Esta é a mesma bolsa do item \"Capacitação de curta duração (no exterior)\", que é por onde ela se pede. Aquele item já traz o pacote inteiro — mensalidade (ou meia mensalidade), instalação, deslocamento e seguro-saúde — e ainda o valor de referência da Portaria 1/2020."
      },
      {
        "id": "bo_professor_visitante_no_brasil_pvb_mensalidade_e_beneficios",
        "item": "Professor Visitante no Brasil (PVB) — mensalidade e benefícios",
        "quem_pede": "todos",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Auxílio Instalação + Auxílio Deslocamento + Auxílio Seguro-Saúde + ½ mensalidade (até 15 dias) ou mensalidade (acima de 15 dias). Pago diretamente pela CAPES ao pesquisador estrangeiro.",
        "quem": "Pesquisador/docente doutor RESIDENTE NO EXTERIOR, com reconhecida competência e produção acadêmica relevante, principalmente nos últimos cinco anos.",
        "valor": "Portaria CAPES nº 1/2020 e Anexo VII do Edital (bolsas no Brasil). Valor: frente de valores — não confirmo o número aqui.",
        "prazo": "Vigência de até 12 meses, podendo ser fracionada em até TRÊS períodos de estadia no país ao longo de um ano; duração mínima de 15 dias por indicação. Se a permanência for dividida, o bolsista tem direito a apenas UM aux…",
        "docs": [
          "Título de doutor ou equivalente",
          "Comprovação de residência no exterior",
          "Comprovação de produção acadêmica relevante, principalmente dos últimos cinco anos",
          "Indicação, no sistema da CAPES, dos até 3 períodos de vinda ao Brasil, já no momento da indicação da bolsa",
          "Termo de Outorga e Aceite de Bolsa para Estrangeiro no Brasil (Anexo XII) assinado"
        ],
        "contas": [
          "VISTO de entrada no Brasil, na categoria correspondente às atividades e com validade compatível com o período de permanência — a CAPES é explícita: \"Esse termo…",
          "Comprovante de contratação de seguro-saúde válido para TODO o período de permanência no Brasil"
        ],
        "alerta": "DOIS RISCOS DE DEVOLUÇÃO: (1) o recebimento do auxílio seguro-saúde obriga a contratar o seguro por todo o período no Brasil — o descumprimento \"poderá acarretar a devolução integral do valor recebido a esse título\"; (2) o visto é responsabilidade do próprio professor estrangeiro, e sem ele a prest…",
        "pedivel": false,
        "porque_nao": "É o mesmo pacote do item \"Professor Visitante no Brasil (PVB) — vigência de 1 a 12 meses\", que é por onde ele se pede, com a tabela de valores do Anexo VII. Para estadas de até 15 dias, use o item \"Professor Visitante no Brasil (PVB) — vigência 0,5 (até 15 dias)\"."
      },
      {
        "id": "bo_jovem_talento_com_experiencia_no_exterior_mensalidade_e",
        "item": "Jovem talento com experiência no exterior — mensalidade e benefícios",
        "quem_pede": "todos",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Auxílio Instalação + Auxílio Deslocamento + Auxílio Seguro-Saúde + Mensalidade.",
        "quem": "Jovem pesquisador brasileiro ou estrangeiro RESIDENTE NO EXTERIOR, com mestrado ou doutorado plenos, ou mestrado/doutorado sanduíche superior a doze meses, e destacada produção científica ou tecnológica.",
        "valor": "Portaria CAPES nº 1/2020 e Anexo VII do Edital. Valor: frente de valores — não confirmo o número aqui.",
        "prazo": "Mínimo 6 meses, máximo 12 meses, renováveis até o máximo de 36 meses, dentro da vigência das atividades da Rede.",
        "docs": [
          "Comprovação de experiência: mestrado ou doutorado plenos, ou mestrado/doutorado sanduíche superior a doze meses",
          "Comprovação de residência no exterior",
          "Cadastro de Pessoa Física (CPF) — obrigatório",
          "Comprovação de reconhecida competência como pesquisador na área",
          "Termo de Outorga e Aceite de Bolsa para Estrangeiro no Brasil (Anexo XII), quando estrangeiro"
        ],
        "contas": [
          "Comprovante de contratação de seguro-saúde válido para todo o período no Brasil (quando estrangeiro, sob pena de devolução integral do auxílio)",
          "Visto compatível com as atividades e com o período de permanência, quando estrangeiro",
          "Relatório de atividades conforme regras da CAPES e do instrumento de seleção"
        ],
        "alerta": "O CPF é requisito de INSCRIÇÃO, não de chegada — sem CPF não se indica o candidato, e obter CPF de quem mora fora leva tempo; comece cedo. A renovação até 36 meses tem de caber dentro da vigência das atividades da Rede: bolsa iniciada tarde não se estica além do Programa.",
        "pedivel": false,
        "porque_nao": "É a mesma bolsa do item \"Jovem Talento com experiência no exterior\", que é por onde ela se pede — aquele item já cobre mensalidade, instalação, deslocamento e seguro-saúde, com a tabela de valores por número de meses."
      },
      {
        "id": "bo_pos_doutorado_com_experiencia_no_exterior_mensalidade_e",
        "item": "Pós-doutorado com experiência no exterior — mensalidade e benefícios",
        "quem_pede": "todos",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Auxílio Instalação + Auxílio Deslocamento + Auxílio Seguro-Saúde + Mensalidade.",
        "quem": "Pesquisador ou docente, brasileiro ou estrangeiro, RESIDENTE NO EXTERIOR, com relevante experiência acadêmico-científica no exterior (doutorado pleno ou pós-doutorado por no mínimo doze meses).",
        "valor": "Portaria CAPES nº 1/2020 e Anexo VII do Edital. Valor: frente de valores — não confirmo o número aqui.",
        "prazo": "Mínimo 6 meses, máximo 12 meses, renováveis até o máximo de 36 meses, dentro da vigência das atividades da Rede.",
        "docs": [
          "Comprovação de residência no exterior",
          "Cadastro de Pessoa Física (CPF)",
          "Comprovação de doutorado pleno OU de pós-doutorado de no mínimo doze meses no exterior",
          "Termo de Outorga e Aceite de Bolsa (Anexo XI ou XII, conforme o caso)"
        ],
        "contas": [
          "Seguro-saúde válido por todo o período de permanência no Brasil (estrangeiros)",
          "Visto compatível, quando estrangeiro",
          "Parecer do colaborador estrangeiro, quando a concessão seguir o rito de bolsa no exterior da Portaria 289/2018",
          "Relatório de atividades conforme o instrumento de seleção"
        ],
        "alerta": "Há um descompasso no próprio Guia: o texto corrido do item 1.2 fala em \"vigência mínima de 6 meses e máxima de 36 meses\", enquanto o campo Duração logo abaixo fixa \"Mínimo de 6 meses e máximo de 12 meses, renováveis até o máximo de 36 meses\". Use a redação da Duração (12 meses renováveis até 36) e…",
        "pedivel": false,
        "porque_nao": "É a mesma bolsa do item \"Pós-doutorado com experiência no exterior\", que é por onde ela se pede — aquele item já traz o pacote completo e a tabela de valores por número de meses do Anexo VII."
      },
      {
        "id": "bo_doutorado_sanduiche_no_brasil_mensalidade_e_beneficios",
        "item": "Doutorado Sanduíche no Brasil — mensalidade e benefícios",
        "quem_pede": "todos",
        "calculo": "",
        "mensalidade_usd": 0,
        "paga": "Auxílio Instalação + Auxílio Deslocamento + Auxílio Seguro-Saúde + Mensalidade.",
        "quem": "Estrangeiro, sem nacionalidade brasileira nem direito a ela, residente no exterior, regularmente matriculado em curso de doutorado NO EXTERIOR, sem título de doutor e sem autorização de residência permanente no Brasil.",
        "valor": "Portaria CAPES nº 1/2020 e Anexo VII do Edital. Valor: frente de valores — não confirmo o número aqui.",
        "prazo": "Mínimo 6 meses, máximo 10 meses, dentro da duração da Rede. Interstício: ter permanecido no país de origem/residência por pelo menos 2 (dois) anos após obter diploma brasileiro (egresso PEC-G ou bolsista de agência bras…",
        "docs": [
          "Comprovante de matrícula regular em curso de doutorado no exterior",
          "Cadastro de Pessoa Física (CPF)",
          "Comprovação de residência no exterior e de nacionalidade estrangeira, sem dupla nacionalidade brasileira nem direito a ela",
          "Comprovação de conclusão de curso equiparável à graduação no sistema brasileiro",
          "Declaração de não estar realizando no Brasil curso no mesmo nível pretendido",
          "Declaração/certidão de não inadimplência junto à CAPES e a cadastros de inadimplentes da Administração Pública Federal",
          "Cadastro na plataforma ORCID, com o identificador inserido no formulário de inscrição online da CAPES",
          "Comprovação do interstício de 2 anos, quando aplicável"
        ],
        "contas": [
          "Visto compatível com as atividades e com o período de permanência no Brasil",
          "Comprovante de seguro-saúde válido por todo o período no Brasil",
          "Relatório de atividades conforme o instrumento de seleção"
        ],
        "alerta": "É a modalidade com a lista de inelegibilidade mais longa do Programa — 17 requisitos, incluindo o ORCID obrigatório e o interstício de 2 anos para egressos de PEC-G/PEC-PG. Checar item a item ANTES de indicar; indicação recusada por inelegibilidade consome cota.",
        "pedivel": false,
        "porque_nao": "É a mesma bolsa do item \"Doutorado Sanduíche no Brasil\", que é por onde ela se pede — aquele item já traz o pacote completo e a tabela de valores de 6 a 10 meses. Atenção: não confundir com \"Doutorado Sanduíche no exterior — mensalidade e demais benefícios\", que é o caminho inverso (doutorando brasileiro indo para o exterior) e continua sendo item próprio."
      }
    ]
  };

  window.CGT_PEDIDO_VEDADOS = {
  "missoes_trabalho": [
    {
      "id": "ved_mt_missao_de_trabalho_nacional_deslocamento_dentro_do_brasil_de",
      "item": "Missão de trabalho nacional (deslocamento dentro do Brasil de integrante brasileiro da Rede)",
      "porque": "PEGADINHA CLÁSSICA: o edital e todos os manuais falam sempre em \"missões de trabalho INTERNACIONAIS\". Diária nacional só existe na rubrica de missões para pagar PESQUISADOR ESTRANGEIRO recebido no Brasil — nunca para brasileiro viajando de…"
    },
    {
      "id": "ved_mt_taxa_de_inscricao_em_evento_congresso_ou_simposio",
      "item": "Taxa de inscrição em evento, congresso ou simpósio",
      "porque": "Vedação confirmada e reforçada pelo Manual AUXPE de maio/2026, que é o documento mais recente. Também são vedados nessa mesma lista: taxas administrativas e acadêmicas (tuition and fees) e taxas de bancada (bench fees) a instituições parce…"
    },
    {
      "id": "ved_mt_remarcacao_de_passagem_excesso_de_bagagem_taxas_de",
      "item": "Remarcação de passagem, excesso de bagagem, taxas de administração e apoio administrativo",
      "porque": "Há uma ABERTURA na norma mais nova: a Portaria 37/2026 (AUXPE), art. 11, VIII, veda pagar \"taxas ou multas decorrentes de remarcação ou cancelamento de passagens, EXCETO nos casos formalmente justificados e autorizados pela CAPES\". Ou seja…"
    },
    {
      "id": "ved_mt_missao_de_trabalho_durante_ferias_ou_licencas_do_beneficiario",
      "item": "Missão de trabalho durante férias ou licenças do beneficiário",
      "porque": "Há duas redações no mesmo normativo: o art. 13 §1º veda sem ressalva; o Termo de Compromisso do Coordenador ressalva licenças \"de caráter de aperfeiçoamento\". Para o formulário, adote a regra mais restritiva (art. 13 §1º) e exija sempre o…"
    },
    {
      "id": "ved_mt_acumulo_do_auxilio_diario_com_diarias_legais_ou_com_despesas_ja",
      "item": "Acúmulo do auxílio diário com diárias legais ou com despesas já custeadas na mesma viagem",
      "porque": "Esta é a vedação de acúmulo que de fato existe para MISSÕES. Não há na documentação uma vedação explícita de \"missão + bolsa\" — o que há é: (a) coordenador não pode ser bolsista do próprio projeto e nenhum membro pode ter mais de uma bolsa…"
    }
  ],
  "acoes_institucionais": [
    {
      "id": "ved_ai_taxa_de_inscricao_em_evento",
      "item": "taxa de inscrição em evento",
      "porque": "Este é o pedido que mais volta. A Rede pode ORGANIZAR e custear um evento, mas não pode pagar a inscrição de ninguém em evento de terceiros com esta rubrica. Também vedado pagar \"taxas administrativas, acadêmicas ou institucionais, tais co…"
    },
    {
      "id": "ved_ai_crachas_pastas_certificados_ornamentacao_coquetel_e_jantares",
      "item": "crachás, pastas, certificados, ornamentação, coquetel e jantares",
      "porque": "O único gasto com alimentação coletiva permitido é o coffee break de intervalo. Certificado e crachá, mesmo impressos internamente, são vedados. Brindes e ornamentação também (vedação XVI)."
    },
    {
      "id": "ved_ai_obra_reforma_equipamento_permanente_e_pagamento_de_pessoal",
      "item": "obra, reforma, equipamento permanente e pagamento de pessoal",
      "porque": "O palestrante convidado pode receber passagem, hospedagem, locomoção e alimentação — mas NUNCA cachê, jetom ou gratificação pela palestra. Servidor público não pode receber por prestação de serviços/consultoria (Portaria 37/2026, art. 11,…"
    },
    {
      "id": "ved_ai_missao_nacional_e_beneficiario_fora_do_comite_gestor",
      "item": "missão nacional e beneficiário fora do Comitê Gestor/Administrativo",
      "porque": "Nem o Reitor pode fazer missão com recurso do Programa se não integrar formalmente o Comitê Gestor/Administrativo — a participação dele é contrapartida institucional. Atenção: essa restrição é da rubrica de MISSÕES; para EVENTOS, palestran…"
    }
  ],
  "manutencao_projetos": [
    {
      "id": "ved_mp_despesas_de_capital_bens_permanentes_equipamento",
      "item": "Despesas de capital / bens permanentes / equipamento",
      "porque": "Vedação absoluta e dupla (Edital 13.5 I + definição do Anexo I). A Portaria 08/2018, Art. 20, prevê 'Recurso de capital' como benefício possível 'quando previsto por um programa em seu instrumento de seleção' - mas o Edital 13/2025 NÃO pre…"
    },
    {
      "id": "ved_mp_obras_reformas_aquisicao_aluguel_de_imoveis",
      "item": "Obras, reformas, aquisição/aluguel de imóveis",
      "porque": "A ÚNICA ressalva (instalações/adaptações para funcionamento de equipamentos) é da Portaria 08/2018 e exige justificativa no orçamento detalhado da proposta - mas como o Edital veda capital/equipamento, a ressalva perde objeto neste Program…"
    },
    {
      "id": "ved_mp_pagamento_de_pessoal_pro_labore_salario_e_servidor_publico",
      "item": "Pagamento de pessoal, pró-labore, salário e servidor público",
      "porque": "Reforçado pela Portaria 37/2026, Art. 11, XII, e pelo Manual AUXPE Global.edu: 'São vedados pagamentos de taxas de gerenciamento ou administração de recursos bem como pagamento de apoio administrativo com recursos da CAPES.' Apoio administ…"
    },
    {
      "id": "ved_mp_taxas_administrativas_taxa_de_administracao_de_fundacao_de",
      "item": "Taxas administrativas, taxa de administração de fundação de apoio, tuition and fees, bench fees",
      "porque": "Vale inclusive para rendimentos de aplicação financeira (no caso de TED): FAQ Execução (03/08/2026), pergunta 5: 'não é permitida a utilização desses rendimentos para pagamento de taxa de administração de fundação de apoio'. No AUXPE a apl…"
    },
    {
      "id": "ved_mp_taxas_bancarias_multas_juros_e_encargos_por_atraso",
      "item": "Taxas bancárias, multas, juros e encargos por atraso",
      "porque": "Sim, taxa bancária é expressamente vedada - responde diretamente à dúvida. Inclui remarcação de passagem e excesso de bagagem (Portaria 08/2018, Art. 13, §3º; Portaria 37/2026, Art. 11, VIII, salvo casos formalmente justificados e autoriza…"
    },
    {
      "id": "ved_mp_taxa_de_inscricao_em_eventos_crachas_pastas_certificados",
      "item": "Taxa de inscrição em eventos, crachás, pastas, certificados, coquetel, jantares, ornamentação",
      "porque": "Atenção: 'inscrições' no item 13.5 VII do Edital alcança taxa de inscrição em congresso. Ou seja, a missão de trabalho para apresentar resultado em congresso é financiável (passagem, diária, seguro), mas a TAXA DE INSCRIÇÃO no congresso NÃ…"
    },
    {
      "id": "ved_mp_anuidade_filiacao_a_associacao_rede_cientifica_e_assinatura_de",
      "item": "Anuidade, filiação a associação/rede científica e assinatura de periódico",
      "porque": "Responde ao item 'participação em rede': taxa de filiação/anuidade a rede ou sociedade científica NÃO é financiável - é contrapartida institucional. Não confundir com assinatura de software, que o FAQ Execução autoriza."
    },
    {
      "id": "ved_mp_despesas_de_rotina_e_manutencao_institucional_agua_luz_telefone",
      "item": "Despesas de rotina e manutenção institucional (água, luz, telefone, internet, correios, reprografia, material de escritório)",
      "porque": "ARMADILHA DE NOME: a rubrica se chama 'manutenção de projetos', mas 'manutenção das atividades da instituição' é justamente o que é vedado. Manutenção de projeto = consumo e serviços do projeto de pesquisa; não é custeio predial nem admini…"
    },
    {
      "id": "ved_mp_bolsa_paga_com_recurso_de_custeio_e_capacitacao_linguistica",
      "item": "Bolsa paga com recurso de custeio e capacitação linguística",
      "porque": "Responde à dúvida sobre 'bolsa por fora': as bolsas são pagas diretamente pela CAPES ao bolsista (Portaria 08/2018, Art. 23) e o custeio de manutenção NÃO pode virar bolsa, nem o contrário. Curso de idioma também é vedado."
    }
  ],
  "bolsas": [
    {
      "id": "ved_bo_pos_doutorado_no_exterior_nao_oferecido_pelo_programa",
      "item": "Pós-doutorado no exterior — NÃO OFERECIDO pelo Programa",
      "porque": "Erro de rubrica frequente: quem quer enviar um docente ao exterior para pós-doutorado deve usar Professor Visitante (Sênior ou Júnior), que exige vínculo empregatício em instituição brasileira. Quem não tem vínculo empregatício não se enqu…"
    },
    {
      "id": "ved_bo_vedacao_pagamento_de_bolsa_com_recurso_de_custeio_auxpe_ted_ou",
      "item": "Vedação — pagamento de bolsa com recurso de custeio (AUXPE, TED ou Convênio)",
      "porque": "CONSEQUÊNCIA DIRETA PARA O FORMULÁRIO DE PEDIDO: nenhum pedido de gasto da Rede deve conter mensalidade, passagem ou seguro de bolsista do Anexo VII — esses valores nunca transitam pela conta da Rede. Confundir 'trazer um estrangeiro como…"
    },
    {
      "id": "ved_bo_vedacao_quem_nao_pode_ser_bolsista_no_ambito_da_rede",
      "item": "Vedação — quem não pode ser bolsista no âmbito da Rede",
      "porque": "São quatro bloqueios distintos: (1) pró-reitor(a) em exercício não pode ser bolsista — mas PODE participar de missões de trabalho custeadas com recurso de custeio; (2) coordenador(a) de tema/projeto não pode ser bolsista no projeto sob sua…"
    }
  ]
};
})();
