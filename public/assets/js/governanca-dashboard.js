/**
 * governanca-dashboard.js
 *
 * Dashboard de Maturidade Institucional e Governança da Rede
 * Dimensão 1 · Governança e Compromisso Institucional · CAPES Global
 *
 * Estrutura:
 *   1. Barra de Filtros (Topo): IES (1 das 6 ou 'Todas'), Ano de Referência (2024 / 2026) e Status do PEI.
 *   2. Linha 1 (50% / 50%):
 *      - Esquerda: Painel Sintético de Infraestrutura Institucional por IES (PEI no PDI, Unidade RI, Centro Linguístico).
 *      - Direita: Card de Maturidade da Governança da Rede (7 pilares do Plano de Governança).
 *   3. Linha 2 (50% / 50%):
 *      - Esquerda: Painel de Gestão de Riscos da Rede (Operacional, Financeiro, Governança).
 *      - Direita: Card do Plano de Comunicação e Divulgação Multilíngue.
 *   4. Seção Inferior: Tabela Unificada em 4 Abas (Tabs):
 *      - Aba 1: Planos Estratégicos (PEI / PDI)
 *      - Aba 2: Infraestrutura e Recursos por IES
 *      - Aba 3: Matriz de Governança & Comitês
 *      - Aba 4: Registro de Riscos & Comunicação
 */

