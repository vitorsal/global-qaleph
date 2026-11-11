/**
 * setor-nao-academico-dashboard.js
 *
 * Dashboard Gerencial de Transferência de Conhecimento, Inovação e Impacto Social
 * Dimensão 7 · Ações com o Setor Não Acadêmico · CAPES Global
 *
 * Estrutura:
 *   1. Barra de Filtros (Topo): IES (1 das 6 ou 'Todas'), Tipo de Parceiro e Tema Estratégico.
 *   2. Linha 1 (50% / 50%):
 *      - Esquerda: Gráfico de Rosca com Distribuição por Tipo de Ator Não Acadêmico.
 *      - Direita: Gráfico de Barras com Parcerias Intersetoriais por Tema Estratégico.
 *   3. Linha 2 (50% / 50%):
 *      - Esquerda: Painel de Transferência de Tecnologia e Extensão Sociotécnica.
 *      - Direita: Card de Gestão de Produções de Impacto na Sociedade.
 *   4. Seção Inferior: Tabela Unificada em 2 Abas (Parcerias Ativas vs Produções de Impacto).
 */

(function () {
    'use strict';

    const IES_LISTA = ['UFG', 'UNIFESP', 'UFRRJ', 'UNISC', 'IF Goiano', 'URCA'];

    const TIPOS_PARCEIRO = [
        { cod: 'GOVERNO', label: 'Governo & Órgãos Públicos', cor: '#18181B' },
        { cod: 'EMPRESA', label: 'Empresas & Setor Produtivo', cor: '#3F3F46' },
        { cod: 'SOCIEDADE_CIVIL', label: 'Sociedade Civil Organizada', cor: '#71717A' },
        { cod: 'POLO_INOVACAO', label: 'Polos de Inovação & Parques', cor: '#A1A1AA' },
    ];

    const TEMAS_LISTA = [
        { id: 'Biodiversidade e Sustentabilidade', rotulo: 'Biodiversidade e Sustentabilidade' },
        { id: 'Saúde Única', rotulo: 'Saúde Única' },
        { id: 'Equidade, Diversidade e Redução das Desigualdades', rotulo: 'Equidade, Diversidade e Inclusão' },
        { id: 'Ciência e Inovação para o Desenvolvimento Sustentável', rotulo: 'Ciência, Tecnologia e Inovação' },
    ];

    const TIPOS_PRODUCAO_MAP = {
        'patente': { label: 'Patentes & Prop. Intelectual' },
        'software': { label: 'Softwares & Soluções Digitais' },
        'tecnica': { label: 'Tecnologias Sociais & Técnicas' },
        'politica_publica': { label: 'Políticas Públicas & Normas' },
        'relatorio_tecnico': { label: 'Relatórios Técnicos & Diretrizes' },
        'outro': { label: 'Outras Produções de Impacto' },
    };

    const estado = {
        dadosBrutos: null,
        filtroIES: '',
        filtroTipo: '',
        filtroTema: '',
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

    function normalizarTipoEntidade(tipo) {
        if (!tipo) return 'EMPRESA';
        const t = String(tipo).toUpperCase().trim();
        if (t.includes('GOV') || t.includes('PUBLIC') || t.includes('ORGAO')) return 'GOVERNO';
        if (t.includes('EMPR') || t.includes('PRODUTIV') || t.includes('IND')) return 'EMPRESA';
        if (t.includes('SOCIEDADE') || t.includes('CIVIL') || t.includes('TERCEIRO') || t.includes('ONG')) return 'SOCIEDADE_CIVIL';
        if (t.includes('POLO') || t.includes('INOV') || t.includes('PARQUE') || t.includes('HUB')) return 'POLO_INOVACAO';
        return 'EMPRESA';
    }

    function normalizarTema(tema) {
        if (!tema) return 'Ciência e Inovação para o Desenvolvimento Sustentável';
        const t = String(tema).toLowerCase();
        if (t.includes('biodiv') || t.includes('sustent')) return 'Biodiversidade e Sustentabilidade';
        if (t.includes('saúde') || t.includes('saude') || t.includes('única') || t.includes('unica')) return 'Saúde Única';
        if (t.includes('equidade') || t.includes('diversidade') || t.includes('desigual') || t.includes('inclus')) return 'Equidade, Diversidade e Redução das Desigualdades';
        if (t.includes('ciência') || t.includes('ciencia') || t.includes('inov')) return 'Ciência e Inovação para o Desenvolvimento Sustentável';
        return tema;
    }

    /* ---------- Extração e Filtragem de Dados ---------- */

    function extrairRecorte() {
        const d = estado.dadosBrutos || {};
        const todasSNA = (d.setor_nao_academico || []).map(item => {
            const dados = item.dados || item;
            return {
                id: item.id || dados.id,
                instituicao_id: dados.instituicao_id || dados.ies || 'UFG',
                nome_entidade: dados.nome_entidade || dados.nome_parceiro || 'Parceiro Intersetorial',
                tipo_entidade: normalizarTipoEntidade(dados.tipo_entidade || dados.tipo_parceiro),
                tema_id: normalizarTema(dados.tema_id || dados.tema),
                justificativa: dados.justificativa || dados.descricao || 'Cooperação estratégica intersetorial',
                data_inicio: dados.data_inicio || '',
                data_fim: dados.data_fim || '',
                foco: dados.foco || 'inovacao',
                pais: dados.pais || 'Brasil',
                _original: item,
            };
        });

        const todasProd = (d.producoes_impacto_sociedade || []).map(item => {
            const dados = item.dados || item;
            return {
                id: item.id || dados.id,
                instituicao_id: dados.instituicao_id || dados.ies || 'UFG',
                titulo: dados.titulo || 'Produção de Impacto Social',
                tipo_producao: (dados.tipo_producao || 'outro').toLowerCase(),
                tema_id: normalizarTema(dados.tema_id || dados.tema),
                nome_parceiro: dados.nome_parceiro || 'Entidade Parceira',
                ano: dados.ano || 2024,
                impacto_gerado: dados.impacto_gerado || '',
                autores: dados.autores || '',
                _original: item,
            };
        });

        const snaFiltradas = todasSNA.filter(s => {
            if (estado.filtroIES && s.instituicao_id !== estado.filtroIES) return false;
            if (estado.filtroTipo && s.tipo_entidade !== estado.filtroTipo) return false;
            if (estado.filtroTema && s.tema_id !== estado.filtroTema) return false;
            return true;
        });

        const prodFiltradas = todasProd.filter(p => {
            if (estado.filtroIES && p.instituicao_id !== estado.filtroIES) return false;
            if (estado.filtroTema && p.tema_id !== estado.filtroTema) return false;
            // Se filtroTipo ativo, filtra produções cujo parceiro corresponde a esse tipo
            if (estado.filtroTipo) {
                const parceiroOrig = todasSNA.find(s =>
                    s.nome_entidade.toLowerCase().includes(p.nome_parceiro.toLowerCase()) ||
                    p.nome_parceiro.toLowerCase().includes(s.nome_entidade.toLowerCase())
                );
                if (parceiroOrig && parceiroOrig.tipo_entidade !== estado.filtroTipo) return false;
            }
            return true;
        });

        return {
            todasSNA,
            todasProd,
            snaFiltradas,
            prodFiltradas,
        };
    }

    /* ---------- Contagem e Toggle da Barra de Filtros ---------- */

    function contarFiltrosAtivos() {
        return [estado.filtroIES, estado.filtroTipo, estado.filtroTema]
            .filter(Boolean).length;
    }

    function atualizarBotaoFiltros() {
        const btn = document.getElementById('sna-filtros-toggle');
        const painel = document.getElementById('sna-filtros-bar');
        const count = contarFiltrosAtivos();

        if (btn) {
            const badge = btn.querySelector('.sna-filtros-badge');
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
            btn.classList.toggle('sna-toggle-ativo', count > 0);
            btn.setAttribute('aria-expanded', estado.filtroAberto ? 'true' : 'false');
        }

        if (painel) {
            painel.classList.toggle('sna-filtros-aberta', estado.filtroAberto);
            painel.setAttribute('aria-hidden', estado.filtroAberto ? 'false' : 'true');
        }
    }

    function injetarBotaoToggle() {
        if (document.getElementById('sna-filtros-toggle')) return;
        const topbarAcoes = document.querySelector('.cgt-topbar-acoes');
        if (!topbarAcoes) return;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'sna-filtros-toggle';
        btn.className = 'sna-filtros-toggle-btn';
        btn.setAttribute('aria-controls', 'sna-filtros-bar');
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('title', 'Mostrar ou ocultar filtros');
        btn.innerHTML =
            '<svg class="sna-toggle-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor"'
            + ' stroke-width="1.75" stroke-linecap="round" aria-hidden="true">'
            + '<path d="M2 4h12"/><path d="M5 8h6"/><path d="M7 12h2"/>'
            + '</svg>'
            + '<span>Filtros</span>'
            + '<span class="sna-filtros-badge" hidden role="status" aria-atomic="true"></span>';

        btn.addEventListener('click', () => {
            estado.filtroAberto = !estado.filtroAberto;
            atualizarBotaoFiltros();
        });

        topbarAcoes.prepend(btn);
    }

    /* ---------- Sincronização dos Filtros da UI ---------- */

    function sincronizarInputsFiltro() {
        const selIES = document.getElementById('sna-filtro-ies');
        if (selIES) selIES.value = estado.filtroIES;
        const selTipo = document.getElementById('sna-filtro-tipo');
        if (selTipo) selTipo.value = estado.filtroTipo;
        const selTema = document.getElementById('sna-filtro-tema');
        if (selTema) selTema.value = estado.filtroTema;
    }

    function ativarAba(idx) {
        const numIdx = Number(idx) || 0;
        estado.abaAtiva = numIdx;
        const nav = document.getElementById('sna-tabs-nav');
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
                sec.classList.toggle('ioc-bloco-ativo', i === numIdx);
            });
        }
    }

    function ligarEventosUI() {
        if (estado.inicializado) return;
        estado.inicializado = true;

        injetarBotaoToggle();

        const selIES = document.getElementById('sna-filtro-ies');
        const selTipo = document.getElementById('sna-filtro-tipo');
        const selTema = document.getElementById('sna-filtro-tema');
        const btnLimpar = document.getElementById('sna-btn-limpar');

        if (selIES) {
            selIES.addEventListener('change', () => {
                estado.filtroIES = selIES.value;
                atualizarDashboard();
            });
        }

        if (selTipo) {
            selTipo.addEventListener('change', () => {
                estado.filtroTipo = selTipo.value;
                atualizarDashboard();
            });
        }

        if (selTema) {
            selTema.addEventListener('change', () => {
                estado.filtroTema = selTema.value;
                atualizarDashboard();
            });
        }

        if (btnLimpar) {
            btnLimpar.addEventListener('click', () => {
                estado.filtroIES = '';
                estado.filtroTipo = '';
                estado.filtroTema = '';
                sincronizarInputsFiltro();
                atualizarDashboard();
            });
        }

        const navAbas = document.getElementById('sna-tabs-nav');
        if (navAbas) {
            navAbas.querySelectorAll('.ioc-tab-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    ativarAba(btn.getAttribute('data-tab'));
                });
            });
        }

        // 1. Campo de busca fixo no cabeçalho das tabelas
        const buscaFixo = document.getElementById('sna-tb-busca');
        if (buscaFixo && !buscaFixo._ligado) {
            buscaFixo._ligado = true;
            buscaFixo.addEventListener('input', ev => {
                const termo = ev.target.value;
                const blocos = document.querySelectorAll('#dm-blocos .dm-bloco');
                blocos.forEach(bloco => {
                    const inputInterno = bloco.querySelector('.tb-busca');
                    if (inputInterno) {
                        inputInterno.value = termo;
                        inputInterno.dispatchEvent(new Event('input', { bubbles: true }));
                    }
                });
            });
        }

        // 2. Menu de exportação fixo no cabeçalho das tabelas
        const menuExport = document.getElementById('sna-export-menu');
        if (menuExport && !menuExport._ligado) {
            menuExport._ligado = true;
            menuExport.querySelectorAll('[data-sna-exp]').forEach(btn => {
                btn.addEventListener('click', (ev) => {
                    ev.stopPropagation();
                    menuExport.removeAttribute('open');
                    const formato = btn.getAttribute('data-sna-exp');
                    const tabIdx = (typeof estado.abaAtiva === 'number' && estado.abaAtiva >= 0) ? estado.abaAtiva : 0;
                    const blocos = document.querySelectorAll('#dm-blocos .dm-bloco');
                    const blocoAlvo = blocos[tabIdx] || blocos[0];
                    if (blocoAlvo) {
                        const btnExp = blocoAlvo.querySelector('[data-exp="' + formato + '"]');
                        if (btnExp) btnExp.click();
                    }
                });
            });
        }

        // 3. Menu e Botão de cadastro no cabeçalho das tabelas
        const menuCad = document.getElementById('sna-cad-menu');
        if (menuCad && !menuCad._ligado) {
            menuCad._ligado = true;
            menuCad.querySelectorAll('.dm-cad-menu-item').forEach(btn => {
                btn.addEventListener('click', (ev) => {
                    ev.stopPropagation();
                    menuCad.removeAttribute('open');
                    const tab = Number(btn.getAttribute('data-cad-tab') || 0);
                    if (typeof window.CGT_SETOR_NAO_ACADEMICO_ABRIR_CADASTRO === 'function') {
                        window.CGT_SETOR_NAO_ACADEMICO_ABRIR_CADASTRO(tab);
                    }
                });
            });
        }

        const btnCadastrarTopo = document.getElementById('sna-btn-cadastrar-topo');
        if (btnCadastrarTopo && !btnCadastrarTopo._ligado) {
            btnCadastrarTopo._ligado = true;
            btnCadastrarTopo.addEventListener('click', (ev) => {
                // Se não tem submenu ou se foi clique direto no botão
                if (!menuCad) {
                    if (typeof window.CGT_SETOR_NAO_ACADEMICO_ABRIR_CADASTRO === 'function') {
                        window.CGT_SETOR_NAO_ACADEMICO_ABRIR_CADASTRO(estado.abaAtiva);
                    }
                }
            });
        }
    }

    /* ---------- Chips de Filtros e Resumo ---------- */

    function renderChipsResumo(recorte) {
        const chipsHost = document.getElementById('sna-chips-ativos');
        const btnLimpar = document.getElementById('sna-btn-limpar');
        const resumoPill = document.getElementById('sna-resumo-filtro');

        const chips = [];
        if (estado.filtroIES) {
            chips.push({
                tipo: 'ies',
                rotulo: 'IES: ' + estado.filtroIES,
                acao: () => { estado.filtroIES = ''; }
            });
        }
        if (estado.filtroTipo) {
            const tObj = TIPOS_PARCEIRO.find(t => t.cod === estado.filtroTipo);
            chips.push({
                tipo: 'tipo',
                rotulo: 'Tipo: ' + (tObj ? tObj.label : estado.filtroTipo),
                acao: () => { estado.filtroTipo = ''; }
            });
        }
        if (estado.filtroTema) {
            const temaObj = TEMAS_LISTA.find(t => t.id === estado.filtroTema);
            chips.push({
                tipo: 'tema',
                rotulo: 'Tema: ' + (temaObj ? temaObj.rotulo : estado.filtroTema),
                acao: () => { estado.filtroTema = ''; }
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
            const rotuloIES = estado.filtroIES || 'Rede GAIA';
            resumoPill.textContent = rotuloIES + ' · ' + fmtInt(recorte.snaFiltradas.length) + ' Parcerias Ativas · ' + fmtInt(recorte.prodFiltradas.length) + ' Produções de Impacto';
        }
    }

    /* ---------- 1ª Linha Esquerda: Distribuição por Tipo de Ator Não Acadêmico ---------- */

    function renderGraficoRoscaTipo(recorte) {
        const host = document.getElementById('sna-chart-tipo-ator');
        const badge = document.getElementById('sna-badge-tipo-ator');
        if (!host) return;

        const totalParcerias = recorte.snaFiltradas.length;

        // Calcula contagens para cada categoria
        const contagens = TIPOS_PARCEIRO.map(t => {
            const qtd = recorte.snaFiltradas.filter(s => s.tipo_entidade === t.cod).length;
            const pct = totalParcerias > 0 ? (qtd / totalParcerias) * 100 : 0;
            return {
                ...t,
                qtd,
                pct,
            };
        });

        // Ordena por quantidade decrescente (maiores valores primeiro)
        contagens.sort((a, b) => b.qtd - a.qtd);

        // Paleta acromática slate: maior frequência = slate-800 (#1e293b), menor = slate-200 (#e2e8f0)
        const PALETA_ACROMATICA = ['#1e293b', '#475569', '#94a3b8', '#e2e8f0'];
        contagens.forEach((c, idx) => {
            c.corAcromatica = c.qtd > 0 ? PALETA_ACROMATICA[idx] : '#D4D4D8';
        });

        const ativasCount = contagens.filter(c => c.qtd > 0).length;
        if (badge) {
            badge.textContent = ativasCount + ' ' + (ativasCount === 1 ? 'categoria ativa' : 'categorias ativas');
        }

        if (totalParcerias === 0) {
            host.innerHTML = ''
                + '<div class="ioc-empty-box" style="padding: 24px; text-align: center; color: var(--color-text-muted, #71717a); font-size: 13px;">'
                + '  <span style="display: block; font-weight: 500; margin-bottom: 4px;">Nenhuma parceria encontrada</span>'
                + '  <span style="font-size: 11.5px; opacity: 0.8;">Ajuste os filtros selecionados para visualizar as categorias.</span>'
                + '</div>';
            return;
        }

        // Mini-rosca SVG acromática sóbria
        const r = 44;
        const c = 2 * Math.PI * r;
        let offsetAcum = 0;

        const circlesHTML = contagens.map(t => {
            if (t.qtd === 0) return '';
            const frac = t.qtd / totalParcerias;
            const comp = frac * c;
            const dash = comp.toFixed(2) + ' ' + (c - comp).toFixed(2);
            const offset = (-offsetAcum).toFixed(2);
            offsetAcum += comp;

            const isSel = estado.filtroTipo === t.cod;
            const op = (estado.filtroTipo && !isSel) ? '0.25' : '1';

            return '<circle class="ioc-donut-slice" cx="56" cy="56" r="' + r + '"'
                + ' fill="transparent"'
                + ' stroke="' + t.corAcromatica + '"'
                + ' stroke-width="' + (isSel ? '15' : '11') + '"'
                + ' stroke-dasharray="' + dash + '"'
                + ' stroke-dashoffset="' + offset + '"'
                + ' opacity="' + op + '"'
                + ' transform="rotate(-90 56 56)"'
                + ' data-tipo-slice="' + esc(t.cod) + '"'
                + ' style="cursor:pointer;transition:all .2s ease;">'
                + '<title>' + esc(t.label) + ': ' + t.qtd + ' (' + t.pct.toFixed(1).replace('.', ',') + '%)</title>'
                + '</circle>';
        }).join('');

        // Lista executiva sóbria: Marcador | Nome da Categoria (em negrito) | Qtd de parcerias | (Percentual em slate-600) | Mini-barra de progresso sóbria à direita (h-2 w-20 rounded-full)
        const listaHTML = contagens.map(t => {
            const isSel = estado.filtroTipo === t.cod;
            const isDimmed = estado.filtroTipo && !isSel;
            const maxQtd = contagens[0].qtd || 1;
            const pctTrack = Math.max(t.qtd > 0 ? 8 : 0, (t.qtd / maxQtd) * 100);

            return '<div class="sna-dist-item' + (isSel ? ' selected' : '') + (isDimmed ? ' dimmed' : '') + '"'
                + ' data-tipo-leg="' + esc(t.cod) + '"'
                + ' role="button" tabindex="0"'
                + ' title="Filtrar por ' + esc(t.label) + ': ' + t.qtd + ' parcerias (' + t.pct.toFixed(1).replace('.', ',') + '%)">'
                + '  <div class="sna-dist-item-info">'
                + '    <span class="sna-dist-dot" style="background:' + t.corAcromatica + ';"></span>'
                + '    <strong class="sna-dist-name">' + esc(t.label) + '</strong>'
                + '    <span class="sna-dist-qtd">' + fmtInt(t.qtd) + ' ' + (t.qtd === 1 ? 'parceria' : 'parcerias') + '</span>'
                + '    <span class="sna-dist-pct">(' + t.pct.toFixed(1).replace('.', ',') + '%)</span>'
                + '  </div>'
                + '  <div class="sna-dist-track" aria-hidden="true">'
                + '    <div class="sna-dist-fill" style="width:' + pctTrack + '%;background:' + t.corAcromatica + ';"></div>'
                + '  </div>'
                + '</div>';
        }).join('');

        host.innerHTML = ''
            + '<div class="sna-dist-layout">'
            + '  <div class="sna-dist-donut-wrap">'
            + '    <svg class="sna-dist-svg" viewBox="0 0 112 112" width="112" height="112" role="img" aria-label="Distribuição por tipo de ator não acadêmico">'
            + circlesHTML
            + '      <text x="56" y="53" text-anchor="middle" class="ioc-donut-center-num" fill="currentColor" style="font-size:20px;font-weight:700;font-variant-numeric:tabular-nums;">' + fmtInt(totalParcerias) + '</text>'
            + '      <text x="56" y="68" text-anchor="middle" class="ioc-donut-center-lbl" fill="currentColor" style="font-size:9.5px;font-weight:600;fill:var(--color-text-muted, #71717a);letter-spacing:0.02em;">TOTAL</text>'
            + '    </svg>'
            + '  </div>'
            + '  <div class="sna-dist-list">'
            + listaHTML
            + '  </div>'
            + '</div>';

        // Eventos de clique e navegação por teclado acessíveis
        host.querySelectorAll('[data-tipo-slice], [data-tipo-leg]').forEach(el => {
            const handleFilter = () => {
                const cod = el.getAttribute('data-tipo-slice') || el.getAttribute('data-tipo-leg');
                estado.filtroTipo = (estado.filtroTipo === cod) ? '' : cod;
                sincronizarInputsFiltro();
                atualizarDashboard();
            };
            el.addEventListener('click', handleFilter);
            el.addEventListener('keydown', (ev) => {
                if (ev.key === 'Enter' || ev.key === ' ') {
                    ev.preventDefault();
                    handleFilter();
                }
            });
        });
    }
    /* ---------- 1ª Linha Direita: Parcerias Intersetoriais por Tema Estratégico ---------- */

    function renderGraficoTemas(recorte) {
        const host = document.getElementById('sna-chart-temas');
        const badge = document.getElementById('sna-badge-temas');
        if (!host) return;

        const totalParcerias = recorte.snaFiltradas.length;

        const linhas = TEMAS_LISTA.map(t => {
            const parceriasTema = recorte.snaFiltradas.filter(s => s.tema_id === t.id);
            const qtd = parceriasTema.length;
            const pct = totalParcerias > 0 ? (qtd / totalParcerias) * 100 : 0;
            const iesDoTema = [...new Set(parceriasTema.map(s => s.instituicao_id))];

            return {
                ...t,
                qtd,
                pct,
                iesDoTema,
            };
        });

        const maxQtd = Math.max(1, ...linhas.map(l => l.qtd));
        const temasAtivos = linhas.filter(l => l.qtd > 0).length;

        if (badge) {
            badge.textContent = temasAtivos + ' de 4 temas mobilizados';
        }

        if (totalParcerias === 0) {
            host.innerHTML = ''
                + '<div class="ioc-empty-box" style="padding: 24px; text-align: center; color: var(--color-text-muted, #71717a); font-size: 13px;">'
                + '  <span style="display: block; font-weight: 500; margin-bottom: 4px;">Nenhuma parceria para os temas selecionados</span>'
                + '  <span style="font-size: 11.5px; opacity: 0.8;">Selecione outra IES ou limpe os filtros para visualizar a distribuição.</span>'
                + '</div>';
            return;
        }

        // Subcabeçalho simplificado: apenas o Total Alocado (a pílula superior já indica '3 de 4 temas mobilizados')
        const resumoTexto = 'Total Alocado: ' + fmtInt(totalParcerias) + ' ' + (totalParcerias === 1 ? 'parceria' : 'parcerias');

        host.innerHTML = ''
            + '<div class="sna-temas-top-destaque">'
            + '  <span>' + esc(resumoTexto) + '</span>'
            + '</div>'
            + '<div class="sna-temas-list">'
            +   linhas.map((l, idx) => {
                    const isUltimo = idx === linhas.length - 1;
                    const pctBarra = l.qtd > 0 ? Math.max(4, l.pct) : 0;
                    const isSel = estado.filtroTema === l.id;
                    const isDimmed = estado.filtroTema && !isSel;

                    // Paleta executiva: slate-800 (#1e293b) para preenchimento ativo, trilho bg-slate-100
                    const corBarra = l.qtd > 0 ? '#1e293b' : '#e2e8f0';

                    return '<div class="sna-tema-item' + (isSel ? ' selected' : '') + (isDimmed ? ' dimmed' : '') + '"'
                        + ' data-tema-bar="' + esc(l.id) + '"'
                        + ' role="button" tabindex="0"'
                        + ' style="' + (isUltimo ? 'margin-bottom:4px;' : '') + '"'
                        + ' title="Filtrar por ' + esc(l.rotulo) + ': ' + l.qtd + ' parcerias">'
                        + '  <!-- Linha 1 (Topo da barra): Esquerda = Nome do Tema em negrito | Direita = "X parcerias (Y%)" em texto slate-600 -->'
                        + '  <div class="sna-tema-header">'
                        + '    <strong class="sna-tema-nome">'
                        +        esc(l.rotulo)
                        + '    </strong>'
                        + '    <span class="sna-tema-metricas">'
                        +        fmtInt(l.qtd) + ' ' + (l.qtd === 1 ? 'parceria' : 'parcerias') + ' (' + l.pct.toFixed(0) + '%)'
                        + '    </span>'
                        + '  </div>'
                        + '  <!-- Barra de Progresso Discreta e Elegante (h-2 / 8px com rounded-full) -->'
                        + '  <div class="sna-tema-track-wrap">'
                        + '    <div class="sna-tema-track" aria-hidden="true">'
                        + '      <div class="sna-tema-fill" style="width:' + pctBarra + '%;background:' + corBarra + ';"></div>'
                        + '    </div>'
                        + '  </div>'
                        + '  <!-- Linha 2 (Abaixo da barra): Sigla das IES participantes em text-slate-500 text-xs -->'
                        + '  <div class="sna-tema-footer">'
                        + '    <span class="sna-tema-ies text-slate-500">'
                        +        (l.iesDoTema.length ? l.iesDoTema.join(', ') : 'Nenhuma IES vinculada')
                        + '    </span>'
                        + '  </div>'
                        + '</div>';
                }).join('')
            + '</div>';

        // Eventos de clique e navegação por teclado acessíveis
        host.querySelectorAll('[data-tema-bar]').forEach(el => {
            const handleFilter = () => {
                const tema = el.getAttribute('data-tema-bar');
                estado.filtroTema = (estado.filtroTema === tema) ? '' : tema;
                sincronizarInputsFiltro();
                atualizarDashboard();
            };
            el.addEventListener('click', handleFilter);
            el.addEventListener('keydown', (ev) => {
                if (ev.key === 'Enter' || ev.key === ' ') {
                    ev.preventDefault();
                    handleFilter();
                }
            });
        });
    }
    /* ---------- 2ª Linha Esquerda: Painel de Transferência de Tecnologia e Extensão ---------- */

    function renderPainelTransferencia(recorte) {
        const host = document.getElementById('sna-painel-transferencia');
        if (!host) return;

        host.innerHTML = ''
            + '<div class="sna-eixos-stack" style="display:flex;flex-direction:column;gap:14px;">'
            + '  <!-- Eixo 1: Políticas Públicas -->'
            + '  <div class="sna-eixo-bloco" style="padding-bottom:12px;border-bottom:1px solid var(--color-border-subtle, #e2e8f0);">'
            + '    <div class="sna-eixo-head" style="margin-bottom:8px;">'
            + '      <h4 class="sna-eixo-tit" style="font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#475569;margin:0 0 2px 0;">POLÍTICAS PÚBLICAS & GESTÃO GOVERNAMENTAL</h4>'
            + '      <span class="sna-eixo-sub" style="font-size:11.5px;color:#64748b;">Governos estaduais, ministérios, secretarias e tribunais</span>'
            + '    </div>'
            + '    <ul class="sna-eixo-lista" style="list-style:disc;padding-left:18px;margin:0;display:flex;flex-direction:column;gap:5px;">'
            + '      <li style="font-size:12.5px;color:var(--color-text, #18181b);line-height:1.45;">Assistente PNAE-Fácil e compras públicas da agricultura familiar</li>'
            + '      <li style="font-size:12.5px;color:var(--color-text, #18181b);line-height:1.45;">Mediação comunitária e processos de gestão judiciária (TJGO)</li>'
            + '      <li style="font-size:12.5px;color:var(--color-text, #18181b);line-height:1.45;">Vigilância genômica e telessaúde metropolitana integrada ao SUS</li>'
            + '    </ul>'
            + '  </div>'
            + '  <!-- Eixo 2: Inovação Aberta -->'
            + '  <div class="sna-eixo-bloco" style="padding-bottom:12px;border-bottom:1px solid var(--color-border-subtle, #e2e8f0);">'
            + '    <div class="sna-eixo-head" style="margin-bottom:8px;">'
            + '      <h4 class="sna-eixo-tit" style="font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#475569;margin:0 0 2px 0;">INOVAÇÃO ABERTA & P&D INTERSETORIAL</h4>'
            + '      <span class="sna-eixo-sub" style="font-size:11.5px;color:#64748b;">Parques científicos, deep techs e indústrias parceiras</span>'
            + '    </div>'
            + '    <ul class="sna-eixo-lista" style="list-style:disc;padding-left:18px;margin:0;display:flex;flex-direction:column;gap:5px;">'
            + '      <li style="font-size:12.5px;color:var(--color-text, #18181b);line-height:1.45;">Parques Tecnológicos Samambaia (PTS) e TecnoUnisc (TIC e Agro)</li>'
            + '      <li style="font-size:12.5px;color:var(--color-text, #18181b);line-height:1.45;">Bioinsumos inoculantes de nova geração (Embrapa / CERI França)</li>'
            + '      <li style="font-size:12.5px;color:var(--color-text, #18181b);line-height:1.45;">Polímeros biodegradáveis e automação industrial sustentável</li>'
            + '    </ul>'
            + '  </div>'
            + '  <!-- Eixo 3: Desenvolvimento Socioterritorial -->'
            + '  <div class="sna-eixo-bloco" style="padding-bottom:4px;border-bottom:none;">'
            + '    <div class="sna-eixo-head" style="margin-bottom:8px;">'
            + '      <h4 class="sna-eixo-tit" style="font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#475569;margin:0 0 2px 0;">DESENVOLVIMENTO SOCIOTERRITORIAL & EXTENSÃO</h4>'
            + '      <span class="sna-eixo-sub" style="font-size:11.5px;color:#64748b;">Comunidades tradicionais, cooperativas e bacias hidrográficas</span>'
            + '    </div>'
            + '    <ul class="sna-eixo-lista" style="list-style:disc;padding-left:18px;margin:0;display:flex;flex-direction:column;gap:5px;">'
            + '      <li style="font-size:12.5px;color:var(--color-text, #18181b);line-height:1.45;">Geopark Araripe UNESCO: geoturismo e segurança hídrica no Cariri</li>'
            + '      <li style="font-size:12.5px;color:var(--color-text, #18181b);line-height:1.45;">Biofábricas comunitárias on-farm com assistência técnica Emater-GO</li>'
            + '      <li style="font-size:12.5px;color:var(--color-text, #18181b);line-height:1.45;">Indicação Geográfica de rendas tradicionais e valorização cultural</li>'
            + '    </ul>'
            + '  </div>'
            + '</div>';
    }
    /* ---------- 2ª Linha Direita: Gestão de Produções de Impacto na Sociedade (Anexo III) ---------- */

    function renderCardGestaoProducoes(recorte) {
        const host = document.getElementById('sna-card-gestao-producoes');
        if (!host) return;

        const producoes = recorte.prodFiltradas;
        const total = producoes.length;

        // Contagens por tipologia
        const contPatentes = producoes.filter(p => p.tipo_producao === 'patente').length;
        const contSoftwares = producoes.filter(p => p.tipo_producao === 'software').length;
        const contTecnicas = producoes.filter(p => p.tipo_producao === 'tecnica').length;
        const contPoliticas = producoes.filter(p => p.tipo_producao === 'politica_publica' || p.tipo_producao === 'relatorio_tecnico').length;

        const metaEdital = 15;
        const progressoPct = Math.min(100, Math.round((total / metaEdital) * 100));

        host.innerHTML = ''
            + '<div class="sna-gestao-stack">'
            + '  <!-- Bloco 1: Artefatos e Tecnologias Monitoradas -->'
            + '  <div class="sna-gestao-bloco sna-gestao-bloco-1">'
            + '    <div class="sna-gestao-hero">'
            + '      <div class="sna-gestao-hero-left">'
            + '        <span class="sna-gestao-lbl">ARTEFATOS E TECNOLOGIAS MONITORADAS</span>'
            + '        <div class="sna-gestao-score">'
            + '          <strong>' + fmtInt(total) + '</strong>'
            + '          <span>' + (total === 1 ? 'entrega registrada' : 'entregas registradas') + '</span>'
            + '        </div>'
            + '      </div>'
            + '      <div class="sna-gestao-hero-right">'
            + '        <span class="tb-badge sna-badge-exec">' + progressoPct + '% Meta CAPES</span>'
            + '      </div>'
            + '    </div>'
            + '  </div>'
            + '  <!-- Bloco 2: Cumprimento do Plano de Impacto Social com Barra Sóbria GAIA -->'
            + '  <div class="sna-gestao-bloco sna-gestao-bloco-2">'
            + '    <div class="sna-gestao-prog-head">'
            + '      <span class="sna-gestao-lbl">CUMPRIMENTO DO PLANO DE IMPACTO SOCIAL</span>'
            + '      <div class="sna-gestao-prog-val">'
            + '        <strong>' + total + ' ' + (total === 1 ? 'solução entregue' : 'soluções entregues') + '</strong>'
            + '        <span class="sna-gestao-sub-muted">(Meta do edital: ' + metaEdital + ')</span>'
            + '      </div>'
            + '    </div>'
            + '    <!-- Barra de Progresso Horizontal Sóbria em Verde Institucional GAIA -->'
            + '    <div class="sna-prog-track" title="' + progressoPct + '% da meta cumprida">'
            + '      <div class="sna-prog-fill" style="width:' + progressoPct + '%;"></div>'
            + '    </div>'
            + '  </div>'
            + '  <!-- Bloco 3: Grade 2x2 dos Mini-Cards de Artefatos -->'
            + '  <div class="sna-tipos-grid">'
            + '    <div class="sna-tipo-mini">'
            + '      <div class="sna-tipo-mini-info">'
            + '        <strong>' + contPatentes + '</strong>'
            + '        <span>Patentes</span>'
            + '      </div>'
            + '    </div>'
            + '    <div class="sna-tipo-mini">'
            + '      <div class="sna-tipo-mini-info">'
            + '        <strong>' + contSoftwares + '</strong>'
            + '        <span>Softwares Públicos</span>'
            + '      </div>'
            + '    </div>'
            + '    <div class="sna-tipo-mini">'
            + '      <div class="sna-tipo-mini-info">'
            + '        <strong>' + contTecnicas + '</strong>'
            + '        <span>Tecnologias Sociais</span>'
            + '      </div>'
            + '    </div>'
            + '    <div class="sna-tipo-mini">'
            + '      <div class="sna-tipo-mini-info">'
            + '        <strong>' + contPoliticas + '</strong>'
            + '        <span>Políticas & Diretrizes</span>'
            + '      </div>'
            + '    </div>'
            + '  </div>'
            + '</div>';
    }
    /* ---------- Seção Inferior: Abas e Sincronização com CGT_TABELA ---------- */

    function atualizarTabelasAbas(recorte) {
        const c0 = document.getElementById('sna-tab-count-0');
        const c1 = document.getElementById('sna-tab-count-1');

        if (c0) c0.textContent = String(recorte.snaFiltradas.length);
        if (c1) c1.textContent = String(recorte.prodFiltradas.length);

        if (typeof estado.atualizarBlocos === 'function') {
            estado.atualizarBlocos([
                {
                    docs: recorte.snaFiltradas.map(s => s._original),
                    totalOriginal: recorte.todasSNA.length,
                },
                {
                    docs: recorte.prodFiltradas.map(p => p._original),
                    totalOriginal: recorte.todasProd.length,
                },
            ]);
        }
    }

    /* ---------- Atualização Global do Dashboard ---------- */

    function atualizarDashboard() {
        const recorte = extrairRecorte();
        renderChipsResumo(recorte);
        atualizarBotaoFiltros();
        renderGraficoRoscaTipo(recorte);
        renderGraficoTemas(recorte);
        renderPainelTransferencia(recorte);
        renderCardGestaoProducoes(recorte);
        atualizarTabelasAbas(recorte);
        ativarAba(estado.abaAtiva);
    }

    /* ---------- Ponto de Entrada Global ---------- */

    window.CGT_ATUALIZAR_SETOR_NAO_ACADEMICO = function (dados, opcoes) {
        estado.dadosBrutos = dados || {};
        if (opcoes && typeof opcoes.atualizarBlocos === 'function') {
            estado.atualizarBlocos = opcoes.atualizarBlocos;
        }

        ligarEventosUI();
        sincronizarInputsFiltro();
        atualizarDashboard();
    };

})();
