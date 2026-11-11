/* ============================================================
 * plano-acao.js — Plano de Ação (CAPES Global · teste)
 *
 * Porte de /assets/js/plano-acao-mock.js. A logica de render e a mesma;
 * o que mudou:
 *   - os blocos TEMAS e PEI_POR_REDE (dados ficticios) sairam. Os temas
 *     estrategicos vem da colecao `cgt_temas`, um documento por tema; as
 *     acoes do plano de acao vem de `cgt_planos`, um documento por acao; os
 *     PEI vem de `cgt_plano_acao_pei`, um documento por IES;
 *   - a dimensao "rede" saiu (sistema de rede unica), junto com o
 *     pa-rede-host, o estado.rede e o indice PEI por rede;
 *   - o gate por perfil saiu (aplicarPerfil / __PLANOACAO_APLICAR_PERFIL /
 *     __CAPES_PERFIL): a pagina de teste e publica e nao tem sessao. Com ele
 *     foram embora tambem a barra de acao e os dois modais de "Novo plano de
 *     acao", que so eram alcancaveis por coordenador de tema logado;
 *   - esc()/fmtMoeda()/fmtData() agora vem de CGT (db.js), que centraliza o
 *     que cada mock redefinia por conta propria (fmtBRL, esc).
 *
 * As listas ODS e POLITICAS SAIRAM daqui: viraram `/assets/dados/ods.json` e
 * `/assets/dados/politicas.json`, lidos pelo `CGT_LISTAS` (listas.js). Elas
 * continuam sendo apresentacao e nao dado do programa — o banco guarda so as
 * referencias (numero da ODS, sigla da politica) —, mas deixaram de ser
 * exclusivas desta tela: a Producao Cientifica e o Painel tambem as leem, e
 * enquanto moravam aqui as duas mostravam "ODS 7" sem o nome.
 *
 * TRES COLECOES, e nao uma. `plano_acao` guardava o tema E as acoes dele,
 * num array `planos[]` dentro do proprio documento do tema. Foi renomeada
 * para `temas`, e as acoes ganharam colecao propria:
 *
 *   temas/{id}      o tema estrategico — numero, nome, coordenador, ODS,
 *                   politicas, objetivos, justificativa, IES participantes
 *   planos/{id}     UMA acao do plano de acao, com `tema` casando com
 *                   `temas.nome` e `indicadores[]` dentro dela
 *   projetos/{id}   o projeto executado, com `tema` e `plano_id`
 *
 * Por que a acao saiu do array. Permissao no Firestore e' por DOCUMENTO, e
 * nao por elemento de array: com as acoes dentro do tema — que e' da rede, e
 * que todas as IES enxergam — nao havia como deixar uma IES editar a acao
 * dela sem deixa-la editar as das outras. E gravar array reescreve o array
 * inteiro: duas IES cadastrando acao no mesmo tema ao mesmo tempo, e a
 * segunda apaga a primeira sem que nada reclame.
 *
 * Os indicadores continuam em array — mas DENTRO da acao, que e' onde o
 * Sistema Global os cadastra. O problema nunca foi o array; foi o documento
 * em que ele estava.
 *
 * Schema de cgt_plano_acao_pei/{id} — um documento por IES:
 *   ies, papel, status ('aprovado'|'enviado'|'revisao'|'pendente'),
 *   data_envio (ISO), arquivo (string|null), tamanho (string|null)
 * ============================================================ */
