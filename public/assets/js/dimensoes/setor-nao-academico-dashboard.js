
(function () {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);
    const langAtual = () => (window.CGT_I18N && window.CGT_I18N.idioma()) || 'pt-BR';


    const TIPOS_PARCEIRO = [
        { cod: 'SOCIEDADE_CIVIL', label: tr('Sociedade civil organizada') },
        { cod: 'GOVERNO', label: tr('Governo & órgãos públicos') },
        { cod: 'EMPRESA', label: tr('Empresas & setor produtivo') },
        { cod: 'TERCEIRO_SETOR', label: tr('Terceiro setor & fundações') },
        { cod: 'POLO_INOVACAO', label: tr('Polos de inovação & parques') },
        { cod: 'POLO_DESENVOLVIMENTO', label: tr('Polos de desenvolvimento') },
        { cod: 'INSTITUICAO_CULTURAL', label: tr('Instituições culturais') },
    ];
    const COD_TIPOS = new Set(TIPOS_PARCEIRO.map(t => t.cod));

    const EIXOS_D7 = [
        { cod: 'ensino', label: tr('Ensino') },
        { cod: 'pesquisa', label: tr('Pesquisa') },
        { cod: 'extensao', label: tr('Extensão') },
        { cod: 'inovacao', label: tr('Inovação') },
        { cod: 'lideranca', label: tr('Liderança') },
        { cod: 'empreendedorismo', label: tr('Empreendedorismo') },
        { cod: 'economia_criativa', label: tr('Economia criativa') },
        { cod: 'sustentabilidade_economica', label: tr('Sustentabilidade econômica') },
        { cod: 'consciencia_social_ambiental', label: tr('Consciência social e ambiental') },
    ];
    const SEM_EIXO = '__sem__';
    const CURTO_EIXO = {
        empreendedorismo: tr('Empreend.'), economia_criativa: tr('Econ. criativa'),
        sustentabilidade_economica: tr('Sust. econômica'), consciencia_social_ambiental: tr('Consc. socioamb.'),
    };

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
        eixosEdit: null,
        classifTodas: false,
        salvandoEixos: false,
    };


    const esc = (v) => window.CGT.esc(v);

    function fmtInt(n) {
        return (Number(n) || 0).toLocaleString(langAtual());
    }

    function fmtPct(parte, total) {
        if (!total) return '0%';
        return Math.round((parte / total) * 100) + '%';
    }

    function parceriasTxt(n) {
        return Number(n) === 1 ? tr('%{n} parceria', { n: fmtInt(n) }) : tr('%{n} parcerias', { n: fmtInt(n) });
    }

    function semAcento(s) {
        return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
    }

    function rotuloTipo(cod) {
        const t = TIPOS_PARCEIRO.find(x => x.cod === cod);
        return t ? t.label : cod;
    }

    function rotuloEixo(cod) {
        if (cod === SEM_EIXO) return tr('Sem eixos informados');
        const e = EIXOS_D7.find(x => x.cod === cod);
        return e ? e.label : cod;
    }

    function vazio(msg, sub) {
        return window.CGT.vazioHTML({ classe: 'sna-vazio', icone: '', titulo: msg, corpo: sub });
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
        const add = (idVal, nomeVal) => {
            const rot = String(nomeVal || idVal || '').trim();
            const id = String(idVal || nomeVal || '').trim();
            if (!id) return;
            const k = id.toLowerCase();
            if (!mapa.has(k)) mapa.set(k, { id, rotulo: rot });
        };
        (d.temas || []).slice()
            .sort((x, y) => Number((x.dados || x).numero || 0) - Number((y.dados || y).numero || 0))
            .forEach(t => { const dd = t.dados || t; add(t.id || dd.id || dd.nome, dd.nome || t.id); });
        (d.setor_nao_academico || []).concat(d.producoes_impacto_sociedade || [])
            .forEach(it => { const dd = it.dados || it; add(dd.tema_id || dd.tema, dd.tema_nome || dd.tema || dd.tema_id); });
        return Array.from(mapa.values());
    }

    function normalizarTipoEntidade(tipo) {
        const t = String(tipo || '').toUpperCase().trim();
        return COD_TIPOS.has(t) ? t : '';
    }

    function normalizarTema(tema, temas) {
        const t = String(tema || '').trim();
        if (!t) return '';
        const tLow = t.toLowerCase();
        const existente = temas.find(x =>
            String(x.id).toLowerCase() === tLow || String(x.rotulo || '').toLowerCase() === tLow
        );
        return existente ? existente.id : t;
    }

    function ehBrasil(pais) {
        const p = semAcento(pais);
        return !p || p === 'brasil' || p === 'brazil' || p === 'br';
    }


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
                nome_entidade: dados.nome_entidade || dados.nome_parceiro || tr('Parceiro não informado'),
                tipo_entidade: normalizarTipoEntidade(dados.tipo_entidade || dados.tipo_parceiro),
                tema_id: normalizarTema(dados.tema_id || dados.tema, temas),
                pais: pais,
                internacional: dados.is_internacional === true || !ehBrasil(pais),
                eixos: eixos,
                status: dados.status || '',
                formalizada: Boolean(dados.instrumento_formalizacao || dados.data_inicio || dados.inicio),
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
                nome_parceiro: nomeParc,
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


    function contarFiltrosAtivos() {
        return [estado.filtroIES, estado.filtroTipo, estado.filtroTema, estado.filtroAlcance, estado.filtroEixo]
            .filter(Boolean).length;
    }

    function atualizarBotaoFiltros() {
        window.CGT_FILTROS_GLOBAIS?.atualizarBotaoToggle('sna-filtros-toggle', {
            barra: 'sna-filtros-bar',
            aberto: estado.filtroAberto,
            ativos: contarFiltrosAtivos(),
            classeBadge: 'cg-filtros-badge',
            classeAtivo: 'cg-toggle-ativo',
            classeAberta: 'cg-filtros-aberta',
        });
    }

    function injetarBotaoToggle() {
        window.CGT_FILTROS_GLOBAIS?.criarBotaoToggle({
            id: 'sna-filtros-toggle',
            controls: 'sna-filtros-bar',
            classeBtn: 'cg-filtros-toggle-btn',
            classeIcone: 'cg-filtros-toggle-icon',
            classeBadge: 'cg-filtros-badge',
            onClick: () => { estado.filtroAberto = !estado.filtroAberto; atualizarBotaoFiltros(); },
        });
    }

    function sincronizarInputsFiltro() {
        const selIES = document.getElementById('sna-filtro-ies');
        if (selIES) {
            const lista = iesDaRede();
            selIES.innerHTML = '<option value="">' + esc(tr('Todas as IES (%{n})', { n: lista.length })) + '</option>'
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
            selTema.innerHTML = '<option value="">' + esc(tr('Todos os Temas Estratégicos (%{n})', { n: temas.length })) + '</option>'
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
        window.CGT.ativarAba({
            nav: '#sna-tabs-nav',
            indice: numIdx,
            rovingTabindex: false,
        });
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
            span.title = tr('Clique para expandir');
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
            span.title = aberto ? tr('Clique para recolher') : tr('Clique para expandir');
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
        if (estado.filtroIES) chips.push({ rotulo: tr('IES: %{valor}', { valor: estado.filtroIES }), limpar: { filtroIES: '' } });
        if (estado.filtroTipo) chips.push({ rotulo: tr('Tipo: %{valor}', { valor: rotuloTipo(estado.filtroTipo) }), limpar: { filtroTipo: '' } });
        if (estado.filtroTema) chips.push({ rotulo: tr('Tema: %{valor}', { valor: estado.filtroTema }), limpar: { filtroTema: '' } });
        if (estado.filtroAlcance) {
            chips.push({
                rotulo: estado.filtroAlcance === 'internacional' ? tr('Internacionais') : tr('Nacionais'),
                limpar: { filtroAlcance: '' },
            });
        }
        if (estado.filtroEixo) chips.push({ rotulo: tr('Eixo: %{valor}', { valor: rotuloEixo(estado.filtroEixo) }), limpar: { filtroEixo: '' } });

        if (chipsHost) {
            chipsHost.innerHTML = chips.map((c, i) =>
                '<span class="cv-chip" data-chip-idx="' + i + '">'
                + esc(c.rotulo)
                + '<button type="button" class="cv-chip-x" aria-label="' + esc(tr('Remover filtro %{rotulo}', { rotulo: c.rotulo })) + '">&times;</button>'
                + '</span>'
            ).join('');
            chipsHost.querySelectorAll('.cv-chip').forEach(el => {
                const chip = chips[Number(el.getAttribute('data-chip-idx'))];
                const btnX = el.querySelector('.cv-chip-x');
                if (btnX && chip) btnX.addEventListener('click', () => aplicarFiltro(chip.limpar));
            });
        }

        if (btnLimpar) btnLimpar.classList.toggle('is-hidden', !chips.length);
    }


    // Maior(es) valor(es) de uma contagem; devolve { itens: [rótulo...], qtd } ou null.
    function lideres(linhas) {
        const max = Math.max(0, ...linhas.map(l => l.qtd));
        if (!max) return null;
        return { itens: linhas.filter(l => l.qtd === max), qtd: max };
    }

    function juntarE(lista) {
        if (lista.length <= 1) return lista.join('');
        return tr('%{inicio} e %{fim}', { inicio: lista.slice(0, -1).join(', '), fim: lista[lista.length - 1] });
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
                ? '<p class="sna-sint-frase">' + tr('A <strong>%{ies}</strong> ainda não registrou parcerias com o setor não acadêmico.', { ies: esc(estado.filtroIES) }) + '</p>'
                    + '<p class="sna-sint-nota">' + tr('Use “Cadastrar” para incluir a primeira.') + '</p>'
                : '<p class="sna-sint-frase">' + tr('Nenhuma parceria no recorte selecionado.') + '</p>'
                    + '<p class="sna-sint-nota">' + tr('Ajuste ou limpe os filtros para ver a síntese.') + '</p>';
            return;
        }

        const iesRede = iesDaRede();
        const iesCom = new Set(sna.map(s => s.instituicao_id).filter(Boolean));
        const nIntl = sna.filter(s => s.internacional).length;
        const paises = new Set(sna.filter(s => s.internacional).map(s => s.pais).filter(p => !ehBrasil(p)));
        const b = (t) => '<strong>' + t + '</strong>';
        const nParc = parceriasTxt(total);
        const nPaisesTxt = Number(paises.size) === 1
            ? tr('%{n} país estrangeiro', { n: fmtInt(paises.size) })
            : tr('%{n} países estrangeiros', { n: fmtInt(paises.size) });

        // Frase 1 — tamanho, cobertura e alcance
        let f1;
        if (estado.filtroIES) {
            f1 = tr('<strong>%{qtd}</strong> da <strong>%{ies}</strong> com o setor não acadêmico', { qtd: nParc, ies: esc(estado.filtroIES) });
        } else if (iesRede.length) {
            f1 = tr('<strong>%{qtd}</strong> com o setor não acadêmico em <strong>%{iesCom}</strong> das %{iesTotal} IES da rede', {
                qtd: nParc, iesCom: fmtInt(iesCom.size), iesTotal: fmtInt(iesRede.length),
            });
        } else {
            f1 = tr('<strong>%{qtd}</strong> com o setor não acadêmico', { qtd: nParc });
        }
        if (estado.filtroAlcance === 'internacional') {
            f1 += paises.size ? tr(', com entidades de <strong>%{paises}</strong>', { paises: nPaisesTxt }) : '';
        } else if (estado.filtroAlcance === 'nacional') {
            f1 += tr(', todas nacionais');
        } else if (nIntl) {
            const intlRot = nIntl === 1
                ? tr('%{n} delas internacional', { n: fmtInt(nIntl) })
                : tr('%{n} delas internacionais', { n: fmtInt(nIntl) });
            f1 += ', ' + numFiltro(intlRot, 'filtroAlcance', 'internacional', tr('Filtrar parcerias internacionais'));
            if (paises.size) f1 += tr(', com entidades de <strong>%{paises}</strong>', { paises: nPaisesTxt });
        } else {
            f1 += tr(', todas nacionais');
        }
        f1 += '.';

        // Frase 2 — tipo de ator e tema que lideram (omitidos quando já filtrados)
        const partes = [];
        if (!estado.filtroTipo) {
            const lt = lideres(TIPOS_PARCEIRO.map(t => ({
                cod: t.cod, label: t.label, qtd: sna.filter(s => s.tipo_entidade === t.cod).length,
            })));
            if (lt && lt.itens.length <= 2) {
                const nomes = lt.itens.map(i => numFiltro(esc(i.label.toLowerCase()), 'filtroTipo', i.cod, tr('Filtrar por %{label}', { label: i.label })));
                partes.push(lt.itens.length === 1
                    ? tr('o tipo de ator mais frequente é %{nome} (%{qtd})', { nome: nomes[0], qtd: fmtInt(lt.qtd) })
                    : tr('os tipos de ator mais frequentes são %{nomes} (%{qtd} cada)', { nomes: juntarE(nomes), qtd: fmtInt(lt.qtd) }));
            }
        }
        if (!estado.filtroTema) {
            const lm = lideres(recorte.temas.map(t => ({
                cod: t.id, label: t.rotulo, qtd: sna.filter(s => s.tema_id === t.id).length,
            })));
            if (lm && lm.itens.length <= 2) {
                const nomes = lm.itens.map(i => numFiltro(esc(i.label), 'filtroTema', i.cod, tr('Filtrar por %{label}', { label: i.label })));
                partes.push(lm.itens.length === 1
                    ? tr('o tema mais mobilizado é %{nome} (%{qtd})', { nome: nomes[0], qtd: fmtInt(lm.qtd) })
                    : tr('os temas mais mobilizados são %{nomes} (%{qtd} cada)', { nomes: juntarE(nomes), qtd: fmtInt(lm.qtd) }));
            }
        }
        let f2 = '';
        if (partes.length) {
            f2 = partes.length === 2 ? tr('%{a}, e %{b}', { a: partes[0], b: partes[1] }) : partes[0];
            f2 = f2.charAt(0).toUpperCase() + f2.slice(1) + '.';
        }

        const nProd = recorte.prodFiltradas.length;
        const nota = nProd
            ? (nProd === 1
                ? tr('Há ainda %{n} produção ou integração de impacto social registrada.', { n: fmtInt(nProd) })
                : tr('Há ainda %{n} produções e integrações de impacto social registradas.', { n: fmtInt(nProd) }))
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
        // Parceiros citados nas produções que não existem no cadastro de parcerias.
        const citadosFora = new Set(recorte.todasProd
            .filter(p => !p.parceiro && String(p.nome_parceiro || '').trim())
            .map(p => semAcento(p.nome_parceiro)));
        const semFormalizacao = todas.filter(s => !s.formalizada).length;

        const itens = [];
        if (iesSem.length) {
            itens.push({ ok: false, texto: tr('%{ies} sem parcerias registradas', { ies: b2(juntarE(iesSem)) }), acao: 'cadastrar', rotulo: tr('Cadastrar') });
        }
        if (semEixo) {
            const ativo = estado.filtroEixo === SEM_EIXO;
            itens.push({
                ok: false,
                texto: tr('%{qtd} parcerias sem eixos do Anexo III', { qtd: b2(tr('%{n} de %{total}', { n: fmtInt(semEixo), total: fmtInt(todas.length) })) }),
                acao: 'eixos',
                rotulo: tr('Classificar'),
            });
        }
        if (citadosFora.size) {
            itens.push({
                ok: false,
                texto: citadosFora.size === 1
                    ? tr('%{qtd} parceiro citado nas produções não está entre as parcerias', { qtd: b2(fmtInt(citadosFora.size)) })
                    : tr('%{qtd} parceiros citados nas produções não estão entre as parcerias', { qtd: b2(fmtInt(citadosFora.size)) }),
                acao: 'vinculo',
                rotulo: tr('Revisar'),
            });
        }
        if (semFormalizacao) {
            itens.push({
                ok: false,
                texto: semFormalizacao === todas.length
                    ? tr('%{nenhuma} parceria com instrumento de formalização ou período', { nenhuma: b2(tr('Nenhuma')) })
                    : tr('%{qtd} parcerias sem instrumento de formalização ou período', { qtd: b2(tr('%{n} de %{total}', { n: fmtInt(semFormalizacao), total: fmtInt(todas.length) })) }),
                acao: 'formalizacao',
                rotulo: tr('Listar'),
            });
        }
        itens.push({ ok: tiposCom.size === TIPOS_PARCEIRO.length, texto: tr('%{qtd} tipos de ator do Anexo I', { qtd: b2(tiposCom.size + '/' + TIPOS_PARCEIRO.length) }) });
        if (recorte.temas.length) {
            itens.push({ ok: temasCom === recorte.temas.length, texto: tr('%{qtd} temas estratégicos com parcerias', { qtd: b2(temasCom + '/' + recorte.temas.length) }) });
        }
        if (!iesSem.length && iesRede.length) itens.push({ ok: true, texto: tr('Todas as %{qtd} IES com parcerias', { qtd: b2(fmtInt(iesRede.length)) }) });
        if (!semEixo && todas.length) itens.push({ ok: true, texto: tr('Eixos do Anexo III informados em todas as parcerias') });

        itens.sort((a, c) => Number(a.ok) - Number(c.ok));
        const nPend = itens.filter(i => !i.ok).length;

        host.innerHTML = ''
            + '<div class="sna-pend-head">'
            + '  <h3 class="sna-pend-tit">' + tr('Situação da rede') + '</h3>'
            + '  <span class="sna-pend-cont' + (nPend ? ' is-pend' : ' is-ok') + '">'
            +      (nPend ? (nPend === 1 ? tr('%{n} pendência', { n: fmtInt(nPend) }) : tr('%{n} pendências', { n: fmtInt(nPend) })) : tr('Sem pendências')) + '</span>'
            + '</div>'
            + '<ul class="sna-pend-lista">'
            + itens.map(i =>
                '<li class="sna-pend-item' + (i.ok ? ' is-ok' : ' is-pend') + '">'
                + '<span class="gv-dot ' + (i.ok ? 'gv-dot--ok' : 'gv-dot--aviso') + '" aria-hidden="true"></span>'
                + '<span class="sr-only">' + (i.ok ? tr('Concluído: ') : tr('Pendente: ')) + '</span>'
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
                    irParaClassificacao();
                } else if (acao === 'vinculo') {
                    irParaTabela(1);
                } else if (acao === 'formalizacao') {
                    irParaTabela(0);
                }
            });
        });
    }

    function b2(t) { return '<strong>' + esc(t) + '</strong>'; }


    function barrasHTML(linhas, total, opts) {
        const max = Math.max(1, ...linhas.map(l => l.qtd));
        return '<ul class="sna-barras" role="list">' + linhas.map(l => {
            const sel = opts.selecionado === l.cod;
            const dim = opts.selecionado && !sel;
            const largura = l.qtd > 0 ? Math.max(2, (l.qtd / max) * 100) : 0;
            const dica = l.label + ': ' + parceriasTxt(l.qtd) + (total ? ' (' + fmtPct(l.qtd, total) + ')' : '');
            return '<li class="sna-barra' + (sel ? ' is-sel' : '') + (dim ? ' is-dim' : '') + (l.qtd === 0 ? ' is-zero' : '') + '"'
                + ' data-' + opts.attr + '="' + esc(l.cod) + '" role="button" tabindex="0"'
                + ' aria-pressed="' + (sel ? 'true' : 'false') + '" title="' + esc(dica) + '">'
                + '<span class="sna-barra-nome">' + esc(l.label) + '</span>'
                + '<span class="sna-barra-trilho" aria-hidden="true"><span class="sna-barra-fill" data-style-w="' + largura.toFixed(1) + '%"></span></span>'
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


    function renderTipoAtor(recorte) {
        const host = document.getElementById('sna-chart-tipo-ator');
        const badge = document.getElementById('sna-badge-tipo-ator');
        if (!host) return;

        const sna = recorte.snaFiltradas;
        const linhas = TIPOS_PARCEIRO.map(t => {
            const sub = sna.filter(s => s.tipo_entidade === t.cod);
            const intl = sub.filter(s => s.internacional).length;
            const nac = sub.length - intl;
            return { cod: t.cod, label: t.label, qtd: sub.length, nac, intl };
        }).sort((a, b) => b.qtd - a.qtd);

        const ativos = linhas.filter(l => l.qtd > 0).length;
        if (badge) badge.textContent = tr('%{ativos} de %{total} tipos ativos', { ativos, total: TIPOS_PARCEIRO.length });

        if (!sna.length) {
            host.innerHTML = vazio(tr('Nenhuma parceria no recorte'), tr('Ajuste ou limpe os filtros.'));
            return;
        }
        const max = Math.max(1, ...linhas.map(l => l.qtd));
        host.innerHTML = '<ul class="sna-barras" role="list">' + linhas.map(l => {
            const sel = estado.filtroTipo === l.cod;
            const dim = estado.filtroTipo && !sel;
            const wTotal = l.qtd > 0 ? Math.max(2, (l.qtd / max) * 100) : 0;
            const pNac = l.qtd > 0 ? (l.nac / l.qtd) * 100 : 0;
            const pInt = l.qtd > 0 ? (l.intl / l.qtd) * 100 : 0;
            const dica = l.label + ': ' + parceriasTxt(l.qtd) + ' (' + l.nac + ' ' + tr('nac.') + ', ' + l.intl + ' ' + tr('int.') + ')';
            return '<li class="sna-barra' + (sel ? ' is-sel' : '') + (dim ? ' is-dim' : '') + (l.qtd === 0 ? ' is-zero' : '') + '"'
                + ' data-tipo="' + esc(l.cod) + '" role="button" tabindex="0"'
                + ' aria-pressed="' + (sel ? 'true' : 'false') + '" title="' + esc(dica) + '">'
                + '<span class="sna-barra-nome">' + esc(l.label) + '</span>'
                + '<span class="sna-barra-trilho sna-barra-trilho--emp" aria-hidden="true">'
                  + (l.nac ? '<span class="sna-barra-fill sna-barra-fill--nac" style="width:' + (wTotal * pNac / 100).toFixed(1) + '%"></span>' : '')
                  + (l.intl ? '<span class="sna-barra-fill sna-barra-fill--int" style="width:' + (wTotal * pInt / 100).toFixed(1) + '%"></span>' : '')
                + '</span>'
                + '<span class="sna-barra-val">' + fmtInt(l.qtd)
                  + '<small>' + fmtPct(l.qtd, sna.length) + '</small></span>'
                + '</li>';
        }).join('') + '</ul>'
        + '<div class="sna-emp-legenda" aria-hidden="true">'
          + '<span><span class="sna-emp-sw sna-emp-sw--nac"></span>' + esc(tr('Nacionais')) + '</span>'
          + '<span><span class="sna-emp-sw sna-emp-sw--int"></span>' + esc(tr('Internacionais')) + '</span>'
        + '</div>';
        ligarBarras(host, 'tipo', 'filtroTipo');
    }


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
        if (badge) badge.textContent = tr('%{ativos} de %{total} temas', { ativos: temasComParceria, total: temas.length });

        if (!ies.length || !temas.length) {
            host.innerHTML = vazio(tr('Sem IES ou temas cadastrados'), tr('Cadastre os temas estratégicos da rede.'));
            return;
        }

        const head = '<tr><th scope="col" class="sna-mx-canto">IES</th>'
            + temas.map((t, i) => {
                const sel = estado.filtroTema === t.id;
                return '<th scope="col" class="sna-mx-col sna2-mx-col' + (sel ? ' is-sel' : '') + '" title="' + esc(t.rotulo) + '">'
                    + '<abbr title="' + esc(t.rotulo) + '">T' + (i + 1) + '</abbr></th>';
            }).join('')
            + '<th scope="col" class="sna-mx-tot">' + esc(tr('Total')) + '</th></tr>';

        const corpo = ies.map(sigla => {
            let totIes = 0;
            const celulas = temas.map(t => {
                const n = cont[sigla + '||' + t.id] || 0;
                totIes += n;
                const sel = estado.filtroIES === sigla && estado.filtroTema === t.id;
                const dim = (estado.filtroIES || estado.filtroTema) && !(
                    (!estado.filtroIES || estado.filtroIES === sigla) && (!estado.filtroTema || estado.filtroTema === t.id));
                const intensidade = n ? (0.15 + 0.85 * (n / max)) : 0;
                const dica = sigla + ' · ' + t.rotulo + ': ' + parceriasTxt(n);
                return '<td class="sna-mx-cel' + (n ? '' : ' is-zero') + (intensidade > 0.55 ? ' is-forte' : '')
                    + (sel ? ' is-sel' : '') + (dim ? ' is-dim' : '') + '"'
                    + ' data-style-var="--sna-int:' + intensidade.toFixed(2) + '"'
                    + ' data-mx-ies="' + esc(sigla) + '" data-mx-tema="' + esc(t.id) + '"'
                    + ' role="button" tabindex="0" title="' + esc(dica) + '" aria-label="' + esc(dica) + '">'
                    + (n ? fmtInt(n) : '·') + '</td>';
            }).join('');
            const selIes = estado.filtroIES === sigla;
            return '<tr><th scope="row" class="sna-mx-ies' + (selIes ? ' is-sel' : '') + '">' + esc(sigla) + '</th>'
                + celulas + '<td class="sna-mx-tot' + (totIes ? '' : ' is-zero sna2-zero') + '">' + fmtInt(totIes) + '</td></tr>';
        }).join('');

        const rodape = '<tr class="sna-mx-rodape"><th scope="row">' + esc(tr('Total')) + '</th>'
            + totTema.map(n => '<td class="sna-mx-tot">' + fmtInt(n) + '</td>').join('')
            + '<td class="sna-mx-tot">' + fmtInt(base.length) + '</td></tr>';

        host.innerHTML = '<div class="sna-mx-wrap"><table class="sna-mx" aria-label="' + esc(tr('Parcerias por IES e tema estratégico')) + '">'
            + '<thead>' + head + '</thead><tbody>' + corpo + '</tbody><tfoot>' + rodape + '</tfoot></table></div>'
            + '<ol class="sna2-legenda-temas">' + temas.map((t, i) => '<li><strong>T' + (i + 1) + '</strong> ' + esc(t.rotulo) + '</li>').join('') + '</ol>';

        host.querySelectorAll('[data-mx-ies]').forEach(el => {
            ligarAcao(el, () => {
                const sg = el.getAttribute('data-mx-ies');
                const tm = el.getAttribute('data-mx-tema');
                const mesmo = estado.filtroIES === sg && estado.filtroTema === tm;
                aplicarFiltro({ filtroIES: mesmo ? '' : sg, filtroTema: mesmo ? '' : tm });
            });
        });
    }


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
            const p = s.pais || tr('Não informado');
            porPais.set(p, (porPais.get(p) || 0) + 1);
        });
        const paises = Array.from(porPais.entries())
            .map(([p, n]) => ({ cod: p, label: p, qtd: n }))
            .sort((a, b) => b.qtd - a.qtd || a.label.localeCompare(b.label, langAtual()));

        if (badge) {
            badge.textContent = paises.length === 1
                ? tr('%{n} país', { n: fmtInt(paises.length) })
                : tr('%{n} países', { n: fmtInt(paises.length) });
        }

        if (!total) {
            host.innerHTML = vazio(tr('Nenhuma parceria no recorte'), tr('Ajuste ou limpe os filtros.'));
            return;
        }

        const seg = (cod, rotulo, n, classe) => {
            if (!n) return '';
            const sel = estado.filtroAlcance === cod;
            const dim = estado.filtroAlcance && !sel;
            return '<button type="button" class="sna-alc-seg ' + classe + (sel ? ' is-sel' : '') + (dim ? ' is-dim' : '') + '"'
                + ' data-style-grow="' + n + '" data-alcance="' + cod + '" aria-pressed="' + (sel ? 'true' : 'false') + '"'
                + ' title="' + esc(rotulo + ': ' + parceriasTxt(n) + ' (' + fmtPct(n, total) + ')') + '">'
                + '</button>';
        };

        const visiveis = paises.slice(0, MAX_PAISES);
        const resto = paises.slice(MAX_PAISES);
        const restoQtd = resto.reduce((a, p) => a + p.qtd, 0);
        const restoPaisTxt = resto.length === 1
            ? tr('%{n} outro país', { n: fmtInt(resto.length) })
            : tr('%{n} outros países', { n: fmtInt(resto.length) });

        host.innerHTML = ''
            + '<div class="sna-alc">'
            + '  <div class="sna-alc-legenda">'
            + '    <span><i class="sna-alc-dot is-nac" aria-hidden="true"></i>' + tr('Nacionais') + ' <strong>' + fmtInt(nNac) + '</strong> <small>' + fmtPct(nNac, total) + '</small></span>'
            + '    <span><i class="sna-alc-dot is-intl" aria-hidden="true"></i>' + tr('Internacionais') + ' <strong>' + fmtInt(nIntl) + '</strong> <small>' + fmtPct(nIntl, total) + '</small></span>'
            + '  </div>'
            + '  <div class="sna-alc-barra">'
            +      seg('nacional', tr('Nacionais'), nNac, 'is-nac')
            +      seg('internacional', tr('Internacionais'), nIntl, 'is-intl')
            + '  </div>'
            + '  <p class="sna-alc-nota">' + tr('Internacional = entidade sediada fora do Brasil ou organismo internacional atuando no país.') + '</p>'
            + '</div>';

        const hostPaises = document.getElementById('sna-chart-paises');
        if (hostPaises) {
            hostPaises.innerHTML = '<h4 class="sna-subtit">' + tr('Países das entidades parceiras') + '</h4>'
                + barrasHTML(visiveis, 0, { attr: 'pais-info', selecionado: '' })
                + (restoQtd ? '<p class="sna-mais">+ ' + restoPaisTxt + ' (' + parceriasTxt(restoQtd) + ')</p>' : '');
        }

        // Países são informativos (sem filtro); só os segmentos filtram.
        (hostPaises ? hostPaises : host).querySelectorAll('[data-pais-info]').forEach(el => {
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


    // Card 4 (metade direita): produções de impacto social por tipo (Formulário 7.2 + espelho D6).
    const ROTULO_TIPO_PRODUCAO = {
        patente: tr('Patente / propriedade intelectual'),
        tecnica: tr('Tecnologia social / técnica'),
        artigo: tr('Artigo aplicado'),
        software: tr('Software / solução digital'),
        relatorio_tecnico: tr('Relatório técnico'),
        politica_publica: tr('Política pública / norma técnica'),
        outro: tr('Outro'),
        INTEGRACAO_SOCIEDADE_CIVIL: tr('Integração com a sociedade civil'),
    };

    function renderImpacto(recorte) {
        const host = document.getElementById('sna-chart-impacto');
        const badgeImpacto = document.getElementById('sna-badge-impacto');
        if (!host) return;
        const prods = recorte.prodFiltradas || recorte.todasProd || [];
        const espelhadas = prods.filter(p => p.producao_origem_id || (p._original && p._original.producao_origem_id)).length;
        if (badgeImpacto) {
            badgeImpacto.textContent = prods.length === 1
                ? tr('%{n} produção', { n: fmtInt(prods.length) })
                : tr('%{n} produções', { n: fmtInt(prods.length) });
        }
        const cont = new Map();
        prods.forEach(p => {
            const t = p.tipo_producao || '__sem__';
            cont.set(t, (cont.get(t) || 0) + 1);
        });
        const linhas = Array.from(cont.entries())
            .map(([cod, qtd]) => ({ cod, label: cod === '__sem__' ? tr('Sem tipo informado') : (ROTULO_TIPO_PRODUCAO[cod] || cod), qtd }))
            .sort((a, b) => b.qtd - a.qtd);
        host.innerHTML = '<h4 class="sna-subtit">' + tr('Produções e tecnologias de impacto social') + ' · ' + fmtInt(prods.length)
            + (espelhadas ? ' <small class="sna-espelho-tag">(' + esc(tr('%{n} espelhadas de D6', { n: fmtInt(espelhadas) })) + ')</small>' : '')
            + '</h4>'
            + (linhas.length
                ? barrasHTML(linhas, 0, { attr: 'impacto-info', selecionado: '' })
                : vazio(tr('Nenhuma produção de impacto no recorte'), tr('Cadastre em Registros e Entregas.')));
        host.querySelectorAll('[data-impacto-info]').forEach(el => {
            el.removeAttribute('role');
            el.removeAttribute('tabindex');
            el.removeAttribute('aria-pressed');
            el.classList.add('is-estatica');
        });
    }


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

        if (badge) badge.textContent = tr('%{n} de %{total} informadas', { n: fmtInt(comEixo), total: fmtInt(total) });

        if (!total) {
            host.innerHTML = vazio(tr('Nenhuma parceria no recorte'), tr('Ajuste ou limpe os filtros.'));
            return;
        }

        if (!comEixo) {
            host.innerHTML = '<div class="sna2-eixos-vazio"><p>'
                + tr('Nenhuma parceria tem eixo informado ainda. O gráfico aparece assim que as parcerias forem classificadas.')
                + '</p>'
                + '<button type="button" class="gv-btn" data-ir-classif>' + tr('Classificar eixos') + '</button></div>';
            host.querySelector('[data-ir-classif]').addEventListener('click', irParaClassificacao);
            return;
        }

        const linhas = EIXOS_D7.map(e => ({
            cod: e.cod,
            label: e.label,
            qtd: base.filter(s => s.eixos.includes(e.cod)).length,
        })).sort((a, b) => b.qtd - a.qtd);
        const cobertos = linhas.filter(l => l.qtd > 0).length;

        host.innerHTML = '<p class="sna-eixos-resumo">' + tr('%{cobertos} de %{total} eixos com ao menos uma parceria', { cobertos, total: EIXOS_D7.length }) + '</p>'
            + barrasHTML(linhas, comEixo, { attr: 'eixo', selecionado: estado.filtroEixo !== SEM_EIXO ? estado.filtroEixo : '' });

        ligarBarras(host, 'eixo', 'filtroEixo');
    }


    function irParaClassificacao() {
        const sec = document.getElementById('sna-classif');
        if (!sec) return;
        estado.classifAberta = true;
        renderClassificacao(extrairRecorte());
        sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function eixosEditados(s) {
        if (!estado.eixosEdit) estado.eixosEdit = new Map();
        if (!estado.eixosEdit.has(s.id)) estado.eixosEdit.set(s.id, new Set(s.eixos));
        return estado.eixosEdit.get(s.id);
    }

    function mudancasEixos(recorte) {
        if (!estado.eixosEdit) return [];
        const porId = new Map(recorte.todasSNA.map(s => [s.id, s]));
        const out = [];
        estado.eixosEdit.forEach((set, id) => {
            const s = porId.get(id);
            if (!s) return;
            const antes = s.eixos.slice().sort((a, b) => String(a).localeCompare(String(b))).join('|');
            const depois = Array.from(set).sort((a, b) => String(a).localeCompare(String(b))).join('|');
            if (antes !== depois) out.push({ s, eixos: EIXOS_D7.map(e => e.cod).filter(c => set.has(c)) });
        });
        return out;
    }

    function textoResumoClassif(cls, tot, mudLen) {
        const base = tr('%{n} de %{total} classificadas', { n: fmtInt(cls), total: fmtInt(tot) });
        if (!mudLen) return base;
        const alt = mudLen === 1
            ? tr('%{n} alteração não salva', { n: fmtInt(mudLen) })
            : tr('%{n} alterações não salvas', { n: fmtInt(mudLen) });
        return base + ' · ' + alt;
    }

    function renderClassificacao(recorte) {
        const sec = document.getElementById('sna-classif');
        if (!sec) return;
        const todas = recorte.todasSNA;
        if (!todas.length) { sec.hidden = true; return; }
        sec.hidden = false;
        const semEixo = todas.filter(s => !s.eixos.length).length;
        const aberta = estado.classifAberta || semEixo > 0;
        const mud = mudancasEixos(recorte);
        const classificadas = todas.filter(s => (estado.eixosEdit && estado.eixosEdit.has(s.id) ? estado.eixosEdit.get(s.id).size : s.eixos.length) > 0).length;

        const subClassif = semEixo
            ? (semEixo === todas.length
                ? tr('Nenhuma das %{total} parcerias tem eixo informado. Marque aqui mesmo, em lote: uma parceria pode ter vários eixos.', { total: fmtInt(todas.length) })
                : tr('%{n} de %{total} parcerias sem eixo. Marque aqui mesmo, em lote: uma parceria pode ter vários eixos.', { n: fmtInt(semEixo), total: fmtInt(todas.length) }))
            : tr('Todas as parcerias têm eixo informado.');

        const cab = '<div class="gv-head">'
            + '<div><h2 class="gv-tit" id="sna-classif-tit">' + tr('Eixos de atuação · Anexo III, Dim. 7') + '</h2>'
            + '<p class="gv-sub">' + subClassif + '</p></div>'
            + '<div class="sna2-classif-acoes">'
              + '<span class="sna2-mut">' + textoResumoClassif(classificadas, todas.length, mud.length) + '</span>'
              + (aberta
                  ? '<button type="button" class="gv-btn gv-btn--primario" data-classif="salvar"' + (mud.length && !estado.salvandoEixos ? '' : ' disabled') + '>'
                    + (estado.salvandoEixos ? tr('Salvando…') : tr('Salvar eixos')) + '</button>'
                  : '<button type="button" class="gv-btn" data-classif="abrir">' + tr('Editar eixos em lote') + '</button>')
            + '</div></div>';

        if (!aberta) { sec.innerHTML = cab; ligarClassificacao(sec); return; }

        const ordenadas = recorte.snaFiltradas.slice().sort((a, b) =>
            (a.eixos.length ? 1 : 0) - (b.eixos.length ? 1 : 0)
            || a.instituicao_id.localeCompare(b.instituicao_id) || a.nome_entidade.localeCompare(b.nome_entidade, langAtual()));
        const LIM = 10;
        const visiveis = estado.classifTodas ? ordenadas : ordenadas.slice(0, LIM);
        const linhas = visiveis.map(s => {
            const set = eixosEditados(s);
            return '<tr><th scope="row">' + esc(s.nome_entidade) + '</th><td>' + esc(s.instituicao_id || '—') + '</td>'
                + EIXOS_D7.map(e => '<td class="sna2-c"><input type="checkbox" class="sna2-chk" data-eixo-id="' + esc(s.id) + '" data-eixo="' + e.cod + '"'
                    + (set.has(e.cod) ? ' checked' : '') + ' aria-label="' + esc(s.nome_entidade + ': ' + e.label) + '"></td>').join('')
                + '</tr>';
        }).join('');
        const resto = ordenadas.length - visiveis.length;

        sec.innerHTML = cab
            + '<div class="sna2-classif-wrap"><table class="sna2-classif">'
            + '<thead><tr><th scope="col">' + tr('Parceiro') + '</th><th scope="col" class="sna2-c-ies">IES</th>'
            + EIXOS_D7.map(e => '<th scope="col" class="sna2-c" title="' + esc(e.label) + '"><abbr title="' + esc(e.label) + '">' + esc(CURTO_EIXO[e.cod] || e.label) + '</abbr></th>').join('')
            + '</tr></thead><tbody>' + linhas + '</tbody></table></div>'
            + (resto > 0 ? '<p class="sna2-mut sna2-mais">+ ' + parceriasTxt(resto)
                + ' · <button type="button" class="sna2-link" data-classif="todas">' + tr('mostrar todas') + '</button></p>'
              : (ordenadas.length > LIM ? '<p class="sna2-mut sna2-mais"><button type="button" class="sna2-link" data-classif="menos">' + tr('mostrar menos') + '</button></p>' : ''))
            + (ordenadas.length < todas.length ? '<p class="sna2-mut sna2-mais">' + tr('Mostrando só as parcerias do recorte filtrado.') + '</p>' : '')
            + '<p class="sna2-erro" id="sna-classif-erro" role="alert" hidden></p>';
        ligarClassificacao(sec);
    }

    function ligarClassificacao(sec) {
        sec.querySelectorAll('.sna2-chk').forEach(chk => {
            chk.addEventListener('change', () => {
                const set = estado.eixosEdit.get(chk.dataset.eixoId);
                if (!set) return;
                if (chk.checked) set.add(chk.dataset.eixo); else set.delete(chk.dataset.eixo);
                const recorte = extrairRecorte();
                const mud = mudancasEixos(recorte);
                const btn = sec.querySelector('[data-classif="salvar"]');
                if (btn) btn.disabled = !mud.length;
                const info = sec.querySelector('.sna2-classif-acoes .sna2-mut');
                if (info) {
                    const tot = recorte.todasSNA.length;
                    const cls = recorte.todasSNA.filter(s => (estado.eixosEdit.has(s.id) ? estado.eixosEdit.get(s.id).size : s.eixos.length) > 0).length;
                    info.textContent = textoResumoClassif(cls, tot, mud.length);
                }
            });
        });
        sec.querySelectorAll('[data-classif]').forEach(b => {
            b.addEventListener('click', () => {
                const a = b.dataset.classif;
                if (a === 'todas') { estado.classifTodas = true; renderClassificacao(extrairRecorte()); }
                else if (a === 'menos') { estado.classifTodas = false; renderClassificacao(extrairRecorte()); }
                else if (a === 'abrir') { estado.classifAberta = true; renderClassificacao(extrairRecorte()); }
                else if (a === 'salvar') salvarEixos();
            });
        });
    }

    async function salvarEixos() {
        const recorte = extrairRecorte();
        const mud = mudancasEixos(recorte);
        if (!mud.length) return;
        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede && window.CGT_ROTAS.rede()) || (window.CGT && window.CGT.REDE);
        const token = localStorage.getItem('cgt_token');
        const headers = Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {});
        estado.salvandoEixos = true;
        renderClassificacao(recorte);
        const falhas = [];
        for (const m of mud) {
            try {
                const res = await fetch('/api/impacto/' + encodeURIComponent(rede) + '/parceiros/' + encodeURIComponent(m.s.id), {
                    method: 'PUT', headers, body: JSON.stringify({ eixos_atuacao: m.eixos }),
                });
                if (!res.ok) throw new Error(String(res.status));
                const orig = m.s._original;
                if (orig.dados) orig.dados.eixos_atuacao = m.eixos; else orig.eixos_atuacao = m.eixos;
            } catch (e) {
                falhas.push(m.s.nome_entidade);
            }
        }
        estado.salvandoEixos = false;
        if (estado.eixosEdit) {
            const ok = new Set(mud.filter(m => falhas.indexOf(m.s.nome_entidade) < 0).map(m => m.s.id));
            ok.forEach(id => estado.eixosEdit.delete(id));
        }
        atualizarDashboard();
        if (window.CGT_FORM && window.CGT_FORM.toast) {
            window.CGT_FORM.toast(falhas.length
                ? tr('Não foi possível salvar %{qtd}.', { qtd: parceriasTxt(falhas.length) })
                : tr('Eixos salvos.'), falhas.length ? 'erro' : undefined);
        }
        if (falhas.length) {
            const erro = document.getElementById('sna-classif-erro');
            if (erro) { erro.textContent = tr('Não salvou: %{lista}.', { lista: falhas.join('; ') }); erro.hidden = false; }
        }
    }


    function atualizarTabelasAbas(recorte) {
        const c0 = document.getElementById('sna-tab-count-0');
        const c1 = document.getElementById('sna-tab-count-1');
        if (c0) c0.textContent = String(recorte.snaFiltradas.length);
        if (c1) c1.textContent = String(recorte.prodFiltradas.length);

        if (typeof estado.atualizarBlocos === 'function') {
            estado.atualizarBlocos([
                { docs: recorte.snaFiltradas.map(s => s._original), totalOriginal: recorte.todasSNA.length },
                {
                    docs: recorte.prodFiltradas.map(p => Object.assign({}, p._original, {
                        origem_espelho: (p._original && p._original.producao_origem_id) ? 'd6' : 'd7',
                    })),
                    totalOriginal: recorte.todasProd.length,
                },
            ]);
        }
    }

    function baseVazia(recorte) {
        return !recorte.todasSNA.length && !recorte.todasProd.length;
    }

    function setHidden(el, ocultar) {
        if (el) el.hidden = !!ocultar;
    }

    function renderRoteiro() {
        const sec = document.getElementById('sna-roteiro');
        if (!sec) return;
        const etapas = [
            [tr('Parcerias e acordos intersetoriais'), tr('Cadastre parcerias com empresas, órgãos públicos, terceiro setor, polos de inovação, instituições culturais ou sociedade civil, indicando alcance e eixos de atuação.'), tr('Cadastrar parceria'), 0],
            [tr('Produções e tecnologias de impacto social'), tr('Registre entregas, tecnologias sociais, protocolos, cursos ou iniciativas desenvolvidas com parceiros não acadêmicos.'), tr('Cadastrar produção de impacto'), 1],
        ];
        sec.hidden = false;
        sec.innerHTML = '<div class="gv-onb">'
            + '<h3 class="gv-onb-tit" id="sna-rot-tit">' + esc(tr('Ainda não há registros de ações com o setor não acadêmico')) + '</h3>'
            + '<p class="gv-onb-txt">' + esc(tr('O Anexo III avalia parcerias com empresas, governo e sociedade civil organizada, além das produções e tecnologias de impacto social geradas pela rede.')) + '</p>'
            + '<ol class="gv-etapas">' + etapas.map((e, i) => '<li class="gv-etapa">'
                + '<span class="gv-etapa-num" aria-hidden="true">' + (i + 1) + '</span>'
                + '<div class="gv-etapa-txt"><strong>' + esc(e[0]) + '</strong><span>' + esc(e[1]) + '</span></div>'
                + '<button type="button" class="gv-btn' + (i === 0 ? ' gv-btn--primario' : '') + '" data-sna-roteiro-aba="' + e[3] + '">' + esc(e[2]) + '</button></li>').join('')
            + '</ol></div>';
        sec.querySelectorAll('[data-sna-roteiro-aba]').forEach(btn => btn.addEventListener('click', () => {
            if (typeof window.CGT_SETOR_NAO_ACADEMICO_ABRIR_CADASTRO === 'function') {
                window.CGT_SETOR_NAO_ACADEMICO_ABRIR_CADASTRO(Number(btn.getAttribute('data-sna-roteiro-aba')));
            }
        }));
    }

    function atualizarDashboard() {
        const recorte = extrairRecorte();
        renderChipsResumo();
        atualizarBotaoFiltros();
        const roteiro = document.getElementById('sna-roteiro');
        const sintese = document.getElementById('sna-sintese');
        const sinteseTxt = document.getElementById('sna-sintese-texto');
        const rows2col = document.querySelectorAll('.sna2-pagina .sna-grade');
        const secClassif = document.getElementById('sna-classif');
        const secTab = document.getElementById('sna-tabs-secao');

        if (baseVazia(recorte)) {
            renderRoteiro();
            setHidden(sintese, true);
            rows2col.forEach(r => setHidden(r, true));
            setHidden(secClassif, true);
            setHidden(secTab, true);
            atualizarTabelasAbas(recorte);
            ativarAba(estado.abaAtiva);
            return;
        }

        if (roteiro) { roteiro.hidden = true; roteiro.innerHTML = ''; }
        setHidden(sintese, false);
        setHidden(secTab, false);

        const temParcerias = recorte.todasSNA.length > 0;
        setHidden(sinteseTxt, !temParcerias);
        rows2col.forEach(r => setHidden(r, !temParcerias));

        if (temParcerias) {
            renderSintese(recorte);
            renderTipoAtor(recorte);
            renderMatrizIesTema(recorte);
            renderAlcance(recorte);
            renderEixos(recorte);
            renderImpacto(recorte);
        }
        renderPendencias(recorte);
        renderClassificacao(recorte);
        atualizarTabelasAbas(recorte);
        ativarAba(estado.abaAtiva);
    }

    window.CGT_ATUALIZAR_SETOR_NAO_ACADEMICO = function (dados, opcoes) {
        estado.dadosBrutos = dados || {};
        const _fgQs = (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.queryString === 'function')
            ? window.CGT_FILTROS_GLOBAIS.queryString()
            : '';
        if (_fgQs && window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.obter === 'function') {
            const fg = window.CGT_FILTROS_GLOBAIS.obter();
            if (fg.ies && !estado.filtroIES) estado.filtroIES = fg.ies;
            if (fg.tema_id && !estado.filtroTema) estado.filtroTema = fg.tema_id;
        }
        if (opcoes && typeof opcoes.atualizarBlocos === 'function') {
            estado.atualizarBlocos = opcoes.atualizarBlocos;
        }
        ligarEventosUI();
        sincronizarInputsFiltro();
        atualizarDashboard();
    };

})();
