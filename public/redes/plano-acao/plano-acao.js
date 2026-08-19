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
 * As listas ODS e POLITICAS continuam aqui: sao as opcoes dos <select> e os
 * rotulos dos chips (Agenda 2030 da ONU e Anexo IV do edital), apresentacao
 * e nao dado do programa. O banco guarda so as referencias (numero da ODS,
 * sigla da politica).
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

    /* ---------- ODS disponíveis (Agenda 2030 da ONU — 17 ODS) ---------- */
    const ODS = [
        { num: 1,  nome: 'Erradicação da pobreza' },
        { num: 2,  nome: 'Fome zero e agricultura sustentável' },
        { num: 3,  nome: 'Saúde e bem-estar' },
        { num: 4,  nome: 'Educação de qualidade' },
        { num: 5,  nome: 'Igualdade de gênero' },
        { num: 6,  nome: 'Água potável e saneamento' },
        { num: 7,  nome: 'Energia limpa e acessível' },
        { num: 8,  nome: 'Trabalho decente e crescimento econômico' },
        { num: 9,  nome: 'Indústria, inovação e infraestrutura' },
        { num: 10, nome: 'Redução das desigualdades' },
        { num: 11, nome: 'Cidades e comunidades sustentáveis' },
        { num: 12, nome: 'Consumo e produção responsáveis' },
        { num: 13, nome: 'Ação contra a mudança global do clima' },
        { num: 14, nome: 'Vida na água' },
        { num: 15, nome: 'Vida terrestre' },
        { num: 16, nome: 'Paz, justiça e instituições eficazes' },
        { num: 17, nome: 'Parcerias e meios de implementação' },
    ];

    /* ---------- Políticas públicas (Anexo IV do Edital — lista não exaustiva) ---------- */
    const POLITICAS = [
        { sigla: 'ANFPNS',      nome: 'Agenda Nacional de Formação de Pessoal de Nível Superior' },
        { sigla: 'ATIR',        nome: 'Agenda Transversal de Igualdade Racial' },
        { sigla: 'EPANB',       nome: 'Estratégia e Planos de Ação Nacionais para a Biodiversidade' },
        { sigla: 'EJSPCA',      nome: 'Estratégia de Justiça e Segurança Pública para Proteção de Crianças e Adolescentes' },
        { sigla: 'ENB',         nome: 'Estratégia Nacional de Bioeconomia' },
        { sigla: 'ENCTI',       nome: 'Estratégia Nacional de Ciência, Tecnologia e Inovação' },
        { sigla: 'BIM BR',      nome: 'Estratégia Nacional de Disseminação do Building Information Modelling no Brasil' },
        { sigla: 'ENEV-LGBT+',  nome: 'Estratégia Nacional de Enfrentamento à Violência contra pessoas LGBTQIA+' },
        { sigla: 'ENEC',        nome: 'Estratégia Nacional de Escolas Conectadas' },
        { sigla: 'ENGD',        nome: 'Estratégia Nacional de Governo Digital' },
        { sigla: 'ENI',         nome: 'Estratégia Nacional de Inovação' },
        { sigla: 'Regula Melhor', nome: 'Estratégia Nacional de Melhoria Regulatória — Regula Melhor' },
        { sigla: 'ENPI',        nome: 'Estratégia Nacional de Propriedade Intelectual' },
        { sigla: 'ENTD-LGBT+',  nome: 'Estratégia Nacional de Trabalho Digno, Educação e Geração de Renda para pessoas LGBTQIA+ vulneráveis' },
        { sigla: 'NIB',         nome: 'Nova Indústria Brasil' },
        { sigla: 'AM+S',        nome: 'Plano Amazônia+Sustentável' },
        { sigla: 'PBSF',        nome: 'Plano Brasil Sem Fome' },
        { sigla: 'PBIA',        nome: 'Plano Brasileiro de Inteligência Artificial' },
        { sigla: 'Plano Clima', nome: 'Plano Clima' },
        { sigla: 'PNA',         nome: 'Plano Nacional de Adaptação à Mudança do Clima' },
        { sigla: 'PCTIMA',      nome: 'Plano de Ciência, Tecnologia e Inovação em Materiais Avançados' },
        { sigla: 'PTD-MEC',     nome: 'Plano de Transformação Digital do MEC' },
        { sigla: 'PJNV',        nome: 'Plano Juventude Negra Viva' },
        { sigla: 'PNCult',      nome: 'Plano Nacional da Cultura' },
        { sigla: 'PNDA',        nome: 'Plano Nacional de Desenvolvimento da Aquicultura' },
        { sigla: 'PNEC',        nome: 'Plano Nacional de Economia Circular' },
        { sigla: 'PNE',         nome: 'Plano Nacional de Educação' },
        { sigla: 'PNEDH',       nome: 'Plano Nacional de Educação em Direitos Humanos' },
        { sigla: 'PNEVCA',      nome: 'Plano Nacional de Enfrentamento da Violência contra Crianças e Adolescentes' },
        { sigla: 'PNETE',       nome: 'Plano Nacional de Erradicação do Trabalho Escravo' },
        { sigla: 'PlanHab',     nome: 'Plano Nacional de Habitação PlanHab — 2040' },
        { sigla: 'PNPA',        nome: 'Plano Nacional da Pesca Artesanal' },
        { sigla: 'PNPM',        nome: 'Plano Nacional de Políticas para Mulheres' },
        { sigla: 'PNPPC',       nome: 'Plano Nacional de Políticas para Povos Ciganos' },
        { sigla: 'PNPG',        nome: 'Plano Nacional de Pós-graduação' },
        { sigla: 'PNTA',        nome: 'Plano Nacional de Tecnologia Assistiva' },
        { sigla: 'PNDPCD',      nome: 'Plano Nacional dos Direitos da Pessoa com Deficiência' },
        { sigla: 'NE+S',        nome: 'Plano Nordeste+Sustentável' },
        { sigla: 'ZPE',         nome: 'Política Nacional das Zonas de Processamento de Exportação' },
        { sigla: 'PNAAB',       nome: 'Política Nacional de Abastecimento Alimentar' },
        { sigla: 'PNAPO',       nome: 'Política Nacional de Agroecologia e Produção Orgânica' },
        { sigla: 'PND',         nome: 'Política Nacional de Defesa e Estratégia Nacional de Defesa' },
        { sigla: 'PNDR',        nome: 'Política Nacional de Desenvolvimento Regional' },
        { sigla: 'PNDSPCT',     nome: 'Política Nacional de Desenvolvimento Sustentável dos Povos e Comunidades Tradicionais' },
        { sigla: 'PNDTS',       nome: 'Política Nacional de Desenvolvimento Territorial Sustentável' },
        { sigla: 'PNED',        nome: 'Política Nacional de Educação Digital' },
        { sigla: 'PNGATI',      nome: 'Política Nacional de Gestão Territorial e Ambiental de Terras Indígenas' },
        { sigla: 'PNPIR',       nome: 'Política Nacional de Promoção da Igualdade Racial' },
        { sigla: 'PNPCTTMA',    nome: 'Política Nacional para Povos e Comunidades Tradicionais de Terreiros e de Matriz Africana' },
    ];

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

    /** Tema sem coordenador designado e a pendencia que o KPI conta. */
    function temPendencia(t) {
        return !t.coordenador;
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

    function setTexto(id, valor) {
        const el = document.getElementById(id);
        if (el) el.textContent = valor;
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

    /* ---------- Render KPIs ---------- */
    function renderKpis() {
        const temas = estado.temas;
        const total = temas.length;
        const totalPlanos = temas.reduce((s, t) => s + t.planos.length, 0);
        const progs = temas.map(progressoTema).filter(p => p !== null);
        const progMedio = progs.length ? Math.round(progs.reduce((s, v) => s + v, 0) / progs.length) : null;
        const pendencias = temas.filter(temPendencia).length;

        setTexto('kpi-temas', total || '—');
        setTexto('kpi-planos', total ? totalPlanos : '—');
        setTexto('kpi-planos-sub', 'cadastrados');
        setTexto('kpi-progresso', progMedio === null ? '—' : progMedio + '%');
        setTexto('kpi-pendencias', total ? pendencias : '—');
        setTexto('kpi-pend-sub', pendencias === 1 ? 'tema sem coordenador' : 'temas sem coordenador');

        const pendWrap = document.getElementById('kpi-pend-wrap');
        if (pendWrap) pendWrap.classList.toggle('pa-kpi--alerta', pendencias > 0);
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
        const pend = temPendencia(t);
        const expandido = estado.expandidos.has(t.id);
        // O `aria-controls` precisa de um id, e o id do tema vem do Firestore:
        // sanitizado para nao carregar espaco nem pontuacao que quebre a
        // referencia.
        const corpoId = 'pa-corpo-' + String(t.id).replace(/[^A-Za-z0-9_-]/g, '-');
        const progClass = progresso === null ? '' : (progresso > 50 ? 'verde' : progresso >= 1 ? 'ambar' : '');

        const rotChips = pend ? '<span class="pa-pendencia-chip">PENDÊNCIA</span>' : '';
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
            <div class="pa-tema${pend ? ' pendencia' : ''}${expandido ? ' expandido' : ''}" data-tema="${esc(t.id)}">
                <button type="button" class="pa-tema-head" data-role="toggle"
                        aria-expanded="${expandido ? 'true' : 'false'}"
                        aria-controls="${corpoId}">
                    <div>
                        <div class="pa-tema-rot">
                            <span>Tema ${t.numero === null ? '—' : t.numero} · aprovado pela CAPES</span>
                            ${rotChips}
                        </div>
                        <div class="pa-tema-titulo">${esc(t.nome)}</div>
                        <div class="pa-tema-meta">${metaTxt}</div>
                    </div>
                    <div class="pa-tema-prog">
                        <div class="pa-tema-prog-val">${progresso === null ? '—' : progresso + '%'}</div>
                        <div class="pa-tema-prog-bar">
                            <div class="pa-tema-prog-fill ${progClass}" style="width:${progresso || 0}%"></div>
                        </div>
                    </div>
                    <div class="pa-tema-caret"><i class="fi fi-rr-angle-down" aria-hidden="true"></i></div>
                </button>
                <div class="pa-tema-corpo" id="${corpoId}">
                    ${chipsOdsPol}
                    ${indicadoresHtml}
                    <div class="pa-planos-head">
                        <h3>Planos de ação (${planos.length})</h3>
                    </div>
                    <div class="pa-planos">${planosHtml}</div>
                    ${projetosDoTemaHTML(t)}
                    ${podeEditarTema(t) ? '<div class="pa-tema-editar" data-tema-id="' + esc(t.id) + '"></div>' : ''}
                </div>
            </div>
        `;
    }

    /**
     * Os projetos do tema, dentro do cartão dele.
     *
     * Projeto não é irmão do tema, é parte dele: `projetos.tema` é o que liga
     * bolsa, missão, despesa e produção ao restante da rede. Um bloco de
     * cadastro solto acima da lista dizia o contrário — que projeto e tema
     * são duas coisas que se cadastram lado a lado.
     */
    function projetosDoTemaHTML(t) {
        const meus = (estado.projetos || []).filter(p => p.tema === t.nome);
        const podeCadastrar = !estado.sessao
            || estado.sessao.plataforma
            || ['comite_administrativo', 'comite_gestor'].indexOf(estado.sessao.papel) >= 0
            || (estado.sessao.papel === 'coord_tema' && estado.sessao.tema_id === t.nome);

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
            ${podeCadastrar ? `<div class="pa-projeto-form" data-tema="${esc(t.nome)}"></div>` : ''}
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
            head.addEventListener('click', () => {
                const card = head.closest('.pa-tema');
                if (!card) return;
                const id = card.dataset.tema;
                if (estado.expandidos.has(id)) estado.expandidos.delete(id);
                else estado.expandidos.add(id);
                const aberto = card.classList.toggle('expandido');
                head.setAttribute('aria-expanded', aberto ? 'true' : 'false');
            });
        });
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
        renderKpis();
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

    function renderCadastro() {
        const host = document.getElementById('pa-cadastro');
        if (!host || !window.CGT_FORM) return;

        // Criar tema e lancar orcamento e' de quem administra a rede. Quem
        // coordena um tema edita o dele, no cartao; quem coordena um projeto
        // nao tem o que fazer aqui, e mostrar o formulario seria oferecer o
        // que a regra vai negar.
        if (!administraARede()) { host.innerHTML = ''; return; }

        const temas = estado.temas.map(t => t.nome).filter(Boolean);

        host.innerHTML = '<div id="pa-form-tema"></div><div id="pa-form-orcamento"></div>';

        window.CGT_FORM.render(document.getElementById('pa-form-tema'), {
            colecao: 'plano_acao',
            titulo: 'Cadastrar tema estratégico',
            aberto: !temas.length,
            campos: [
                { nome: 'numero', label: 'Número', tipo: 'numero', obrigatorio: true,
                  dica: 'ordena os temas' },
                { nome: 'nome', label: 'Nome do tema', obrigatorio: true, largo: true,
                  placeholder: 'como consta na proposta aprovada' },
                { nome: 'objetivos', label: 'Objetivo do tema', tipo: 'area', largo: true,
                  dica: 'o resultado proposto — primeiro item avaliado do Plano de Ação' },
                { nome: 'justificativa', label: 'Justificativa da escolha', tipo: 'area',
                  largo: true, dica: 'considerando a composição da Rede' },
                { nome: 'coordenador', label: 'Coordenador',
                  placeholder: 'deixe vazio se ainda não indicado' },
                { nome: 'ies_participantes', label: 'IES participantes', tipo: 'lista',
                  placeholder: 'UFG, UNIFESP, ...',
                  dica: 'coordenadora + ao menos uma associada' },
                { nome: 'ods', label: 'ODS', tipo: 'chips', numerico: true, largo: true,
                  chipClasse: 'pa-chip--ods', dica: 'clique para marcar',
                  opcoes: ODS.map(o => ({ valor: String(o.num), label: 'ODS ' + o.num,
                                          titulo: o.num + ' — ' + o.nome })) },
                { nome: 'politicas', label: 'Políticas públicas (Anexo IV)', tipo: 'chips',
                  largo: true, chipClasse: 'pa-chip--politica',
                  opcoes: POLITICAS.map(p => ({ valor: p.sigla, label: p.sigla,
                                                titulo: p.nome })) },
            ],
            aoSalvar: init,
        });

        window.CGT_FORM.render(document.getElementById('pa-form-orcamento'), {
            colecao: 'orcamento',
            titulo: 'Cadastrar linha de orçamento',
            // Só o estado bloqueado fala: sem tema cadastrado nao ha o que vincular,
            // e sem isso quem chega aqui nao entende por que o formulario nao anda.
            ajuda: temas.length
                ? ''
                : 'Cadastre um tema antes: a linha de orçamento se vincula a ele.',
            campos: [
                { nome: 'exercicio', label: 'Exercício', tipo: 'numero', obrigatorio: true,
                  placeholder: '2026' },
                { nome: 'escopo', label: 'Escopo', tipo: 'select', obrigatorio: true,
                  opcoes: [{ valor: 'tema', label: 'Tema' }, { valor: 'ies', label: 'IES' }] },
                { nome: 'nome', label: 'Tema ou sigla da IES', obrigatorio: true,
                  dica: 'com escopo "tema", precisa bater com o nome do tema' },
                { nome: 'tema', label: 'Tema (para o escopo do coordenador)',
                  tipo: 'select', opcoes: temas,
                  dica: 'é por este campo que o coordenador de tema enxerga a linha' },
                { nome: 'nivel', label: 'Nível', tipo: 'select',
                  opcoes: [
                    { valor: 'comite_gestor', label: 'Comitê Gestor' },
                    { valor: 'tema', label: 'Tema' },
                    { valor: 'projeto', label: 'Projeto' },
                  ] },
                { nome: 'rubrica', label: 'Rubrica', tipo: 'select',
                  opcoes: [
                    { valor: 'missoes_trabalho', label: 'Missões de trabalho' },
                    { valor: 'acoes_institucionais', label: 'Ações institucionais' },
                    { valor: 'manutencao_projetos', label: 'Manutenção de projetos' },
                    { valor: 'bolsas', label: 'Bolsas' },
                  ] },
                { nome: 'natureza_despesa', label: 'Natureza', tipo: 'select',
                  opcoes: [
                    { valor: 'custeio', label: 'Custeio' },
                    { valor: 'capital', label: 'Capital' },
                    { valor: 'missoes', label: 'Missões' },
                    { valor: 'bolsas', label: 'Bolsas' },
                  ] },
                { nome: 'fonte', label: 'Fonte', tipo: 'select',
                  opcoes: [
                    { valor: 'capes', label: 'CAPES' },
                    { valor: 'fap', label: 'FAP' },
                    { valor: 'contrapartida_ies', label: 'Contrapartida da IES' },
                    { valor: 'internacional', label: 'Internacional' },
                    { valor: 'outra', label: 'Outra' },
                  ] },
                { nome: 'solicitado', label: 'Solicitado', tipo: 'moeda',
                  dica: 'a CAPES pode aprovar até 30% menos' },
                { nome: 'aprovado', label: 'Aprovado', tipo: 'moeda' },
                { nome: 'valor_empenhado', label: 'Empenhado', tipo: 'moeda' },
                { nome: 'executado', label: 'Executado', tipo: 'moeda' },
            ],
            aoSalvar: init,
        });
    }

    /* ---------- Init ---------- */
    async function init() {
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
        renderCadastro();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
