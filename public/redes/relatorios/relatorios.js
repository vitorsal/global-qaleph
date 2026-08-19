/* ============================================================
 * relatorios.js — Relatórios (CAPES Global · teste)
 *
 * Módulo novo: não é porte de mock nenhum. Existe porque as peças que a rede
 * deve à CAPES (Edital 13/2025, itens 27.3 e 27.4; Portaria 08/2018) não
 * tinham onde ser acompanhadas, e porque são elas que dizem quais dos 686
 * campos do schema importam primeiro.
 *
 * Uma peça = um período. `relatorio_anual` de 2026 é uma linha; o de 2028 é
 * outra. A estrutura é herdada: a avaliação final traz as seções do relatório
 * anual e da intermediária, marcadas com `herdada_de` — quem define isso é
 * RELATORIOS.md, e o catálogo aqui é gerado dele.
 *
 * Três números por linha, e o terceiro é o que faz a tela valer:
 *   prazo        calculado sobre a vigência (termos / redes / painel)
 *   completude   campos distintos preenchidos sobre campos exigidos
 *   o que falta  a lista, com link para o módulo onde se preenche
 *
 * Somente leitura. Gerar arquivo não escreve nada no Firestore; a trilha das
 * entregas mora em `relatorios`, e quem a preenche é a tela de cadastro.
 * ============================================================ */
