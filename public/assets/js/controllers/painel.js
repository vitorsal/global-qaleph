/* ============================================================
 * painel.js — Painel de Acompanhamento (CAPES Global · teste)
 *
 * Porte de /assets/js/painel-mock.js. O HTML, as classes e a logica de
 * render sao os mesmos; o que mudou:
 *
 *   - os blocos *_POR_REDE (dados ficticios) sairam. O painel e o dashboard
 *     do sistema: ele NAO tem uma colecao de numeros ja somados, ele LE as
 *     colecoes dos modulos e agrega no render;
 *   - a dimensao "rede" saiu (sistema de rede unica), junto com as pills, o
 *     estado.rede, onRedeClick e o estado vazio "rede sem dados";
 *   - o gate por perfil saiu (aplicarPerfil / __PAINEL_APLICAR_PERFIL):
 *     a pagina de teste e publica e nao tem sessao para consultar. Com ele
 *     saiu todo o ramo coord_tema (filtrarTemas, getKpisFiltrados, ...);
 *   - o recalculo automatico de D3/D4 via window.D3D4 saiu: dependia de
 *     curriculo-internacional-mock.js, que e dado ficticio. As 7 dimensoes
 *     vem inteiras de cgt_dimensoes;
 *   - esc()/cor()/vazio()/carregando() vem de CGT (db.js).
 *
 * COLECOES LIDAS
 *   Proprias do painel (dado que nenhum outro modulo tem):
 *     cgt_orcamento  — uma linha orcamentaria por documento (escopo tema|ies)
 *     cgt_painel     — doc unico 'config': periodo do programa + data de corte
 *   De outros modulos (o painel so LE; o schema pertence ao modulo dono):
 *     cgt_temas, cgt_planos, cgt_dimensoes, cgt_convenios, cgt_producao_cientifica,
 *     cgt_beneficiarios, cgt_diagnostico, cgt_riscos
 *   So para o checklist de conformidade (apenas "ha registros?"):
 *     cgt_mobilidade, cgt_curriculo_internacional, cgt_comunicacao,
 *     cgt_usuarios
 *
 * Tudo o que e contagem, soma, media ou percentual e derivado aqui — nada
 * disso e gravado no banco.
 * ============================================================ */
