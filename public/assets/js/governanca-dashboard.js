/*
 * governanca-dashboard.js — Painel da Dimensão 1 (Governança e compromisso institucional).
 *
 * Ordem da página: pendências com o edital → prazos CAPES → pessoas da rede e
 * Plano de Governança → infraestrutura das IES → riscos e comunicação → registros.
 * Com a base vazia, um roteiro de primeiros passos substitui os cards de síntese.
 *
 * Recebe os dados de controllers/dimensao.js via window.CGT_ATUALIZAR_GOVERNANCA.
 * Nenhum valor é inventado: campo ausente aparece como ausente.
 */
(function () {
    'use strict';

    // ── Domínio ─────────────────────────────────────────────────────────────

    // Os 10 recursos do formulário de governanca_ies. Registros importados da
    // proposta gravaram o rótulo por extenso em vez do código: recursoId() aceita os dois.
    const RECURSOS = [
        ['escritorio_ri', 'Escritório de RI'],
        ['laboratorio_linguas', 'Laboratório de línguas'],
        ['centro_apoio', 'Apoio ao estrangeiro'],
        ['coil', 'COIL'],
        ['plataformas', 'Plataformas de mobilidade'],
        ['repositorios', 'Repositórios'],
        ['prog_mobilidade', 'Programas de mobilidade'],
        ['delegacoes', 'Delegações'],
        ['imersao', 'Imersão cultural'],
        ['boas_vindas', 'Boas-vindas'],
    ];

    // Seções do Plano de Governança: os campos obrigatórios do formulário
    // plano_governanca_rede (cadastro-campos.js). O terceiro item, quando
    // existe, é o nome legado que o frontend antigo usava para o campo.
    const SECOES_PLANO = [
        { grupo: 'Instâncias e recursos', itens: [
            ['organograma_deliberativo', 'Organograma deliberativo e atribuições'],
            ['politica_distribuicao_recursos', 'Distribuição equitativa de recursos', 'distribuicao_equitativa'],
            ['contrapartidas_institucionais', 'Contrapartidas institucionais'],
        ] },
        { grupo: 'Estratégias transversais', itens: [
            ['diretrizes_inclusao_assimetrias', 'Inclusão e redução de assimetrias', 'estrategias'],
            ['plano_comunicacao_difusao', 'Comunicação e difusão científica', 'estrategias_comunicacao_divulgacao'],
            ['gestao_riscos_mitigacao', 'Gestão de riscos, controle e mitigação', 'gestao_riscos_estrategia'],
        ] },
        { grupo: 'Formalização', itens: [
            ['arquivo_id', 'Plano assinado (PDF)'],
        ] },
    ];
    const TOTAL_SECOES = SECOES_PLANO.reduce((n, g) => n + g.itens.length, 0);

    const ROTULO_MARCO = {
        ATA_INICIAL_60_DIAS: 'Ata inicial (60 dias)',
        RELATORIO_ANO_1: 'Relatório Ano 1',
        AVALIACAO_INTERMEDIARIA_ANO_2: 'Avaliação intermediária',
        RELATORIO_ANO_3: 'Relatório Ano 3',
        AVALIACAO_FINAL_ANO_5: 'Avaliação final',
        INDICADORES_EVOLUCAO: 'Indicadores de evolução',
        PRESTACAO_CONTAS_ANUAL: 'Prestação de contas anual',
        PRESTACAO_CONTAS_FINAL: 'Prestação de contas final',
        RELATORIO_FINAL_PROJETO_30_DIAS: 'Relatório final (30 dias)',
        RELATORIO_PARCIAL_PROJETO: 'Relatório parcial',
        DESISTENCIA_30_DIAS: 'Desistência (30 dias)',
    };

    const ROTULO_PAPEL = {
        comite_gestor: 'Comitê Gestor',
        comite_administrativo: 'Comitê Administrativo',
        coord_tema: 'Coordenação de Tema',
        representante_programa: 'Representante de Programa',
        responsavel_plano_acao: 'Responsável pelo Plano de Ação',
        beneficiario: 'Beneficiário',
    };

    const ROTULO_ABA = {
        plano_acao_pei: 'PEI',
        governanca_ies: 'Infraestrutura',
        compartilhamento_infraestrutura: 'Compartilhamento',
        governanca: 'Plano de Governança',
        riscos: 'Riscos',
        comunicacao: 'Comunicação',
        marcos_governanca: 'Marcos CAPES',
    };

    const PEI_STATUS = {
        'Publicado e integrado ao PDI': { rotulo: 'Integrado ao PDI', nivel: 'ok' },
        'Publicado (aguardando integração ao PDI)': { rotulo: 'Publicado', nivel: 'neutro' },
        'Em elaboração': { rotulo: 'Em elaboração', nivel: 'aviso' },
        'Não possui': { rotulo: 'Não possui', nivel: 'critico' },
    };

    const RECURSO_POR_TEXTO = {
        'escritorio de internacionalizacao': 'escritorio_ri',
        'laboratorio de linguas': 'laboratorio_linguas',
        'centro de apoio a estrangeiros': 'centro_apoio',
        'centro de acolhimento de estrangeiros': 'centro_apoio',
        'collaborative online international learning (coil)': 'coil',
        'plataformas e ferramentas para intercambio': 'plataformas',
        'repositorios e acesso a base de dados internacionais': 'repositorios',
        'programas de mobilidade internacional ofertados pela ies/ip': 'prog_mobilidade',
        'programas de apoio a delegacoes internacionais': 'delegacoes',
        'atividades de imersao cultural': 'imersao',
        'materiais de boas-vindas e instrucionais para estrangeiros': 'boas_vindas',
    };

    const DIAS_URGENTE = 30;
    const PESSOAS_VISIVEIS = 8;

    // ── Estado ──────────────────────────────────────────────────────────────

    const estado = {
        dados: {},
        colecoesBlocos: [],
        atualizarBlocos: null,
        paridade: null,
        filtroIES: '',
        filtroAno: '',
        filtroStatusPEI: '',
        filtroAberto: false,
        abaAtiva: 0,
        busca: '',
        grupoPessoas: '',
        pessoasExpandido: false,
        inicializado: false,
        recorte: null,
    };

    // ── Utilidades ──────────────────────────────────────────────────────────

    function esc(v) {
        if (v == null) return '';
        return String(v)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function dd(item) { return (item && (item.dados || item)) || {}; }

    function chave(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }

    function semAcento(v) {
        return String(v || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
    }

    function recursoId(v) {
        const s = semAcento(v);
        if (RECURSOS.some(([id]) => id === s)) return s;
        return RECURSO_POR_TEXTO[s] || '';
    }

    // unidade_ri / centro_linguistico: o formulário grava 'sim' | 'nao' | 'em_inclusao' |
    // 'parceria_externa'; a importação da proposta gravou o nome da unidade (ex.: "Centro de Línguas (CL)").
    function situacaoEstrutura(v, parcial) {
        const s = semAcento(v);
        if (!s) return null;
        if (s === 'nao' || s === 'nao possui' || s === 'n') return false;
        if (s === parcial) return 'parcial';
        return true;
    }

    function nomeEstrutura(v) {
        const t = String(v || '').trim();
        const s = semAcento(t);
        return (!t || ['sim', 'nao', 'em_inclusao', 'parceria_externa'].indexOf(s) >= 0) ? '' : t;
    }

    function preenchido(v) { return v != null && String(v).trim() !== ''; }

    function parseData(iso) {
        const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
        return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
    }

    function fmtData(iso) {
        const d = parseData(iso);
        if (!d) return '';
        return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
    }

    function hoje() { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }

    function diasAte(iso) {
        const d = parseData(iso);
        return d ? Math.round((d - hoje()) / 86400000) : null;
    }

    function plural(n, um, varios) { return n + ' ' + (n === 1 ? um : varios); }

    function listaNatural(itens) {
        if (itens.length <= 1) return itens.join('');
        return itens.slice(0, -1).join(', ') + ' e ' + itens[itens.length - 1];
    }

    function rede() { return (window.CGT && window.CGT.REDE) || ''; }

    function rota(trecho) {
        const r = rede();
        const prefixo = r && window.location.pathname.indexOf('/' + r + '/') === 0 ? '/' + r : '';
        return prefixo + '/' + trecho + '/';
    }

    async function api(caminho, opcoes) {
        const token = localStorage.getItem('cgt_token');
        const headers = Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {});
        const res = await fetch(caminho, Object.assign({ headers }, opcoes || {}));
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
    }

    function icone(nome) {
        const P = {
            seta: '<path d="M5 12h14M13 6l6 6-6 6"/>',
            check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
            circulo: '<circle cx="12" cy="12" r="8"/>',
            copiar: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
        };
        return '<svg class="gv-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[nome] || '') + '</svg>';
    }

    function pill(texto, nivel) {
        return '<span class="gv-pill"><span class="gv-dot gv-dot--' + (nivel || 'neutro') + '" aria-hidden="true"></span>' + esc(texto) + '</span>';
    }

    function botao(texto, acao, primario) {
        return '<button type="button" class="gv-btn' + (primario ? ' gv-btn--primario' : '') + '" data-gv-acao="' + esc(acao) + '">' + esc(texto) + '</button>';
    }

    function cabecalho(id, titulo, sub, direita) {
        return '<header class="gv-head">'
            + '<div><h3 class="gv-tit" id="' + id + '">' + esc(titulo) + '</h3>'
            + (sub ? '<p class="gv-sub">' + sub + '</p>' : '')
            + '</div>'
            + (direita || '')
            + '</header>';
    }

    function mostrar(id, html) {
        const el = document.getElementById(id);
        if (!el) return null;
        if (html == null) { el.hidden = true; el.innerHTML = ''; return el; }
        el.hidden = false;
        el.innerHTML = html;
        return el;
    }

    // ── Recorte dos dados ───────────────────────────────────────────────────

    function iesDaRede() {
        const lista = [];
        const vistos = new Set();
        const add = (s) => {
            const sigla = String(s || '').trim();
            const k = chave(sigla);
            if (sigla && !vistos.has(k)) { vistos.add(k); lista.push(sigla); }
        };
        (estado.dados.diagnostico || []).forEach(item => { const d = dd(item); add(d.sigla || d.ies || item.id); });
        (estado.dados.governanca_ies || []).forEach(item => add(dd(item).ies));
        return lista;
    }

    function nivelProb(v) {
        const s = semAcento(v).slice(0, 3);
        return s === 'alt' ? 2 : s === 'med' ? 1 : s === 'bai' ? 0 : null;
    }

    function idiomaDe(v) {
        const s = semAcento(v);
        if (s.startsWith('port') || s === 'pt') return 'pt';
        if (s.startsWith('ingl') || s === 'en') return 'en';
        if (s.startsWith('espa') || s === 'es') return 'es';
        return 'outro';
    }

    function anoDe(iso, fallback) {
        const d = parseData(iso);
        return d ? d.getFullYear() : (Number(fallback) || null);
    }

    function extrairRecorte() {
        const D = estado.dados;
        const fIES = chave(estado.filtroIES);
        const fAno = estado.filtroAno ? Number(estado.filtroAno) : null;
        const passaIES = (s) => !fIES || chave(s) === fIES;

        const pei = (D.plano_acao_pei || []).map(item => {
            const d = dd(item);
            return { ies: d.ies || '', k: chave(d.ies), status: d.status || '', _o: item };
        });
        const peiPorIES = {};
        pei.forEach(p => { peiPorIES[p.k] = p; });
        const passaStatus = (k) => !estado.filtroStatusPEI || (peiPorIES[k] && peiPorIES[k].status === estado.filtroStatusPEI);

        const todasIES = iesDaRede();
        const iesLista = todasIES.filter(s => passaIES(s) && passaStatus(chave(s)));

        const govIES = (D.governanca_ies || []).map(item => {
            const d = dd(item);
            return {
                ies: d.ies || '', k: chave(d.ies), ano: Number(d.ano) || null,
                ri: situacaoEstrutura(d.unidade_ri, 'em_inclusao'), riNome: nomeEstrutura(d.unidade_ri),
                centro: situacaoEstrutura(d.centro_linguistico, 'parceria_externa'), centroNome: nomeEstrutura(d.centro_linguistico),
                recursos: Array.from(new Set((Array.isArray(d.recursos) ? d.recursos : []).map(recursoId).filter(Boolean))),
                _o: item,
            };
        });
        const regPorIES = {};
        govIES.forEach(g => {
            if (fAno && g.ano !== fAno) return;
            const atual = regPorIES[g.k];
            if (!atual || (g.ano || 0) > (atual.ano || 0)) regPorIES[g.k] = g;
        });

        const compart = (D.compartilhamento_infraestrutura || []).map(item => {
            const d = dd(item);
            return { cede: chave(d.ies_cedente_id), recebe: chave(d.ies_beneficiaria_id), ano: Number(d.ano) || null, _o: item };
        }).filter(c => !fAno || !c.ano || c.ano === fAno);

        const riscos = (D.riscos || []).map(item => {
            const d = dd(item);
            const st = semAcento(d.status);
            return {
                titulo: d.titulo || '', ies: d.instituicao_id || d.ies || '',
                ano: Number(d.ano_referencia) || null,
                p: nivelProb(d.probabilidade), i: nivelProb(d.impacto),
                status: st.indexOf('mitig') >= 0 ? 'mitigado' : (st.indexOf('monitor') >= 0 ? 'monitoramento' : 'aberto'),
                prazo: d.prazo_mitigacao || '',
                _o: item,
            };
        }).filter(r => (!r.ies || passaIES(r.ies)) && (!fAno || !r.ano || r.ano === fAno));

        const comunic = (D.comunicacao || []).map(item => {
            const d = dd(item);
            const data = d.data_publicacao || d.data || '';
            return {
                ies: d.instituicao_id || d.ies || '', idioma: idiomaDe(d.idioma),
                cita: d.cita_capes === true, linkOk: d.link_ok, ano: anoDe(data, d.ano), _o: item,
            };
        }).filter(c => (!c.ies || passaIES(c.ies)) && (!fAno || !c.ano || c.ano === fAno));

        const marcos = (D.marcos_governanca || []).map(item => {
            const d = dd(item);
            const status = String(d.status_entrega || 'PENDENTE').toUpperCase();
            const dias = typeof d.dias_restantes === 'number' ? d.dias_restantes : diasAte(d.data_limite_capes);
            return {
                tipo: d.tipo_marco, rotulo: ROTULO_MARCO[d.tipo_marco] || String(d.tipo_marco || 'Marco'),
                limite: d.data_limite_capes, status, dias,
                feito: status === 'ENTREGUE' || status === 'APROVADA_CAPES',
                atrasado: status === 'REJEITADA' || (status === 'PENDENTE' && dias != null && dias < 0),
                _o: item,
            };
        }).filter(m => parseData(m.limite)).sort((a, b) => parseData(a.limite) - parseData(b.limite));

        const planoDoc = Array.isArray(D.governanca) ? dd(D.governanca[0]) : dd(D.governanca);
        const secoes = SECOES_PLANO.map(g => ({
            grupo: g.grupo,
            itens: g.itens.map(([campo, rotulo, legado]) => ({
                rotulo, ok: preenchido(planoDoc[campo]) || (legado ? preenchido(planoDoc[legado]) : false),
            })),
        }));
        const preenchidas = secoes.reduce((n, g) => n + g.itens.filter(i => i.ok).length, 0);

        const pessoas = (D.membros || []).map(item => {
            const d = dd(item);
            return {
                nome: d.nome || d.email || '', email: d.email || '', ies: d.ies || d.ies_origem || '',
                cargo: d.cargo || (d.funcao_rede && d.funcao_rede !== d.papel && !ROTULO_PAPEL[d.funcao_rede] ? d.funcao_rede : ''), papel: d.papel || '',
                ativo: d.ativo !== false && semAcento(d.status) !== 'inativo',
            };
        }).filter(p => p.ativo && p.nome && passaIES(p.ies))
            .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

        return {
            todasIES, iesLista, pei, peiPorIES, govIES, regPorIES, compart, riscos, comunic,
            marcos, planoDoc, secoes, preenchidas, pessoas,
            passaIES,
        };
    }

    function baseVazia(r) {
        const semComite = !estado.paridade || !estado.paridade.total_membros_ativos;
        return !r.marcos.length && r.preenchidas === 0 && !r.riscos.length && !r.comunic.length && semComite;
    }

    // ── Roteiro da base vazia ───────────────────────────────────────────────

    function renderOnboarding(r) {
        const nIES = r.todasIES.length;
        const comRegistro = r.todasIES.filter(s => r.govIES.some(g => g.k === chave(s))).length;
        const par = estado.paridade;
        const etapas = [
            {
                feita: nIES > 0 && comRegistro >= nIES,
                titulo: 'Infraestrutura das IES',
                detalhe: comRegistro + ' de ' + nIES + ' IES registradas (unidade de RI, centro de idiomas e recursos).',
                acao: comRegistro ? botao('Revisar', 'aba:governanca_ies') : botao('Registrar', 'cad:governanca_ies'),
                acaoPrimaria: botao('Registrar infraestrutura', 'cad:governanca_ies', true),
            },
            {
                feita: !!(par && par.paridade_completa),
                titulo: 'Comitê Gestor',
                detalhe: par && par.total_membros_ativos
                    ? par.total_membros_ativos + ' de ' + par.meta_membros_comite_gestor + ' membros ativos. São 1 representante da Pró-Reitoria e 1 de Relações Internacionais por IES.'
                    : 'Cadastre 1 representante da Pró-Reitoria e 1 de Relações Internacionais por IES.',
                acao: '<a class="gv-btn" href="' + esc(rota('comite-gestor')) + '">Cadastrar comitê</a>',
                acaoPrimaria: '<a class="gv-btn gv-btn--primario" href="' + esc(rota('comite-gestor')) + '">Cadastrar comitê</a>',
            },
            {
                feita: r.marcos.length > 0,
                titulo: 'Prazos da CAPES',
                detalhe: 'O sistema calcula os prazos dos marcos obrigatórios a partir da data de outorga.',
                acao: botao('Gerar marcos', 'marcos-init'),
                acaoPrimaria: botao('Gerar marcos', 'marcos-init', true),
            },
            {
                feita: r.preenchidas === TOTAL_SECOES,
                titulo: 'Plano de Governança',
                detalhe: r.preenchidas + ' de ' + TOTAL_SECOES + ' itens preenchidos: atribuições, recursos, estratégias transversais e o plano assinado.',
                acao: botao('Preencher plano', 'cad:governanca'),
                acaoPrimaria: botao('Preencher plano', 'cad:governanca', true),
            },
        ];
        const feitas = etapas.filter(e => e.feita).length;
        const proxima = etapas.findIndex(e => !e.feita);

        const html = '<div class="gv-onb">'
            + '<h3 class="gv-onb-tit" id="gv-onb-tit">Falta estruturar a governança da rede</h3>'
            + '<p class="gv-onb-txt">São quatro etapas exigidas pelo edital. Concluídas, esta tela passa a mostrar as pendências, os prazos da CAPES e a situação de cada IES.</p>'
            + '<div class="gv-onb-prog" role="img" aria-label="' + feitas + ' de 4 etapas concluídas">'
            + etapas.map(e => '<span class="' + (e.feita ? 'on' : '') + '"></span>').join('')
            + '</div>'
            + '<ol class="gv-etapas">'
            + etapas.map((e, i) => '<li class="gv-etapa">'
                + (e.feita
                    ? '<span class="gv-etapa-num gv-etapa-num--ok" role="img" aria-label="Concluída">' + icone('check') + '</span>'
                    : '<span class="gv-etapa-num" aria-hidden="true">' + (i + 1) + '</span>')
                + '<div class="gv-etapa-txt"><strong>' + esc(e.titulo) + '</strong><span>' + esc(e.detalhe) + '</span></div>'
                + (i === proxima ? e.acaoPrimaria : e.acao)
                + '</li>').join('')
            + '</ol></div>';
        mostrar('gv-onboarding', html);
    }

    // ── Pendências ──────────────────────────────────────────────────────────

    function coletarPendencias(r) {
        const lista = [];

        r.marcos.filter(m => m.atrasado).forEach(m => {
            lista.push({
                nivel: 'critico', rotuloNivel: 'Atrasado',
                titulo: m.status === 'REJEITADA'
                    ? m.rotulo + ' rejeitado pela CAPES'
                    : m.rotulo + ' venceu há ' + plural(Math.abs(m.dias), 'dia', 'dias') + ' (' + fmtData(m.limite) + ')',
                detalhe: 'Marcos vencidos podem suspender a liberação de recursos.',
                acao: botao('Registrar entrega', 'aba:marcos_governanca'),
            });
        });
        r.marcos.filter(m => !m.feito && !m.atrasado && m.dias != null && m.dias <= DIAS_URGENTE).forEach(m => {
            lista.push({
                nivel: 'critico', rotuloNivel: 'Urgente',
                titulo: m.rotulo + (m.dias === 0 ? ' vence hoje' : ' vence em ' + plural(m.dias, 'dia', 'dias')) + ' (' + fmtData(m.limite) + ')',
                detalhe: m.tipo === 'ATA_INICIAL_60_DIAS'
                    ? 'Prazo de 60 dias após a outorga. O atraso pode suspender a liberação de recursos.'
                    : 'Prazo de entrega à CAPES.',
                acao: botao('Registrar entrega', 'aba:marcos_governanca'),
            });
        });

        const par = estado.paridade;
        if (par) {
            if (!par.total_membros_ativos) {
                lista.push({
                    nivel: 'aviso', rotuloNivel: 'Pendente',
                    titulo: 'Comitê Gestor sem membros cadastrados',
                    detalhe: 'O edital exige 1 representante da Pró-Reitoria e 1 de Relações Internacionais por IES.',
                    acao: '<a class="gv-btn" href="' + esc(rota('comite-gestor')) + '">Cadastrar comitê</a>',
                });
            } else if (!par.paridade_completa) {
                const det = (par.detalhes_por_ies || []).filter(x => !x.completo && r.passaIES(x.ies));
                const semRI = det.filter(x => !x.possui_ri).map(x => x.ies);
                const semPR = det.filter(x => !x.possui_prpg).map(x => x.ies);
                const partes = [];
                if (semPR.length) partes.push(listaNatural(semPR) + ' sem representante da Pró-Reitoria');
                if (semRI.length) partes.push(listaNatural(semRI) + ' sem representante de Relações Internacionais');
                if (partes.length) {
                    lista.push({
                        nivel: 'aviso', rotuloNivel: 'Pendente',
                        titulo: 'Comitê Gestor sem paridade',
                        detalhe: partes.join('; ') + '.',
                        acao: '<a class="gv-btn" href="' + esc(rota('comite-gestor')) + '">Indicar membros</a>',
                    });
                }
            }
        }

        if (r.preenchidas < TOTAL_SECOES) {
            const vazias = TOTAL_SECOES - r.preenchidas;
            lista.push({
                nivel: 'aviso', rotuloNivel: 'Pendente',
                titulo: 'Plano de Governança com ' + vazias + ' de ' + TOTAL_SECOES + ' itens em branco',
                detalhe: 'Faltam: ' + r.secoes.filter(g => g.itens.some(i => !i.ok)).map(g => g.grupo.toLowerCase()).join(', ') + '.',
                acao: botao('Preencher plano', 'cad:governanca'),
            });
        }

        const semPEI = r.iesLista.filter(s => {
            const p = r.peiPorIES[chave(s)];
            return !p || p.status === 'Não possui';
        });
        if (semPEI.length) {
            lista.push({
                nivel: 'aviso', rotuloNivel: 'Pendente',
                titulo: semPEI.length === 1 ? 'PEI da ' + semPEI[0] + ' não enviado' : 'PEI não enviado por ' + plural(semPEI.length, 'IES', 'IES'),
                detalhe: semPEI.length === 1
                    ? 'Cada IES precisa de um Plano Estratégico de Internacionalização com anuência.'
                    : listaNatural(semPEI) + '.',
                acao: botao('Cadastrar PEI', 'cad:plano_acao_pei'),
            });
        }

        r.riscos.filter(x => x.p === 2 && x.i === 2 && x.status !== 'mitigado').forEach(x => {
            lista.push({
                nivel: 'aviso', rotuloNivel: 'Risco',
                titulo: 'Risco crítico: ' + x.titulo,
                detalhe: 'Probabilidade alta e impacto alto' + (x.prazo ? ' · mitigação prevista até ' + fmtData(x.prazo) : ' · sem prazo de mitigação') + '.',
                acao: botao('Ver risco', 'aba:riscos'),
            });
        });

        const quebrados = r.comunic.filter(c => c.linkOk === false).length;
        if (quebrados) {
            lista.push({
                nivel: 'aviso', rotuloNivel: 'Pendente',
                titulo: plural(quebrados, 'link de comunicação fora do ar', 'links de comunicação fora do ar'),
                detalhe: 'A comprovação das ações de divulgação depende do link público.',
                acao: botao('Ver ações', 'aba:comunicacao'),
            });
        }

        const peso = { critico: 0, aviso: 1 };
        return lista.sort((a, b) => peso[a.nivel] - peso[b.nivel]);
    }

    function renderPendencias(r) {
        const lista = coletarPendencias(r);
        let corpo;
        if (!lista.length) {
            const prox = r.marcos.find(m => !m.feito && m.dias != null && m.dias >= 0);
            corpo = '<p class="gv-vazio">Nenhuma pendência com o edital.'
                + (prox ? ' Próximo marco: ' + esc(prox.rotulo) + ', em ' + esc(fmtData(prox.limite)) + '.' : '')
                + '</p>';
        } else {
            corpo = '<ul class="gv-pend">' + lista.map(p => '<li>'
                + '<span class="gv-pend-nivel">' + pill(p.rotuloNivel, p.nivel) + '</span>'
                + '<div class="gv-pend-txt"><strong>' + esc(p.titulo) + '</strong><span>' + esc(p.detalhe) + '</span></div>'
                + p.acao
                + '</li>').join('') + '</ul>';
        }
        mostrar('gv-pendencias', cabecalho('gv-pend-tit', 'Pendências com o edital' + (lista.length ? ' · ' + lista.length : '')) + corpo);
    }

    // ── Prazos CAPES ────────────────────────────────────────────────────────

    function renderPrazos(r) {
        if (!r.marcos.length) { mostrar('gv-prazos', null); return; }
        const datas = r.marcos.map(m => parseData(m.limite));
        const h = hoje();
        const ini = new Date(Math.min(h, datas[0]) - 30 * 86400000);
        const fim = new Date(Math.max(h, datas[datas.length - 1]) + 30 * 86400000);
        const pos = (d) => ((d - ini) / (fim - ini) * 100).toFixed(2) + '%';

        const anos = [];
        for (let a = ini.getFullYear() + 1; a <= fim.getFullYear(); a++) anos.push(a);

        const entregues = r.marcos.filter(m => m.feito).length;
        const estadoMarco = (m) => m.feito ? ['feito', 'entregue']
            : m.atrasado ? ['atrasado', m.status === 'REJEITADA' ? 'rejeitado' : 'atrasado']
                : (m.dias != null && m.dias <= DIAS_URGENTE) ? ['urgente', 'vence em ' + plural(m.dias, 'dia', 'dias')]
                    : ['pendente', 'pendente'];

        const linha = '<div class="gv-tl-scroll"><div class="gv-tl" aria-hidden="true">'
            + '<div class="gv-tl-eixo"></div>'
            + '<div class="gv-tl-passado" style="width:' + pos(h) + '"></div>'
            + anos.map(a => {
                const p = pos(new Date(a, 0, 1));
                return '<span class="gv-tl-tick" style="left:' + p + '"></span><span class="gv-tl-ano" style="left:' + p + '">' + a + '</span>';
            }).join('')
            + '<span class="gv-tl-hoje" style="left:' + pos(h) + '">Hoje</span>'
            + r.marcos.map((m, i) => {
                const p = pos(parseData(m.limite));
                const [cls] = estadoMarco(m);
                return '<span class="gv-tl-dot gv-tl-dot--' + cls + '" style="left:' + p + '"></span>'
                    + '<span class="gv-tl-lab ' + (i % 2 ? 'gv-tl-lab--baixo' : 'gv-tl-lab--cima') + '" style="left:' + p + '"><b>' + esc(m.rotulo) + '</b>' + esc(fmtData(m.limite)) + '</span>';
            }).join('')
            + '</div></div>';

        // Versão em lista para leitores de tela.
        const listaSR = '<ol class="gv-sr">' + r.marcos.map(m => '<li>' + esc(m.rotulo) + ': ' + esc(fmtData(m.limite)) + ', ' + esc(estadoMarco(m)[1]) + '</li>').join('') + '</ol>';

        mostrar('gv-prazos', cabecalho('gv-prazos-tit', 'Prazos CAPES do projeto',
            esc(entregues + ' de ' + r.marcos.length + ' marcos entregues'),
            botao('Ver marcos', 'aba:marcos_governanca')) + linha + listaSR);
    }

    // ── Pessoas da rede ─────────────────────────────────────────────────────

    function pessoasFiltradas(r) {
        const q = semAcento(estado.busca);
        return r.pessoas.filter(p => (!estado.grupoPessoas || p.papel === estado.grupoPessoas)
            && (!q || semAcento(p.nome + ' ' + p.ies + ' ' + p.cargo + ' ' + p.email).indexOf(q) >= 0));
    }

    function htmlListaPessoas(r) {
        const todas = pessoasFiltradas(r);
        if (!todas.length) return '<p class="gv-vazio">Ninguém encontrado com esse filtro.</p>';
        const vis = estado.pessoasExpandido ? todas : todas.slice(0, PESSOAS_VISIVEIS);
        const iniciais = (n) => n.split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase();
        return '<ul class="gv-pessoas">' + vis.map(p => '<li>'
            + '<span class="gv-avatar" aria-hidden="true">' + esc(iniciais(p.nome)) + '</span>'
            + '<div class="gv-pessoa-txt"><strong>' + esc(p.nome) + (p.ies ? ' <span>· ' + esc(p.ies) + '</span>' : '') + '</strong>'
            + '<span>' + esc([p.cargo, ROTULO_PAPEL[p.papel] || p.papel].filter(Boolean).join(' · ')) + '</span></div>'
            + (p.email
                ? '<a class="gv-email" href="mailto:' + esc(p.email) + '">' + esc(p.email) + '</a>'
                + '<button type="button" class="gv-btn-ico" data-gv-acao="copiar:' + esc(p.email) + '" aria-label="Copiar e-mail de ' + esc(p.nome) + '" title="Copiar e-mail">' + icone('copiar') + '</button>'
                : '')
            + '</li>').join('') + '</ul>'
            + (todas.length > PESSOAS_VISIVEIS
                ? '<div class="gv-mais">' + botao(estado.pessoasExpandido ? 'Mostrar menos' : 'Ver todas (' + todas.length + ')', 'pessoas-mais') + '</div>'
                : '');
    }

    function renderPessoas(r) {
        if (!r.pessoas.length) { mostrar('gv-pessoas', null); return; }
        const grupos = Object.keys(ROTULO_PAPEL).filter(p => r.pessoas.some(x => x.papel === p));
        const chips = [['', 'Todos']].concat(grupos.map(g => [g, ROTULO_PAPEL[g]]));
        const html = cabecalho('gv-pessoas-tit', 'Pessoas da rede', esc(plural(r.pessoas.length, 'pessoa', 'pessoas') + ' com acesso ativo'))
            + '<label class="gv-sr" for="gv-busca-pessoa">Buscar por nome, IES, cargo ou e-mail</label>'
            + '<input type="search" id="gv-busca-pessoa" class="gv-busca" placeholder="Buscar por nome, IES, cargo ou e-mail" value="' + esc(estado.busca) + '" autocomplete="off">'
            + '<div class="gv-chips" role="group" aria-label="Filtrar por papel">'
            + chips.map(([v, rot]) => '<button type="button" class="gv-chip' + (estado.grupoPessoas === v ? ' on' : '') + '" aria-pressed="' + (estado.grupoPessoas === v) + '" data-gv-acao="grupo:' + esc(v) + '">' + esc(rot) + '</button>').join('')
            + '</div>'
            + '<div id="gv-pessoas-lista">' + htmlListaPessoas(r) + '</div>';
        mostrar('gv-pessoas', html);
    }

    // ── Plano de Governança ─────────────────────────────────────────────────

    function renderPlano(r) {
        const pct = Math.round(r.preenchidas / TOTAL_SECOES * 100);
        const html = cabecalho('gv-plano-tit', 'Plano de Governança', esc(r.preenchidas + ' de ' + TOTAL_SECOES + ' itens preenchidos'), botao(r.preenchidas ? 'Editar' : 'Preencher', 'cad:governanca'))
            + '<div class="gv-barra" role="img" aria-label="' + r.preenchidas + ' de ' + TOTAL_SECOES + ' itens preenchidos"><span style="width:' + pct + '%"></span></div>'
            + r.secoes.map(g => '<div class="gv-plano-grupo"><h4>' + esc(g.grupo) + '</h4><ul>'
                + g.itens.map(i => '<li class="' + (i.ok ? 'ok' : '') + '">'
                    + '<span role="img" aria-label="' + (i.ok ? 'Preenchida' : 'Em branco') + '">' + icone(i.ok ? 'check' : 'circulo') + '</span>'
                    + esc(i.rotulo) + '</li>').join('')
                + '</ul></div>').join('');
        mostrar('gv-plano', html);
    }

    // ── Infraestrutura das IES ──────────────────────────────────────────────

    function marca(valor, nome) {
        // valor: true | 'parcial' | false | null (sem registro)
        if (valor == null) return '<span class="gv-m gv-m--nd" role="img" aria-label="' + esc(nome) + ': sem registro">–</span>';
        const cls = valor === true ? 'on' : valor === 'parcial' ? 'parcial' : 'off';
        const txt = valor === true ? 'possui' : valor === 'parcial' ? 'parcialmente' : 'não possui';
        return '<span class="gv-m gv-m--' + cls + '" role="img" aria-label="' + esc(nome + ': ' + txt) + '"></span>';
    }

    function renderInfra(r) {
        if (!r.todasIES.length) {
            mostrar('gv-infra', cabecalho('gv-infra-tit', 'Infraestrutura das IES') + '<p class="gv-vazio">Nenhuma IES cadastrada na rede.</p>');
            return;
        }
        const legenda = '<div class="gv-legenda" aria-hidden="true">'
            + '<span><span class="gv-m gv-m--on"></span>Possui</span>'
            + '<span><span class="gv-m gv-m--parcial"></span>Parcial</span>'
            + '<span><span class="gv-m gv-m--off"></span>Não possui</span>'
            + '</div>';

        const linhas = r.iesLista.map(sigla => {
            const k = chave(sigla);
            const reg = r.regPorIES[k];
            const ri = reg ? reg.ri : null;
            const cl = reg ? reg.centro : null;
            const cede = r.compart.filter(c => c.cede === k).length;
            const recebe = r.compart.filter(c => c.recebe === k).length;
            const comp = [cede ? 'cede ' + cede : '', recebe ? 'recebe ' + recebe : ''].filter(Boolean).join(' · ');
            const p = r.peiPorIES[k];
            const st = p ? (PEI_STATUS[p.status] || { rotulo: p.status || 'Sem situação', nivel: 'neutro' }) : { rotulo: 'Não enviado', nivel: 'critico' };
            return '<tr>'
                + '<th scope="row">' + esc(sigla) + (reg && reg.ano ? '<span class="gv-ano">' + reg.ano + '</span>' : '') + '</th>'
                + '<td class="c" title="' + esc(reg && reg.riNome || '') + '">' + marca(ri, 'Unidade de RI' + (reg && reg.riNome ? ' (' + reg.riNome + ')' : '')) + '</td>'
                + '<td class="c" title="' + esc(reg && reg.centroNome || '') + '">' + marca(cl, 'Centro de idiomas' + (reg && reg.centroNome ? ' (' + reg.centroNome + ')' : '')) + '</td>'
                + '<td class="gv-sep"></td>'
                + RECURSOS.map(([id, rot]) => '<td class="c">' + marca(reg ? reg.recursos.indexOf(id) >= 0 : null, rot) + '</td>').join('')
                + '<td class="n">' + (reg ? reg.recursos.length + '/' + RECURSOS.length : '–') + '</td>'
                + '<td class="' + (comp ? '' : 'mudo') + '">' + esc(comp || '—') + '</td>'
                + '<td>' + pill(st.rotulo, st.nivel) + '</td>'
                + '</tr>';
        }).join('');

        const comRI = r.iesLista.filter(s => { const g = r.regPorIES[chave(s)]; return g && g.ri === true; }).length;
        const comCL = r.iesLista.filter(s => { const g = r.regPorIES[chave(s)]; return g && g.centro === true; }).length;

        const html = '<header class="gv-head"><div>'
            + '<h3 class="gv-tit" id="gv-infra-tit">Infraestrutura das IES</h3>'
            + '<p class="gv-sub">' + esc(comRI + ' de ' + r.iesLista.length + ' com unidade de RI · ' + comCL + ' com centro de idiomas') + '</p>'
            + '</div>' + legenda + '</header>'
            + (r.iesLista.length ? '<div class="gv-tabela-scroll"><table class="gv-infra">'
                + '<thead><tr class="gv-grupo">'
                + '<td></td><th scope="colgroup" colspan="2">Estrutura</th><td></td>'
                + '<th scope="colgroup" colspan="' + RECURSOS.length + '">Recursos de internacionalização</th><td colspan="3"></td>'
                + '</tr><tr>'
                + '<th scope="col" class="l">IES</th>'
                + '<th scope="col">Unidade de RI</th><th scope="col">Centro de idiomas</th><td class="gv-sep"></td>'
                + RECURSOS.map(([, rot]) => '<th scope="col">' + esc(rot) + '</th>').join('')
                + '<th scope="col" class="n">Total</th><th scope="col" class="l">Compartilha</th><th scope="col" class="l">PEI</th>'
                + '</tr></thead><tbody>' + linhas + '</tbody></table></div>'
                : '<p class="gv-vazio">Nenhuma IES corresponde aos filtros.</p>');
        mostrar('gv-infra', html);
    }

    // ── Riscos ──────────────────────────────────────────────────────────────

    function renderRiscos(r) {
        const cad = botao(r.riscos.length ? 'Ver riscos' : 'Mapear riscos', r.riscos.length ? 'aba:riscos' : 'cad:riscos');
        if (!r.riscos.length) {
            mostrar('gv-riscos', cabecalho('gv-riscos-tit', 'Riscos', 'Nenhum risco mapeado', cad)
                + '<p class="gv-vazio">O edital pede a matriz de riscos com plano de mitigação.</p>');
            return;
        }
        const mitigados = r.riscos.filter(x => x.status === 'mitigado').length;
        const monit = r.riscos.filter(x => x.status === 'monitoramento').length;
        const semClasse = r.riscos.filter(x => x.p == null || x.i == null).length;
        const conta = (p, i) => r.riscos.filter(x => x.p === p && x.i === i).length;
        const rotP = ['Baixa', 'Média', 'Alta'];
        let grade = '';
        [2, 1, 0].forEach(p => {
            grade += '<span class="gv-rg-lab">' + rotP[p] + '</span>';
            [0, 1, 2].forEach(i => {
                const n = conta(p, i);
                const nivel = Math.min(3, p + i === 4 ? 3 : p + i >= 3 ? 2 : p + i >= 2 ? 1 : 0);
                grade += '<span class="gv-rg-cel gv-rg-' + nivel + '" role="img" aria-label="Probabilidade ' + rotP[p].toLowerCase() + ', impacto ' + ['baixo', 'médio', 'alto'][i] + ': ' + n + '">' + (n || '–') + '</span>';
            });
        });
        grade += '<span></span><span class="gv-rg-eixo">Impacto baixo</span><span class="gv-rg-eixo">Médio</span><span class="gv-rg-eixo">Alto</span>';

        const abertos = r.riscos.filter(x => x.status !== 'mitigado' && x.p != null && x.i != null)
            .sort((a, b) => (b.p + b.i) - (a.p + a.i));
        const top = abertos[0];
        const destaque = top && top.p + top.i >= 3
            ? '<div class="gv-destaque">' + pill(top.p + top.i === 4 ? 'Crítico' : 'Alto', top.p + top.i === 4 ? 'critico' : 'aviso')
                + '<div><strong>' + esc(top.titulo) + '</strong><span>Probabilidade ' + rotP[top.p].toLowerCase() + ', impacto ' + ['baixo', 'médio', 'alto'][top.i]
                + (top.prazo ? ' · mitigação prevista até ' + esc(fmtData(top.prazo)) : '') + '</span></div></div>'
            : '';

        const sub = plural(r.riscos.length, 'mapeado', 'mapeados') + ' · ' + plural(mitigados, 'mitigado', 'mitigados') + ' · ' + monit + ' em monitoramento'
            + (semClasse ? ' · ' + semClasse + ' sem classificação' : '');
        mostrar('gv-riscos', cabecalho('gv-riscos-tit', 'Riscos', esc(sub), cad)
            + '<div class="gv-rg" aria-label="Matriz de probabilidade por impacto">' + grade + '</div>' + destaque);
    }

    // ── Comunicação ─────────────────────────────────────────────────────────

    function renderComunicacao(r) {
        if (!r.comunic.length) {
            mostrar('gv-comunicacao', cabecalho('gv-com-tit', 'Comunicação e divulgação', 'Nenhuma ação registrada', botao('Registrar ação', 'cad:comunicacao'))
                + '<p class="gv-vazio">Registre notícias, posts e eventos da rede, indicando o idioma e se citam a CAPES.</p>');
            return;
        }
        const idiomas = [['pt', 'Português'], ['en', 'Inglês'], ['es', 'Espanhol'], ['outro', 'Outro']];
        const cont = {};
        r.comunic.forEach(c => { cont[c.idioma] = (cont[c.idioma] || 0) + 1; });
        const max = Math.max(1, ...Object.values(cont));
        const cita = r.comunic.filter(c => c.cita).length;
        const quebrados = r.comunic.filter(c => c.linkOk === false).length;
        const html = cabecalho('gv-com-tit', 'Comunicação e divulgação', esc(plural(r.comunic.length, 'ação registrada', 'ações registradas')), botao('Ver ações', 'aba:comunicacao'))
            + '<div class="gv-barras">' + idiomas.map(([k, rot]) => {
                const n = cont[k] || 0;
                return '<div class="gv-barra-linha"><span>' + rot + '</span>'
                    + '<div class="gv-barra" role="img" aria-label="' + rot + ': ' + n + '"><span style="width:' + (n / max * 100) + '%"></span></div>'
                    + '<span class="n">' + n + '</span></div>';
            }).join('') + '</div>'
            + '<div class="gv-pills">' + pill(cita + ' de ' + r.comunic.length + ' citam a CAPES', cita === r.comunic.length ? 'ok' : 'neutro')
            + (quebrados ? pill(plural(quebrados, 'link fora do ar', 'links fora do ar'), 'critico') : '') + '</div>';
        mostrar('gv-comunicacao', html);
    }

    // ── Registros (abas) ────────────────────────────────────────────────────

    function docsPorColecao(r) {
        return {
            plano_acao_pei: r.pei.filter(p => r.iesLista.some(s => chave(s) === p.k)).map(p => p._o),
            governanca_ies: r.govIES.filter(g => r.iesLista.some(s => chave(s) === g.k) && (!estado.filtroAno || g.ano === Number(estado.filtroAno))).map(g => g._o),
            compartilhamento_infraestrutura: r.compart.filter(c => !estado.filtroIES || c.cede === chave(estado.filtroIES) || c.recebe === chave(estado.filtroIES)).map(c => c._o),
            riscos: r.riscos.map(x => x._o),
            comunicacao: r.comunic.map(c => c._o),
        };
    }

    function renderAbas(r) {
        const nav = document.getElementById('gov-tabs-nav');
        if (!nav) return;
        const docs = docsPorColecao(r);
        const total = (col) => {
            if (docs[col]) return docs[col].length;
            if (col === 'governanca') return r.preenchidas + '/' + TOTAL_SECOES;
            return (estado.dados[col] || []).length;
        };
        nav.innerHTML = estado.colecoesBlocos.map((col, i) => {
            const ativo = i === estado.abaAtiva;
            return '<button type="button" class="ioc-tab-btn' + (ativo ? ' active' : '') + '" data-tab="' + i + '" role="tab"'
                + ' aria-selected="' + ativo + '" tabindex="' + (ativo ? 0 : -1) + '" id="gov-tab-btn-' + i + '" aria-controls="bloco-' + i + '">'
                + esc(ROTULO_ABA[col] || col) + ' <span class="ioc-tab-count">' + esc(total(col)) + '</span></button>';
        }).join('');

        if (typeof estado.atualizarBlocos === 'function') {
            estado.atualizarBlocos(estado.colecoesBlocos.map(col => {
                if (docs[col]) return { docs: docs[col], totalOriginal: (estado.dados[col] || []).length };
                return null; // mantém os documentos originais da coleção
            }));
        }
    }

    function ativarAba(idx, focar) {
        estado.abaAtiva = Number(idx) || 0;
        const nav = document.getElementById('gov-tabs-nav');
        if (nav) {
            nav.querySelectorAll('.ioc-tab-btn').forEach(btn => {
                const ativo = Number(btn.getAttribute('data-tab')) === estado.abaAtiva;
                btn.classList.toggle('active', ativo);
                btn.setAttribute('aria-selected', ativo ? 'true' : 'false');
                btn.tabIndex = ativo ? 0 : -1;
                if (ativo && focar) btn.focus();
            });
        }
        document.querySelectorAll('#dm-blocos > .dm-bloco').forEach((sec, i) => {
            sec.classList.toggle('ioc-bloco-ativo', i === estado.abaAtiva);
            sec.setAttribute('role', 'tabpanel');
            sec.setAttribute('aria-labelledby', 'gov-tab-btn-' + i);
        });
    }

    function abrirAba(colecao) {
        const i = estado.colecoesBlocos.indexOf(colecao);
        if (i < 0) return;
        ativarAba(i);
        const sec = document.getElementById('gov-tabs-secao');
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function cadastrar(colecao) {
        if (typeof window.CGT_GOV_CADASTRAR === 'function') {
            abrirAba(colecao);
            window.CGT_GOV_CADASTRAR(colecao);
        } else {
            abrirAba(colecao);
        }
    }

    // ── Filtros ─────────────────────────────────────────────────────────────

    function popularFiltros(r) {
        const selIES = document.getElementById('gov-filtro-ies');
        if (selIES) {
            selIES.innerHTML = '<option value="">Todas as IES (' + r.todasIES.length + ')</option>'
                + r.todasIES.map(s => '<option value="' + esc(s) + '">' + esc(s) + '</option>').join('');
            selIES.value = estado.filtroIES;
        }
        const selAno = document.getElementById('gov-filtro-ano');
        if (selAno) {
            const anos = new Set();
            r.govIES.forEach(g => g.ano && anos.add(g.ano));
            (estado.dados.comunicacao || []).forEach(c => { const d = dd(c); const a = anoDe(d.data_publicacao || d.data, d.ano); if (a) anos.add(a); });
            const lista = Array.from(anos).sort((a, b) => b - a);
            selAno.innerHTML = '<option value="">Ano mais recente de cada IES</option>'
                + lista.map(a => '<option value="' + a + '">' + a + '</option>').join('');
            selAno.value = estado.filtroAno;
        }
        const selSt = document.getElementById('gov-filtro-status');
        if (selSt) selSt.value = estado.filtroStatusPEI;
    }

    function contarFiltros() { return [estado.filtroIES, estado.filtroAno, estado.filtroStatusPEI].filter(Boolean).length; }

    function atualizarBotaoFiltros() {
        const btn = document.getElementById('gov-filtros-toggle');
        const painel = document.getElementById('gov-filtros-bar');
        const n = contarFiltros();
        if (btn) {
            const badge = btn.querySelector('.cg-filtros-badge');
            if (badge) {
                if (n) { badge.textContent = n; badge.removeAttribute('hidden'); badge.setAttribute('aria-label', n + (n === 1 ? ' filtro ativo' : ' filtros ativos')); }
                else { badge.textContent = ''; badge.setAttribute('hidden', ''); }
            }
            btn.classList.toggle('cg-toggle-ativo', n > 0);
            btn.setAttribute('aria-expanded', estado.filtroAberto ? 'true' : 'false');
        }
        if (painel) {
            painel.classList.toggle('cg-filtros-aberta', estado.filtroAberto);
            painel.setAttribute('aria-hidden', estado.filtroAberto ? 'false' : 'true');
        }
    }

    function injetarBotaoFiltros() {
        if (document.getElementById('gov-filtros-toggle')) return;
        const acoes = document.querySelector('.cgt-topbar-acoes');
        if (!acoes) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'gov-filtros-toggle';
        btn.className = 'cg-filtros-toggle-btn';
        btn.setAttribute('aria-controls', 'gov-filtros-bar');
        btn.setAttribute('aria-expanded', 'false');
        btn.innerHTML = '<svg class="cg-filtros-toggle-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true">'
            + '<path d="M2 4h12"/><path d="M5 8h6"/><path d="M7 12h2"/></svg>'
            + '<span>Filtros</span><span class="cg-filtros-badge" hidden role="status" aria-atomic="true"></span>';
        btn.addEventListener('click', () => { estado.filtroAberto = !estado.filtroAberto; atualizarBotaoFiltros(); });
        acoes.prepend(btn);
    }

    function renderChips() {
        const host = document.getElementById('gov-chips-ativos');
        const limpar = document.getElementById('gov-btn-limpar');
        const chips = [];
        if (estado.filtroIES) chips.push(['ies', 'IES: ' + estado.filtroIES]);
        if (estado.filtroAno) chips.push(['ano', 'Ano: ' + estado.filtroAno]);
        if (estado.filtroStatusPEI) chips.push(['status', 'PEI: ' + estado.filtroStatusPEI]);
        if (host) {
            host.innerHTML = chips.map(([t, rot]) => '<span class="cv-chip">' + esc(rot)
                + '<button type="button" class="cv-chip-x" data-gv-acao="limpar:' + t + '" aria-label="Remover filtro ' + esc(rot) + '">&times;</button></span>').join('');
        }
        if (limpar) limpar.style.display = chips.length ? '' : 'none';
    }

    // ── Ações ───────────────────────────────────────────────────────────────

    async function gerarMarcos(btn) {
        if (btn) { btn.disabled = true; btn.textContent = 'Gerando…'; }
        try {
            await api('/api/governanca/' + encodeURIComponent(rede()) + '/marcos/inicializar', { method: 'POST' });
            window.location.reload();
        } catch (e) {
            console.warn('[governanca] falha ao gerar marcos', e);
            if (btn) { btn.disabled = false; btn.textContent = 'Gerar marcos'; }
            alertar('Não foi possível gerar os marcos. Verifique se a data de outorga está configurada.');
        }
    }

    function alertar(msg) {
        let el = document.getElementById('gv-aviso');
        if (!el) {
            el = document.createElement('div');
            el.id = 'gv-aviso';
            el.className = 'gv-aviso';
            el.setAttribute('role', 'status');
            document.body.appendChild(el);
        }
        el.textContent = msg;
        el.classList.add('on');
        clearTimeout(el._t);
        el._t = setTimeout(() => el.classList.remove('on'), 4000);
    }

    function aoClicar(ev) {
        const alvo = ev.target.closest('[data-gv-acao]');
        if (!alvo) return;
        const acao = alvo.getAttribute('data-gv-acao');
        const [tipo, ...resto] = acao.split(':');
        const arg = resto.join(':');
        if (tipo === 'aba') abrirAba(arg);
        else if (tipo === 'cad') cadastrar(arg);
        else if (tipo === 'marcos-init') gerarMarcos(alvo);
        else if (tipo === 'copiar') {
            const ok = () => alertar('E-mail copiado: ' + arg);
            if (navigator.clipboard) navigator.clipboard.writeText(arg).then(ok, () => alertar(arg));
            else alertar(arg);
        } else if (tipo === 'grupo') {
            estado.grupoPessoas = arg;
            estado.pessoasExpandido = false;
            renderPessoas(estado.recorte);
        } else if (tipo === 'pessoas-mais') {
            estado.pessoasExpandido = !estado.pessoasExpandido;
            const lista = document.getElementById('gv-pessoas-lista');
            if (lista) lista.innerHTML = htmlListaPessoas(estado.recorte);
        } else if (tipo === 'limpar') {
            if (arg === 'ies') estado.filtroIES = '';
            if (arg === 'ano') estado.filtroAno = '';
            if (arg === 'status') estado.filtroStatusPEI = '';
            atualizarTudo();
        }
    }

    function ligarEventos() {
        if (estado.inicializado) return;
        estado.inicializado = true;
        injetarBotaoFiltros();

        const main = document.getElementById('conteudo');
        if (main) {
            main.addEventListener('click', aoClicar);
            main.addEventListener('input', (ev) => {
                if (ev.target && ev.target.id === 'gv-busca-pessoa') {
                    estado.busca = ev.target.value;
                    const lista = document.getElementById('gv-pessoas-lista');
                    if (lista) lista.innerHTML = htmlListaPessoas(estado.recorte);
                }
            });
        }

        const liga = (id, campo) => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('change', () => { estado[campo] = el.value; atualizarTudo(); });
        };
        liga('gov-filtro-ies', 'filtroIES');
        liga('gov-filtro-ano', 'filtroAno');
        liga('gov-filtro-status', 'filtroStatusPEI');
        const limpar = document.getElementById('gov-btn-limpar');
        if (limpar) limpar.addEventListener('click', () => {
            estado.filtroIES = ''; estado.filtroAno = ''; estado.filtroStatusPEI = '';
            atualizarTudo();
        });

        const nav = document.getElementById('gov-tabs-nav');
        if (nav) {
            nav.addEventListener('click', (ev) => {
                const btn = ev.target.closest('.ioc-tab-btn');
                if (btn) ativarAba(btn.getAttribute('data-tab'));
            });
            nav.addEventListener('keydown', (ev) => {
                const n = estado.colecoesBlocos.length;
                if (!n) return;
                let alvo = null;
                if (ev.key === 'ArrowRight') alvo = (estado.abaAtiva + 1) % n;
                else if (ev.key === 'ArrowLeft') alvo = (estado.abaAtiva - 1 + n) % n;
                else if (ev.key === 'Home') alvo = 0;
                else if (ev.key === 'End') alvo = n - 1;
                if (alvo != null) { ev.preventDefault(); ativarAba(alvo, true); }
            });
        }
    }

    // ── Orquestração ────────────────────────────────────────────────────────

    function renderSintese(r) {
        const vazia = baseVazia(r);
        if (vazia) {
            renderOnboarding(r);
            ['gv-pendencias', 'gv-prazos', 'gv-plano', 'gv-riscos', 'gv-comunicacao'].forEach(id => mostrar(id, null));
        } else {
            mostrar('gv-onboarding', null);
            renderPendencias(r);
            renderPrazos(r);
            renderPlano(r);
            renderRiscos(r);
            renderComunicacao(r);
        }
        renderPessoas(r);
        renderInfra(r);
    }

    function atualizarTudo() {
        const r = extrairRecorte();
        estado.recorte = r;
        popularFiltros(r);
        renderChips();
        atualizarBotaoFiltros();
        renderSintese(r);
        renderAbas(r);
        ativarAba(estado.abaAtiva);
    }

    async function carregarParidade() {
        const r = rede();
        if (!r) return;
        try {
            estado.paridade = await api('/api/governanca/' + encodeURIComponent(r) + '/comites/paridade');
        } catch (e) {
            estado.paridade = null;
            return;
        }
        if (estado.recorte) renderSintese(estado.recorte);
    }

    window.CGT_ATUALIZAR_GOVERNANCA = function (dados, opcoes) {
        estado.dados = dados || {};
        if (opcoes && typeof opcoes.atualizarBlocos === 'function') estado.atualizarBlocos = opcoes.atualizarBlocos;
        if (opcoes && Array.isArray(opcoes.colecoesBlocos)) estado.colecoesBlocos = opcoes.colecoesBlocos;
        if (estado.abaAtiva >= estado.colecoesBlocos.length) estado.abaAtiva = 0;
        ligarEventos();
        atualizarTudo();
        carregarParidade();
    };
})();
