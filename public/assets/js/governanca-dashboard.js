
(function () {
    'use strict';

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
        { id: 'comite_gestor', rotulo: 'Comitê Gestor da Rede', desc: 'Reitores e Pró-Reitores de Pós-Graduação e Pesquisa', campo: 'responsabilidades_comite_gestor' },
        { id: 'comite_admin', rotulo: 'Comitê Administrativo & Técnico', desc: 'Diretores de RI e Coordenadores de PPGs das IES', campo: 'responsabilidades_comite_administrativo' },
        { id: 'estrategias', rotulo: 'Estratégias Integradas da Rede', desc: 'Foco nos temas estratégicos e redução de assimetrias', campo: 'estrategias' },
        { id: 'controle', rotulo: 'Controle, Auditoria e Metas', desc: 'Acompanhamento e relatórios', campo: 'controle_monitoramento' },
        { id: 'riscos', rotulo: 'Gestão Preventiva de Riscos', desc: 'Planos de contingência cambial, acadêmica e legal', campo: 'gestao_riscos_estrategia' },
        { id: 'composicao', rotulo: 'Justificativa da Composição', desc: 'Composição e complementaridade da rede', campo: 'justificativa_composicao_rede' },
        { id: 'equidade', rotulo: 'Distribuição Equitativa de Recursos', desc: 'Garantia mínima de cotas a programas emergentes', campo: 'distribuicao_equitativa' },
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

    function iesDaRede() {
        const diag = (estado.dadosBrutos && estado.dadosBrutos.diagnostico) || [];
        const lista = [];
        diag.forEach(item => {
            const dd = item.dados || item;
            const sigla = String(dd.sigla || item.id || dd.ies || '').trim();
            if (sigla && !lista.includes(sigla)) lista.push(sigla);
        });
        const d = estado.dadosBrutos || {};
        (d.governanca_ies || []).forEach(item => {
            const dd = item.dados || item;
            const sigla = String(dd.ies || '').trim();
            const k = sigla.toUpperCase();
            if (sigla && !lista.some(x => x.toUpperCase() === k)) lista.push(sigla);
        });
        return lista;
    }

    function popularSelectIES() {
        const sel = document.getElementById('gov-filtro-ies');
        if (!sel) return;
        const lista = iesDaRede();
        sel.innerHTML = '<option value="">Todas as IES (' + lista.length + ')</option>'
            + lista.map(s => '<option value="' + esc(s) + '">' + esc(s) + '</option>').join('');
        if (estado.filtroIES && !lista.includes(estado.filtroIES)) estado.filtroIES = '';
        sel.value = estado.filtroIES;
    }

    function fmtInt(n) {
        return (Number(n) || 0).toLocaleString('pt-BR');
    }

    function extrairRecorte() {
        const d = estado.dadosBrutos || {};

        const todosGovIES = (d.governanca_ies || []).map(item => {
            const dados = item.dados || item;
            return {
                id: item.id || dados.id,
                ies: dados.ies || '',
                ano: Number(dados.ano) || 2026,
                unidade_ri: String(dados.unidade_ri || '').toLowerCase(),
                centro_linguistico: String(dados.centro_linguistico || '').toLowerCase(),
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
                ies: dados.ies || '',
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
                canal: dados.canal || '',
                ies: dados.ies || '',
                data: dados.data || '',
                idioma: (dados.idioma || 'portugues').toLowerCase(),
                cita_capes: dados.cita_capes === true,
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

        const matchStatusPEI = (val) => {
            if (!estado.filtroStatusPEI) return true;
            if (estado.filtroStatusPEI === 'aprovado') return String(val || '').startsWith('aprovado');
            return val === estado.filtroStatusPEI;
        };

        const govIESFiltrados = todosGovIES.filter(g => {
            if (estado.filtroIES && g.ies !== estado.filtroIES) return false;
            if (estado.filtroAno && String(g.ano) !== String(estado.filtroAno)) return false;
            if (estado.filtroStatusPEI) {
                const p = todosPEI.find(pei => pei.ies === g.ies);
                if (p && !matchStatusPEI(p.status)) return false;
            }
            return true;
        });

        const peiFiltrados = todosPEI.filter(p => {
            if (estado.filtroIES && p.ies !== estado.filtroIES) return false;
            if (estado.filtroStatusPEI && !matchStatusPEI(p.status)) return false;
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

        const todosMarcos = (d.marcos_governanca || []).map(item => {
            const dados = item.dados || item;
            return {
                id: item.id || dados.id,
                ano: Number(dados.ano) || null,
                _original: item,
            };
        });
        const marcosFiltrados = todosMarcos.filter(m => {
            if (estado.filtroAno && m.ano && String(m.ano) !== estado.filtroAno) return false;
            return true;
        });

        return {
            todosGovIES,
            todosPEI,
            todosRiscos,
            todasComunic,
            todosMarcos,
            docGovernanca,
            govIESFiltrados,
            peiFiltrados,
            riscosFiltrados,
            comunicFiltradas,
            marcosFiltrados,
        };
    }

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
            const nIes = iesDaRede().length;
            const iesTxt = estado.filtroIES ? ('IES ' + estado.filtroIES) : ('Rede (' + nIes + ' IES)');
            const anoTxt = estado.filtroAno ? ('Ref. ' + estado.filtroAno) : 'Todos os anos';
            resumoPill.textContent = iesTxt + ' · ' + anoTxt;
        }
    }

    function renderPainelInfraestrutura(recorte) {
        const host = document.getElementById('gov-painel-infraestrutura');
        const badge = document.getElementById('gov-badge-infraestrutura');
        if (!host) return;

        const todasIES = iesDaRede();
        const listaIES = estado.filtroIES ? [estado.filtroIES] : todasIES;
        const anoRef = estado.filtroAno ? Number(estado.filtroAno) : null;

        const NI = '<span class="tb-badge tb-neutro">Não informado</span>';

        const rows = listaIES.map(sigla => {
            const doIes = recorte.todosGovIES.filter(g => String(g.ies).trim().toUpperCase() === sigla.toUpperCase());
            const regAno = (anoRef && doIes.find(g => g.ano === anoRef))
                || doIes.slice().sort((x, y) => y.ano - x.ano)[0]
                || null;

            let riBadge = NI, lingBadge = NI, totalRecursos = 0;
            if (regAno) {
                if (regAno.unidade_ri === 'sim') riBadge = '<span class="tb-badge tb-neutro">Oficial</span>';
                else if (regAno.unidade_ri === 'em_inclusao') riBadge = '<span class="tb-badge tb-aviso">Em inclusão</span>';
                else if (regAno.unidade_ri) riBadge = '<span class="tb-badge tb-neutro">Não possui</span>';

                if (regAno.centro_linguistico === 'sim') lingBadge = '<span class="tb-badge tb-neutro">Próprio</span>';
                else if (regAno.centro_linguistico === 'parceria_externa') lingBadge = '<span class="tb-badge tb-neutro">Parceria Ext.</span>';
                else if (regAno.centro_linguistico) lingBadge = '<span class="tb-badge tb-neutro">Não possui</span>';

                totalRecursos = regAno.recursos.length;
            }

            return { sigla, regAno, riBadge, lingBadge, totalRecursos };
        });

        if (badge) {
            badge.textContent = rows.length + ' IES monitoradas';
        }

        if (!rows.length) {
            host.innerHTML = '<div class="ioc-loading-box">Nenhuma instituição cadastrada nesta rede.</div>';
            return;
        }

        const comRI = rows.filter(r => r.regAno && r.regAno.unidade_ri === 'sim').length;
        const comLing = rows.filter(r => r.regAno && r.regAno.centro_linguistico === 'sim').length;
        const rodape = rows.every(r => !r.regAno)
            ? 'Nenhuma IES informou infraestrutura institucional ainda.'
            : comRI + ' de ' + rows.length + ' IES com unidade de RI oficial · '
              + comLing + ' de ' + rows.length + ' com centro linguístico próprio.';

        host.innerHTML = ''
            + '<div class="gov-infra-table-wrap">'
              + '<table class="gov-infra-table">'
                + '<thead>'
                  + '<tr>'
                    + '<th>IES</th>'
                    + '<th style="text-align:center;">Unidade RI</th>'
                    + '<th style="text-align:center;">Centro Idiomas</th>'
                    + '<th style="text-align:right;">Recursos Ativos</th>'
                  + '</tr>'
                + '</thead>'
                + '<tbody>'
                  + rows.map(r =>
                      '<tr>'
                        + '<td><strong>' + esc(r.sigla) + '</strong></td>'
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
              + '<span class="gov-infra-foot-text">' + esc(rodape) + '</span>'
            + '</div>';
    }

    function renderCardMaturidade(recorte) {
        const host = document.getElementById('gov-card-maturidade');
        if (!host) return;

        const docGov = recorte.docGovernanca || {};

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

              + '<div class="gov-pilares-list">'
                + pilaresAvaliados.map(p =>
                    '<div class="gov-pilar-item">'
                      + '<div class="gov-pilar-text">'
                        + '<strong>' + esc(p.rotulo) + '</strong>'
                        + '<span>' + esc(p.desc) + '</span>'
                      + '</div>'
                      + '<span class="gov-pilar-tag">' + (p.preenchido ? 'Registrado' : 'Não informado') + '</span>'
                    + '</div>'
                ).join('')
              + '</div>'

              + '<div class="gov-pilar-foot">'
                + totalPreenchidos + ' de ' + totalPilares + ' pilares registrados · ' + iesDaRede().length + ' IES na rede'
              + '</div>'
            + '</div>';
    }

    function textoPreenchido(v) {
        return typeof v === 'string' && v.trim().length > 0;
    }

    function renderAvisoEstrategia(host, texto, tabIdx, rotuloBtn) {
        host.innerHTML = ''
            + '<div class="gov-aviso-estrategia" role="note">'
              + '<i class="fi fi-rr-info" aria-hidden="true"></i>'
              + '<p>' + esc(texto) + '</p>'
              + '<button type="button" class="gov-aviso-estrategia-btn">' + esc(rotuloBtn) + '</button>'
            + '</div>';
        const btn = host.querySelector('.gov-aviso-estrategia-btn');
        if (btn) btn.addEventListener('click', function () {
            if (typeof window.CGT_GOVERNANCA_ABRIR_CADASTRO === 'function') window.CGT_GOVERNANCA_ABRIR_CADASTRO(tabIdx);
        });
    }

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

        if (recorte.todosRiscos.length === 0 && textoPreenchido((recorte.docGovernanca || {}).gestao_riscos_estrategia)) {
            renderAvisoEstrategia(host,
                'Você já descreveu sua estratégia de gestão de riscos no Plano de Governança, mas ainda não cadastrou nenhum risco individual — isso é o que conta para o indicador do Anexo III.',
                3, 'Cadastrar risco');
            return;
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

    function renderCardComunicacao(recorte) {
        const host = document.getElementById('gov-card-comunicacao');
        if (!host) return;

        const acoes = recorte.comunicFiltradas;
        const total = acoes.length;

        const contPT = acoes.filter(a => a.idioma === 'portugues').length;
        const contEN = acoes.filter(a => a.idioma === 'ingles').length;
        const contES = acoes.filter(a => a.idioma === 'espanhol').length;
        const contFR = acoes.filter(a => a.idioma === 'frances').length;
        const contBi = acoes.filter(a => a.idioma === 'bilingue').length;

        const canais = Array.from(new Set(acoes.map(a => String(a.canal || '').trim()).filter(Boolean)));
        const totalCitaCAPES = acoes.filter(a => a.cita_capes).length;
        const badgeIdiomas = document.getElementById('gov-badge-idiomas');
        if (badgeIdiomas) {
            const nIdiomas = new Set(acoes.map(a => a.idioma).filter(Boolean)).size;
            badgeIdiomas.textContent = nIdiomas + (nIdiomas === 1 ? ' idioma ativo' : ' idiomas ativos');
        }

        if (recorte.todasComunic.length === 0 && textoPreenchido((recorte.docGovernanca || {}).estrategias_comunicacao_divulgacao)) {
            renderAvisoEstrategia(host,
                'Você já descreveu sua estratégia de comunicação e divulgação no Plano de Governança, mas ainda não cadastrou nenhuma ação de comunicação — isso é o que conta para o indicador do Anexo III.',
                4, 'Cadastrar ação');
            return;
        }

        const pctCAPES = total > 0 ? Math.round((totalCitaCAPES / total) * 100) : 0;

        host.innerHTML = ''
            + '<div class="d6-sintese-content">'

              + '<div class="gov-maturidade-head">'
                + '<span class="gov-maturidade-tit">Ações de Comunicação Registradas</span>'
                + '<span class="gov-maturidade-sub">'
                  + fmtInt(total) + ' publicações e mídias · ' + pctCAPES + '% citam a CAPES'
                + '</span>'
              + '</div>'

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

              + (canais.length
                  ? '<div class="gov-canais-box">'
                      + '<span class="gov-canais-tit">Canais e veículos ativos:</span>'
                      + '<div class="gov-canais-tags">'
                        + canais.map(c => '<span class="gov-canal-chip">' + esc(c) + '</span>').join('')
                      + '</div>'
                    + '</div>'
                  : '')

              + '<div class="gov-infra-foot-neutral">'
                + '<span class="gov-infra-foot-text">' + (total ? 'Divulgação e transparência multilíngue' : 'Nenhuma ação de comunicação registrada ainda.') + '</span>'
              + '</div>'
            + '</div>';
    }

    function atualizarTabelasAbas(recorte) {
        const c0 = document.getElementById('gov-tab-count-0');
        const c1 = document.getElementById('gov-tab-count-1');
        const c2 = document.getElementById('gov-tab-count-2');
        const c3 = document.getElementById('gov-tab-count-3');
        const c4 = document.getElementById('gov-tab-count-4');
        const c5 = document.getElementById('gov-tab-count-5');

        if (c0) c0.textContent = String(recorte.peiFiltrados.length);
        if (c1) c1.textContent = String(recorte.govIESFiltrados.length);
        if (c2) c2.textContent = '7 pilares';
        if (c3) c3.textContent = String(recorte.riscosFiltrados.length);
        if (c4) c4.textContent = String(recorte.comunicFiltradas.length);
        if (c5) c5.textContent = String((recorte.marcosFiltrados || []).length);

        if (typeof estado.atualizarBlocos === 'function') {
            estado.atualizarBlocos([

                {
                    docs: recorte.peiFiltrados.map(p => p._original),
                    totalOriginal: recorte.todosPEI.length,
                },

                {
                    docs: recorte.govIESFiltrados.map(g => g._original),
                    totalOriginal: recorte.todosGovIES.length,
                },

                {
                    docs: [recorte.docGovernanca],
                    totalOriginal: 1,
                },

                {
                    docs: recorte.riscosFiltrados.map(r => r._original),
                    totalOriginal: recorte.todosRiscos.length,
                },

                {
                    docs: recorte.comunicFiltradas.map(c => c._original),
                    totalOriginal: recorte.todasComunic.length,
                },

                {
                    docs: (recorte.marcosFiltrados || []).map(m => m._original || m),
                    totalOriginal: (recorte.todosMarcos || []).length,
                },
            ]);
        }
    }

    function normalizarNivel(v) {
        return String(v || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim();
    }

    const RADAR_CORES = ['#1b6b3a', '#2563eb', '#d97706', '#7c3aed', '#0891b2', '#db2777'];

    function renderChartMaturidadeIES(recorte) {
        const host = document.getElementById('gov-chart-maturidade-ies');
        const badge = document.getElementById('gov-badge-chart-maturidade');
        if (!host) return;

        const todasIES = iesDaRede();
        const listaIES = estado.filtroIES ? [estado.filtroIES] : todasIES;
        const anoRef = estado.filtroAno ? Number(estado.filtroAno) : null;

        if (badge) {
            badge.textContent = listaIES.length + (listaIES.length === 1 ? ' IES' : ' IES');
        }

        if (!listaIES.length) {
            host.innerHTML = '<div class="ioc-loading-box">Nenhuma instituição cadastrada nesta rede.</div>';
            return;
        }

        const maxPPGs = Math.max(
            1,
            ...recorte.todosGovIES.map(g => g.ppgs_nota_5 + g.ppgs_nota_6 + g.ppgs_nota_7)
        );

        const eixos = [
            { id: 'ri', rotulo: 'Unidade RI' },
            { id: 'ling', rotulo: 'Centro Idiomas' },
            { id: 'rec', rotulo: 'Recursos (8)' },
            { id: 'pei', rotulo: 'PEI / PDI' },
            { id: 'ppgs', rotulo: 'PPGs 5–7' },
        ];

        const series = listaIES.map((sigla, idx) => {
            const doIes = recorte.todosGovIES.filter(g => String(g.ies).trim().toUpperCase() === sigla.toUpperCase());
            const reg = (anoRef && doIes.find(g => g.ano === anoRef))
                || doIes.slice().sort((x, y) => y.ano - x.ano)[0]
                || null;
            const pei = recorte.todosPEI.find(p => String(p.ies).trim().toUpperCase() === sigla.toUpperCase());

            let sRI = 0, sLing = 0, sRec = 0, sPPG = 0, sPEI = 0;
            if (reg) {
                if (reg.unidade_ri === 'sim') sRI = 100;
                else if (reg.unidade_ri === 'em_inclusao') sRI = 50;

                if (reg.centro_linguistico === 'sim') sLing = 100;
                else if (reg.centro_linguistico === 'parceria_externa') sLing = 60;

                sRec = Math.min(100, Math.round((reg.recursos.length / 8) * 100));
                const totalPPG = reg.ppgs_nota_5 + reg.ppgs_nota_6 + reg.ppgs_nota_7;
                sPPG = Math.min(100, Math.round((totalPPG / maxPPGs) * 100));
            }
            if (pei) {
                const st = normalizarNivel(pei.status);
                if (st.startsWith('aprovado')) sPEI = 100;
                else if (st === 'em_tramitacao') sPEI = 65;
                else if (st === 'em_elaboracao') sPEI = 35;
            }

            const valores = [sRI, sLing, sRec, sPEI, sPPG];
            const media = Math.round(valores.reduce((a, b) => a + b, 0) / valores.length);
            return {
                sigla,
                cor: RADAR_CORES[idx % RADAR_CORES.length],
                valores,
                media,
            };
        });

        const cx = 140, cy = 122, raio = 78;
        const nEixos = eixos.length;
        const dark = document.documentElement.classList.contains('darkmode');
        const ringStroke = dark ? 'rgba(255,255,255,0.12)' : '#e2e8f0';
        const axisStroke = dark ? 'rgba(255,255,255,0.10)' : '#cbd5e1';
        const labelFill = dark ? '#cbd5e1' : '#475569';

        const ponto = (i, pct) => {
            const ang = (Math.PI * 2 * i) / nEixos - Math.PI / 2;
            const r = (Math.max(0, Math.min(100, pct)) / 100) * raio;
            return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
        };

        let svg = '<svg class="gov-radar-svg" viewBox="0 0 280 248" role="img" aria-label="Radar de maturidade institucional por IES">';
        [25, 50, 75, 100].forEach(nivel => {
            const pts = eixos.map((_, i) => ponto(i, nivel).map(v => v.toFixed(1)).join(',')).join(' ');
            svg += '<polygon points="' + pts + '" fill="none" stroke="' + ringStroke + '" stroke-width="0.9" />';
        });

        eixos.forEach((eixo, i) => {
            const [x2, y2] = ponto(i, 100);
            svg += '<line x1="' + cx + '" y1="' + cy + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + axisStroke + '" stroke-width="0.9" />';
            const [lx, ly] = ponto(i, 122);
            const anchor = Math.abs(lx - cx) < 12 ? 'middle' : (lx > cx ? 'start' : 'end');
            svg += '<text x="' + lx.toFixed(1) + '" y="' + (ly + 3).toFixed(1) + '" text-anchor="' + anchor + '" fill="' + labelFill + '" font-size="10" font-weight="600">' + esc(eixo.rotulo) + '</text>';
        });

        series.forEach(s => {
            const pts = s.valores.map((v, i) => ponto(i, v).map(c => c.toFixed(1)).join(',')).join(' ');
            svg += '<polygon points="' + pts + '" fill="' + s.cor + '" fill-opacity="0.10" stroke="' + s.cor + '" stroke-width="1.8" stroke-linejoin="round" data-radar-ies="' + esc(s.sigla) + '" />';
            s.valores.forEach((v, i) => {
                const [px, py] = ponto(i, v);
                svg += '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="2.6" fill="' + s.cor + '" />';
            });
        });
        svg += '</svg>';

        const legenda = series.map(s =>
            '<span class="gov-radar-leg-item" data-leg-ies="' + esc(s.sigla) + '" title="' + esc(s.sigla) + ': média ' + s.media + '%">'
            + '<i class="gov-radar-dot" style="background:' + s.cor + ';"></i>'
            + '<strong>' + esc(s.sigla) + '</strong>'
            + '<span>' + s.media + '%</span>'
            + '</span>'
        ).join('');

        host.innerHTML = '<div class="gov-radar-wrap">' + svg + '<div class="gov-radar-legend">' + legenda + '</div></div>';
    }

    function renderChartEvolucaoPEI(recorte) {
        const host = document.getElementById('gov-chart-evolucao-pei');
        const badge = document.getElementById('gov-badge-chart-pei');
        if (!host) return;

        const peis = recorte.peiFiltrados;
        if (badge) {
            badge.textContent = peis.length + (peis.length === 1 ? ' plano' : ' planos');
        }

        if (!peis.length) {
            host.innerHTML = '<div class="ioc-loading-box">Nenhum Plano Estratégico (PEI / PDI) registrado para o filtro atual.</div>';
            return;
        }

        const grupos = [
            { chave: 'aprovado', rotulo: 'Aprovado (CONSUNI / Pró-Reitoria)', cor: '#1b6b3a', itens: [] },
            { chave: 'em_tramitacao', rotulo: 'Em Tramitação nos Colegiados', cor: '#d97706', itens: [] },
            { chave: 'em_elaboracao', rotulo: 'Em Elaboração / Minuta', cor: '#64748b', itens: [] },
            { chave: 'outros', rotulo: 'Outros / Pendente', cor: '#94a3b8', itens: [] },
        ];

        peis.forEach(p => {
            const st = normalizarNivel(p.status);
            if (st.startsWith('aprovado')) grupos[0].itens.push(p);
            else if (st === 'em_tramitacao') grupos[1].itens.push(p);
            else if (st === 'em_elaboracao') grupos[2].itens.push(p);
            else grupos[3].itens.push(p);
        });

        const gruposVisiveis = grupos.filter(g => g.itens.length > 0 || g.chave !== 'outros');
        const total = Math.max(1, peis.length);

        const barrasHtml = gruposVisiveis.map(g => {
            const qtd = g.itens.length;
            const pct = Math.round((qtd / total) * 100);
            const iesTags = g.itens.map(i => esc(i.ies || 'IES')).filter(Boolean).join(', ');
            return '<div class="ioc-bar-row" title="' + esc(g.rotulo) + ': ' + qtd + ' (' + pct + '%)' + (iesTags ? ' · ' + iesTags : '') + '">'
                + '<div class="ioc-bar-ies"><span>' + esc(g.rotulo.split(' (')[0]) + '</span></div>'
                + '<div class="ioc-bar-track">'
                  + '<div class="ioc-bar-fill" style="width:' + Math.max(qtd ? 6 : 0, pct) + '%; background:' + g.cor + ';"></div>'
                + '</div>'
                + '<div class="ioc-bar-metrics"><strong>' + qtd + ' (' + pct + '%)</strong></div>'
                + '</div>';
        }).join('');

        const porAno = {};
        peis.forEach(p => {
            const m = String(p.data_envio || '').match(/(20\d{2})/);
            if (m) porAno[m[1]] = (porAno[m[1]] || 0) + 1;
        });
        const anosKeys = Object.keys(porAno).sort();
        const rodape = anosKeys.length
            ? 'Envios por ano: ' + anosKeys.map(a => a + ' (' + porAno[a] + ')').join(' · ')
            : peis.filter(p => normalizarNivel(p.status).startsWith('aprovado')).length + ' de ' + peis.length + ' planos aprovados na rede.';

        host.innerHTML = '<div class="ioc-bars-list">' + barrasHtml + '</div>'
            + '<div class="gov-infra-foot-neutral"><span class="gov-infra-foot-text">' + esc(rodape) + '</span></div>';
    }

    function renderChartRiscosMatriz(recorte) {
        const host = document.getElementById('gov-chart-riscos-matriz');
        const badge = document.getElementById('gov-badge-chart-riscos');
        if (!host) return;

        const riscos = recorte.riscosFiltrados;
        if (badge) {
            badge.textContent = riscos.length + (riscos.length === 1 ? ' risco' : ' riscos');
        }

        if (!riscos.length) {
            host.innerHTML = '<div class="ioc-loading-box">Nenhum risco cadastrado para o filtro atual.</div>';
            return;
        }

        const probs = [
            { chave: 'alta', rotulo: 'Alta' },
            { chave: 'media', rotulo: 'Média' },
            { chave: 'baixa', rotulo: 'Baixa' },
        ];
        const imps = [
            { chave: 'baixo', rotulo: 'Baixo' },
            { chave: 'medio', rotulo: 'Médio' },
            { chave: 'alto', rotulo: 'Alto' },
        ];

        const buckets = {};
        probs.forEach(p => imps.forEach(i => { buckets[p.chave + '_' + i.chave] = []; }));

        riscos.forEach(r => {
            const pNorm = normalizarNivel(r.probabilidade);
            const iNorm = normalizarNivel(r.impacto);
            const pKey = pNorm.startsWith('alt') ? 'alta' : (pNorm.startsWith('baix') ? 'baixa' : 'media');
            const iKey = iNorm.startsWith('alt') ? 'alto' : (iNorm.startsWith('baix') ? 'baixo' : 'medio');
            buckets[pKey + '_' + iKey].push(r);
        });

        const nivelSeveridade = (pKey, iKey) => {
            const pScore = pKey === 'alta' ? 3 : (pKey === 'media' ? 2 : 1);
            const iScore = iKey === 'alto' ? 3 : (iKey === 'medio' ? 2 : 1);
            const prod = pScore * iScore;
            if (prod >= 6) return 'is-critico';
            if (prod >= 3) return 'is-moderado';
            return 'is-baixo';
        };

        let gridHtml = '<div class="gov-matriz-wrap">'
            + '<div class="gov-matriz-grid" role="table" aria-label="Matriz Probabilidade versus Impacto">'
            + '<div class="gov-matriz-corner">Prob. \\ Imp.</div>'
            + imps.map(i => '<div class="gov-matriz-col-head">' + esc(i.rotulo) + '</div>').join('');

        probs.forEach(p => {
            gridHtml += '<div class="gov-matriz-row-head">' + esc(p.rotulo) + '</div>';
            imps.forEach(i => {
                const lista = buckets[p.chave + '_' + i.chave];
                const sev = nivelSeveridade(p.chave, i.chave);
                const tip = lista.length
                    ? lista.map(r => '• ' + r.titulo).join('\n')
                    : 'Sem riscos neste quadrante';
                gridHtml += '<div class="gov-matriz-cell ' + sev + (lista.length ? ' has-items' : '') + '" title="' + esc(tip) + '">'
                    + '<strong>' + lista.length + '</strong>'
                    + '<span>' + (lista.length === 1 ? 'risco' : 'riscos') + '</span>'
                    + '</div>';
            });
        });

        gridHtml += '</div>'
            + '<div class="gov-infra-foot-neutral"><span class="gov-infra-foot-text">'
            + 'Passe o cursor sobre cada quadrante para ver os riscos mapeados.'
            + '</span></div>'
            + '</div>';

        host.innerHTML = gridHtml;
    }

    function renderChartComunicacaoIdioma(recorte) {
        const host = document.getElementById('gov-chart-comunicacao-idioma');
        const badge = document.getElementById('gov-badge-chart-comunicacao');
        if (!host) return;

        const acoes = recorte.comunicFiltradas;
        if (badge) {
            badge.textContent = acoes.length + (acoes.length === 1 ? ' ação' : ' ações');
        }

        if (!acoes.length) {
            host.innerHTML = '<div class="ioc-loading-box">Nenhuma ação de comunicação registrada para o filtro atual.</div>';
            return;
        }

        const ROTULOS_IDIOMA = {
            portugues: 'Português',
            ingles: 'Inglês',
            espanhol: 'Espanhol',
            frances: 'Francês',
            bilingue: 'Bilíngue',
        };
        const CORES_IDIOMA = {
            portugues: '#1b6b3a',
            ingles: '#2563eb',
            espanhol: '#d97706',
            frances: '#7c3aed',
            bilingue: '#0891b2',
        };

        const mapa = {};
        acoes.forEach(a => {
            const idNorm = normalizarNivel(a.idioma) || 'portugues';
            if (!mapa[idNorm]) {
                mapa[idNorm] = { chave: idNorm, total: 0, citaCapes: 0 };
            }
            mapa[idNorm].total += 1;
            if (a.cita_capes) mapa[idNorm].citaCapes += 1;
        });

        const itens = Object.values(mapa).sort((a, b) => b.total - a.total);
        const totalGeral = Math.max(1, acoes.length);
        const maxItem = Math.max(1, ...itens.map(i => i.total));

        const barrasHtml = itens.map(it => {
            const rotulo = ROTULOS_IDIOMA[it.chave] || (it.chave.charAt(0).toUpperCase() + it.chave.slice(1));
            const cor = CORES_IDIOMA[it.chave] || '#64748b';
            const pctLarg = Math.max(6, Math.round((it.total / maxItem) * 100));
            const pctTotal = Math.round((it.total / totalGeral) * 100);
            return '<div class="ioc-bar-row" title="' + esc(rotulo) + ': ' + it.total + ' ações (' + it.citaCapes + ' citam a CAPES)">'
                + '<div class="ioc-bar-ies"><span>' + esc(rotulo) + '</span></div>'
                + '<div class="ioc-bar-track">'
                  + '<div class="ioc-bar-fill" style="width:' + pctLarg + '%; background:' + cor + ';"></div>'
                + '</div>'
                + '<div class="ioc-bar-metrics"><strong>' + it.total + ' (' + pctTotal + '%) · ' + it.citaCapes + ' CAPES</strong></div>'
                + '</div>';
        }).join('');

        const totalCapes = acoes.filter(a => a.cita_capes).length;
        const pctCapes = Math.round((totalCapes / totalGeral) * 100);

        host.innerHTML = '<div class="ioc-bars-list">' + barrasHtml + '</div>'
            + '<div class="gov-infra-foot-neutral"><span class="gov-infra-foot-text">'
            + totalCapes + ' de ' + acoes.length + ' ações (' + pctCapes + '%) citam a CAPES.'
            + '</span></div>';
    }

    function atualizarDashboard() {
        const recorte = extrairRecorte();
        atualizarBotaoFiltros();
        renderChipsResumo(recorte);
        renderPainelInfraestrutura(recorte);
        renderCardMaturidade(recorte);
        renderPainelRiscos(recorte);
        renderCardComunicacao(recorte);
        renderChartMaturidadeIES(recorte);
        renderChartEvolucaoPEI(recorte);
        renderChartRiscosMatriz(recorte);
        renderChartComunicacaoIdioma(recorte);
        atualizarTabelasAbas(recorte);
        ativarAba(estado.abaAtiva);
    }

    window.CGT_ATUALIZAR_GOVERNANCA = function (dados, opcoes) {
        estado.dadosBrutos = dados || {};
        if (opcoes && typeof opcoes.atualizarBlocos === 'function') {
            estado.atualizarBlocos = opcoes.atualizarBlocos;
        }

        ligarEventosUI();
        popularSelectIES();
        sincronizarInputsFiltro();
        atualizarDashboard();
    };

})();
