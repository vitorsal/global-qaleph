/* ============================================================
 * plano-acao.js — Plano de Ação (CAPES Global · teste)
 *
 * Porte de /assets/js/plano-acao-mock.js. A logica de render e a mesma;
 * o que mudou:
 *   - os blocos TEMAS e PEI_POR_REDE (dados ficticios) sairam. Os temas
 *     estrategicos vem da colecao `cgt_plano_acao`, um documento por tema,
 *     com `planos` e `indicadores` embutidos no proprio documento; os PEI
 *     vem de `cgt_plano_acao_pei`, um documento por IES;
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
 * Schema de cgt_plano_acao/{id} — um documento por tema estrategico:
 *   numero (number), nome, coordenador (string|null),
 *   ods (number[]), politicas (string[] de siglas),
 *   indicadores: [{ nome, valor (number), meta (number), unidade }],
 *   planos: [{ tipo, titulo, responsavel, status, parceiro,
 *              ods (number[]), politicas (string[]), orcamento (number|null),
 *              progresso (number 0-100) }]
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
        projeto_pesquisa:  'Projeto de pesquisa',
        missao_tecnica:    'Missão técnica',
        workshop:          'Workshop',
        processo_seletivo: 'Processo seletivo',
        publicacao:        'Publicação',
        edital_interno:    'Edital interno',
        outro:             'Outro',
    };

    const STATUS_LABEL = {
        em_planejamento: 'Em planejamento',
        em_execucao:     'Em execução',
        concluido:       'Concluído',
        cancelado:       'Cancelado',
    };

    const PEI_STATUS = {
        aprovado: { label: 'Aprovado',   cls: 'pa-pei-badge-aprovado' },
        enviado:  { label: 'Enviado',    cls: 'pa-pei-badge-enviado'  },
        revisao:  { label: 'Em revisão', cls: 'pa-pei-badge-revisao'  },
        pendente: { label: 'Pendente',   cls: 'pa-pei-badge-pendente' },
    };

    /* ---------- Estado ---------- */
    const estado = {
        temas: [],
        pei: [],
        carregado: false,
        filtros: { ods: '', politica: '', tipo: '', status: '' },
        expandidos: new Set(),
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
            indicadores: lista(d.indicadores).map(i => ({
                nome: texto(i && i.nome),
                valor: numero(i && i.valor) || 0,
                meta: numero(i && i.meta) || 0,
                unidade: texto(i && i.unidade),
            })),
            planos: lista(d.planos).map(p => ({
                tipo: texto(p && p.tipo),
                titulo: texto(p && p.titulo),
                responsavel: texto(p && p.responsavel),
                status: texto(p && p.status),
                parceiro: texto(p && p.parceiro),
                ods: listaOds(p && p.ods),
                politicas: listaPoliticas(p && p.politicas),
                orcamento: numero(p && p.orcamento),
                // progresso fora de 0-100 quebraria a largura da barra
                progresso: Math.max(0, Math.min(100, numero(p && p.progresso) || 0)),
            })),
        };
    }

    function normalizarPei(d) {
        return {
            id: texto(d.id),
            ies: texto(d.ies),
            papel: texto(d.papel),
            status: rotulo(PEI_STATUS, d.status) ? d.status : 'pendente',
            data_envio: texto(d.data_envio),
            arquivo: texto(d.arquivo),
            tamanho: texto(d.tamanho),
        };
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
        return t.planos.length === 0;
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

    function ordemPei(a, b) {
        return a.ies.localeCompare(b.ies, 'pt-BR');
    }

    function progressoTema(t) {
        if (!t.planos.length) return null;
        const soma = t.planos.reduce((s, p) => s + p.progresso, 0);
        return Math.round(soma / t.planos.length);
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
     * coordenadores digitaram nos planos. É autorrelato. A CAPES mede outra
     * coisa — os indicadores do tema, com valor, meta e unidade — e esses só
     * existem dentro de `.pa-tema-corpo`, que é display:none no recolhido.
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
        estado.temas.forEach(t => t.indicadores.forEach(i => {
            if (i.meta > 0) {
                linhas.push({
                    temaId: t.id, temaNum: t.numero, temaNome: t.nome,
                    nome: i.nome, valor: i.valor, meta: i.meta, unidade: i.unidade,
                    razao: i.valor / i.meta,
                    falta: Math.max(0, i.meta - i.valor),
                });
            } else {
                semMeta++;
            }
        }));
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
            + '. Abrir o tema ' + tema + ', ' + esc(m.temaNome) + '">'
            + '<span class="pa-meta-tema">Tema ' + esc(tema) + '</span>'
            + '<span class="pa-meta-nome">' + esc(m.nome) + '</span>'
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

    function renderMetas() {
        const sec = document.getElementById('pa-metas');
        const host = document.getElementById('pa-metas-lista');
        const conta = document.getElementById('pa-metas-conta');
        const pe = document.getElementById('pa-metas-pe');
        if (!sec || !host || !conta || !pe) return;

        host.innerHTML = '';
        pe.innerHTML = '';

        // Antes de ler, e sem tema, a faixa não existe. Nada de "0 de 0", nada
        // de esqueleto: nenhuma tela afirma ausência sem ter lido.
        if (!estado.carregado || !estado.temas.length) { sec.hidden = true; return; }

        const r = metasDaRede();
        // Nenhuma meta e nenhum indicador sem meta: não há o que declarar, e a
        // linha de faltas já nomeou os temas que não têm plano.
        if (!r.linhas.length && !r.semMeta) { sec.hidden = true; return; }
        sec.hidden = false;

        const atingidas = r.linhas.filter(m => m.falta === 0).length;
        const partes = [r.linhas.length
            ? atingidas + ' de ' + r.linhas.length + ' metas atingidas'
            : 'nenhuma meta cadastrada'];
        if (r.semMeta) {
            partes.push(r.semMeta === 1
                ? '1 indicador ainda sem meta'
                : r.semMeta + ' indicadores ainda sem meta');
        }
        conta.textContent = partes.join(' · ');

        // Mais distante = menor fração do caminho andado. É a única comparação
        // possível entre unidades diferentes: 0/4 patentes está mais longe que
        // 9/45 artigos, ainda que 36 seja maior que 4. Empate em fração
        // desempata pelo buraco absoluto, depois pelo número do tema — ordem
        // estável, senão a lista dança a cada leitura.
        const abertas = r.linhas.filter(m => m.falta > 0).sort((a, b) => {
            if (a.razao !== b.razao) return a.razao - b.razao;
            if (a.falta !== b.falta) return b.falta - a.falta;
            const na = a.temaNum === null ? Infinity : a.temaNum;
            const nb = b.temaNum === null ? Infinity : b.temaNum;
            if (na !== nb) return na - nb;
            return String(a.nome).localeCompare(String(b.nome), 'pt-BR');
        });
        // Todas atingidas: a contagem no cabeçalho já disse, e a lista some.
        if (!abertas.length) return;

        const cortar = !metasTodas && abertas.length > METAS_VISIVEIS;
        const vistas = cortar ? abertas.slice(0, METAS_VISIVEIS) : abertas;
        host.innerHTML = vistas.map(linhaMeta).join('');

        // O corte é caminho, e não aviso: quem quiser a lista inteira clica.
        // Um rótulo dizendo "mais 6" sem levar a lugar nenhum seria texto morto.
        const resto = abertas.length - vistas.length;
        if (cortar || metasTodas) {
            pe.innerHTML = '<button type="button" class="pa-metas-mais">'
                + (cortar
                    ? (resto === 1 ? 'mostrar a outra meta em aberto'
                                   : 'mostrar as outras ' + resto + ' metas em aberto')
                    : 'mostrar só as ' + METAS_VISIVEIS + ' mais distantes')
                + '</button>';
            pe.querySelector('.pa-metas-mais').addEventListener('click', () => {
                metasTodas = !metasTodas;
                renderMetas();
                const b = document.querySelector('#pa-metas-pe .pa-metas-mais');
                if (b) b.focus();
            });
        }

        host.querySelectorAll('[data-ir]').forEach(b => {
            b.addEventListener('click', () => irParaTema(b.dataset.ir));
        });
    }

    /* ---------- Filtros ---------- */
    function popularFiltros() {
        const selOds = document.getElementById('filtro-ods');
        if (selOds) {
            ODS.forEach(o => {
                const opt = document.createElement('option');
                opt.value = String(o.num);
                opt.textContent = `ODS ${o.num} · ${o.nome}`;
                selOds.appendChild(opt);
            });
        }
        const selPol = document.getElementById('filtro-politica');
        if (selPol) {
            POLITICAS.forEach(p => {
                const opt = document.createElement('option');
                opt.value = p.sigla;
                opt.textContent = `${p.sigla} · ${p.nome}`;
                selPol.appendChild(opt);
            });
        }

        [['filtro-ods', 'ods'], ['filtro-politica', 'politica'],
         ['filtro-tipo', 'tipo'], ['filtro-status', 'status']].forEach(([id, chave]) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('change', () => {
                estado.filtros[chave] = el.value;
                renderTemas();
            });
        });
    }

    function aplicaFiltros(plano) {
        const f = estado.filtros;
        if (f.ods      && !plano.ods.includes(Number(f.ods)))  return false;
        if (f.politica && !plano.politicas.includes(f.politica)) return false;
        if (f.tipo     && plano.tipo   !== f.tipo)   return false;
        if (f.status   && plano.status !== f.status) return false;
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

    function renderIndicador(i) {
        const pct = i.meta > 0 ? Math.max(0, Math.min(100, Math.round((i.valor / i.meta) * 100))) : 0;
        const unid = i.unidade ? ' ' + esc(i.unidade) : '';
        return `
            <div class="pa-indicador">
                <div class="pa-indicador-nome">${esc(i.nome)}</div>
                <div class="pa-indicador-valores">${i.valor}${unid} / ${i.meta}${unid}</div>
                <div class="pa-indicador-bar"><div class="pa-indicador-fill" style="width:${pct}%"></div></div>
                <div class="pa-indicador-pct">${pct}%</div>
            </div>
        `;
    }

    function renderPlano(p) {
        const metaPartes = [`Resp.: ${esc(p.responsavel || '—')}`];
        if (p.parceiro) metaPartes.push(`Parceiro: ${esc(p.parceiro)}`);
        if (p.status)   metaPartes.push(esc(rotulo(STATUS_LABEL, p.status) || p.status));

        const chipsHtml = (p.ods.length || p.politicas.length)
            ? `<div class="pa-plano-chips">
                ${p.ods.map(chipOdsMini).join('')}
                ${p.politicas.map(chipPolitica).join('')}
               </div>`
            : '';

        const orc = orcamentoTexto(p.orcamento);
        const orcHtml = orc
            ? `<div class="pa-plano-orc">${esc(orc)}</div>`
            : `<div class="pa-plano-orc pa-plano-orc--vazio">em planejamento</div>`;

        return `
            <div class="pa-plano">
                <span class="pa-plano-tipo">${esc(rotulo(TIPO_LABEL, p.tipo) || p.tipo || '—')}</span>
                <div class="pa-plano-info">
                    <div class="pa-plano-titulo">${esc(p.titulo)}</div>
                    <div class="pa-plano-meta">${metaPartes.join(' · ')}</div>
                    ${chipsHtml}
                </div>
                ${orcHtml}
            </div>
        `;
    }

    function renderTema(t) {
        const planos = t.planos.filter(aplicaFiltros);
        const progresso = progressoTema(t);
        const expandido = estado.expandidos.has(t.id);
        // O `aria-controls` precisa de um id, e o id do tema vem do Firestore:
        // sanitizado para nao carregar espaco nem pontuacao que quebre a
        // referencia.
        const corpoId = 'pa-corpo-' + String(t.id).replace(/[^A-Za-z0-9_-]/g, '-');
        const progClass = progresso === null ? '' : (progresso > 50 ? 'verde' : progresso >= 1 ? 'ambar' : '');

        // Sem chip de pendencia: coordenador nao e' exigido no cadastro, e o
        // cartao inteiro ficava com tarja vermelha no estado normal. A linha
        // abaixo ja diz "nao designado", que e' o fato sem o alarme.
        const rotChips = '';
        const coordTxt = t.coordenador ? `Coord. tema: ${esc(t.coordenador)}` : 'Coord. tema: não designado';
        const metaTxt = `${coordTxt} · ${t.ods.length} ODS · ${t.politicas.length} políticas · ${t.planos.length} planos de ação`;

        const chipsOdsPol = (t.ods.length || t.politicas.length)
            ? `<div class="pa-chips">
                ${t.ods.map(chipOds).join('')}
                ${t.politicas.map(chipPolitica).join('')}
               </div>`
            : '';

        const indicadoresHtml = t.indicadores.length
            ? `<div class="pa-secao-titulo">Indicadores mensuráveis do tema</div>
               <div class="pa-indicadores">${t.indicadores.map(renderIndicador).join('')}</div>`
            : '';

        const planosHtml = planos.length
            ? planos.map(renderPlano).join('')
            : `<div class="pa-vazio" style="padding:14px">${t.planos.length ? 'Nenhum plano corresponde aos filtros.' : 'Nenhum plano cadastrado neste tema.'}</div>`;

        return `
            <div class="pa-tema${expandido ? ' expandido' : ''}" data-tema="${esc(t.id)}">
                <div class="pa-tema-head">
                    <!--
                      O CABECALHO DEIXOU DE SER UM BOTAO SO'.

                      Era um botao unico envolvendo tudo, e por isso as acoes do
                      tema moravam no fim do corpo: botao nao aninha dentro de
                      botao — o HTML e invalido e o clique de dentro nunca chega.
                      Para "Editar tema" e "Novo projeto" subirem para a linha do
                      nome, o disclosure encolheu ao bloco de texto, e as acoes
                      viraram irmas dele.

                      Sao span com display:block, e nao div: o conteudo de um
                      botao e conteudo de frase, e div ali nunca foi valido — so
                      tolerado.
                    -->
                    <button type="button" class="pa-tema-toggle" data-role="toggle"
                            aria-expanded="${expandido ? 'true' : 'false'}"
                            aria-controls="${corpoId}">
                        <span class="pa-tema-rot">
                            <span>Tema ${t.numero === null ? '—' : t.numero} · aprovado pela CAPES</span>
                            ${rotChips}
                        </span>
                        <span class="pa-tema-titulo">${esc(t.nome)}</span>
                        <span class="pa-tema-meta">${metaTxt}</span>
                    </button>
                    ${acoesDoTemaHTML(t)}
                    <div class="pa-tema-prog">
                        <div class="pa-tema-prog-val">${progresso === null ? '—' : progresso + '%'}</div>
                        <div class="pa-tema-prog-bar">
                            <div class="pa-tema-prog-fill ${progClass}" style="width:${progresso || 0}%"></div>
                        </div>
                    </div>
                    <button type="button" class="pa-tema-caret" data-role="toggle"
                            aria-expanded="${expandido ? 'true' : 'false'}"
                            aria-controls="${corpoId}"
                            aria-label="${expandido ? 'Recolher' : 'Abrir'} o tema ${esc(t.nome)}">
                        <i class="fi fi-rr-angle-down" aria-hidden="true"></i>
                    </button>
                </div>
                <div class="pa-tema-corpo" id="${corpoId}">
                    ${chipsOdsPol}
                    ${indicadoresHtml}
                    <div class="pa-planos-head">
                        <h3>Planos de ação (${planos.length})</h3>
                    </div>
                    <div class="pa-planos">${planosHtml}</div>
                    ${projetosDoTemaHTML(t)}
                    ${podeEditarTema(t) ? '<div class="pa-tema-editar" id="pa-ed-' + esc(t.id)
                        + '" data-tema-id="' + esc(t.id) + '"></div>' : ''}
                </div>
            </div>
        `;
    }

    /**
     * As acoes do tema, na linha do nome.
     *
     * Elas nao carregam formulario: o formulario continua no corpo do cartao,
     * onde sempre esteve, e estes botoes so' o abrem. Duplicar o `CGT_FORM`
     * aqui daria dois formularios para a mesma coisa, cada um com o seu estado
     * — e quem digitasse num deles perderia o texto ao abrir o outro.
     *
     * `aria-expanded` fica nos dois botoes porque cada um comanda um painel
     * diferente, e `aria-controls` diz qual.
     */
    function acoesDoTemaHTML(t) {
        const botoes = [];
        if (podeEditarTema(t)) {
            botoes.push('<button type="button" class="pa-tema-acao"'
                + ' data-acao="editar" aria-expanded="false"'
                + ' aria-controls="pa-ed-' + esc(t.id) + '">'
                + '<i class="fi fi-rr-edit" aria-hidden="true"></i>Editar tema</button>');
        }
        if (podeCadastrarProjeto(t)) {
            botoes.push('<button type="button" class="pa-tema-acao"'
                + ' data-acao="projeto" aria-expanded="false"'
                + ' aria-controls="pa-pj-' + esc(t.id) + '">'
                + '<i class="fi fi-rr-plus-small" aria-hidden="true"></i>Novo projeto</button>');
        }
        if (!botoes.length) return '';
        return '<div class="pa-tema-acoes">' + botoes.join('') + '</div>';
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
    function podeCadastrarProjeto(t) {
        return !estado.sessao
            || estado.sessao.plataforma
            || ['comite_administrativo', 'comite_gestor'].indexOf(estado.sessao.papel) >= 0
            || (estado.sessao.papel === 'coord_tema' && estado.sessao.tema_id === t.nome);
    }

    function projetosDoTemaHTML(t) {
        const meus = (estado.projetos || []).filter(p => p.tema === t.nome);
        const podeCadastrar = podeCadastrarProjeto(t);

        const lista = meus.length
            ? meus.map(p => `
                <div class="pa-projeto">
                    <div class="pa-projeto-nome">${esc(p.nome || p.id)}</div>
                    <div class="pa-projeto-meta">
                        ${p.ies ? esc(p.ies) + ' · ' : ''}
                        ${p.status ? esc(String(p.status).replace(/_/g, ' ')) : 'sem situação'}
                        ${p.data_inicio ? ' · desde ' + fmtData(p.data_inicio) : ''}
                    </div>
                </div>`).join('')
            : '<div class="pa-vazio" style="padding:12px 0">Nenhum projeto neste tema.</div>';

        return `
            <div class="pa-planos-head">
                <h3>Projetos (${meus.length})</h3>
            </div>
            <div class="pa-projetos">${lista}</div>
            ${podeCadastrar ? `<div class="pa-projeto-form" id="pa-pj-${esc(t.id)}" data-tema="${esc(t.nome)}"></div>` : ''}
        `;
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
                colecao: 'plano_acao',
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

    function montarFormsDeProjeto() {
        if (!window.CGT_FORM) return;
        document.querySelectorAll('.pa-projeto-form').forEach(host => {
            const tema = host.dataset.tema;
            window.CGT_FORM.render(host, {
                colecao: 'projetos',
                titulo: 'Novo projeto neste tema',
                // O tema não é campo: é o cartão em que o formulário está.
                fixos: { tema },
                campos: [
                    { nome: 'nome', label: 'Nome do projeto', obrigatorio: true, largo: true },
                    { nome: 'ies', label: 'IES executora', placeholder: 'sigla' },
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
                ],
                aoSalvar: init,
            });
        });
    }

    function renderTemas() {
        const host = document.getElementById('pa-temas-host');
        if (!host) return;

        if (!estado.carregado) {
            carregando(host, 'Carregando temas…');
            return;
        }

        if (!estado.temas.length) {
            vazio(host, 'plano_acao',
                'um tema estratégico, com quem o coordena e os planos dele');
            return;
        }

        host.innerHTML = estado.temas.map(renderTema).join('');
        montarFormsDeProjeto();
        montarFormsDeTema();
        host.querySelectorAll('[data-role="toggle"]').forEach(head => {
            head.addEventListener('click', () => alternarTema(head.closest('.pa-tema')));
        });

        // As acoes do cabecalho abrem o painel que ja' mora no corpo. Elas nao
        // montam formulario nenhum: `montarFormsDeTema` e `montarFormsDeProjeto`
        // continuam sendo os donos disso, e um segundo formulario para a mesma
        // coisa teria estado proprio — quem digitasse num perderia ao abrir o
        // outro.
        host.querySelectorAll('[data-acao]').forEach(btn => {
            btn.addEventListener('click', () => abrirPainelDoTema(btn));
        });
    }

    /**
     * Abre ou recolhe o cartao do tema.
     *
     * `aria-expanded` vai nos DOIS gatilhos — o bloco de texto e a seta —
     * porque agora sao dois botoes comandando o mesmo painel. Marcar so' o que
     * foi clicado deixaria o outro anunciando o estado anterior.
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
     * O botao do cabecalho abre o painel correspondente, no corpo.
     *
     * Abre o cartao antes: o painel mora dentro dele, e alternar um painel
     * escondido daria um botao que "nao faz nada" — o pior tipo de defeito,
     * porque a pessoa clica de novo e fecha o que tinha acabado de abrir.
     */
    function abrirPainelDoTema(btn) {
        const card = btn.closest('.pa-tema');
        if (!card) return;
        const painel = document.getElementById(btn.getAttribute('aria-controls'));
        const bloco = painel && painel.querySelector('details');
        if (!bloco) return;

        const abrir = !bloco.open;
        if (abrir) alternarTema(card, true);
        bloco.open = abrir;
        btn.setAttribute('aria-expanded', abrir ? 'true' : 'false');

        // O outro painel do mesmo cartao recolhe: dois formularios abertos lado
        // a lado num cartao ja' comprido e' rolagem sem ganho.
        card.querySelectorAll('[data-acao]').forEach(o => {
            if (o === btn) return;
            const p = document.getElementById(o.getAttribute('aria-controls'));
            const d = p && p.querySelector('details');
            if (d) d.open = false;
            o.setAttribute('aria-expanded', 'false');
        });

        if (!abrir) return;
        const primeiro = bloco.querySelector('input, select, textarea');
        if (primeiro) primeiro.focus({ preventScroll: true });
        if (bloco.scrollIntoView) bloco.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    /* ---------- Render: PEI por IES ---------- */
    function renderPei() {
        const tbody = document.getElementById('pa-pei-body');
        const countEl = document.getElementById('pa-pei-count');
        if (!tbody) return;

        if (!estado.carregado) {
            if (countEl) countEl.textContent = '—';
            linhaUnica(tbody, 5, td => carregando(td, 'Carregando PEIs…'));
            return;
        }

        const itens = estado.pei;
        if (!itens.length) {
            if (countEl) countEl.textContent = '—';
            linhaUnica(tbody, 5, td => vazio(td, 'plano_acao_pei',
                'uma IES por plano de internacionalização, com a situação do envio'));
            return;
        }

        const enviados  = itens.filter(p => p.status !== 'pendente').length;
        const aprovados = itens.filter(p => p.status === 'aprovado').length;
        if (countEl) countEl.textContent = `${enviados}/${itens.length} enviados · ${aprovados} aprovados`;

        tbody.innerHTML = itens.map(p => {
            const st = rotulo(PEI_STATUS, p.status) || PEI_STATUS.pendente;
            const rowCls = p.status === 'pendente' ? ' pa-pei-row-pendente' : '';
            const dataHtml = p.data_envio
                ? `<span class="pa-pei-data">${esc(fmtData(p.data_envio))}</span>`
                : `<span class="pa-pei-sem">—</span>`;
            // O documento nao e servido nesta tela (como no original): o link
            // apenas nomeia o arquivo, sem URL vinda do banco.
            const tamanho = p.tamanho
                ? ` <span style="color:var(--color-text-muted);font-weight:400;">(${esc(p.tamanho)})</span>`
                : '';
            const docHtml = p.arquivo
                ? `<a href="#" class="pa-pei-link" onclick="event.preventDefault()"><i class="fi fi-rr-download" aria-hidden="true"></i> ${esc(p.arquivo)}${tamanho}</a>`
                : `<span class="pa-pei-sem">Não enviado</span>`;

            return `
                <tr class="${rowCls}">
                    <td class="pa-pei-ies-nome">${esc(p.ies)}</td>
                    <td class="pa-pei-papel">${esc(p.papel)}</td>
                    <td>
                        <span class="pa-pei-badge ${st.cls}">
                            <span class="pa-pei-dot"></span>
                            ${st.label}
                        </span>
                    </td>
                    <td>${dataHtml}</td>
                    <td>${docHtml}</td>
                </tr>
            `;
        }).join('');
    }

    /* ---------- Render geral ---------- */
    function renderAll() {
        renderFaltas();
        renderMetas();
        renderTemas();
        renderPei();
    }


    /* ---------- Cadastro manual ----------
     *
     * O tema é a primeira coisa que a rede cadastra, e sem ele nada anda: o
     * orçamento se pendura nele, o coordenador de tema é coordenador DE um
     * tema, e a regra dos 80% dos relatórios se mede contra os indicadores
     * dele. Esta tela era só leitura, o que deixava o passo 1 da implantação
     * sem lugar para acontecer.
     *
     * Escreve direto no Firestore: `plano_acao` e `orcamento` são dado da
     * rede, e a regra já decide quem grava. Callable só onde há validação
     * transacional ou identidade em jogo — membro, rede, projeto.
     */
    /** Quem administra a rede: cria tema e lanca orcamento. */
    function administraARede() {
        const s = estado.sessao;
        return !s || s.plataforma
            || ['comite_administrativo', 'comite_gestor'].indexOf(s.papel) >= 0;
    }

    /** Quem edita este tema: quem administra a rede, ou quem o coordena. */
    function podeEditarTema(t) {
        const s = estado.sessao;
        return administraARede()
            || (s && s.papel === 'coord_tema' && s.tema_id === t.nome);
    }

    /*
     * O CADASTRO DE TEMA E O DE LINHA ORCAMENTARIA SAIRAM DAQUI.

     * Os dois ja existem, cada um na tela que e' dona do assunto: tema
     * estrategico em Configuracoes (`plano_acao`, "Temas estrategicos"), e
     * linha orcamentaria no proprio Orcamento, no "+ Cadastrar" do bloco
     * "Linhas orcamentarias".
     *
     * Dois caminhos para a mesma escrita e' pior que um: eles divergem calados.
     * Um ganha campo novo, valida diferente, muda um rotulo — e a pessoa que
     * usa o outro nunca fica sabendo. Aqui os dois formularios eram copias
     * declaradas a mao, campo por campo, e nao saiam do catalogo gerado.
     *
     * O que fica nesta tela e' o que so' ela sabe fazer: editar o tema pelo
     * cartao dele e abrir projeto dentro do tema — ambos na linha do nome.
     */


    /* ---------- Init ---------- */
    async function init() {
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

        const [temas, pei, projetos] = await Promise.all([
            carregar('plano_acao'),
            carregar('plano_acao_pei'),
            carregar('projetos'),
        ]);
        estado.projetos = projetos;

        estado.temas = temas.map(normalizarTema).sort(ordemTema);
        estado.pei = pei.map(normalizarPei).sort(ordemPei);
        estado.carregado = true;
        renderAll();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