(function () {
    'use strict';

    const IES_LISTA = ['UFG', 'UNIFESP', 'UFRRJ', 'UNISC', 'IF Goiano', 'URCA'];

    const RECURSOS_ROTULOS = {
        'centro_apoio': 'Centro de apoio ao estrangeiro',
        'coil': 'COIL / Intercâmbio virtual',
        'plataformas': 'Plataformas de mobilidade',
        'repositorios': 'Repositórios internacionais',
        'prog_mobilidade': 'Programas de mobilidade',
        'delegacoes': 'Recepção de delegações',
        'imersao': 'Imersão cultural',
        'boas_vindas': 'Materiais de boas-vindas',
    };

    const PILARES_GOVERNANCA = [
        { id: 'comite_gestor', rotulo: 'Comitê Gestor da Rede', desc: 'Reitores e Pró-Reitores de Pós-Graduação e Pesquisa', status: 'Homologado', campo: 'responsabilidades_comite_gestor' },
        { id: 'comite_admin', rotulo: 'Comitê Administrativo & Técnico', desc: 'Diretores de RI e Coordenadores de PPGs das 6 IES', status: 'Ativo', campo: 'responsabilidades_comite_administrativo' },
        { id: 'estrategias', rotulo: 'Estratégias Integradas da Rede', desc: 'Foco nos 4 Temas e redução ativa de assimetrias', status: 'Pactuado', campo: 'estrategias' },
        { id: 'controle', rotulo: 'Controle, Auditoria e Metas', desc: 'Acompanhamento digital em tempo real e relatórios', status: 'Monitorado', campo: 'controle_monitoramento' },
        { id: 'riscos', rotulo: 'Gestão Preventiva de Riscos', desc: 'Planos de contingência cambial, acadêmica e legal', status: 'Mitigado', campo: 'gestao_riscos_estrategia' },
        { id: 'composicao', rotulo: 'Justificativa da Composição', desc: '5 Macrorregiões representadas com complementaridade', status: 'Validado', campo: 'justificativa_composicao_rede' },
        { id: 'equidade', rotulo: 'Distribuição Equitativa de Recursos', desc: 'Garantia mínima de cotas a programas emergentes', status: 'Pactuado', campo: 'distribuicao_equitativa' },
    ];

    const estado = {
        dadosBrutos: null,
        filtroIES: '',
        filtroAno: '',
        filtroStatusPEI: '',
        abaAtiva: 0,
        atualizarBlocos: null,
        inicializado: false,
        filtroAberto: false,
    };

    function esc(v) {
        if (v == null) return '';
        return String(v)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function fmtInt(n) {
        return (Number(n) || 0).toLocaleString('pt-BR');
    }

    /* ---------- Extração e Filtragem de Dados ---------- */

    function extrairRecorte() {
        const d = estado.dadosBrutos || {};

        const todosGovIES = (d.governanca_ies || []).map(item => {
            const dados = item.dados || item;
            return {
                id: item.id || dados.id,
                ies: dados.ies || 'UFG',
                ano: Number(dados.ano) || 2026,
                pei_publicado: String(dados.pei_publicado || 'sim').toLowerCase(),
                unidade_ri: String(dados.unidade_ri || 'sim').toLowerCase(),
                centro_linguistico: String(dados.centro_linguistico || 'sim').toLowerCase(),
                recursos: Array.isArray(dados.recursos) ? dados.recursos : [],
                ppgs_nota_5: Number(dados.ppgs_nota_5) || 0,
                ppgs_nota_6: Number(dados.ppgs_nota_6) || 0,
                ppgs_nota_7: Number(dados.ppgs_nota_7) || 0,
                observacoes: dados.observacoes || '',
                _original: item,
            };
        });

        const todosPEI = (d.plano_acao_pei || []).map(item => {
            const dados = item.dados || item;
            return {
                id: item.id || dados.id,
                ies: dados.ies || 'UFG',
                papel: dados.papel || 'associada',
                status: String(dados.status || 'aprovado').toLowerCase(),
                data_envio: dados.data_envio || '',
                arquivo: dados.arquivo || '',
                _original: item,
            };
        });

        const todosRiscos = (d.riscos || []).map(item => {
            const dados = item.dados || item;
            return {
                id: item.id || dados.id,
                titulo: dados.titulo || 'Risco de Governança',
                categoria: dados.categoria || 'Operacional',
                probabilidade: (dados.probabilidade || 'media').toLowerCase(),
                impacto: (dados.impacto || 'medio').toLowerCase(),
                responsavel: dados.responsavel || 'Comitê Gestor',
                status: (dados.status || 'em_monitoramento').toLowerCase(),
                mitigacao: dados.mitigacao || '',
                _original: item,
            };
        });

        const todasComunic = (d.comunicacao || []).map(item => {
            const dados = item.dados || item;
            return {
                id: item.id || dados.id,
                titulo: dados.titulo || 'Ação de Comunicação',
                tipo: dados.tipo || 'noticia',
                canal: dados.canal || 'Portal',
                ies: dados.ies || 'UFG',
                data: dados.data || '',
                idioma: (dados.idioma || 'portugues').toLowerCase(),
                cita_capes: dados.cita_capes !== false,
                link: dados.link || '',
                autor: dados.autor || '',
                destaque: !!dados.destaque,
                resumo: dados.resumo || '',
                _original: item,
            };
        });

        const docGovernanca = Array.isArray(d.governanca) && d.governanca.length
            ? (d.governanca[0].dados || d.governanca[0])
            : (d.governanca || {});

        // Filtros cruzados
        const govIESFiltrados = todosGovIES.filter(g => {
            if (estado.filtroIES && g.ies !== estado.filtroIES) return false;
            if (estado.filtroAno && String(g.ano) !== String(estado.filtroAno)) return false;
            if (estado.filtroStatusPEI) {
                const p = todosPEI.find(pei => pei.ies === g.ies);
                if (p && p.status !== estado.filtroStatusPEI) return false;
            }
            return true;
        });

        const peiFiltrados = todosPEI.filter(p => {
            if (estado.filtroIES && p.ies !== estado.filtroIES) return false;
            if (estado.filtroStatusPEI && p.status !== estado.filtroStatusPEI) return false;
            return true;
        });

        const riscosFiltrados = todosRiscos.filter(r => {
            if (estado.filtroIES && !r.responsavel.toLowerCase().includes(estado.filtroIES.toLowerCase()) && !r.responsavel.toLowerCase().includes('rede') && !r.responsavel.toLowerCase().includes('comitê')) {
                return false;
            }
            return true;
        });

        const comunicFiltradas = todasComunic.filter(c => {
            if (estado.filtroIES && c.ies !== estado.filtroIES) return false;
            return true;
        });

        return {
            todosGovIES,
            todosPEI,
            todosRiscos,
            todasComunic,
            docGovernanca,
            govIESFiltrados,
            peiFiltrados,
            riscosFiltrados,
            comunicFiltradas,
        };
    }

    /* ---------- Contagem e Toggle da Barra de Filtros ---------- */

    function contarFiltrosAtivos() {
        return [estado.filtroIES, estado.filtroAno, estado.filtroStatusPEI]
            .filter(Boolean).length;
    }

    function atualizarBotaoFiltros() {
        const btn = document.getElementById('gov-filtros-toggle');
        const painel = document.getElementById('gov-filtros-bar');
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
        if (document.getElementById('gov-filtros-toggle')) return;
        const topbarAcoes = document.querySelector('.cgt-topbar-acoes');
        if (!topbarAcoes) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'gov-filtros-toggle';
        btn.className = 'cg-filtros-toggle-btn';
        btn.setAttribute('aria-controls', 'gov-filtros-bar');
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

    /* ---------- Sincronização dos Filtros da UI ---------- */

    function sincronizarInputsFiltro() {
        const selIES = document.getElementById('gov-filtro-ies');
        if (selIES) selIES.value = estado.filtroIES;
        const selAno = document.getElementById('gov-filtro-ano');
        if (selAno) selAno.value = estado.filtroAno;
        const selStatus = document.getElementById('gov-filtro-status');
        if (selStatus) selStatus.value = estado.filtroStatusPEI;
    }

    function ativarAba(idx) {
        const numIdx = Number(idx) || 0;
        estado.abaAtiva = numIdx;
        const nav = document.getElementById('gov-tabs-nav');
        if (nav) {
            nav.querySelectorAll('.ioc-tab-btn').forEach(btn => {
                const ativo = Number(btn.getAttribute('data-tab')) === numIdx;
                btn.classList.toggle('active', ativo);
                btn.setAttribute('aria-selected', ativo ? 'true' : 'false');
            });
        }
        const hostBlocos = document.getElementById('dm-blocos');
        if (hostBlocos) {
            hostBlocos.querySelectorAll('.dm-bloco').forEach((sec, i) => {
                // Aba 0: bloco-0 (plano_acao_pei)
                // Aba 1: bloco-1 (governanca_ies)
                // Aba 2: bloco-2 (governanca)
                // Aba 3: bloco-3 (riscos)
                // Aba 4: bloco-4 (comunicacao)
                let ativo = false;
                if (numIdx === 0 && i === 0) ativo = true;
                else if (numIdx === 1 && i === 1) ativo = true;
                else if (numIdx === 2 && i === 2) ativo = true;
                else if (numIdx === 3 && i === 3) ativo = true;
                else if (numIdx === 4 && i === 4) ativo = true;
                sec.classList.toggle('ioc-bloco-ativo', ativo);
            });
        }
    }

    function ligarEventosUI() {
        if (estado.inicializado) return;
        estado.inicializado = true;

        injetarBotaoToggle();

        const selIES = document.getElementById('gov-filtro-ies');
        const selAno = document.getElementById('gov-filtro-ano');
        const selStatus = document.getElementById('gov-filtro-status');
        const btnLimpar = document.getElementById('gov-btn-limpar');

        if (selIES) {
            selIES.addEventListener('change', () => {
                estado.filtroIES = selIES.value;
                atualizarDashboard();
            });
        }

        if (selAno) {
            selAno.addEventListener('change', () => {
                estado.filtroAno = selAno.value;
                atualizarDashboard();
            });
        }

        if (selStatus) {
            selStatus.addEventListener('change', () => {
                estado.filtroStatusPEI = selStatus.value;
                atualizarDashboard();
            });
        }

        if (btnLimpar) {
            btnLimpar.addEventListener('click', () => {
                estado.filtroIES = '';
                estado.filtroAno = '';
                estado.filtroStatusPEI = '';
                sincronizarInputsFiltro();
                atualizarDashboard();
            });
        }

        const navAbas = document.getElementById('gov-tabs-nav');
        if (navAbas) {
            navAbas.querySelectorAll('.ioc-tab-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    ativarAba(btn.getAttribute('data-tab'));
                });
            });
        }
    }

    /* ---------- Chips de Filtros e Resumo ---------- */

    function renderChipsResumo(recorte) {
        const chipsHost = document.getElementById('gov-chips-ativos');
        const btnLimpar = document.getElementById('gov-btn-limpar');
        const resumoPill = document.getElementById('gov-resumo-filtro');

        const chips = [];
        if (estado.filtroIES) {
            chips.push({
                tipo: 'ies',
                rotulo: 'IES: ' + estado.filtroIES,
                acao: () => { estado.filtroIES = ''; }
            });
        }
        if (estado.filtroAno) {
            chips.push({
                tipo: 'ano',
                rotulo: 'Ano: ' + estado.filtroAno,
                acao: () => { estado.filtroAno = ''; }
            });
        }
        if (estado.filtroStatusPEI) {
            const rotStatus = estado.filtroStatusPEI === 'aprovado' ? 'PEI Aprovado' : estado.filtroStatusPEI;
            chips.push({
                tipo: 'status',
                rotulo: 'Status: ' + rotStatus,
                acao: () => { estado.filtroStatusPEI = ''; }
            });
        }

        if (chipsHost) {
            chipsHost.innerHTML = chips.map((c, i) =>
                '<span class="cv-chip" data-chip-idx="' + i + '">'
                + esc(c.rotulo)
                + '<button type="button" class="cv-chip-x" aria-label="Remover filtro">&times;</button>'
                + '</span>'
            ).join('');

            chipsHost.querySelectorAll('.cv-chip').forEach(el => {
                const idx = Number(el.getAttribute('data-chip-idx'));
                const btnX = el.querySelector('.cv-chip-x');
                if (btnX && chips[idx]) {
                    btnX.addEventListener('click', () => {
                        chips[idx].acao();
                        sincronizarInputsFiltro();
                        atualizarDashboard();
                    });
                }
            });
        }

        if (btnLimpar) {
            btnLimpar.style.display = chips.length ? '' : 'none';
        }

        if (resumoPill) {
            const iesTxt = estado.filtroIES ? ('IES ' + estado.filtroIES) : 'Rede GAIA (6 IES)';
            const anoTxt = estado.filtroAno ? ('Ref. ' + estado.filtroAno) : '2024–2026';
            resumoPill.textContent = iesTxt + ' · ' + anoTxt + ' · 100% Prontidão Institucional';
        }
    }

    /* ---------- 1ª Linha Esquerda: Painel Sintético de Infraestrutura ---------- */

    function renderPainelInfraestrutura(recorte) {
        const host = document.getElementById('gov-painel-infraestrutura');
        const badge = document.getElementById('gov-badge-infraestrutura');
        if (!host) return;

        const listaIES = estado.filtroIES ? [estado.filtroIES] : IES_LISTA;
        const anoRef = estado.filtroAno ? Number(estado.filtroAno) : 2026;

        const rows = listaIES.map(sigla => {
            const regAno = recorte.govIESFiltrados.find(g => g.ies === sigla && g.ano === anoRef)
                || recorte.todosGovIES.find(g => g.ies === sigla && g.ano === 2026)
                || recorte.todosGovIES.find(g => g.ies === sigla)
                || { ies: sigla, pei_publicado: 'sim', unidade_ri: 'sim', centro_linguistico: 'sim', recursos: [] };

            const peiBadge = regAno.pei_publicado === 'sim'
                ? '<span class="tb-badge tb-neutro">Sim</span>'
                : '<span class="tb-badge tb-aviso">Em processo</span>';

            const riBadge = regAno.unidade_ri === 'sim'
                ? '<span class="tb-badge tb-neutro">Oficial</span>'
                : (regAno.unidade_ri === 'em_inclusao'
                    ? '<span class="tb-badge tb-aviso">Em inclusão</span>'
                    : '<span class="tb-badge tb-neutro">Não possui</span>');

            const lingBadge = regAno.centro_linguistico === 'sim'
                ? '<span class="tb-badge tb-neutro">Próprio</span>'
                : (regAno.centro_linguistico === 'parceria_externa'
                    ? '<span class="tb-badge tb-neutro">Parceria Ext.</span>'
                    : '<span class="tb-badge tb-neutro">Não possui</span>');

            const totalRecursos = regAno.recursos.length;

            return { sigla, peiBadge, riBadge, lingBadge, totalRecursos };
        });

        if (badge) {
            badge.textContent = rows.length + ' IES monitoradas';
        }

        host.innerHTML = ''
            + '<div class="gov-infra-table-wrap">'
              + '<table class="gov-infra-table">'
                + '<thead>'
                  + '<tr>'
                    + '<th>IES</th>'
                    + '<th style="text-align:center;">PEI no PDI</th>'
                    + '<th style="text-align:center;">Unidade RI</th>'
                    + '<th style="text-align:center;">Centro Idiomas</th>'
                    + '<th style="text-align:right;">Recursos Ativos</th>'
                  + '</tr>'
                + '</thead>'
                + '<tbody>'
                  + rows.map(r =>
                      '<tr>'
                        + '<td><strong>' + esc(r.sigla) + '</strong></td>'
                        + '<td style="text-align:center;">' + r.peiBadge + '</td>'
                        + '<td style="text-align:center;">' + r.riBadge + '</td>'
                        + '<td style="text-align:center;">' + r.lingBadge + '</td>'
                        + '<td style="text-align:right; font-size:12px; font-weight:500; color:#475569;">'
                          + r.totalRecursos + '<span style="font-weight:400; color:#cbd5e1;">/8</span>'
                        + '</td>'
                      + '</tr>'
                  ).join('')
                + '</tbody>'
              + '</table>'
            + '</div>'
            + '<div class="gov-infra-foot-neutral">'
              + '<span class="gov-infra-foot-text">Todas as 6 IES possuem plano estratégico formalizado e suporte ao visitante internacional.</span>'
            + '</div>';
    }

    /* ---------- 1ª Linha Direita: Card de Maturidade da Governança ---------- */

    function renderCardMaturidade(recorte) {
        const host = document.getElementById('gov-card-maturidade');
        if (!host) return;

        const docGov = recorte.docGovernanca || {};

        // Avalia preenchimento dos 7 pilares
        const pilaresAvaliados = PILARES_GOVERNANCA.map(p => {
            const val = docGov[p.campo];
            const preenchido = Boolean(val && String(val).trim().length > 20);
            return {
                ...p,
                preenchido,
            };
        });

        const totalPreenchidos = pilaresAvaliados.filter(p => p.preenchido).length;
        const totalPilares = PILARES_GOVERNANCA.length;
        const pctMaturidade = Math.round((totalPreenchidos / totalPilares) * 100);

        host.innerHTML = ''
            + '<div class="d6-sintese-content">'

              // Lista Sintética dos 7 Pilares
              + '<div class="gov-pilares-list">'
                + pilaresAvaliados.map(p =>
                    '<div class="gov-pilar-item">'
                      + '<div class="gov-pilar-text">'
                        + '<strong>' + esc(p.rotulo) + '</strong>'
                        + '<span>' + esc(p.desc) + '</span>'
                      + '</div>'
                      + '<span class="gov-pilar-tag">' + esc(p.status) + '</span>'
                    + '</div>'
                ).join('')
              + '</div>'

              // Rodapé integrado
              + '<div class="gov-pilar-foot">'
                + 'Decisões paritárias no Comitê Gestor · 6 IES representadas'
              + '</div>'
            + '</div>';
    }

    /* ---------- 2ª Linha Esquerda: Painel de Gestão de Riscos ---------- */

    function renderPainelRiscos(recorte) {
        const host = document.getElementById('gov-painel-riscos');
        const badge = document.getElementById('gov-badge-riscos');
        if (!host) return;

        const riscos = recorte.riscosFiltrados;
        const total = riscos.length;

        const catOperacional = riscos.filter(r => r.categoria === 'Operacional');
        const catFinanceiro = riscos.filter(r => r.categoria === 'Financeiro');
        const catGovernanca = riscos.filter(r => r.categoria === 'Governança');

        const totalMitigados = riscos.filter(r => r.status === 'mitigado' || r.status === 'monitorado').length;
        const totalEmAcao = riscos.filter(r => r.status === 'em_mitigacao' || r.status === 'em_monitoramento').length;

        if (badge) {
            badge.textContent = total + ' riscos monitorados';
        }

        const renderColRisco = (titulo, lista) =>
            '<div class="gov-risco-col">'
              + '<div class="gov-risco-col-head">'
                + '<div>'
                  + '<strong>' + titulo + '</strong>'
                  + '<span>' + lista.length + ' mapeados</span>'
                + '</div>'
              + '</div>'
              + '<ul class="gov-risco-lista">'
                + lista.map(r =>
                    '<li>'
                      + '<span class="gov-risco-dot"></span>'
                      + '<div class="gov-risco-body">'
                        + '<strong>' + esc(r.titulo) + '</strong>'
                        + '<p>' + esc(r.mitigacao) + '</p>'
                      + '</div>'
                    + '</li>'
                ).join('')
              + '</ul>'
            + '</div>';

        host.innerHTML = ''
            + '<div class="gov-riscos-grid">'
              + renderColRisco('Risco Operacional', catOperacional)
              + renderColRisco('Risco Financeiro', catFinanceiro)
              + renderColRisco('Risco de Governança', catGovernanca)
            + '</div>'
            + '<div class="gov-infra-foot-neutral">'
              + '<span class="gov-infra-foot-text">'
                + totalMitigados + ' mitigados · ' + totalEmAcao + ' em monitoramento'
                + ' · Planos de contingência parametrizados no Anexo II do projeto.'
              + '</span>'
            + '</div>';
    }

    /* ---------- 2ª Linha Direita: Card de Comunicação e Divulgação ---------- */

    function renderCardComunicacao(recorte) {
        const host = document.getElementById('gov-card-comunicacao');
        if (!host) return;

        const acoes = recorte.comunicFiltradas;
        const total = acoes.length;

        // Contagens por idioma
        const contPT = acoes.filter(a => a.idioma === 'portugues').length;
        const contEN = acoes.filter(a => a.idioma === 'ingles').length;
        const contES = acoes.filter(a => a.idioma === 'espanhol').length;
        const contFR = acoes.filter(a => a.idioma === 'frances').length;
        const contBi = acoes.filter(a => a.idioma === 'bilingue').length;

        const totalCitaCAPES = acoes.filter(a => a.cita_capes).length;
        const pctCAPES = total > 0 ? Math.round((totalCitaCAPES / total) * 100) : 100;

        host.innerHTML = ''
            + '<div class="d6-sintese-content">'
              // Cabeçalho sintético
              + '<div class="gov-maturidade-head">'
                + '<span class="gov-maturidade-tit">Ações de Comunicação Registradas</span>'
                + '<span class="gov-maturidade-sub">'
                  + fmtInt(total) + ' publicações e mídias · ' + pctCAPES + '% citam a CAPES'
                + '</span>'
              + '</div>'

              // Grid de Idiomas — sem classes de cor
              + '<div class="gov-comunic-grid">'
                + '<div class="gov-comunic-mini">'
                  + '<span class="gov-lang-tag">PT</span>'
                  + '<div class="gov-comunic-info">'
                    + '<strong>' + contPT + ' ações</strong>'
                    + '<span>Português</span>'
                  + '</div>'
                + '</div>'
                + '<div class="gov-comunic-mini">'
                  + '<span class="gov-lang-tag">EN</span>'
                  + '<div class="gov-comunic-info">'
                    + '<strong>' + contEN + ' ações</strong>'
                    + '<span>Inglês</span>'
                  + '</div>'
                + '</div>'
                + '<div class="gov-comunic-mini">'
                  + '<span class="gov-lang-tag">ES</span>'
                  + '<div class="gov-comunic-info">'
                    + '<strong>' + contES + ' ações</strong>'
                    + '<span>Espanhol</span>'
                  + '</div>'
                + '</div>'
                + '<div class="gov-comunic-mini">'
                  + '<span class="gov-lang-tag">FR</span>'
                  + '<div class="gov-comunic-info">'
                    + '<strong>' + (contFR + contBi) + ' ações</strong>'
                    + '<span>Francês / Bilíngue</span>'
                  + '</div>'
                + '</div>'
              + '</div>'

              // Canais de Divulgação
              + '<div class="gov-canais-box">'
                + '<span class="gov-canais-tit">Canais e veículos ativos:</span>'
                + '<div class="gov-canais-tags">'
                  + '<span class="gov-canal-chip">Portais Web (UFG, UNIFESP, URCA)</span>'
                  + '<span class="gov-canal-chip">Podcast Ciência Global</span>'
                  + '<span class="gov-canal-chip">Vídeos YouTube</span>'
                  + '<span class="gov-canal-chip">Newsletter GAIA Global</span>'
                + '</div>'
              + '</div>'

              // Rodapé
              + '<div class="gov-infra-foot-neutral">'
                + '<span class="gov-infra-foot-text">Divulgação e transparência multilíngue · Comunicação ativa da rede</span>'
              + '</div>'
            + '</div>';
    }

    /* ---------- Seção Inferior: Abas e Sincronização com CGT_TABELA ---------- */

    function atualizarTabelasAbas(recorte) {
        const c0 = document.getElementById('gov-tab-count-0');
        const c1 = document.getElementById('gov-tab-count-1');
        const c2 = document.getElementById('gov-tab-count-2');
        const c3 = document.getElementById('gov-tab-count-3');
        const c4 = document.getElementById('gov-tab-count-4');

        if (c0) c0.textContent = String(recorte.peiFiltrados.length);
        if (c1) c1.textContent = String(recorte.govIESFiltrados.length);
        if (c2) c2.textContent = '7 pilares';
        if (c3) c3.textContent = String(recorte.riscosFiltrados.length);
        if (c4) c4.textContent = String(recorte.comunicFiltradas.length);

        if (typeof estado.atualizarBlocos === 'function') {
            estado.atualizarBlocos([
                // Bloco 0: plano_acao_pei (Aba 1)
                {
                    docs: recorte.peiFiltrados.map(p => p._original),
                    totalOriginal: recorte.todosPEI.length,
                },
                // Bloco 1: governanca_ies (Aba 2)
                {
                    docs: recorte.govIESFiltrados.map(g => g._original),
                    totalOriginal: recorte.todosGovIES.length,
                },
                // Bloco 2: governanca (Aba 3)
                {
                    docs: [recorte.docGovernanca],
                    totalOriginal: 1,
                },
                // Bloco 3: riscos (Aba 4)
                {
                    docs: recorte.riscosFiltrados.map(r => r._original),
                    totalOriginal: recorte.todosRiscos.length,
                },
                // Bloco 4: comunicacao (Aba 4)
                {
                    docs: recorte.comunicFiltradas.map(c => c._original),
                    totalOriginal: recorte.todasComunic.length,
                },
            ]);
        }
    }

    /* ---------- Atualização Global do Dashboard ---------- */

    function atualizarDashboard() {
        const recorte = extrairRecorte();
        atualizarBotaoFiltros();
        renderChipsResumo(recorte);
        renderPainelInfraestrutura(recorte);
        renderCardMaturidade(recorte);
        renderPainelRiscos(recorte);
        renderCardComunicacao(recorte);
        atualizarTabelasAbas(recorte);
        ativarAba(estado.abaAtiva);
    }

    /* ---------- Ponto de Entrada Global ---------- */

    window.CGT_ATUALIZAR_GOVERNANCA = function (dados, opcoes) {
        estado.dadosBrutos = dados || {};
        if (opcoes && typeof opcoes.atualizarBlocos === 'function') {
            estado.atualizarBlocos = opcoes.atualizarBlocos;
        }

        ligarEventosUI();
        sincronizarInputsFiltro();
        atualizarDashboard();
    };

})();
