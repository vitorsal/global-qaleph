/* ============================================================
 * d3d4-calc.js
 * Cálculo operacional das Dimensões 3 (IoC) e 4 (Internacionalização em Casa)
 * a partir dos dados do módulo curriculo-internacional/.
 *
 * Consome:
 *   window.CI_DISCIPLINAS
 *   window.CI_CURSOS_CAPACITACAO
 *   window.CI_EVENTOS_CAMPUS
 *
 * Expõe:
 *   window.D3D4 = { calcularD3, calcularD4, INDICADORES_D3, INDICADORES_D4,
 *                   totalPPGsRede, totalIESRede, temDadosCI }
 *
 * Compartilhado por dimensoes-mock.js e painel-mock.js.
 * ============================================================ */
(() => {
    'use strict';

    // Totais fixos da rede (derivados de IES_POR_REDE/PPGS_POR_IES do
    // curriculo-internacional-mock.js). Duplicados aqui para evitar
    // acoplamento em tempo de carga.
    const TOTAL_IES_POR_REDE = {
        gaia: 6, riuds: 3, uniclima: 3,
    };

    const TOTAL_PPGS_POR_REDE = {
        gaia: 20,    // UFG4 + UFRRJ3 + UNISC3 + UFC4 + UFPE3 + UFPA3
        riuds: 9,    // USP3 + UFPR3 + UFAM3
        uniclima: 7, // INPE2 + UFRGS2 + UFRN3
    };

    const INDICADORES_D3 = {
        d3_1: { nome: 'Disciplinas em L.E.',          unidade: 'disciplinas/ano', descricao: 'Média anual (FAQ Q26)',     icone: 'fi-rr-book-alt' },
        d3_2: { nome: 'Discentes alcançados',         unidade: 'discentes/ano',   descricao: 'Média anual',                icone: 'fi-rr-users' },
        d3_3: { nome: 'Idiomas ofertados',            unidade: 'idiomas',         descricao: 'Distintos',                  icone: 'fi-rr-language' },
        d3_4: { nome: 'PPGs com disc. L.E.',          unidade: '%',               descricao: 'Do total de PPGs da rede',   icone: 'fi-rr-graduation-cap' },
        d3_5: { nome: 'Cursos de capacitação',        unidade: 'cursos',          descricao: 'Ativos ou concluídos',       icone: 'fi-rr-chalkboard' },
        d3_6: { nome: 'Português p/ estrangeiros',    unidade: 'sim/não',         descricao: 'Oferta disponível',          icone: 'fi-rr-globe' },
        d3_7: { nome: 'Compartilhados na rede',       unidade: 'cursos',          descricao: 'Capacitação compartilhável', icone: 'fi-rr-share' },
    };

    const INDICADORES_D4 = {
        d4_1: { nome: 'Eventos no campus',            unidade: 'eventos',        descricao: 'Internacionais realizados',   icone: 'fi-rr-calendar' },
        d4_2: { nome: 'Público total',                unidade: 'participantes',  descricao: 'Soma estimada',                icone: 'fi-rr-users-alt' },
        d4_3: { nome: 'Público internacional',        unidade: 'participantes',  descricao: 'Estrangeiros nos eventos',     icone: 'fi-rr-globe' },
        d4_4: { nome: 'Países representados',         unidade: 'países',         descricao: 'Distintos no total',            icone: 'fi-rr-world' },
        d4_5: { nome: 'Diversidade de tipos',         unidade: 'tipos',          descricao: 'Seminários, congressos, etc.', icone: 'fi-rr-apps' },
        d4_6: { nome: 'Eventos multilíngues',         unidade: '%',              descricao: 'Com mais de 1 idioma',          icone: 'fi-rr-comment' },
        d4_7: { nome: 'IES com eventos',              unidade: '%',              descricao: 'Da rede com ao menos 1 evento', icone: 'fi-rr-building' },
    };

    function getDados(rede, ies) {
        const disc = (window.CI_DISCIPLINAS || []).filter(d => d.rede === rede && (!ies || d.ies === ies));
        const cur  = (window.CI_CURSOS_CAPACITACAO || []).filter(c => c.rede === rede && (!ies || c.ies === ies));
        const evt  = (window.CI_EVENTOS_CAMPUS || []).filter(e => e.rede === rede && (!ies || e.ies === ies));
        return { disciplinas: disc, cursos: cur, eventos: evt };
    }

    function calcularScoreDimensao(indicadores, dados) {
        const keys = Object.keys(indicadores);
        let preenchidos = 0;
        keys.forEach(k => {
            const cfg = indicadores[k];
            const v = dados[k];
            if (cfg.unidade === 'sim/não') { if (v === true) preenchidos++; }
            else if (v > 0) preenchidos++;
        });
        return Math.round((preenchidos / keys.length) * 100);
    }

    function calcularD3(rede, opts) {
        opts = opts || {};
        const { disciplinas, cursos } = getDados(rede, opts.ies);
        const totalPPGs = opts.totalPPGs != null ? opts.totalPPGs : (TOTAL_PPGS_POR_REDE[rede] || 0);

        // d3_1 e d3_2: média por período (FAQ Q26: divide sempre por 4)
        const periodos = [...new Set(disciplinas.map(d => d.periodo))].sort().slice(-4);
        const somaDisc = periodos.reduce((s, p) => s + disciplinas.filter(d => d.periodo === p).length, 0);
        const somaAlunos = periodos.reduce((s, p) =>
            s + disciplinas.filter(d => d.periodo === p).reduce((a, d) => a + (d.discentes_matriculados || 0), 0), 0);
        const d3_1 = +(somaDisc / 4).toFixed(1);
        const d3_2 = Math.round(somaAlunos / 4);

        const d3_3 = new Set(disciplinas.map(d => d.idioma)).size;

        const ppgsComDisc = new Set(disciplinas.map(d => d.ppg)).size;
        const d3_4 = totalPPGs > 0 ? Math.round((ppgsComDisc / totalPPGs) * 100) : 0;

        const d3_5 = cursos.filter(c => c.status !== 'planejado').length;
        const d3_6 = cursos.some(c => c.tipo === 'portugues_estrangeiros');
        const d3_7 = cursos.filter(c => c.compartilhado_rede).length;

        const indicadores = { d3_1, d3_2, d3_3, d3_4, d3_5, d3_6, d3_7 };
        return { indicadores, score: calcularScoreDimensao(INDICADORES_D3, indicadores) };
    }

    function calcularD4(rede, opts) {
        opts = opts || {};
        const { eventos } = getDados(rede, opts.ies);
        const totalIES = opts.totalIES != null ? opts.totalIES : (TOTAL_IES_POR_REDE[rede] || 0);

        const d4_1 = eventos.length;
        const d4_2 = eventos.reduce((s, e) => s + (e.publico_estimado || 0), 0);
        const d4_3 = eventos.reduce((s, e) => s + (e.publico_internacional || 0), 0);
        const d4_4 = new Set(eventos.flatMap(e => e.paises_representados || [])).size;
        const d4_5 = new Set(eventos.map(e => e.tipo)).size;

        const multilingues = eventos.filter(e => (e.idiomas || []).length > 1).length;
        const d4_6 = eventos.length > 0 ? Math.round((multilingues / eventos.length) * 100) : 0;

        const iesComEvento = new Set(eventos.map(e => e.ies)).size;
        const d4_7 = totalIES > 0 ? Math.round((iesComEvento / totalIES) * 100) : 0;

        const indicadores = { d4_1, d4_2, d4_3, d4_4, d4_5, d4_6, d4_7 };
        return { indicadores, score: calcularScoreDimensao(INDICADORES_D4, indicadores) };
    }

    function totalPPGsRede(rede) { return TOTAL_PPGS_POR_REDE[rede] || 0; }
    function totalIESRede(rede)  { return TOTAL_IES_POR_REDE[rede]  || 0; }

    function temDadosCI() {
        return Array.isArray(window.CI_DISCIPLINAS) && window.CI_DISCIPLINAS.length > 0;
    }

    window.D3D4 = {
        INDICADORES_D3, INDICADORES_D4,
        calcularD3, calcularD4,
        totalPPGsRede, totalIESRede,
        temDadosCI,
    };
})();
