
(function () {
    'use strict';

    // ── Domínios (espelham o banco: ck_parceiros_tipo e EixoAtuacaoD7Enum) ──

    const TIPOS_PARCEIRO = [
        { cod: 'SOCIEDADE_CIVIL', label: 'Sociedade civil organizada' },
        { cod: 'GOVERNO', label: 'Governo & órgãos públicos' },
        { cod: 'EMPRESA', label: 'Empresas & setor produtivo' },
        { cod: 'TERCEIRO_SETOR', label: 'Terceiro setor & fundações' },
        { cod: 'POLO_INOVACAO', label: 'Polos de inovação & parques' },
        { cod: 'INSTITUICAO_CULTURAL', label: 'Instituições culturais' },
    ];
    const COD_TIPOS = new Set(TIPOS_PARCEIRO.map(t => t.cod));

    const EIXOS_D7 = [
        { cod: 'ensino', label: 'Ensino' },
        { cod: 'pesquisa', label: 'Pesquisa' },
        { cod: 'extensao', label: 'Extensão' },
        { cod: 'inovacao', label: 'Inovação' },
        { cod: 'lideranca', label: 'Liderança' },
        { cod: 'empreendedorismo', label: 'Empreendedorismo' },
        { cod: 'economia_criativa', label: 'Economia criativa' },
        { cod: 'sustentabilidade_economica', label: 'Sustentabilidade econômica' },
        { cod: 'consciencia_social_ambiental', label: 'Consciência social e ambiental' },
    ];
    const SEM_EIXO = '__sem__';

    const MAX_PAISES = 8;

    const estado = {
        dadosBrutos: null,
        filtroIES: '',
        filtroTipo: '',
        filtroTema: '',
        filtroAlcance: '',
        filtroEixo: '',
        abaAtiva: 0,
        atualizarBlocos: null,
        inicializado: false,
        filtroAberto: false,
    };

    // ── Utilitários ─────────────────────────────────────────────────────────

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

    function fmtPct(parte, total) {
        if (!total) return '0%';
        return Math.round((parte / total) * 100) + '%';
    }

    function plural(n, sing, plur) {
        return fmtInt(n) + ' ' + (Number(n) === 1 ? sing : plur);
    }

    function semAcento(s) {
        return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
    }

    function rotuloTipo(cod) {
        const t = TIPOS_PARCEIRO.find(x => x.cod === cod);
        return t ? t.label : cod;
    }

    function rotuloEixo(cod) {
        if (cod === SEM_EIXO) return 'Sem eixos informados';
        const e = EIXOS_D7.find(x => x.cod === cod);
        return e ? e.label : cod;
    }

    function vazio(msg, sub) {
        return '<div class="sna-vazio"><strong>' + esc(msg) + '</strong>'
            + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>';
    }

    // Liga clique + Enter/Espaço num elemento "botão".
    function ligarAcao(el, fn) {
        el.addEventListener('click', fn);
        el.addEventListener('keydown', ev => {
            if (ev.key === 'Enter' || ev.key === ' ') {
                ev.preventDefault();
                fn();
            }
        });
    }

    // ── Catálogos da rede ───────────────────────────────────────────────────

    function iesDaRede() {
        const diag = (estado.dadosBrutos && estado.dadosBrutos.diagnostico) || [];
        const lista = [];
        diag.forEach(item => {
            const dd = item.dados || item;
            const sigla = String(dd.sigla || item.id || dd.ies || '').trim();
            if (sigla && !lista.includes(sigla)) lista.push(sigla);
        });
        return lista;
    }

    function temasDaRede() {
        const d = estado.dadosBrutos || {};
        const mapa = new Map();
        const add = (nome) => {
            const n = String(nome || '').trim();
            if (n && !mapa.has(n.toLowerCase())) mapa.set(n.toLowerCase(), { id: n, rotulo: n });
        };
        (d.temas || []).slice()
            .sort((x, y) => Number((x.dados || x).numero || 0) - Number((y.dados || y).numero || 0))
            .forEach(t => { const dd = t.dados || t; add(dd.nome || t.id); });
        (d.setor_nao_academico || []).concat(d.producoes_impacto_sociedade || [])
            .forEach(it => { const dd = it.dados || it; add(dd.tema_id || dd.tema); });
        return Array.from(mapa.values());
    }

    function normalizarTipoEntidade(tipo) {
        const t = String(tipo || '').toUpperCase().trim();
        return COD_TIPOS.has(t) ? t : '';
    }

    function normalizarTema(tema, temas) {
        const t = String(tema || '').trim();
        if (!t) return '';
        const existente = temas.find(x => x.id.toLowerCase() === t.toLowerCase());
        return existente ? existente.id : t;
    }

    function ehBrasil(pais) {
        const p = semAcento(pais);
        return !p || p === 'brasil' || p === 'brazil' || p === 'br';
    }

    // ── Recorte (aplica filtros) ────────────────────────────────────────────

    function extrairRecorte() {
        const d = estado.dadosBrutos || {};
        const temas = temasDaRede();

        const todasSNA = (d.setor_nao_academico || []).map(item => {
            const dados = item.dados || item;
            const pais = String(dados.pais || 'Brasil').trim();
            const eixos = Array.isArray(dados.eixos_atuacao) ? dados.eixos_atuacao.filter(Boolean) : [];
            return {
                id: String(item.id || dados.id || ''),
                instituicao_id: dados.instituicao_id || dados.ies || '',
                nome_entidade: dados.nome_entidade || dados.nome_parceiro || 'Parceiro não informado',
                tipo_entidade: normalizarTipoEntidade(dados.tipo_entidade || dados.tipo_parceiro),
                tema_id: normalizarTema(dados.tema_id || dados.tema, temas),
                pais: pais,
                internacional: dados.is_internacional === true || !ehBrasil(pais),
                eixos: eixos,
                status: dados.status || '',
                _original: item,
            };
        });

        const porId = new Map(todasSNA.map(s => [s.id, s]));
        const porNome = new Map(todasSNA.map(s => [semAcento(s.nome_entidade), s]));

        const todasProd = (d.producoes_impacto_sociedade || []).map(item => {
            const dados = item.dados || item;
            const nomeParc = dados.nome_parceiro || '';
            // Vínculo explícito (parceiro_id) tem prioridade; o nome exato é só fallback.
            const parceiro = (dados.parceiro_id && porId.get(String(dados.parceiro_id)))
                || porNome.get(semAcento(nomeParc))
                || null;
            return {
                id: item.id || dados.id,
                instituicao_id: dados.instituicao_id || dados.ies || '',
                tema_id: normalizarTema(dados.tema_id || dados.tema, temas),
                tipo_producao: dados.tipo_producao || '',
                vinculada: Boolean(dados.parceiro_id),
                parceiro: parceiro,
                _original: item,
            };
        });

        const passaParceiro = (s) => {
            if (estado.filtroTipo && s.tipo_entidade !== estado.filtroTipo) return false;
            if (estado.filtroAlcance === 'internacional' && !s.internacional) return false;
            if (estado.filtroAlcance === 'nacional' && s.internacional) return false;
            if (estado.filtroEixo === SEM_EIXO && s.eixos.length) return false;
            if (estado.filtroEixo && estado.filtroEixo !== SEM_EIXO && !s.eixos.includes(estado.filtroEixo)) return false;
            return true;
        };

        const snaFiltradas = todasSNA.filter(s => {
            if (estado.filtroIES && s.instituicao_id !== estado.filtroIES) return false;
            if (estado.filtroTema && s.tema_id !== estado.filtroTema) return false;
            return passaParceiro(s);
        });

        const filtroDeParceiro = estado.filtroTipo || estado.filtroAlcance || estado.filtroEixo;
        const prodFiltradas = todasProd.filter(p => {
            if (estado.filtroIES && p.instituicao_id !== estado.filtroIES) return false;
            if (estado.filtroTema && p.tema_id !== estado.filtroTema) return false;
            if (filtroDeParceiro) return Boolean(p.parceiro) && passaParceiro(p.parceiro);
            return true;
        });

        // Base para o heatmap: ignora IES/tema (são os eixos da própria matriz).
        const snaSemIesTema = todasSNA.filter(passaParceiro);

        return { todasSNA, todasProd, snaFiltradas, prodFiltradas, snaSemIesTema, temas };
    }

    // ── Filtros (barra, chips, botão do topo) ───────────────────────────────

    function contarFiltrosAtivos() {
        return [estado.filtroIES, estado.filtroTipo, estado.filtroTema, estado.filtroAlcance, estado.filtroEixo]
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

    function sincronizarInputsFiltro() {
        const selIES = document.getElementById('sna-filtro-ies');
        if (selIES) {
            const lista = iesDaRede();
            selIES.innerHTML = '<option value="">Todas as IES (' + lista.length + ')</option>'
                + lista.map(sg => '<option value="' + esc(sg) + '">' + esc(sg) + '</option>').join('');
            if (estado.filtroIES && !lista.includes(estado.filtroIES)) estado.filtroIES = '';
            selIES.value = estado.filtroIES;
        }
        const selTipo = document.getElementById('sna-filtro-tipo');
        if (selTipo) selTipo.value = estado.filtroTipo;
        const selAlc = document.getElementById('sna-filtro-alcance');
        if (selAlc) selAlc.value = estado.filtroAlcance;
        const selTema = document.getElementById('sna-filtro-tema');
        if (selTema) {
            const temas = temasDaRede();
            selTema.innerHTML = '<option value="">Todos os Temas Estratégicos (' + temas.length + ')</option>'
                + temas.map(t => '<option value="' + esc(t.id) + '">' + esc(t.rotulo) + '</option>').join('');
            if (estado.filtroTema && !temas.some(t => t.id === estado.filtroTema)) estado.filtroTema = '';
            selTema.value = estado.filtroTema;
        }
    }

    function aplicarFiltro(mudancas) {
        Object.assign(estado, mudancas);
        sincronizarInputsFiltro();
        atualizarDashboard();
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
                const ativo = i === numIdx;
                sec.classList.toggle('ioc-bloco-ativo', ativo);
                // O cabeçalho interno do tabela.js (com o botão de expandir) é
                // ocultado nesta tela; se o bloco ficar recolhido, a tabela some
                // sem forma de reabrir. A aba ativa sempre mostra o corpo.
                if (ativo) {
                    sec.classList.remove('tb-bloco-colapsado');
                    const tit = sec.querySelector('[data-tb-colapsar]');
                    if (tit) tit.setAttribute('aria-expanded', 'true');
                }
            });
        }
    }

    // Textos longos (justificativa / impacto) ficam com 3 linhas e expandem ao clicar.
    const CAMPOS_TEXTO_LONGO = ['justificativa', 'impacto_gerado', 'titulo'];

    function recolherTextosLongos(raiz) {
        const seletor = CAMPOS_TEXTO_LONGO.map(c => 'td[data-campo="' + c + '"]').join(',');
        raiz.querySelectorAll(seletor).forEach(td => {
            if (td.querySelector('.sna-clamp') || !td.textContent || td.textContent.trim().length < 140) return;
            const span = document.createElement('span');
            span.className = 'sna-clamp';
            span.setAttribute('tabindex', '0');
            span.setAttribute('role', 'button');
            span.setAttribute('aria-expanded', 'false');
            span.title = 'Clique para expandir';
            while (td.firstChild) span.appendChild(td.firstChild);
            td.appendChild(span);
        });
    }

    function ligarTextosLongos() {
        const host = document.getElementById('dm-blocos');
        if (!host || host._snaClamp) return;
        host._snaClamp = true;
        recolherTextosLongos(host);
        new MutationObserver(() => recolherTextosLongos(host)).observe(host, { childList: true, subtree: true });
        const alternar = (ev) => {
            const span = ev.target.closest && ev.target.closest('.sna-clamp');
            if (!span) return;
            if (ev.type === 'keydown' && ev.key !== 'Enter' && ev.key !== ' ') return;
            if (ev.type === 'keydown') ev.preventDefault();
            ev.stopPropagation();
            const aberto = span.classList.toggle('is-aberto');
            span.setAttribute('aria-expanded', aberto ? 'true' : 'false');
            span.title = aberto ? 'Clique para recolher' : 'Clique para expandir';
        };
        host.addEventListener('click', alternar, true);
        host.addEventListener('keydown', alternar, true);
    }

    function ligarEventosUI() {
        if (estado.inicializado) return;
        estado.inicializado = true;

        injetarBotaoToggle();

        const ligarSelect = (id, chave) => {
            const sel = document.getElementById(id);
            if (sel) sel.addEventListener('change', () => aplicarFiltro({ [chave]: sel.value }));
        };
        ligarSelect('sna-filtro-ies', 'filtroIES');
        ligarSelect('sna-filtro-tipo', 'filtroTipo');
        ligarSelect('sna-filtro-tema', 'filtroTema');
        ligarSelect('sna-filtro-alcance', 'filtroAlcance');

        const btnLimpar = document.getElementById('sna-btn-limpar');
        if (btnLimpar) {
            btnLimpar.addEventListener('click', () => aplicarFiltro({
                filtroIES: '', filtroTipo: '', filtroTema: '', filtroAlcance: '', filtroEixo: '',
            }));
        }

        const navAbas = document.getElementById('sna-tabs-nav');
        if (navAbas) {
            navAbas.querySelectorAll('.ioc-tab-btn').forEach(btn => {
                btn.addEventListener('click', () => ativarAba(btn.getAttribute('data-tab')));
            });
        }

        const buscaFixo = document.getElementById('sna-tb-busca');
        if (buscaFixo && !buscaFixo._ligado) {
            buscaFixo._ligado = true;
            buscaFixo.addEventListener('input', ev => {
                const termo = ev.target.value;
                document.querySelectorAll('#dm-blocos .dm-bloco').forEach(bloco => {
                    const inputInterno = bloco.querySelector('.tb-busca');
                    if (inputInterno) {
                        inputInterno.value = termo;
                        inputInterno.dispatchEvent(new Event('input', { bubbles: true }));
                    }
                });
            });
        }

        const menuExport = document.getElementById('sna-export-menu');
        if (menuExport && !menuExport._ligado) {
            menuExport._ligado = true;
            menuExport.querySelectorAll('[data-sna-exp]').forEach(btn => {
                btn.addEventListener('click', (ev) => {
                    ev.stopPropagation();
                    menuExport.removeAttribute('open');
                    const formato = btn.getAttribute('data-sna-exp');
                    const blocos = document.querySelectorAll('#dm-blocos .dm-bloco');
                    const blocoAlvo = blocos[estado.abaAtiva] || blocos[0];
                    if (blocoAlvo) {
                        const btnExp = blocoAlvo.querySelector('[data-exp="' + formato + '"]');
                        if (btnExp) btnExp.click();
                    }
                });
            });
        }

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

        ligarTextosLongos();
    }

    function renderChipsResumo() {
        const chipsHost = document.getElementById('sna-chips-ativos');
        const btnLimpar = document.getElementById('sna-btn-limpar');

        const chips = [];
        if (estado.filtroIES) chips.push({ rotulo: 'IES: ' + estado.filtroIES, limpar: { filtroIES: '' } });
        if (estado.filtroTipo) chips.push({ rotulo: 'Tipo: ' + rotuloTipo(estado.filtroTipo), limpar: { filtroTipo: '' } });
        if (estado.filtroTema) chips.push({ rotulo: 'Tema: ' + estado.filtroTema, limpar: { filtroTema: '' } });
        if (estado.filtroAlcance) {
            chips.push({
                rotulo: estado.filtroAlcance === 'internacional' ? 'Internacionais' : 'Nacionais',
                limpar: { filtroAlcance: '' },
            });
        }
        if (estado.filtroEixo) chips.push({ rotulo: 'Eixo: ' + rotuloEixo(estado.filtroEixo), limpar: { filtroEixo: '' } });

        if (chipsHost) {
            chipsHost.innerHTML = chips.map((c, i) =>
                '<span class="cv-chip" data-chip-idx="' + i + '">'
                + esc(c.rotulo)
                + '<button type="button" class="cv-chip-x" aria-label="Remover filtro ' + esc(c.rotulo) + '">&times;</button>'
                + '</span>'
            ).join('');
            chipsHost.querySelectorAll('.cv-chip').forEach(el => {
                const chip = chips[Number(el.getAttribute('data-chip-idx'))];
                const btnX = el.querySelector('.cv-chip-x');
                if (btnX && chip) btnX.addEventListener('click', () => aplicarFiltro(chip.limpar));
            });
        }

        if (btnLimpar) btnLimpar.style.display = chips.length ? '' : 'none';
    }

    // ── 1. Síntese (frase) + pendências da rede ─────────────────────────────

    // Maior(es) valor(es) de uma contagem; devolve { itens: [rótulo...], qtd } ou null.
    function lideres(linhas) {
        const max = Math.max(0, ...linhas.map(l => l.qtd));
        if (!max) return null;
        return { itens: linhas.filter(l => l.qtd === max), qtd: max };
    }

    function juntarE(lista) {
        if (lista.length <= 1) return lista.join('');
        return lista.slice(0, -1).join(', ') + ' e ' + lista[lista.length - 1];
    }

    function numFiltro(texto, filtro, valor, dica) {
        return '<button type="button" class="sna-sint-num" data-sint-filtro="' + esc(filtro) + '"'
            + ' data-sint-valor="' + esc(valor) + '" title="' + esc(dica) + '">' + texto + '</button>';
    }

    function renderSintese(recorte) {
        const host = document.getElementById('sna-sintese-texto');
        if (!host) return;

        const sna = recorte.snaFiltradas;
        const total = sna.length;

        if (!total) {
            const soIes = estado.filtroIES && contarFiltrosAtivos() === 1;
            host.innerHTML = soIes
                ? '<p class="sna-sint-frase">A <strong>' + esc(estado.filtroIES) + '</strong> ainda não registrou parcerias com o setor não acadêmico.</p>'
                    + '<p class="sna-sint-nota">Use “Cadastrar” para incluir a primeira.</p>'
                : '<p class="sna-sint-frase">Nenhuma parceria no recorte selecionado.</p>'
                    + '<p class="sna-sint-nota">Ajuste ou limpe os filtros para ver a síntese.</p>';
            return;
        }

        const iesRede = iesDaRede();
        const iesCom = new Set(sna.map(s => s.instituicao_id).filter(Boolean));
        const nIntl = sna.filter(s => s.internacional).length;
        const paises = new Set(sna.filter(s => s.internacional).map(s => s.pais).filter(p => !ehBrasil(p)));
        const b = (t) => '<strong>' + t + '</strong>';

        // Frase 1 — tamanho, cobertura e alcance
        let f1 = b(plural(total, 'parceria', 'parcerias'));
        if (estado.filtroIES) {
            f1 += ' da ' + b(esc(estado.filtroIES)) + ' com o setor não acadêmico';
        } else if (iesRede.length) {
            f1 += ' com o setor não acadêmico em ' + b(fmtInt(iesCom.size)) + ' das ' + fmtInt(iesRede.length) + ' IES da rede';
        } else {
            f1 += ' com o setor não acadêmico';
        }
        if (estado.filtroAlcance === 'internacional') {
            f1 += paises.size ? ', com entidades de ' + b(plural(paises.size, 'país estrangeiro', 'países estrangeiros')) : '';
        } else if (estado.filtroAlcance === 'nacional') {
            f1 += ', todas nacionais';
        } else if (nIntl) {
            f1 += ', ' + numFiltro(fmtInt(nIntl) + (nIntl === 1 ? ' delas internacional' : ' delas internacionais'),
                'filtroAlcance', 'internacional', 'Filtrar parcerias internacionais');
            if (paises.size) f1 += ', com entidades de ' + b(plural(paises.size, 'país estrangeiro', 'países estrangeiros'));
        } else {
            f1 += ', todas nacionais';
        }
        f1 += '.';

        // Frase 2 — tipo de ator e tema que lideram (omitidos quando já filtrados)
        const partes = [];
        if (!estado.filtroTipo) {
            const lt = lideres(TIPOS_PARCEIRO.map(t => ({
                cod: t.cod, label: t.label, qtd: sna.filter(s => s.tipo_entidade === t.cod).length,
            })));
            if (lt && lt.itens.length <= 2) {
                const nomes = lt.itens.map(i => numFiltro(esc(i.label.toLowerCase()), 'filtroTipo', i.cod, 'Filtrar por ' + i.label));
                partes.push(lt.itens.length === 1
                    ? 'o tipo de ator mais frequente é ' + nomes[0] + ' (' + fmtInt(lt.qtd) + ')'
                    : 'os tipos de ator mais frequentes são ' + juntarE(nomes) + ' (' + fmtInt(lt.qtd) + ' cada)');
            }
        }
        if (!estado.filtroTema) {
            const lm = lideres(recorte.temas.map(t => ({
                cod: t.id, label: t.rotulo, qtd: sna.filter(s => s.tema_id === t.id).length,
            })));
            if (lm && lm.itens.length <= 2) {
                const nomes = lm.itens.map(i => numFiltro(esc(i.label), 'filtroTema', i.cod, 'Filtrar por ' + i.label));
                partes.push(lm.itens.length === 1
                    ? 'o tema mais mobilizado é ' + nomes[0] + ' (' + fmtInt(lm.qtd) + ')'
                    : 'os temas mais mobilizados são ' + juntarE(nomes) + ' (' + fmtInt(lm.qtd) + ' cada)');
            }
        }
        let f2 = '';
        if (partes.length) {
            f2 = partes.join(', e ');
            f2 = f2.charAt(0).toUpperCase() + f2.slice(1) + '.';
        }

        const nProd = recorte.prodFiltradas.length;
        const nota = nProd
            ? 'Há ainda ' + plural(nProd, 'produção ou integração de impacto social registrada', 'produções e integrações de impacto social registradas') + '.'
            : '';

        host.innerHTML = '<p class="sna-sint-frase">' + f1 + (f2 ? ' ' + f2 : '') + '</p>'
            + (nota ? '<p class="sna-sint-nota">' + nota + '</p>' : '');

        host.querySelectorAll('[data-sint-filtro]').forEach(el => {
            el.addEventListener('click', () => {
                const chave = el.getAttribute('data-sint-filtro');
                const valor = el.getAttribute('data-sint-valor');
                aplicarFiltro({ [chave]: estado[chave] === valor ? '' : valor });
            });
        });
    }

    function irParaTabela(aba) {
        ativarAba(aba);
        const sec = document.getElementById('sna-tabs-secao');
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // Situação da rede inteira (não acompanha filtros): o que falta para a conformidade da D7.
    function renderPendencias(recorte) {
        const host = document.getElementById('sna-pendencias');
        if (!host) return;

        const todas = recorte.todasSNA;
        const iesRede = iesDaRede();
        const iesCom = new Set(todas.map(s => s.instituicao_id));
        const iesSem = iesRede.filter(i => !iesCom.has(i));
        const tiposCom = new Set(todas.map(s => s.tipo_entidade).filter(Boolean));
        const temasCom = recorte.temas.filter(t => todas.some(s => s.tema_id === t.id)).length;
        const semEixo = todas.filter(s => !s.eixos.length).length;
        const prodSemVinculo = recorte.todasProd.filter(p => !p.vinculada).length;

        const itens = [];
        if (iesSem.length) {
            itens.push({ ok: false, texto: b2(juntarE(iesSem)) + (iesSem.length === 1 ? ' sem parcerias registradas' : ' sem parcerias registradas'), acao: 'cadastrar', rotulo: 'Cadastrar' });
        }
        if (semEixo) {
            const ativo = estado.filtroEixo === SEM_EIXO;
            itens.push({ ok: false, texto: b2(fmtInt(semEixo) + ' de ' + fmtInt(todas.length)) + ' parcerias sem eixos do Anexo III', acao: 'eixos', rotulo: ativo ? 'Mostrar todas' : 'Listar' });
        }
        if (prodSemVinculo) {
            itens.push({ ok: false, texto: b2(fmtInt(prodSemVinculo)) + (prodSemVinculo === 1 ? ' produção sem vínculo com parceria' : ' produções sem vínculo com parceria'), acao: 'vinculo', rotulo: 'Ver' });
        }
        itens.push({ ok: tiposCom.size === TIPOS_PARCEIRO.length, texto: b2(tiposCom.size + '/' + TIPOS_PARCEIRO.length) + ' tipos de ator do Anexo I' });
        if (recorte.temas.length) {
            itens.push({ ok: temasCom === recorte.temas.length, texto: b2(temasCom + '/' + recorte.temas.length) + ' temas estratégicos com parcerias' });
        }
        if (!iesSem.length && iesRede.length) itens.push({ ok: true, texto: 'Todas as ' + b2(fmtInt(iesRede.length)) + ' IES com parcerias' });
        if (!semEixo && todas.length) itens.push({ ok: true, texto: 'Eixos do Anexo III informados em todas as parcerias' });

        itens.sort((a, c) => Number(a.ok) - Number(c.ok));
        const nPend = itens.filter(i => !i.ok).length;

        host.innerHTML = ''
            + '<div class="sna-pend-head">'
            + '  <h3 class="sna-pend-tit">Situação da rede</h3>'
            + '  <span class="sna-pend-cont' + (nPend ? ' is-pend' : ' is-ok') + '">'
            +      (nPend ? plural(nPend, 'pendência', 'pendências') : 'Sem pendências') + '</span>'
            + '</div>'
            + '<ul class="sna-pend-lista">'
            + itens.map(i =>
                '<li class="sna-pend-item' + (i.ok ? ' is-ok' : ' is-pend') + '">'
                + '<i class="fi ' + (i.ok ? 'fi-rr-check-circle' : 'fi-rr-exclamation') + '" aria-hidden="true"></i>'
                + '<span class="sr-only">' + (i.ok ? 'Concluído: ' : 'Pendente: ') + '</span>'
                + '<span class="sna-pend-txt">' + i.texto + '</span>'
                + (i.acao ? '<button type="button" class="sna-pend-acao" data-pend="' + i.acao + '">' + esc(i.rotulo) + '</button>' : '')
                + '</li>'
            ).join('')
            + '</ul>';

        host.querySelectorAll('[data-pend]').forEach(el => {
            el.addEventListener('click', () => {
                const acao = el.getAttribute('data-pend');
                if (acao === 'cadastrar') {
                    if (typeof window.CGT_SETOR_NAO_ACADEMICO_ABRIR_CADASTRO === 'function') window.CGT_SETOR_NAO_ACADEMICO_ABRIR_CADASTRO(0);
                } else if (acao === 'eixos') {
                    const ligar = estado.filtroEixo !== SEM_EIXO;
                    aplicarFiltro({ filtroEixo: ligar ? SEM_EIXO : '' });
                    if (ligar) irParaTabela(0);
                } else if (acao === 'vinculo') {
                    irParaTabela(1);
                }
            });
        });
    }

    function b2(t) { return '<strong>' + esc(t) + '</strong>'; }

    // ── Barras horizontais (série única, ordenadas) ─────────────────────────

    function barrasHTML(linhas, total, opts) {
        const max = Math.max(1, ...linhas.map(l => l.qtd));
        return '<ul class="sna-barras" role="list">' + linhas.map(l => {
            const sel = opts.selecionado === l.cod;
            const dim = opts.selecionado && !sel;
            const largura = l.qtd > 0 ? Math.max(2, (l.qtd / max) * 100) : 0;
            const dica = l.label + ': ' + plural(l.qtd, 'parceria', 'parcerias') + (total ? ' (' + fmtPct(l.qtd, total) + ')' : '');
            return '<li class="sna-barra' + (sel ? ' is-sel' : '') + (dim ? ' is-dim' : '') + (l.qtd === 0 ? ' is-zero' : '') + '"'
                + ' data-' + opts.attr + '="' + esc(l.cod) + '" role="button" tabindex="0"'
                + ' aria-pressed="' + (sel ? 'true' : 'false') + '" title="' + esc(dica) + '">'
                + '<span class="sna-barra-nome">' + esc(l.label) + '</span>'
                + '<span class="sna-barra-trilho" aria-hidden="true"><span class="sna-barra-fill" style="width:' + largura.toFixed(1) + '%"></span></span>'
                + '<span class="sna-barra-val">' + fmtInt(l.qtd)
                + (total ? '<small>' + fmtPct(l.qtd, total) + '</small>' : '') + '</span>'
                + '</li>';
        }).join('') + '</ul>';
    }

    function ligarBarras(host, attr, chave) {
        host.querySelectorAll('[data-' + attr + ']').forEach(el => {
            ligarAcao(el, () => {
                const cod = el.getAttribute('data-' + attr);
                aplicarFiltro({ [chave]: estado[chave] === cod ? '' : cod });
            });
        });
    }

    // ── 2. Tipo de ator ─────────────────────────────────────────────────────

    function renderTipoAtor(recorte) {
        const host = document.getElementById('sna-chart-tipo-ator');
        const badge = document.getElementById('sna-badge-tipo-ator');
        if (!host) return;

        const sna = recorte.snaFiltradas;
        const linhas = TIPOS_PARCEIRO.map(t => ({
            cod: t.cod,
            label: t.label,
            qtd: sna.filter(s => s.tipo_entidade === t.cod).length,
        })).sort((a, b) => b.qtd - a.qtd);

        const ativos = linhas.filter(l => l.qtd > 0).length;
        if (badge) badge.textContent = ativos + ' de ' + TIPOS_PARCEIRO.length + ' tipos';

        if (!sna.length) {
            host.innerHTML = vazio('Nenhuma parceria no recorte', 'Ajuste ou limpe os filtros.');
            return;
        }
        host.innerHTML = barrasHTML(linhas, sna.length, { attr: 'tipo', selecionado: estado.filtroTipo });
        ligarBarras(host, 'tipo', 'filtroTipo');
    }

    // ── 3. Matriz IES × Tema ────────────────────────────────────────────────

    function renderMatrizIesTema(recorte) {
        const host = document.getElementById('sna-chart-temas');
        const badge = document.getElementById('sna-badge-temas');
        if (!host) return;

        const base = recorte.snaSemIesTema;
        const temas = recorte.temas;
        const ies = iesDaRede().slice();
        base.forEach(s => { if (s.instituicao_id && !ies.includes(s.instituicao_id)) ies.push(s.instituicao_id); });

        const cont = {};
        base.forEach(s => {
            const k = s.instituicao_id + '||' + s.tema_id;
            cont[k] = (cont[k] || 0) + 1;
        });
        const max = Math.max(1, ...Object.values(cont));

        const totTema = temas.map(t => base.filter(s => s.tema_id === t.id).length);
        const temasComParceria = totTema.filter(n => n > 0).length;
        if (badge) badge.textContent = temasComParceria + ' de ' + temas.length + ' temas';

        if (!ies.length || !temas.length) {
            host.innerHTML = vazio('Sem IES ou temas cadastrados', 'Cadastre os temas estratégicos da rede.');
            return;
        }

        const head = '<tr><th scope="col" class="sna-mx-canto">IES</th>'
            + temas.map((t, i) => {
                const sel = estado.filtroTema === t.id;
                return '<th scope="col" class="sna-mx-col' + (sel ? ' is-sel' : '') + '" title="' + esc(t.rotulo) + '">'
                    + '<span class="sna-mx-col-txt">' + esc(t.rotulo) + '</span></th>';
            }).join('')
            + '<th scope="col" class="sna-mx-tot">Total</th></tr>';

        const corpo = ies.map(sigla => {
            let totIes = 0;
            const celulas = temas.map(t => {
                const n = cont[sigla + '||' + t.id] || 0;
                totIes += n;
                const sel = estado.filtroIES === sigla && estado.filtroTema === t.id;
                const dim = (estado.filtroIES || estado.filtroTema) && !(
                    (!estado.filtroIES || estado.filtroIES === sigla) && (!estado.filtroTema || estado.filtroTema === t.id));
                const intensidade = n ? (0.15 + 0.85 * (n / max)) : 0;
                const dica = sigla + ' · ' + t.rotulo + ': ' + plural(n, 'parceria', 'parcerias');
                return '<td class="sna-mx-cel' + (n ? '' : ' is-zero') + (intensidade > 0.55 ? ' is-forte' : '')
                    + (sel ? ' is-sel' : '') + (dim ? ' is-dim' : '') + '"'
                    + ' style="--sna-int:' + intensidade.toFixed(2) + '"'
                    + ' data-mx-ies="' + esc(sigla) + '" data-mx-tema="' + esc(t.id) + '"'
                    + ' role="button" tabindex="0" title="' + esc(dica) + '" aria-label="' + esc(dica) + '">'
                    + (n ? fmtInt(n) : '·') + '</td>';
            }).join('');
            const selIes = estado.filtroIES === sigla;
            return '<tr><th scope="row" class="sna-mx-ies' + (selIes ? ' is-sel' : '') + '">' + esc(sigla) + '</th>'
                + celulas + '<td class="sna-mx-tot' + (totIes ? '' : ' is-zero') + '">' + fmtInt(totIes) + '</td></tr>';
        }).join('');

        const rodape = '<tr class="sna-mx-rodape"><th scope="row">Total</th>'
            + totTema.map(n => '<td class="sna-mx-tot">' + fmtInt(n) + '</td>').join('')
            + '<td class="sna-mx-tot">' + fmtInt(base.length) + '</td></tr>';

        host.innerHTML = '<div class="sna-mx-wrap"><table class="sna-mx" aria-label="Parcerias por IES e tema estratégico">'
            + '<thead>' + head + '</thead><tbody>' + corpo + '</tbody><tfoot>' + rodape + '</tfoot></table></div>';

        host.querySelectorAll('[data-mx-ies]').forEach(el => {
            ligarAcao(el, () => {
                const sg = el.getAttribute('data-mx-ies');
                const tm = el.getAttribute('data-mx-tema');
                const mesmo = estado.filtroIES === sg && estado.filtroTema === tm;
                aplicarFiltro({ filtroIES: mesmo ? '' : sg, filtroTema: mesmo ? '' : tm });
            });
        });
    }

    // ── 4. Alcance geográfico ───────────────────────────────────────────────

    function renderAlcance(recorte) {
        const host = document.getElementById('sna-chart-alcance');
        const badge = document.getElementById('sna-badge-alcance');
        if (!host) return;

        const sna = recorte.snaFiltradas;
        const total = sna.length;
        const nIntl = sna.filter(s => s.internacional).length;
        const nNac = total - nIntl;

        const porPais = new Map();
        sna.forEach(s => {
            const p = s.pais || 'Não informado';
            porPais.set(p, (porPais.get(p) || 0) + 1);
        });
        const paises = Array.from(porPais.entries())
            .map(([p, n]) => ({ cod: p, label: p, qtd: n }))
            .sort((a, b) => b.qtd - a.qtd || a.label.localeCompare(b.label, 'pt-BR'));

        if (badge) badge.textContent = plural(paises.length, 'país', 'países');

        if (!total) {
            host.innerHTML = vazio('Nenhuma parceria no recorte', 'Ajuste ou limpe os filtros.');
            return;
        }

        const seg = (cod, rotulo, n, classe) => {
            if (!n) return '';
            const sel = estado.filtroAlcance === cod;
            const dim = estado.filtroAlcance && !sel;
            return '<button type="button" class="sna-alc-seg ' + classe + (sel ? ' is-sel' : '') + (dim ? ' is-dim' : '') + '"'
                + ' style="flex-grow:' + n + '" data-alcance="' + cod + '" aria-pressed="' + (sel ? 'true' : 'false') + '"'
                + ' title="' + esc(rotulo + ': ' + plural(n, 'parceria', 'parcerias') + ' (' + fmtPct(n, total) + ')') + '">'
                + '</button>';
        };

        const visiveis = paises.slice(0, MAX_PAISES);
        const resto = paises.slice(MAX_PAISES);
        const restoQtd = resto.reduce((a, p) => a + p.qtd, 0);

        host.innerHTML = ''
            + '<div class="sna-alc">'
            + '  <div class="sna-alc-legenda">'
            + '    <span><i class="sna-alc-dot is-nac" aria-hidden="true"></i>Nacionais <strong>' + fmtInt(nNac) + '</strong> <small>' + fmtPct(nNac, total) + '</small></span>'
            + '    <span><i class="sna-alc-dot is-intl" aria-hidden="true"></i>Internacionais <strong>' + fmtInt(nIntl) + '</strong> <small>' + fmtPct(nIntl, total) + '</small></span>'
            + '  </div>'
            + '  <div class="sna-alc-barra">'
            +      seg('nacional', 'Nacionais', nNac, 'is-nac')
            +      seg('internacional', 'Internacionais', nIntl, 'is-intl')
            + '  </div>'
            + '  <p class="sna-alc-nota">Internacional = entidade sediada fora do Brasil ou organismo internacional atuando no país.</p>'
            + '</div>'
            + '<h4 class="sna-subtit">Países das entidades parceiras</h4>'
            + barrasHTML(visiveis, 0, { attr: 'pais-info', selecionado: '' })
            + (restoQtd ? '<p class="sna-mais">+ ' + plural(resto.length, 'outro país', 'outros países') + ' (' + plural(restoQtd, 'parceria', 'parcerias') + ')</p>' : '');

        // Países são informativos (sem filtro); só os segmentos filtram.
        host.querySelectorAll('[data-pais-info]').forEach(el => {
            el.removeAttribute('role');
            el.removeAttribute('tabindex');
            el.removeAttribute('aria-pressed');
            el.classList.add('is-estatica');
        });
        host.querySelectorAll('[data-alcance]').forEach(el => {
            el.addEventListener('click', () => {
                const cod = el.getAttribute('data-alcance');
                aplicarFiltro({ filtroAlcance: estado.filtroAlcance === cod ? '' : cod });
            });
        });
    }

    // ── 5. Eixos do Anexo III ───────────────────────────────────────────────

    function renderEixos(recorte) {
        const host = document.getElementById('sna-chart-eixos');
        const badge = document.getElementById('sna-badge-eixos');
        if (!host) return;

        // Ignora o próprio filtro de eixo para mostrar a distribuição completa.
        const base = recorte.todasSNA.filter(s => {
            if (estado.filtroIES && s.instituicao_id !== estado.filtroIES) return false;
            if (estado.filtroTema && s.tema_id !== estado.filtroTema) return false;
            if (estado.filtroTipo && s.tipo_entidade !== estado.filtroTipo) return false;
            if (estado.filtroAlcance === 'internacional' && !s.internacional) return false;
            if (estado.filtroAlcance === 'nacional' && s.internacional) return false;
            return true;
        });
        const total = base.length;
        const comEixo = base.filter(s => s.eixos.length).length;

        if (badge) badge.textContent = fmtInt(comEixo) + ' de ' + fmtInt(total) + ' informadas';

        if (!total) {
            host.innerHTML = vazio('Nenhuma parceria no recorte', 'Ajuste ou limpe os filtros.');
            return;
        }

        const linhas = EIXOS_D7.map(e => ({
            cod: e.cod,
            label: e.label,
            qtd: base.filter(s => s.eixos.includes(e.cod)).length,
        }));
        const cobertos = linhas.filter(l => l.qtd > 0).length;

        host.innerHTML = '<p class="sna-eixos-resumo">' + cobertos + ' de ' + EIXOS_D7.length + ' eixos com ao menos uma parceria</p>'
            + barrasHTML(linhas, comEixo, { attr: 'eixo', selecionado: estado.filtroEixo !== SEM_EIXO ? estado.filtroEixo : '' });

        ligarBarras(host, 'eixo', 'filtroEixo');
    }

    // ── Tabelas ─────────────────────────────────────────────────────────────

    function atualizarTabelasAbas(recorte) {
        const c0 = document.getElementById('sna-tab-count-0');
        const c1 = document.getElementById('sna-tab-count-1');
        if (c0) c0.textContent = String(recorte.snaFiltradas.length);
        if (c1) c1.textContent = String(recorte.prodFiltradas.length);

        if (typeof estado.atualizarBlocos === 'function') {
            estado.atualizarBlocos([
                { docs: recorte.snaFiltradas.map(s => s._original), totalOriginal: recorte.todasSNA.length },
                { docs: recorte.prodFiltradas.map(p => p._original), totalOriginal: recorte.todasProd.length },
            ]);
        }
    }

    function atualizarDashboard() {
        const recorte = extrairRecorte();
        renderChipsResumo();
        atualizarBotaoFiltros();
        renderSintese(recorte);
        renderPendencias(recorte);
        renderTipoAtor(recorte);
        renderMatrizIesTema(recorte);
        renderAlcance(recorte);
        renderEixos(recorte);
        atualizarTabelasAbas(recorte);
        ativarAba(estado.abaAtiva);
    }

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
