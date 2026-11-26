(function () {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);


    // Os 10 recursos do formulário de governanca_ies. Registros importados da
    // proposta gravaram o rótulo por extenso em vez do código: recursoId() aceita os dois.
    const RECURSOS = [
        ['escritorio_ri', tr('Escritório de RI')],
        ['laboratorio_linguas', tr('Laboratório de línguas')],
        ['centro_apoio', tr('Apoio ao estrangeiro')],
        ['coil', tr('COIL')],
        ['plataformas', tr('Plataformas de mobilidade')],
        ['repositorios', tr('Repositórios')],
        ['prog_mobilidade', tr('Programas de mobilidade')],
        ['delegacoes', tr('Delegações')],
        ['imersao', tr('Imersão cultural')],
        ['boas_vindas', tr('Boas-vindas')],
    ];

    // Seções do Plano de Governança: os campos obrigatórios do formulário
    // plano_governanca_rede (cadastro-campos.js). O terceiro item, quando
    // existe, é o nome legado que o frontend antigo usava para o campo.
    const SECOES_PLANO = [
        { grupo: tr('Instâncias e recursos'), itens: [
            ['organograma_deliberativo', tr('Organograma deliberativo e atribuições')],
            ['politica_distribuicao_recursos', tr('Distribuição equitativa de recursos'), 'distribuicao_equitativa'],
            ['contrapartidas_institucionais', tr('Contrapartidas institucionais')],
        ] },
        { grupo: tr('Estratégias transversais'), itens: [
            ['diretrizes_inclusao_assimetrias', tr('Inclusão e redução de assimetrias'), 'estrategias'],
            ['plano_comunicacao_difusao', tr('Comunicação e difusão científica'), 'estrategias_comunicacao_divulgacao'],
            ['gestao_riscos_mitigacao', tr('Gestão de riscos, controle e mitigação'), 'gestao_riscos_estrategia'],
        ] },
        { grupo: tr('Formalização'), itens: [
            ['arquivo_id', tr('Plano assinado (PDF)')],
        ] },
    ];
    const TOTAL_SECOES = SECOES_PLANO.reduce((n, g) => n + g.itens.length, 0);

    const ROTULO_MARCO = {
        ATA_INICIAL_60_DIAS: tr('Ata inicial (60 dias)'),
        RELATORIO_ANO_1: tr('Relatório Ano 1'),
        AVALIACAO_INTERMEDIARIA_ANO_2: tr('Avaliação intermediária'),
        RELATORIO_ANO_3: tr('Relatório Ano 3'),
        AVALIACAO_FINAL_ANO_5: tr('Avaliação final'),
        INDICADORES_EVOLUCAO: tr('Indicadores de evolução'),
        PRESTACAO_CONTAS_ANUAL: tr('Prestação de contas anual'),
        PRESTACAO_CONTAS_FINAL: tr('Prestação de contas final'),
        RELATORIO_FINAL_PROJETO_30_DIAS: tr('Relatório final (30 dias)'),
        RELATORIO_PARCIAL_PROJETO: tr('Relatório parcial'),
        DESISTENCIA_30_DIAS: tr('Desistência (30 dias)'),
    };

    const ROTULO_PAPEL = {
        comite_gestor: tr('Comitê Gestor'),
        comite_administrativo: tr('Comitê Administrativo'),
        coord_tema: tr('Coordenação de Tema'),
        representante_programa: tr('Representante de Programa'),
        responsavel_plano_acao: tr('Responsável pelo Plano de Ação'),
        beneficiario: tr('Beneficiário'),
    };

    const ROTULO_ABA = {
        plano_acao_pei: tr('PEI'),
        governanca_ies: tr('Infraestrutura'),
        compartilhamento_infraestrutura: tr('Compartilhamento'),
        governanca: tr('Plano de Governança'),
        riscos: tr('Riscos'),
        comunicacao: tr('Comunicação'),
        marcos_governanca: tr('Marcos CAPES'),
        reunioes: tr('Reuniões e Checkpoints'),
    };

    const ROTULO_TIPO_REUNIAO = {
        ordinaria: tr('Reunião ordinária'),
        extraordinaria: tr('Reunião extraordinária'),
        checkpoint_semestral: tr('Checkpoint semestral'),
        checkpoint_trimestral_tema: tr('Checkpoint trimestral de tema'),
        comite_internacionalizacao: tr('Comitê de Internacionalização'),
    };

    const PEI_STATUS = {
        'Publicado e integrado ao PDI': { rotulo: tr('Integrado ao PDI'), nivel: 'ok' },
        'Publicado (aguardando integração ao PDI)': { rotulo: tr('Publicado'), nivel: 'neutro' },
        'Em elaboração': { rotulo: tr('Em elaboração'), nivel: 'aviso' },
        'Não possui': { rotulo: tr('Não possui'), nivel: 'critico' },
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

    function listaNatural(itens) {
        if (itens.length <= 1) return itens.join('');
        return tr('%{lista} e %{ultimo}', { lista: itens.slice(0, -1).join(', '), ultimo: itens[itens.length - 1] });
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
                tipo: d.tipo_marco, rotulo: ROTULO_MARCO[d.tipo_marco] || String(d.tipo_marco || tr('Marco')),
                limite: d.data_limite_capes, status, dias,
                feito: status === 'ENTREGUE' || status === 'APROVADA_CAPES',
                atrasado: status === 'REJEITADA' || (status === 'PENDENTE' && dias != null && dias < 0),
                _o: item,
            };
        }).filter(m => parseData(m.limite)).sort((a, b) => parseData(a.limite) - parseData(b.limite));

        const reunioes = (D.reunioes || []).map(item => {
            const d = dd(item);
            const anexos = Array.isArray(d.anexos) ? d.anexos : [];
            const temComprovante = !!(d.arquivo_id || d.arquivo_ata || d.arquivo || anexos.length > 0);
            const tipoCod = d.tipo_reuniao || 'ordinaria';
            const tipoRotulo = ROTULO_TIPO_REUNIAO[tipoCod] || tr('Reunião');
            const dias = d.data ? diasAte(d.data) : null;
            return {
                id: item.id || d.id || '',
                ies: d.ies || '',
                ano: anoDe(d.data, d.ano),
                data: d.data || '',
                dias,
                tipo: tipoCod,
                tipoRotulo,
                periodo: d.periodo_referencia || '',
                instancia: d.instancia || '',
                temaNome: d.tema_nome || '',
                temComprovante,
                _o: item,
            };
        }).filter(m => (!m.ies || passaIES(m.ies)) && (!fAno || !m.ano || m.ano === fAno));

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
            marcos, reunioes, planoDoc, secoes, preenchidas, pessoas,
            passaIES,
        };
    }

    function baseVazia(r) {
        const semComite = !estado.paridade || !estado.paridade.total_membros_ativos;
        return !r.marcos.length && r.preenchidas === 0 && !r.riscos.length && !r.comunic.length && semComite;
    }


    function renderOnboarding(r) {
        const nIES = r.todasIES.length;
        const comRegistro = r.todasIES.filter(s => r.govIES.some(g => g.k === chave(s))).length;
        const par = estado.paridade;
        const etapas = [
            {
                feita: nIES > 0 && comRegistro >= nIES,
                titulo: tr('Infraestrutura das IES'),
                detalhe: tr('%{comRegistro} de %{nIES} IES registradas (unidade de RI, centro de idiomas e recursos).', { comRegistro, nIES }),
                acao: comRegistro ? botao(tr('Revisar'), 'aba:governanca_ies') : botao(tr('Registrar'), 'cad:governanca_ies'),
                acaoPrimaria: botao(tr('Registrar infraestrutura'), 'cad:governanca_ies', true),
            },
            {
                feita: !!(par && par.paridade_completa),
                titulo: tr('Comitê Gestor'),
                detalhe: par && par.total_membros_ativos
                    ? tr('%{ativos} de %{meta} membros ativos. São 1 representante da Pró-Reitoria e 1 de Relações Internacionais por IES.', { ativos: par.total_membros_ativos, meta: par.meta_membros_comite_gestor })
                    : tr('Cadastre 1 representante da Pró-Reitoria e 1 de Relações Internacionais por IES.'),
                acao: '<a class="gv-btn" href="' + esc(rota('comite-gestor')) + '">' + esc(tr('Cadastrar comitê')) + '</a>',
                acaoPrimaria: '<a class="gv-btn gv-btn--primario" href="' + esc(rota('comite-gestor')) + '">' + esc(tr('Cadastrar comitê')) + '</a>',
            },
            {
                feita: r.marcos.length > 0,
                titulo: tr('Prazos da CAPES'),
                detalhe: tr('O sistema calcula os prazos dos marcos obrigatórios a partir da data de outorga.'),
                acao: botao(tr('Gerar marcos'), 'marcos-init'),
                acaoPrimaria: botao(tr('Gerar marcos'), 'marcos-init', true),
            },
            {
                feita: r.preenchidas === TOTAL_SECOES,
                titulo: tr('Plano de Governança'),
                detalhe: tr('%{preenchidas} de %{total} itens preenchidos: atribuições, recursos, estratégias transversais e o plano assinado.', { preenchidas: r.preenchidas, total: TOTAL_SECOES }),
                acao: botao(tr('Preencher plano'), 'cad:governanca'),
                acaoPrimaria: botao(tr('Preencher plano'), 'cad:governanca', true),
            },
        ];
        const feitas = etapas.filter(e => e.feita).length;
        const proxima = etapas.findIndex(e => !e.feita);

        const html = '<div class="gv-onb">'
            + '<h3 class="gv-onb-tit" id="gv-onb-tit">' + esc(tr('Falta estruturar a governança da rede')) + '</h3>'
            + '<p class="gv-onb-txt">' + esc(tr('São quatro etapas exigidas pelo edital. Concluídas, esta tela passa a mostrar as pendências, os prazos da CAPES e a situação de cada IES.')) + '</p>'
            + '<div class="gv-onb-prog" role="img" aria-label="' + esc(tr('%{feitas} de 4 etapas concluídas', { feitas })) + '">'
            + etapas.map(e => '<span class="' + (e.feita ? 'on' : '') + '"></span>').join('')
            + '</div>'
            + '<ol class="gv-etapas">'
            + etapas.map((e, i) => '<li class="gv-etapa">'
                + (e.feita
                    ? '<span class="gv-etapa-num gv-etapa-num--ok" role="img" aria-label="' + esc(tr('Concluída')) + '">' + icone('check') + '</span>'
                    : '<span class="gv-etapa-num" aria-hidden="true">' + (i + 1) + '</span>')
                + '<div class="gv-etapa-txt"><strong>' + esc(e.titulo) + '</strong><span>' + esc(e.detalhe) + '</span></div>'
                + (i === proxima ? e.acaoPrimaria : e.acao)
                + '</li>').join('')
            + '</ol></div>';
        mostrar('gv-onboarding', html);
    }


    function coletarPendencias(r) {
        const lista = [];

        r.marcos.filter(m => m.atrasado).forEach(m => {
            const absDias = Math.abs(m.dias);
            lista.push({
                nivel: 'critico', rotuloNivel: tr('Atrasado'),
                titulo: m.status === 'REJEITADA'
                    ? tr('%{marco} rejeitado pela CAPES', { marco: m.rotulo })
                    : (absDias === 1
                        ? tr('%{marco} venceu há 1 dia (%{data})', { marco: m.rotulo, data: fmtData(m.limite) })
                        : tr('%{marco} venceu há %{n} dias (%{data})', { marco: m.rotulo, n: absDias, data: fmtData(m.limite) })),
                detalhe: tr('Marcos vencidos podem suspender a liberação de recursos.'),
                acao: botao(tr('Registrar entrega'), 'aba:marcos_governanca'),
            });
        });
        r.marcos.filter(m => !m.feito && !m.atrasado && m.dias != null && m.dias <= DIAS_URGENTE).forEach(m => {
            lista.push({
                nivel: 'critico', rotuloNivel: tr('Urgente'),
                titulo: m.dias === 0
                    ? tr('%{marco} vence hoje (%{data})', { marco: m.rotulo, data: fmtData(m.limite) })
                    : (m.dias === 1
                        ? tr('%{marco} vence em 1 dia (%{data})', { marco: m.rotulo, data: fmtData(m.limite) })
                        : tr('%{marco} vence em %{n} dias (%{data})', { marco: m.rotulo, n: m.dias, data: fmtData(m.limite) })),
                detalhe: m.tipo === 'ATA_INICIAL_60_DIAS'
                    ? tr('Prazo de 60 dias após a outorga. O atraso pode suspender a liberação de recursos.')
                    : tr('Prazo de entrega à CAPES.'),
                acao: botao(tr('Registrar entrega'), 'aba:marcos_governanca'),
            });
        });

        const par = estado.paridade;
        if (par) {
            if (!par.total_membros_ativos) {
                lista.push({
                    nivel: 'aviso', rotuloNivel: tr('Pendente'),
                    titulo: tr('Comitê Gestor sem membros cadastrados'),
                    detalhe: tr('O edital exige 1 representante da Pró-Reitoria e 1 de Relações Internacionais por IES.'),
                    acao: '<a class="gv-btn" href="' + esc(rota('comite-gestor')) + '">' + esc(tr('Cadastrar comitê')) + '</a>',
                });
            } else if (!par.paridade_completa) {
                const det = (par.detalhes_por_ies || []).filter(x => !x.completo && r.passaIES(x.ies));
                const semRI = det.filter(x => !x.possui_ri).map(x => x.ies);
                const semPR = det.filter(x => !x.possui_prpg).map(x => x.ies);
                const partes = [];
                if (semPR.length) partes.push(tr('%{ies} sem representante da Pró-Reitoria', { ies: listaNatural(semPR) }));
                if (semRI.length) partes.push(tr('%{ies} sem representante de Relações Internacionais', { ies: listaNatural(semRI) }));
                if (partes.length) {
                    lista.push({
                        nivel: 'aviso', rotuloNivel: tr('Pendente'),
                        titulo: tr('Comitê Gestor sem paridade'),
                        detalhe: partes.join('; ') + '.',
                        acao: '<a class="gv-btn" href="' + esc(rota('comite-gestor')) + '">' + esc(tr('Indicar membros')) + '</a>',
                    });
                }
            }
        }

        if (r.preenchidas < TOTAL_SECOES) {
            const vazias = TOTAL_SECOES - r.preenchidas;
            lista.push({
                nivel: 'aviso', rotuloNivel: tr('Pendente'),
                titulo: tr('Plano de Governança com %{vazias} de %{total} itens em branco', { vazias, total: TOTAL_SECOES }),
                detalhe: tr('Faltam: %{itens}.', { itens: r.secoes.filter(g => g.itens.some(i => !i.ok)).map(g => g.grupo.toLowerCase()).join(', ') }),
                acao: botao(tr('Preencher plano'), 'cad:governanca'),
            });
        }

        const semPEI = r.iesLista.filter(s => {
            const p = r.peiPorIES[chave(s)];
            return !p || p.status === 'Não possui';
        });
        if (semPEI.length) {
            lista.push({
                nivel: 'aviso', rotuloNivel: tr('Pendente'),
                titulo: semPEI.length === 1 ? tr('PEI da %{ies} não enviado', { ies: semPEI[0] }) : tr('PEI não enviado por %{n} IES', { n: semPEI.length }),
                detalhe: semPEI.length === 1
                    ? tr('Cada IES precisa de um Plano Estratégico de Internacionalização com anuência.')
                    : listaNatural(semPEI) + '.',
                acao: botao(tr('Cadastrar PEI'), 'cad:plano_acao_pei'),
            });
        }

        r.riscos.filter(x => x.p === 2 && x.i === 2 && x.status !== 'mitigado').forEach(x => {
            lista.push({
                nivel: 'aviso', rotuloNivel: tr('Risco'),
                titulo: tr('Risco crítico: %{titulo}', { titulo: x.titulo }),
                detalhe: x.prazo
                    ? tr('Probabilidade alta e impacto alto · mitigação prevista até %{data}.', { data: fmtData(x.prazo) })
                    : tr('Probabilidade alta e impacto alto · sem prazo de mitigação.'),
                acao: botao(tr('Ver risco'), 'aba:riscos'),
            });
        });

        const quebrados = r.comunic.filter(c => c.linkOk === false).length;
        if (quebrados) {
            lista.push({
                nivel: 'aviso', rotuloNivel: tr('Pendente'),
                titulo: quebrados === 1 ? tr('1 link de comunicação fora do ar') : tr('%{n} links de comunicação fora do ar', { n: quebrados }),
                detalhe: tr('A comprovação das ações de divulgação depende do link público.'),
                acao: botao(tr('Ver ações'), 'aba:comunicacao'),
            });
        }

        (r.reunioes || []).filter(m => m.dias != null && m.dias < 0 && !m.temComprovante).forEach(m => {
            const tituloReuniao = [m.tipoRotulo, m.periodo, m.temaNome].filter(Boolean).join(' · ');
            lista.push({
                nivel: 'critico',
                rotuloNivel: tr('Sem comprovante'),
                titulo: tr('Falta enviar comprovantes: %{titulo} (%{data})', { titulo: tituloReuniao, data: fmtData(m.data) }),
                detalhe: tr('Anexe a ata assinada, lista de presença, slides ou link da gravação desta reunião.'),
                acao: botao(tr('Enviar comprovantes'), 'aba:reunioes'),
            });
        });

        (r.reunioes || []).filter(m => m.dias != null && m.dias >= 0 && m.dias <= 15).forEach(m => {
            const tituloReuniao = [m.tipoRotulo, m.periodo, m.temaNome].filter(Boolean).join(' · ');
            lista.push({
                nivel: 'aviso',
                rotuloNivel: tr('Reunião'),
                titulo: m.dias === 0
                    ? tr('Hoje: %{titulo} (%{data})', { titulo: tituloReuniao, data: fmtData(m.data) })
                    : tr('Em %{n} dia(s): %{titulo} (%{data})', { n: m.dias, titulo: tituloReuniao, data: fmtData(m.data) }),
                detalhe: tr('Comitê Gestor e Coordenação de Tema devem revisar a pauta e preparar as atualizações.'),
                acao: botao(tr('Ver reunião'), 'aba:reunioes'),
            });
        });

        const peso = { critico: 0, aviso: 1 };
        return lista.sort((a, b) => peso[a.nivel] - peso[b.nivel]);
    }

    function renderPendencias(r) {
        const lista = coletarPendencias(r);
        let corpo;
        if (!lista.length) {
            const prox = r.marcos.find(m => !m.feito && m.dias != null && m.dias >= 0);
            corpo = '<p class="gv-vazio">' + esc(tr('Nenhuma pendência com o edital.'))
                + (prox ? ' ' + esc(tr('Próximo marco: %{marco}, em %{data}.', { marco: prox.rotulo, data: fmtData(prox.limite) })) : '')
                + '</p>';
        } else {
            corpo = '<ul class="gv-pend">' + lista.map(p => '<li>'
                + '<span class="gv-pend-nivel">' + pill(p.rotuloNivel, p.nivel) + '</span>'
                + '<div class="gv-pend-txt"><strong>' + esc(p.titulo) + '</strong><span>' + esc(p.detalhe) + '</span></div>'
                + p.acao
                + '</li>').join('') + '</ul>';
        }
        mostrar('gv-pendencias', cabecalho('gv-pend-tit', lista.length ? tr('Pendências com o edital · %{n}', { n: lista.length }) : tr('Pendências com o edital')) + corpo);
    }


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
        const estadoMarco = (m) => m.feito ? ['feito', tr('entregue')]
            : m.atrasado ? ['atrasado', m.status === 'REJEITADA' ? tr('rejeitado') : tr('atrasado')]
                : (m.dias != null && m.dias <= DIAS_URGENTE) ? ['urgente', m.dias === 1 ? tr('vence em 1 dia') : tr('vence em %{n} dias', { n: m.dias })]
                    : ['pendente', tr('pendente')];

        const linha = '<div class="gv-tl-scroll"><div class="gv-tl" aria-hidden="true">'
            + '<div class="gv-tl-eixo"></div>'
            + '<div class="gv-tl-passado" data-style-w="' + pos(h) + '"></div>'
            + anos.map(a => {
                const p = pos(new Date(a, 0, 1));
                return '<span class="gv-tl-tick" data-style-left="' + p + '"></span><span class="gv-tl-ano" data-style-left="' + p + '">' + a + '</span>';
            }).join('')
            + '<span class="gv-tl-hoje" data-style-left="' + pos(h) + '">' + esc(tr('Hoje')) + '</span>'
            + r.marcos.map((m, i) => {
                const p = pos(parseData(m.limite));
                const [cls] = estadoMarco(m);
                return '<span class="gv-tl-dot gv-tl-dot--' + cls + '" data-style-left="' + p + '"></span>'
                    + '<span class="gv-tl-lab ' + (i % 2 ? 'gv-tl-lab--baixo' : 'gv-tl-lab--cima') + '" data-style-left="' + p + '"><b>' + esc(m.rotulo) + '</b>' + esc(fmtData(m.limite)) + '</span>';
            }).join('')
            + '</div></div>';

        // Versão em lista para leitores de tela.
        const listaSR = '<ol class="gv-sr">' + r.marcos.map(m => '<li>' + esc(m.rotulo) + ': ' + esc(fmtData(m.limite)) + ', ' + esc(estadoMarco(m)[1]) + '</li>').join('') + '</ol>';

        mostrar('gv-prazos', cabecalho('gv-prazos-tit', tr('Prazos CAPES do projeto'),
            esc(tr('%{entregues} de %{total} marcos entregues', { entregues, total: r.marcos.length })),
            botao(tr('Ver marcos'), 'aba:marcos_governanca')) + linha + listaSR);
    }


    function pessoasFiltradas(r) {
        const q = semAcento(estado.busca);
        return r.pessoas.filter(p => (!estado.grupoPessoas || p.papel === estado.grupoPessoas)
            && (!q || semAcento(p.nome + ' ' + p.ies + ' ' + p.cargo + ' ' + p.email).indexOf(q) >= 0));
    }

    function htmlListaPessoas(r) {
        const todas = pessoasFiltradas(r);
        if (!todas.length) return '<p class="gv-vazio">' + esc(tr('Ninguém encontrado com esse filtro.')) + '</p>';
        const vis = estado.pessoasExpandido ? todas : todas.slice(0, PESSOAS_VISIVEIS);
        const iniciais = (n) => n.split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase();
        return '<ul class="gv-pessoas">' + vis.map(p => '<li>'
            + '<span class="gv-avatar" aria-hidden="true">' + esc(iniciais(p.nome)) + '</span>'
            + '<div class="gv-pessoa-txt"><strong>' + esc(p.nome) + (p.ies ? ' <span>· ' + esc(p.ies) + '</span>' : '') + '</strong>'
            + '<span>' + esc([p.cargo, ROTULO_PAPEL[p.papel] || p.papel].filter(Boolean).join(' · ')) + '</span></div>'
            + (p.email
                ? '<a class="gv-email" href="mailto:' + esc(p.email) + '">' + esc(p.email) + '</a>'
                + '<button type="button" class="gv-btn-ico" data-gv-acao="copiar:' + esc(p.email) + '" aria-label="' + esc(tr('Copiar e-mail de %{nome}', { nome: p.nome })) + '" title="' + esc(tr('Copiar e-mail')) + '">' + icone('copiar') + '</button>'
                : '')
            + '</li>').join('') + '</ul>'
            + (todas.length > PESSOAS_VISIVEIS
                ? '<div class="gv-mais">' + botao(estado.pessoasExpandido ? tr('Mostrar menos') : tr('Ver todas (%{n})', { n: todas.length }), 'pessoas-mais') + '</div>'
                : '');
    }

    function renderPessoas(r) {
        if (!r.pessoas.length) { mostrar('gv-pessoas', null); return; }
        const grupos = Object.keys(ROTULO_PAPEL).filter(p => r.pessoas.some(x => x.papel === p));
        const chips = [['', tr('Todos')]].concat(grupos.map(g => [g, ROTULO_PAPEL[g]]));
        const subPessoas = r.pessoas.length === 1
            ? tr('1 pessoa com acesso ativo')
            : tr('%{n} pessoas com acesso ativo', { n: r.pessoas.length });
        const phBusca = tr('Buscar por nome, IES, cargo ou e-mail');
        const html = cabecalho('gv-pessoas-tit', tr('Pessoas da rede'), esc(subPessoas))
            + '<label class="gv-sr" for="gv-busca-pessoa">' + esc(phBusca) + '</label>'
            + '<input type="search" id="gv-busca-pessoa" class="gv-busca" placeholder="' + esc(phBusca) + '" value="' + esc(estado.busca) + '" autocomplete="off">'
            + '<div class="gv-chips" role="group" aria-label="' + esc(tr('Filtrar por papel')) + '">'
            + chips.map(([v, rot]) => '<button type="button" class="gv-chip' + (estado.grupoPessoas === v ? ' on' : '') + '" aria-pressed="' + (estado.grupoPessoas === v) + '" data-gv-acao="grupo:' + esc(v) + '">' + esc(rot) + '</button>').join('')
            + '</div>'
            + '<div id="gv-pessoas-lista">' + htmlListaPessoas(r) + '</div>';
        mostrar('gv-pessoas', html);
    }


    function renderPlano(r) {
        const pct = Math.round(r.preenchidas / TOTAL_SECOES * 100);
        const subPlano = tr('%{preenchidas} de %{total} itens preenchidos', { preenchidas: r.preenchidas, total: TOTAL_SECOES });
        const html = cabecalho('gv-plano-tit', tr('Plano de Governança'), esc(subPlano), botao(r.preenchidas ? tr('Editar') : tr('Preencher'), 'cad:governanca'))
            + '<div class="gv-barra" role="img" aria-label="' + esc(subPlano) + '"><span data-style-w="' + pct + '%"></span></div>'
            + r.secoes.map(g => '<div class="gv-plano-grupo"><h4>' + esc(g.grupo) + '</h4><ul>'
                + g.itens.map(i => '<li class="' + (i.ok ? 'ok' : '') + '">'
                    + '<span role="img" aria-label="' + esc(i.ok ? tr('Preenchida') : tr('Em branco')) + '">' + icone(i.ok ? 'check' : 'circulo') + '</span>'
                    + esc(i.rotulo) + '</li>').join('')
                + '</ul></div>').join('');
        mostrar('gv-plano', html);
    }


    function marca(valor, nome) {
        // valor: true | 'parcial' | false | null (sem registro)
        if (valor == null) return '<span class="gv-m gv-m--nd" role="img" aria-label="' + esc(tr('%{nome}: sem registro', { nome })) + '">–</span>';
        const cls = valor === true ? 'on' : valor === 'parcial' ? 'parcial' : 'off';
        const txt = valor === true ? tr('possui') : valor === 'parcial' ? tr('parcialmente') : tr('não possui');
        return '<span class="gv-m gv-m--' + cls + '" role="img" aria-label="' + esc(tr('%{nome}: %{situacao}', { nome, situacao: txt })) + '"></span>';
    }

    function renderInfra(r) {
        if (!r.todasIES.length || (!r.govIES.length && !r.pei.length && !r.compart.length)) {
            mostrar('gv-infra', null);
            return;
        }
        const legenda = '<div class="gv-legenda" aria-hidden="true">'
            + '<span><span class="gv-m gv-m--on"></span>' + esc(tr('Possui')) + '</span>'
            + '<span><span class="gv-m gv-m--parcial"></span>' + esc(tr('Parcial')) + '</span>'
            + '<span><span class="gv-m gv-m--off"></span>' + esc(tr('Não possui')) + '</span>'
            + '</div>';

        const linhas = r.iesLista.map(sigla => {
            const k = chave(sigla);
            const reg = r.regPorIES[k];
            const ri = reg ? reg.ri : null;
            const cl = reg ? reg.centro : null;
            const cede = r.compart.filter(c => c.cede === k).length;
            const recebe = r.compart.filter(c => c.recebe === k).length;
            const comp = [cede ? tr('cede %{n}', { n: cede }) : '', recebe ? tr('recebe %{n}', { n: recebe }) : ''].filter(Boolean).join(' · ');
            const p = r.peiPorIES[k];
            const st = p ? (PEI_STATUS[p.status] || { rotulo: p.status || tr('Sem situação'), nivel: 'neutro' }) : { rotulo: tr('Não enviado'), nivel: 'critico' };
            const riLabel = reg && reg.riNome ? tr('Unidade de RI (%{nome})', { nome: reg.riNome }) : tr('Unidade de RI');
            const clLabel = reg && reg.centroNome ? tr('Centro de idiomas (%{nome})', { nome: reg.centroNome }) : tr('Centro de idiomas');
            return '<tr>'
                + '<th scope="row">' + esc(sigla) + (reg && reg.ano ? '<span class="gv-ano">' + reg.ano + '</span>' : '') + '</th>'
                + '<td class="c" title="' + esc(reg && reg.riNome || '') + '">' + marca(ri, riLabel) + '</td>'
                + '<td class="c" title="' + esc(reg && reg.centroNome || '') + '">' + marca(cl, clLabel) + '</td>'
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
            + '<h3 class="gv-tit" id="gv-infra-tit">' + esc(tr('Infraestrutura das IES')) + '</h3>'
            + '<p class="gv-sub">' + esc(tr('%{comRI} de %{total} com unidade de RI · %{comCL} com centro de idiomas', { comRI, total: r.iesLista.length, comCL })) + '</p>'
            + '</div>' + legenda + '</header>'
            + (r.iesLista.length ? '<div class="gv-tabela-scroll"><table class="gv-infra">'
                + '<thead><tr class="gv-grupo">'
                + '<td></td><th scope="colgroup" colspan="2">' + esc(tr('Estrutura')) + '</th><td></td>'
                + '<th scope="colgroup" colspan="' + RECURSOS.length + '">' + esc(tr('Recursos de internacionalização')) + '</th><td colspan="3"></td>'
                + '</tr><tr>'
                + '<th scope="col" class="l">' + esc(tr('IES')) + '</th>'
                + '<th scope="col">' + esc(tr('Unidade de RI')) + '</th><th scope="col">' + esc(tr('Centro de idiomas')) + '</th><td class="gv-sep"></td>'
                + RECURSOS.map(([, rot]) => '<th scope="col">' + esc(rot) + '</th>').join('')
                + '<th scope="col" class="n">' + esc(tr('Total')) + '</th><th scope="col" class="l">' + esc(tr('Compartilha')) + '</th><th scope="col" class="l">' + esc(tr('PEI')) + '</th>'
                + '</tr></thead><tbody>' + linhas + '</tbody></table></div>'
                : '<p class="gv-vazio">' + esc(tr('Nenhuma IES corresponde aos filtros.')) + '</p>');
        mostrar('gv-infra', html);
    }


    function renderRiscos(r) {
        const cad = botao(r.riscos.length ? tr('Ver riscos') : tr('Mapear riscos'), r.riscos.length ? 'aba:riscos' : 'cad:riscos');
        if (!r.riscos.length) {
            mostrar('gv-riscos', cabecalho('gv-riscos-tit', tr('Riscos'), esc(tr('Nenhum risco mapeado')), cad)
                + '<p class="gv-vazio">' + esc(tr('O edital pede a matriz de riscos com plano de mitigação.')) + '</p>');
            return;
        }
        const mitigados = r.riscos.filter(x => x.status === 'mitigado').length;
        const monit = r.riscos.filter(x => x.status === 'monitoramento').length;
        const semClasse = r.riscos.filter(x => x.p == null || x.i == null).length;
        const conta = (p, i) => r.riscos.filter(x => x.p === p && x.i === i).length;
        const rotP = [tr('Baixa'), tr('Média'), tr('Alta')];
        const rotPLower = [tr('baixa'), tr('média'), tr('alta')];
        const rotI = [tr('baixo'), tr('médio'), tr('alto')];
        let grade = '';
        [2, 1, 0].forEach(p => {
            grade += '<span class="gv-rg-lab">' + esc(rotP[p]) + '</span>';
            [0, 1, 2].forEach(i => {
                const n = conta(p, i);
                const nivel = Math.min(3, p + i === 4 ? 3 : p + i >= 3 ? 2 : p + i >= 2 ? 1 : 0);
                grade += '<span class="gv-rg-cel gv-rg-' + nivel + '" role="img" aria-label="' + esc(tr('Probabilidade %{p}, impacto %{i}: %{n}', { p: rotPLower[p], i: rotI[i], n })) + '">' + (n || '–') + '</span>';
            });
        });
        grade += '<span></span><span class="gv-rg-eixo">' + esc(tr('Impacto baixo')) + '</span><span class="gv-rg-eixo">' + esc(tr('Médio')) + '</span><span class="gv-rg-eixo">' + esc(tr('Alto')) + '</span>';

        const abertos = r.riscos.filter(x => x.status !== 'mitigado' && x.p != null && x.i != null)
            .sort((a, b) => (b.p + b.i) - (a.p + a.i));
        const top = abertos[0];
        const destaque = top && top.p + top.i >= 3
            ? '<div class="gv-destaque">' + pill(top.p + top.i === 4 ? tr('Crítico') : tr('Alto'), top.p + top.i === 4 ? 'critico' : 'aviso')
                + '<div><strong>' + esc(top.titulo) + '</strong><span>'
                + esc(top.prazo
                    ? tr('Probabilidade %{p}, impacto %{i} · mitigação prevista até %{data}', { p: rotPLower[top.p], i: rotI[top.i], data: fmtData(top.prazo) })
                    : tr('Probabilidade %{p}, impacto %{i}', { p: rotPLower[top.p], i: rotI[top.i] }))
                + '</span></div></div>'
            : '';

        const p1 = r.riscos.length === 1 ? tr('1 mapeado') : tr('%{n} mapeados', { n: r.riscos.length });
        const p2 = mitigados === 1 ? tr('1 mitigado') : tr('%{n} mitigados', { n: mitigados });
        const p3 = tr('%{n} em monitoramento', { n: monit });
        const p4 = semClasse ? tr('%{n} sem classificação', { n: semClasse }) : '';
        const sub = [p1, p2, p3, p4].filter(Boolean).join(' · ');
        mostrar('gv-riscos', cabecalho('gv-riscos-tit', tr('Riscos'), esc(sub), cad)
            + '<div class="gv-rg" aria-label="' + esc(tr('Matriz de probabilidade por impacto')) + '">' + grade + '</div>' + destaque);
    }


    function renderComunicacao(r) {
        if (!r.comunic.length) {
            mostrar('gv-comunicacao', cabecalho('gv-com-tit', tr('Comunicação e divulgação'), esc(tr('Nenhuma ação registrada')), botao(tr('Registrar ação'), 'cad:comunicacao'))
                + '<p class="gv-vazio">' + esc(tr('Registre notícias, posts e eventos da rede, indicando o idioma e se citam a CAPES.')) + '</p>');
            return;
        }
        const idiomas = [['pt', tr('Português')], ['en', tr('Inglês')], ['es', tr('Espanhol')], ['outro', tr('Outro')]];
        const cont = {};
        r.comunic.forEach(c => { cont[c.idioma] = (cont[c.idioma] || 0) + 1; });
        const max = Math.max(1, ...Object.values(cont));
        const cita = r.comunic.filter(c => c.cita).length;
        const quebrados = r.comunic.filter(c => c.linkOk === false).length;
        const subCom = r.comunic.length === 1 ? tr('1 ação registrada') : tr('%{n} ações registradas', { n: r.comunic.length });
        const html = cabecalho('gv-com-tit', tr('Comunicação e divulgação'), esc(subCom), botao(tr('Ver ações'), 'aba:comunicacao'))
            + '<div class="gv-barras">' + idiomas.map(([k, rot]) => {
                const n = cont[k] || 0;
                return '<div class="gv-barra-linha"><span>' + esc(rot) + '</span>'
                    + '<div class="gv-barra" role="img" aria-label="' + esc(rot + ': ' + n) + '"><span data-style-w="' + (n / max * 100) + '%"></span></div>'
                    + '<span class="n">' + n + '</span></div>';
            }).join('') + '</div>'
            + '<div class="gv-pills">' + pill(tr('%{cita} de %{total} citam a CAPES', { cita, total: r.comunic.length }), cita === r.comunic.length ? 'ok' : 'neutro')
            + (quebrados ? pill(quebrados === 1 ? tr('1 link fora do ar') : tr('%{n} links fora do ar', { n: quebrados }), 'critico') : '') + '</div>';
        mostrar('gv-comunicacao', html);
    }


    function docsPorColecao(r) {
        return {
            plano_acao_pei: r.pei.filter(p => r.iesLista.some(s => chave(s) === p.k)).map(p => p._o),
            governanca_ies: r.govIES.filter(g => r.iesLista.some(s => chave(s) === g.k) && (!estado.filtroAno || g.ano === Number(estado.filtroAno))).map(g => g._o),
            compartilhamento_infraestrutura: r.compart.filter(c => !estado.filtroIES || c.cede === chave(estado.filtroIES) || c.recebe === chave(estado.filtroIES)).map(c => c._o),
            riscos: r.riscos.map(x => x._o),
            comunicacao: r.comunic.map(c => c._o),
            reunioes: (r.reunioes || []).map(m => m._o),
        };
    }

    function renderAbas(r) {
        const nav = document.getElementById('gov-tabs-nav');
        if (!nav) return;
        const docs = docsPorColecao(r);
        const contagem = (col) => {
            if (docs[col]) return docs[col].length;
            if (col === 'governanca') return r.preenchidas;
            return (estado.dados[col] || []).length;
        };
        const total = (col) => col === 'governanca'
            ? r.preenchidas + '/' + TOTAL_SECOES
            : contagem(col);
        const temRegistros = estado.colecoesBlocos.some(col => contagem(col) > 0);
        const sec = document.getElementById('gov-tabs-secao');
        if (sec) sec.hidden = !temRegistros && contarFiltros() === 0;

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
        if (sec && !sec.hidden) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function cadastrar(colecao) {
        if (typeof window.CGT_GOV_CADASTRAR === 'function') {
            abrirAba(colecao);
            window.CGT_GOV_CADASTRAR(colecao);
        } else {
            abrirAba(colecao);
        }
    }


    function popularFiltros(r) {
        const selIES = document.getElementById('gov-filtro-ies');
        if (selIES) {
            selIES.innerHTML = '<option value="">' + esc(tr('Todas as IES (%{n})', { n: r.todasIES.length })) + '</option>'
                + r.todasIES.map(s => '<option value="' + esc(s) + '">' + esc(s) + '</option>').join('');
            selIES.value = estado.filtroIES;
        }
        const selAno = document.getElementById('gov-filtro-ano');
        if (selAno) {
            const anos = new Set();
            r.govIES.forEach(g => g.ano && anos.add(g.ano));
            (estado.dados.comunicacao || []).forEach(c => { const d = dd(c); const a = anoDe(d.data_publicacao || d.data, d.ano); if (a) anos.add(a); });
            const lista = Array.from(anos).sort((a, b) => b - a);
            selAno.innerHTML = '<option value="">' + esc(tr('Ano mais recente de cada IES')) + '</option>'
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
                if (n) { badge.textContent = n; badge.removeAttribute('hidden'); badge.setAttribute('aria-label', n === 1 ? tr('1 filtro ativo') : tr('%{n} filtros ativos', { n })); }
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
        window.CGT_FILTROS_GLOBAIS?.criarBotaoToggle({
            id: 'gov-filtros-toggle',
            controls: 'gov-filtros-bar',
            title: false,
            onClick: () => { estado.filtroAberto = !estado.filtroAberto; atualizarBotaoFiltros(); },
        });
    }

    function renderChips() {
        const host = document.getElementById('gov-chips-ativos');
        const limpar = document.getElementById('gov-btn-limpar');
        const chips = [];
        if (estado.filtroIES) chips.push(['ies', tr('IES: %{valor}', { valor: estado.filtroIES })]);
        if (estado.filtroAno) chips.push(['ano', tr('Ano: %{valor}', { valor: estado.filtroAno })]);
        if (estado.filtroStatusPEI) chips.push(['status', tr('PEI: %{valor}', { valor: tr(estado.filtroStatusPEI) })]);
        if (host) {
            host.innerHTML = chips.map(([t, rot]) => '<span class="cv-chip">' + esc(rot)
                + '<button type="button" class="cv-chip-x" data-gv-acao="limpar:' + t + '" aria-label="' + esc(tr('Remover filtro %{filtro}', { filtro: rot })) + '">&times;</button></span>').join('');
        }
        if (limpar) limpar.classList.toggle('is-hidden', !chips.length);
    }


    async function gerarMarcos(btn) {
        if (btn) { btn.disabled = true; btn.textContent = tr('Gerando…'); }
        try {
            await api('/api/governanca/' + encodeURIComponent(rede()) + '/marcos/inicializar', { method: 'POST' });
            window.location.reload();
        } catch (e) {
            console.warn('[governanca] falha ao gerar marcos', e);
            if (btn) { btn.disabled = false; btn.textContent = tr('Gerar marcos'); }
            alertar(tr('Não foi possível gerar os marcos. Verifique se a data de outorga está configurada.'));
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
            const ok = () => alertar(tr('E-mail copiado: %{email}', { email: arg }));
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
        const qs = (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.queryString === 'function')
            ? window.CGT_FILTROS_GLOBAIS.queryString()
            : '';
        try {
            estado.paridade = await api('/api/governanca/' + encodeURIComponent(r) + '/comites/paridade' + qs);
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
        try {
            const abaParam = new URLSearchParams(window.location.search).get('aba');
            if (abaParam && estado.colecoesBlocos.indexOf(abaParam) >= 0) {
                estado.abaAtiva = estado.colecoesBlocos.indexOf(abaParam);
            }
        } catch (_) {}
        if (estado.abaAtiva >= estado.colecoesBlocos.length) estado.abaAtiva = 0;
        ligarEventos();
        atualizarTudo();
        carregarParidade();
    };
})();
