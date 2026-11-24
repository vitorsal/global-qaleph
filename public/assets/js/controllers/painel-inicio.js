/*
 * painel-inicio.js — Página inicial da rede (/painel/).
 *
 * É o "cartão de visita": quem entra vê primeiro que rede é esta, depois o que
 * precisa de atenção e a conformidade com o edital, as 7 dimensões, os temas
 * e o orçamento. Seções em faixas alternadas (branco / cinza), um número
 * principal por seção e detalhes recolhidos.
 *
 * Substitui controllers/painel.js e painel-visuais.js nesta página.
 */
(() => {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

    const DIMENSOES = [
        { n: 1, nome: tr('Governança'), slug: 'governanca', chave: 'D1_governanca' },
        { n: 2, nome: tr('Cooperação'), slug: 'cooperacao', chave: 'D2_cooperacao' },
        { n: 3, nome: tr('Currículo'), slug: 'curriculo', chave: 'D3_curriculo_ioc' },
        { n: 4, nome: tr('Internacionalização em casa'), slug: 'casa', chave: 'D4_em_casa_iah' },
        { n: 5, nome: tr('Mobilidade'), slug: 'mobilidade', chave: 'D5_mobilidade' },
        { n: 6, nome: tr('Produção intelectual'), slug: 'producao', chave: 'D6_producao_intelectual' },
        { n: 7, nome: tr('Setor não acadêmico'), slug: 'setor-nao-academico', chave: 'D7_setor_nao_academico' },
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

    // ── Utilidades ──────────────────────────────────────────────────────────

    function esc(v) {
        return String(v == null ? '' : v)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    function dd(item) { return (item && (item.dados || item)) || {}; }
    function chave(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
    function semAcento(v) { return String(v || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); }
    function num(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }
    function fmtInt(n) { return num(n).toLocaleString('pt-BR'); }
    function plural(n, um, varios) { return fmtInt(n) + ' ' + (n === 1 ? um : varios); }
    function mi(v) { return tr('R$ %{valor} mi', { valor: (num(v) / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) }); }
    function parseData(iso) { const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
    function fmtData(iso) { const d = parseData(iso); return d ? String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear() : ''; }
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

    // ── Checklist do edital (Anexo III) ─────────────────────────────────────

    const temTodos = (lista, fn) => lista.length > 0 && lista.every(fn);
    const temAlgum = (lista, fn) => lista.some(fn);

    const CHECKLIST = [
        { nome: tr('Coerência e adequação'), peso: 30, itens: [
            [tr('Temas estratégicos cadastrados'), s => s.temas.length > 0],
            [tr('Planos de ação vinculados aos temas'), s => temAlgum(s.temas, t => t.nPlanos > 0)],
            [tr('ODS vinculados a cada tema'), s => temTodos(s.temas, t => Array.isArray(t.ods) && t.ods.length > 0)],
            [tr('Políticas públicas vinculadas a cada tema'), s => temTodos(s.temas, t => Array.isArray(t.politicas) && t.politicas.length > 0)],
            [tr('IES de ao menos 3 regiões do país'), s => s.regioes.size >= 3],
        ] },
        { nome: tr('Promoção da internacionalização'), peso: 35, itens: [
            [tr('PEI registrado por IES'), s => temTodos(s.ies, i => { const p = s.peiPorIES[chave(i.sigla)]; return p && p !== 'Não possui'; })],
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
            [tr('Páginas de PPG em língua estrangeira'), s => s.paginasPpg.length > 0],
        ] },
        { nome: tr('Inclusão e redução de assimetrias'), peso: 25, itens: [
            [tr('Diagnóstico de linha de base das IES'), s => temTodos(s.ies, i => Array.isArray(i.base) && i.base.length >= 7)],
            [tr('IDH-M dos municípios dos PPGs'), s => temTodos(s.ppgs, p => p.idhm_municipio != null && p.idhm_municipio !== '')],
            [tr('Orçamento distribuído por IES'), s => temAlgum(s.orcamento, o => o.escopo === 'ies' || o.nivel === 'instituicao')],
            [tr('Dados de diversidade dos beneficiários'), s => temTodos(s.benef, b => !!b.genero && !!b.raca_etnia)],
            [tr('Análise SWOT da rede'), s => temAlgum(s.ies, i => !!(i.swot || i.forcas))],
        ] },
        { nome: tr('Governança e monitoramento'), peso: 10, itens: [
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
                return { rotulo, ok };
            });
            return { nome: c.nome, peso: c.peso, itens, ok: itens.filter(i => i.ok).length };
        });
    }

    // ── Montagem dos dados ──────────────────────────────────────────────────

    function situacaoTexto(v, parcial) {
        const s = semAcento(v);
        if (!s || s === 'nao' || s === 'nao possui') return false;
        return s === parcial ? false : true;
    }

    async function carregarTudo() {
        const r = encodeURIComponent(rede());
        const [
            redeInfo, consolidado, resumoProd, paridade,
            temas, planos, orcamento, convenios, benef, diagnostico, riscos, mobilidade,
            curriculo, comunicacao, paginasPpg, membros, marcos, govIES, pei, temaPpg,
        ] = await Promise.all([
            api('/api/redes/' + r),
            api('/api/indicadores/' + r + '/painel-consolidado'),
            api('/api/producoes/' + r + '/resumo-painel'),
            api('/api/governanca/' + r + '/comites/paridade'),
            carregar('temas'), carregar('planos'), carregar('orcamento'), carregar('convenios'),
            carregar('beneficiarios'), carregar('diagnostico'), carregar('riscos'), carregar('mobilidade'),
            carregar('curriculo_internacional'), carregar('comunicacao'), carregar('comunicacao_ppgs'),
            carregar('membros'), carregar('marcos_governanca'), carregar('governanca_ies'),
            carregar('plano_acao_pei'), carregar('tema_ppg'),
        ]);

        const planosPorTema = {};
        planos.map(dd).forEach(p => { const k = p.tema || p.tema_nome; if (k) planosPorTema[k] = (planosPorTema[k] || 0) + 1; });

        const orcPorTema = {};
        orcamento.map(dd).forEach(o => {
            if (o.escopo !== 'tema' && o.nivel !== 'tema') return;
            const k = o.tema || o.tema_id;
            if (!k) return;
            const x = orcPorTema[k] || (orcPorTema[k] = { aprovado: 0, executado: 0 });
            x.aprovado += num(o.aprovado);
            x.executado += num(o.executado);
        });

        const temasN = temas.map(dd).map(t => Object.assign({}, t, {
            nPlanos: planosPorTema[t.nome] || 0,
            orc: orcPorTema[t.nome] || orcPorTema[t.id] || { aprovado: 0, executado: 0 },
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
            rede: redeInfo || {}, consolidado: consolidado || {}, prod: resumoProd || {}, paridade,
            temas: temasN, orcamento: orcamento.map(dd), convenios: convenios.map(dd), benef: benef.map(dd),
            ies, regioes, riscos: riscos.map(dd), mobilidade, curriculo: curriculo.map(dd),
            comunicacao, paginasPpg, membros: membros.map(dd),
            marcos: marcos.map(dd).filter(m => parseData(m.data_limite_capes)).sort((a, b) => parseData(a.data_limite_capes) - parseData(b.data_limite_capes)),
            govIES: Object.values(govIESPor), govIESPor, peiPorIES, ppgs,
        };
    }

    // ── Seções ──────────────────────────────────────────────────────────────

    function renderIdentidade(s) {
        const nome = s.rede.nome || s.rede.sigla || rede().toUpperCase();
        const coord = s.rede.ies_coordenadora || (s.ies.find(i => i.is_coordenadora) || {}).sigla || '';
        const fim = parseData(s.rede.contrato_fim);
        const vigencia = fim ? tr('até %{mes} de %{ano}', { mes: MESES[fim.getMonth()], ano: fim.getFullYear() }) : '';
        const meta = [tr('Rede CAPES-Global'), coord ? tr('coordenada pela %{ies}', { ies: coord }) : '', vigencia].filter(Boolean).join(' · ');

        const partes = [];
        if (s.ies.length) partes.push(plural(s.ies.length, tr('instituição'), tr('instituições')) + (s.regioes.size ? ' ' + tr('em %{regioes} do país', { regioes: plural(s.regioes.size, tr('região'), tr('regiões')) }) : ''));
        if (s.temas.length) partes.push(plural(s.temas.length, tr('tema estratégico'), tr('temas estratégicos')));
        if (s.ppgs.length) partes.push(plural(s.ppgs.length, tr('programa de pós-graduação'), tr('programas de pós-graduação')));
        const resumo = partes.length ? listaNatural(partes) + '.' : '';

        const siglas = s.ies.map(i => i.sigla).sort((a, b) => (chave(a) === chave(coord) ? -1 : chave(b) === chave(coord) ? 1 : a.localeCompare(b)));

        // Régua do projeto
        const pontos = s.marcos.map(m => ({ rotulo: ROTULO_MARCO[m.tipo_marco] || m.tipo_marco, data: m.data_limite_capes, feito: ['ENTREGUE', 'APROVADA_CAPES'].indexOf(String(m.status_entrega).toUpperCase()) >= 0 }));
        if (fim) pontos.push({ rotulo: tr('Fim da vigência'), data: s.rede.contrato_fim, fim: true });
        const proximo = pontos.find(p => !p.feito && !p.fim && diasAte(p.data) >= 0);
        let regua = '';
        if (pontos.length) {
            const datas = pontos.map(p => parseData(p.data));
            const h = hoje();
            const ini = new Date(Math.min(h, datas[0]) - 60 * 86400000);
            const fimR = new Date(Math.max(h, datas[datas.length - 1]));
            const pos = (d) => ((d - ini) / (fimR - ini) * 100).toFixed(2) + '%';
            regua = '<div class="pi-regua" role="img" aria-label="' + esc(proximo ? tr('Linha do tempo do projeto. Próximo prazo: %{marco}, %{data}', { marco: proximo.rotulo, data: fmtData(proximo.data) }) : tr('Linha do tempo do projeto')) + '">'
                + '<span class="pi-regua-eixo"></span><span class="pi-regua-passado" style="width:' + pos(h) + '"></span>'
                + '<span class="pi-regua-ponto pi-regua-ponto--hoje" style="left:' + pos(h) + '" title="' + esc(tr('Hoje')) + '"></span>'
                + pontos.map(p => '<span class="pi-regua-ponto' + (p === proximo ? ' pi-regua-ponto--proximo' : p.feito ? ' pi-regua-ponto--feito' : '') + '" style="left:' + pos(parseData(p.data)) + '" title="' + esc(p.rotulo + ' · ' + fmtData(p.data)) + '" tabindex="0"></span>').join('')
                + '</div>'
                + '<div class="pi-regua-legenda"><span>' + (proximo ? tr('<strong>Próximo prazo:</strong> %{marco}, %{data}', { marco: esc(proximo.rotulo.toLowerCase()), data: esc(fmtData(proximo.data)) }) : tr('Sem prazos pendentes')) + '</span>'
                + (fim ? '<span>' + tr('Fim: %{data}', { data: esc(MESES[fim.getMonth()].slice(0, 3) + '/' + fim.getFullYear()) }) + '</span>' : '') + '</div>';
        }

        el('pi-identidade').innerHTML = '<div class="pi-id">'
            + '<p class="pi-id-meta">' + esc(meta) + '</p>'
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
                lista.push({ nivel: 'aviso', titulo: tr('Comitê Gestor sem membros cadastrados'), detalhe: tr('0 de %{meta} representantes', { meta: num(par.meta_membros_comite_gestor || 12) }), href: rota('comite-gestor') });
            } else if (!par.paridade_completa) {
                const faltam = (par.detalhes_por_ies || []).filter(x => !x.completo).map(x => x.ies);
                lista.push({ nivel: 'aviso', titulo: tr('Comitê Gestor sem paridade'), detalhe: faltam.length ? tr('Faltam representantes de %{lista}', { lista: listaNatural(faltam) }) : tr('Paridade incompleta'), href: rota('comite-gestor') });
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
            + '<div class="pi-barra" role="img" aria-label="' + esc(tr('%{ok} de %{total} itens atendidos', { ok: ok, total: total })) + '"><span style="width:' + pct + '%"></span></div>'
            + '<div id="pi-criterios"' + (aberto ? '' : ' hidden') + '>'
            + crit.map(c => '<div class="pi-criterio"><div class="pi-criterio-head"><span>' + esc(c.nome) + ' <small>' + tr('· %{peso} pts', { peso: c.peso }) + '</small></span><span class="pi-n">' + c.ok + '/' + c.itens.length + '</span></div>'
                + '<ul>' + c.itens.map(i => '<li class="' + (i.ok ? 'ok' : '') + '"><span class="pi-dot ' + (i.ok ? 'pi-dot--ok' : 'pi-dot--vazio') + '" aria-hidden="true"></span>' + esc(i.rotulo)
                    + '<span class="pi-sr">' + (i.ok ? tr(': atendido') : tr(': pendente')) + '</span></li>').join('') + '</ul></div>').join('')
            + '</div>'
            + '<button type="button" class="pi-link" aria-expanded="' + aberto + '" aria-controls="pi-criterios" data-pi-acao="criterios">' + (aberto ? tr('Ocultar itens') : tr('Ver itens por critério')) + '</button>';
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
            + partes.map(p => '<span title="' + esc(p.rot + ': ' + mi(p.v)) + '" style="width:' + (p.v / total * 100).toFixed(2) + '%;background:' + p.cor + '"></span>').join('') + '</div>'
            + '<div class="pi-legenda">' + partes.map(p => '<span><i style="background:' + p.cor + '"></i>' + esc(p.rot) + ' ' + Math.round(p.v / total * 100) + '%</span>').join('') + '</div>'
            + (anos ? '<p class="pi-orc-anos">' + tr('Por exercício: %{anos}', { anos: esc(anos) }) + '</p>' : '')
            + '<a class="pi-link" href="' + esc(rota('orcamento')) + '">' + tr('Ver orçamento completo') + '</a>';
    }

    // ── PDF ─────────────────────────────────────────────────────────────────

    function injetarTopbar() {
        if (el('pi-topbar')) return;
        const acoes = document.querySelector('.cgt-topbar-acoes');
        if (!acoes) return;
        const wrap = document.createElement('div');
        wrap.id = 'pi-topbar';
        wrap.className = 'pn-topbar-info';
        wrap.innerHTML = '<button type="button" class="pn-btn-pdf" id="pi-btn-pdf">'
            + '<i class="fi fi-rr-download" style="font-size:var(--fs-xs);" aria-hidden="true"></i> ' + tr('Exportar PDF') + '</button>'
            + '<span class="nav-sep" style="height:22px;margin:0 4px;"></span>';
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
                    sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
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

    // ── Orquestração ────────────────────────────────────────────────────────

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
        }
        if (window.CGT_GATE && window.CGT_GATE.pronta) {
            let sessao = null;
            try { sessao = await window.CGT_GATE.pronta; } catch (_) { sessao = null; }
            if (!sessao) {
                main && main.setAttribute('aria-busy', 'false');
                return;
            }
        }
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