(() => {
    'use strict';

    const { carregar, carregarDoc, esc, cor, vazio, carregando, fmtMoeda, fmtData } = window.CGT;

    /* ============================================================
     * Constantes presentacionais (rotulos, paletas, estrutura do Anexo II).
     * Nao sao dado: nenhuma delas vem do banco nem descreve um registro.
     * ============================================================ */

    /* Anexo III — as 7 dimensoes de avaliacao, com a nomenclatura completa e sigla.
       O valor de cada uma vem de cgt_dimensoes. */
    const DIMENSOES = [
        { numero: 1, nome_curto: 'Governança' },
        { numero: 2, nome_curto: 'Cooperação' },
        { numero: 3, nome_curto: 'Internacionalização do currículo' },
        { numero: 4, nome_curto: 'Internacionalização em casa' },
        { numero: 5, nome_curto: 'Mobilidade' },
        { numero: 6, nome_curto: 'Produção intelectual' },
        { numero: 7, nome_curto: 'Setor não acadêmico' },
    ];

    /* Regioes de cooperacao — mesmas chaves do modulo de convenios. */
    const REGIOES = [
        { key: 'europa',                label: 'Europa' },
        { key: 'america_latina_caribe', label: 'Am. Latina e Caribe' },
        { key: 'america_norte',         label: 'Am. Norte' },
        { key: 'africa',                label: 'África' },
        { key: 'asia',                  label: 'Ásia' },
        { key: 'oceania',               label: 'Oceania' },
        { key: 'brics',                 label: 'BRICS' },
    ];
    const REGIAO_OUTRA = { key: '__outra', label: 'Outra / não classificada' };

    /* Tipos de producao — chaves do modulo de producao cientifica. */
    const TIPOS_PROD = [
        { key: 'artigo',   label: 'Artigos',   cor: '#378ADD' },
        { key: 'capitulo', label: 'Capítulos', cor: '#534AB7' },
        { key: 'anais',    label: 'Anais',     cor: '#1D9E75' },
        { key: 'livro',    label: 'Livros',    cor: '#D85A30' },
        { key: 'tecnica',  label: 'Técnica',   cor: '#888780' },
    ];

    const VINCULOS = {
        discente: { label: 'Discente', cls: 'pn-v-discente' },
        docente:  { label: 'Docente',  cls: 'pn-v-docente'  },
        tecnico:  { label: 'Técnico',  cls: 'pn-v-tecnico'  },
        externo:  { label: 'Externo',  cls: 'pn-v-externo'  },
    };

    const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

    /* UF -> regiao do pais (fato geografico, usado no criterio 1.5). */
    const UF_REGIAO = (() => {
        const grupos = {
            Norte:        'AC AM AP PA RO RR TO',
            Nordeste:     'AL BA CE MA PB PE PI RN SE',
            'Centro-Oeste': 'DF GO MT MS',
            Sudeste:      'ES MG RJ SP',
            Sul:          'PR RS SC',
        };
        const m = {};
        Object.keys(grupos).forEach(r => grupos[r].split(' ').forEach(uf => { m[uf] = r; }));
        return m;
    })();

    /* Quantos beneficiarios aparecem na previa do painel (o resto vai para o
       modulo de beneficiarios). */
    const BENEF_PREVIA = 5;

    /* ============================================================
     * Estado — so o que veio do banco. Nada aqui e persistido.
     * ============================================================ */
    const estado = {
        carregado: false,
        config: null,     // cgt_painel/config
        orcamento: [],    // cgt_orcamento
        temas: [],        // cgt_temas
        planos: [],       // cgt_planos — as acoes, reatadas a cada tema por nome
        dims: [],         // cgt_dimensoes
        convenios: [],    // cgt_convenios
        pubs: [],         // cgt_producao_cientifica
        benef: [],        // cgt_beneficiarios
        ies: [],          // cgt_diagnostico (um doc por IES)
        riscos: [],       // cgt_riscos
        // Os dois primeiros passos do roteiro: o Termo de Outorga da Rede, de
        // onde corre o prazo do 25.3, e a ata da primeira reuniao do Comite
        // Gestor, que e' a unica comprovacao do inicio das atividades.
        termos: [],       // cgt_termos
        reunioes: [],     // cgt_reunioes
        // Uma entrada por colecao que as 7 dimensoes esperam, para a secao de
        // pendencias. Guarda os DOCUMENTOS, e nao um booleano: a mesma colecao
        // `curriculo_internacional` serve a D3 e a D4, separada pelo campo
        // `registro` — sem os documentos nao da' para perguntar por uma sem
        // responder pela outra.
        dimDocs: {},
        // Modulos consultados so para saber se ja tem registro (checklist).
        // Sem `curriculo`: os dois itens do checklist que o liam passaram a
        // olhar o campo `registro` em `dimDocs`, porque a colecao e' polimorfica
        // e um booleano sobre ela nao distingue disciplina de evento.
        tem: { mobilidade: false, comunicacao: false, comiteGestor: false },
    };

    /* ============================================================
     * Helpers
     * ============================================================ */

    function n0(v) {
        const x = Number(v);
        return Number.isFinite(x) ? x : 0;
    }

    /** Percentual seguro: sem divisao por zero, sem NaN na tela. */
    function pct(a, b) {
        const d = n0(b);
        if (d <= 0) return 0;
        return Math.round((n0(a) * 100) / d);
    }

    function clampPct(v) {
        return Math.max(0, Math.min(100, Math.round(n0(v))));
    }

    function soma(lista, campo) {
        return lista.reduce((s, o) => s + n0(o && o[campo]), 0);
    }

    function faixaCor(p) {
        if (p >= 50) return '#2E7D32';
        if (p >= 25) return '#d97706';
        return '#c0392b';
    }

    /** Valor compacto para o resumo do orcamento (R$ 62,4M / R$ 480 mil). */
    function fmtCurto(v) {
        const x = n0(v);
        if (x >= 1000000) return 'R$ ' + (x / 1000000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + 'M';
        if (x >= 1000)    return 'R$ ' + (x / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' mil';
        return fmtMoeda(x);
    }

    /** 'abr/2026' a partir de '2026-04' ou '2026-04-01'. */
    function fmtMesAno(iso) {
        if (!iso) return null;
        const m = /^(\d{4})-(\d{2})/.exec(String(iso));
        if (!m) return String(iso);
        const mes = Number(m[2]);
        return (MESES[mes - 1] || m[2]) + '/' + m[1];
    }

    function isDark() {
        if (document.documentElement.classList.contains('darkmode')) return true;
        return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    }

    function el(id) {
        return document.getElementById(id);
    }

    function ordenarPor(lista, campo, alt) {
        return lista.slice().sort((a, b) => {
            const va = a && a[campo], vb = b && b[campo];
            const na = Number(va), nb = Number(vb);
            if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) return na - nb;
            const sa = String((a && a[alt]) || ''), sb = String((b && b[alt]) || '');
            return sa.localeCompare(sb, 'pt-BR');
        });
    }

    /* ============================================================
     * Agregacoes — tudo derivado, nada gravado
     * ============================================================ */

    /**
     * Progresso do tema = media do progresso dos seus planos.
     *
     * `null` quando nao ha plano, e nao zero. Zero e' uma MEDICAO — diz "foi
     * medido, e nao andou nada" — e a faixa de cor o pintava de vermelho. Um
     * tema recem-cadastrado, que ainda nao tem plano nenhum, aparecia com 0%
     * em vermelho ao lado de "0 PLANOS": a tela acusava de atraso quem estava
     * no primeiro dia. Ausencia de medicao se escreve com travessao.
     */
    function temaProgresso(t) {
        const planos = Array.isArray(t && t.planos) ? t.planos : [];
        if (!planos.length) return null;
        return clampPct(soma(planos, 'progresso') / planos.length);
    }

    /**
     * Tema com pendencia DECLARADA.
     *
     * `!coordenador` saiu daqui. Coordenador nao e' exigido no cadastro do tema
     * — decisao de quem opera a Rede — e o painel pintava de vermelho, com
     * tarja PEND. e borda, os quatro temas de uma rede recem-aprovada. Alarme
     * que soa no estado normal do sistema para de ser ouvido, e leva junto a
     * credibilidade dos que soam por motivo.
     *
     * Quem nao tem coordenador continua dizendo isso na linha do proprio tema,
     * onde e' fato; e o que fazer primeiro passou a ser o roteiro, aqui em
     * cima, em vez de sete tarjas espalhadas.
     */
    function temaPendente(t) {
        return t.pendencia === true;
    }

    function orcDe(escopo) {
        return ordenarPor(estado.orcamento.filter(o => o && o.escopo === escopo), 'ordem', 'nome');
    }

    /**
     * Linhas que respondem pelo total do programa: as por tema. Se so houver
     * linhas por IES, sao elas — assim as duas tabelas de orcamento e o
     * resumo acima delas nunca discordam do mesmo total.
     */
    function orcBase() {
        const porTema = orcDe('tema');
        return porTema.length ? porTema : orcDe('ies');
    }

    /**
     * Percentual de cada dimensao.
     * Formato esperado (cgt_dimensoes = um doc por indicador): soma dos
     * valores sobre soma das metas. Se o modulo tiver gravado o percentual
     * pronto no documento, ele tem precedencia.
     */
    function dimensoesComPct() {
        const acc = new Map();
        estado.dims.forEach(d => {
            if (!d) return;
            const num = Number(d.dim != null ? d.dim : d.numero);
            if (!Number.isFinite(num) || num < 1 || num > 7) return;
            const cur = acc.get(num) || { v: 0, m: 0, pct: null };
            if (d.pct != null && Number.isFinite(Number(d.pct))) cur.pct = clampPct(d.pct);
            if (d.meta != null) {
                cur.v += n0(d.valor);
                cur.m += n0(d.meta);
            }
            acc.set(num, cur);
        });

        const out = [];
        DIMENSOES.forEach(meta => {
            const a = acc.get(meta.numero);
            if (!a) return;
            const p = a.pct != null ? a.pct : clampPct(pct(a.v, a.m));
            out.push({ numero: meta.numero, nome_curto: meta.nome_curto, pct: p });
        });

        if (!out.length && Array.isArray(estado.ies) && estado.ies.length) {
            DIMENSOES.forEach((meta, idx) => {
                const vals = [];
                estado.ies.forEach(r => {
                    const arr = Array.isArray(r && r.atual) && r.atual.length > idx
                        ? r.atual
                        : (Array.isArray(r && r.base) ? r.base : []);
                    const v = Number(arr[idx]);
                    if (Number.isFinite(v)) vals.push(v);
                });
                if (vals.length) {
                    const media = clampPct(vals.reduce((a, b) => a + b, 0) / vals.length);
                    out.push({ numero: meta.numero, nome_curto: meta.nome_curto, pct: media });
                }
            });
        }

        return out;
    }

    function normalizarRegiao(raw) {
        if (!raw) return '';
        const s = String(raw).trim().toLowerCase().replace(/[\s-]+/g, '_');
        if (s === 'america_norte' || s === 'am_norte' || s === 'norte_america') return 'america_norte';
        if (s === 'america_latina_caribe' || s === 'america_latina' || s === 'america_sul' || s === 'am_latina') return 'america_latina_caribe';
        if (s === 'europa') return 'europa';
        if (s === 'africa') return 'africa';
        if (s === 'asia') return 'asia';
        if (s === 'oceania') return 'oceania';
        if (s === 'brics') return 'brics';
        return s;
    }

    /* Lista oficial de países BRICS (composição vigente com 11 países) */
    const PAISES_BRICS = new Set([
        'brasil', 'brazil', 'bra',
        'russia', 'rússia', 'rus', 'federação russa', 'federacao russa',
        'india', 'índia', 'ind',
        'china', 'chn',
        'africa do sul', 'áfrica do sul', 'zaf', 'south africa',
        'egito', 'egypt', 'egy',
        'etiopia', 'etiópia', 'ethiopia', 'eth',
        'ira', 'irã', 'iran', 'irn',
        'emirados arabes unidos', 'emirados árabes unidos', 'are', 'united arab emirates', 'eau', 'uae',
        'arabia saudita', 'arábia saudita', 'sau', 'saudi arabia',
        'indonesia', 'indonésia', 'idn'
    ]);

    function isPaisBrics(pais, doc) {
        if (!pais && !doc) return false;
        if (doc && (doc.brics === true || doc.brics === 1 || doc._brics === true)) return true;
        const norm = String(pais || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
        return PAISES_BRICS.has(norm);
    }

    /** Tabela de convenios por regiao, montada a partir dos documentos. */
    function conveniosPorRegiao() {
        const mapa = new Map();
        REGIOES.filter(r => r.key !== 'brics').forEach(r => {
            mapa.set(r.key, { key: r.key, label: r.label, convenios: 0, paises: new Set(), beneficiarios: 0 });
        });

        const bricsRow = { key: 'brics', label: 'BRICS', convenios: 0, paises: new Set(), beneficiarios: 0 };
        const paisesGerais = new Set();

        estado.convenios.forEach(c => {
            if (!c) return;
            const pais = String(c.pais || '').trim();
            const benef = n0(c.beneficiarios);

            if (pais) {
                paisesGerais.add(pais);
            }

            // Contagem transversal para BRICS
            if (isPaisBrics(pais, c)) {
                bricsRow.convenios += 1;
                bricsRow.beneficiarios += benef;
                if (pais) bricsRow.paises.add(pais);
            }

            // Região geográfica
            const regiaoBruta = c.regiao_geografica || c.regiao || c.regiao_geografica_parceiro || '';
            const key = normalizarRegiao(regiaoBruta);
            let alvo = mapa.get(key);
            if (!alvo) {
                alvo = mapa.get(REGIAO_OUTRA.key);
                if (!alvo) {
                    alvo = { key: REGIAO_OUTRA.key, label: REGIAO_OUTRA.label, convenios: 0, paises: new Set(), beneficiarios: 0 };
                    mapa.set(REGIAO_OUTRA.key, alvo);
                }
            }
            alvo.convenios += 1;
            alvo.beneficiarios += benef;
            if (pais) { alvo.paises.add(pais); }
        });

        const linhasGeograficas = Array.from(mapa.values())
            .filter(r => r.key !== REGIAO_OUTRA.key || r.convenios > 0)
            .map(r => ({ key: r.key, label: r.label, convenios: r.convenios, paises: r.paises.size, beneficiarios: r.beneficiarios }))
            .sort((a, b) => (b.convenios - a.convenios) || a.label.localeCompare(b.label, 'pt-BR'));

        const linhaBrics = {
            key: 'brics',
            label: 'BRICS',
            convenios: bricsRow.convenios,
            paises: bricsRow.paises.size,
            beneficiarios: bricsRow.beneficiarios,
            isSeparada: true
        };

        const totalRegioesGeograficas = linhasGeograficas.length;
        const cobertasGeograficas = linhasGeograficas.filter(r => r.convenios > 0).length;

        return {
            linhas: linhasGeograficas,
            linhaBrics,
            totais: {
                convenios: estado.convenios.length,
                paises: paisesGerais.size,
                beneficiarios: soma(estado.convenios, 'beneficiarios'),
                cobertas: cobertasGeograficas,
                regioes: totalRegioesGeograficas,
            },
        };
    }

    function resumoProducao() {
        if (estado.resumoPubs) return estado.resumoPubs;
        const pubs = estado.pubs;
        const tipos = {};
        TIPOS_PROD.forEach(t => { tipos[t.key] = 0; });
        pubs.forEach(p => {
            const k = String((p && p.tipo) || '');
            if (Object.prototype.hasOwnProperty.call(tipos, k)) tipos[k] += 1;
        });
        return {
            detectadas: pubs.length,
            validadas: pubs.filter(p => p && p.status === 'validado').length,
            coautoria_intl: pubs.filter(p => p && (p.coautoria === 'internacional' || p.coautoria === true || p.coautoria_internacional === true)).length,
            citam_capes: pubs.filter(p => p && (p.cita_capes === 'cita' || p.cita_capes === true)).length,
            sem_citacao: pubs.filter(p => p && (p.cita_capes === 'nao_cita' || p.cita_capes === false)).length,
            tipos,
        };
    }

    function totaisBeneficiarios() {
        const b = estado.benef;
        const porVinculo = v => b.filter(x => x && x.vinculo === v).length;
        return {
            total: b.length,
            docentes: porVinculo('docente'),
            discentes: porVinculo('discente'),
            tecnicos: porVinculo('tecnico'),
            externos: porVinculo('externo'),
            sem_orcid: b.filter(x => x && !x.orcid).length,
            sem_lattes: b.filter(x => x && !x.lattes).length,
        };
    }

    function todosPpgs() {
        const out = [];
        estado.ies.forEach(i => { if (Array.isArray(i && i.ppgs)) out.push.apply(out, i.ppgs); });
        return out;
    }

    /* ============================================================
     * Render: cabecalho
     *
     * A faixa de KPIs que vinha aqui saiu: quatro dos seis numeros eram o
     * censo da rede — IES, PPGs, temas, beneficiarios —, definidos no
     * provisionamento e parados por quatro anos, e os outros dois ja' sao o
     * assunto de secoes inteiras abaixo. Painel de acompanhamento responde
     * como vamos indo, nao quem somos. `totalPpgs` foi junto: so' a faixa
     * chamava.
     * ============================================================ */

    function dataMaisRecente() {
        let max = '';
        const listas = [
            estado.dims, estado.temas, estado.planos, estado.orcamento,
            estado.convenios, estado.pubs, estado.benef, estado.ies,
            estado.riscos, estado.termos, estado.reunioes,
        ];
        listas.forEach(lista => {
            (lista || []).forEach(item => {
                const raw = item && (item.atualizado_em || item.criado_em);
                if (!raw) return;
                const d = String(raw).slice(0, 10);
                if (/^\d{4}-\d{2}-\d{2}$/.test(d) && d > max) max = d;
            });
        });
        if (max) return max;
        const hoje = new Date();
        const yyyy = hoje.getFullYear();
        const mm = String(hoje.getMonth() + 1).padStart(2, '0');
        const dd = String(hoje.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}`;
    }

    function renderHeader() {
        let wrap = el('pn-topbar-info');
        if (!wrap) {
            const acoes = document.querySelector('.cgt-topbar-acoes');
            if (acoes) {
                wrap = document.createElement('div');
                wrap.id = 'pn-topbar-info';
                wrap.className = 'pn-topbar-info';
                wrap.innerHTML = ''
                    + '<div class="pn-topbar-meta">'
                      + '<strong id="pn-periodo">—</strong>'
                      + '<span id="pn-atualizado"></span>'
                    + '</div>'
                    + '<button type="button" class="pn-btn-pdf pn-btn-rot" id="pn-btn-rot" hidden'
                      + ' aria-haspopup="dialog" aria-controls="pn-roteiro">'
                      + '<i class="fi fi-rr-list-check" style="font-size:11px;" aria-hidden="true"></i>'
                      + ' <span id="pn-btn-rot-txt">Implantação</span>'
                    + '</button>'
                    + '<button type="button" class="pn-btn-pdf" id="pn-btn-pdf">'
                      + '<i class="fi fi-rr-download" style="font-size:11px;" aria-hidden="true"></i> Exportar PDF'
                    + '</button>'
                    + '<span class="nav-sep" style="height:22px;margin:0 4px;"></span>';
                acoes.insertBefore(wrap, acoes.firstChild);
                bindPdf();
                const rot = el('pn-btn-rot');
                if (rot) rot.addEventListener('click', abrirRoteiro);
            }
        }

        bindPdf();
        const perNodes = document.querySelectorAll('#pn-periodo, .pn-periodo-txt');
        const atuNodes = document.querySelectorAll('#pn-atualizado, .pn-atualizado-txt');
        const pdfPer = el('pn-pdf-periodo');
        const pdfAtu = el('pn-pdf-atualizado');
        const c = estado.config;

        const ini = fmtMesAno(c && c.periodo_inicio) || 'jun/2026';
        const fim = fmtMesAno(c && c.periodo_fim) || 'mai/2031';
        const textoPeriodo = ini && fim ? ini + ' — ' + fim : (ini || fim || 'jun/2026 — mai/2031');

        const dataRef = (c && c.atualizado_em)
            || (estado.carregado ? dataMaisRecente() : null);
        const textoAtualizado = 'Atualizado em ' + (dataRef ? fmtData(dataRef) : '2026');

        perNodes.forEach(n => { n.textContent = textoPeriodo; });
        atuNodes.forEach(n => { n.textContent = textoAtualizado; });
        if (pdfPer) pdfPer.textContent = textoPeriodo;
        if (pdfAtu) pdfAtu.textContent = textoAtualizado;
    }

    /* ============================================================
     * Render: Area 1A — Radar de maturidade
     * ============================================================ */

    function limparRadar() {
        const svg = el('pn-radar-svg');
        if (svg) svg.innerHTML = '';
        const d7bar = el('pn-d7-bar');
        if (d7bar) d7bar.style.display = 'none';
        const footer = document.querySelector('.pn-radar-footer');
        if (footer) footer.style.display = 'none';
        const container = el('pn-radar-container');
        if (container) container.style.display = 'none';
    }

    function renderRadar() {
        const svg = el('pn-radar-svg');
        const host = el('pn-radar-estado');
        if (!svg) return;

        if (!estado.carregado) {
            limparRadar();
            carregando(host, 'Carregando dimensões…');
            return;
        }

        const dims = dimensoesComPct();
        if (!dims.length) {
            limparRadar();
            vazio(host, 'dimensoes');
            return;
        }
        if (host) host.innerHTML = '';
        const container = el('pn-radar-container');
        if (container) container.style.display = '';

        const radarDims = dims.filter(d => d.numero <= 6);
        const d7 = dims.find(d => d.numero === 7);

        const cx = 200, cy = 195, R = 140;
        const N = radarDims.length;

        const dark = isDark();
        const ringColor  = cor(dark ? '#555'    : '#c8c8c6');
        const mutedColor = cor(dark ? '#999'    : '#888');
        const fillColor  = cor(dark ? '#5DCAA5' : '#2E7D32');
        const bgStroke   = cor(dark ? '#1a1a1a' : '#fafafa');

        let html = '';
        let eixos = [];

        if (N > 0) {
            const step = (Math.PI * 2) / N;

            eixos = radarDims.map((d, i) => {
                const ang = -Math.PI / 2 + i * step;
                const r = R * d.pct / 100;
                return {
                    numero: d.numero, nome_curto: d.nome_curto, pct: d.pct, ang,
                    ex: cx + R * Math.cos(ang),
                    ey: cy + R * Math.sin(ang),
                    px: cx + r * Math.cos(ang),
                    py: cy + r * Math.sin(ang),
                    lx: cx + (R + 24) * Math.cos(ang),
                    ly: cy + (R + 24) * Math.sin(ang),
                };
            });

            [25, 50, 75, 100].forEach(k => {
                const r = R * k / 100;
                const pts = Array.from({ length: N }, (_, i) => {
                    const a = -Math.PI / 2 + i * step;
                    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
                }).join(' ');
                html += `<polygon points="${pts}" fill="none" stroke="${ringColor}" stroke-width="${k === 50 ? 1.2 : 0.8}" />`;
                if (k < 100) {
                    const lx = cx + r * Math.cos(-Math.PI / 2) + 4;
                    const ly = cy + r * Math.sin(-Math.PI / 2) - 3;
                    html += `<text x="${lx}" y="${ly}" class="pn-radar-scale-lbl" fill="${mutedColor}" text-anchor="start">${k}%</text>`;
                }
            });

            eixos.forEach(e => {
                html += `<line x1="${cx}" y1="${cy}" x2="${e.ex}" y2="${e.ey}" stroke="${ringColor}" stroke-width="0.8" />`;
            });

            const polyPts = eixos.map(e => `${e.px.toFixed(1)},${e.py.toFixed(1)}`).join(' ');
            html += `<polygon points="${polyPts}" fill="${fillColor}" fill-opacity="${dark ? 0.15 : 0.12}" stroke="${fillColor}" stroke-width="1.5" stroke-opacity="0.6" />`;

            eixos.forEach(e => {
                const anchor = Math.abs(Math.cos(e.ang)) < 0.15 ? 'middle'
                    : Math.cos(e.ang) > 0 ? 'start' : 'end';
                const dy = Math.sin(e.ang) < -0.3 ? -4 : Math.sin(e.ang) > 0.3 ? 14 : 4;
                html += `<text x="${e.lx.toFixed(1)}" y="${(e.ly + dy).toFixed(1)}" text-anchor="${anchor}" class="pn-radar-lbl">${esc(e.nome_curto)}</text>`;
                html += `<text x="${e.lx.toFixed(1)}" y="${(e.ly + dy + 14).toFixed(1)}" text-anchor="${anchor}" class="pn-radar-lbl-pct" fill="${cor(faixaCor(e.pct))}">${e.pct}%</text>`;
            });

            eixos.forEach((e, i) => {
                html += `<g class="pn-radar-hit" data-idx="${i}">`;
                html += `<circle cx="${e.px.toFixed(1)}" cy="${e.py.toFixed(1)}" r="3.5" fill="${cor(faixaCor(e.pct))}" stroke="${bgStroke}" stroke-width="1.5" />`;
                html += `<circle cx="${e.px.toFixed(1)}" cy="${e.py.toFixed(1)}" r="14" fill="transparent" />`;
                html += `</g>`;
            });
        }

        svg.innerHTML = html;

        // D7 fica fora do radar (barra horizontal)
        const d7bar  = el('pn-d7-bar');
        const d7fill = el('pn-d7-fill');
        const d7val  = el('pn-d7-val');
        const d7nome = el('pn-d7-nome');
        if (d7 && d7bar) {
            d7bar.style.display = '';
            if (d7nome) d7nome.textContent = d7.nome_curto;
            if (d7fill) {
                d7fill.style.width = d7.pct + '%';
                d7fill.style.background = cor(faixaCor(d7.pct));
            }
            if (d7val) {
                d7val.textContent = d7.pct + '%';
                d7val.style.color = cor(faixaCor(d7.pct));
            }
        } else if (d7bar) {
            // Sem indicador medido na D7, a barra sumia — e sobravam seis
            // dimensões desenhadas num modelo que tem sete. Quem olha conclui
            // que o Anexo III mede seis, que é uma conclusão errada tirada de
            // um vazio. Fica a barra em zero, dizendo que a nota é que falta.
            d7bar.style.display = '';
            if (d7nome) d7nome.textContent = 'Setor não acadêmico';
            if (d7fill) {
                d7fill.style.width = '0%';
                d7fill.style.background = 'transparent';
            }
            if (d7val) {
                d7val.textContent = 'sem nota';
                d7val.style.color = 'var(--color-text-muted, #9e9e9e)';
            }
        }

        const media = clampPct(dims.reduce((s, d) => s + d.pct, 0) / dims.length);
        const mediaEl = el('pn-radar-media');
        if (mediaEl) {
            mediaEl.innerHTML = `Média das dimensões: <strong style="color:${cor(faixaCor(media))}">${media}%</strong>`;
        }
        const footer = document.querySelector('.pn-radar-footer');
        if (footer) footer.style.display = '';

        // Tooltip dos vertices
        const tooltip  = el('pn-radar-tooltip');
        const ttLabel  = el('pn-tt-label');
        const ttVal    = el('pn-tt-val');
        const ttFill   = el('pn-tt-fill');
        if (tooltip && container && ttLabel && ttVal && ttFill) {
            svg.querySelectorAll('.pn-radar-hit').forEach(g => {
                const e = eixos[+g.dataset.idx];
                if (!e) return;
                g.addEventListener('mouseenter', () => {
                    ttLabel.textContent = e.nome_curto;
                    ttVal.textContent = e.pct + '%';
                    ttVal.style.color = cor(faixaCor(e.pct));
                    ttFill.style.width = e.pct + '%';
                    ttFill.style.background = cor(faixaCor(e.pct));
                    const rect = container.getBoundingClientRect();
                    const svgEl = svg.getBoundingClientRect();
                    const scaleX = svgEl.width / 400;
                    const scaleY = svgEl.height / 390;
                    tooltip.style.left = ((e.px * scaleX) + (svgEl.left - rect.left)) + 'px';
                    tooltip.style.top  = ((e.py * scaleY) + (svgEl.top - rect.top)) + 'px';
                    tooltip.style.opacity = '1';
                });
                g.addEventListener('mouseleave', () => { tooltip.style.opacity = '0'; });
            });
        }
    }

    /* ============================================================
     * Render: Area 1B — Temas
     * ============================================================ */

    function cardTema(t) {
        const ods = Array.isArray(t.ods) ? t.ods : [];
        const odsChips = ods.slice(0, 2).map(n => NOME_ODS[n]
            ? `<span class="pn-ods" title="${esc(NOME_ODS[n])}">ODS ${esc(n)}</span>`
            : `<span class="pn-ods">ODS ${esc(n)}</span>`).join('');
        const odsExtra = ods.length > 2 ? `<span class="pn-ods pn-ods--more">+${ods.length - 2}</span>` : '';

        const progresso = temaProgresso(t);
        const pendencia = temaPendente(t);
        const nPlanos = Array.isArray(t.planos) ? t.planos.length : 0;
        // Sem plano nao ha percentual, e o travessao sai em tinta neutra: cor
        // de faixa sobre uma medicao que nao existe e' alarme inventado.
        const badge = pendencia
            ? '<span class="pn-tema-pend">PEND.</span>'
            : (progresso === null
                ? '<span class="pn-tema-pct pn-tema-pct--sem">—</span>'
                : `<span class="pn-tema-pct" style="color:${cor(faixaCor(progresso))}">${progresso}%</span>`);
        const numero = Number.isFinite(Number(t.numero)) ? String(Number(t.numero)).padStart(2, '0') : '—';

        // A COR DA BARRA, QUE FALTAVA — e a falta LANCAVA.
        //
        // A linha da barra interpolava `${c}`, e nao ha `c` nenhum neste
        // escopo: os dois `const c` do arquivo sao locais de outras funcoes
        // (`estado.config` e a cor de `barraExec`). Template literal avalia a
        // expressao sempre, entao `cardTema` lancava ReferenceError no
        // PRIMEIRO tema e derrubava `renderTemas` junto — a secao de temas do
        // painel so' aparecia em rede que nao tivesse tema nenhum.
        //
        // Mesma tinta do percentual ao lado, pela mesma conta. Sem medicao a
        // barra fica na cor da borda, pelo motivo que o comentario do badge
        // ja' da' para o travessao: faixa colorida sobre o que nao foi medido
        // e' alarme inventado.
        const barraCor = progresso === null
            ? 'var(--color-border, #e0e0e0)'
            : cor(faixaCor(progresso));

        return `
            <article class="pn-tema${pendencia ? ' pn-tema--pend' : ''}">
                <div class="pn-tema-head">
                    <span class="pn-tema-num">TEMA ${esc(numero)}</span>
                    ${badge}
                </div>
                <div class="pn-tema-nome">${esc(t.nome)}</div>
                <div class="pn-tema-bar"><span style="width:${progresso || 0}%;background:${barraCor}"></span></div>
                <div class="pn-tema-rodape">
                    <div class="pn-tema-ods">${odsChips}${odsExtra}</div>
                    <span class="pn-tema-planos">${nPlanos} ${nPlanos === 1 ? 'plano' : 'planos'}</span>
                </div>
            </article>
        `;
    }

    function renderTemas() {
        const wrap = el('pn-temas');
        if (!wrap) return;
        if (!estado.carregado) { carregando(wrap, 'Carregando temas…'); return; }
        if (!estado.temas.length) {
            vazio(wrap, 'temas');
            return;
        }
        wrap.innerHTML = estado.temas.map(cardTema).join('');
    }

    /* ============================================================
     * Render: Area 2A — Convenios por regiao
     * ============================================================ */

    function renderConvenios() {
        const wrap = el('pn-convenios');
        if (!wrap) return;
        if (!estado.carregado) { carregando(wrap, 'Carregando convênios…'); return; }
        if (!estado.convenios.length) {
            vazio(wrap, 'convenios');
            return;
        }

        const { linhas, linhaBrics, totais } = conveniosPorRegiao();

        const formatLinha = (r, extraClass = '') => {
            const vazia = r.convenios === 0;
            const val = v => (vazia ? '—' : String(v));
            return `
                <tr class="pn-lin${vazia ? ' pn-lin-vazia' : ''}${extraClass}">
                    <td class="pn-lin-regiao">${esc(r.label)}</td>
                    <td class="pn-lin-num">${esc(val(r.convenios))}</td>
                    <td class="pn-lin-num">${esc(val(r.paises))}</td>
                    <td class="pn-lin-num">${esc(val(r.beneficiarios))}</td>
                </tr>
            `;
        };

        const htmlGeograficas = linhas.map(r => formatLinha(r)).join('');
        const htmlBrics = linhaBrics ? formatLinha(linhaBrics, ' pn-lin-brics') : '';

        wrap.innerHTML = `
            <table class="pn-tabela">
                <thead>
                    <tr>
                        <th>Região</th>
                        <th>Conv.</th>
                        <th>Países</th>
                        <th>Benef.</th>
                    </tr>
                </thead>
                <tbody>
                    ${htmlGeograficas}
                    <tr class="pn-lin-total">
                        <td>Total</td>
                        <td>${totais.convenios}</td>
                        <td>${totais.paises}</td>
                        <td>${totais.beneficiarios}</td>
                    </tr>
                    ${htmlBrics}
                </tbody>
            </table>
            <p class="pn-tabela-foot">${totais.cobertas} de ${totais.regioes} regiões cobertas · contagem BRICS transversal (países contam também na sua região)</p>
        `;
    }

    /* ============================================================
     * Render: Area 2B — Producao cientifica
     * ============================================================ */

    function fmtMilhar(n) {
        if (n === null || n === undefined || isNaN(n)) return '0';
        return Number(n).toLocaleString('pt-BR');
    }

    function renderProducao() {
        const wrap = el('pn-producao');
        if (!wrap) return;
        if (!estado.carregado) { carregando(wrap, 'Carregando produção…'); return; }
        if (!estado.pubs.length) {
            vazio(wrap, 'producao_cientifica');
            return;
        }

        const p = resumoProducao();
        const pctVal = pct(p.validadas, p.detectadas);
        const pctCoa = pct(p.coautoria_intl, p.detectadas);
        const totalTipos = TIPOS_PROD.reduce((s, t) => s + p.tipos[t.key], 0);

        const segs = TIPOS_PROD.map(t => {
            const n = p.tipos[t.key];
            if (!n) return '';
            return `<span class="pn-bar-seg" style="flex:${n};background:${cor(t.cor)}" title="${esc(t.label)}: ${fmtMilhar(n)}"></span>`;
        }).join('');

        const leg = TIPOS_PROD.map(t =>
            `<span class="pn-leg-item"><i style="background:${cor(t.cor)}"></i>${esc(t.label)} <strong>${fmtMilhar(p.tipos[t.key])}</strong></span>`
        ).join('');

        wrap.innerHTML = `
            <div class="pn-prod-kpis">
                <div class="pn-mini">
                    <div class="pn-mini-label">Publicações detectadas</div>
                    <div class="pn-mini-val">${fmtMilhar(p.detectadas)}</div>
                </div>
                <div class="pn-mini">
                    <div class="pn-mini-label">Validadas</div>
                    <div class="pn-mini-val">${fmtMilhar(p.validadas)} <span class="pn-mini-sub">(${pctVal}%)</span></div>
                </div>
                <div class="pn-mini">
                    <div class="pn-mini-label">Coautoria internacional</div>
                    <div class="pn-mini-val">${fmtMilhar(p.coautoria_intl)} <span class="pn-mini-sub">(${pctCoa}%)</span></div>
                </div>
                <div class="pn-mini">
                    <div class="pn-mini-label">Citam a CAPES</div>
                    <div class="pn-mini-val">${fmtMilhar(p.citam_capes)} <span class="pn-mini-sub pn-mini-sub--danger">· ${fmtMilhar(p.sem_citacao)} sem</span></div>
                </div>
            </div>
            <div class="pn-prod-barra">
                <div class="pn-prod-barra-head">
                    <span>Publicações por tipo</span>
                    <span class="pn-prod-barra-total">${fmtMilhar(totalTipos)} total</span>
                </div>
                <div class="pn-bar">${segs}</div>
                <div class="pn-leg">${leg}</div>
            </div>
        `;
    }

    /* ============================================================
     * Render: Area 2.5 — Dashboard Executivo de Orcamento
     * ============================================================ */

    const RUBRICA_INFO = {
        bolsas:              { nome: 'Bolsas',                 cor: '#1E88E5' },
        missoes_trabalho:    { nome: 'Missões de trabalho',    cor: '#2E7D32' },
        manutencao_projetos: { nome: 'Manutenção de projetos', cor: '#8D6E63' },
        acoes_institucionais:{ nome: 'Ações institucionais',   cor: '#C8A951' },
    };

    function infoRubrica(r) {
        const k = String(r || '').trim();
        if (RUBRICA_INFO[k]) return RUBRICA_INFO[k];
        return {
            nome: k ? k.replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase()) : 'Outras',
            cor: '#607D8B',
        };
    }

    function renderOrcamento() {
        const resumo = el('pn-orc-resumo');
        const grid   = el('pn-orc-grid');

        if (!estado.carregado) {
            carregando(resumo, 'Carregando orçamento…');
            if (grid) grid.style.display = 'none';
            return;
        }

        if (!estado.orcamento.length) {
            vazio(resumo, 'orcamento', 'uma linha por tema (escopo, nome, aprovado, executado)');
            if (grid) {
                grid.style.display = 'none';
                grid.innerHTML = '';
            }
            return;
        }
        if (grid) grid.style.display = '';

        const base = orcBase();
        const totalAprovado  = soma(base, 'aprovado');
        const totalExecutado = soma(base, 'executado');
        const totalSaldo     = totalAprovado - totalExecutado;
        const pctExec = pct(totalExecutado, totalAprovado);
        const corExec = cor(pctExec >= 50 ? '#2E7D32' : pctExec >= 25 ? '#d97706' : '#c0392b');

        if (resumo) {
            resumo.innerHTML = `
                <div class="pn-orc-resumo-head">
                    <span>Orçamento aprovado</span>
                    <strong>${esc(fmtMoeda(totalAprovado))}</strong>
                </div>
                <div class="pn-orc-resumo-bar">
                    <div class="pn-orc-resumo-fill" style="width:${clampPct(pctExec)}%;background:${corExec}"></div>
                </div>
                <div class="pn-orc-resumo-labels">
                    <span>Executado: <strong>${esc(fmtMoeda(totalExecutado))}</strong> (${pctExec}%)</span>
                    <span>Disponível: <strong>${esc(fmtMoeda(totalSaldo))}</strong></span>
                </div>
            `;
        }

        if (!grid) return;

        // 1. Agregação por Rubrica
        const mapRub = new Map();
        base.forEach(o => {
            const r = String(o.rubrica || 'outros').trim();
            const cur = mapRub.get(r) || { key: r, aprovado: 0, executado: 0 };
            cur.aprovado  += n0(o.aprovado);
            cur.executado += n0(o.executado);
            mapRub.set(r, cur);
        });
        const rubricas = Array.from(mapRub.values()).sort((a, b) => b.aprovado - a.aprovado);

        const barraRubricas = rubricas.map(r => {
            const p = totalAprovado > 0 ? (r.aprovado / totalAprovado) * 100 : 0;
            const info = infoRubrica(r.key);
            if (p <= 0) return '';
            return `<span class="pn-orc-seg" style="width:${p.toFixed(2)}%;background:${info.cor}" title="${esc(info.nome)}: ${esc(fmtMoeda(r.aprovado))} (${Math.round(p)}%)"></span>`;
        }).join('');

        const listaRubricas = rubricas.map(r => {
            const p = pct(r.aprovado, totalAprovado);
            const info = infoRubrica(r.key);
            return `
                <div class="pn-orc-kv-row">
                    <span class="pn-orc-kv-lbl">
                        <i class="pn-orc-dot" style="background:${info.cor}"></i>
                        ${esc(info.nome)}
                    </span>
                    <span class="pn-orc-kv-val">
                        <strong>${esc(fmtCurto(r.aprovado))}</strong>
                        <small>${p}%</small>
                    </span>
                </div>
            `;
        }).join('');

        // 2. Agregação por Exercício (Ano)
        const mapAno = new Map();
        base.forEach(o => {
            const ano = Number(o.exercicio || o.ano);
            const k = Number.isFinite(ano) && ano > 0 ? String(ano) : 'Sem ano';
            const cur = mapAno.get(k) || { ano: k, aprovado: 0, executado: 0 };
            cur.aprovado  += n0(o.aprovado);
            cur.executado += n0(o.executado);
            mapAno.set(k, cur);
        });
        const anos = Array.from(mapAno.values()).sort((a, b) => String(a.ano).localeCompare(String(b.ano)));
        const maiorAno = Math.max(1, ...anos.map(a => a.aprovado));

        const listaAnos = anos.map(a => {
            const larg = clampPct((a.aprovado / maiorAno) * 100);
            const pTotal = pct(a.aprovado, totalAprovado);
            return `
                <div class="pn-orc-ano-row">
                    <span class="pn-orc-ano-lbl">${esc(a.ano)}</span>
                    <div class="pn-orc-ano-bar-wrap">
                        <div class="pn-orc-ano-bar" style="width:${larg}%"></div>
                    </div>
                    <span class="pn-orc-ano-val">
                        <strong>${esc(fmtCurto(a.aprovado))}</strong>
                        <small>${pTotal}%</small>
                    </span>
                </div>
            `;
        }).join('');

        // 3. Agregação Consolidada por Tema (1 linha expansível por Tema)
        const coordPorTema = new Map();
        (estado.temas || []).forEach(t => {
            if (t && t.nome && t.coordenador) coordPorTema.set(String(t.nome).trim(), String(t.coordenador).trim());
        });

        const mapTema = new Map();
        orcDe('tema').forEach(o => {
            const nome = String(o.tema || o.nome || 'Sem tema').trim();
            const cur = mapTema.get(nome) || {
                nome,
                coordenador: o.coordenador || coordPorTema.get(nome) || '',
                aprovado: 0,
                executado: 0,
                porAno: new Map(),
                porRub: new Map(),
            };
            const ap = n0(o.aprovado);
            const ex = n0(o.executado);
            cur.aprovado  += ap;
            cur.executado += ex;
            if (!cur.coordenador && o.coordenador) cur.coordenador = o.coordenador;

            const ano = Number(o.exercicio || o.ano);
            if (Number.isFinite(ano) && ano > 0) {
                cur.porAno.set(ano, (cur.porAno.get(ano) || 0) + ap);
            }
            const r = String(o.rubrica || 'outros').trim();
            cur.porRub.set(r, (cur.porRub.get(r) || 0) + ap);
            mapTema.set(nome, cur);
        });

        const temasConsolidados = Array.from(mapTema.values()).sort((a, b) => b.aprovado - a.aprovado);

        const cardsTemas = temasConsolidados.map(t => {
            const partPct = pct(t.aprovado, totalAprovado);
            const execPct = pct(t.executado, t.aprovado);
            const saldo   = t.aprovado - t.executado;

            const fatiasRub = Array.from(t.porRub.entries())
                .sort((a, b) => b[1] - a[1])
                .map(([rKey, val]) => {
                    const p = t.aprovado > 0 ? (val / t.aprovado) * 100 : 0;
                    const info = infoRubrica(rKey);
                    return p > 0
                        ? `<span class="pn-orc-seg" style="width:${p.toFixed(2)}%;background:${info.cor}" title="${esc(info.nome)}: ${esc(fmtMoeda(val))}"></span>`
                        : '';
                }).join('');

            const chipsAnos = Array.from(t.porAno.entries())
                .sort((a, b) => a[0] - b[0])
                .map(([ano, val]) => `
                    <div class="pn-orc-det-chip">
                        <span class="pn-orc-det-k">${esc(String(ano))}</span>
                        <strong class="pn-orc-det-v">${esc(fmtMoeda(val))}</strong>
                    </div>
                `).join('');

            const chipsRub = Array.from(t.porRub.entries())
                .sort((a, b) => b[1] - a[1])
                .map(([rKey, val]) => {
                    const info = infoRubrica(rKey);
                    return `
                        <div class="pn-orc-det-chip">
                            <span class="pn-orc-det-k"><i class="pn-orc-dot" style="background:${info.cor}"></i>${esc(info.nome)}</span>
                            <strong class="pn-orc-det-v">${esc(fmtMoeda(val))}</strong>
                        </div>
                    `;
                }).join('');

            return `
                <details class="pn-orc-tema-card">
                    <summary class="pn-orc-tema-sum">
                        <div class="pn-orc-tema-esq">
                            <div class="pn-orc-tema-tit">${esc(t.nome)}</div>
                            <div class="pn-orc-tema-sub">
                                ${t.coordenador ? `Coord.: ${esc(t.coordenador)} · ` : ''}Executado: ${esc(fmtCurto(t.executado))} (${execPct}%)
                            </div>
                        </div>
                        <div class="pn-orc-tema-meio" title="Composição por rubrica">
                            <div class="pn-orc-stack-bar">${fatiasRub}</div>
                        </div>
                        <div class="pn-orc-tema-dir">
                            <strong class="pn-orc-tema-val">${esc(fmtMoeda(t.aprovado))}</strong>
                            <span class="pn-orc-tema-saldo">Saldo: ${esc(fmtCurto(saldo))}</span>
                        </div>
                        <i class="fi fi-rr-angle-small-down pn-orc-tema-chevron" aria-hidden="true"></i>
                    </summary>
                    <div class="pn-orc-tema-body">
                        <div class="pn-orc-det-grupo">
                            <div class="pn-orc-det-titulo">Teto por exercício (remanejamento entre anos vedado)</div>
                            <div class="pn-orc-det-grid">${chipsAnos}</div>
                        </div>
                        <div class="pn-orc-det-grupo">
                            <div class="pn-orc-det-titulo">Distribuição por rubrica no tema</div>
                            <div class="pn-orc-det-grid">${chipsRub}</div>
                        </div>
                    </div>
                </details>
            `;
        }).join('');

        grid.innerHTML = `
            <div class="pn-orc-dupla">
                <div class="pn-orc-painel-box">
                    <h3 class="pn-orc-subtitulo">Por rubrica de despesa</h3>
                    <div class="pn-orc-stack-bar pn-orc-stack-bar--lg">${barraRubricas}</div>
                    <div class="pn-orc-kv-list">${listaRubricas}</div>
                </div>
                <div class="pn-orc-painel-box">
                    <h3 class="pn-orc-subtitulo">Teto anual por exercício</h3>
                    <div class="pn-orc-ano-list">${listaAnos}</div>
                </div>
            </div>
        `;

        const temasHost = el('pn-orc-temas-host');
        if (temasConsolidados.length) {
            const htmlTemas = `
                <div class="pn-orc-temas-bloco">
                    <div class="pn-orc-temas-lista" style="display:flex;flex-direction:column;gap:12px;">${cardsTemas}</div>
                </div>
            `;
            if (temasHost) {
                temasHost.innerHTML = htmlTemas;
            } else {
                grid.insertAdjacentHTML('beforeend', htmlTemas);
            }
        }
    }

    /* ============================================================
     * Render: Area 3 — Beneficiarios
     * ============================================================ */

    function renderBeneficiarios() {
        const wrap = el('pn-beneficiarios');
        const titulo = el('pn-benef-titulo');
        if (!wrap) return;

        if (!estado.carregado) {
            if (titulo) titulo.textContent = 'Beneficiários ativos';
            carregando(wrap, 'Carregando beneficiários…');
            return;
        }

        const t = totaisBeneficiarios();
        if (titulo) titulo.textContent = `Beneficiários ativos (${t.total})`;

        if (!t.total) {
            vazio(wrap, 'beneficiarios');
            return;
        }

        const previa = ordenarPor(estado.benef, 'ordem', 'nome').slice(0, BENEF_PREVIA);
        const restante = t.total - previa.length;

        const linhas = previa.map(b => {
            const v = VINCULOS[b.vinculo] || VINCULOS.externo;
            const falta = !b.orcid || !b.lattes;
            const bolsa = b.bolsa
                ? `<span class="pn-chip pn-chip--bolsa">${esc(b.bolsa)}</span>`
                : `<span class="pn-tbl-none">—</span>`;
            return `
                <tr class="pn-b-row${falta ? ' pn-b-row--pend' : ''}">
                    <td class="pn-b-nome">${esc(b.nome)}</td>
                    <td><span class="pn-chip ${v.cls}">${esc(v.label)}</span></td>
                    <td>${esc(b.ies)}</td>
                    <td class="pn-b-proj" title="${esc(b.projeto)}">${esc(b.projeto || '—')}</td>
                    <td class="pn-b-flag">${b.orcid  ? '<span class="pn-ok"><i class="fi fi-rr-check" aria-hidden="true"></i></span>' : '<span class="pn-err"><i class="fi fi-rr-cross-small" aria-hidden="true"></i></span>'}</td>
                    <td class="pn-b-flag">${b.lattes ? '<span class="pn-ok"><i class="fi fi-rr-check" aria-hidden="true"></i></span>' : '<span class="pn-err"><i class="fi fi-rr-cross-small" aria-hidden="true"></i></span>'}</td>
                    <td>${bolsa}</td>
                </tr>
            `;
        }).join('');

        wrap.innerHTML = `
            <table class="pn-b-tabela">
                <thead>
                    <tr>
                        <th>Beneficiário</th>
                        <th>Vínculo</th>
                        <th>IES</th>
                        <th>Projeto</th>
                        <th>ORCID</th>
                        <th>Lattes</th>
                        <th>Bolsa</th>
                    </tr>
                </thead>
                <tbody>
                    ${linhas}
                    ${restante > 0 ? `<tr class="pn-b-mais">
                        <td colspan="7">
                            <a href="${window.CGT_ROTAS.base()}beneficiarios/">${restante} beneficiário${restante === 1 ? '' : 's'} (ver todos →)</a>
                        </td>
                    </tr>` : ''}
                </tbody>
            </table>
            <p class="pn-b-rodape">
                Docentes: <strong>${t.docentes}</strong> ·
                Discentes: <strong>${t.discentes}</strong> ·
                Técnicos: <strong>${t.tecnicos}</strong> ·
                Externos: <strong>${t.externos}</strong> ·
                <span class="pn-b-pend">Sem ORCID: ${t.sem_orcid}</span> ·
                <span class="pn-b-pend">Sem Lattes: ${t.sem_lattes}</span>
            </p>
        `;
    }

    /* ============================================================
     * Pendências de cadastro
     *
     * As sete telas de dimensão pararam de dizer "sem dados" bloco a bloco —
     * uma dimensão recém-aberta empilhava cinco avisos iguais, e aviso repetido
     * deixa de ser lido. O que elas deixaram de dizer sete vezes, esta seção diz
     * uma vez: onde não há NADA cadastrado, e por qual porta se cadastra.
     *
     * Ela não substitui o Checklist logo abaixo. As duas perguntas são
     * diferentes: aqui é "existe registro?", lá é "está completo segundo o
     * Anexo II". Uma dimensão pode ter registro e continuar reprovando o
     * critério — e é por isso que as duas convivem, adjacentes.
     *
     * O que ela NÃO cobre, de propósito: a ordem da implantação (termo de
     * outorga, ata da primeira reunião, orçamento aprovado). Isso é assunto do
     * aviso semanal `lembrarDadosDaRede`, que já percorre a ordem e sabe o que
     * depende do quê. Repetir a lista aqui criaria uma terceira cópia dela.
     * ============================================================ */

    /* A taxonomia vem do MESMO arquivo que desenha as telas de dimensão. Uma
       segunda lista aqui deixaria de cobrar exatamente o bloco novo que só
       entrasse lá — em silêncio, porque nada quebraria. */
    function dimensoes() { return window.CGT_DIMENSOES || []; }

    /* O que o painel já lê por outro motivo, e que as pendências reaproveitam
       em vez de pagar a mesma leitura duas vezes na mesma carga.

       As três últimas continuam na onda principal, e não na das dimensões, de
       propósito: o Checklist do Anexo II depende delas (`estado.tem`). Se
       viessem da taxonomia, um `dimensoes-taxonomia.js` que não carregasse
       apagaria cinco itens do checklist em silêncio — a seção nova pode
       degradar, o checklist não. */
    const PEND_REUSA = {
        convenios: 'convenios',
        riscos: 'riscos',
        producao_cientifica: 'pubs',
    };

    /* Coleções de dimensão que a onda principal já carrega para o Checklist —
       ver PEND_REUSA. Ficam de fora da onda das pendências pelo mesmo motivo:
       uma leitura só. */
    const DIM_NA_ONDA_PRINCIPAL = ['mobilidade', 'curriculo_internacional', 'comunicacao'];

    function colecoesDasDimensoes() {
        const s = new Set();
        dimensoes().forEach(d => (d.blocos || []).forEach(b => s.add(b.colecao)));
        return [...s];
    }

    /** Os documentos de um bloco, já aparado o filtro da coleção polimórfica. */
    function docsDoBloco(b) {
        const todos = estado.dimDocs[b.colecao] || [];
        if (!b.filtro) return todos;
        return todos.filter(d => window.CGT_BLOCO_CASA(d, b.filtro));
    }

    /**
     * O que falta em cada dimensão.
     *
     * `incerto` é o cuidado que a tela de dimensão já toma: coleção negada pela
     * regra, fora do escopo do papel ou que falhou ao ler volta como lista de
     * zero itens sem estar vazia. Chamar isso de "falta cadastrar" é a
     * declaração de ausência falsa que `CGT.motivoDe()` existe para impedir —
     * e aqui seria pior, porque esta seção é justamente a que se lê para saber
     * o que ainda não foi feito.
     */
    function pendenciasDasDimensoes() {
        return dimensoes().map(d => {
            const blocos = (d.blocos || []).map(b => ({
                titulo: b.titulo || b.colecao,
                vazio: docsDoBloco(b).length === 0,
                incerto: !!window.CGT.motivoDe(b.colecao),
            }));
            const faltando = blocos.filter(b => b.vazio && !b.incerto);
            return {
                dim: d,
                total: blocos.length,
                faltando: faltando,
                incertos: blocos.filter(b => b.incerto).length,
                inteira: blocos.length > 0 && faltando.length === blocos.length,
            };
        });
    }

    function renderPendencias() {
        const host   = el('pn-pendencias');
        const resumo = el('pn-pend-resumo');
        if (!host) return;

        if (!estado.carregado) {
            if (resumo) resumo.textContent = '';
            carregando(host, 'Verificando cadastros…');
            return;
        }

        const total = dimensoes().length;
        if (!total) {
            // A taxonomia não carregou. Dizer "tudo cadastrado" aqui seria
            // afirmar o contrário do que se sabe, que é nada.
            if (resumo) resumo.textContent = '';
            host.innerHTML = '<p class="pn-pend-ok pn-pend-erro">'
                + '<i class="fi fi-rr-info" aria-hidden="true"></i>'
                + 'Não foi possível ler a lista de dimensões. Recarregue a página.</p>';
            return;
        }

        const todas = pendenciasDasDimensoes();
        const pend = todas.filter(p => p.faltando.length > 0);

        // Coleção que não deu para ler não é coleção vazia — e a dimensão cujos
        // blocos são TODOS ilegíveis sai de `pend` sem nada a mostrar. Ela não
        // pode simplesmente sumir: quem lê "1 de 7 com cadastro pendente"
        // entende que as outras seis têm registro, e sobre estas não se sabe
        // nada. A contagem vale nos dois ramos, e não só quando não há
        // pendência — que era o furo: a proteção existia e ficava desligada
        // justamente quando havia mais texto na tela para escondê-la.
        // Toda dimensão com bloco ilegível é nomeada, esteja ela em `pend` ou
        // não: a que tem bloco faltando E bloco ilegível entra na lista de
        // pendências e a fração do cartão não denuncia o ilegível, então sem
        // isto ela apareceria como se o que se vê fosse tudo o que há.
        const incertas = todas.filter(p => p.incertos > 0);
        // Só as que sumiram da lista entram na conta — as que estão em `pend`
        // aparecem na tela, ainda que incompletas.
        const conferidas = total - incertas.filter(p => !p.faltando.length).length;
        const uma = incertas.length === 1;
        const avisoIncerto = incertas.length
            ? '<p class="pn-pend-ok pn-pend-erro">'
              + '<i class="fi fi-rr-info" aria-hidden="true"></i>'
              + (uma ? 'A dimensão ' : 'As dimensões ')
              + incertas.map(p => 'D' + esc(String(p.dim.num))).join(', ')
              + (uma ? ' tem bloco que não pôde' : ' têm blocos que não puderam')
              + ' ser lido' + (uma ? '' : 's')
              + ' — pode ser o alcance do seu papel ou a conexão. '
              + 'Pode haver mais cadastro faltando do que o que está acima.</p>'
            : '';

        // O resumo conta o que ele sabe; a ressalva fica no aviso abaixo, que
        // nomeia as dimensões. Espremer as duas coisas numa linha só produzia
        // "1 de 7 conferidas com pendência", que não é português nem verdade.
        if (resumo) {
            if (pend.length) {
                resumo.textContent =
                    `${pend.length} de ${total} dimensões com cadastro pendente`;
            } else {
                resumo.textContent = incertas.length
                    ? `${conferidas} de ${total} dimensões conferidas`
                    : `as ${total} dimensões têm registro`;
            }
        }

        atualizarBadgeSinoPendencias(pend.length);
        tentarAutoAbrirModalPendencias(pend.length);

        if (!pend.length) {
            host.innerHTML = '<p class="pn-pend-ok">'
                + '<i class="fi fi-rr-check-circle" aria-hidden="true"></i>'
                + (incertas.length
                    ? 'Nenhuma pendência entre as dimensões que deu para conferir.'
                    : 'Todas as dimensões do Anexo III já têm registro. O que falta '
                      + 'para cada uma ficar completa está no checklist abaixo.')
                + '</p>' + avisoIncerto;
            return;
        }

        // `CGT_ROTAS.base()` porque isto é gerado em runtime: a correção de
        // links estáticos do rotas.js roda uma vez sobre a marcação do HTML e
        // não varre o que o JS escreve depois. Um href fixo `/redes/dimensoes/…`
        // tiraria a pessoa da própria rede no clique.
        const base = (window.CGT_ROTAS && window.CGT_ROTAS.base()) || '/redes/';

        host.innerHTML = '<div class="pn-pend-grid">' + pend.map(p => `
            <a class="pn-pend-card${p.inteira ? ' pn-pend-inteira' : ''}"
               href="${esc(base)}dimensoes/${esc(p.dim.slug)}/">
                <div class="pn-pend-card-head">
                    <span class="pn-pend-num">D${esc(String(p.dim.num))}</span>
                    <span class="pn-pend-nome">${esc(p.dim.nome)}</span>
                    <span class="pn-pend-frac">${p.faltando.length}/${p.total}</span>
                </div>
                <ul class="pn-pend-itens">
                    ${p.faltando.map(b => `<li>${esc(b.titulo)}</li>`).join('')}
                </ul>
                <span class="pn-pend-ir">${p.inteira
                    ? 'Sem registros nesta dimensão'
                    : 'Cadastrar itens pendentes'} →</span>
            </a>
        `).join('') + '</div>' + avisoIncerto;
    }

    const STORAGE_MODAL_PENDENCIAS = 'hasSeenPendenciasModal';

    function abrirModalPendencias() {
        const modal = el('pn-pend-modal');
        if (!modal) return;
        if (typeof modal.showModal === 'function') {
            if (!modal.open) modal.showModal();
        } else {
            modal.setAttribute('open', '');
        }
    }

    function fecharModalPendencias() {
        const modal = el('pn-pend-modal');
        if (!modal) return;
        if (typeof modal.close === 'function' && modal.open) {
            modal.close();
        } else {
            modal.removeAttribute('open');
        }
    }

    window.CGT_ABRIR_MODAL_PENDENCIAS = abrirModalPendencias;

    function atualizarBadgeSinoPendencias(qtd) {
        const wrap = document.getElementById('cgt-sino-wrap');
        const btn  = document.getElementById('cgt-sino');
        const cont = document.getElementById('cgt-sino-contador');
        if (wrap) wrap.hidden = false;
        if (cont) {
            cont.textContent = qtd > 0 ? String(qtd) : '';
            cont.hidden = !(qtd > 0);
        }
        if (btn) {
            const label = qtd > 0
                ? `Pendências de cadastro (${qtd} dimensão${qtd === 1 ? '' : 'ões'} pendente${qtd === 1 ? '' : 's'})`
                : 'Pendências de cadastro (nenhuma pendência)';
            btn.title = label;
            btn.setAttribute('aria-label', label);
        }
    }

    function obterSessaoAtual() {
        if (window.CGT_GATE && window.CGT_GATE.sessao) return window.CGT_GATE.sessao;
        try {
            const rawSessao = localStorage.getItem('cgt_sessao');
            if (rawSessao) return JSON.parse(rawSessao);
        } catch (_) {}
        try {
            const rawUser = localStorage.getItem('cgt_usuario');
            if (rawUser) return JSON.parse(rawUser);
        } catch (_) {}
        return null;
    }

    function usuarioEhComiteGestorOuAdmin(s) {
        if (!s) return false;
        const papel = String(s.papel || s.role || '').toLowerCase();
        return !!(
            s.plataforma === true ||
            s.is_admin === true ||
            s.admin === true ||
            papel === 'comite_gestor' ||
            papel === 'comite_administrativo' ||
            papel === 'admin' ||
            papel === 'administrador'
        );
    }

    function tentarAutoAbrirModalPendencias(qtdPendentes) {
        if (!estado.carregado || !(qtdPendentes > 0)) return;
        try {
            if (sessionStorage.getItem(STORAGE_MODAL_PENDENCIAS) === 'true') return;
        } catch (_) {
            return;
        }

        const verificarEAbrir = (sessao) => {
            if (!usuarioEhComiteGestorOuAdmin(sessao)) return;
            try {
                if (sessionStorage.getItem(STORAGE_MODAL_PENDENCIAS) === 'true') return;
                sessionStorage.setItem(STORAGE_MODAL_PENDENCIAS, 'true');
            } catch (_) {}
            abrirModalPendencias();
        };

        const sessao = obterSessaoAtual();
        if (sessao) {
            verificarEAbrir(sessao);
        } else if (window.CGT_GATE && window.CGT_GATE.pronta) {
            window.CGT_GATE.pronta.then(verificarEAbrir).catch(() => {});
        }
    }

    function bindModalPendencias() {
        const modal = el('pn-pend-modal');
        if (modal) {
            modal.querySelectorAll('[data-pend-fechar]').forEach(btn => {
                btn.addEventListener('click', fecharModalPendencias);
            });
            modal.addEventListener('click', (ev) => {
                if (ev.target === modal) fecharModalPendencias();
            });
        }

        const btnSino = document.getElementById('cgt-sino');
        const wrapSino = document.getElementById('cgt-sino-wrap');
        if (wrapSino) wrapSino.hidden = false;
        if (btnSino && !btnSino.dataset.pendBound) {
            btnSino.dataset.pendBound = 'true';
            btnSino.addEventListener('click', (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                abrirModalPendencias();
            }, true);
        }
    }

    /* ============================================================
     * Checklist de conformidade (Anexo II)
     *
     * A estrutura (criterios, pesos, itens) e o proprio Anexo II do Edital —
     * e apresentacao, nao registro. O que mudou em relacao ao mock: cada
     * `verificar` era um `r === 'gaia'` codificado; agora consulta o que
     * realmente esta no banco. Banco vazio = tudo pendente, que e a leitura
     * correta.
     *
     * Alguns itens dependem de modulos que o painel nao renderiza. Para esses
     * a verificacao e "o modulo ja tem registros", que independe do schema
     * que o modulo dono escolher.
     * ============================================================ */

    const temTodos = (lista, fn) => lista.length > 0 && lista.every(fn);
    const temAlgum = (lista, fn) => lista.some(fn);

    const CHECKLIST = [
        {
            criterio: '1', nome: 'Coerência e adequação', peso: 30,
            itens: [
                { label: 'Temas estratégicos cadastrados',         descricao: 'Ao menos 1 tema com ações vinculadas',       modulo: 'plano-acao',
                  verificar: s => s.temas.length > 0 },
                { label: 'Planos de ação com metas e indicadores', descricao: 'Planos cadastrados com responsável',         modulo: 'plano-acao',
                  verificar: s => temAlgum(s.temas, t => Array.isArray(t.planos) && t.planos.length > 0) },
                { label: 'ODS vinculados aos temas',               descricao: 'Cada tema tem ao menos 1 ODS associado',     modulo: 'plano-acao',
                  verificar: s => temTodos(s.temas, t => Array.isArray(t.ods) && t.ods.length > 0) },
                { label: 'Políticas públicas vinculadas',          descricao: 'Políticas do Anexo IV por tema',             modulo: 'plano-acao',
                  verificar: s => temTodos(s.temas, t => Array.isArray(t.politicas) && t.politicas.length > 0) },
                { label: 'IES de múltiplas regiões',               descricao: 'Rede com IES de ao menos 3 regiões do país', modulo: 'diagnostico',
                  verificar: s => new Set(s.ies.map(i => UF_REGIAO[String(i.uf || '').toUpperCase()]).filter(Boolean)).size >= 3 },
            ],
        },
        {
            criterio: '2', nome: 'Promoção da internacionalização', peso: 35,
            itens: [
                { label: 'PEI registrado por IES',                 descricao: 'Status do Plano Estratégico por IES',              modulo: 'diagnostico',
                  verificar: s => temTodos(s.ies, i => !!(i.infraestrutura && i.infraestrutura.pei)) },
                { label: 'Convênios internacionais cadastrados',   descricao: 'Ao menos 1 convênio ativo por região coberta',     modulo: 'convenios',
                  verificar: s => temAlgum(s.convenios, c => c.status === 'ativo') },
                { label: 'Mobilidade IN e OUT registrada',         descricao: 'Dados de entrada e saída',                         modulo: 'mobilidade',
                  verificar: s => s.tem.mobilidade },
                // `curriculo_internacional` guarda ies, disciplina, curso e
                // evento na mesma coleção. Contá-la inteira acendia ESTE item e
                // o de eventos, mais abaixo, com o mesmo documento: quatro
                // disciplinas cadastradas e nenhum evento marcavam "Eventos
                // internacionais no campus" como preenchido — e a seção de
                // Pendências, logo acima na mesma tela, dizia o contrário.
                { label: 'Disciplinas em língua estrangeira',      descricao: 'Ao menos 1 disciplina em L.E. cadastrada',         modulo: 'curriculo-internacional',
                  verificar: s => temAlgum(s.dimDocs.curriculo_internacional || [],
                                           c => window.CGT_TIPO_REGISTRO(c) === 'disciplina') },
                { label: 'Capacitação linguística registrada',     descricao: 'Cursos de idiomas para a comunidade acadêmica',    modulo: 'diagnostico',
                  verificar: s => temAlgum(s.ies, i => !!(i.infraestrutura && i.infraestrutura.capacitacao_linguistica)) },
                { label: 'Produção científica detectada',          descricao: 'Publicações via ORCID/OpenAlex validadas',         modulo: 'producao-cientifica',
                  verificar: s => temAlgum(s.pubs, p => p.status === 'validado') },
                { label: 'Coautoria internacional registrada',     descricao: 'Ao menos 1 publicação com coautor estrangeiro',    modulo: 'producao-cientifica',
                  verificar: s => temAlgum(s.pubs, p => p.coautoria === 'internacional') },
                { label: 'Citação CAPES nas publicações',          descricao: 'Monitoramento conforme Portaria 206/2018',         modulo: 'producao-cientifica',
                  verificar: s => temTodos(s.pubs, p => p.cita_capes && p.cita_capes !== 'indefinida') },
                { label: 'Cotutela com beneficiados',              descricao: 'Convênios de cotutela com campo preenchido',       modulo: 'convenios',
                  verificar: s => temAlgum(s.convenios, c => c.tipo === 'cotutela' && n0(c.beneficiados_cotutela) > 0) },
                { label: 'Eventos internacionais no campus',       descricao: 'Ao menos 1 evento da D4 cadastrado',               modulo: 'curriculo-internacional',
                  verificar: s => temAlgum(s.dimDocs.curriculo_internacional || [],
                                           c => window.CGT_TIPO_REGISTRO(c) === 'evento') },
                { label: 'Comunicação e divulgação',               descricao: 'Publicações de divulgação da rede registradas',    modulo: 'governanca',
                  verificar: s => s.tem.comunicacao },
                { label: 'Páginas de PPG em língua estrangeira',   descricao: 'Status de tradução das páginas dos PPGs',          modulo: 'curriculo-internacional',
                  verificar: s => s.tem.ppgs },
            ],
        },
        {
            criterio: '3', nome: 'Inclusão e redução de assimetrias', peso: 25,
            itens: [
                { label: 'Diagnóstico baseline preenchido',  descricao: 'Todas as IES com diagnóstico das 7 dimensões',   modulo: 'diagnostico',
                  verificar: s => temTodos(s.ies, i => Array.isArray(i.base) && i.base.length >= 7) },
                { label: 'IDH-M dos municípios registrado',  descricao: 'PPGs com IDH-M do município preenchido',         modulo: 'diagnostico',
                  verificar: s => temTodos(todosPpgs(), p => Number.isFinite(Number(p && p.idh_m))) },
                { label: 'Orçamento distribuído por IES',    descricao: 'Distribuição equitativa com dados por IES',      modulo: 'painel',
                  verificar: s => s.orcamento.some(o => o.escopo === 'ies') },
                { label: 'Dados de diversidade nos benef.',  descricao: 'Campos de gênero, raça/etnia e PcD preenchidos', modulo: 'beneficiarios',
                  verificar: s => temTodos(s.benef, b => !!b.genero && !!b.raca_etnia) },
                { label: 'Análise SWOT da rede',             descricao: 'Pontos fortes, fracos, ameaças e oportunidades', modulo: 'diagnostico',
                  verificar: s => temAlgum(s.ies, i => !!(i.swot || i.forcas)) },
            ],
        },
        {
            criterio: '4', nome: 'Governança e monitoramento', peso: 10,
            itens: [
                { label: 'Comitê Gestor registrado',        descricao: 'Membros do CG cadastrados com papel e IES',       modulo: 'estrutura',
                  verificar: s => s.tem.comiteGestor },
                { label: 'Coordenadores de tema definidos', descricao: 'Cada tema tem um coordenador designado',          modulo: 'plano-acao',
                  verificar: s => temTodos(s.temas, t => !!t.coordenador) },
                { label: 'Riscos cadastrados',              descricao: 'Ao menos 1 risco registrado com mitigação',       modulo: 'governanca',
                  verificar: s => temAlgum(s.riscos, r => !!r.mitigacao) },
                { label: 'Infraestrutura de RI registrada', descricao: 'Unidade de RI e capacitação linguística por IES', modulo: 'diagnostico',
                  verificar: s => temTodos(s.ies, i => !!(i.infraestrutura && i.infraestrutura.unidade_ri)) },
            ],
        },
    ];

    function renderChecklist() {
        const grid   = el('pn-check-grid');
        const resumo = el('pn-check-resumo');
        const barra  = el('pn-check-barra');
        if (!grid || !resumo || !barra) return;

        if (!estado.carregado) {
            resumo.textContent = 'Verificando…';
            carregando(grid, 'Verificando conformidade…');
            barra.innerHTML = '';
            return;
        }

        let totalItens = 0;
        let totalOk = 0;

        grid.innerHTML = CHECKLIST.map(criterio => {
            const resultados = criterio.itens.map(item => {
                let ok;
                // O dado vem de colecoes que outros modulos governam: um schema
                // diferente do esperado vira "pendente", nunca erro na tela.
                try { ok = !!item.verificar(estado); } catch (_) { ok = false; }
                return { item, ok };
            });
            const okCount = resultados.filter(r => r.ok).length;
            totalItens += resultados.length;
            totalOk    += okCount;

            const itensHtml = resultados.map(({ item, ok }) => `
                <div class="pn-check-item ${ok ? 'pn-check-ok' : 'pn-check-pendente'}">
                    <i class="fi ${ok ? 'fi-rr-check-circle' : 'fi-rr-circle'}" aria-hidden="true"></i>
                    <div class="pn-check-item-info">
                        <span class="pn-check-item-label">${esc(item.label)}</span>
                        <span class="pn-check-item-modulo">${esc(item.modulo)} · ${esc(item.descricao)}</span>
                    </div>
                </div>
            `).join('');

            return `
                <div class="pn-check-card">
                    <div class="pn-check-card-head">
                        <div class="pn-check-card-head-info">
                            <span class="pn-check-card-num">Critério ${esc(criterio.criterio)}</span>
                            <span class="pn-check-card-nome">${esc(criterio.nome)}</span>
                        </div>
                        <div class="pn-check-card-score">
                            <span class="pn-check-frac">${okCount}/${resultados.length}</span>
                            <span class="pn-check-peso">${criterio.peso} pts</span>
                        </div>
                    </div>
                    <div class="pn-check-card-body">${itensHtml}</div>
                </div>
            `;
        }).join('');

        const pctTotal = pct(totalOk, totalItens);
        const corBarra = cor(pctTotal >= 90 ? '#2E7D32' : pctTotal >= 70 ? '#d97706' : '#c0392b');

        resumo.textContent = `${totalOk} de ${totalItens} itens preenchidos (${pctTotal}%)`;
        barra.innerHTML = `
            <div class="pn-check-barra-info">
                <span><strong>${totalOk}</strong> de <strong>${totalItens}</strong> itens preenchidos</span>
                <span class="pn-check-pct" style="color:${corBarra}">${pctTotal}%</span>
            </div>
            <div class="pn-check-barra-track">
                <div class="pn-check-barra-fill" style="width:${clampPct(pctTotal)}%;background:${corBarra}"></div>
            </div>
        `;
    }

    /* ============================================================
     * Render geral
     * ============================================================ */

    /* ============================================================
     * Roteiro de implantação
     * ============================================================ */

    /**
     * A ordem do que fazer numa rede recém-aprovada.
     *
     * Cada passo se da' por feito quando O DADO EXISTE — nenhum deles e'
     * marcado a mao. E' o que impede o roteiro de ficar desencontrado de quem
     * ja' cadastrou, e o que dispensa guardar progresso em lugar nenhum.
     *
     * A ordem e' de dependencia, e nao de gosto: sem Termo de Outorga nao ha
     * prazo correndo; sem IES nao ha a quem distribuir; sem tema nao ha plano
     * de acao nem orcamento por tema.
     */
    function passosDoRoteiro() {
        const base = (window.CGT_ROTAS && window.CGT_ROTAS.base()) || '/redes/';
        const temTermo = (estado.termos || []).some(
            t => t && (t.tipo === 'outorga_rede' || t.tipo === 'adesao_coordenadora') && t.data_assinatura);
        const ata = (estado.reunioes || []).find(
            r => r && (r.primeira_reuniao || !r.instancia || r.instancia === 'comite_gestor'));
        const temasComPlano = (estado.temas || []).filter(
            t => t && (t.planos || []).length).length;
        const dimComRegistro = Object.keys(estado.dimDocs || {}).filter(
            c => (estado.dimDocs[c] || []).length).length;

        return [
            { rot: 'Registrar o Termo de Outorga da Rede assinado',
              dica: 'é dele que corre o prazo de 60 dias para iniciar as atividades',
              feito: temTermo, href: base + 'estrutura/' },
            { rot: 'Enviar a ata da primeira reunião do Comitê Gestor',
              dica: 'é a única comprovação de que a Rede iniciou (Edital 13/2025, 25.3)',
              feito: !!(ata && (ata.data_envio_capes || ata.arquivo_ata || ata.data)), href: base + 'estrutura/' },
            { rot: 'Cadastrar as IES participantes',
              dica: 'coordenadora e associadas, com o papel de cada uma',
              feito: (estado.ies || []).length > 0, href: base + 'estrutura/' },
            { rot: 'Cadastrar os temas estratégicos',
              dica: 'os aprovados pela CAPES, na ordem da proposta',
              feito: (estado.temas || []).length > 0, href: base + 'estrutura/' },
            { rot: 'Lançar as linhas orçamentárias',
              dica: 'o teto aprovado, por exercício e rubrica',
              feito: (estado.orcamento || []).length > 0, href: base + 'orcamento/' },
            { rot: 'Escrever os planos de ação dos temas',
              dica: temasComPlano
                  ? temasComPlano + ' de ' + (estado.temas || []).length + ' temas já têm plano'
                  : 'um plano por tema, com indicadores e metas',
              feito: (estado.temas || []).length > 0
                  && temasComPlano === (estado.temas || []).length,
              href: base + 'plano-acao/' },
            { rot: 'Lançar o diagnóstico de 2017 a 2025',
              dica: 'o histórico entra pelas telas de dimensão, com a data real de cada registro',
              feito: dimComRegistro > 0, href: base + 'dimensoes/governanca/' },
        ];
    }

    /** Preferência de leitura, e não estado da rede: mora só neste navegador. */
    function chaveRoteiro() {
        return 'cgt-roteiro-fora:' + (window.CGT.REDE || '');
    }
    function roteiroDispensado() {
        try { return localStorage.getItem(chaveRoteiro()) === '1'; } catch (e) { return false; }
    }
    function dispensarRoteiro(sim) {
        try {
            if (sim) localStorage.setItem(chaveRoteiro(), '1');
            else localStorage.removeItem(chaveRoteiro());
        } catch (e) { /* navegador sem storage: o roteiro volta na próxima visita */ }
    }

    // O popup abre sozinho uma única vez por visita; depois disso, só a pedido.
    let roteiroAutoAberto = false;

    function abrirRoteiro() {
        const dlg = el('pn-roteiro');
        if (!dlg || dlg.open) return;
        if (typeof dlg.showModal === 'function') dlg.showModal();
        else dlg.setAttribute('open', '');
    }

    function fecharRoteiro() {
        const dlg = el('pn-roteiro');
        if (!dlg || !dlg.open) return;
        if (typeof dlg.close === 'function') dlg.close();
        else { dlg.removeAttribute('open'); renderRoteiro(); }
    }

    function renderRoteiro() {
        const dlg = el('pn-roteiro');
        const lista = el('pn-rot-passos');
        const sub = el('pn-rot-sub');
        if (!dlg || !lista || !sub) return;

        const btn = el('pn-btn-rot');
        const btnTxt = el('pn-btn-rot-txt');
        const passos = passosDoRoteiro();
        const feitos = passos.filter(p => p.feito).length;

        // Implantação concluída: o roteiro some sozinho, sem precisar ser
        // dispensado. Um roteiro todo riscado é ruído com aparência de tarefa.
        if (!estado.carregado || feitos === passos.length) {
            if (btn) btn.hidden = true;
            fecharRoteiro();
            return;
        }

        // O botão do cabeçalho é o atalho permanente para (re)abrir o popup.
        if (btn) {
            btn.hidden = false;
            btn.title = feitos + ' de ' + passos.length + ' passos de implantação concluídos';
        }
        if (btnTxt) btnTxt.textContent = 'Implantação ' + feitos + '/' + passos.length;

        sub.textContent = feitos + ' de ' + passos.length + ' passos concluídos';

        // Só o PRIMEIRO passo em aberto é o de agora. É o que faz a lista ter um
        // assunto em vez de sete, e é a diferença entre roteiro e checklist.
        let jaMarcou = false;
        lista.innerHTML = passos.map((p, i) => {
            let classe = 'pn-rot-passo';
            let marca = String(i + 1);
            let marcaHtml = esc(marca);
            if (p.feito) { classe += ' pn-rot-feito'; marcaHtml = '<i class="fi fi-rr-check" aria-hidden="true"></i>'; }
            else if (!jaMarcou) { classe += ' pn-rot-agora'; jaMarcou = true; }

            return '<li class="' + classe + '">'
                + '<span class="pn-rot-marca" aria-hidden="true">' + marcaHtml + '</span>'
                + '<span class="pn-rot-rot">'
                +   (p.feito ? '<span class="sr-only">Concluído: </span>' : '')
                +   esc(p.rot)
                +   (p.feito ? '' : '<span class="pn-rot-dica">' + esc(p.dica) + '</span>')
                + '</span>'
                + (p.feito ? '<span></span>'
                    : '<a class="pn-rot-ir" href="' + esc(p.href) + '">Ir</a>')
                + '</li>';
        }).join('');

        if (!roteiroAutoAberto && !roteiroDispensado()) {
            roteiroAutoAberto = true;
            abrirRoteiro();
        }
    }

    /**
     * Mostra a secao so' quando ela tem o que dizer.
     *
     * A primeira versao escondia o corpo INTEIRO enquanto a rede estivesse
     * completamente vazia — e bastava um tema cadastrado para tudo voltar,
     * inclusive as sete secoes que continuavam sem nada. O corte tem de ser por
     * secao: cada uma aparece quando tiver conteudo proprio, e a tela cresce na
     * medida em que a Rede e' preenchida.
     */
    function secao(id, tem) {
        const n = el(id);
        if (n) n.hidden = !tem;
        return !!tem;
    }

    /** As secoes que so' teriam a dizer que nao ha nada. */
    function calarVazias() {
        const temDim = dimensoesComPct().length > 0;
        const temTema = (estado.temas || []).length > 0;
        const temConv = (estado.convenios || []).length > 0;
        const temPub = (estado.pubs || []).length > 0;
        const temOrc = (estado.orcamento || []).length > 0;
        const temBenef = (estado.benef || []).length > 0;

        // Dentro da area 1 sao dois blocos: o radar e os temas. Esconder a
        // area inteira por causa de um deles levaria o outro junto.
        secao('pn-radar-wrap', temDim);
        secao('pn-temas-wrap', temTema);
        secao('pn-area-1', temDim || temTema);

        secao('pn-conv-wrap', temConv);
        secao('pn-prod-wrap', temPub);
        secao('pn-area-2', temConv || temPub);

        secao('pn-orcamento-secao', temOrc);
        secao('pn-benef-secao', temBenef);

        // O checklist de conformidade do Anexo II vive na Aba 3
        secao('pn-checklist-secao', true);
    }

    function configurarAbasExecutivas() {
        const botoes = document.querySelectorAll('.pn-tab-btn');
        const paineis = document.querySelectorAll('.pn-tab-pane');
        if (!botoes.length) return;

        botoes.forEach(btn => {
            if (btn.dataset.boundTab) return;
            btn.dataset.boundTab = '1';
            btn.addEventListener('click', () => {
                const target = btn.dataset.target;
                botoes.forEach(b => {
                    b.classList.remove('active');
                    b.setAttribute('aria-selected', 'false');
                });
                paineis.forEach(p => {
                    p.classList.remove('active');
                    p.hidden = true;
                });
                btn.classList.add('active');
                btn.setAttribute('aria-selected', 'true');
                const painelAlvo = document.getElementById(`tab-pane-${target}`);
                if (painelAlvo) {
                    painelAlvo.classList.add('active');
                    painelAlvo.hidden = false;
                }
            });
        });
    }

    function renderAll() {
        // O cabeçalho vem antes: é nele que mora o botão "Implantação x/n",
        // que o roteiro atualiza.
        renderHeader();
        renderRoteiro();

        renderRadar();
        renderTemas();
        renderConvenios();
        renderProducao();
        renderOrcamento();
        renderPendencias();
        renderChecklist();
        renderBeneficiarios();

        configurarAbasExecutivas();

        // Os blocos visuais (KPIs, mapa, Comitê Gestor em barra, tema ano a
        // ano, globo) moram em `painel-visuais.js`. Uma linha de acoplamento,
        // e opcional: se o arquivo nao carregar, o painel continua inteiro.
        if (window.CGT_PAINEL_VISUAIS) window.CGT_PAINEL_VISUAIS.render(estado);

        // Depois de todos: as secoes que nao tiverem o que dizer somem. Vem no
        // fim porque a decisao depende do que cada uma acabou de descobrir.
        if (estado.carregado) calarVazias();
    }

    /* ============================================================
     * Handlers
     * ============================================================ */

    function bindTema() {
        // O radar e desenhado em SVG inline, com cores dependentes do tema:
        // precisa ser redesenhado quando o tema muda.
        const mq = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
        if (mq && mq.addEventListener) mq.addEventListener('change', renderRadar);
        new MutationObserver(renderRadar).observe(document.documentElement, {
            attributes: true, attributeFilter: ['class'],
        });
    }

    /**
     * O botao de dispensar.
     *
     * Ligado UMA vez, aqui, e nao dentro de `renderRoteiro`: aquele desenha a
     * cada leitura, e um ouvinte por desenho empilharia clique sobre clique —
     * o segundo render faria a dispensa acontecer duas vezes.
     */
    function bindRoteiro() {
        const dlg = el('pn-roteiro');
        if (!dlg) return;
        const sair = el('pn-rot-sair');
        if (sair) sair.addEventListener('click', () => { dispensarRoteiro(true); fecharRoteiro(); });
        ['pn-rot-fechar', 'pn-rot-depois'].forEach(id => {
            const b = el(id);
            if (b) b.addEventListener('click', fecharRoteiro);
        });
        // Clique no fundo escurecido fecha o popup.
        dlg.addEventListener('click', ev => { if (ev.target === dlg) fecharRoteiro(); });
        // Ao fechar (botões, Esc ou fundo), mantém o botão do cabeçalho em dia.
        dlg.addEventListener('close', renderRoteiro);
    }

    function bindPdf() {
        const btn = el('pn-btn-pdf');
        if (!btn || btn.dataset.boundPdf) return;
        btn.dataset.boundPdf = '1';
        btn.addEventListener('click', async () => {
            btn.disabled = true;
            btn.innerHTML = '<i class="fi fi-rr-spinner" style="font-size:11px;animation:spin 1s linear infinite;" aria-hidden="true"></i> Gerando...';

            const body = document.body;
            let expandidos = [];
            try {
                if (!window.html2pdf) {
                    await new Promise((resolve, reject) => {
                        const s = document.createElement('script');
                        s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
                        s.onload = resolve;
                        s.onerror = reject;
                        document.head.appendChild(s);
                    });
                }

                const alvo = document.querySelector('.pn-main');
                const hoje = new Date().toLocaleDateString('pt-BR');

                body.classList.add('pn-pdf-mode');
                expandidos = Array.from(alvo.querySelectorAll('details:not([open])'));
                expandidos.forEach(d => d.setAttribute('open', ''));

                await window.html2pdf().set({
                    margin:      [8, 8, 8, 8],
                    filename:    `painel-capes-global-${hoje.replace(/\//g, '-')}.pdf`,
                    image:       { type: 'jpeg', quality: 0.95 },
                    html2canvas: { scale: 2, useCORS: true, logging: false },
                    jsPDF:       { unit: 'mm', format: 'a4', orientation: 'landscape' },
                    pagebreak:   { mode: ['avoid-all', 'css', 'legacy'] },
                }).from(alvo).save();
            } catch (e) {
                console.error('Erro ao gerar PDF:', e);
                alert('Erro ao gerar PDF. Tente novamente.');
            } finally {
                // Restaura o layout mesmo se a geracao falhou no meio.
                body.classList.remove('pn-pdf-mode');
                expandidos.forEach(d => d.removeAttribute('open'));
                btn.disabled = false;
                btn.innerHTML = '<i class="fi fi-rr-download" style="font-size:11px;" aria-hidden="true"></i> Exportar PDF';
            }
        });
    }

    /* ============================================================
     * Init
     * ============================================================ */

    /* Numero -> nome da ODS, de `/assets/dados/ods.json` pelo CGT_LISTAS.
     * O cartao de tema mostrava so "ODS 7". Aqui o espaco e curto — cabem dois
     * chips e um "+N" —, entao o nome vai no `title`, nao no texto. */
    let NOME_ODS = {};

    async function init() {
        bindTema();
        bindPdf();
        bindRoteiro();
        bindModalPendencias();
        renderAll(); // estados de carregando

        // Falha de rede devolve {} e o chip cai no numero puro, como ja era.
        if (window.CGT_LISTAS) {
            NOME_ODS = await window.CGT_LISTAS.odsPorNumero();
        }

        // As coleções das dimensões, disparadas ANTES do `await` abaixo para as
        // duas ondas correrem juntas — são leituras independentes, e esperar
        // uma para começar a outra dobraria o tempo de tela em branco.
        //
        // As que o painel já lê por outro motivo ficam de fora: pagar duas
        // vezes a leitura de convênios, riscos e produção na mesma carga seria
        // cobrança de Firestore sem nada em troca.
        const colecoesDim = colecoesDasDimensoes()
            .filter(c => !PEND_REUSA[c] && !DIM_NA_ONDA_PRINCIPAL.includes(c));
        const promDim = Promise.all(colecoesDim.map(
            c => carregar(c).catch(() => [])));

        const [
            config, orcamento, temas, planos, dims, convenios, pubs, benef, ies, riscos,
            termos, reunioes,
            mobilidade, curriculo, comunicacao, ppgs, membros,
        ] = await Promise.all([
            carregarDoc('painel', 'config'),
            carregar('orcamento'),
            carregar('temas'),
            // As acoes do plano de acao. Eram um ARRAY dentro do documento do
            // tema (`plano_acao.planos[]`) e viraram colecao propria quando a
            // acao ganhou dono: permissao no Firestore e' por documento, e com
            // as acoes dentro do tema — que e' da rede — nao havia como deixar
            // uma IES editar a dela sem deixa-la editar as das outras.
            //
            // O painel continua agregando POR TEMA, entao ele reata a ligacao
            // na memoria logo abaixo. Sem esta leitura o cartao de todo tema
            // dizia "0 planos" e o passo do roteiro nunca fechava.
            carregar('planos'),
            carregar('dimensoes'),
            carregar('convenios'),
            (async () => {
                const redeId = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE || 'gaia';
                try {
                    const r = await fetch('/api/producoes/' + encodeURIComponent(redeId) + '/resumo-painel');
                    if (r.ok) return await r.json();
                } catch (e) {
                    console.warn('[Painel] Falha ao carregar resumo de produção:', e);
                }
                return null;
            })(),
            carregar('beneficiarios'),
            carregar('diagnostico'),
            carregar('riscos'),
            carregar('termos'),
            carregar('reunioes'),
            // Contagem para o checklist E documentos para as pendências: e' a
            // mesma leitura, e ela fica aqui — ver DIM_NA_ONDA_PRINCIPAL.
            carregar('mobilidade'),
            carregar('curriculo_internacional'),
            carregar('comunicacao'),
            carregar('comunicacao_ppgs').catch(() => []),
            // `membros`, nao `usuarios`. Lia-se `redes/{rede}/usuarios`, uma
            // colecao em que nada no sistema escreve: o item "Comite Gestor
            // registrado" abaixo consultava uma lista sempre vazia e NUNCA
            // ficava verde, em rede nenhuma, derrubando a nota de prontidao
            // para sempre. Pessoa mora em `redes/{rede}/membros`.
            // `.catch` porque `membros` esta na faixa restrita: a regra apara a
            // leitura por vinculo e escopo, e um papel que nao alcance a lista
            // inteira devolveria erro. O painel inteiro nao pode deixar de
            // carregar por causa de um item do checklist — mesmo cuidado que
            // configuracoes.js ja' toma.
            carregar('membros').catch(() => []),
        ]);

        estado.config    = config;
        estado.orcamento = orcamento;
        estado.planos    = planos;
        // O tema recebe as acoes DELE, por `planos.tema` casando com
        // `temas.nome` — a mesma ligacao que orcamento, projeto, bolsa e
        // producao usam. Fica em `planos` para as agregacoes daqui em baixo
        // (`temaProgresso`, `cardTema`, o checklist e o roteiro) continuarem
        // lendo `t.planos` sem saber que a coisa mudou de lugar.
        //
        // Copia rasa: o objeto do tema e' o do banco, e acrescentar campo nele
        // e' seguro porque nada aqui grava de volta — o cabecalho do estado
        // ja' diz que nada nesta tela e' persistido.
        const acoesPorTema = {};
        (planos || []).forEach(function (a) {
            const chave = a && a.tema;
            if (!chave) return;
            (acoesPorTema[chave] = acoesPorTema[chave] || []).push(a);
        });
        (temas || []).forEach(function (t) {
            if (t) t.planos = acoesPorTema[t.nome] || [];
        });
        estado.temas     = ordenarPor(temas, 'numero', 'nome');
        estado.dims      = dims;
        estado.convenios = convenios;
        if (pubs && pubs.detectadas !== undefined) {
            estado.resumoPubs = pubs;
            estado.pubs = pubs.detectadas > 0 ? [{ id: 'resumo', atualizado_em: '2026-11-04' }] : [];
        } else {
            estado.pubs = Array.isArray(pubs) ? pubs : [];
        }
        estado.benef     = benef;
        estado.ies       = ies;
        estado.riscos    = riscos;
        estado.termos    = termos;
        estado.reunioes  = reunioes;

        const listasDim = await promDim;
        colecoesDim.forEach((c, i) => { estado.dimDocs[c] = listasDim[i] || []; });
        // As reaproveitadas apontam para a lista que já está no estado — mesma
        // referência, não uma cópia: quem escreve nelas é a onda de cima.
        Object.keys(PEND_REUSA).forEach(c => {
            estado.dimDocs[c] = estado[PEND_REUSA[c]] || [];
        });
        estado.dimDocs.mobilidade = mobilidade;
        estado.dimDocs.curriculo_internacional = curriculo;
        estado.dimDocs.comunicacao = comunicacao;

        estado.tem = {
            mobilidade:  mobilidade.length > 0,
            comunicacao: comunicacao.length > 0,
            ppgs:        (ppgs || []).length > 0,
            // O item pergunta se o Comite Gestor esta registrado — entao conta
            // membro com o papel, nao membro qualquer. Contar todos acenderia
            // o item assim que a rede tivesse o primeiro Comite Administrativo,
            // que e' justamente quem ainda vai cadastrar o CG.
            comiteGestor: membros.some(m => m.papel === 'comite_gestor' && m.ativo !== false),
        };
        estado.carregado = true;

        renderAll();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