(() => {
    'use strict';

    const { carregar, carregarDoc, configRede, esc, carregando } = window.CGT;
    const CATALOGO = window.CGT_RELATORIOS || [];

    /* ---------- Presentacional ---------- */

    // Coleções que são documento único — `carregar()` devolveria lista vazia.
    const DOC_UNICO = { painel: 'config', diagnostico_swot: 'rede' };

    // Onde se preenche cada coleção. Coleção sem tela ainda é o caso mais
    // comum (20 das 38), e dizer isso é mais honesto que um link quebrado.
    const MODULO = {
        // Caminho relativo a /{base}/relatorios/. A sidebar passou a ser
        // organizada pelas 7 dimensões do Anexo III, então "onde preencher"
        // aponta para a dimensão a que a coleção pertence — e não mais para
        // um módulo por coleção.
        governanca: '../dimensao/governanca/',
        plano_acao_pei: '../dimensao/governanca/',
        riscos: '../dimensao/governanca/',
        diagnostico: '../dimensao/governanca/',
        convenios: '../dimensao/cooperacao/',
        comunicacao: '../dimensao/cooperacao/',
        comunicacao_ppgs: '../dimensao/cooperacao/',
        projetos: '../dimensao/cooperacao/',
        curriculo_internacional: '../dimensao/curriculo/',
        mobilidade: '../dimensao/mobilidade/',
        bolsas: '../dimensao/mobilidade/',
        producao_cientifica: '../dimensao/producao/',
        propriedade_intelectual: '../dimensao/producao/',
        setor_nao_academico: '../dimensao/setor-nao-academico/',
        dimensoes: '../dimensao/governanca/',
        dimensoes_baseline: '../dimensao/governanca/',

        plano_acao: '../plano-acao/',
        painel: '../painel/',
        orcamento: '../orcamento/',
        despesas: '../orcamento/',
        bolsas_cotas: '../orcamento/',
        repasses: '../orcamento/',
        contrapartidas: '../orcamento/',
        faps: '../orcamento/',
        pedidos: '../capes-pedidos/',

        termos: '../instrumentos/',
        documentos: '../instrumentos/',
        reunioes: '../instrumentos/',

        membros: '../configuracoes/',
        beneficiarios: '../configuracoes/',
        redes: '../configuracoes/',
    };

    const NIVEL_LABEL = {
        'rede': 'Rede',
        'projeto': 'Projeto',
        'instrumento de repasse': 'Repasse',
    };

    /* ---------- Estado ---------- */
    const estado = {
        dados: {},          // colecao -> array de documentos
        rede: null,
        vigencia: null,     // { inicio: Date, fim: Date, origem: string } | null
        linhas: [],
        expandida: null,
        filtros: { nivel: '', situacao: '' },
        carregado: false,
    };

    /* ---------- Datas ---------- */

    /**
     * 'AAAA-MM-DD' ou 'AAAA-MM' -> Date (UTC, para não deslizar um dia).
     *
     * `fim: true` muda o que o mês sem dia significa: o ÚLTIMO dia dele, e não
     * o primeiro. Mês sem dia numa data de encerramento é o mês inteiro — ler
     * '2028-02' como 01/02 corta 28 dias de vigência. É a mesma regra de
     * `normalizarVigencia` no servidor (cronogramaRelatorios.ts), e as duas
     * pontas precisam concordar: era o mesmo dado significando dois meses
     * diferentes conforme a tela que o lia.
     */
    function paraData(v, fim) {
        if (!v) return null;
        if (v && typeof v.toDate === 'function') return v.toDate();
        const s = String(v).trim();
        const m = s.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);
        if (!m) return null;
        // Dia 0 do mês SEGUINTE é o último dia deste — o próprio Date resolve
        // fevereiro e ano bissexto.
        const d = m[3]
            ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))
            : (fim ? new Date(Date.UTC(+m[1], +m[2], 0))
                   : new Date(Date.UTC(+m[1], +m[2] - 1, 1)));
        return isNaN(d) ? null : d;
    }

    function somaDias(d, n) {
        const x = new Date(d.getTime());
        x.setUTCDate(x.getUTCDate() + n);
        return x;
    }

    function somaAnos(d, n) {
        const x = new Date(d.getTime());
        x.setUTCFullYear(x.getUTCFullYear() + n);
        return x;
    }

    function iso(d) {
        return d ? d.toISOString().slice(0, 10) : '';
    }

    /**
     * Formata a partir das partes UTC. `CGT.fmtData` faz `new Date(iso)` e
     * imprime no fuso local — em UTC-3 isso mostra 13/04 para uma data que é
     * 14/04, e prazo exibido um dia antes do real não é detalhe.
     */
    function fmtDataBR(d) {
        if (!d) return '—';
        const p = n => String(n).padStart(2, '0');
        return p(d.getUTCDate()) + '/' + p(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear();
    }

    function diasAte(d) {
        if (!d) return null;
        return Math.round((d.getTime() - Date.now()) / 86400000);
    }

    /* ---------- Vigência ---------- */

    /**
     * A vigência da rede é o marco de todos os prazos. Três fontes, nesta
     * ordem: o termo de outorga (o documento que de fato inicia a contagem),
     * o contrato da rede, e o cabeçalho do painel. Sem nenhuma, a tela mostra
     * as peças sem prazo e diz o que preencher — melhor que inventar data.
     */
    function resolverVigencia() {
        const termos = estado.dados.termos || [];
        const outorga = termos.find(t => t.tipo === 'outorga_rede')
                     || termos.find(t => String(t.tipo || '').indexOf('adesao_coordenadora') === 0);
        if (outorga) {
            const ini = paraData(outorga.vigencia_inicio) || paraData(outorga.data_assinatura);
            const fim = paraData(outorga.vigencia_fim, true);
            if (ini) return { inicio: ini, fim: fim, origem: 'termos.data_assinatura' };
        }
        const rede = estado.rede;
        if (rede && rede.vigencia && paraData(rede.vigencia.inicio)) {
            return {
                inicio: paraData(rede.vigencia.inicio),
                fim: paraData(rede.vigencia.fim, true),
                origem: 'redes.vigencia',
            };
        }
        const painel = (estado.dados.painel || [])[0];
        if (painel && paraData(painel.periodo_inicio)) {
            return {
                inicio: paraData(painel.periodo_inicio),
                fim: paraData(painel.periodo_fim, true),
                origem: 'painel.periodo_inicio',
            };
        }
        return null;
    }

    /* ---------- Períodos: uma peça = um período ---------- */

    /** Fim do enésimo ano de vigência (ano 1 = um ano após o início). */
    function fimDoAno(n) {
        const v = estado.vigencia;
        return v && v.inicio ? somaDias(somaAnos(v.inicio, n), -1) : null;
    }

    function semPrazo(motivo) {
        return { prazo: null, motivo: motivo };
    }

    function periodosDaPeca(peca) {
        const v = estado.vigencia;
        const semVigencia = 'sem vigência da rede — preencha `termos` (outorga da rede) ou `redes.vigencia`';

        switch (peca.id) {
            case 'relatorio_anual':
                if (!v) return [Object.assign({ rotulo: 'ano 1', ano: null }, semPrazo(semVigencia)),
                                Object.assign({ rotulo: 'ano 3', ano: null }, semPrazo(semVigencia))];
                return [1, 3].map(n => ({
                    rotulo: `ano ${n}`,
                    ano: fimDoAno(n) ? fimDoAno(n).getUTCFullYear() : null,
                    prazo: fimDoAno(n),
                    motivo: null,
                }));

            case 'avaliacao_intermediaria':
                if (!v) return [Object.assign({ rotulo: 'ano 2', ano: null }, semPrazo(semVigencia))];
                return [{
                    rotulo: 'ano 2',
                    ano: fimDoAno(2) ? fimDoAno(2).getUTCFullYear() : null,
                    prazo: fimDoAno(2),
                    motivo: null,
                }];

            case 'avaliacao_final':
                if (!v || !v.fim) {
                    return [Object.assign({ rotulo: 'fim da vigência', ano: null },
                        semPrazo(v ? 'sem `vigencia_fim` no termo da rede' : semVigencia))];
                }
                return [{
                    rotulo: 'fim da vigência',
                    ano: v.fim.getUTCFullYear(),
                    prazo: somaDias(v.fim, 90),
                    motivo: null,
                }];

            case 'indicadores_evolucao':
                // Contínuo por definição (item 27.4): não tem data-limite, tem
                // atualização. O "prazo" aqui seria ficção.
                return [{ rotulo: 'contínuo', ano: null, prazo: null,
                          motivo: 'entrega contínua — sem data-limite' }];

            case 'relatorio_tecnico_parcial':
            case 'relatorio_tecnico_final': {
                const projetos = estado.dados.projetos || [];
                if (!projetos.length) {
                    return [Object.assign({ rotulo: 'por projeto', ano: null, vazio: true },
                        semPrazo('nenhum projeto cadastrado em `projetos`'))];
                }
                return projetos.map(p => {
                    const fim = paraData(p.data_fim, true);
                    const ehFinal = peca.id === 'relatorio_tecnico_final';
                    return {
                        rotulo: p.nome || p.id,
                        ano: fim ? fim.getUTCFullYear() : null,
                        escopo: 'projeto',
                        vinculo_id: p.id,
                        prazo: ehFinal && fim ? somaDias(fim, 30) : null,
                        motivo: ehFinal
                            ? (fim ? null : 'sem `projetos.data_fim`')
                            : 'data-limite fixada na documentação de concessão',
                    };
                });
            }

            case 'prestacao_contas_anual': {
                const repasses = estado.dados.repasses || [];
                if (!repasses.length) {
                    return [Object.assign({ rotulo: 'por instrumento', ano: null, vazio: true },
                        semPrazo('nenhum instrumento em `repasses`'))];
                }
                const linhas = [];
                repasses.forEach(r => {
                    const ini = paraData(r.vigencia && r.vigencia.inicio);
                    const fim = paraData(r.vigencia && r.vigencia.fim, true);
                    const nome = r.numero_auxpe || r.numero_processo || r.id;
                    if (!ini || !fim) {
                        linhas.push(Object.assign(
                            { rotulo: nome, ano: null, escopo: 'repasse', vinculo_id: r.id },
                            semPrazo('sem `repasses.vigencia`')));
                        return;
                    }
                    // Um exercício por ano de vigência, prazo 60 dias depois.
                    for (let n = 1; somaAnos(ini, n - 1) < fim && n <= 10; n++) {
                        const fimAno = somaDias(somaAnos(ini, n), -1);
                        linhas.push({
                            rotulo: `${nome} · ano ${n}`,
                            ano: fimAno.getUTCFullYear(),
                            escopo: 'repasse',
                            vinculo_id: r.id,
                            prazo: somaDias(fimAno, 60),
                            motivo: null,
                        });
                    }
                });
                return linhas;
            }

            case 'prestacao_contas_final': {
                const repasses = estado.dados.repasses || [];
                if (!repasses.length) {
                    return [Object.assign({ rotulo: 'por instrumento', ano: null, vazio: true },
                        semPrazo('nenhum instrumento em `repasses`'))];
                }
                return repasses.map(r => {
                    const fim = paraData(r.vigencia && r.vigencia.fim, true);
                    return {
                        rotulo: r.numero_auxpe || r.numero_processo || r.id,
                        ano: fim ? fim.getUTCFullYear() : null,
                        escopo: 'repasse',
                        vinculo_id: r.id,
                        prazo: fim ? somaDias(fim, 60) : null,
                        motivo: fim ? null : 'sem `repasses.vigencia.fim`',
                    };
                });
            }

            default:
                return [{ rotulo: '—', ano: null, prazo: null, motivo: null }];
        }
    }

    /* ---------- Completude ---------- */

    function temConteudo(v) {
        if (v === null || v === undefined || v === '') return false;
        if (Array.isArray(v)) return v.length > 0;
        if (typeof v === 'object') {
            if (typeof v.toDate === 'function') return true;
            return Object.keys(v).length > 0;
        }
        return true;
    }

    /**
     * Resolve `planos[].prazo` dentro de um documento: desce por `planos`,
     * e se o segmento termina em `[]` basta um elemento do array atender.
     * Objeto vazio e array vazio contam como não preenchido — o campo existir
     * não é o que o relatório precisa.
     */
    function preenchido(doc, caminho) {
        const partes = String(caminho).split('.');

        function desce(valor, i) {
            if (i >= partes.length) return temConteudo(valor);
            if (valor === null || valor === undefined) return false;
            let chave = partes[i];
            const lista = chave.endsWith('[]');
            if (lista) chave = chave.slice(0, -2);
            const proximo = valor[chave];
            if (lista) {
                if (!Array.isArray(proximo) || !proximo.length) return false;
                if (i === partes.length - 1) return proximo.some(temConteudo);
                return proximo.some(item => desce(item, i + 1));
            }
            return desce(proximo, i + 1);
        }

        return desce(doc, 0);
    }

    /**
     * Um campo está atendido quando ao menos um documento da coleção o traz
     * preenchido. Não é média: para gerar a peça o que importa é o dado
     * existir; a conferência linha a linha é a própria peça.
     *
     * Memoizado: são ~1.000 pares (coleção, campo) e a resposta é recalculada
     * a cada filtro. O cache morre junto com a carga dos dados.
     */
    const memoCampo = new Map();
    function campoAtendido(colecao, campo) {
        const chave = colecao + '.' + campo;
        if (memoCampo.has(chave)) return memoCampo.get(chave);
        const docs = estado.dados[colecao] || [];
        const r = docs.some(d => preenchido(d, campo));
        memoCampo.set(chave, r);
        return r;
    }

    function avaliarPeca(peca) {
        const vistos = new Set();
        const porColecao = new Map();
        let exigidos = 0;
        let atendidos = 0;

        peca.secoes.forEach(sec => {
            sec.campos.forEach(campo => {
                const chave = sec.colecao + '.' + campo;
                if (vistos.has(chave)) return;     // mesmo campo em duas seções
                vistos.add(chave);
                exigidos++;
                const ok = campoAtendido(sec.colecao, campo);
                if (ok) atendidos++;
                if (!porColecao.has(sec.colecao)) {
                    porColecao.set(sec.colecao, { total: 0, ok: 0, faltando: [] });
                }
                const c = porColecao.get(sec.colecao);
                c.total++;
                if (ok) c.ok++;
                else c.faltando.push(campo);
            });
        });

        return {
            exigidos,
            atendidos,
            pct: exigidos ? Math.round((atendidos / exigidos) * 100) : 0,
            porColecao,
        };
    }

    /* ---------- Montagem das linhas ---------- */

    function situacaoDe(linha) {
        const dias = diasAte(linha.prazo);
        if (linha.entrega && ['enviado', 'aprovado', 'em_analise'].indexOf(linha.entrega.status) >= 0) {
            return { chave: 'entregue', label: 'Entregue', classe: 'ok' };
        }
        if (dias === null) return { chave: 'sem_prazo', label: 'Sem prazo', classe: 'neutro' };
        if (dias < 0) return { chave: 'vencida', label: 'Vencida', classe: 'danger' };
        if (dias <= 60) return { chave: 'proxima', label: `Em ${dias} d`, classe: 'alerta' };
        return { chave: 'futura', label: 'No prazo', classe: 'neutro' };
    }

    function montarLinhas() {
        const entregas = estado.dados.relatorios || [];
        const linhas = [];

        CATALOGO.forEach(peca => {
            const aval = avaliarPeca(peca);
            periodosDaPeca(peca).forEach(per => {
                // A trilha da entrega, quando já existe, mora em `relatorios`.
                const entrega = entregas.find(e =>
                    e.tipo === peca.id
                    && (per.ano == null || Number(e.ano_referencia) === per.ano)
                    && (!per.vinculo_id || e.vinculo_id === per.vinculo_id));
                const linha = Object.assign({}, per, { peca, aval, entrega });
                linha.situacao = situacaoDe(linha);
                linhas.push(linha);
            });
        });

        linhas.sort((a, b) => {
            const pa = a.prazo ? a.prazo.getTime() : Infinity;
            const pb = b.prazo ? b.prazo.getTime() : Infinity;
            return pa - pb;
        });
        linhas.forEach((l, i) => { l._i = i; });
        estado.linhas = linhas;
    }

    /* ---------- Render ---------- */

    function passaFiltro(l) {
        const f = estado.filtros;
        if (f.nivel && l.peca.nivel !== f.nivel) return false;
        if (f.situacao && l.situacao.chave !== f.situacao) return false;
        return true;
    }

    function renderKpis() {
        const ls = estado.linhas;
        const vencidas = ls.filter(l => l.situacao.chave === 'vencida').length;
        const proximas = ls.filter(l => l.situacao.chave === 'proxima').length;
        const exigidos = new Set();
        const faltando = new Set();
        CATALOGO.forEach(p => p.secoes.forEach(s => s.campos.forEach(c => {
            exigidos.add(s.colecao + '.' + c);
            if (!campoAtendido(s.colecao, c)) faltando.add(s.colecao + '.' + c);
        })));
        const pct = exigidos.size
            ? Math.round(((exigidos.size - faltando.size) / exigidos.size) * 100) : 0;

        const put = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
        put('kpi-pecas', ls.length || '—');
        put('kpi-vencidas', vencidas);
        put('kpi-proximas', proximas);
        put('kpi-completude', pct + '%');
        put('kpi-faltando', faltando.size);
    }

    function barra(pct) {
        const cor = pct >= 80 ? 'ok' : pct >= 40 ? 'alerta' : 'danger';
        return '<div class="rl-barra" role="img" aria-label="' + pct + '% completo">'
             + '<span class="rl-barra-fill rl-' + cor + '" style="width:' + pct + '%"></span>'
             + '</div><span class="rl-pct">' + pct + '%</span>';
    }

    function chaveDaLinha(l) {
        return l.peca.id + '|' + l.rotulo;
    }

    function linhaHTML(l, i) {
        const k = esc(chaveDaLinha(l));
        const prazo = l.prazo
            ? fmtDataBR(l.prazo)
            : '<span class="rl-sem-prazo" title="' + esc(l.motivo || '') + '">—</span>';
        const aberta = estado.expandida === chaveDaLinha(l);

        return ''
        + '<tr class="rl-linha' + (aberta ? ' rl-aberta' : '') + '" data-chave="' + k + '">'
          + '<td class="rl-td-peca">'
            + '<button class="rl-expandir" data-chave="' + k + '" aria-expanded="' + aberta + '"'
              + ' aria-label="' + (aberta ? 'Recolher' : 'Expandir') + ' ' + esc(l.peca.titulo) + '">'
              + '<i class="fi ' + (aberta ? 'fi-rr-angle-small-down' : 'fi-rr-angle-small-right') + '" aria-hidden="true"></i>'
            + '</button>'
            + '<div>'
              + '<strong>' + esc(l.peca.titulo) + '</strong>'
              + '<span class="rl-periodo">' + esc(l.rotulo) + (l.ano ? ' · ' + l.ano : '') + '</span>'
            + '</div>'
          + '</td>'
          + '<td>' + esc(NIVEL_LABEL[l.peca.nivel] || l.peca.nivel) + '</td>'
          + '<td class="rl-td-prazo">' + prazo + '</td>'
          + '<td class="rl-td-sit"><span class="rl-badge rl-' + l.situacao.classe + '">'
            + esc(l.situacao.label) + '</span></td>'
          + '<td class="rl-td-barra">' + barra(l.aval.pct)
            + '<span class="rl-frac">' + l.aval.atendidos + '/' + l.aval.exigidos + '</span></td>'
          + '<td class="rl-td-acoes">'
            + '<button class="rl-btn" data-baixar="pdf"  data-i="' + i + '" title="A peça formatada para impressão ou PDF">PDF</button>'
            + '<button class="rl-btn" data-baixar="xlsx" data-i="' + i + '" title="Os dados que a peça consome, uma aba por seção">XLSX</button>'
            + '<button class="rl-btn" data-baixar="csv"  data-i="' + i + '" title="Checklist campo a campo: o que está preenchido e o que falta">CSV</button>'
          + '</td>'
        + '</tr>'
        + (aberta ? detalheHTML(l) : '');
    }

    function detalheHTML(l) {
        const linhas = [];
        l.aval.porColecao.forEach((c, colecao) => {
            const docs = (estado.dados[colecao] || []).length;
            const mod = MODULO[colecao];
            const onde = mod
                ? '<a href="' + esc(mod) + '" class="rl-link">abrir</a>'
                : '<span class="rl-sem-tela">sem tela — importe ou cadastre direto</span>';
            const falta = c.faltando.length
                ? '<div class="rl-faltando">' + c.faltando.map(f => '<code>' + esc(f) + '</code>').join(' ') + '</div>'
                : '<div class="rl-completo">tudo que a peça exige está preenchido</div>';
            // O nome da coleção pelo que ela é, não pela chave. As chaves de
            // CAMPO abaixo ficam como estão: ali elas são o endereço exato do
            // que falta preencher, e não há rótulo humano para elas em lugar
            // nenhum do sistema.
            linhas.push(''
                + '<tr class="rl-det-linha">'
                  + '<td>' + esc(tituloDaColecao(colecao))
                    + '<span class="rl-docs">' + (docs ? docs + ' doc(s)' : 'vazia') + '</span></td>'
                  + '<td class="rl-det-num">' + c.ok + '/' + c.total + '</td>'
                  + '<td>' + falta + '</td>'
                  + '<td class="rl-det-onde">' + onde + '</td>'
                + '</tr>');
        });

        const nota = l.motivo
            ? '<p class="rl-nota"><i class="fi fi-rr-info" aria-hidden="true"></i> ' + esc(l.motivo) + '</p>'
            : '';
        const heranca = l.peca.herda
            ? '<p class="rl-nota">Herda a estrutura de <code>' + esc(l.peca.herda) + '</code>.</p>'
            : '';

        return ''
        + '<tr class="rl-detalhe"><td colspan="6">'
          + '<div class="rl-det-cab">'
            + '<div><strong>' + esc(l.peca.titulo) + '</strong> — ' + esc(l.peca.base) + '</div>'
            + '<div class="rl-det-quando">' + esc(l.peca.quando) + '</div>'
          + '</div>'
          + nota + heranca
          + '<table class="rl-det-tabela">'
            + '<thead><tr><th>coleção</th><th>campos</th><th>o que falta</th><th>onde preencher</th></tr></thead>'
            + '<tbody>' + linhas.join('') + '</tbody>'
          + '</table>'
        + '</td></tr>';
    }

    function render() {
        const corpo = document.getElementById('rl-tabela-body');
        if (!corpo) return;

        if (!estado.carregado) {
            corpo.innerHTML = '<tr><td colspan="6" class="rl-vazio">Carregando…</td></tr>';
            return;
        }
        if (!CATALOGO.length) {
            corpo.innerHTML = '<tr><td colspan="6" class="rl-vazio">'
                + 'Catálogo de peças não carregado. Gere com '
                + '<code>python gerar-schema-xlsx.py --catalogo</code>.</td></tr>';
            return;
        }

        const visiveis = estado.linhas.filter(passaFiltro);
        corpo.innerHTML = visiveis.length
            ? visiveis.map(l => linhaHTML(l, l._i)).join('')
            : '<tr><td colspan="6" class="rl-vazio">Nenhuma peça com esses filtros.</td></tr>';

        const rodape = document.getElementById('rl-rodape');
        if (rodape) {
            const v = estado.vigencia;
            rodape.innerHTML = visiveis.length + ' de ' + estado.linhas.length + ' peça(s)'
                + (v
                    ? ' · vigência ' + esc(iso(v.inicio)) + (v.fim ? ' a ' + esc(iso(v.fim)) : '')
                      + ' (de <code>' + esc(v.origem) + '</code>)'
                    : ' · <strong>sem vigência cadastrada</strong> — os prazos não podem ser calculados');
        }
        renderKpis();
    }

    /* ---------- Saídas ---------- */

    function nomeArquivo(l, ext) {
        const base = (l.peca.id + '-' + l.rotulo)
            .toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
            .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        return base + (l.ano ? '-' + l.ano : '') + '.' + ext;
    }

    /** CSV da linha: o checklist campo a campo. É plano, então cabe em CSV. */
    function baixarChecklist(l) {
        const linhas = [['peça', 'seção', 'coleção', 'campo', 'preenchido', 'para quê']];
        const vistos = new Set();
        l.peca.secoes.forEach(s => s.campos.forEach(c => {
            const k = s.colecao + '.' + c;
            if (vistos.has(k)) return;
            vistos.add(k);
            linhas.push([l.peca.id, s.secao, s.colecao, c,
                         campoAtendido(s.colecao, c) ? 'sim' : 'NÃO', s.porque]);
        }));
        window.CGT_XLSX.baixarCsv(nomeArquivo(l, 'csv'), linhas);
    }

    /** XLSX da linha: os dados, uma aba por coleção que a peça consome. */
    function baixarDados(l) {
        const abas = [];
        const resumo = [['peça', l.peca.titulo], ['período', l.rotulo],
                        ['prazo', l.prazo ? iso(l.prazo) : (l.motivo || '—')],
                        ['base legal', l.peca.base],
                        ['completude', l.aval.atendidos + ' de ' + l.aval.exigidos],
                        [], ['coleção', 'documentos', 'campos preenchidos']];
        l.aval.porColecao.forEach((c, colecao) => {
            resumo.push([colecao, (estado.dados[colecao] || []).length, c.ok + '/' + c.total]);
        });
        abas.push({ nome: 'Resumo', linhas: resumo });

        const porColecao = new Map();
        l.peca.secoes.forEach(s => {
            if (!porColecao.has(s.colecao)) porColecao.set(s.colecao, new Set());
            s.campos.forEach(c => porColecao.get(s.colecao).add(c));
        });

        porColecao.forEach((campos, colecao) => {
            const cols = [...campos];
            const docs = estado.dados[colecao] || [];
            const linhas = [['id'].concat(cols)];
            docs.forEach(d => {
                linhas.push([d.id].concat(cols.map(c => valorPlano(d, c))));
            });
            if (!docs.length) linhas.push(['(coleção vazia)']);
            abas.push({ nome: colecao, linhas });
        });

        window.CGT_XLSX.baixar(nomeArquivo(l, 'xlsx'), abas);
    }

    /* ---------- Vocabulário da peça impressa ----------
     *
     * A peça sai daqui para a CAPES, e saía com o nome da COLEÇÃO como título
     * de cada bloco — `plano_acao_pei`, `producao_cientifica` — e com a chave
     * de cada campo como cabeçalho de coluna. Num documento entregue, chave de
     * banco não se lê como nome de coisa: se lê como página que não terminou
     * de ser feita. E o bloco vazio era o pior deles, porque o título cru era
     * a única coisa que sobrava nele.
     *
     * O catálogo (`relatorios-catalogo.js`) é GERADO e não carrega esses
     * nomes; os títulos abaixo vêm dos cabeçalhos de SCHEMA.md, que é onde o
     * nome de cada coleção está escrito por extenso. Coleção nova sem entrada
     * aqui cai no rótulo derivado da chave — feio, mas legível, e nunca em
     * branco.
     */
    const TITULO_COLECAO = {
        afastamentos: 'Afastamentos',
        beneficiarios: 'Beneficiários',
        bolsas: 'Bolsas',
        bolsas_cotas: 'Cotas de bolsa',
        comunicacao: 'Comunicação',
        comunicacao_ppgs: 'Páginas dos PPGs',
        contrapartidas: 'Contrapartidas',
        convenios: 'Convênios',
        curriculo_internacional: 'Currículo internacional',
        despesas: 'Despesas',
        diagnostico: 'Diagnóstico das IES',
        dimensoes: 'Indicadores das dimensões',
        dimensoes_baseline: 'Linha de base das dimensões',
        documentos: 'Documentos comprobatórios',
        editais_internos: 'Editais internos',
        faps: 'Adesões de FAP',
        governanca: 'Governança da rede',
        membros: 'Membros da rede',
        mobilidade: 'Mobilidade acadêmica',
        orcamento: 'Orçamento',
        painel: 'Configuração do painel',
        pedidos: 'Pedidos de gasto',
        plano_acao: 'Plano de ação',
        plano_acao_pei: 'PEI por IES',
        producao_cientifica: 'Produção científica',
        projetos: 'Projetos',
        propriedade_intelectual: 'Propriedade intelectual',
        redes: 'Identificação da rede',
        relatorios: 'Relatórios à CAPES',
        repasses: 'Repasses',
        reunioes: 'Reuniões de governança',
        riscos: 'Riscos',
        setor_nao_academico: 'Setor não acadêmico',
        termos: 'Termos e instrumentos',
    };

    /* Siglas que a regra geral estragaria: `ies_coordenadora` viraria "Ies
     * coordenadora". São as do próprio domínio, e são poucas. */
    const SIGLAS = {
        ies: 'IES', ppg: 'PPG', ppgs: 'PPGs', pei: 'PEI', pdi: 'PDI',
        cnpj: 'CNPJ', idh: 'IDH', orcid: 'ORCID', doi: 'DOI', uf: 'UF',
        capes: 'CAPES', fap: 'FAP', faps: 'FAPs', ted: 'TED', ri: 'RI',
        auxpe: 'AUXPE', swot: 'SWOT', url: 'URL', id: 'ID',
    };

    function tituloDaColecao(colecao) {
        return TITULO_COLECAO[colecao] || rotuloDeCampo(colecao);
    }

    /**
     * Chave de campo virando cabeçalho de coluna. `data_envio` → "Data envio";
     * `ies_coordenadora` → "IES coordenadora". O caminho com ponto ou `[]`
     * (`ppgs[].nome`) fica com a última parte, que é o que a coluna mostra.
     */
    function rotuloDeCampo(campo) {
        const ultima = String(campo).split('.').pop().replace(/\[\]$/, '');
        const partes = ultima.split('_').filter(Boolean);
        return partes.map((p, i) => {
            if (SIGLAS[p]) return SIGLAS[p];
            return i === 0 ? p.charAt(0).toUpperCase() + p.slice(1) : p;
        }).join(' ');
    }

    /** Valor de um caminho, achatado para caber numa célula. */
    function valorPlano(doc, caminho) {
        const partes = String(caminho).split('.');
        let atual = doc;
        for (let i = 0; i < partes.length; i++) {
            if (atual === null || atual === undefined) return '';
            let chave = partes[i];
            const lista = chave.endsWith('[]');
            if (lista) chave = chave.slice(0, -2);
            atual = atual[chave];
            if (lista) {
                if (!Array.isArray(atual)) return '';
                const resto = partes.slice(i + 1).join('.');
                return atual.map(x => resto ? valorPlano(x, resto) : achatar(x))
                            .filter(s => s !== '').join(' | ');
            }
        }
        return achatar(atual);
    }

    function achatar(v) {
        if (v === null || v === undefined) return '';
        if (typeof v === 'number' || typeof v === 'boolean') return v;
        if (typeof v === 'string') return v;
        if (v && typeof v.toDate === 'function') return iso(v.toDate());
        if (Array.isArray(v)) return v.map(achatar).join(' | ');
        if (typeof v === 'object') {
            return Object.keys(v).map(k => k + ': ' + achatar(v[k])).join('; ');
        }
        return String(v);
    }

    /**
     * PDF: monta a peça num container próprio e chama a impressão. O CSS de
     * impressão esconde o resto da página. Sem biblioteca de PDF — o layout
     * já existe, e "Salvar como PDF" na caixa de impressão resolve.
     */
    function imprimirPeca(l) {
        const host = document.getElementById('rl-impressao');
        if (!host) return;

        const secoes = [];
        let atual = null;
        l.peca.secoes.forEach(s => {
            if (!atual || atual.nome !== s.secao) {
                atual = { nome: s.secao, blocos: [] };
                secoes.push(atual);
            }
            atual.blocos.push(s);
        });

        const cabecalho = ''
            + '<header class="rl-imp-cab">'
              + '<h1>' + esc(l.peca.titulo) + '</h1>'
              + '<p class="rl-imp-sub">' + esc(estado.rede && estado.rede.nome ? estado.rede.nome : ('rede ' + (window.CGT.REDE || '—')))
                + ' · ' + esc(l.rotulo) + (l.ano ? ' · ' + l.ano : '') + '</p>'
              + '<p class="rl-imp-meta">' + esc(l.peca.base)
                + ' · prazo: ' + (l.prazo ? esc(fmtDataBR(l.prazo)) : '—')
                + ' · completude: ' + l.aval.pct + '%'
                + ' · emitido em ' + esc(fmtDataBR(new Date(new Date().toISOString().slice(0,10)))) + '</p>'
            + '</header>';

        const corpo = secoes.map(sec => {
            const blocos = sec.blocos.map(b => {
                const docs = estado.dados[b.colecao] || [];
                const tituloBloco = '<h3>' + esc(tituloDaColecao(b.colecao)) + '</h3>';
                if (!docs.length) {
                    return '<div class="rl-imp-bloco">' + tituloBloco
                         + '<p class="rl-imp-vazio">Sem dados. ' + esc(b.porque) + '</p></div>';
                }
                const cols = b.campos;
                const cabs = cols.map(c => '<th>' + esc(rotuloDeCampo(c)) + '</th>').join('');
                const linhas = docs.map(d => '<tr>'
                    + cols.map(c => '<td>' + esc(String(valorPlano(d, c))) + '</td>').join('')
                    + '</tr>').join('');
                return '<div class="rl-imp-bloco">' + tituloBloco
                     + '<p class="rl-imp-porque">' + esc(b.porque) + '</p>'
                     + '<table class="rl-imp-tabela"><thead><tr>' + cabs + '</tr></thead>'
                     + '<tbody>' + linhas + '</tbody></table></div>';
            }).join('');
            return '<section class="rl-imp-secao"><h2>' + esc(sec.nome) + '</h2>' + blocos + '</section>';
        }).join('');

        // A peça impressa é o que mais sai do sistema — vai anexada, encaminhada
        // e arquivada por gente que nunca abriu a tela. Sem a assinatura, chega
        // ao destinatário um documento sem dono e sem para onde escrever.
        host.innerHTML = cabecalho + corpo
            + '<footer class="rl-imp-rodape">Gerado pelo sistema da rede — não substitui a '
            + 'submissão pelo Sistema Global da CAPES.<br>'
            + 'Sistema desenvolvido e administrado pela Qaleph Tecnologia — '
            + 'global@qaleph.com</footer>';
        document.body.classList.add('rl-imprimindo');
        window.print();
        // Não limpa no `afterprint`: o usuário pode cancelar e reimprimir.
        setTimeout(() => document.body.classList.remove('rl-imprimindo'), 500);
    }

    /* ---------- Saídas gerais ---------- */

    function baixarSituacaoGeral() {
        const linhas = [['peça', 'nível', 'período', 'ano', 'prazo', 'situação',
                         'campos exigidos', 'preenchidos', 'completude %', 'base legal']];
        estado.linhas.forEach(l => {
            linhas.push([l.peca.id, l.peca.nivel, l.rotulo, l.ano || '',
                         l.prazo ? iso(l.prazo) : (l.motivo || ''), l.situacao.label,
                         l.aval.exigidos, l.aval.atendidos, l.aval.pct, l.peca.base]);
        });
        window.CGT_XLSX.baixarCsv('relatorios-situacao.csv', linhas);
    }

    function baixarChecklistGeral() {
        const linhas = [['peça', 'seção', 'herdada de', 'coleção', 'campo', 'preenchido', 'para quê']];
        CATALOGO.forEach(p => {
            const vistos = new Set();
            p.secoes.forEach(s => s.campos.forEach(c => {
                const k = s.colecao + '.' + c;
                if (vistos.has(k)) return;
                vistos.add(k);
                linhas.push([p.id, s.secao, s.herdada_de || '', s.colecao, c,
                             campoAtendido(s.colecao, c) ? 'sim' : 'NÃO', s.porque]);
            }));
        });
        window.CGT_XLSX.baixarCsv('relatorios-checklist.csv', linhas);
    }

    function baixarBaseCompleta() {
        const abas = [{
            nome: 'Situação',
            linhas: [['peça', 'período', 'prazo', 'completude']].concat(
                estado.linhas.map(l => [l.peca.id, l.rotulo,
                    l.prazo ? iso(l.prazo) : '', l.aval.pct + '%'])),
        }];
        Object.keys(estado.dados).sort().forEach(colecao => {
            const docs = estado.dados[colecao];
            if (!docs || !docs.length) return;
            const cols = [...new Set(docs.flatMap(d => Object.keys(d)))].filter(c => c !== 'id');
            abas.push({
                nome: colecao,
                linhas: [['id'].concat(cols)].concat(
                    docs.map(d => [d.id].concat(cols.map(c => achatar(d[c]))))),
            });
        });
        window.CGT_XLSX.baixar('capes-global-base.xlsx', abas);
    }

    /* ---------- Eventos ---------- */

    function ligarEventos() {
        const corpo = document.getElementById('rl-tabela-body');
        if (corpo) {
            corpo.addEventListener('click', ev => {
                const exp = ev.target.closest('[data-chave]');
                const btn = ev.target.closest('[data-baixar]');
                if (btn) {
                    const l = estado.linhas[Number(btn.dataset.i)];
                    if (!l) return;
                    if (btn.dataset.baixar === 'csv') baixarChecklist(l);
                    else if (btn.dataset.baixar === 'xlsx') baixarDados(l);
                    else imprimirPeca(l);
                    return;
                }
                if (exp) {
                    const chave = exp.dataset.chave;
                    estado.expandida = estado.expandida === chave ? null : chave;
                    render();
                }
            });
        }

        const fn = document.getElementById('filtro-nivel');
        if (fn) fn.addEventListener('change', e => { estado.filtros.nivel = e.target.value; render(); });
        const fs = document.getElementById('filtro-situacao');
        if (fs) fs.addEventListener('change', e => { estado.filtros.situacao = e.target.value; render(); });

        const liga = (id, fn2) => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('click', fn2);
        };
        liga('btn-situacao', baixarSituacaoGeral);
        liga('btn-checklist', baixarChecklistGeral);
        liga('btn-base', baixarBaseCompleta);
    }

    /* ---------- Carga ---------- */

    /** Todas as coleções que alguma peça consome, sem repetir. */
    function colecoesNecessarias() {
        const s = new Set(['relatorios', 'termos', 'projetos', 'repasses', 'painel']);
        CATALOGO.forEach(p => p.secoes.forEach(sec => s.add(sec.colecao)));
        s.delete('redes');      // vem de configRede(), não é coleção da rede
        return [...s];
    }

    async function carregarTudo() {
        const nomes = colecoesNecessarias();
        const el = document.getElementById('rl-tabela-body');
        if (el) carregando(el, `Lendo ${nomes.length} coleções…`);

        const [rede, ...resultados] = await Promise.all([
            configRede().catch(() => null),
            ...nomes.map(n => (
                DOC_UNICO[n]
                    ? carregarDoc(n, DOC_UNICO[n]).then(d => (d ? [d] : []))
                    : carregar(n)
            ).catch(() => [])),
        ]);

        memoCampo.clear();
        estado.rede = rede;
        nomes.forEach((n, i) => { estado.dados[n] = resultados[i] || []; });
        // `redes` é documento, não coleção: entra como lista de um para que a
        // avaliação de campo funcione igual para todas.
        estado.dados.redes = rede ? [rede] : [];
        estado.vigencia = resolverVigencia();
        estado.carregado = true;
    }

    let iniciado = false;
    async function iniciar() {
        if (iniciado) return;
        iniciado = true;
        ligarEventos();
        render();
        try {
            await carregarTudo();
            montarLinhas();
        } catch (e) {
            console.warn('[relatorios] falha ao montar:', e);
            estado.carregado = true;
        }
        render();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
