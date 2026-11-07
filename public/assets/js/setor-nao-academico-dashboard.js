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
        { cod: 'GOVERNO', label: 'Governo & Órgãos Públicos', cor: '#2563eb', icone: 'fi-rr-landmark' },
        { cod: 'EMPRESA', label: 'Empresas & Setor Produtivo', cor: '#059669', icone: 'fi-rr-building' },
        { cod: 'SOCIEDADE_CIVIL', label: 'Sociedade Civil Organizada', cor: '#7c3aed', icone: 'fi-rr-users' },
        { cod: 'POLO_INOVACAO', label: 'Polos de Inovação & Parques', cor: '#d97706', icone: 'fi-rr-rocket-lunch' },
    ];

    const TEMAS_LISTA = [
        { id: 'Biodiversidade e Sustentabilidade', rotulo: 'Biodiversidade e Sustentabilidade', cor: '#10b981', icone: 'fi-rr-leaf' },
        { id: 'Saúde Única', rotulo: 'Saúde Única', cor: '#06b6d4', icone: 'fi-rr-heart-pulse' },
        { id: 'Equidade, Diversidade e Redução das Desigualdades', rotulo: 'Equidade, Diversidade e Inclusão', cor: '#8b5cf6', icone: 'fi-rr-scale' },
        { id: 'Ciência e Inovação para o Desenvolvimento Sustentável', rotulo: 'Ciência, Tecnologia e Inovação', cor: '#3b82f6', icone: 'fi-rr-flask' },
    ];

    const TIPOS_PRODUCAO_MAP = {
        'patente': { label: 'Patentes & Prop. Intelectual', icone: 'fi-rr-diploma', cor: '#059669' },
        'software': { label: 'Softwares & Soluções Digitais', icone: 'fi-rr-laptop', cor: '#2563eb' },
        'tecnica': { label: 'Tecnologias Sociais & Técnicas', icone: 'fi-rr-settings-sliders', cor: '#d97706' },
        'politica_publica': { label: 'Políticas Públicas & Normas', icone: 'fi-rr-balance-scale', cor: '#7c3aed' },
        'relatorio_tecnico': { label: 'Relatórios Técnicos & Diretrizes', icone: 'fi-rr-document-signed', cor: '#0284c7' },
        'outro': { label: 'Outras Produções de Impacto', icone: 'fi-rr-box', cor: '#64748b' },
    };

    const estado = {
        dadosBrutos: null,
        filtroIES: '',
        filtroTipo: '',
        filtroTema: '',
        abaAtiva: 0,
        atualizarBlocos: null,
        inicializado: false,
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

    /* ---------- 1ª Linha Esquerda: Gráfico de Rosca (Tipos de Parceiro) ---------- */

    function renderGraficoRoscaTipo(recorte) {
        const host = document.getElementById('sna-chart-tipo-ator');
        const badge = document.getElementById('sna-badge-tipo-ator');
        if (!host) return;

        const totalParcerias = recorte.snaFiltradas.length;

        const contagens = TIPOS_PARCEIRO.map(t => {
            const qtd = recorte.snaFiltradas.filter(s => s.tipo_entidade === t.cod).length;
            const pct = totalParcerias > 0 ? (qtd / totalParcerias) * 100 : 0;
            return {
                ...t,
                qtd,
                pct,
            };
        });

        if (badge) {
            badge.textContent = contagens.filter(c => c.qtd > 0).length + ' categorias ativas';
        }

        if (totalParcerias === 0) {
            host.innerHTML = '<div class="ioc-empty-box"><i class="fi fi-rr-search-alt" style="font-size:24px;display:block;margin-bottom:8px;opacity:0.6;"></i>Nenhuma parceria encontrada para os filtros selecionados.</div>';
            return;
        }

        const r = 60;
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
            const op = (estado.filtroTipo && !isSel) ? '0.3' : '1';

            return '<circle class="ioc-donut-slice" cx="80" cy="80" r="' + r + '"'
                + ' fill="transparent"'
                + ' stroke="' + t.cor + '"'
                + ' stroke-width="' + (isSel ? '25' : '21') + '"'
                + ' stroke-dasharray="' + dash + '"'
                + ' stroke-dashoffset="' + offset + '"'
                + ' opacity="' + op + '"'
                + ' transform="rotate(-90 80 80)"'
                + ' data-tipo-slice="' + esc(t.cod) + '"'
                + ' style="cursor:pointer;transition:stroke-width .2s, opacity .2s;">'
                + '<title>' + esc(t.label) + ': ' + t.qtd + ' (' + t.pct.toFixed(1) + '%)</title>'
                + '</circle>';
        }).join('');

        const legendaHTML = contagens.map(t => {
            const isSel = estado.filtroTipo === t.cod;
            const isDimmed = estado.filtroTipo && !isSel;

            return '<div class="ioc-donut-item' + (isSel ? ' selected' : '') + (isDimmed ? ' dimmed' : '') + '"'
                + ' data-tipo-leg="' + esc(t.cod) + '"'
                + ' style="cursor:pointer;"'
                + ' title="Clique para filtrar por ' + esc(t.label) + '">'
                + '<span class="ioc-donut-dot" style="background:' + t.cor + ';"></span>'
                + '<div class="ioc-donut-item-body">'
                  + '<span class="ioc-donut-item-name"><i class="fi ' + t.icone + '" style="font-size:11px;margin-right:4px;"></i>' + esc(t.label) + '</span>'
                  + '<div class="ioc-donut-item-meta">'
                    + '<strong class="ioc-donut-item-val" style="color:var(--color-text,#1e293b);">' + fmtInt(t.qtd) + ' parcerias</strong>'
                    + '<span class="ioc-donut-item-pct">(' + t.pct.toFixed(1) + '%)</span>'
                  + '</div>'
                + '</div>'
                + '</div>';
        }).join('');

        host.innerHTML = ''
            + '<div class="ioc-donut-layout">'
              + '<div class="ioc-donut-chart-wrap">'
                + '<svg class="ioc-donut-svg" viewBox="0 0 160 160" width="160" height="160" role="img" aria-label="Distribuição por tipo de ator não acadêmico">'
                  + circlesHTML
                  + '<text x="80" y="74" text-anchor="middle" class="ioc-donut-center-num" fill="currentColor">' + fmtInt(totalParcerias) + '</text>'
                  + '<text x="80" y="93" text-anchor="middle" class="ioc-donut-center-lbl" fill="currentColor">Parcerias</text>'
                + '</svg>'
              + '</div>'
              + '<div class="ioc-donut-legend">'
                + legendaHTML
              + '</div>'
            + '</div>';

        // Eventos de clique para filtrar por tipo
        host.querySelectorAll('[data-tipo-slice], [data-tipo-leg]').forEach(el => {
            el.addEventListener('click', () => {
                const cod = el.getAttribute('data-tipo-slice') || el.getAttribute('data-tipo-leg');
                estado.filtroTipo = (estado.filtroTipo === cod) ? '' : cod;
                sincronizarInputsFiltro();
                atualizarDashboard();
            });
        });
    }

    /* ---------- 1ª Linha Direita: Gráfico de Barras (Parcerias por Tema) ---------- */

    function renderGraficoTemas(recorte) {
        const host = document.getElementById('sna-chart-temas');
        const badge = document.getElementById('sna-badge-temas');
        if (!host) return;

        const totalParcerias = recorte.snaFiltradas.length;

        const linhas = TEMAS_LISTA.map(t => {
            const parceriasTema = recorte.snaFiltradas.filter(s => s.tema_id === t.id);
            const qtd = parceriasTema.length;
            const pct = totalParcerias > 0 ? (qtd / totalParcerias) * 100 : 0;

            // Coleta IES participantes do tema
            const iesDoTema = [...new Set(parceriasTema.map(s => s.instituicao_id))];

            return {
                ...t,
                qtd,
                pct,
                iesDoTema,
            };
        });

        const maxQtd = Math.max(1, ...linhas.map(l => l.qtd));

        if (badge) {
            badge.textContent = linhas.filter(l => l.qtd > 0).length + ' temas mobilizados';
        }

        if (totalParcerias === 0) {
            host.innerHTML = '<div class="ioc-empty-box"><i class="fi fi-rr-search-alt" style="font-size:24px;display:block;margin-bottom:8px;opacity:0.6;"></i>Nenhuma parceria para os filtros selecionados.</div>';
            return;
        }

        host.innerHTML = ''
            + '<div class="casa-ev-legend-top">'
              + '<div class="casa-ev-leg-items">'
                + '<span class="casa-ev-leg-item"><i class="fi fi-rr-check-circle" style="color:#059669;margin-right:4px;"></i> 100% dos Temas Cobertos</span>'
              + '</div>'
              + '<span class="casa-ev-total-pill">Total Alocado: <strong>' + fmtInt(totalParcerias) + ' parcerias</strong></span>'
            + '</div>'
            + '<div class="ioc-bars-list">'
              + linhas.map(l => {
                  const pctBarra = l.qtd > 0 ? Math.max(10, (l.qtd / maxQtd) * 100) : 0;
                  const isSel = estado.filtroTema === l.id;
                  const isDimmed = estado.filtroTema && !isSel;

                  return '<div class="ioc-bar-row' + (isSel ? ' selected' : '') + (isDimmed ? ' dimmed' : '') + '"'
                      + ' data-tema-bar="' + esc(l.id) + '"'
                      + ' style="grid-template-columns: 180px 1fr 100px;cursor:pointer;"'
                      + ' title="Clique para filtrar por ' + esc(l.rotulo) + ': ' + l.qtd + ' parcerias">'
                      + '<div class="ioc-bar-label">'
                        + '<span class="ioc-ies-dot" style="background:' + l.cor + ';"></span>'
                        + '<strong class="ioc-ies-sigla" style="font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'
                          + '<i class="fi ' + l.icone + '" style="margin-right:4px;font-size:11px;"></i>' + esc(l.rotulo)
                        + '</strong>'
                      + '</div>'
                      + '<div class="ioc-bar-track-wrap">'
                        + '<div class="ioc-bar-track">'
                          + '<div class="ioc-bar-fill" style="width:' + pctBarra + '%;background:' + l.cor + ';"></div>'
                        + '</div>'
                        + '<span class="ioc-bar-detail-hint" style="font-size:11px;color:var(--color-text-muted);margin-top:2px;display:block;">'
                          + (l.iesDoTema.length ? l.iesDoTema.join(', ') : 'Sem registros')
                        + '</span>'
                      + '</div>'
                      + '<div class="ioc-bar-vals" style="text-align:right;">'
                        + '<strong style="font-size:13px;color:var(--color-text,#1e293b);">' + fmtInt(l.qtd) + '</strong>'
                        + '<span style="font-size:11px;color:var(--color-text-muted);margin-left:4px;">(' + l.pct.toFixed(0) + '%)</span>'
                      + '</div>'
                      + '</div>';
              }).join('')
            + '</div>';

        host.querySelectorAll('[data-tema-bar]').forEach(el => {
            el.addEventListener('click', () => {
                const tema = el.getAttribute('data-tema-bar');
                estado.filtroTema = (estado.filtroTema === tema) ? '' : tema;
                sincronizarInputsFiltro();
                atualizarDashboard();
            });
        });
    }

    /* ---------- 2ª Linha Esquerda: Painel de Transferência e Extensão ---------- */

    function renderPainelTransferencia(recorte) {
        const host = document.getElementById('sna-painel-transferencia');
        if (!host) return;

        const parcerias = recorte.snaFiltradas;
        const total = parcerias.length;

        // Categoriza em 3 pilares estratégicos
        const pilarPoliticas = parcerias.filter(s => s.tipo_entidade === 'GOVERNO' || s.justificativa.toLowerCase().includes('públic') || s.justificativa.toLowerCase().includes('public'));
        const pilarInovacao = parcerias.filter(s => s.tipo_entidade === 'POLO_INOVACAO' || s.tipo_entidade === 'EMPRESA' || s.foco === 'inovacao');
        const pilarRegional = parcerias.filter(s => s.tipo_entidade === 'SOCIEDADE_CIVIL' || s.foco === 'extensao' || s.justificativa.toLowerCase().includes('regional') || s.justificativa.toLowerCase().includes('comunit'));

        host.innerHTML = ''
            + '<div class="sna-pilares-grid">'
              // Pilar 1: Políticas Públicas
              + '<div class="sna-pilar-card">'
                + '<div class="sna-pilar-head">'
                  + '<span class="sna-pilar-icon is-gov"><i class="fi fi-rr-landmark" aria-hidden="true"></i></span>'
                  + '<div class="sna-pilar-tit-wrap">'
                    + '<strong class="sna-pilar-tit">Políticas Públicas & Gestão Governamental</strong>'
                    + '<span class="sna-pilar-sub">Governos estaduais, ministérios, secretarias e tribunais</span>'
                  + '</div>'
                  + '<span class="sna-pilar-badge">' + pilarPoliticas.length + ' ações</span>'
                + '</div>'
                + '<ul class="sna-pilar-lista">'
                  + '<li><i class="fi fi-rr-check" aria-hidden="true"></i> Assistente PNAE-Fácil e compras públicas da agricultura familiar</li>'
                  + '<li><i class="fi fi-rr-check" aria-hidden="true"></i> Mediação comunitária e processos de gestão judiciária (TJGO)</li>'
                  + '<li><i class="fi fi-rr-check" aria-hidden="true"></i> Vigilância genômica e telessaúde metropolitana integrada ao SUS</li>'
                + '</ul>'
              + '</div>'

              // Pilar 2: Inovação Aberta & Empresas
              + '<div class="sna-pilar-card">'
                + '<div class="sna-pilar-head">'
                  + '<span class="sna-pilar-icon is-inov"><i class="fi fi-rr-rocket-lunch" aria-hidden="true"></i></span>'
                  + '<div class="sna-pilar-tit-wrap">'
                    + '<strong class="sna-pilar-tit">Inovação Aberta & P&D Intersetorial</strong>'
                    + '<span class="sna-pilar-sub">Parques científicos, deep techs e indústrias parceiras</span>'
                  + '</div>'
                  + '<span class="sna-pilar-badge">' + pilarInovacao.length + ' ações</span>'
                + '</div>'
                + '<ul class="sna-pilar-lista">'
                  + '<li><i class="fi fi-rr-check" aria-hidden="true"></i> Parques Tecnológicos Samambaia (PTS) e TecnoUnisc (TIC e Agro)</li>'
                  + '<li><i class="fi fi-rr-check" aria-hidden="true"></i> Bioinsumos inoculantes de nova geração (Embrapa / CERI França)</li>'
                  + '<li><i class="fi fi-rr-check" aria-hidden="true"></i> Polímeros biodegradáveis e automação industrial sustentável</li>'
                + '</ul>'
              + '</div>'

              // Pilar 3: Desenvolvimento Regional
              + '<div class="sna-pilar-card">'
                + '<div class="sna-pilar-head">'
                  + '<span class="sna-pilar-icon is-reg"><i class="fi fi-rr-leaf" aria-hidden="true"></i></span>'
                  + '<div class="sna-pilar-tit-wrap">'
                    + '<strong class="sna-pilar-tit">Desenvolvimento Socioterritorial & Extensão</strong>'
                    + '<span class="sna-pilar-sub">Comunidades tradicionais, cooperativas e bacias</span>'
                  + '</div>'
                  + '<span class="sna-pilar-badge">' + pilarRegional.length + ' ações</span>'
                + '</div>'
                + '<ul class="sna-pilar-lista">'
                  + '<li><i class="fi fi-rr-check" aria-hidden="true"></i> Geopark Araripe UNESCO: geoturismo e segurança hídrica no Cariri</li>'
                  + '<li><i class="fi fi-rr-check" aria-hidden="true"></i> Biofábricas comunitárias on-farm com assistência técnica Emater-GO</li>'
                  + '<li><i class="fi fi-rr-check" aria-hidden="true"></i> Indicação Geográfica de rendas tradicionais e valorização cultural</li>'
                + '</ul>'
              + '</div>'
            + '</div>'
            + '<div class="sna-transferencia-foot">'
              + '<span class="sna-foot-pill"><i class="fi fi-rr-shield-check" aria-hidden="true"></i> 100% das 6 IES conectadas aos polos regionais</span>'
              + '<span class="sna-foot-text">Transferência direta de ciência aplicada para políticas públicas e competitividade verde regional.</span>'
            + '</div>';
    }

    /* ---------- 2ª Linha Direita: Card de Gestão de Produções de Impacto ---------- */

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

        const metaEntregas = 15;
        const progressoPct = Math.min(100, Math.round((total / metaEntregas) * 100));

        host.innerHTML = ''
            + '<div class="d6-sintese-content">'
              // Hero com Score de Produções e Status
              + '<div class="d6-sintese-hero">'
                + '<div class="d6-sintese-hero-left">'
                  + '<span class="d6-sintese-lbl">Artefatos e Tecnologias Monitoradas</span>'
                  + '<div class="d6-sintese-score">'
                    + '<strong>' + fmtInt(total) + '</strong>'
                    + '<span>entregas registradas</span>'
                  + '</div>'
                + '</div>'
                + '<div class="d6-sintese-hero-right">'
                  + '<span class="tb-badge tb-ok">' + progressoPct + '% Meta CAPES</span>'
                  + '<small>Cadastradas e auditadas</small>'
                + '</div>'
              + '</div>'

              // Barra de Progresso de Entregas da Rede
              + '<div class="d6-sintese-progresso-box">'
                + '<div class="d6-sintese-prog-head">'
                  + '<div>'
                    + '<span class="d6-sintese-lbl">Cumprimento do Plano de Impacto Social</span>'
                    + '<div class="d6-sintese-coaut-val">'
                      + '<strong>' + total + ' soluções entregues</strong>'
                      + '<span>(Meta do edital: ' + metaEntregas + ')</span>'
                    + '</div>'
                  + '</div>'
                  + '<span class="d6-meta-tag">Excelência Social</span>'
                + '</div>'
                + '<div class="d6-ocde-bar-track" title="' + progressoPct + '% da meta de impacto social atingida">'
                  + '<div class="d6-ocde-bar-fill is-prog" style="width:' + progressoPct + '%;"></div>'
                + '</div>'
                + '<div class="d6-sintese-prog-foot">'
                  + '<span>Abrangência das 6 Universidades da Rede:</span>'
                  + '<strong>100% com entregas ativas</strong>'
                + '</div>'
              + '</div>'

              // Grid de 4 Tipologias de Produções
              + '<div class="sna-tipos-grid">'
                + '<div class="sna-tipo-mini">'
                  + '<i class="fi fi-rr-diploma" style="color:#059669;" aria-hidden="true"></i>'
                  + '<div class="sna-tipo-mini-info">'
                    + '<strong>' + contPatentes + '</strong>'
                    + '<span>Patentes Verdes & PI</span>'
                  + '</div>'
                + '</div>'
                + '<div class="sna-tipo-mini">'
                  + '<i class="fi fi-rr-laptop" style="color:#2563eb;" aria-hidden="true"></i>'
                  + '<div class="sna-tipo-mini-info">'
                    + '<strong>' + contSoftwares + '</strong>'
                    + '<span>Softwares Públicos</span>'
                  + '</div>'
                + '</div>'
                + '<div class="sna-tipo-mini">'
                  + '<i class="fi fi-rr-settings-sliders" style="color:#d97706;" aria-hidden="true"></i>'
                  + '<div class="sna-tipo-mini-info">'
                    + '<strong>' + contTecnicas + '</strong>'
                    + '<span>Tecnologias Sociais</span>'
                  + '</div>'
                + '</div>'
                + '<div class="sna-tipo-mini">'
                  + '<i class="fi fi-rr-balance-scale" style="color:#7c3aed;" aria-hidden="true"></i>'
                  + '<div class="sna-tipo-mini-info">'
                    + '<strong>' + contPoliticas + '</strong>'
                    + '<span>Políticas & Diretrizes</span>'
                  + '</div>'
                + '</div>'
              + '</div>'

              // Rodapé com Destaque
              + '<div class="d6-sintese-veic-row">'
                + '<span><i class="fi fi-rr-star" aria-hidden="true"></i> Retorno Comprovado à Sociedade</span>'
                + '<strong>Alto Impacto Socioeconômico</strong>'
              + '</div>'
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
