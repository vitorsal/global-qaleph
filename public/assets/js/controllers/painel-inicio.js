(() => {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

    const DIMENSOES = [
        { n: 1, nome: tr('Governança'), curto: tr('Governança'), slug: 'governanca', chave: 'D1_governanca' },
        { n: 2, nome: tr('Cooperação'), curto: tr('Cooperação'), slug: 'cooperacao', chave: 'D2_cooperacao' },
        { n: 3, nome: tr('Currículo'), curto: tr('Currículo'), slug: 'curriculo', chave: 'D3_curriculo_ioc' },
        { n: 4, nome: tr('Internacionalização em casa'), curto: tr('Em casa'), slug: 'casa', chave: 'D4_em_casa_iah' },
        { n: 5, nome: tr('Mobilidade'), curto: tr('Mobilidade'), slug: 'mobilidade', chave: 'D5_mobilidade' },
        { n: 6, nome: tr('Produção intelectual'), curto: tr('Produção'), slug: 'producao', chave: 'D6_producao_intelectual' },
        { n: 7, nome: tr('Setor não acadêmico'), curto: tr('Setor não acad.'), slug: 'setor-nao-academico', chave: 'D7_setor_nao_academico' },
    ];

    // Contagens de painel-consolidado.dimensoes → frase. [campo, singular, plural]
    const FATOS = {
        D1_governanca: [['governanca_ies', tr('IES com infraestrutura'), tr('IES com infraestrutura')], ['marcos_governanca', tr('marco CAPES'), tr('marcos CAPES')], ['acoes_comunicacao', tr('ação de comunicação'), tr('ações de comunicação')]],
        D2_cooperacao: [['acordos_cooperacao', tr('acordo internacional'), tr('acordos internacionais')], ['projetos_cooperacao', tr('projeto'), tr('projetos')], ['redes_internacionais', tr('rede'), tr('redes')], ['bancas_internacionais', tr('banca'), tr('bancas')]],
        D3_curriculo_ioc: [['disciplinas_ioc', tr('disciplina em L.E.'), tr('disciplinas em L.E.')], ['iniciativas_curriculares', tr('iniciativa'), tr('iniciativas')], ['cotutelas_dupla_titulacao', tr('cotutela'), tr('cotutelas')]],
        D4_em_casa_iah: [['eventos_iah', tr('evento'), tr('eventos')], ['presencas_estrangeiros_sem_bolsa', tr('estrangeiro'), tr('estrangeiros')], ['acolhimento_iah', tr('ação de acolhimento'), tr('ações de acolhimento')]],
        D5_mobilidade: [['bolsas_out', tr('bolsa de saída'), tr('bolsas de saída')], ['bolsas_in', tr('bolsa de entrada'), tr('bolsas de entrada')], ['missoes_trabalho', tr('missão'), tr('missões')]],
        D6_producao_intelectual: [['producoes_intelectuais', tr('produção'), tr('produções')], ['propriedade_intelectual', tr('registro de PI'), tr('registros de PI')]],
        D7_setor_nao_academico: [['parceiros_nao_academicos', tr('parceiro'), tr('parceiros')], ['producoes_impacto_sociedade', tr('produção de impacto'), tr('produções de impacto')]],
    };

    const ROTULO_MARCO = {
        ATA_INICIAL_60_DIAS: tr('Ata inicial'),
        RELATORIO_ANO_1: tr('Relatório Ano 1'),
        AVALIACAO_INTERMEDIARIA_ANO_2: tr('Avaliação intermediária'),
        RELATORIO_ANO_3: tr('Relatório Ano 3'),
        AVALIACAO_FINAL_ANO_5: tr('Avaliação final'),
        INDICADORES_EVOLUCAO: tr('Indicadores de evolução'),
        PRESTACAO_CONTAS_ANUAL: tr('Prestação de contas anual'),
        PRESTACAO_CONTAS_FINAL: tr('Prestação de contas final'),
        RELATORIO_FINAL_PROJETO_30_DIAS: tr('Relatório final'),
        RELATORIO_PARCIAL_PROJETO: tr('Relatório parcial'),
        DESISTENCIA_30_DIAS: tr('Desistência'),
    };

    const RUBRICAS = [
        ['bolsas_mobilidade', tr('Bolsas'), '#1a1a1a'],
        ['missoes_trabalho', tr('Missões'), '#5f5f5c'],
        ['manutencao_projetos', tr('Manutenção'), '#9a9a95'],
        ['acoes_institucionais', tr('Ações institucionais'), '#cfcfca'],
    ];

    const MESES = [
        tr('janeiro'), tr('fevereiro'), tr('março'), tr('abril'), tr('maio'), tr('junho'),
        tr('julho'), tr('agosto'), tr('setembro'), tr('outubro'), tr('novembro'), tr('dezembro'),
    ];
    const DIAS_ATENCAO = 90;

    const estado = { criteriosAbertos: false, d: null };


    const esc = (v) => window.CGT.esc(v);
    function dd(item) { return (item && (item.dados || item)) || {}; }
    function chave(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
    function semAcento(v) { return String(v || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); }
    function num(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }
    function fmtInt(n) { return num(n).toLocaleString('pt-BR'); }
    function plural(n, um, varios) { return fmtInt(n) + ' ' + (n === 1 ? um : varios); }
    function mi(v) { return tr('R$ %{valor} mi', { valor: (num(v) / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) }); }
    function parseData(iso) { const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
    const fmtData = (iso) => window.CGT.fmtData(iso, '');
    function hoje() { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
    function diasAte(iso) { const d = parseData(iso); return d ? Math.round((d - hoje()) / 86400000) : null; }
    function listaNatural(xs) { return xs.length <= 1 ? xs.join('') : tr('%{inicio} e %{ultimo}', { inicio: xs.slice(0, -1).join(', '), ultimo: xs[xs.length - 1] }); }
    function el(id) { return document.getElementById(id); }

    function rede() { return (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || (window.CGT && window.CGT.REDE) || ''; }
    function rota(trecho) {
        const r = rede();
        const prefixo = r && window.location.pathname.indexOf('/' + r + '/') === 0 ? '/' + r : '';
        return prefixo + '/' + trecho + '/';
    }

    async function api(caminho) {
        const token = localStorage.getItem('cgt_token');
        try {
            const res = await fetch(caminho, { headers: token ? { Authorization: 'Bearer ' + token } : {} });
            return res.ok ? await res.json() : null;
        } catch (e) {
            console.warn('[painel] falha em ' + caminho, e);
            return null;
        }
    }

    function carregar(colecao) {
        if (!window.CGT || typeof window.CGT.carregar !== 'function') return Promise.resolve([]);
        return window.CGT.carregar(colecao).then(x => (Array.isArray(x) ? x : [])).catch(() => []);
    }


    const temTodos = (lista, fn) => lista.length > 0 && lista.every(fn);
    const temAlgum = (lista, fn) => lista.some(fn);

    const REGIOES_PRIORITARIAS = ['norte', 'nordeste', 'centro-oeste'];
    function representatividadeRegionalOk(s) {
        const qtd = s.ies.length;
        if (!qtd) return false;
        const regioesMinimas = qtd <= 4 ? 3 : 4;
        if (s.regioes.size < regioesMinimas) return false;
        return Array.from(s.regioes).some(r => REGIOES_PRIORITARIAS.includes(semAcento(String(r || '')).toLowerCase()));
    }

    function ehIesCoordenadora(s, i) {
        const coord = chave(s.rede && s.rede.ies_coordenadora);
        return Boolean(
            i.is_coordenadora
            || (coord && chave(i.sigla) === coord)
            || semAcento(i.papel).indexOf('coord') >= 0
        );
    }

    function peiPublicado(s, i) {
        const p = semAcento(s.peiPorIES[chave(i.sigla)]);
        return Boolean(p && p !== 'nao possui' && p !== 'em elaboracao');
    }

    function rotuloPeiChecklist(s) {
        const assocs = s.ies.filter(i => !ehIesCoordenadora(s, i));
        if (!assocs.length) return tr('PEI obrigatório na IES Coordenadora');
        const ok = assocs.filter(i => peiPublicado(s, i)).length;
        return tr('PEI obrigatório na Coordenadora (Associadas em construção: %{ok}/%{total})', {
            ok,
            total: assocs.length,
        });
    }

    const CHECKLIST = [
        { nome: tr('Coerência e adequação'), itens: [
            [tr('Temas estratégicos cadastrados'), s => s.temas.length > 0],
            [tr('Planos de ação vinculados aos temas'), s => temAlgum(s.temas, t => t.nPlanos > 0)],
            [tr('ODS ou políticas públicas vinculadas a cada tema'), s => temTodos(s.temas, t => (Array.isArray(t.ods) && t.ods.length > 0) || (Array.isArray(t.politicas) && t.politicas.length > 0))],
            [tr('Representatividade regional das IES'), s => representatividadeRegionalOk(s)],
        ] },
        { nome: tr('Promoção da internacionalização'), itens: [
            [rotuloPeiChecklist, s => {
                const coords = s.ies.filter(i => ehIesCoordenadora(s, i));
                return coords.length
                    ? temTodos(coords, i => peiPublicado(s, i))
                    : temTodos(s.ies, i => peiPublicado(s, i));
            }],
            [tr('Convênios internacionais ativos'), s => temAlgum(s.convenios, c => semAcento(c.status) === 'ativo')],
            [tr('Mobilidade de entrada e saída registrada'), s => s.mobilidade.length > 0],
            [tr('Disciplinas em língua estrangeira'), s => temAlgum(s.curriculo, c => c.registro === 'disciplina')],
            [tr('Capacitação linguística'), s => temAlgum(s.curriculo, c => c.registro === 'curso' && ['LINGUA_ESTRANGEIRA', 'PLE_PLA_ESTRANGEIROS', 'INTERCULTURALIDADE', 'GESTAO_RI', 'CAPACITACAO_LINGUISTICA'].includes(String(c.tipo || '').toUpperCase())) || temAlgum(s.govIES, g => g.temCentro)],
            [tr('Produção científica validada'), s => num(s.prod.validadas) > 0],
            [tr('Coautoria internacional'), s => num(s.prod.coautoria_intl) > 0],
            [tr('Publicações citam a CAPES'), s => num(s.prod.validadas) > 0 && num(s.prod.citam_capes) >= num(s.prod.validadas)],
            [tr('Cotutela com beneficiados'), s => temAlgum(s.convenios, c => c.tipo === 'cotutela' && num(c.beneficiados_cotutela) > 0)],
            [tr('Eventos internacionais no campus'), s => temAlgum(s.curriculo, c => c.registro === 'evento')],
            [tr('Comunicação e divulgação da rede'), s => s.comunicacao.length > 0],
            [tr('Páginas de PPG em língua estrangeira'), s => s.paginasPpg.some(p => {
                const d = dd(p);
                const sit = semAcento(d.situacao_pagina);
                return d.traduzido === true || Boolean(String(d.link || d.url_pagina || '').trim())
                    || (Array.isArray(d.idiomas) && d.idiomas.length > 0)
                    || Boolean(sit && sit !== 'nao_possui' && sit !== 'sem_versao_estrangeira' && sit !== 'pendente');
            })],
        ] },
        { nome: tr('Inclusão e redução de assimetrias'), itens: [
            [tr('Diagnóstico de linha de base das IES'), s => temTodos(s.ies, i => Array.isArray(i.base) && i.base.length >= 7)],
            [tr('IDH-M dos municípios dos PPGs'), s => temTodos(s.ppgs, p => p.idhm_municipio != null && p.idhm_municipio !== '')],
            [tr('Orçamento distribuído por IES'), s => temAlgum(s.orcamento, o => o.escopo === 'ies' || o.nivel === 'instituicao')],
            [tr('Dados de diversidade dos beneficiários'), s => temTodos(s.benef, b => !!b.genero && !!b.raca_etnia)],
            [tr('Análise SWOT da rede'), s => temAlgum(s.ies, i => !!(i.swot || i.forcas))],
        ] },
        { nome: tr('Governança e monitoramento'), itens: [
            [tr('Comitê Gestor registrado'), s => num(s.paridade && s.paridade.total_membros_ativos) > 0 || temAlgum(s.membros, m => m.papel === 'comite_gestor' && m.ativo !== false)],
            [tr('Coordenador em cada tema'), s => temTodos(s.temas, t => !!t.coordenador)],
            [tr('Riscos com mitigação'), s => temAlgum(s.riscos, r => !!r.mitigacao)],
            [tr('Unidade de RI em cada IES'), s => temTodos(s.ies, i => i.possui_unidade_relacoes_internacionais === true || !!(s.govIESPor[chave(i.sigla)] && s.govIESPor[chave(i.sigla)].temRI))],
        ] },
    ];

    function avaliarChecklist(s) {
        return CHECKLIST.map(c => {
            const itens = c.itens.map(([rotulo, fn]) => {
                let ok = false;
                try { ok = !!fn(s); } catch (_) { ok = false; }
                const texto = typeof rotulo === 'function' ? rotulo(s) : rotulo;
                return { rotulo: texto, ok };
            });
            return { nome: c.nome, itens, ok: itens.filter(i => i.ok).length };
        });
    }


    function situacaoTexto(v, parcial) {
        const s = semAcento(v);
        if (!s || s === 'nao' || s === 'nao possui') return false;
        return s === parcial ? false : true;
    }

    function parseDataVig(iso, fimMes) {
        const t = String(iso || '').trim();
        const mFull = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (mFull) return new Date(+mFull[1], +mFull[2] - 1, +mFull[3]);
        const mMes = t.match(/^(\d{4})-(\d{2})$/);
        if (mMes) return fimMes ? new Date(+mMes[1], +mMes[2], 0) : new Date(+mMes[1], +mMes[2] - 1, 1);
        return null;
    }
    function paraIso(d) {
        if (!d) return '';
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
    function adicionarMeses(d, meses) {
        if (!d) return null;
        const alvoMes = d.getMonth() + meses;
        const ano = d.getFullYear() + Math.floor(alvoMes / 12);
        const mes = ((alvoMes % 12) + 12) % 12;
        return new Date(ano, mes, Math.min(d.getDate(), new Date(ano, mes + 1, 0).getDate()));
    }
    function resolverVigenciaRede(s) {
        const manual = (s.rede && s.rede.vigencia) || {};
        const cfg = s.painelConfig || {};
        const termos = Array.isArray(s.termos) ? s.termos : [];
        const reunioes = Array.isArray(s.reunioes) ? s.reunioes : [];

        const termoOutorga = termos
            .filter(t => t && (
                t.tipo === 'outorga_rede'
                || t.tipo === 'outorga_comite_gestor'
            ) && parseDataVig(t.vigencia_inicio || t.data_assinatura))
            .sort((a, b) => parseDataVig(a.vigencia_inicio || a.data_assinatura) - parseDataVig(b.vigencia_inicio || b.data_assinatura))[0] || null;

        const ataInicial = reunioes
            .filter(r => r && r.primeira_reuniao === true && parseDataVig(r.data))
            .sort((a, b) => parseDataVig(a.data) - parseDataVig(b.data))[0]
            || reunioes
                .filter(r => r && r.instancia === 'comite_gestor'
                    && r.tipo_reuniao !== 'checkpoint_semestral'
                    && r.tipo_reuniao !== 'checkpoint_trimestral_tema'
                    && parseDataVig(r.data))
                .sort((a, b) => parseDataVig(a.data) - parseDataVig(b.data))[0]
            || null;

        let inicio = null;
        let fim = null;
        let dataTermo = null;

        if (termoOutorga) {
            dataTermo = parseDataVig(termoOutorga.vigencia_inicio) || parseDataVig(termoOutorga.data_assinatura);
            inicio = dataTermo;
            fim = parseDataVig(termoOutorga.vigencia_fim, true)
                || parseDataVig(manual.fim, true)
                || parseDataVig(cfg.periodo_fim, true)
                || adicionarMeses(inicio, 60);
        } else if (parseDataVig(manual.inicio) || parseDataVig(manual.fim, true)) {
            inicio = parseDataVig(manual.inicio);
            fim = parseDataVig(manual.fim, true)
                || parseDataVig(cfg.periodo_fim, true)
                || (inicio ? adicionarMeses(inicio, 60) : null);
        } else if (parseDataVig(cfg.periodo_inicio) || parseDataVig(cfg.periodo_fim, true)) {
            inicio = parseDataVig(cfg.periodo_inicio);
            fim = parseDataVig(cfg.periodo_fim, true)
                || (inicio ? adicionarMeses(inicio, 60) : null);
        } else if (ataInicial) {
            inicio = parseDataVig(ataInicial.data);
        }

        return {
            inicio: inicio,
            fim: fim,
            dataTermo: dataTermo,
            dataAtaInicial: ataInicial ? parseDataVig(ataInicial.data) : null,
        };
    }

    async function carregarTudo() {
        const r = encodeURIComponent(rede());
        const qs = (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.queryString === 'function')
            ? window.CGT_FILTROS_GLOBAIS.queryString()
            : '';
        const [
            redeInfo, consolidado, resumoProd, paridade, baselineItems, painelCfg,
            temas, planos, orcamento, convenios, benef, diagnostico, riscos, mobilidade,
            curriculo, comunicacao, paginasPpg, membros, marcos, govIES, pei, temaPpg, dimensoesInds,
            termos, reunioes,
        ] = await Promise.all([
            api('/api/redes/' + r),
            api('/api/indicadores/' + r + '/painel-consolidado' + qs),
            api('/api/producoes/' + r + '/resumo-painel' + qs),
            api('/api/governanca/' + r + '/comites/paridade' + qs),
            api('/api/indicadores/' + r + '/baseline-items' + qs),
            api('/api/configuracoes/' + r),
            carregar('temas'), carregar('planos'), carregar('orcamento'), carregar('convenios'),
            carregar('beneficiarios'), carregar('diagnostico'), carregar('riscos'), carregar('mobilidade'),
            carregar('curriculo_internacional'), carregar('comunicacao'), carregar('comunicacao_ppgs'),
            carregar('membros'), carregar('marcos_governanca'), carregar('governanca_ies'),
            carregar('plano_acao_pei'), carregar('tema_ppg'), carregar('dimensoes'),
            carregar('termos'), carregar('reunioes'),
        ]);

        const planosPorTema = {};
        planos.map(dd).forEach(p => {
            const k = p.tema_id || p.tema || p.tema_nome;
            if (k) planosPorTema[k] = (planosPorTema[k] || 0) + 1;
        });

        const orcPorTema = {};
        orcamento.map(dd).forEach(o => {
            if (o.escopo !== 'tema' && o.nivel !== 'tema') return;
            const k = o.tema_id || o.tema;
            if (!k) return;
            const x = orcPorTema[k] || (orcPorTema[k] = { aprovado: 0, executado: 0 });
            x.aprovado += num(o.aprovado);
            x.executado += num(o.executado);
        });

        const temasN = temas.map(dd).map(t => Object.assign({}, t, {
            nPlanos: planosPorTema[t.id] || planosPorTema[t.nome] || 0,
            orc: orcPorTema[t.id] || orcPorTema[t.nome] || { aprovado: 0, executado: 0 },
        })).sort((a, b) => b.orc.aprovado - a.orc.aprovado);

        const ies = diagnostico.map(dd).map(i => Object.assign({}, i, { sigla: i.sigla || i.ies || i.id || '' }))
            .filter(i => i.sigla);
        const regioes = new Set(ies.map(i => i.regiao).filter(Boolean));

        const govIESPor = {};
        govIES.map(dd).forEach(g => {
            const k = chave(g.ies);
            if (!k || (govIESPor[k] && num(govIESPor[k].ano) > num(g.ano))) return;
            govIESPor[k] = { ano: g.ano, temRI: situacaoTexto(g.unidade_ri, 'em_inclusao'), temCentro: situacaoTexto(g.centro_linguistico, 'parceria_externa') };
        });

        const peiPorIES = {};
        pei.map(dd).forEach(p => { if (p.ies) peiPorIES[chave(p.ies)] = p.status || 'informado'; });

        const vistos = new Set();
        const ppgs = temaPpg.map(dd).filter(p => { const k = p.codigo_ppg || p.nome_ppg; if (!k || vistos.has(k)) return false; vistos.add(k); return true; });

        return {
            rede: redeInfo || {}, painelConfig: painelCfg || {}, consolidado: consolidado || {}, prod: resumoProd || {}, paridade,
            baselineItems: Array.isArray(baselineItems) ? baselineItems : [],
            dimensoesInds: dimensoesInds.map(dd),
            temas: temasN, orcamento: orcamento.map(dd), convenios: convenios.map(dd), benef: benef.map(dd),
            ies, regioes, riscos: riscos.map(dd), mobilidade, curriculo: curriculo.map(dd),
            comunicacao, paginasPpg, membros: membros.map(dd),
            marcos: marcos.map(dd).filter(m => parseData(m.data_limite_capes)).sort((a, b) => parseData(a.data_limite_capes) - parseData(b.data_limite_capes)),
            termos: termos.map(dd), reunioes: reunioes.map(dd),
            govIES: Object.values(govIESPor), govIESPor, peiPorIES, ppgs,
        };
    }


    function renderIdentidade(s) {
        const nome = s.rede.nome || s.rede.sigla || rede().toUpperCase();
        const coord = s.rede.ies_coordenadora || (s.ies.find(i => i.is_coordenadora) || {}).sigla || '';
        const vig = resolverVigenciaRede(s);
        const inicio = vig.inicio;
        const fim = vig.fim;
        const vigencia = fim
            ? tr('até %{mes} de %{ano}', { mes: MESES[fim.getMonth()], ano: fim.getFullYear() })
            : (inicio ? tr('desde %{mes} de %{ano}', { mes: MESES[inicio.getMonth()], ano: inicio.getFullYear() }) : '');
        const meta = vigencia;

        const partes = [];
        if (s.ies.length) partes.push(plural(s.ies.length, tr('instituição'), tr('instituições')) + (s.regioes.size ? ' ' + tr('em %{regioes} do país', { regioes: plural(s.regioes.size, tr('região'), tr('regiões')) }) : ''));
        if (s.temas.length) partes.push(plural(s.temas.length, tr('tema estratégico'), tr('temas estratégicos')));
        if (s.ppgs.length) partes.push(plural(s.ppgs.length, tr('programa de pós-graduação'), tr('programas de pós-graduação')));
        const resumo = partes.length ? listaNatural(partes) + '.' : '';

        const siglas = s.ies.map(i => i.sigla).sort((a, b) => (chave(a) === chave(coord) ? -1 : chave(b) === chave(coord) ? 1 : a.localeCompare(b)));

        // Régua do projeto (derivada exclusivamente do Termo de Outorga, Ata de Reunião e marcos da Rede)
        const pontos = [];
        if (vig.dataTermo) {
            pontos.push({ rotulo: tr('Termo de outorga'), data: paraIso(vig.dataTermo), feito: true });
        } else if (inicio && !vig.dataAtaInicial) {
            pontos.push({ rotulo: tr('Início da vigência'), data: paraIso(inicio), feito: true });
        }
        const temMarcoAta = s.marcos.some(m => m.tipo_marco === 'ATA_INICIAL_60_DIAS');
        if (vig.dataAtaInicial && !temMarcoAta) {
            pontos.push({ rotulo: tr('Ata inicial'), data: paraIso(vig.dataAtaInicial), feito: true });
        }
        s.marcos.forEach(m => {
            pontos.push({
                rotulo: ROTULO_MARCO[m.tipo_marco] || m.tipo_marco,
                data: m.data_limite_capes,
                feito: ['ENTREGUE', 'APROVADA_CAPES'].indexOf(String(m.status_entrega).toUpperCase()) >= 0,
            });
        });
        if (fim) pontos.push({ rotulo: tr('Fim da vigência'), data: paraIso(fim), fim: true });
        pontos.sort((a, b) => parseData(a.data) - parseData(b.data));
        const proximo = pontos.find(p => !p.feito && !p.fim && diasAte(p.data) >= 0);
        let regua = '';
        if (pontos.length) {
            const datas = pontos.map(p => parseData(p.data));
            const h = hoje();
            const ini = new Date(Math.min(h, datas[0]) - 60 * 86400000);
            const fimR = new Date(Math.max(h, datas[datas.length - 1]));
            const pos = (d) => ((d - ini) / (fimR - ini) * 100).toFixed(2) + '%';
            regua = '<div class="pi-regua" role="img" aria-label="' + esc(proximo ? tr('Linha do tempo do projeto. Próximo prazo: %{marco}, %{data}', { marco: proximo.rotulo, data: fmtData(proximo.data) }) : tr('Linha do tempo do projeto')) + '">'
                + '<span class="pi-regua-eixo"></span><span class="pi-regua-passado" data-style-w="' + pos(h) + '"></span>'
                + '<span class="pi-regua-ponto pi-regua-ponto--hoje" data-style-left="' + pos(h) + '" title="' + esc(tr('Hoje')) + '"></span>'
                + pontos.map(p => '<span class="pi-regua-ponto' + (p === proximo ? ' pi-regua-ponto--proximo' : p.feito ? ' pi-regua-ponto--feito' : '') + '" data-style-left="' + pos(parseData(p.data)) + '" title="' + esc(p.rotulo + ' · ' + fmtData(p.data)) + '" tabindex="0"></span>').join('')
                + '</div>'
                + '<div class="pi-regua-legenda"><span>' + (proximo ? tr('<strong>Próximo prazo:</strong> %{marco}, %{data}', { marco: esc(proximo.rotulo.toLowerCase()), data: esc(fmtData(proximo.data)) }) : tr('Sem prazos pendentes')) + '</span>'
                + (fim ? '<span>' + tr('Fim: %{data}', { data: esc(MESES[fim.getMonth()].slice(0, 3) + '/' + fim.getFullYear()) }) + '</span>' : '') + '</div>';
        }

        el('pi-identidade').innerHTML = '<div class="pi-id">'
            + (meta ? '<p class="pi-id-meta">' + esc(meta) + '</p>' : '')
            + '<h1 class="pi-id-nome">' + esc(nome) + '</h1>'
            + (resumo ? '<p class="pi-id-resumo">' + esc(resumo) + '</p>' : '')
            + (siglas.length ? '<p class="pi-id-ies">' + siglas.map(esc).join(' · ') + '</p>' : '')
            + '</div>' + regua;
    }

    function coletarAtencao(s) {
        const lista = [];
        s.marcos.forEach(m => {
            const st = String(m.status_entrega || '').toUpperCase();
            if (st === 'ENTREGUE' || st === 'APROVADA_CAPES') return;
            const dias = typeof m.dias_restantes === 'number' ? m.dias_restantes : diasAte(m.data_limite_capes);
            const rot = ROTULO_MARCO[m.tipo_marco] || m.tipo_marco;
            if (dias < 0) lista.push({ nivel: 'critico', titulo: tr('%{marco} venceu há %{prazo}', { marco: rot, prazo: plural(-dias, tr('dia'), tr('dias')) }), detalhe: tr('Prazo da CAPES: %{data}', { data: fmtData(m.data_limite_capes) }), href: rota('dimensoes/governanca') });
            else if (dias <= DIAS_ATENCAO) lista.push({ nivel: 'aviso', titulo: tr('%{marco} vence em %{prazo}', { marco: rot, prazo: plural(dias, tr('dia'), tr('dias')) }), detalhe: tr('Prazo da CAPES: %{data}', { data: fmtData(m.data_limite_capes) }), href: rota('dimensoes/governanca') });
        });
        const par = s.paridade;
        if (par) {
            if (!num(par.total_membros_ativos)) {
                lista.push({ nivel: 'aviso', titulo: tr('Comitê Gestor sem membros cadastrados'), detalhe: tr('0 de %{meta} representantes', { meta: num(par.meta_membros_comite_gestor || 12) }), href: rota('estrutura') + '?aba=3' });
            } else if (!par.paridade_completa) {
                const faltam = (par.detalhes_por_ies || []).filter(x => !x.completo).map(x => x.ies);
                lista.push({ nivel: 'aviso', titulo: tr('Comitê Gestor sem paridade'), detalhe: faltam.length ? tr('Faltam representantes de %{lista}', { lista: listaNatural(faltam) }) : tr('Paridade incompleta'), href: rota('estrutura') + '?aba=3' });
            }
        }
        const validadas = num(s.prod.validadas);
        const citam = num(s.prod.citam_capes);
        if (validadas > 0 && citam < validadas) {
            lista.push({
                nivel: 'aviso',
                titulo: citam ? tr('%{faltam} de %{total} publicações não citam a CAPES', { faltam: validadas - citam, total: validadas }) : tr('Nenhuma publicação cita a CAPES'),
                detalhe: tr('%{citam} de %{total} · exigido pela Portaria 206/2018', { citam: citam, total: validadas }), href: rota('dimensoes/producao'),
            });
        }
        const peso = { critico: 0, aviso: 1 };
        return lista.sort((a, b) => peso[a.nivel] - peso[b.nivel]);
    }

    function renderAtencao(s) {
        const lista = coletarAtencao(s);
        el('pi-atencao').innerHTML = '<h2 class="pi-lbl" id="pi-at-tit">' + tr('Precisa de atenção') + '</h2>'
            + '<div class="pi-numero"><span class="pi-big">' + lista.length + '</span><span class="pi-mid">' + (lista.length === 1 ? tr('pendência') : tr('pendências')) + '</span></div>'
            + (lista.length
                ? lista.map(a => '<a class="pi-linha pi-linha--pend" href="' + esc(a.href) + '">'
                    + '<span class="pi-dot pi-dot--' + a.nivel + '" aria-hidden="true"></span>'
                    + '<span class="pi-linha-txt">' + esc(a.titulo) + '<small>' + esc(a.detalhe) + '</small></span>'
                    + '<span class="pi-seta" aria-hidden="true">→</span></a>').join('')
                : '<p class="pi-vazio">' + tr('Nada pendente com o edital agora.') + '</p>');
    }

    function renderConformidade(s) {
        const crit = avaliarChecklist(s);
        const total = crit.reduce((n, c) => n + c.itens.length, 0);
        const ok = crit.reduce((n, c) => n + c.ok, 0);
        const pct = total ? Math.round(ok / total * 100) : 0;
        const aberto = estado.criteriosAbertos;
        el('pi-conformidade').innerHTML = '<h2 class="pi-lbl" id="pi-cf-tit">' + tr('Conformidade com o edital') + '</h2>'
            + '<div class="pi-numero"><span class="pi-big">' + pct + '%</span><span class="pi-mid">' + tr('%{ok} de %{total} itens', { ok: ok, total: total }) + '</span></div>'
            + '<div class="pi-barra" role="img" aria-label="' + esc(tr('%{ok} de %{total} itens atendidos', { ok: ok, total: total })) + '"><span data-style-w="' + pct + '%"></span></div>'
            + '<div id="pi-criterios"' + (aberto ? '' : ' hidden') + '>'
            + crit.map(c => '<div class="pi-criterio"><div class="pi-criterio-head"><span>' + esc(c.nome) + '</span><span class="pi-n">' + c.ok + '/' + c.itens.length + '</span></div>'
                + '<ul>' + c.itens.map(i => '<li class="' + (i.ok ? 'ok' : '') + '"><span class="pi-dot ' + (i.ok ? 'pi-dot--ok' : 'pi-dot--vazio') + '" aria-hidden="true"></span>' + esc(i.rotulo)
                    + '<span class="pi-sr">' + (i.ok ? tr(': atendido') : tr(': pendente')) + '</span></li>').join('') + '</ul></div>').join('')
            + '</div>'
            + '<button type="button" class="pi-link" aria-expanded="' + aberto + '" aria-controls="pi-criterios" data-pi-acao="criterios">' + (aberto ? tr('Ocultar itens') : tr('Ver itens por critério')) + '</button>';
    }

    function numOuNull(v) {
        if (v === null || v === undefined || v === '') return null;
        const n = Number(typeof v === 'string' ? v.trim().replace(',', '.') : v);
        return Number.isFinite(n) ? n : null;
    }

    function clampPct(v) {
        return Math.max(0, Math.min(100, Math.round(num(v))));
    }

    function isDark() {
        if (document.documentElement.classList.contains('darkmode')) return true;
        return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }

    function faixaCor(pct, dark) {
        if (pct >= 50) return dark ? '#5DCAA5' : '#2E7D32';
        if (pct >= 25) return dark ? '#fbbf24' : '#d97706';
        return dark ? '#f87171' : '#c0392b';
    }

    function serieMaturidade(s) {
        const mediaArr = (arr) => {
            const vs = arr.filter(v => v !== null);
            return vs.length ? clampPct(vs.reduce((a, b) => a + b, 0) / vs.length) : null;
        };

        const enviadas = s.ies.filter(r =>
            String(r.status || '') !== 'pendente'
            && Array.isArray(r.base) && r.base.some(v => numOuNull(v) !== null)
        );
        const fonteIes = enviadas.length ? enviadas : s.ies;

        let base = DIMENSOES.map((_, idx) => mediaArr(fonteIes.map(r => numOuNull(Array.isArray(r.base) ? r.base[idx] : null))));
        if (Array.isArray(s.baselineItems) && s.baselineItems.length) {
            const aud = DIMENSOES.map(d => {
                const sub = s.baselineItems.filter(it => Number(it.dimensao) === d.n && it.valor !== null);
                return sub.length ? clampPct(sub.reduce((acc, it) => acc + num(it.valor), 0) / sub.length) : null;
            });
            if (aud.some(v => v !== null)) base = aud.map((v, i) => (v !== null ? v : base[i]));
        }

        let atual = DIMENSOES.map((_, idx) => mediaArr(fonteIes.map(r => numOuNull(Array.isArray(r.atual) ? r.atual[idx] : null))));
        if (!atual.some(v => v !== null) && Array.isArray(s.dimensoesInds) && s.dimensoesInds.length) {
            const porInd = DIMENSOES.map(d => {
                const lista = s.dimensoesInds.filter(x => Math.trunc(num(x.dim)) === d.n);
                if (!lista.length) return null;
                const soma = lista.reduce((acc, x) => ({
                    v: acc.v + (numOuNull(x.valor) || 0),
                    m: acc.m + (num(x.meta) === 0 ? 1 : num(x.meta)),
                }), { v: 0, m: 0 });
                return soma.m > 0 ? clampPct(soma.v * 100 / soma.m) : null;
            });
            if (porInd.some(v => v !== null)) atual = porInd;
        }

        return { base, atual };
    }

    function renderRadar(s) {
        const host = el('pi-dimensoes-radar');
        if (!host) return;

        const { base, atual } = serieMaturidade(s);
        const temBase = base.some(v => v !== null);
        const temAtual = atual.some(v => v !== null);
        const dark = isDark();

        const cx = 130, cy = 130, R = 82;
        const N = 6;
        const step = (Math.PI * 2) / N;
        const ringColor = dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)';
        const baseColor = dark ? '#888888' : '#999999';
        const atualColor = dark ? '#5DCAA5' : '#2E7D32';
        const bgDot = dark ? '#1a1a1a' : '#fafafa';

        let svgHtml = '';
        [25, 50, 75, 100].forEach(k => {
            const r = R * k / 100;
            const pts = Array.from({ length: N }, (_, i) => {
                const a = -Math.PI / 2 + i * step;
                return (cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1);
            }).join(' ');
            svgHtml += '<polygon points="' + pts + '" fill="none" stroke="' + ringColor + '" stroke-width="0.9" />';
        });

        const eixos = DIMENSOES.slice(0, 6).map((d, i) => {
            const ang = -Math.PI / 2 + i * step;
            return {
                d,
                ang,
                ex: cx + R * Math.cos(ang),
                ey: cy + R * Math.sin(ang),
                lx: cx + (R + 18) * Math.cos(ang),
                ly: cy + (R + 18) * Math.sin(ang),
                b: base[i],
                a: atual[i],
            };
        });

        eixos.forEach(e => {
            svgHtml += '<line x1="' + cx + '" y1="' + cy + '" x2="' + e.ex.toFixed(1) + '" y2="' + e.ey.toFixed(1) + '" stroke="' + ringColor + '" stroke-width="0.9" />';
        });

        if (!temBase && !temAtual) {
            svgHtml += '<text x="' + cx + '" y="' + cy + '" text-anchor="middle" dominant-baseline="middle" class="pi-radar-lbl" fill="' + baseColor + '">' + esc(tr('Sem diagnóstico')) + '</text>';
            host.innerHTML = '<h3 class="pi-radar-tit">' + esc(tr('Maturidade por dimensão')) + '</h3>'
                + '<svg class="pi-radar-svg" viewBox="0 0 260 260" role="img" aria-label="' + esc(tr('Gráfico radar com o desempenho das dimensões 1 a 6')) + '">' + svgHtml + '</svg>'
                + '<div class="pi-radar-rodape"><a class="pi-link" href="' + esc(rota('diagnostico')) + '">' + esc(tr('Abrir Diagnóstico')) + '</a></div>';
            return;
        }

        const pontos = (getter) => eixos.map(e => {
            const val = getter(e) || 0;
            const r = R * val / 100;
            return { x: cx + r * Math.cos(e.ang), y: cy + r * Math.sin(e.ang), val };
        });

        if (temBase) {
            const ptsB = pontos(e => e.b);
            svgHtml += '<polygon points="' + ptsB.map(p => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ') + '" fill="' + baseColor + '" fill-opacity="0.07" stroke="' + baseColor + '" stroke-width="1.3" stroke-dasharray="4,3" />';
            ptsB.forEach(p => {
                svgHtml += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="2.2" fill="' + baseColor + '" stroke="' + bgDot + '" stroke-width="1" />';
            });
        }

        if (temAtual) {
            const ptsA = pontos(e => e.a);
            svgHtml += '<polygon points="' + ptsA.map(p => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ') + '" fill="' + atualColor + '" fill-opacity="' + (dark ? '0.18' : '0.14') + '" stroke="' + atualColor + '" stroke-width="1.5" />';
            ptsA.forEach(p => {
                svgHtml += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="3" fill="' + faixaCor(p.val, dark) + '" stroke="' + bgDot + '" stroke-width="1" />';
            });
        }

        eixos.forEach(e => {
            const anchor = Math.abs(Math.cos(e.ang)) < 0.2 ? 'middle' : (Math.cos(e.ang) > 0 ? 'start' : 'end');
            const pctRef = temAtual ? e.a : e.b;
            svgHtml += '<text x="' + e.lx.toFixed(1) + '" y="' + e.ly.toFixed(1) + '" text-anchor="' + anchor + '" dominant-baseline="middle" class="pi-radar-lbl">'
                + '<tspan x="' + e.lx.toFixed(1) + '" dy="-4">' + esc(e.d.n + '. ' + e.d.curto) + '</tspan>'
                + '<tspan x="' + e.lx.toFixed(1) + '" dy="12" class="pi-radar-lbl-pct" fill="' + (pctRef !== null ? faixaCor(pctRef, dark) : baseColor) + '">' + (pctRef !== null ? pctRef + '%' : '—') + '</tspan>'
                + '</text>';
        });

        const pct7 = temAtual ? atual[6] : base[6];
        const base7 = (temBase && temAtual && base[6] !== null) ? base[6] : null;
        const d7Cor = pct7 !== null ? faixaCor(pct7, dark) : baseColor;
        const d7Html = '<div class="pi-radar-d7">'
            + '<span class="pi-radar-d7-dot" data-style-bg="' + d7Cor + '"></span>'
            + '<span>7. ' + esc(DIMENSOES[6].curto) + ': <strong data-style-color="' + d7Cor + '">' + (pct7 !== null ? pct7 + '%' : '—') + '</strong>'
            + (base7 !== null ? ' <span class="pi-radar-d7-base">(' + esc(tr('Diagnóstico')) + ': ' + base7 + '%)</span>' : '')
            + '</span></div>';

        let evolHtml = '';
        if (temBase && temAtual) {
            const pares = DIMENSOES.map((_, i) => (base[i] !== null && atual[i] !== null ? [base[i], atual[i]] : null)).filter(Boolean);
            if (pares.length) {
                const mBase = Math.round(pares.reduce((a, p) => a + p[0], 0) / pares.length);
                const mAtual = Math.round(pares.reduce((a, p) => a + p[1], 0) / pares.length);
                const delta = mAtual - mBase;
                const dCor = delta > 0 ? (dark ? '#5DCAA5' : '#2E7D32') : delta < 0 ? (dark ? '#f87171' : '#c0392b') : 'var(--pi-mid)';
                const sinal = delta > 0 ? '+' : '';
                evolHtml = '<div class="pi-radar-evol">' + esc(tr('Evolução desde o diagnóstico:')) + ' <strong data-style-color="' + dCor + '">' + sinal + delta + 'pp</strong></div>';
            }
        }

        const legendaHtml = '<div class="pi-radar-legenda">'
            + (temBase ? '<span><span class="pi-leg-dash"></span>' + esc(tr('Diagnóstico')) + '</span>' : '')
            + (temAtual ? '<span><span class="pi-leg-solid"></span>' + esc(tr('Atual')) + '</span>' : '')
            + '</div>';

        host.innerHTML = '<h3 class="pi-radar-tit">' + esc(tr('Maturidade por dimensão')) + '</h3>'
            + '<svg class="pi-radar-svg" viewBox="0 0 260 260" role="img" aria-label="' + esc(tr('Gráfico radar com o desempenho das dimensões 1 a 6')) + '">' + svgHtml + '</svg>'
            + d7Html
            + legendaHtml
            + evolHtml
            + '<div class="pi-radar-rodape"><a class="pi-link" href="' + esc(rota('diagnostico')) + '">' + esc(tr('Abrir Diagnóstico')) + '</a></div>';
    }

    function renderDimensoes(s) {
        const c = s.consolidado.dimensoes || {};
        const coaut = num(s.prod.coautoria_intl);
        el('pi-dimensoes').innerHTML = '<h2 class="pi-lbl" id="pi-dm-tit">' + tr('As 7 dimensões') + '</h2>'
            + DIMENSOES.map(d => {
                const cont = c[d.chave] || {};
                const partes = (FATOS[d.chave] || []).filter(([campo]) => num(cont[campo]) > 0).map(([campo, um, varios]) => plural(num(cont[campo]), um, varios));
                if (d.n === 6 && coaut > 0 && partes.length) partes.splice(1, 0, tr('%{n} com coautoria internacional', { n: fmtInt(coaut) }));
                let fato = partes.slice(0, 2).join(' · ');
                const tem = partes.length > 0;
                if (!tem && d.n === 3 && s.ppgs.length) fato = plural(s.ppgs.length, tr('PPG'), tr('PPGs')) + ', ' + (s.paginasPpg.length ? tr('%{n} com página em língua estrangeira', { n: s.paginasPpg.length }) : tr('nenhum com página em língua estrangeira'));
                if (!fato) fato = tr('Sem registros');
                return '<a class="pi-linha pi-linha--dim" href="' + esc(rota('dimensoes/' + d.slug)) + '">'
                    + '<span class="pi-dot ' + (tem ? 'pi-dot--ok' : 'pi-dot--vazio') + '" role="img" aria-label="' + (tem ? tr('Com registros') : tr('Sem registros')) + '"></span>'
                    + '<span class="pi-dim-num">D' + d.n + '</span>'
                    + '<span class="pi-dim-nome">' + esc(d.nome) + '</span>'
                    + '<span class="pi-dim-fato' + (tem ? '' : ' pi-mudo') + '">' + esc(fato) + '</span>'
                    + '<span class="pi-seta" aria-hidden="true">→</span></a>';
            }).join('');
        renderRadar(s);
    }

    function renderTemas(s) {
        el('pi-temas').innerHTML = '<h2 class="pi-lbl" id="pi-tm-tit">' + tr('Temas estratégicos') + '</h2>'
            + (s.temas.length
                ? s.temas.map(t => {
                    const exec = t.orc.aprovado ? Math.round(t.orc.executado / t.orc.aprovado * 100) : 0;
                    const det = [t.coordenador, plural(t.nPlanos, tr('ação'), tr('ações'))].filter(Boolean).join(' · ');
                    return '<a class="pi-linha pi-linha--tema" href="' + esc(rota('plano-acao')) + '" title="' + esc(tr('%{nome}: %{valor} aprovados, %{exec}% executado', { nome: t.nome, valor: mi(t.orc.aprovado), exec: exec })) + '">'
                        + '<span class="pi-linha-txt">' + esc(t.nome) + '<small>' + esc(det) + '</small></span>'
                        + '<span class="pi-valor">' + (t.orc.aprovado ? esc(mi(t.orc.aprovado)) : '—') + '</span></a>';
                }).join('')
                : '<p class="pi-vazio">' + tr('Nenhum tema estratégico cadastrado.') + '</p>'
                  + '<a class="pi-link" href="' + esc(rota('estrutura')) + '">' + tr('Cadastrar temas') + '</a>');
    }

    function renderOrcamento(s) {
        const f = s.consolidado.financeiro || {};
        const total = num(f.total_aprovado);
        if (!total) {
            el('pi-orcamento').innerHTML = '<h2 class="pi-lbl" id="pi-or-tit">' + tr('Orçamento') + '</h2><p class="pi-vazio">' + tr('Orçamento ainda não cadastrado.') + '</p>'
                + '<a class="pi-link" href="' + esc(rota('orcamento')) + '">' + tr('Cadastrar orçamento') + '</a>';
            return;
        }
        const exec = Math.round(num(f.total_executado) / total * 100);
        const teto = num(f.percentual_teto_utilizado);
        const rub = f.por_rubrica || {};
        const partes = RUBRICAS.map(([k, rot, cor]) => ({ rot, cor, v: num(rub[k] && rub[k].aprovado) })).filter(p => p.v > 0);
        const anos = Object.entries(f.por_exercicio || {}).sort((a, b) => a[0] - b[0]).map(([a, v]) => a + ': ' + mi(v && v.aprovado)).join(' · ');
        el('pi-orcamento').innerHTML = '<h2 class="pi-lbl" id="pi-or-tit">' + tr('Orçamento') + '</h2>'
            + '<div class="pi-numero pi-numero--colado"><span class="pi-big">' + esc(mi(total)) + '</span></div>'
            + '<p class="pi-mid pi-orc-sub">' + tr('aprovados · %{exec}% executado', { exec: exec }) + (teto ? tr(' · %{teto}% do teto do edital', { teto: Math.round(teto) }) : '') + '</p>'
            + '<div class="pi-segmentos" role="img" aria-label="' + esc(tr('Divisão por rubrica: %{partes}', { partes: partes.map(p => p.rot + ' ' + Math.round(p.v / total * 100) + '%').join(', ') })) + '">'
            + partes.map(p => '<span title="' + esc(p.rot + ': ' + mi(p.v)) + '" data-style-w="' + (p.v / total * 100).toFixed(2) + '%" data-style-bg="' + p.cor + '"></span>').join('') + '</div>'
            + '<div class="pi-legenda">' + partes.map(p => '<span><i data-style-bg="' + p.cor + '"></i>' + esc(p.rot) + ' ' + Math.round(p.v / total * 100) + '%</span>').join('') + '</div>'
            + (anos ? '<p class="pi-orc-anos">' + tr('Por exercício: %{anos}', { anos: esc(anos) }) + '</p>' : '')
            + '<a class="pi-link" href="' + esc(rota('orcamento')) + '">' + tr('Ver orçamento completo') + '</a>';
    }


    function injetarTopbar() {
        if (el('pi-topbar')) return;
        const acoes = document.querySelector('.cgt-topbar-acoes');
        if (!acoes) return;
        const wrap = document.createElement('div');
        wrap.id = 'pi-topbar';
        wrap.className = 'pn-topbar-info';
        wrap.innerHTML = '<button type="button" class="pn-btn-pdf" id="pi-btn-pdf">'
            + '<i class="fi fi-rr-download icon-xs" aria-hidden="true"></i> ' + tr('Exportar PDF') + '</button>'
            + '<span class="nav-sep nav-sep--sm"></span>';
        acoes.insertBefore(wrap, acoes.firstChild);
        el('pi-btn-pdf').addEventListener('click', exportarPdf);
    }

    async function exportarPdf() {
        const btn = el('pi-btn-pdf');
        btn.disabled = true;
        const original = btn.innerHTML;
        btn.textContent = tr('Gerando…');
        const antes = estado.criteriosAbertos;
        try {
            if (!window.html2pdf) {
                await new Promise((resolve, reject) => {
                    const sc = document.createElement('script');
                    sc.src = '/assets/js/vendor/html2pdf-0.10.1.bundle.min.js';
                    sc.onload = resolve; sc.onerror = reject;
                    document.head.appendChild(sc);
                });
            }
            estado.criteriosAbertos = true;
            if (estado.d) renderConformidade(estado.d);
            const data = new Date().toLocaleDateString('pt-BR').replace(/\//g, '-');
            await window.html2pdf().set({
                margin: [8, 8, 8, 8], filename: 'painel-' + rede() + '-' + data + '.pdf',
                image: { type: 'jpeg', quality: 0.95 }, html2canvas: { scale: 2, useCORS: true, logging: false },
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }, pagebreak: { mode: ['css', 'legacy'] },
            }).from(el('conteudo')).save();
        } catch (e) {
            console.error('[painel] erro ao gerar PDF', e);
        } finally {
            estado.criteriosAbertos = antes;
            if (estado.d) renderConformidade(estado.d);
            btn.disabled = false;
            btn.innerHTML = original;
        }
    }


    function baseVazia(s) {
        const dimConts = s.consolidado && s.consolidado.dimensoes ? s.consolidado.dimensoes : {};
        const temDimConsolidada = Object.values(dimConts).some(obj =>
            obj && typeof obj === 'object' && Object.values(obj).some(v => num(v) > 0)
        );
        const temComite = s.paridade && num(s.paridade.total_membros_ativos) > 0;
        const temProd = num(s.prod && s.prod.validadas) > 0 || num(s.prod && s.prod.total) > 0;
        const temNotasDiag = s.ies.some(i =>
            (Array.isArray(i.base) && i.base.some(v => v != null))
            || (Array.isArray(i.atual) && i.atual.some(v => v != null))
        );
        return !temNotasDiag
            && !(Array.isArray(s.baselineItems) && s.baselineItems.length)
            && !(Array.isArray(s.dimensoesInds) && s.dimensoesInds.length)
            && !s.temas.length
            && !s.orcamento.length
            && !s.marcos.length
            && !s.convenios.length
            && !s.mobilidade.length
            && !s.curriculo.length
            && !s.comunicacao.length
            && !s.paginasPpg.length
            && !s.riscos.length
            && !s.govIES.length
            && !temComite
            && !temProd
            && !temDimConsolidada;
    }

    function renderRoteiro(s) {
        const host = el('pi-roteiro');
        if (!host) return;
        const temIes = s.ies.length > 0;
        const checkSvg = '<svg class="gv-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
        const etapas = [
            {
                feita: temIes,
                titulo: tr('IES da rede e vigência'),
                detalhe: temIes
                    ? (s.ies.length === 1
                        ? tr('1 instituição cadastrada na Estrutura da Rede.')
                        : tr('%{n} instituições cadastradas na Estrutura da Rede.', { n: s.ies.length }))
                    : tr('Cadastre as instituições participantes, o diagnóstico inicial e a data de outorga em Estrutura da Rede.'),
                acao: temIes ? tr('Revisar instituições') : tr('Abrir Estrutura da Rede'),
                href: rota('estrutura'),
            },
            {
                feita: false,
                titulo: tr('Governança da rede'),
                detalhe: tr('Registre a infraestrutura das IES, o Comitê Gestor, os marcos da CAPES e o Plano de Governança.'),
                acao: tr('Estruturar governança'),
                href: rota('dimensoes/governanca'),
            },
            {
                feita: false,
                titulo: tr('Temas estratégicos e Plano de Ação'),
                detalhe: tr('Defina os temas prioritários da rede e vincule ações, responsáveis e metas do 2º ano.'),
                acao: tr('Abrir Plano de Ação'),
                href: rota('plano-acao'),
            },
            {
                feita: false,
                titulo: tr('Orçamento aprovado'),
                detalhe: tr('Configure os envelopes orçamentários por fonte, exercício e rubrica para acompanhar reservas e execução.'),
                acao: tr('Configurar orçamento'),
                href: rota('orcamento'),
            },
        ];
        const feitas = etapas.filter(e => e.feita).length;
        const proxima = etapas.findIndex(e => !e.feita);

        host.innerHTML = '<div class="gv-onb">'
            + '<h2 class="gv-onb-tit" id="pi-rot-tit">' + esc(tr('Falta estruturar a rede no painel')) + '</h2>'
            + '<p class="gv-onb-txt">' + esc(tr('Esta página consolida a conformidade com o edital, as sete dimensões do Anexo III, os temas estratégicos e o orçamento. Conclua as etapas iniciais abaixo para liberar os indicadores.')) + '</p>'
            + '<div class="gv-onb-prog" role="img" aria-label="' + esc(tr('%{feitas} de 4 etapas concluídas', { feitas })) + '">'
            + etapas.map(e => '<span class="' + (e.feita ? 'on' : '') + '"></span>').join('')
            + '</div>'
            + '<ol class="gv-etapas">' + etapas.map((e, i) => '<li class="gv-etapa">'
                + (e.feita
                    ? '<span class="gv-etapa-num gv-etapa-num--ok" role="img" aria-label="' + esc(tr('Concluída')) + '">' + checkSvg + '</span>'
                    : '<span class="gv-etapa-num" aria-hidden="true">' + (i + 1) + '</span>')
                + '<div class="gv-etapa-txt"><strong>' + esc(e.titulo) + '</strong><span>' + esc(e.detalhe) + '</span></div>'
                + '<a class="gv-btn' + (i === proxima ? ' gv-btn--primario' : '') + '" href="' + esc(e.href) + '">' + esc(e.acao) + '</a></li>').join('')
            + '</ol></div>';
    }

    function renderTudo(s) {
        renderIdentidade(s);
        const vazia = baseVazia(s);
        const faixaRot = el('pi-faixa-roteiro');
        const faixas = ['pi-faixa-atencao', 'pi-faixa-dimensoes', 'pi-faixa-temas'].map(el);
        if (vazia) {
            if (faixaRot) faixaRot.hidden = false;
            faixas.forEach(f => { if (f) f.hidden = true; });
            renderRoteiro(s);
            return;
        }
        if (faixaRot) faixaRot.hidden = true;
        if (el('pi-roteiro')) el('pi-roteiro').innerHTML = '';
        faixas.forEach(f => { if (f) f.hidden = false; });
        renderAtencao(s);
        renderConformidade(s);
        renderDimensoes(s);
        renderTemas(s);
        renderOrcamento(s);
    }

    function pintarIdentidadeInicial() {
        const host = el('pi-identidade');
        if (!host || host.querySelector('.pi-id')) return;
        api('/api/redes/' + encodeURIComponent(rede())).then((info) => {
            if (!host.querySelector('.pi-id-nome') && !estado.d) {
                const nome = (info && (info.nome || info.sigla)) || rede().toUpperCase();
                host.innerHTML = '<div class="pi-id"><h1 class="pi-id-nome">' + esc(nome) + '</h1></div>';
            }
        }).catch(() => {});
    }

    async function iniciar() {
        injetarTopbar();
        const main = el('conteudo');
        if (main && !main.dataset.piLigado) {
            main.dataset.piLigado = '1';
            main.addEventListener('click', (ev) => {
                const alvo = ev.target.closest('[data-pi-acao="criterios"]');
                if (!alvo) return;
                estado.criteriosAbertos = !estado.criteriosAbertos;
                if (estado.d) renderConformidade(estado.d);
            });
            const redibujarRadar = () => { if (estado.d && !baseVazia(estado.d)) renderRadar(estado.d); };
            const mq = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
            if (mq && mq.addEventListener) mq.addEventListener('change', redibujarRadar);
            if (typeof MutationObserver === 'function') {
                new MutationObserver(redibujarRadar)
                    .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
            }
        }
        if (window.CGT_GATE && window.CGT_GATE.pronta) {
            let sessao = null;
            try { sessao = await window.CGT_GATE.pronta; } catch (_) { sessao = null; }
            if (!sessao) {
                main && main.setAttribute('aria-busy', 'false');
                return;
            }
        }
        // Pintura antecipada da identidade (nome da rede): evita LCP tardio, já que o
        // restante só renderiza depois de ~25 requisições.
        pintarIdentidadeInicial();
        estado.d = await carregarTudo();
        renderTudo(estado.d);
        main && main.setAttribute('aria-busy', 'false');
    }

    if (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.aoMudar === 'function') {
        window.CGT_FILTROS_GLOBAIS.aoMudar(() => iniciar());
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
    else iniciar();
})();