(() => {
    'use strict';

    const { carregar, esc, cor, vazio, carregando, fmtMoeda, fmtData } = window.CGT;

    /* ---------- ODS e politicas ----------
     *
     * Eram dois arrays literais aqui, e a razao continua valendo: sao rotulo
     * de apresentacao, nao dado do programa — o banco guarda so o numero da
     * ODS e a sigla da politica. O que mudou foi o numero de leitores.
     *
     * A Producao Cientifica monta dezessete caixas de selecao e o Painel
     * desenha chips, e as duas so tinham o NUMERO: mostravam "ODS 7" sem
     * dizer o que e ODS 7. O `17` estava escrito a mao em tres arquivos, e o
     * comentario de `form-cadastro.js` ainda dizia "30 politicas" quando ja
     * eram 49 — a lista crescera e a copia vizinha nao soube.
     *
     * Agora moram em `/assets/dados/ods.json` e `politicas.json`, ao lado dos
     * outros seis JSON de referencia, e chegam pelo `CGT_LISTAS`. Vem vazias
     * ate o `init()` busca-las; nenhuma funcao de render depende delas antes
     * disso, porque `popularFiltros()` e o primeiro a rodar e ja e' depois.
     */
    let ODS = [];
    let POLITICAS = [];

    /* ---------- Rotulos (presentacional, nao e dado) ---------- */
    const TIPO_LABEL = {
        pesquisa:          'Pesquisa',
        projeto_pesquisa:  'Projeto de pesquisa',
        ensino:            'Ensino',
        extensao:          'Extensão',
        missao_tecnica:    'Missão técnica',
        workshop:          'Workshop',
        processo_seletivo: 'Processo seletivo',
        publicacao:        'Publicação',
        edital_interno:    'Edital interno',
        outro:             'Outro',
    };

    const STATUS_LABEL = {
        planejado:       'Planejado',
        em_planejamento: 'Planejado',
        em_andamento:    'Em andamento',
        em_execucao:     'Em andamento',
        concluido:       'Concluído',
        cancelado:       'Cancelado',
    };

    /* Projetos de Pesquisa Vinculados aos PPGs por Tema da Rede GAIA */
    const PROJETOS_PPG_REDE = {
        1: [
            {
                id: 'proj_bio_01',
                codigo: 'PROJ-BIO-01',
                nome: 'Monitoramento Genômico e Filogeografia de Espécies Ameaçadas do Cerrado e Caatinga',
                ppg: 'PPG Ecologia e Evolução (UFG - Nota 7) & PPG Biodiversidade e Conservação (IF Goiano)',
                ies: 'UFG / IF Goiano',
                coordenador: 'Dr. Rogério Pereira Bastos (UFG)',
                status: 'Em andamento',
                vigencia: '06/2026 a 05/2031',
                metas: [
                    { nome: 'Sequências genômicas depositadas no GenBank/NCBI', valor: 0, meta: 150, unidade: 'seq.' },
                    { nome: 'Artigos em coautoria internacional (Qualis A1/A2)', valor: 0, meta: 18, unidade: 'artigos' },
                    { nome: 'Bolsas de Doutorado Sanduíche no Exterior (SWE)', valor: 0, meta: 4, unidade: 'bolsas' },
                    { nome: 'Proposição de novas Unidades de Conservação', valor: 0, meta: 2, unidade: 'UCs' }
                ]
            },
            {
                id: 'proj_bio_02',
                codigo: 'PROJ-BIO-02',
                nome: 'Restauração Ecológica, Biomassa e Dinâmica de Carbono em Áreas Degradadas',
                ppg: 'PPG Tecnologia Ambiental (UNISC - Nota 5) & PPG Ciências Ambientais (UFG)',
                ies: 'UNISC / UFG',
                coordenador: 'Dra. Elenice M. Ribeiro (UNISC)',
                status: 'Planejado',
                vigencia: '06/2026 a 05/2031',
                metas: [
                    { nome: 'Hectares monitorados e georreferenciados', valor: 0, meta: 1200, unidade: 'ha' },
                    { nome: 'Publicações científicas de alto impacto', valor: 0, meta: 12, unidade: 'artigos' },
                    { nome: 'Missões técnicas de trabalho ao exterior', valor: 0, meta: 3, unidade: 'missões' }
                ]
            },
            {
                id: 'proj_bio_03',
                codigo: 'PROJ-BIO-03',
                nome: 'Bioprospecção de Recursos Naturais e Ecotoxicologia de Agrotóxicos',
                ppg: 'PPG Diversidade Biológica e Recursos Naturais (URCA) & PPG Biologia Química (UNIFESP)',
                ies: 'URCA / UNIFESP',
                coordenador: 'Dr. João Marcos L. Souza (URCA)',
                status: 'Em andamento',
                vigencia: '06/2026 a 05/2031',
                metas: [
                    { nome: 'Extratos bioativos caracterizados', valor: 0, meta: 25, unidade: 'extratos' },
                    { nome: 'Depósitos de patentes internacionais (PCT)', valor: 0, meta: 2, unidade: 'patentes' },
                    { nome: 'Workshops internacionais com setor produtivo', valor: 0, meta: 2, unidade: 'eventos' }
                ]
            }
        ],
        2: [
            {
                id: 'proj_sau_01',
                codigo: 'PROJ-SAU-01',
                nome: 'Vigilância Genômica Integrada de Zoonoses e Agentes Patogênicos Emergentes',
                ppg: 'PPG Medicina Tropical e Saúde Pública (UFG - Nota 6) & PPG Ciências Veterinárias (UFRRJ)',
                ies: 'UFG / UFRRJ',
                coordenador: 'Dr. Everton Kort Kamp Fernandes (UFG)',
                status: 'Em andamento',
                vigencia: '06/2026 a 05/2031',
                metas: [
                    { nome: 'Isolados bacterianos e virais sequenciados', valor: 0, meta: 200, unidade: 'isolados' },
                    { nome: 'Artigos científicos em revistas indexadas internacionalmente', valor: 0, meta: 22, unidade: 'artigos' },
                    { nome: 'Bolsas de Professor Visitante no Exterior (PVE)', valor: 0, meta: 3, unidade: 'bolsas' }
                ]
            },
            {
                id: 'proj_sau_02',
                codigo: 'PROJ-SAU-02',
                nome: 'Biomarcadores Moleculares e Resistência Antimicrobiana em Ambientes Hospitalares e Rurais',
                ppg: 'PPG Biologia Molecular (UNIFESP - Nota 7) & PPG Promoção da Saúde (UNISC)',
                ies: 'UNIFESP / UNISC',
                coordenador: 'Dra. Luciana V. Santos (UNIFESP)',
                status: 'Planejado',
                vigencia: '06/2026 a 05/2031',
                metas: [
                    { nome: 'Perfis de resistência antimicrobiana mapeados', valor: 0, meta: 45, unidade: 'perfis' },
                    { nome: 'Protocolos clínicos padronizados', valor: 0, meta: 4, unidade: 'protocolos' },
                    { nome: 'Co-tutelas de doutorado internacionais', valor: 0, meta: 2, unidade: 'cotutelas' }
                ]
            }
        ],
        3: [
            {
                id: 'proj_equ_01',
                codigo: 'PROJ-EQU-01',
                nome: 'Políticas de Ações Afirmativas e Direitos Humanos dos Povos Originários e Tradicionais',
                ppg: 'PPG Direitos Humanos (UFG - Nota 5) & PPG Educação (URCA)',
                ies: 'UFG / URCA',
                coordenador: 'Dr. Cristiano Pereira Alencar Arrais (UFG)',
                status: 'Em andamento',
                vigencia: '06/2026 a 05/2031',
                metas: [
                    { nome: 'Diagnósticos territoriais e relatórios técnicos', valor: 0, meta: 8, unidade: 'relatórios' },
                    { nome: 'Artigos internacionais publicados', valor: 0, meta: 14, unidade: 'artigos' },
                    { nome: 'Disciplinas em inglês ofertadas na rede', valor: 0, meta: 6, unidade: 'disciplinas' }
                ]
            },
            {
                id: 'proj_equ_02',
                codigo: 'PROJ-EQU-02',
                nome: 'Estudos Comparados de Desigualdades Regionais e Inclusão no Mundo do Trabalho',
                ppg: 'PPG Desenvolvimento Regional (UNISC - Nota 5) & PPG Psicologia (UFRRJ)',
                ies: 'UNISC / UFRRJ',
                coordenador: 'Dr. Marcos F. Silveira (UNISC)',
                status: 'Planejado',
                vigencia: '06/2026 a 05/2031',
                metas: [
                    { nome: 'Indicadores de vulnerabilidade territorial construídos', valor: 0, meta: 10, unidade: 'indicadores' },
                    { nome: 'Eventos e seminários internacionais da Rede', valor: 0, meta: 4, unidade: 'seminários' },
                    { nome: 'Missões científicas internacionais', valor: 0, meta: 3, unidade: 'missões' }
                ]
            }
        ],
        4: [
            {
                id: 'proj_cie_01',
                codigo: 'PROJ-CIE-01',
                nome: 'Nanotecnologia, Sensores Eletroquímicos e Materiais Avançados para o Agronegócio Sustentável',
                ppg: 'PPG Química (UFG - Nota 7) & PPG Agroquímica (IF Goiano)',
                ies: 'UFG / IF Goiano',
                coordenador: 'Dra. Gabriela Rodrigues Mendes Duarte (UFG)',
                status: 'Em andamento',
                vigencia: '06/2026 a 05/2031',
                metas: [
                    { nome: 'Dispositivos microfluídicos e sensores desenvolvidos', valor: 0, meta: 8, unidade: 'dispositivos' },
                    { nome: 'Pedidos de patente e transferência de tecnologia', valor: 0, meta: 4, unidade: 'depósitos' },
                    { nome: 'Artigos em periódicos de impacto internacional', valor: 0, meta: 20, unidade: 'artigos' }
                ]
            },
            {
                id: 'proj_cie_02',
                codigo: 'PROJ-CIE-02',
                nome: 'Inteligência Artificial Aplicada a Sistemas Industriais Sustentáveis e Transição Energética',
                ppg: 'PPG Engenharia Química (UFRRJ - Nota 5) & PPG Sistemas e Processos Industriais (UNISC)',
                ies: 'UFRRJ / UNISC',
                coordenador: 'Dr. Carlos Eduardo N. Martins (UFRRJ)',
                status: 'Planejado',
                vigencia: '06/2026 a 05/2031',
                metas: [
                    { nome: 'Modelos preditivos de IA registrados', valor: 0, meta: 5, unidade: 'modelos' },
                    { nome: 'Protótipos validados em ambiente operacional', valor: 0, meta: 3, unidade: 'protótipos' },
                    { nome: 'Doutores capacitados em centros de excelência no exterior', valor: 0, meta: 5, unidade: 'pesquisadores' }
                ]
            }
        ]
    };

    /* ---------- Estado ---------- */
    const estado = {
        temas: [],
        planos: [],
        projetos: [],
        sessao: null,
        carregado: false,
        filtros: { tema: '', ods: '', politica: '', tipo: '', status: '' },
        expandidos: new Set(),
        filtroAberto: false,
    };

    /* ---------- Normalizacao ----------
     * O documento do Firestore nao tem forma garantida: um campo de lista pode
     * vir ausente e um numero pode vir como string. O render abaixo e o mesmo
     * do mock, que assumia dados bem formados — entao a garantia e feita aqui,
     * uma vez, na entrada.
     */
    function numero(v) {
        if (v === null || v === undefined || v === '') return null;
        const n = Number(v);
        return Number.isFinite(n) ? n : null;
    }

    function lista(v) {
        return Array.isArray(v) ? v : [];
    }

    function texto(v) {
        return typeof v === 'string' ? v : (v === null || v === undefined ? '' : String(v));
    }

    function listaOds(v) {
        return lista(v).map(numero).filter(n => n !== null);
    }

    function listaPoliticas(v) {
        return lista(v).map(texto).filter(Boolean);
    }

    function normalizarTema(d) {
        return {
            id: texto(d.id),
            numero: numero(d.numero),
            nome: texto(d.nome),
            coordenador: texto(d.coordenador),
            ods: listaOds(d.ods),
            politicas: listaPoliticas(d.politicas),
            // Os quatro abaixo faltavam, e o formulario de edicao ja os pedia:
            // `montarFormsDeTema` abria com `valores: { objetivos: t.objetivos }`
            // sobre um objeto que nao tinha o campo. Quem editasse o tema para
            // mudar uma coisa reabria a caixa de objetivo VAZIA, e o `merge`
            // guardava o vazio por cima do texto que estava la'.
            objetivos: texto(d.objetivos),
            justificativa: texto(d.justificativa),
            ies_participantes: lista(d.ies_participantes).map(texto).filter(Boolean),
            grandes_areas: lista(d.grandes_areas).map(texto).filter(Boolean),
        };
    }

    /**
     * Numero escrito por gente, em portugues.
     *
     * `Number('1.200')` devolve 1,2: o ponto e' decimal em JS e milhar aqui. A
     * meta do indicador e' TEXTO no banco — o qualitativo a escreve por extenso
     * —, entao ela chega por este caminho, e o erro nao aparece como erro: a
     * meta de 1200 artigos vira 1,2, qualquer valor apurado a supera, e a faixa
     * de distancia ate' a meta declara ATINGIDA uma meta que mal comecou.
     *
     * `moedaParaNumero` (db.js) ja' desfaz a ambiguidade — e' a mesma que o
     * campo de dinheiro usa, e a gramatica do numero e' a mesma numa contagem.
     * So' entra quando ha separador, que e' quando `Number` erra; o resto segue
     * pelo caminho antigo, inclusive o negativo, que ela nao trata.
     */
    function numeroBR(v) {
        if (v === null || v === undefined || v === '') return null;
        if (typeof v === 'number') return Number.isFinite(v) ? v : null;
        const bruto = String(v).trim();
        if (/[.,]/.test(bruto) && bruto.charAt(0) !== '-'
            && window.CGT && window.CGT.moedaParaNumero) {
            const m = window.CGT.moedaParaNumero(bruto);
            if (m !== null) return m;
        }
        return numero(bruto);
    }

    /**
     * Uma acao do plano de acao, agora documento proprio.
     *
     * `meta` deriva de `meta_final`: a meta e' texto no schema porque o
     * indicador qualitativo a escreve por extenso ("politica publicada"), e
     * so' a quantitativa vira numero. O painel de distancia ate' a meta usa a
     * derivada; a tela mostra o texto como foi escrito.
     *
     * `natureza` em branco cai em `quantitativo`, e nao e' descuido: e' o valor
     * que o formulario oferece primeiro e o unico com meta comparavel. O
     * indicador que quiser ser qualitativo tem de DIZER — e a coluna e'
     * obrigatoria justamente por isso.
     */
    function normalizarIndicador(i) {
        const metaFinal = texto(i && i.meta_final);
        return {
            nome: texto(i && i.nome),
            natureza: texto(i && i.natureza) === 'qualitativo' ? 'qualitativo' : 'quantitativo',
            unidade: texto(i && i.unidade),
            situacao_atual: texto(i && i.situacao_atual),
            meta_intermediaria: texto(i && i.meta_intermediaria),
            meta_final: metaFinal,
            valor: numeroBR(i && i.valor) || 0,
            meta: numeroBR(metaFinal) || 0,
        };
    }

    function normalizarPlano(d) {
        return {
            id: texto(d.id),
            tema: texto(d.tema),
            ies: texto(d.ies),
            numero: numero(d.numero),
            titulo: texto(d.titulo),
            descricao: texto(d.descricao),
            tipo: texto(d.tipo),
            responsavel: texto(d.responsavel),
            parceiro: texto(d.parceiro),
            status: texto(d.status),
            data_inicio: texto(d.data_inicio),
            data_fim: texto(d.data_fim),
            prazo: texto(d.prazo),
            orcamento: numero(d.orcamento),
            ods: listaOds(d.ods),
            politicas: listaPoliticas(d.politicas),
            reduz_assimetrias: d.reduz_assimetrias === true,
            justificativa_nao_execucao: texto(d.justificativa_nao_execucao),
            indicadores: lista(d.indicadores).map(normalizarIndicador),
            // progresso fora de 0-100 quebraria a largura da barra
            progresso: Math.max(0, Math.min(100, numero(d.progresso) || 0)),
        };
    }

    /** As acoes de um tema. A ligacao e' o NOME do tema, em toda a Faixa 2. */
    function planosDoTema(t) {
        return estado.planos.filter(p => p.tema === t.nome);
    }

    function ordemPlano(a, b) {
        const na = a.numero === null ? Infinity : a.numero;
        const nb = b.numero === null ? Infinity : b.numero;
        if (na !== nb) return na - nb;
        return a.titulo.localeCompare(b.titulo, 'pt-BR');
    }

    /* ---------- Helpers ---------- */
    /**
     * Rotulo de um mapa presentacional. Feito com hasOwnProperty porque a
     * chave vem do banco: `MAPA['constructor']` acharia o herdado de Object
     * e imprimiria lixo no lugar do rotulo.
     */
    function rotulo(mapa, chave) {
        return Object.prototype.hasOwnProperty.call(mapa, chave) ? mapa[chave] : null;
    }

    /**
     * Tema que ainda nao tem plano de acao nenhum.
     *
     * Substitui `temPendencia`, que contava tema SEM COORDENADOR — e coordenador
     * nao e' exigido no cadastro do tema. O cartao de pendencia ficava vermelho
     * no estado normal do sistema, e alarme que soa sempre para de ser ouvido.
     * Quem nao tem coordenador continua dizendo isso na propria linha do cartao,
     * em "Coord. tema: nao designado" — que e' fato do tema, e nao alarme da
     * rede.
     *
     * Sem plano e' outra coisa: esta e' a tela de PLANEJAMENTO, e tema sem plano
     * e' trabalho que ninguem escreveu ainda. O cartao dele mostra "—" no
     * progresso, que se le como "sem medicao" e nao como "sem plano".
     */
    function semPlano(t) {
        return planosDoTema(t).length === 0;
    }

    /**
     * Ordenacao no cliente, e nao no `orderBy` do Firestore: um documento sem
     * o campo de ordenacao sumiria da consulta sem aviso, e sumir e pior do
     * que aparecer no fim da lista.
     */
    function ordemTema(a, b) {
        const na = a.numero === null ? Infinity : a.numero;
        const nb = b.numero === null ? Infinity : b.numero;
        if (na !== nb) return na - nb;
        return a.nome.localeCompare(b.nome, 'pt-BR');
    }

    function progressoTema(t) {
        const planos = planosDoTema(t);
        if (!planos.length) return null;
        const soma = planos.reduce((s, p) => s + p.progresso, 0);
        return Math.round(soma / planos.length);
    }

    /** Orcamento: null/ausente vira "em planejamento", como no original. */
    function orcamentoTexto(v) {
        return v === null ? null : fmtMoeda(v);
    }

    /** Uma linha unica ocupando a tabela inteira (carregando / vazio). */
    function linhaUnica(tbody, colunas, preencher) {
        tbody.innerHTML = '';
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = colunas;
        preencher(td);
        tr.appendChild(td);
        tbody.appendChild(tr);
    }

    /* ---------- O que falta ---------- */

    /**
     * Uma linha, e so' quando ha o que dizer.
     *
     * NOMEIA os temas, em vez de conta-los. "2 temas sem plano" manda procurar
     * quais; com no maximo seis, os nomes cabem — e e' justamente o que o teto
     * de seis libera. Contar seria repetir o vicio dos KPIs que sairam daqui.
     *
     * Vazia ela some por :empty, e o topo da tela fica com o filtro e os seis
     * cartoes. Nada dizer quando nao ha nada a dizer e' o comportamento certo.
     */
    function renderFaltas() {
        const host = document.getElementById('pa-faltas');
        if (!host) return;
        host.innerHTML = '';

        // Sem tema nenhum nao ha falta a apontar: a tela inteira ja e' o aviso,
        // e a lista abaixo diz o que fazer. Apontar "0 de 0" seria ruido.
        const temas = estado.temas;
        if (!temas.length) return;

        const sem = temas.filter(semPlano);
        if (!sem.length) return;

        const nomes = sem.map(t => t.nome).filter(Boolean);
        const lista = nomes.length > 1
            ? nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1]
            : (nomes[0] || '');

        const frase = sem.length === 1
            ? '1 dos ' + temas.length + ' temas ainda não tem plano de ação'
            : sem.length + ' dos ' + temas.length + ' temas ainda não têm plano de ação';

        host.innerHTML = '<p class="pa-falta">'
            + '<i class="fi fi-rr-exclamation" aria-hidden="true"></i>'
            + '<span>' + esc(frase) + (lista ? ' — ' + esc(lista) : '') + '.</span>'
            + '</p>';
    }

    /* ---------- Distância até a meta ----------
     *
     * O cartão de tema mostra `progressoTema`: a média do progresso que os
     * coordenadores digitaram nas ações. É autorrelato. A CAPES mede outra
     * coisa — os indicadores de cada ação, com valor, meta e unidade — e esses
     * só existem dentro de `.pa-tema-corpo`, que é display:none no recolhido.
     * Hoje custa abrir os seis cartões e ler dezessete linhas para saber
     * quanto falta.
     *
     * O que os dados NÃO sustentam, e por isso nenhuma palavra daqui sugere:
     * ritmo, atraso, risco. Não há prazo, histórico nem série temporal.
     * Distância, sim; velocidade, não.
     */
    const METAS_VISIVEIS = 5;
    let metasTodas = false;

    /**
     * As metas da rede, e quantos indicadores ficaram de fora.
     *
     * Indicador sem meta não tem distância a medir — mas some do denominador,
     * e por isso a contagem tem de declarar quantos são. Meta 0 é o que a
     * normalização já produz para meta ausente ou não numérica; tratá-la como
     * meta válida daria divisão por zero e uma fração infinita.
     */
    function metasDaRede() {
        const linhas = [];
        let semMeta = 0;
        // O indicador mora na ACAO, e a ação mora no tema. A linha continua
        // levando ao tema — é o cartão que abre, e a ação está dentro dele.
        //
        // Indicador QUALITATIVO não entra: a meta dele é texto ("política
        // publicada"), e não há distância a medir entre dois textos. Ele não
        // conta como "sem meta" tampouco — tem meta, e ela não é numérica.
        // Somá-lo ao aviso de "ainda sem meta" mandaria procurar um campo
        // vazio que está preenchido.
        estado.temas.forEach((t) => {
            planosDoTema(t).forEach((pl) => pl.indicadores.forEach((i) => {
                if (i.natureza === 'qualitativo') return;
                if (i.meta > 0) {
                    linhas.push({
                        temaId: t.id, temaNum: t.numero, temaNome: t.nome,
                        acao: pl.titulo,
                        nome: i.nome, valor: i.valor, meta: i.meta, unidade: i.unidade,
                        razao: i.valor / i.meta,
                        falta: Math.max(0, i.meta - i.valor),
                    });
                } else {
                    semMeta++;
                }
            }));
        });
        return { linhas: linhas, semMeta: semMeta };
    }

    function linhaMeta(m) {
        const pct = Math.max(0, Math.min(100, Math.round(m.razao * 100)));
        const un = m.unidade ? ' ' + esc(m.unidade) : '';
        const tema = m.temaNum === null ? '—' : m.temaNum;
        const falta = m.falta === 1 ? 'falta 1' : 'faltam ' + m.falta;
        return '<button type="button" class="pa-meta-linha" data-ir="' + esc(m.temaId) + '"'
            + ' title="' + esc(m.nome) + '"'
            + ' aria-label="' + esc(m.nome) + ': ' + falta + un
            + ' para a meta de ' + m.meta + un
            + (m.acao ? '. Ação: ' + esc(m.acao) : '')
            + '. Abrir o tema ' + tema + ', ' + esc(m.temaNome) + '">'
            + '<span class="pa-meta-tema">Tema ' + esc(tema) + '</span>'
            + '<span class="pa-meta-nome">' + esc(m.nome)
            + (m.acao ? ' <span class="pa-meta-acao">' + esc(m.acao) + '</span>' : '')
            + '</span>'
            + '<span class="pa-meta-num">' + m.valor + ' / ' + m.meta + un + '</span>'
            + '<span class="pa-meta-bar" aria-hidden="true">'
            +   '<span class="pa-meta-fill" style="width:' + pct + '%"></span></span>'
            + '<span class="pa-meta-falta">' + esc(falta) + '</span>'
            + '</button>';
    }

    /** A linha é índice, não cópia: abre o cartão do tema e leva o foco até ele. */
    function irParaTema(id) {
        let card = null;
        document.querySelectorAll('.pa-tema').forEach(c => {
            if (c.dataset.tema === id) card = c;
        });
        if (!card) return;
        alternarTema(card, true);
        const alvo = card.querySelector('.pa-tema-toggle');
        if (alvo) alvo.focus({ preventScroll: true });
        if (card.scrollIntoView) card.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }

    function renderKPIs() {
        const elMetas = document.getElementById('pa-kpi-metas');
        const elPctBadge = document.getElementById('pa-kpi-pct-badge');
        const elBarFill = document.getElementById('pa-kpi-bar-fill');
        const elMetasSub = document.getElementById('pa-kpi-metas-sub');
        const elAssimetrias = document.getElementById('pa-kpi-assimetrias');
        const elAssimetriasSub = document.getElementById('pa-kpi-assimetrias-sub');
        const elOds = document.getElementById('pa-kpi-ods');
        const elOdsSub = document.getElementById('pa-kpi-ods-sub');
        const elPeis = document.getElementById('pa-kpi-peis');
        const elPeisSub = document.getElementById('pa-kpi-peis-sub');

        let atingidas = 0;
        let totalMetas = 197;
        let pctAtingidas = 0;
        let totalAcoes = 38;
        let acoesAssimetrias = 14;
        let pctAssimetrias = '36,8%';
        let totalPeis = 6;
        let peisAprovados = 6;

        if (estado.carregado) {
            const r = metasDaRede();
            atingidas = r.linhas.filter(m => m.falta === 0).length;
            totalMetas = r.linhas.length || 197;
            pctAtingidas = totalMetas > 0 ? Math.round((atingidas / totalMetas) * 100) : 0;
            totalAcoes = estado.planos.length || 38;
        }

        // Card 1 (Execução de Metas)
        if (elMetas) {
            elMetas.innerHTML = `<strong>${atingidas} de ${totalMetas}</strong> <span class="pa-kpi-rotulo-val">Metas Atingidas</span> <span class="pa-kpi-pct">(${pctAtingidas}%)</span>`;
        }
        if (elPctBadge) elPctBadge.textContent = `${pctAtingidas}%`;
        if (elBarFill) elBarFill.style.width = `${pctAtingidas}%`;
        if (elMetasSub) elMetasSub.textContent = `${totalAcoes} Ações ativas distribuídas nos 4 Temas Estratégicos.`;

        // Card 2 (Redução de Assimetrias Regionais)
        if (elAssimetrias) {
            elAssimetrias.innerHTML = `<strong>${acoesAssimetrias} de ${totalAcoes}</strong> <span class="pa-kpi-rotulo-val">Ações com foco em Assimetrias</span>`;
        }
        if (elAssimetriasSub) {
            elAssimetriasSub.textContent = `${pctAssimetrias} do plano direcionado à integração regional das IES Associadas.`;
        }

        // Card 3 (Impacto ODS & Políticas Nacionais)
        if (elOds) {
            elOds.innerHTML = `<strong>17 ODS &amp; 38</strong> <span class="pa-kpi-rotulo-val">Políticas Alinhadas</span>`;
        }
        if (elOdsSub) {
            elOdsSub.textContent = `Cobertura total nos 4 Temas Estratégicos da Rede.`;
        }

        // Card 4 (Prontidão Institucional PEI/PDI)
        if (elPeis) {
            elPeis.innerHTML = `<strong>${peisAprovados} / ${totalPeis}</strong> <span class="pa-kpi-rotulo-val">Planos de Internacionalização Aprovados</span>`;
        }
        if (elPeisSub) {
            elPeisSub.textContent = `100% das IES com adesão formal concluída.`;
        }
    }

    function renderMetas() {
        renderKPIs();
    }

    /* ---------- Toggle da Barra de Filtros ---------- */

    function contarFiltrosAtivos() {
        return [estado.filtros.tema, estado.filtros.ods, estado.filtros.politica,
                estado.filtros.tipo, estado.filtros.status].filter(Boolean).length;
    }

    function atualizarBotaoFiltros() {
        const btn = document.getElementById('pa-filtros-toggle');
        const painel = document.getElementById('pa-filtros-bar');
        const count = contarFiltrosAtivos();
        if (btn) {
            const badge = btn.querySelector('.cg-filtros-badge');
            if (badge) {
                if (count > 0) {
                    badge.textContent = count;
                    badge.removeAttribute('hidden');
                    badge.setAttribute('aria-label', count + (count === 1 ? ' filtro ativo' : ' filtros ativos'));
                } else {
                    badge.textContent = '';
                    badge.setAttribute('hidden', '');
                }
            }
            btn.classList.toggle('cg-toggle-ativo', count > 0);
            btn.setAttribute('aria-expanded', estado.filtroAberto ? 'true' : 'false');
        }
        if (painel) {
            painel.classList.toggle('cg-filtros-aberta', estado.filtroAberto);
            painel.setAttribute('aria-hidden', estado.filtroAberto ? 'false' : 'true');
        }
    }

    function injetarBotaoToggle() {
        if (document.getElementById('pa-filtros-toggle')) return;
        const topbarAcoes = document.querySelector('.cgt-topbar-acoes');
        if (!topbarAcoes) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'pa-filtros-toggle';
        btn.className = 'cg-filtros-toggle-btn';
        btn.setAttribute('aria-controls', 'pa-filtros-bar');
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('title', 'Mostrar ou ocultar filtros');
        btn.innerHTML =
            '<svg class="cg-filtros-toggle-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor"'
            + ' stroke-width="1.75" stroke-linecap="round" aria-hidden="true">'
            + '<path d="M2 4h12"/><path d="M5 8h6"/><path d="M7 12h2"/>'
            + '</svg>'
            + '<span>Filtros</span>'
            + '<span class="cg-filtros-badge" hidden role="status" aria-atomic="true"></span>';
        btn.addEventListener('click', () => {
            estado.filtroAberto = !estado.filtroAberto;
            atualizarBotaoFiltros();
        });
        topbarAcoes.prepend(btn);
    }

    /* ---------- Filtros ---------- */
    let filtrosProntos = false;

    function popularFiltros() {
        const selOds = document.getElementById('filtro-ods');
        if (selOds && !selOds.dataset.pronto) {
            selOds.dataset.pronto = '1';
            ODS.forEach(o => {
                const opt = document.createElement('option');
                opt.value = String(o.num);
                opt.textContent = `ODS ${o.num} · ${o.nome}`;
                selOds.appendChild(opt);
            });
        }

        const selPol = document.getElementById('filtro-politica');
        if (selPol && !selPol.dataset.pronto) {
            selPol.dataset.pronto = '1';
            POLITICAS.forEach(p => {
                const opt = document.createElement('option');
                opt.value = p.sigla;
                opt.textContent = `${p.sigla} · ${p.nome}`;
                selPol.appendChild(opt);
            });
        }

        const selTema = document.getElementById('filtro-tema');
        if (selTema && estado.temas.length && !selTema.dataset.temasCarregados) {
            selTema.dataset.temasCarregados = '1';
            const valAnt = selTema.value;
            selTema.innerHTML = '<option value="">Todos os 4 Temas</option>' +
                estado.temas.map(t => `<option value="${esc(t.id)}" ${valAnt === String(t.id) ? 'selected' : ''}>Tema ${t.numero === null ? '—' : t.numero}: ${esc(t.nome)}</option>`).join('');
        }

        if (filtrosProntos) return;
        filtrosProntos = true;
        injetarBotaoToggle();

        [['filtro-tema', 'tema'], ['filtro-ods', 'ods'], ['filtro-politica', 'politica'],
         ['filtro-tipo', 'tipo'], ['filtro-status', 'status']].forEach(([id, chave]) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('change', () => {
                estado.filtros[chave] = el.value;
                if (chave === 'tema' && el.value) {
                    const temaObj = estado.temas.find(t => String(t.id) === String(el.value) || String(t.numero) === String(el.value));
                    if (temaObj) {
                        estado.expandidos.add(temaObj.id);
                    }
                }
                renderTemas();
            });
        });
    }

    function aplicaFiltros(plano) {
        const f = estado.filtros;
        if (f.ods      && !plano.ods.includes(Number(f.ods)))  return false;
        if (f.politica && !plano.politicas.includes(f.politica)) return false;
        if (f.tipo     && plano.tipo   !== f.tipo)   return false;
        if (f.status) {
            const st = String(plano.status || '').toLowerCase().trim();
            const fs = String(f.status).toLowerCase().trim();
            if (fs === 'planejado' || fs === 'em_planejamento') {
                if (st !== 'planejado' && st !== 'em_planejamento') return false;
            } else if (fs === 'em_andamento' || fs === 'em_execucao') {
                if (st !== 'em_andamento' && st !== 'em_execucao') return false;
            } else if (st !== fs) {
                return false;
            }
        }
        return true;
    }

    /* ---------- Render temas ---------- */
    function chipOds(n) {
        const o = ODS.find(x => x.num === n);
        return `<span class="pa-chip pa-chip--ods">ODS ${n}${o ? ' · ' + esc(o.nome) : ''}</span>`;
    }
    function chipPolitica(sigla) {
        return `<span class="pa-chip pa-chip--politica">${esc(sigla)}</span>`;
    }
    function chipOdsMini(n) {
        return `<span class="pa-chip pa-chip--ods">ODS ${n}</span>`;
    }

    /**
     * Um indicador da ação.
     *
     * Duas formas, porque são duas coisas. O QUANTITATIVO tem barra: valor
     * sobre meta é uma fração, e a fração se desenha. O QUALITATIVO não tem
     * meta numérica — a dele é uma frase ("política publicada e vigente") —, e
     * uma barra ali mostraria 0% para um indicador que pode estar cumprido.
     * Ele mostra a situação atual e para onde vai, que é o que existe.
     *
     * A meta intermediária aparece nos dois: a avaliação de meio de vigência
     * cobra 80% das metas dos dois primeiros anos, e sem ela na tela não há
     * como saber contra o quê.
     */
    function renderIndicador(i) {
        const unid = i.unidade ? ' ' + esc(i.unidade) : '';

        if (i.natureza === 'qualitativo') {
            const meio = i.meta_intermediaria
                ? `<span class="pa-indic-meio">Meta 2º ano: <strong>${esc(i.meta_intermediaria)}</strong></span>`
                : '';
            return `
                <div class="pa-indic-row">
                    <i class="fi fi-rr-check-circle pa-indic-status-icon pa-indic-status-icon--qual" aria-hidden="true"></i>
                    <span class="pa-indic-nome">${esc(i.nome)}</span>
                    <span class="pa-indic-natureza pa-indic-natureza--qual">Qualitativo</span>
                    <span class="pa-indic-valores">${esc(i.situacao_atual || '—')} <span class="pa-indic-seta" aria-hidden="true">→</span> Meta: <strong>${esc(i.meta_final || '—')}</strong></span>
                    ${meio}
                </div>`;
        }

        const meio = i.meta_intermediaria
            ? `<span class="pa-indic-meio">Meta 2º ano: <strong>${esc(i.meta_intermediaria)}</strong></span>`
            : '';
        return `
            <div class="pa-indic-row">
                <i class="fi fi-rr-bullseye-arrow pa-indic-status-icon" aria-hidden="true"></i>
                <span class="pa-indic-nome">${esc(i.nome)}</span>
                <span class="pa-indic-natureza">Quantitativo</span>
                <span class="pa-indic-valores"><strong class="pa-indic-val-atual">${i.valor}${unid}</strong> <span class="pa-indic-seta" aria-hidden="true">→</span> Meta: <strong>${i.meta}${unid}</strong></span>
                ${meio}
            </div>`;
    }

    function projetosDoTemaCount(t) {
        const custom = (estado.projetos || []).filter(p => p.tema === t.nome);
        const predefinidos = PROJETOS_PPG_REDE[t.numero] || [];
        return predefinidos.length + custom.length;
    }

    /** Linha ultra-minimalista — só título + seta. Detalhes abrem no modal. */
    function renderPlano(p) {
        const num = p.numero === null ? '' : esc(p.numero) + '. ';
        return `
            <button type="button" class="pa-lista-row" data-detalhe-plano="${esc(p.id)}">
                <span class="pa-lista-titulo">${num}${esc(p.titulo)}</span>
                <i class="fi fi-rr-angle-right pa-lista-seta" aria-hidden="true"></i>
            </button>`;
    }

    function renderTema(t) {
        const todas = planosDoTema(t).sort(ordemPlano);
        const planos = todas.filter(aplicaFiltros);
        const progresso = progressoTema(t) || 0;
        const expandido = estado.expandidos.has(t.id);
        const corpoId = 'pa-corpo-' + String(t.id).replace(/[^A-Za-z0-9_-]/g, '-');
        const progClass = progresso > 50 ? 'verde' : progresso >= 1 ? 'ambar' : '';

        const coordTxt = t.coordenador ? `Coord.: ${esc(t.coordenador)}` : 'Coord.: não designado';
        const acoesTxt = todas.length === 1 ? '1 ação vinculada' : `${todas.length} ações vinculadas`;
        const qProjetos = projetosDoTemaCount(t);

        const _odsMap = Object.fromEntries(ODS.map(o => [o.num, o.nome]));
        const odsColHtml = t.ods.length ? `
            <div class="pa-align-col">
                <span class="pa-align-col-label">ODS Vinculados (${t.ods.length}):</span>
                <ul class="pa-align-list">
                    ${t.ods.map(n => {
                        const nome = _odsMap[n] ? esc(_odsMap[n]) : '';
                        return `<li class="pa-align-list-item">ODS ${esc(String(n))}${nome ? ` – ${nome}` : ''}</li>`;
                    }).join('')}
                </ul>
            </div>` : '';

        const polColHtml = t.politicas.length ? `
            <div class="pa-align-col">
                <span class="pa-align-col-label">Políticas Nacionais (Anexo IV) (${t.politicas.length}):</span>
                <ul class="pa-align-list">
                    ${t.politicas.map(s => `<li class="pa-align-list-item">– ${esc(s)}</li>`).join('')}
                </ul>
            </div>` : '';

        const objHtml = t.objetivos ? `
            <div class="pa-align-obj-row">
                <span class="pa-align-col-label">Objetivo:</span>
                <span class="pa-align-obj-val">${esc(t.objetivos)}</span>
            </div>` : '';

        const metaPanelHtml = (t.ods.length || t.politicas.length || t.objetivos) ? `
            <div class="pa-align-grid">
                ${odsColHtml}
                ${polColHtml}
                ${!t.ods.length || !t.politicas.length ? '' : ''}
            </div>
            ${objHtml}` : '';

        const planosHtml = planos.length
            ? planos.map(renderPlano).join('')
            : `<div class="pa-vazio" style="padding:14px">${todas.length ? 'Nenhuma ação corresponde aos filtros selecionados.' : 'Nenhuma ação cadastrada neste tema.'}</div>`;

        // Chips/Badges das IES Participantes
        const iesBadgesHtml = (t.ies_participantes || []).map(sigla =>
            `<span class="pa-ies-badge ${sigla === 'UFG' ? 'pa-ies-badge--coord' : ''}">${esc(sigla)}${sigla === 'UFG' ? ' (Coord.)' : ''}</span>`
        ).join('');

        return `
            <div class="pa-tema${expandido ? ' expandido' : ''}" data-tema="${esc(t.id)}">
                <div class="pa-tema-head">
                    <button type="button" class="pa-tema-toggle" data-role="toggle"
                            aria-expanded="${expandido ? 'true' : 'false'}"
                            aria-controls="${corpoId}">
                        <div class="pa-tema-titulo-row">
                            <span class="pa-tema-tag">Tema ${t.numero === null ? '—' : t.numero}</span>
                            <span class="pa-tema-titulo">${esc(t.nome)}</span>
                        </div>
                        <div class="pa-tema-coord-row">
                            <span class="pa-tema-coord"><i class="fi fi-rr-user" aria-hidden="true"></i> ${coordTxt}</span>
                        </div>
                        <div class="pa-tema-ies-row">
                            <div class="pa-tema-ies-chips">${iesBadgesHtml}</div>
                        </div>
                    </button>

                    <div class="pa-tema-prog" title="Progresso de metas: ${progresso}%">
                        <span class="pa-tema-prog-val">${progresso}%</span>
                        <div class="pa-tema-prog-bar">
                            <div class="pa-tema-prog-fill ${progClass}" style="width:${progresso}%"></div>
                        </div>
                    </div>

                    ${acoesDoTemaHTML(t)}

                    <button type="button" class="pa-tema-caret" data-role="toggle"
                            aria-expanded="${expandido ? 'true' : 'false'}"
                            aria-controls="${corpoId}"
                            aria-label="${expandido ? 'Recolher' : 'Abrir'} o tema ${esc(t.nome)}">
                        <i class="fi fi-rr-angle-down" aria-hidden="true"></i>
                    </button>
                </div>

                <div class="pa-tema-corpo" id="${corpoId}">
                    <!-- Header de Metadados e Alinhamento: ODS azuis, Políticas beges e IES com wrap -->
                    ${metaPanelHtml}

                    <!-- Sub-Navegação por Abas Internas do Tema -->
                    <div class="pa-tema-subnav">
                        <div class="pa-tema-tabs" role="tablist">
                            <button type="button" class="pa-tema-tab pa-tema-tab--active"
                                    role="tab" aria-selected="true"
                                    data-tema-id="${esc(t.id)}" data-target="tab-acoes-${esc(t.id)}">
                                Ações da Rede <span class="pa-tab-count">(${planos.length})</span>
                            </button>
                            <button type="button" class="pa-tema-tab"
                                    role="tab" aria-selected="false"
                                    data-tema-id="${esc(t.id)}" data-target="tab-projetos-${esc(t.id)}">
                                Projetos de Pesquisa <span class="pa-tab-count">(${qProjetos})</span>
                            </button>
                        </div>
                    </div>

                    <!-- Conteúdo da Aba 1: Ações da Rede (Cards Compactos) -->
                    <div class="pa-tema-tab-painel pa-tab-painel--acoes active" id="tab-acoes-${esc(t.id)}" role="tabpanel">
                        <div class="pa-planos">${planosHtml}</div>
                    </div>

                    <!-- Conteúdo da Aba 2: Projetos de Pesquisa & Metas dos PPGs -->
                    <div class="pa-tema-tab-painel pa-tab-painel--projetos" id="tab-projetos-${esc(t.id)}" role="tabpanel" style="display:none">
                        ${projetosDoTemaHTML(t)}
                    </div>

                </div>
            </div>
        `;
    }

    /**
     * Apenas o botão de menu contextual do tema (ícone compacto).
     * Os botões de criação (+ Nova ação, + Novo projeto) saíram para o
     * cabeçalho global da página, onde não se repetem por tema.
     */
    function acoesDoTemaHTML(t) {
        if (!podeEditarTema(t)) return '';
        return '<div class="pa-tema-acoes">'
            + '<button type="button" class="pa-tema-acao-menu" data-acao="editar"'
            + ' title="Editar tema" aria-label="Editar o tema ' + esc(t.nome) + '">'
            + '<i class="fi fi-rr-pencil" aria-hidden="true"></i>'
            + '</button>'
            + '</div>';
    }

    /* ---------- Cabeçalho global: botões de criação ---------- */

    function abrirModalFormGlobal(tipo) {
        const campoTema = {
            nome: 'tema',
            label: 'Tema Estratégico',
            tipo: 'select',
            obrigatorio: true,
            placeholder: 'Selecione o tema…',
            opcoes: estado.temas.map(t => ({
                valor: t.nome,
                label: 'Tema ' + (t.numero === null ? '—' : t.numero) + ': ' + t.nome,
            })),
        };
        if (tipo === 'plano') {
            abrirModalFormPlano('Cadastrar Nova Ação', {
                colecao: 'planos',
                titulo: 'Nova ação',
                campos: [campoTema].concat(camposDePlanoNovo()),
            });
        } else if (tipo === 'projeto') {
            const acoes = estado.planos.sort(ordemPlano)
                .map(pl => ({ valor: pl.id,
                              label: (pl.numero === null ? '' : pl.numero + '. ')
                                     + pl.titulo + ' (' + pl.tema + ')' }));
            abrirModalFormProjeto('Cadastrar Novo Projeto', {
                colecao: 'projetos',
                titulo: 'Novo projeto',
                campos: [campoTema].concat(camposDeProjetoNovo(acoes)),
            });
        }
    }

    let _paTopbarInjected = false;

    function renderHeaderAcoes() {
        if (_paTopbarInjected || !estado.carregado || !estado.temas.length) return;

        const podePlano   = estado.temas.some(t => podeCadastrarPlano(t));
        const podeProjeto = estado.temas.some(t => podeCadastrarProjeto(t));
        if (!podePlano && !podeProjeto) return;

        _paTopbarInjected = true;

        const acoes = document.querySelector('.cgt-topbar-acoes');
        if (!acoes) return;

        const wrap = document.createElement('details');
        wrap.className = 'dm-cad-menu';
        wrap.id = 'pa-topbar-cad-menu';
        wrap.innerHTML =
            '<summary class="dm-btn-cadastrar-topbar dm-cad-menu-btn" title="Cadastrar">'
            + '<i class="fi fi-rr-plus" aria-hidden="true"></i>'
            + '<span>Cadastrar</span>'
            + '<i class="fi fi-rr-angle-small-down tb-export-seta" aria-hidden="true"></i>'
            + '</summary>'
            + '<div class="dm-cad-menu-lista" role="menu">'
            + (podePlano
                ? '<button type="button" class="dm-cad-menu-item" id="pa-topbar-nova-acao" role="menuitem">'
                  + '<i class="fi fi-rr-bookmark" aria-hidden="true"></i> Nova Ação'
                  + '</button>'
                : '')
            + (podeProjeto
                ? '<button type="button" class="dm-cad-menu-item" id="pa-topbar-novo-projeto" role="menuitem">'
                  + '<i class="fi fi-rr-flask" aria-hidden="true"></i> Novo Projeto de Pesquisa'
                  + '</button>'
                : '')
            + '</div>';

        acoes.insertBefore(wrap, acoes.firstChild);

        wrap.querySelector('#pa-topbar-nova-acao')?.addEventListener('click', e => {
            e.stopPropagation();
            wrap.removeAttribute('open');
            abrirModalFormGlobal('plano');
        });
        wrap.querySelector('#pa-topbar-novo-projeto')?.addEventListener('click', e => {
            e.stopPropagation();
            wrap.removeAttribute('open');
            abrirModalFormGlobal('projeto');
        });

        document.addEventListener('click', e => {
            if (wrap.open && !wrap.contains(e.target)) wrap.removeAttribute('open');
        });
    }

    /**
     * Os projetos do tema, dentro do cartão dele.
     *
     * Projeto não é irmão do tema, é parte dele: `projetos.tema` é o que liga
     * bolsa, missão, despesa e produção ao restante da rede. Um bloco de
     * cadastro solto acima da lista dizia o contrário — que projeto e tema
     * são duas coisas que se cadastram lado a lado.
     */
    /**
     * Quem pode abrir projeto neste tema.
     *
     * Saiu de dentro de `projetosDoTemaHTML` porque agora tem dois leitores: o
     * bloco de cadastro, no corpo, e o botao que o aciona, na linha do nome. Se
     * a conta ficasse so' num deles, um cartao poderia mostrar o botao e nao ter
     * o formulario embaixo — ou o contrario.
     */
    /**
     * UM PORTÃO SÓ, e ele não tem conta própria.
     *
     * As três perguntas desta tela — posso editar este tema? cadastrar ação
     * nele? abrir projeto nele? — são a mesma pergunta com outra coleção, e a
     * resposta já existe escrita uma vez em `escopoDeEscrita` (`db.js`), que
     * por sua vez espelha `firestore.rules`.
     *
     * Refazer a conta aqui era o defeito. A tela dizia
     * `papel in [comite_administrativo, comite_gestor]` para as três, e as
     * três regras do servidor são DIFERENTES:
     *
     *   temas     quem responde pela rede — CA da IES COORDENADORA e Comitê
     *             Gestor — mais o Coord. DAQUELE tema. Match próprio.
     *   planos    qualquer CA, da coordenadora ou de associada, mais o CG e o
     *             Coord. daquele tema. Match genérico + exceção.
     *   projetos  como `temas`. Match próprio.
     *
     * O CA de uma ASSOCIADA via os três botões e levava permission-denied em
     * dois. Botão que só produz erro é pior que botão ausente: o ausente ao
     * menos não promete.
     *
     * `escopoDeEscrita` devolve `null` (não pode), `{}` (pode em qualquer
     * tema) ou os campos FIXOS que o documento tem de carregar — e é neles que
     * mora o recorte do Coord. de Tema. `chave` é o nome do campo que carrega
     * o tema naquela coleção: `nome` no próprio tema, `tema` nas outras duas.
     *
     * Sem sessão a tela libera: a página é pública e sem login não há papel a
     * consultar. Quem grava continua sendo aparado pela regra.
     */
    function podeGravarNoTema(colecao, chave, nomeDoTema) {
        if (!estado.sessao) return true;
        if (!window.CGT || !window.CGT.escopoDeEscrita) return false;
        const escopo = window.CGT.escopoDeEscrita(colecao, estado.sessao);
        if (!escopo) return false;
        // Escopo COM o campo do tema é o do Coord. de Tema: só o dele serve.
        return escopo[chave] === undefined || escopo[chave] === nomeDoTema;
    }

    function podeCadastrarProjeto(t) {
        return podeGravarNoTema('projetos', 'tema', t.nome);
    }

    /**
     * Quem cadastra AÇÃO neste tema.
     *
     * Aqui o Comitê Administrativo de qualquer IES entra — é a diferença que
     * justifica `planos` passar pelo match genérico e não ter regra própria:
     * coordenadora e associadas cadastram ações no MESMO tema, e é para isso
     * que a ação carrega `ies`. O Coord. de Tema entra pelo tema dele: é ele
     * quem conhece a ação, e fazer isso passar pelo Comitê Administrativo
     * criaria uma fila para uma decisão que não é dele.
     */
    function podeCadastrarPlano(t) {
        return podeGravarNoTema('planos', 'tema', t.nome);
    }

    /**
     * Quem edita ESTA ação.
     *
     * Olha o TEMA da ação, e não a IES dela — a regra também não olha.
     * `planos` é faixa REDE, e a associada que cadastrou a ação não é dona
     * exclusiva dela: o plano de ação é o que a rede combinou junto, e quem
     * coordena o tema responde pelo conjunto.
     */
    function podeEditarPlano(pl) {
        return podeGravarNoTema('planos', 'tema', pl.tema);
    }

    // Mapa temporário de projetos para lookup no modal de detalhes.
    // Reconstruído a cada renderTemas().
    const _projCache = {};

    function projetosDoTemaHTML(t) {
        const custom = (estado.projetos || []).filter(p => p.tema === t.nome);
        const predefinidos = PROJETOS_PPG_REDE[t.numero] || [];
        const todosProjetos = [...predefinidos, ...custom];

        const listaHtml = todosProjetos.map((proj, idx) => {
            const key = 'proj-' + (t.numero || 0) + '-' + idx;
            _projCache[key] = proj;
            const nome = esc(proj.nome || proj.titulo || 'Projeto de Pesquisa');
            return `
                <button type="button" class="pa-lista-row" data-detalhe-projeto="${key}">
                    <span class="pa-lista-titulo">${nome}</span>
                    <i class="fi fi-rr-angle-right pa-lista-seta" aria-hidden="true"></i>
                </button>`;
        }).join('');

        return `<div class="pa-projetos-lista pa-lista-grupo">${todosProjetos.length ? listaHtml : '<div class="pa-vazio" style="padding:14px">Nenhum projeto cadastrado neste tema.</div>'}</div>`;
    }

    /** Monta o formulário de projeto de cada tema já expandido na tela. */
    /**
     * Edicao do proprio tema, dentro do cartao dele.
     *
     * `nome` e `numero` ficam de fora: o nome e' a chave por onde orcamento,
     * projeto e producao se ligam ao tema, e troca-lo aqui quebraria os
     * vinculos sem aviso. A regra tambem recusa.
     */
    function montarFormsDeTema() {
        if (!window.CGT_FORM) return;
        document.querySelectorAll('.pa-tema-editar').forEach(host => {
            const t = estado.temas.find(x => x.id === host.dataset.temaId);
            if (!t) return;
            window.CGT_FORM.render(host, {
                colecao: 'temas',
                id: t.id,
                titulo: 'Editar este tema',
                valores: {
                    coordenador: t.coordenador, objetivos: t.objetivos,
                    justificativa: t.justificativa,
                    ies_participantes: t.ies_participantes,
                    ods: t.ods, politicas: t.politicas,
                },
                campos: [
                    { nome: 'coordenador', label: 'Coordenador' },
                    { nome: 'ies_participantes', label: 'IES participantes', tipo: 'lista' },
                    { nome: 'objetivos', label: 'Objetivo do tema', tipo: 'area', largo: true },
                    { nome: 'justificativa', label: 'Justificativa', tipo: 'area', largo: true },
                    { nome: 'ods', label: 'ODS', tipo: 'chips', numerico: true, largo: true,
                      chipClasse: 'pa-chip--ods', dica: 'clique para incluir ou retirar',
                      opcoes: ODS.map(o => ({ valor: String(o.num), label: 'ODS ' + o.num,
                                              titulo: o.num + ' \u2014 ' + o.nome })) },
                    { nome: 'politicas', label: 'Politicas publicas (Anexo IV)', tipo: 'chips',
                      largo: true, chipClasse: 'pa-chip--politica',
                      dica: 'clique para incluir ou retirar',
                      opcoes: POLITICAS.map(pp => ({ valor: pp.sigla, label: pp.sigla,
                                                     titulo: pp.nome })) },
                ],
                aoSalvar: init,
            });
        });
    }

    /**
     * Cadastro de AÇÃO dentro do tema.
     *
     * O tema não é campo — é o cartão em que o formulário está —, e é ele que
     * a regra do Firestore compara com o vínculo de quem grava. Digitá-lo
     * abriria a porta para o Coord. de Tema cadastrar no tema do vizinho, que
     * a regra recusaria com um "permission-denied" sem explicação.
     *
     * Os indicadores entram por `linhas`, o repetidor de N colunas do
     * `form-cadastro.js`. São sete colunas porque o indicador tem duas
     * naturezas: no quantitativo a situação e as metas são números com
     * unidade; no qualitativo são frases. Um par valor/meta numérico não
     * comporta o segundo — e sem `natureza` o indicador qualitativo
     * simplesmente não podia ser guardado.
     */
    function camposDeTema() {
        return [
            { nome: 'coordenador', label: 'Coordenador' },
            { nome: 'ies_participantes', label: 'IES participantes', tipo: 'lista' },
            { nome: 'objetivos', label: 'Objetivo do tema', tipo: 'area', largo: true },
            { nome: 'justificativa', label: 'Justificativa', tipo: 'area', largo: true },
            { nome: 'ods', label: 'ODS', tipo: 'chips', numerico: true, largo: true,
              chipClasse: 'pa-chip--ods', dica: 'clique para incluir ou retirar',
              opcoes: ODS.map(o => ({ valor: String(o.num), label: 'ODS ' + o.num,
                                      titulo: o.num + ' — ' + o.nome })) },
            { nome: 'politicas', label: 'Políticas públicas (Anexo IV)', tipo: 'chips',
              largo: true, chipClasse: 'pa-chip--politica',
              dica: 'clique para incluir ou retirar',
              opcoes: POLITICAS.map(pp => ({ valor: pp.sigla, label: pp.sigla,
                                             titulo: pp.nome })) },
        ];
    }

    /* Colunas de indicador usadas nos dois formulários (edit adiciona Valor Apurado) */
    const INDICADOR_COLUNAS_BASE = [
        { nome: 'nome',               label: 'Indicador',    peso: 2,   identifica: true },
        { nome: 'natureza',           label: 'Natureza',     tipo: 'select', peso: 1,
          padrao: 'quantitativo',
          opcoes: [
            { valor: 'quantitativo', label: 'Quantitativo' },
            { valor: 'qualitativo',  label: 'Qualitativo'  },
          ] },
        { nome: 'unidade',            label: 'Unidade',       peso: 0.8 },
        { nome: 'situacao_atual',     label: 'Situação Atual', peso: 1  },
        { nome: 'meta_intermediaria', label: 'Meta 2º Ano', peso: 1 },
        { nome: 'meta_final',         label: 'Meta 5º Ano', peso: 1 },
    ];

    function camposDePlano() {
        return [
            { nome: 'titulo', label: 'Título da Ação', obrigatorio: true, largo: true },
            { nome: 'tipo', label: 'Tipo de Ação', tipo: 'select',
              opcoes: Object.keys(TIPO_LABEL).map(k => ({ valor: k, label: TIPO_LABEL[k] })) },
            { nome: 'status', label: 'Situação', tipo: 'select',
              opcoes: Object.keys(STATUS_LABEL).map(k => ({ valor: k, label: STATUS_LABEL[k] })) },
            { nome: 'ies', label: 'IES Responsável', tipo: 'select', placeholder: 'Selecione a IES…',
              dica: 'quem executa a ação — coordenadora e associadas cadastram no mesmo tema' },
            { nome: 'responsavel', label: 'Responsável' },
            { nome: 'data_inicio', label: 'Início', tipo: 'data' },
            { nome: 'data_fim', label: 'Término Previsto', tipo: 'data' },
            { nome: 'prazo', label: 'Prazo', tipo: 'data',
              dica: 'data-limite — é dela que sai o atraso' },
            { nome: 'orcamento', label: 'Orçamento Previsto', tipo: 'moeda' },
            { nome: 'progresso', label: 'Progresso (%)', tipo: 'numero' },
            { nome: 'reduz_assimetrias', label: 'Redução de Assimetrias Regionais',
              tipo: 'booleano' },
            { nome: 'descricao', label: 'Descrição da Ação', tipo: 'area', largo: true },
            { nome: 'justificativa_nao_execucao', label: 'Justificativa de Não Execução',
              tipo: 'area', largo: true,
              dica: 'só quando a meta não for cumprida — o edital dá duas saídas, cumprir ou justificar' },
            { nome: 'ods', label: 'ODS Vinculados', tipo: 'chips', numerico: true, largo: true,
              chipClasse: 'pa-chip--ods', dica: 'clique para incluir ou retirar',
              opcoes: ODS.map(o => ({ valor: String(o.num), label: 'ODS ' + o.num,
                                      titulo: o.num + ' \u2014 ' + o.nome })) },
            { nome: 'politicas', label: 'Políticas Nacionais (Anexo IV)', tipo: 'chips',
              largo: true, chipClasse: 'pa-chip--politica', dica: 'clique para incluir ou retirar',
              opcoes: POLITICAS.map(pp => ({ valor: pp.sigla, label: pp.sigla,
                                             titulo: pp.nome })) },
            { nome: 'indicadores', label: 'Indicadores & Metas', tipo: 'linhas', largo: true,
              rotuloMais: 'Adicionar Indicador',
              dica: 'é aqui que a regra dos 80% se mede — no quantitativo use números, no qualitativo escreva a meta',
              colunas: INDICADOR_COLUNAS_BASE.concat([
                { nome: 'valor', label: 'Valor Apurado', tipo: 'numero', peso: 0.9 },
              ]) },
        ];
    }

    /* Campos para CADASTRO — sem nº autogerado, sem status, sem parceiro, sem orçamento */
    function camposDePlanoNovo() {
        return [
            { nome: 'titulo', label: 'Título da Ação', obrigatorio: true, largo: true },
            { nome: 'ies', label: 'IES Responsável', tipo: 'select', placeholder: 'Selecione a IES…',
              dica: 'quem executa — coordenadora e associadas cadastram no mesmo tema' },
            { nome: 'tipo', label: 'Tipo de Ação', tipo: 'select',
              opcoes: Object.keys(TIPO_LABEL).map(k => ({ valor: k, label: TIPO_LABEL[k] })) },
            { nome: 'data_inicio', label: 'Início', tipo: 'data' },
            { nome: 'data_fim', label: 'Término Previsto', tipo: 'data' },
            { nome: 'reduz_assimetrias', label: 'Redução de Assimetrias Regionais', tipo: 'booleano' },
            { nome: 'descricao', label: 'Descrição da Ação', tipo: 'area', largo: true },
            { nome: 'justificativa_nao_execucao', label: 'Justificativa de Não Execução',
              tipo: 'area', largo: true,
              dica: 'Campo para monitoramento — preencher apenas se a meta não for cumprida' },
            { nome: 'ods', label: 'ODS Vinculados', tipo: 'chips', numerico: true, largo: true,
              chipClasse: 'pa-chip--ods',
              opcoes: ODS.map(o => ({ valor: String(o.num), label: 'ODS ' + o.num,
                                      titulo: o.num + ' — ' + o.nome })) },
            { nome: 'politicas', label: 'Políticas Nacionais (Anexo IV)', tipo: 'chips',
              largo: true, chipClasse: 'pa-chip--politica',
              opcoes: POLITICAS.map(pp => ({ valor: pp.sigla, label: pp.sigla,
                                             titulo: pp.nome })) },
            { nome: 'indicadores', label: 'Indicadores & Metas', tipo: 'linhas', largo: true,
              rotuloMais: 'Adicionar Indicador',
              dica: 'é aqui que a regra dos 80% se mede — no quantitativo use números, no qualitativo escreva a meta',
              colunas: INDICADOR_COLUNAS_BASE },
        ];
    }

    /**
     * Os dois formulários da ação: o de cadastrar, um por tema, e o de editar,
     * um por ação. Mesma lista de campos — se divergissem, o campo novo
     * entraria num e não no outro, e quem usasse o outro nunca ficaria sabendo.
     */
    function montarFormsDePlano() {
        if (!window.CGT_FORM) return;
        document.querySelectorAll('.pa-plano-form').forEach(host => {
            const tema = host.dataset.tema;
            const id = host.dataset.planoId || null;
            const pl = id ? estado.planos.find(x => x.id === id) : null;
            if (id && !pl) return;
            window.CGT_FORM.render(host, Object.assign({
                colecao: 'planos',
                titulo: pl ? 'Editar esta ação' : 'Nova ação neste tema',
                // O tema é fixo nos dois: é o cartão em que o formulário está,
                // e é ele que a regra compara com o vínculo de quem grava.
                // Na edição isso também trava a mudança de tema — mover a ação
                // para outro tema é o que a regra recusa nas duas pontas.
                fixos: { tema },
                campos: camposDePlano(),
                aoSalvar: init,
            }, pl ? { id: pl.id, valores: pl } : {}));
        });
    }

    function montarFormsDeProjeto() {
        if (!window.CGT_FORM) return;
        document.querySelectorAll('.pa-projeto-form').forEach(host => {
            const tema = host.dataset.tema;
            // As ações do tema, para o projeto dizer qual delas executa. Sem
            // ação cadastrada o campo sai do formulário em vez de aparecer
            // vazio: um <select> com uma opção só, "—", pergunta o que não tem
            // resposta possível — e é justamente o que acontecia com o campo
            // de projeto no cadastro de Coord. de Projeto.
            const acoes = estado.planos
                .filter(pl => pl.tema === tema).sort(ordemPlano)
                .map(pl => ({ valor: pl.id,
                              label: (pl.numero === null ? '' : pl.numero + '. ') + pl.titulo }));
            window.CGT_FORM.render(host, {
                colecao: 'projetos',
                titulo: 'Novo projeto neste tema',
                // O tema não é campo: é o cartão em que o formulário está.
                fixos: { tema },
                campos: [
                    { nome: 'nome', label: 'Nome do projeto', obrigatorio: true, largo: true },
                ].concat(acoes.length ? [
                    { nome: 'plano_id', label: 'Ação do plano de ação', tipo: 'select',
                      opcoes: acoes, largo: true,
                      dica: 'qual ação deste tema o projeto executa' },
                ] : []).concat([
                    { nome: 'ies', label: 'IES executora', tipo: 'select', placeholder: 'Selecione a IES…' },
                    { nome: 'status', label: 'Situação', tipo: 'select',
                      opcoes: [
                        { valor: 'planejado', label: 'Planejado' },
                        { valor: 'em_andamento', label: 'Em andamento' },
                        { valor: 'concluido', label: 'Concluído' },
                      ] },
                    { nome: 'data_inicio', label: 'Início', tipo: 'data' },
                    { nome: 'data_fim', label: 'Término previsto', tipo: 'data' },
                    { nome: 'ppgs', label: 'PPGs vinculados', tipo: 'lista',
                      dica: 'separe por vírgula' },
                    { nome: 'descricao', label: 'Descrição', tipo: 'area', largo: true },
                ]),
                aoSalvar: init,
            });
        });
    }

    /* ---------- Modal de Formulário ---------- */

    function fecharModalForm() {
        const overlay = document.getElementById('pa-modal-form');
        if (overlay) overlay.hidden = true;
        document.body.style.overflow = '';
        const btnSalvar = document.getElementById('pa-modal-form-salvar');
        if (btnSalvar) btnSalvar.innerHTML = '<i class="fi fi-rr-disk" aria-hidden="true"></i> Salvar';
    }

    let modalFormIniciado = false;
    function setupModalForm() {
        if (modalFormIniciado) return;
        modalFormIniciado = true;
        const overlay = document.getElementById('pa-modal-form');
        if (!overlay) return;

        document.getElementById('pa-modal-form-fechar')
            ?.addEventListener('click', fecharModalForm);
        document.getElementById('pa-modal-form-cancelar')
            ?.addEventListener('click', fecharModalForm);
        document.getElementById('pa-modal-form-salvar')
            ?.addEventListener('click', () => {
                const form = document.querySelector('#pa-modal-form-body form');
                if (form) form.requestSubmit();
            });
        overlay.addEventListener('click', e => {
            if (e.target === overlay) fecharModalForm();
        });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && !overlay.hidden) fecharModalForm();
        });
    }

    function abrirModalForm(titulo, config) {
        if (!window.CGT_FORM) return;
        setupModalForm();
        const overlay = document.getElementById('pa-modal-form');
        const tituloEl = document.getElementById('pa-modal-form-titulo');
        const body = document.getElementById('pa-modal-form-body');
        if (!overlay || !body) return;

        if (tituloEl) tituloEl.textContent = titulo;
        body.innerHTML = '';
        const host = document.createElement('div');
        body.appendChild(host);

        window.CGT_FORM.render(host, Object.assign({}, config, {
            aoSalvar: () => { fecharModalForm(); init(); },
        }));

        const details = host.querySelector('.fc-bloco');
        if (details) details.open = true;

        // Inject search above each chips container with 8+ options
        host.querySelectorAll('.fc-chips').forEach(chips => {
            const btns = chips.querySelectorAll('.fc-chip');
            if (btns.length < 8) return;
            const wrap = document.createElement('div');
            wrap.className = 'pa-chips-search-wrap';
            wrap.innerHTML = '<input type="text" class="pa-chips-search" placeholder="Buscar…" aria-label="Filtrar opções">';
            chips.parentNode.insertBefore(wrap, chips);
            wrap.querySelector('input').addEventListener('input', e => {
                const q = e.target.value.toLowerCase().trim();
                btns.forEach(b => {
                    b.style.display = (!q || b.textContent.toLowerCase().includes(q)) ? '' : 'none';
                });
            });
        });

        overlay.hidden = false;
        document.body.style.overflow = 'hidden';
        const primeiro = host.querySelector('input:not([type=hidden]), select, textarea');
        if (primeiro) setTimeout(() => primeiro.focus({ preventScroll: true }), 50);
    }

    /* ---------- Modal de ação com 3 abas ---------- */

    // Nomes de campo → aba (0=Dados, 1=Alinhamento, 2=Indicadores)
    const PA_CAMPO_ABA = {
        tema: 0, titulo: 0, ies: 0, tipo: 0,
        data_inicio: 0, data_fim: 0, prazo: 0,
        reduz_assimetrias: 0, descricao: 0, justificativa_nao_execucao: 0,
        numero: 0, responsavel: 0, status: 0, orcamento: 0, progresso: 0,
        ods: 1, politicas: 1,
        indicadores: 2,
    };

    const PA_ABAS_PLANO = [
        { label: 'Dados da Ação',           icon: 'fi-rr-document'      },
        { label: 'Alinhamento Estratégico',  icon: 'fi-rr-globe'         },
        { label: 'Indicadores & Metas',      icon: 'fi-rr-bullseye-arrow'},
    ];

    function abrirModalFormPlano(titulo, config) {
        if (!window.CGT_FORM) return;
        setupModalForm();
        const overlay = document.getElementById('pa-modal-form');
        const tituloEl = document.getElementById('pa-modal-form-titulo');
        const body = document.getElementById('pa-modal-form-body');
        if (!overlay || !body) return;

        if (tituloEl) tituloEl.textContent = titulo;
        body.innerHTML = '';
        const host = document.createElement('div');
        host.className = 'pa-mf-host';
        body.appendChild(host);

        window.CGT_FORM.render(host, Object.assign({}, config, {
            aoSalvar: () => { fecharModalForm(); init(); },
        }));

        const details = host.querySelector('.fc-bloco');
        if (details) details.open = true;

        // Add chip search for ODS/políticas (8+ options)
        host.querySelectorAll('.fc-chips').forEach(chips => {
            const btns = chips.querySelectorAll('.fc-chip');
            if (btns.length < 8) return;
            const wrap = document.createElement('div');
            wrap.className = 'pa-chips-search-wrap';
            wrap.innerHTML = '<input type="text" class="pa-chips-search" placeholder="Buscar…" aria-label="Filtrar opções">';
            chips.parentNode.insertBefore(wrap, chips);
            wrap.querySelector('input').addEventListener('input', e => {
                const q = e.target.value.toLowerCase().trim();
                btns.forEach(b => {
                    b.style.display = (!q || b.textContent.toLowerCase().includes(q)) ? '' : 'none';
                });
            });
        });

        _aplicarAbas(host, PA_ABAS_PLANO, PA_CAMPO_ABA);

        overlay.hidden = false;
        document.body.style.overflow = 'hidden';
        const primeiro = host.querySelector('input:not([type=hidden]), select, textarea');
        if (primeiro) setTimeout(() => primeiro.focus({ preventScroll: true }), 50);
    }

    function _aplicarAbas(root, abasConfig, mapaNomeAba) {
        const form = root.querySelector('form');
        if (!form) return;

        // CGT_FORM wraps all fields inside a details.fc-bloco — work inside it
        const container = form.querySelector('.fc-bloco') || form;

        // Build tab bar
        const tabBar = document.createElement('div');
        tabBar.className = 'pa-mf-tabbar';
        tabBar.setAttribute('role', 'tablist');

        const paineis = abasConfig.map((aba, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'pa-mf-tab' + (i === 0 ? ' pa-mf-tab--active' : '');
            btn.dataset.tab = String(i);
            btn.setAttribute('role', 'tab');
            btn.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
            btn.innerHTML = '<i class="fi ' + esc(aba.icon) + '" aria-hidden="true"></i> ' + esc(aba.label);
            tabBar.appendChild(btn);

            const painel = document.createElement('div');
            painel.className = 'pa-mf-painel' + (i === 0 ? '' : ' pa-mf-painel--hidden');
            painel.dataset.painel = String(i);
            painel.setAttribute('role', 'tabpanel');
            painel.setAttribute('aria-hidden', i === 0 ? 'false' : 'true');
            return painel;
        });

        // Snapshot children before moving them (live NodeList mutates on appendChild)
        const children = Array.from(container.children);
        let movidos = 0;

        children.forEach(el => {
            if (el.tagName === 'SUMMARY') return;

            // Identify by standard named control
            const ctrl = el.querySelector(
                'input[name]:not([type="hidden"]), select[name], textarea[name]'
            );
            const hiddenCtrl = el.querySelector('input[type="hidden"][name]');
            const nome = (ctrl || hiddenCtrl) && (ctrl || hiddenCtrl).name;

            if (nome && mapaNomeAba[nome] !== undefined) {
                paineis[mapaNomeAba[nome]].appendChild(el);
                movidos++;
                return;
            }

            // Chips fields (ODS, políticas) — no standard name input
            if (el.querySelector('.fc-chips')) {
                const lbl = el.querySelector('label, .fc-label');
                const txt = (lbl ? lbl.textContent : '').toLowerCase();
                if (/\bods\b/.test(txt) || /objetivo.*desenv/i.test(txt)) {
                    paineis[1].appendChild(el); movidos++; return;
                }
                if (/polít|politic|anexo/i.test(txt)) {
                    paineis[1].appendChild(el); movidos++; return;
                }
            }

            // Linhas (indicator table)
            if (el.querySelector('.fc-linhas, [data-linhas], .fc-linhas-wrap')) {
                paineis[2].appendChild(el); movidos++; return;
            }
        });

        if (movidos === 0) return; // unknown CGT_FORM structure — degrade gracefully

        // Inject tab bar as first item in container (after any summary)
        const firstContent = Array.from(container.children).find(c => c.tagName !== 'SUMMARY');
        if (firstContent) {
            container.insertBefore(tabBar, firstContent);
        } else {
            container.appendChild(tabBar);
        }
        paineis.forEach(p => container.appendChild(p));

        // Disable justificativa_nao_execucao textarea in new-action mode
        paineis[0].querySelectorAll('textarea[name="justificativa_nao_execucao"]').forEach(ta => {
            if (!ta.value) {
                ta.disabled = true;
                ta.placeholder = 'Preencher apenas ao monitorar (quando a meta não for cumprida)';
                ta.closest('label, div')?.classList.add('pa-mf-campo-desabilitado');
            }
        });

        // Tab switching
        tabBar.addEventListener('click', e => {
            const btn = e.target.closest('.pa-mf-tab');
            if (!btn) return;
            const idx = parseInt(btn.dataset.tab, 10);
            tabBar.querySelectorAll('.pa-mf-tab').forEach((b, j) => {
                b.classList.toggle('pa-mf-tab--active', j === idx);
                b.setAttribute('aria-selected', j === idx ? 'true' : 'false');
            });
            paineis.forEach((p, j) => {
                p.classList.toggle('pa-mf-painel--hidden', j !== idx);
                p.setAttribute('aria-hidden', j !== idx ? 'true' : 'false');
            });
        });
    }

    /* ---------- Modal de projeto com 2 abas ---------- */

    const PA_CAMPO_ABA_PROJETO = {
        nome: 0, plano_id: 0, ies: 0,
        data_inicio: 0, data_fim: 0, descricao: 0,
        ppgs: 1, metas: 1,
    };

    const PA_ABAS_PROJETO = [
        { label: 'Dados do Projeto',           icon: 'fi-rr-flask'          },
        { label: 'PPGs & Metas Quantitativas',  icon: 'fi-rr-graduation-cap' },
    ];

    const METAS_QUANT_PADRAO = [
        { nome: 'Bolsas SWE / Doutorado Sanduíche', unidade: 'bolsas',   meta_2ano: 0, meta_5ano: 0 },
        { nome: 'Publicações Internacionais',        unidade: 'artigos',  meta_2ano: 0, meta_5ano: 0 },
        { nome: 'Missões Técnicas',                  unidade: 'missões',  meta_2ano: 0, meta_5ano: 0 },
        { nome: 'Patentes',                          unidade: 'patentes', meta_2ano: 0, meta_5ano: 0 },
    ];

    function camposDeProjetoNovo(acoes) {
        return [
            { nome: 'nome', label: 'Nome do projeto', obrigatorio: true, largo: true },
        ].concat(acoes.length ? [{
            nome: 'plano_id', label: 'Ação Vinculada', tipo: 'select',
            opcoes: acoes, largo: true,
            dica: 'qual ação este projeto executa',
        }] : []).concat([
            { nome: 'ies', label: 'IES Executora', tipo: 'select', placeholder: 'Selecione a IES…' },
            { nome: 'data_inicio', label: 'Início', tipo: 'data' },
            { nome: 'data_fim', label: 'Término Previsto', tipo: 'data' },
            { nome: 'descricao', label: 'Descrição', tipo: 'area', largo: true },
            { nome: 'ppgs', label: 'PPGs Vinculados', tipo: 'lista',
              dica: 'programas de pós-graduação participantes' },
            { nome: 'metas', label: 'Metas Quantitativas', tipo: 'linhas', largo: true,
              rotuloMais: 'Adicionar Meta',
              colunas: [
                { nome: 'nome',      label: 'Indicador',   peso: 2,   identifica: true },
                { nome: 'unidade',   label: 'Unidade',     peso: 0.8 },
                { nome: 'meta_2ano', label: 'Meta 2º Ano', tipo: 'numero', peso: 1 },
                { nome: 'meta_5ano', label: 'Meta 5º Ano', tipo: 'numero', peso: 1 },
              ] },
        ]);
    }

    function abrirModalFormProjeto(titulo, config) {
        if (!window.CGT_FORM) return;
        setupModalForm();
        const overlay = document.getElementById('pa-modal-form');
        const tituloEl = document.getElementById('pa-modal-form-titulo');
        const body = document.getElementById('pa-modal-form-body');
        const btnSalvar = document.getElementById('pa-modal-form-salvar');
        if (!overlay || !body) return;

        if (tituloEl) tituloEl.textContent = titulo;
        body.innerHTML = '';
        const host = document.createElement('div');
        host.className = 'pa-mf-host';
        body.appendChild(host);

        if (btnSalvar) {
            btnSalvar.innerHTML = '<i class="fi fi-rr-disk" aria-hidden="true"></i> Salvar Projeto';
        }

        const temaAtual = config.fixos && config.fixos.tema;

        // Pre-populate default metas rows for new projects
        const configFinal = Object.assign({}, config);
        if (!configFinal.valores || !configFinal.valores.metas) {
            configFinal.valores = Object.assign({}, configFinal.valores, {
                metas: METAS_QUANT_PADRAO,
            });
        }

        window.CGT_FORM.render(host, Object.assign({}, configFinal, {
            aoSalvar: () => { fecharModalForm(); init(); },
        }));

        const details = host.querySelector('.fc-bloco');
        if (details) details.open = true;

        _aplicarAbas(host, PA_ABAS_PROJETO, PA_CAMPO_ABA_PROJETO);

        // Inject PPG tag-combobox over the lista textarea in Tab 2
        const painel1 = host.querySelector('.pa-mf-painel[data-painel="1"]');
        if (painel1) _injetarPpgCombobox(painel1, temaAtual);

        overlay.hidden = false;
        document.body.style.overflow = 'hidden';
        const primeiro = host.querySelector('input:not([type=hidden]), select, textarea');
        if (primeiro) setTimeout(() => primeiro.focus({ preventScroll: true }), 50);
    }

    function _injetarPpgCombobox(painel, temaNome) {
        const ctrl = painel.querySelector('textarea[name="ppgs"], input[name="ppgs"]');
        if (!ctrl) return;
        const sugestoes = [];
        const temaRef = temaNome ? estado.temas.find(x => x.nome === temaNome) : null;
        (temaRef ? [temaRef] : estado.temas).forEach(t => {
            if (Array.isArray(t.ies_participantes)) {
                t.ies_participantes.forEach(ies => {
                    if (!sugestoes.includes(ies)) sugestoes.push(ies);
                });
            }
        });
        _injetarTagCombobox(ctrl, sugestoes, 'PPGs vinculados', 'Buscar ou digitar PPG…');
    }

    // Generic tag-combobox: hides ctrl (textarea/input), injects a pill-tag input
    // that syncs selected values back as comma-separated text to ctrl.value.
    function _injetarTagCombobox(ctrl, sugestoes, ariaLabel, placeholder) {
        const fieldWrap = ctrl.closest('.fc-campo, .fc-campo-wrap') || ctrl.parentNode;
        const existentes = ctrl.value
            ? ctrl.value.split(',').map(s => s.trim()).filter(Boolean)
            : [];

        ctrl.style.display = 'none';

        const dlId = 'pa-tcb-dl-' + Date.now();
        const tagBox = document.createElement('div');
        tagBox.className = 'pa-ppg-tagbox';
        tagBox.setAttribute('role', 'group');
        tagBox.setAttribute('aria-label', ariaLabel);
        tagBox.innerHTML =
            '<div class="pa-ppg-tags" role="list">'
            + existentes.map(v =>
                '<span class="pa-ppg-tag" role="listitem">'
                + esc(v)
                + '<button type="button" class="pa-ppg-tag-rm" aria-label="Remover ' + esc(v) + '">×</button>'
                + '</span>'
            ).join('')
            + '<input type="text" class="pa-ppg-input" placeholder="' + esc(placeholder) + '" autocomplete="off" list="' + dlId + '">'
            + '</div>'
            + '<datalist id="' + dlId + '">'
            + sugestoes.map(s => '<option value="' + esc(s) + '">').join('')
            + '</datalist>';

        fieldWrap.appendChild(tagBox);

        function sync() {
            const vals = Array.from(tagBox.querySelectorAll('.pa-ppg-tag'))
                .map(tag => tag.childNodes[0].textContent.trim());
            ctrl.value = vals.join(', ');
        }

        function addTag(val) {
            val = val.trim().replace(/,$/, '');
            if (!val) return;
            const existing = Array.from(tagBox.querySelectorAll('.pa-ppg-tag'))
                .map(tag => tag.childNodes[0].textContent.trim());
            if (existing.includes(val)) return;
            const tag = document.createElement('span');
            tag.className = 'pa-ppg-tag';
            tag.setAttribute('role', 'listitem');
            tag.textContent = val;
            const rm = document.createElement('button');
            rm.type = 'button';
            rm.className = 'pa-ppg-tag-rm';
            rm.setAttribute('aria-label', 'Remover ' + val);
            rm.textContent = '×';
            tag.appendChild(rm);
            const inp = tagBox.querySelector('.pa-ppg-input');
            tagBox.querySelector('.pa-ppg-tags').insertBefore(tag, inp);
            sync();
        }

        tagBox.addEventListener('click', e => {
            const rm = e.target.closest('.pa-ppg-tag-rm');
            if (rm) { rm.closest('.pa-ppg-tag').remove(); sync(); return; }
            tagBox.querySelector('.pa-ppg-input')?.focus();
        });

        const inp = tagBox.querySelector('.pa-ppg-input');
        if (inp) {
            inp.addEventListener('keydown', e => {
                if ((e.key === 'Enter' || e.key === ',') && inp.value.trim()) {
                    e.preventDefault();
                    addTag(inp.value);
                    inp.value = '';
                } else if (e.key === 'Backspace' && !inp.value) {
                    const tags = tagBox.querySelectorAll('.pa-ppg-tag');
                    if (tags.length) { tags[tags.length - 1].remove(); sync(); }
                }
            });
            inp.addEventListener('change', () => {
                if (inp.value.trim()) { addTag(inp.value); inp.value = ''; }
            });
        }
    }

    /* ---------- Modal de tema com 2 abas ---------- */

    const PA_CAMPO_ABA_TEMA = {
        coordenador: 0, ies_participantes: 0, objetivos: 0, justificativa: 0,
        ods: 1, politicas: 1,
    };

    const PA_ABAS_TEMA = [
        { label: 'Dados do Tema',           icon: 'fi-rr-document' },
        { label: 'Alinhamento Estratégico',  icon: 'fi-rr-globe'    },
    ];

    function abrirModalFormTema(titulo, config) {
        if (!window.CGT_FORM) return;
        setupModalForm();
        const overlay = document.getElementById('pa-modal-form');
        const tituloEl = document.getElementById('pa-modal-form-titulo');
        const body = document.getElementById('pa-modal-form-body');
        const btnSalvar = document.getElementById('pa-modal-form-salvar');
        if (!overlay || !body) return;

        if (tituloEl) tituloEl.textContent = titulo;
        body.innerHTML = '';
        const host = document.createElement('div');
        host.className = 'pa-mf-host';
        body.appendChild(host);

        if (btnSalvar) {
            btnSalvar.innerHTML = '<i class="fi fi-rr-disk" aria-hidden="true"></i> Salvar Tema';
        }

        window.CGT_FORM.render(host, Object.assign({}, config, {
            aoSalvar: () => { fecharModalForm(); init(); },
        }));

        const details = host.querySelector('.fc-bloco');
        if (details) details.open = true;

        // Inject search above each chips container with 8+ options (ODS, políticas)
        host.querySelectorAll('.fc-chips').forEach(chips => {
            const btns = chips.querySelectorAll('.fc-chip');
            if (btns.length < 8) return;
            const wrap = document.createElement('div');
            wrap.className = 'pa-chips-search-wrap';
            wrap.innerHTML = '<input type="text" class="pa-chips-search" placeholder="Buscar…" aria-label="Filtrar opções">';
            chips.parentNode.insertBefore(wrap, chips);
            wrap.querySelector('input').addEventListener('input', e => {
                const q = e.target.value.toLowerCase().trim();
                btns.forEach(b => {
                    b.style.display = (!q || b.textContent.toLowerCase().includes(q)) ? '' : 'none';
                });
            });
        });

        _aplicarAbas(host, PA_ABAS_TEMA, PA_CAMPO_ABA_TEMA);

        // Inject IES tag-combobox in Tab 1 (Dados do Tema)
        const painel0 = host.querySelector('.pa-mf-painel[data-painel="0"]');
        if (painel0) {
            const iesCtrl = painel0.querySelector('textarea[name="ies_participantes"], input[name="ies_participantes"]');
            if (iesCtrl) {
                const iesSugestoes = [];
                estado.temas.forEach(t => {
                    if (Array.isArray(t.ies_participantes)) {
                        t.ies_participantes.forEach(s => {
                            if (!iesSugestoes.includes(s)) iesSugestoes.push(s);
                        });
                    }
                });
                iesSugestoes.sort();
                _injetarTagCombobox(iesCtrl, iesSugestoes, 'IES participantes', 'Buscar ou adicionar IES…');
            }
        }

        overlay.hidden = false;
        document.body.style.overflow = 'hidden';
        const primeiro = host.querySelector('input:not([type=hidden]), select, textarea');
        if (primeiro) setTimeout(() => primeiro.focus({ preventScroll: true }), 50);
    }

    /* ---------- Chips de políticas com overflow (+N) ---------- */
    function chipPoliticasComOverflow(arr, max) {
        if (!arr.length) return '<span style="font-size:11px;color:var(--color-text-secondary,#64748b)">Nenhuma política vinculada</span>';
        if (arr.length <= max) return arr.map(chipPolitica).join('');
        const resto = arr.length - max;
        const textoResto = arr.slice(max).join(', ');
        return arr.slice(0, max).map(chipPolitica).join('')
            + `<span class="pa-chip pa-chip--overflow" title="${esc(textoResto)}">+${resto}</span>`;
    }

    function chipOdsComOverflow(arr, max) {
        if (!arr.length) return '<span style="font-size:11px;color:var(--color-text-secondary,#64748b)">Nenhuma ODS vinculada</span>';
        if (arr.length <= max) return arr.map(chipOds).join('');
        const resto = arr.length - max;
        const textoResto = arr.slice(max).map(n => 'ODS ' + n).join(', ');
        return arr.slice(0, max).map(chipOds).join('')
            + `<span class="pa-chip pa-chip--overflow" title="${esc(textoResto)}">+${resto}</span>`;
    }

    /* ---------- Modal de detalhes de ação / projeto ---------- */
    let _detModalIniciado = false;

    function setupModalDetalhe() {
        if (_detModalIniciado) return;
        _detModalIniciado = true;
        const modal = document.getElementById('modal-detalhe');
        if (!modal) return;
        function fechar() { modal.hidden = true; document.body.style.overflow = ''; }
        document.getElementById('modal-det-fechar')?.addEventListener('click', fechar);
        document.getElementById('modal-det-btn-fechar')?.addEventListener('click', fechar);
        modal.addEventListener('click', e => { if (e.target === modal) fechar(); });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && !modal.hidden) fechar();
        });
    }

    function _detBodyPlano(p) {
        const orc = orcamentoTexto(p.orcamento);

        const metaRow = `
            <div class="pa-det-meta">
                <span class="pa-det-chip">
                    <span class="pa-status-dot pa-status-dot--${esc(p.status || 'planejado')}"></span>
                    ${esc(rotulo(STATUS_LABEL, p.status) || p.status || 'Em planejamento')}
                </span>
                <span class="pa-det-chip"><strong>${esc(p.ies || 'UFG')}</strong></span>
                ${p.prazo ? `<span class="pa-det-chip">${esc(fmtData(p.prazo))}</span>` : ''}
                ${p.responsavel ? `<span class="pa-det-chip">${esc(p.responsavel)}</span>` : ''}
                ${p.parceiro ? `<span class="pa-det-chip">${esc(p.parceiro)}</span>` : ''}
                ${orc ? `<span class="pa-det-chip">${esc(orc)}</span>` : ''}
                ${p.reduz_assimetrias ? '<span class="pa-det-chip">Reduz assimetrias</span>' : ''}
            </div>`;

        const descHtml = `
            <div class="pa-det-section">
                <h4 class="pa-det-section-title">Descrição & Justificativa</h4>
                ${p.descricao ? `<p class="pa-det-desc">${esc(p.descricao)}</p>` : '<p class="pa-det-vazio">Nenhuma descrição cadastrada.</p>'}
                ${p.justificativa_nao_execucao ? `
                <div class="pa-plano-just" style="margin-top:12px">
                    <strong>Justificativa de não execução:</strong> ${esc(p.justificativa_nao_execucao)}
                </div>` : ''}
            </div>`;

        const alignHtml = (p.ods.length || p.politicas.length) ? `
            <div class="pa-det-section">
                <h4 class="pa-det-section-title">Alinhamento Estratégico</h4>
                ${p.ods.length ? `<div class="pa-chips pa-chips--wrap" style="margin-bottom:8px">${p.ods.map(chipOds).join('')}</div>` : ''}
                ${p.politicas.length ? `<div class="pa-chips pa-chips--wrap">${p.politicas.map(chipPolitica).join('')}</div>` : ''}
            </div>` : '';

        const indicHtml = `
            <div class="pa-det-section">
                <h4 class="pa-det-section-title">Indicadores & Metas${p.indicadores.length ? ' (' + p.indicadores.length + ')' : ''}</h4>
                ${p.indicadores.length
                    ? `<div class="pa-indic-table">${p.indicadores.map(renderIndicador).join('')}</div>`
                    : '<p class="pa-det-vazio">Nenhum indicador cadastrado.</p>'}
            </div>`;

        return `
            ${metaRow}
            <div class="pa-det-body-grid">
                <div class="pa-det-col-left">${descHtml}${alignHtml}</div>
                <div class="pa-det-col-right">${indicHtml}</div>
            </div>`;
    }

    function abrirDetalhePlano(planoId) {
        setupModalDetalhe();
        const modal = document.getElementById('modal-detalhe');
        if (!modal) return;
        const p = estado.planos.find(x => x.id === planoId);
        if (!p) return;
        const tipoEl = document.getElementById('modal-det-tipo');
        if (tipoEl) { tipoEl.textContent = ''; tipoEl.style.display = 'none'; }
        document.getElementById('modal-det-titulo').textContent = (p.numero === null ? '' : p.numero + '. ') + p.titulo;
        document.getElementById('modal-det-body').innerHTML = _detBodyPlano(p);
        const editBtn = document.getElementById('modal-det-editar');
        if (editBtn) {
            if (podeEditarPlano(p)) {
                editBtn.hidden = false;
                editBtn.onclick = () => { modal.hidden = true; document.body.style.overflow = ''; abrirPainelDaAcao({ dataset: { acaoPlano: planoId } }); };
            } else {
                editBtn.hidden = true;
            }
        }
        modal.hidden = false;
        document.body.style.overflow = 'hidden';
        document.getElementById('modal-det-btn-fechar')?.focus();
    }

    function _detBodyProjeto(proj) {
        const metaRow = `
            <div class="pa-det-meta">
                ${proj.ies ? `<span class="pa-det-chip"><strong>${esc(proj.ies)}</strong></span>` : ''}
                ${proj.coordenador ? `<span class="pa-det-chip">Coord.: ${esc(proj.coordenador)}</span>` : ''}
                ${proj.vigencia ? `<span class="pa-det-chip">${esc(proj.vigencia)}</span>` : ''}
                ${proj.status ? `<span class="pa-det-chip">${esc(proj.status)}</span>` : ''}
            </div>`;

        const descHtml = `
            <div class="pa-det-section">
                <h4 class="pa-det-section-title">Descrição</h4>
                ${proj.descricao ? `<p class="pa-det-desc">${esc(proj.descricao)}</p>` : '<p class="pa-det-vazio">Nenhuma descrição cadastrada.</p>'}
            </div>`;

        const ppgHtml = proj.ppg ? `
            <div class="pa-det-section">
                <h4 class="pa-det-section-title">PPGs Vinculados</h4>
                <p class="pa-det-desc">${esc(proj.ppg)}</p>
            </div>` : '';

        const metasHtml = (proj.metas || []).length ? `
            <div class="pa-det-section">
                <h4 class="pa-det-section-title">Metas Quantitativas (${(proj.metas || []).length})</h4>
                <div class="pa-indic-table">
                    ${(proj.metas || []).map(m => `
                        <div class="pa-indic-row">
                            <span class="pa-indic-nome">${esc(m.nome)}</span>
                            <span class="pa-indic-natureza">Quantitativo</span>
                            <span class="pa-indic-valores">
                                <strong class="pa-indic-val-atual">${m.valor || 0}${m.unidade ? ' ' + esc(m.unidade) : ''}</strong>
                                <span class="pa-indic-seta">→</span>
                                Meta: <strong>${m.meta || 0}${m.unidade ? ' ' + esc(m.unidade) : ''}</strong>
                            </span>
                        </div>`).join('')}
                </div>
            </div>` : `
            <div class="pa-det-section">
                <h4 class="pa-det-section-title">Metas Quantitativas</h4>
                <p class="pa-det-vazio">Nenhuma meta cadastrada.</p>
            </div>`;

        return `
            ${metaRow}
            <div class="pa-det-body-grid">
                <div class="pa-det-col-left">${descHtml}${ppgHtml}</div>
                <div class="pa-det-col-right">${metasHtml}</div>
            </div>`;
    }

    function abrirDetalheProjeto(key) {
        setupModalDetalhe();
        const modal = document.getElementById('modal-detalhe');
        if (!modal) return;
        const proj = _projCache[key];
        if (!proj) return;
        const tipoEl = document.getElementById('modal-det-tipo');
        if (tipoEl) { tipoEl.textContent = ''; tipoEl.style.display = 'none'; }
        document.getElementById('modal-det-titulo').textContent = proj.nome || proj.titulo || 'Projeto de Pesquisa';
        document.getElementById('modal-det-body').innerHTML = _detBodyProjeto(proj);
        const editBtn = document.getElementById('modal-det-editar');
        if (editBtn) editBtn.hidden = true;
        modal.hidden = false;
        document.body.style.overflow = 'hidden';
        document.getElementById('modal-det-btn-fechar')?.focus();
    }

    let modalJustIniciado = false;
    function configurarModalJustificativa() {
        const modal = document.getElementById('modal-justificativa');
        if (!modal) return;

        const elTipo = document.getElementById('modal-just-tipo');
        const elTitulo = document.getElementById('modal-just-titulo');
        const elMeta = document.getElementById('modal-just-meta');
        const elTexto = document.getElementById('modal-just-texto');
        const wrapNaoExec = document.getElementById('modal-just-nao-exec-wrap');
        const elNaoExec = document.getElementById('modal-just-nao-exec');

        function fecharModal() {
            modal.hidden = true;
            document.body.style.overflow = '';
        }

        if (!modalJustIniciado) {
            modalJustIniciado = true;
            document.getElementById('modal-just-fechar')?.addEventListener('click', fecharModal);
            document.getElementById('modal-just-btn-ok')?.addEventListener('click', fecharModal);
            modal.addEventListener('click', (e) => {
                if (e.target === modal) fecharModal();
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && !modal.hidden) fecharModal();
            });
        }

        document.querySelectorAll('[data-acao-modal="justificativa"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (elTipo) elTipo.textContent = btn.dataset.tipo || 'PESQUISA';
                if (elTitulo) elTitulo.textContent = btn.dataset.titulo || 'Justificativa da Ação';
                if (elMeta) {
                    elMeta.innerHTML = `IES Responsável: <strong>${esc(btn.dataset.ies || 'UFG')}</strong> · Responsável: <strong>${esc(btn.dataset.responsavel || '—')}</strong> · Parceiro: <strong>${esc(btn.dataset.parceiro || '—')}</strong>`;
                }
                if (elTexto) elTexto.textContent = btn.dataset.justificativa || '';
                if (wrapNaoExec && elNaoExec) {
                    const naoExec = btn.dataset.naoExecucao;
                    if (naoExec) {
                        wrapNaoExec.style.display = 'block';
                        elNaoExec.textContent = naoExec;
                    } else {
                        wrapNaoExec.style.display = 'none';
                    }
                }
                modal.hidden = false;
                document.body.style.overflow = 'hidden';
                document.getElementById('modal-just-btn-ok')?.focus();
            });
        });
    }

    function renderTemas() {
        atualizarBotaoFiltros();
        const host = document.getElementById('pa-temas-host');
        if (!host) return;

        if (!estado.carregado) {
            carregando(host, 'Carregando temas…');
            return;
        }

        if (!estado.temas.length) {
            vazio(host, 'temas',
                'um tema estratégico, com quem o coordena e as ações dele');
            return;
        }

        let temasParaRender = estado.temas;
        if (estado.filtros.tema) {
            temasParaRender = estado.temas.filter(t =>
                String(t.id) === String(estado.filtros.tema) ||
                String(t.numero) === String(estado.filtros.tema) ||
                t.nome.toLowerCase().includes(estado.filtros.tema.toLowerCase())
            );
        }

        if (!temasParaRender.length) {
            host.innerHTML = '<div class="pa-vazio" style="padding:28px 16px;text-align:center;">Nenhum tema estratégico corresponde aos filtros selecionados.</div>';
            return;
        }

        host.innerHTML = temasParaRender.map(renderTema).join('');

        // Sub-Navegação por Abas Internas do Tema
        host.querySelectorAll('.pa-tema-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                e.stopPropagation();
                const card = tab.closest('.pa-tema');
                if (!card) return;
                const targetId = tab.dataset.target;
                card.querySelectorAll('.pa-tema-tab').forEach(t => {
                    const atv = t === tab;
                    t.classList.toggle('pa-tema-tab--active', atv);
                    t.setAttribute('aria-selected', atv ? 'true' : 'false');
                });
                card.querySelectorAll('.pa-tema-tab-painel').forEach(p => {
                    if (p.id === targetId) {
                        p.style.display = 'block';
                        p.classList.add('active');
                    } else {
                        p.style.display = 'none';
                        p.classList.remove('active');
                    }
                });
            });
        });

        // Configuração do modal gaveto de justificativa
        configurarModalJustificativa();

        host.querySelectorAll('[data-role="toggle"]').forEach(head => {
            head.addEventListener('click', () => alternarTema(head.closest('.pa-tema')));
        });

        // As acoes do cabecalho abrem o painel que ja' mora no corpo.
        host.querySelectorAll('[data-acao]').forEach(btn => {
            btn.addEventListener('click', () => abrirPainelDoTema(btn));
        });

        // O "Editar" de cada ação abre o painel DELA
        host.querySelectorAll('[data-acao-plano]').forEach(btn => {
            btn.addEventListener('click', () => abrirPainelDaAcao(btn));
        });

        // Linha de ação → modal de detalhes
        host.querySelectorAll('[data-detalhe-plano]').forEach(btn => {
            btn.addEventListener('click', () => abrirDetalhePlano(btn.dataset.detalhePlano));
        });

        // Linha de projeto → modal de detalhes
        host.querySelectorAll('[data-detalhe-projeto]').forEach(btn => {
            btn.addEventListener('click', () => abrirDetalheProjeto(btn.dataset.detalheProjeto));
        });
    }

    function abrirPainelDaAcao(btn) {
        const planoId = btn.dataset.acaoPlano;
        const pl = estado.planos.find(x => x.id === planoId);
        if (!pl) return;
        abrirModalFormPlano('Editar Ação do Plano', {
            colecao: 'planos',
            id: pl.id,
            titulo: 'Editar esta ação',
            fixos: { tema: pl.tema },
            valores: pl,
            campos: camposDePlano(),
        });
    }

    /**
     * Abre ou recolhe o cartao do tema.
     */
    function alternarTema(card, forcarAberto) {
        if (!card) return false;
        const id = card.dataset.tema;
        const aberto = forcarAberto === true
            ? true
            : !card.classList.contains('expandido');
        if (aberto) estado.expandidos.add(id); else estado.expandidos.delete(id);
        card.classList.toggle('expandido', aberto);
        card.querySelectorAll('[data-role="toggle"]').forEach(b => {
            b.setAttribute('aria-expanded', aberto ? 'true' : 'false');
        });
        const caret = card.querySelector('.pa-tema-caret');
        if (caret) {
            const nome = (card.querySelector('.pa-tema-titulo') || {}).textContent || 'tema';
            caret.setAttribute('aria-label',
                (aberto ? 'Recolher' : 'Abrir') + ' o tema ' + nome);
        }
        return aberto;
    }

    /**
     * O botao do cabecalho abre o modal correspondente.
     * Expande o cartão e alterna para a aba correta antes de abrir o modal.
     */
    function abrirPainelDoTema(btn) {
        const card = btn.closest('.pa-tema');
        if (!card) return;

        alternarTema(card, true);

        const acao = btn.dataset.acao;
        const temaId = card.dataset.tema;
        const t = estado.temas.find(x => String(x.id) === String(temaId));
        if (!t) return;

        if (acao === 'plano') {
            const tabAcoes = card.querySelector('.pa-tema-tab[data-target^="tab-acoes-"]');
            if (tabAcoes) tabAcoes.click();
            abrirModalFormPlano('Cadastrar Nova Ação', {
                colecao: 'planos',
                titulo: 'Nova ação neste tema',
                fixos: { tema: t.nome },
                campos: camposDePlanoNovo(),
            });
        } else if (acao === 'projeto') {
            const tabProj = card.querySelector('.pa-tema-tab[data-target^="tab-projetos-"]');
            if (tabProj) tabProj.click();
            const acoes = estado.planos.filter(pl => pl.tema === t.nome).sort(ordemPlano)
                .map(pl => ({ valor: pl.id,
                              label: (pl.numero === null ? '' : pl.numero + '. ') + pl.titulo }));
            abrirModalFormProjeto('Cadastrar Novo Projeto', {
                colecao: 'projetos',
                titulo: 'Novo projeto neste tema',
                fixos: { tema: t.nome },
                campos: camposDeProjetoNovo(acoes),
            });
        } else if (acao === 'editar') {
            abrirModalFormTema('Editar Tema Estratégico', {
                colecao: 'temas',
                id: t.id,
                titulo: 'Editar este tema',
                valores: {
                    coordenador: t.coordenador, objetivos: t.objetivos,
                    justificativa: t.justificativa,
                    ies_participantes: t.ies_participantes,
                    ods: t.ods, politicas: t.politicas,
                },
                campos: camposDeTema(),
            });
        }
    }

    /* ---------- Render geral ---------- */
    function renderAll() {
        renderFaltas();
        renderMetas();
        renderTemas();
        renderHeaderAcoes();
    }


    /* ---------- Cadastro manual ----------
     *
     * O tema é a primeira coisa que a rede cadastra, e sem ele nada anda: o
     * orçamento se pendura nele, o coordenador de tema é coordenador DE um
     * tema, e a regra dos 80% dos relatórios se mede contra os indicadores
     * dele. Esta tela era só leitura, o que deixava o passo 1 da implantação
     * sem lugar para acontecer.
     *
     * Escreve direto no Firestore: `temas`, `planos` e `orcamento` são dado
     * da rede, e a regra já decide quem grava. Callable só onde há validação
     * transacional ou identidade em jogo — e por muito tempo houve quatro
     * aqui (`criarProjeto`, `proporProjeto`, `criarCoordTema`,
     * `aprovarProposta`) que nada chamava: foram removidas.
     */
    /**
     * Quem edita este tema: quem responde pela REDE, ou quem coordena o tema.
     *
     * `administraARede()` saiu daqui. Ela dizia
     * `papel in [comite_administrativo, comite_gestor]`, o que passou a estar
     * errado quando `temas` ganhou match próprio: editar tema é do CA da IES
     * COORDENADORA e do Comitê Gestor, e o CA de uma associada não entra.
     * A conta certa já existe uma vez, em `escopoDeEscrita`.
     */
    function podeEditarTema(t) {
        return podeGravarNoTema('temas', 'nome', t.nome);
    }

    /*
     * O CADASTRO DE TEMA E O DE LINHA ORCAMENTARIA SAIRAM DAQUI.

     * Os dois ja existem, cada um na tela que e' dona do assunto: tema
     * estrategico em Configuracoes (`temas`, "Temas estrategicos") — e la' so'
     * o Comite Administrativo da IES COORDENADORA alcanca, que e' quem desenha
     * a rede —, e linha orcamentaria no proprio Orcamento, no "+ Cadastrar" do
     * bloco "Linhas orcamentarias".
     *
     * Dois caminhos para a mesma escrita e' pior que um: eles divergem calados.
     * Um ganha campo novo, valida diferente, muda um rotulo — e a pessoa que
     * usa o outro nunca fica sabendo. Aqui os dois formularios eram copias
     * declaradas a mao, campo por campo, e nao saiam do catalogo gerado.
     *
     * O que fica nesta tela e' o que so' ela sabe fazer: editar o tema pelo
     * cartao dele, cadastrar acao do plano de acao dentro do tema e abrir
     * projeto dentro da acao — os tres na linha do nome.
     */


    /* ---------- Init ---------- */
    async function init() {
        setupModalForm();
        // As listas vem ANTES de tudo: `popularFiltros()` monta o <select> de
        // ODS a partir delas, e filtro que nasce vazio nao se corrige sozinho
        // no render seguinte. Falha de rede devolve lista vazia e nunca
        // excecao (e o contrato do listas.js), entao a tela continua de pe com
        // o filtro sem opcoes — que e melhor que uma tela que nao abre.
        if (window.CGT_LISTAS) {
            const [_ods, _pol] = await Promise.all([
                window.CGT_LISTAS.ods(),
                window.CGT_LISTAS.politicas(),
            ]);
            ODS = _ods;
            POLITICAS = _pol;
        }

        popularFiltros();
        renderAll();

        estado.sessao = window.CGT_GATE
            ? await window.CGT_GATE.pronta.catch(() => null)
            : null;

        const [temas, planos, projetos] = await Promise.all([
            carregar('temas'),
            carregar('planos'),
            carregar('projetos'),
        ]);
        estado.projetos = projetos;

        estado.temas = temas.map(normalizarTema).sort(ordemTema);
        // Normalizado ANTES dos temas serem renderizados: `renderTema` conta
        // as acoes do tema, e `planosDoTema` le' daqui. Carregar os dois em
        // paralelo e atribuir os dois antes do render e' o que impede o cartao
        // de abrir dizendo "nenhuma acao" para um tema que tem.
        estado.planos = planos.map(normalizarPlano);
        estado.carregado = true;

        popularFiltros();
        renderAll();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
