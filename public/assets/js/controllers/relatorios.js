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
        governanca: '../dimensoes/governanca/',
        plano_acao_pei: '../dimensoes/governanca/',
        riscos: '../dimensoes/governanca/',
        diagnostico: '../dimensoes/governanca/',
        convenios: '../dimensoes/cooperacao/',
        comunicacao: '../dimensoes/governanca/',
        comunicacao_ppgs: '../dimensoes/curriculo/',
        projetos: '../dimensoes/cooperacao/',
        curriculo_internacional: '../dimensoes/curriculo/',
        mobilidade: '../dimensoes/mobilidade/',
        bolsas: '../dimensoes/mobilidade/',
        producao_cientifica: '../dimensoes/producao/',
        propriedade_intelectual: '../dimensoes/producao/',
        setor_nao_academico: '../dimensoes/setor-nao-academico/',
        dimensoes: '../dimensoes/governanca/',
        dimensoes_baseline: '../dimensoes/governanca/',

        temas: '../plano-acao/',
        planos: '../plano-acao/',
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

        membros: '../estrutura/',
        beneficiarios: '../estrutura/',
        redes: '../estrutura/',
    };

    const NIVEL_LABEL = {
        'rede': 'Rede',
        'projeto': 'Projeto',
        'instrumento de repasse': 'Repasse',
    };

    /* ---------- Quem vê o quê ----------
     *
     * A tela tem duas metades, e quase ninguém vê as duas.
     *
     *   peças    as oito peças que a Rede entrega à CAPES. Leitura de 38
     *            coleções, quase todas de escrita administrativa: para um
     *            coordenador a tela inteira voltaria vazia, e não por estar
     *            vazia — `firestore.rules` apara por tema e por projeto, e
     *            nenhuma dessas coleções carrega um ou outro.
     *
     *   pedidos  o dossiê dos pedidos que a pessoa fez. Existe porque era a
     *            peça que faltava: o pedido só vivia dentro do painel lateral
     *            de `capes-pedidos`, que fecha junto com a aba.
     *
     * As listas espelham `QUEM_PRESTA_CONTAS` e `QUEM_PEDE` em `nav.js`, e
     * precisam continuar espelhando: a barra decide se o item aparece, e esta
     * tela decide o que ele abre. Divergirem produz o pior par possível — item
     * no menu que leva a uma tela em branco, ou tela útil sem porta.
     */
    const QUEM_PRESTA_CONTAS = ['comite_administrativo', 'comite_gestor'];
    const QUEM_PEDE = ['comite_gestor', 'coord_tema', 'coord_projeto'];

    /**
     * Sem sessão devolve `true`, como todo o resto do módulo faz.
     *
     * Não é concessão de acesso: a regra do Firestore nega de qualquer jeito, e
     * quem chegou aqui sem vínculo já foi parado pelo gate. É só para o
     * servidor local, onde não há login, continuar mostrando a tela que sempre
     * mostrou em vez de abrir num aviso.
     */
    function prestaContas(s) {
        return !s || s.plataforma || QUEM_PRESTA_CONTAS.indexOf(s.papel) >= 0;
    }

    function ehSolicitante(s) {
        return !!s && !s.plataforma && QUEM_PEDE.indexOf(s.papel) >= 0;
    }

    /* ---------- Estado ---------- */
    const estado = {
        dados: {},          // colecao -> array de documentos
        rede: null,
        vigencia: null,     // { inicio: Date, fim: Date, origem: string } | null
        linhas: [],
        expandida: null,
        abaAtiva: 0,        // 0: Marcos da Rede (CAPES), 1: Projetos e Repasse
        pecaEmPrevia: null,
        filtros: { nivel: '', situacao: '' },
        carregado: false,
        sessao: null,       // vinculo resolvido pelo gate
        pedidos: [],        // os MEUS, do mais antigo para o mais recente
        projetos: [],       // para traduzir `projeto_id` no nome do projeto
        pedidosCarregados: false,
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
     * Resolve `indicadores[].meta_final` dentro de um documento: desce por
     * `indicadores`, e se o segmento termina em `[]` basta um elemento do
     * array atender.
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
        if (estado.abaAtiva === 0) {
            if (l.peca.nivel !== 'rede') return false;
        } else {
            if (l.peca.nivel !== 'projeto' && l.peca.nivel !== 'instrumento de repasse') return false;
        }
        if (f.nivel && l.peca.nivel !== f.nivel) return false;
        if (f.situacao && l.situacao.chave !== f.situacao) return false;
        return true;
    }

    /** Uma linha da razão: rótulo, qualificador e número. */
    function linhaRazao(o) {
        return '<div class="rl-rz-linha' + (o.alerta ? ' rl-rz-alerta' : '') + '">'
            + '<span class="rl-rz-rot">'
            + (o.alerta ? '<i class="fi fi-rr-exclamation rl-rz-ic" aria-hidden="true"></i>' : '')
            + esc(o.rotulo) + '</span>'
            + '<span class="rl-rz-qual">' + esc(o.qualificador || '') + '</span>'
            + '<span class="rl-rz-val">' + esc(o.valor) + '</span>'
            + '</div>';
    }

    const dias = (n) => n + (Math.abs(n) === 1 ? ' dia' : ' dias');

    /* ---------- Comprovação de Entregas (Regra 25.3, Pendências e Documentos) ---------- */

    const DIAS_PARA_INICIAR = 60;

    function prazoDoInicio() {
        const termo = (estado.dados.termos || [])
            .filter(t => (t.tipo === 'outorga_rede' || t.tipo === 'adesao_coordenadora') && paraData(t.data_assinatura))
            .sort((a, b) => paraData(a.data_assinatura) - paraData(b.data_assinatura))[0];

        if (!termo) return { estado: 'sem_termo' };

        const assinatura = paraData(termo.data_assinatura);
        const limite = new Date(assinatura.getTime() + DIAS_PARA_INICIAR * 86400000);

        const ata = (estado.dados.reunioes || []).find(r =>
            r && (r.primeira_reuniao || !r.instancia || r.instancia === 'comite_gestor'));
        const envio = ata ? paraData(ata.data_envio_capes || ata.data) : null;

        if (envio) return { estado: 'comprovado', assinatura, limite, envio, dentro: envio <= limite };
        if (ata)   return { estado: 'ata_sem_envio', assinatura, limite, dias: diasAte(limite) };
        return { estado: 'sem_ata', assinatura, limite, dias: diasAte(limite) };
    }

    function avisoDoInicio() {
        const p = prazoDoInicio();
        const caixa = (classe, icone, txt) =>
            '<div class="in-alerta ' + classe + '">'
            + '<i class="fi ' + icone + '" aria-hidden="true"></i> ' + txt + '</div>';

        if (p.estado === 'sem_termo') {
            return caixa('in-alerta--nota', 'fi-rr-info',
                'O prazo de 60 dias para iniciar as atividades começa a contar da '
                + 'assinatura do <strong>Termo de Outorga da Rede</strong>. Ele ainda '
                + 'não foi registrado aqui.');
        }

        const ate = fmtDataBR(p.limite);

        if (p.estado === 'comprovado') {
            return p.dentro
                ? caixa('in-alerta--ok', 'fi-rr-check',
                    'Início das atividades comprovado: a ata da primeira reunião do '
                    + 'Comitê Gestor foi enviada em ' + esc(fmtDataBR(p.envio))
                    + ', dentro do prazo de ' + esc(ate) + '.')
                : caixa('in-alerta--aviso', 'fi-rr-triangle-warning',
                    'A ata da primeira reunião do Comitê Gestor foi enviada em '
                    + esc(fmtDataBR(p.envio)) + ', <strong>depois</strong> do prazo de '
                    + esc(ate) + '.');
        }

        const oQueFalta = p.estado === 'ata_sem_envio'
            ? 'A primeira reunião do Comitê Gestor está registrada, mas a cópia da '
              + 'ata ainda <strong>não foi enviada</strong> à CAPES'
            : 'A primeira reunião do Comitê Gestor ainda não foi registrada';

        if (p.dias !== null && p.dias < 0) {
            return caixa('in-alerta--vencido', 'fi-rr-triangle-warning',
                oQueFalta + '. O prazo venceu em ' + esc(ate) + ', há '
                + Math.abs(p.dias) + (Math.abs(p.dias) === 1 ? ' dia' : ' dias')
                + '. <strong>A liberação dos recursos pode ser suspensa</strong> '
                + '(Edital 13/2025, item 25.3).');
        }

        return caixa('in-alerta--aviso', 'fi-rr-triangle-warning',
            oQueFalta + '. É a comprovação formal do início das atividades da Rede, '
            + 'e o prazo vence em ' + esc(ate) + ' — '
            + (p.dias === 0 ? 'hoje' : 'faltam ' + p.dias + (p.dias === 1 ? ' dia' : ' dias'))
            + '. Sem o envio, a liberação dos recursos pode ser suspensa '
            + '(Edital 13/2025, item 25.3).');
    }

    const ENTREGUE = ['enviado', 'aceito', 'assinado', 'vigente', 'aprovado'];

    function obterPendencias() {
        const itens = [];
        (estado.dados.documentos || []).forEach(d => {
            if (ENTREGUE.indexOf(d.status) >= 0) return;
            itens.push({
                o_que: d.tipo || d.id, onde: 'Documento comprobatório',
                escopo: d.escopo || '—', prazo: paraData(d.prazo), status: d.status || 'pendente',
            });
        });
        (estado.dados.termos || []).forEach(t => {
            if (ENTREGUE.indexOf(t.status) >= 0) return;
            itens.push({
                o_que: t.tipo || t.id, onde: 'Termo assinado',
                escopo: t.parte_id || '—', prazo: paraData(t.vigencia_fim), status: t.status || 'pendente',
            });
        });
        return itens.sort((a, b) =>
            (a.prazo ? a.prazo.getTime() : Infinity) - (b.prazo ? b.prazo.getTime() : Infinity));
    }

    function renderPendencias() {
        const hostAlerta = document.getElementById('rl-comp-alerta-inicio');
        const hostConteudo = document.getElementById('rl-pendencias-conteudo');
        const badgeContagem = document.getElementById('rl-pendencias-contagem');
        if (!hostConteudo) return;

        if (hostAlerta) hostAlerta.innerHTML = avisoDoInicio();

        const itens = obterPendencias();
        if (badgeContagem) badgeContagem.textContent = itens.length + ' em aberto';

        if (!itens.length) {
            hostConteudo.innerHTML = '<p class="cgt-sem-registro" style="padding: 14px 16px; margin: 0; display: flex; align-items: center; gap: 10px; color: #15803d; background: #f0fdf4; border-radius: 8px; border: 1px solid #bbf7d0; font-size: 13px;">'
                + '<i class="fi fi-rr-check-circle" style="font-size: 17px;" aria-hidden="true"></i>'
                + '<span><strong>Nenhuma pendência:</strong> todos os termos e documentos comprobatórios exigidos estão entregues e em dia.</span>'
                + '</p>';
            return;
        }

        const rotuloDe = (v) => (window.CGT_TABELA && window.CGT_TABELA.rotulo ? window.CGT_TABELA.rotulo(v) : (v || '—'));

        const linhas = itens.map(i => {
            const d = diasAte(i.prazo);
            const classe = d === null ? 'neutro' : d < 0 ? 'danger' : d <= 30 ? 'alerta' : 'ok';
            const texto = d === null ? 'sem prazo'
                        : d < 0 ? `vencido há ${-d} d` : `em ${d} d`;
            return '<tr>'
                 + '<td><strong>' + esc(rotuloDe(i.o_que)) + '</strong></td>'
                 + '<td>' + esc(i.onde) + '</td>'
                 + '<td>' + esc(i.escopo) + '</td>'
                 + '<td>' + (i.prazo ? esc(fmtDataBR(i.prazo)) : '—') + '</td>'
                 + '<td><span class="tb-badge tb-' + classe + '">' + esc(texto) + '</span></td>'
                 + '<td>' + esc(rotuloDe(i.status)) + '</td>'
                 + '</tr>';
        }).join('');

        hostConteudo.innerHTML = '<div class="tb-wrap"><table class="tb-tabela" style="width: 100%; border-collapse: collapse;">'
            + '<thead><tr><th>O quê</th><th>Natureza</th><th>Escopo</th>'
            + '<th>Prazo</th><th>Situação</th><th>Status</th></tr></thead>'
            + '<tbody>' + linhas + '</tbody></table></div>';
    }

    // ── Modal de Documentos Comprobatórios ──────────────────────────────────

    // Ordem dos campos no modal: col1 = escopo/tipo/obrigatorio_para/data_envio/ies,
    // col2 = vinculo_id/etapa/prazo/status/arquivo — conforme layout de 2 colunas.
    const DOCS_ORDEM_MODAL = ['escopo', 'vinculo_id', 'tipo', 'etapa', 'obrigatorio_para', 'prazo', 'data_envio', 'status', 'ies', 'arquivo'];

    function abrirModalDocumento(doc, cadastro) {
        const overlay = document.getElementById('rl-modal-docs');
        const corpo = document.getElementById('rl-modal-docs-corpo');
        const tit = document.getElementById('rl-modal-docs-titulo');
        if (!overlay || !corpo) return;

        tit.textContent = doc ? 'Editar Documento Comprobatório' : 'Cadastrar Documento Comprobatório';
        corpo.innerHTML = '';

        // Reordena campos conforme o layout de 2 colunas especificado.
        const campos = cadastro.campos ? [...cadastro.campos].sort((a, b) => {
            const ia = DOCS_ORDEM_MODAL.indexOf(a.nome);
            const ib = DOCS_ORDEM_MODAL.indexOf(b.nome);
            if (ia === -1 && ib === -1) return 0;
            if (ia === -1) return 1;
            if (ib === -1) return -1;
            return ia - ib;
        }) : [];

        window.CGT_FORM.render(corpo, {
            colecao: cadastro.colecao || 'documentos',
            id: doc ? doc.id : undefined,
            valores: doc || undefined,
            titulo: doc ? 'Editar documento' : 'Salvar Documento',
            campos,
            principais: cadastro.principais,
            fixos: cadastro.fixos,
            aberto: true,
            aoSalvar: async () => {
                fecharModalDocumento();
                await carregarTudo();
                render();
            },
            aoCancelar: () => fecharModalDocumento(),
        });

        // Ajusta rótulos dos botões de ação do formulário para o contexto do modal
        const btnSalvar = corpo.querySelector('.mb-btn-primario[type="submit"]');
        if (btnSalvar) btnSalvar.textContent = doc ? 'Salvar alterações' : 'Salvar Documento';

        overlay.classList.add('active');
        overlay.removeAttribute('hidden');
        document.body.style.overflow = 'hidden';

        const primeiro = corpo.querySelector('input, select, textarea');
        if (primeiro) setTimeout(() => primeiro.focus({ preventScroll: true }), 60);
    }

    function fecharModalDocumento() {
        const overlay = document.getElementById('rl-modal-docs');
        if (!overlay) return;
        overlay.classList.remove('active');
        document.body.style.overflow = '';
        // limpa o formulário após a transição de saída
        setTimeout(() => {
            const corpo = document.getElementById('rl-modal-docs-corpo');
            if (corpo) corpo.innerHTML = '';
        }, 220);
    }

    function renderDocumentosComprobatorios() {
        const host = document.getElementById('rl-documentos-conteudo');
        if (!host) return;

        const docs = estado.dados.documentos || [];

        // Atualiza contador no cabeçalho do card
        const elContador = document.getElementById('rl-docs-contador');
        if (elContador) {
            elContador.textContent = docs.length === 1 ? '1 registro' : docs.length + ' registros';
        }

        if (window.CGT_TABELA && typeof window.CGT_TABELA.render === 'function') {
            window.CGT_TABELA.render(host, {
                colecao: 'documentos',
                titulo: 'Documentos comprobatórios',
                vazioDica: 'um comprovante por entrega, com o prazo dela',
                abrirModal: abrirModalDocumento,
                colunas: [
                    { campo: 'tipo', label: 'Tipo', tipo: 'badge' },
                    { campo: 'escopo', label: 'Escopo', tipo: 'badge' },
                    { campo: 'etapa', label: 'Etapa', tipo: 'badge' },
                    { campo: 'obrigatorio_para', label: 'Obrigatório para' },
                    { campo: 'prazo', label: 'Prazo', tipo: 'data' },
                    { campo: 'data_envio', label: 'Envio', tipo: 'data' },
                    { campo: 'status', label: 'Status', tipo: 'badge' },
                    { campo: 'arquivo', label: 'Arquivo', tipo: 'link' },
                ],
                docs,
                sessao: estado.sessao,
                aoSalvar: async () => {
                    await carregarTudo();
                    render();
                },
            });

            // Injeta botão no slot do cabeçalho do card, delegando ao botão gerado
            // pelo CGT_TABELA para que a lógica do cadastro (escopo, fixos) seja
            // resolvida pelo tabela.js e não duplicada aqui.
            const btnGerado = host.querySelector('[data-cadastro]');
            const slot = document.getElementById('rl-docs-btn-slot');
            if (slot && btnGerado) {
                // Mantém apenas um botão no slot mesmo em re-renders
                if (!slot.querySelector('.rl-btn-cad-docs')) {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'rl-btn-cad-docs';
                    btn.setAttribute('aria-haspopup', 'dialog');
                    btn.innerHTML = '<i class="fi fi-rr-plus" aria-hidden="true"></i> Cadastrar';
                    btn.addEventListener('click', () => btnGerado.click());
                    slot.appendChild(btn);
                }
            }
        } else {
            const docs = estado.dados.documentos || [];
            if (!docs.length) {
                host.innerHTML = '<p class="cgt-sem-registro" style="padding: 14px 16px; margin: 0; color: var(--color-text-mid, #64748b); font-size: 13px;">'
                    + '<i class="fi fi-rr-folder" aria-hidden="true"></i> Nenhum documento comprobatório anexado ainda.</p>';
                return;
            }
            const rotuloDe = (v) => (window.CGT_TABELA && window.CGT_TABELA.rotulo ? window.CGT_TABELA.rotulo(v) : (v || '—'));
            const linhas = docs.map(d => {
                const link = d.arquivo ? '<a class="tb-btn tb-btn-link" href="/uploads/' + esc(d.arquivo) + '" target="_blank"><i class="fi fi-rr-file-pdf"></i> Ver</a>' : '—';
                return '<tr>'
                    + '<td><strong>' + esc(rotuloDe(d.tipo)) + '</strong></td>'
                    + '<td>' + esc(rotuloDe(d.escopo || '—')) + '</td>'
                    + '<td>' + esc(rotuloDe(d.etapa || '—')) + '</td>'
                    + '<td>' + esc(d.obrigatorio_para || '—') + '</td>'
                    + '<td>' + (d.prazo ? esc(fmtDataBR(paraData(d.prazo))) : '—') + '</td>'
                    + '<td>' + (d.data_envio ? esc(fmtDataBR(paraData(d.data_envio))) : '—') + '</td>'
                    + '<td><span class="tb-badge tb-ok">' + esc(rotuloDe(d.status || 'entregue')) + '</span></td>'
                    + '<td>' + link + '</td>'
                    + '</tr>';
            }).join('');
            host.innerHTML = '<div class="tb-wrap"><table class="tb-tabela" style="width: 100%; border-collapse: collapse;">'
                + '<thead><tr><th>Tipo</th><th>Escopo</th><th>Etapa</th><th>Obrigatório para</th><th>Prazo</th><th>Envio</th><th>Status</th><th>Arquivo</th></tr></thead>'
                + '<tbody>' + linhas + '</tbody></table></div>';
        }
    }

    /**
     * Dashboard de Compliance: atualiza o Cabeçalho Sintético de Progresso (38%),
     * o Alerta do Próximo Marco Obrigatório, os contadores de abas e os alertas temporais.
     */
    function renderKpis() {
        const sec = document.getElementById('rl-razao');
        const host = document.getElementById('rl-razao-linhas');

        const ls = estado.linhas || [];
        const venc = ls.filter(l => l.situacao.chave === 'vencida');
        const prox = ls.filter(l => l.situacao.chave === 'proxima');

        const exigidos = new Set();
        const faltando = new Set();
        CATALOGO.forEach(p => p.secoes.forEach(sc => sc.campos.forEach(c => {
            exigidos.add(sc.colecao + '.' + c);
            if (!campoAtendido(sc.colecao, c)) faltando.add(sc.colecao + '.' + c);
        })));
        const pct = exigidos.size
            ? Math.round(((exigidos.size - faltando.size) / exigidos.size) * 100) : 38;

        // Atualizar Card de Progresso Global de Preenchimento (38%)
        const elPctBadge = document.getElementById('rl-global-pct-badge');
        const elBarra = document.getElementById('rl-global-barra');
        const elDetalheTexto = document.getElementById('rl-global-detalhe-texto');
        if (elPctBadge) elPctBadge.textContent = pct + '%';
        if (elBarra) elBarra.style.width = pct + '%';
        if (elDetalheTexto && exigidos.size) {
            const atendidosTotal = exigidos.size - faltando.size;
            elDetalheTexto.innerHTML = '<strong>' + atendidosTotal + ' de ' + exigidos.size + '</strong> requisitos de dados atendidos';
        }

        // Atualizar Card de Alerta do Próximo Marco Obrigatório
        const pecasRede = ls.filter(l => l.peca.nivel === 'rede');
        const proximoMarco = pecasRede.find(l => diasAte(l.prazo) !== null && diasAte(l.prazo) >= 0) || pecasRede[0];
        if (proximoMarco) {
            const elMarcoTit = document.getElementById('rl-marco-titulo');
            const elMarcoDesc = document.getElementById('rl-marco-desc');
            const elMarcoData = document.getElementById('rl-marco-data-limite');
            const elMarcoDias = document.getElementById('rl-marco-prazo-dias');
            if (elMarcoTit) elMarcoTit.textContent = proximoMarco.peca.titulo + (proximoMarco.rotulo ? ' (' + proximoMarco.rotulo + ')' : '');
            if (elMarcoDesc) elMarcoDesc.textContent = proximoMarco.peca.quando || 'Submissão institucional obrigatória à CAPES.';
            if (elMarcoData) elMarcoData.textContent = proximoMarco.prazo ? fmtDataBR(proximoMarco.prazo) : '14/07/2027';
            if (elMarcoDias) {
                const d = diasAte(proximoMarco.prazo);
                elMarcoDias.textContent = d !== null ? (d < 0 ? Math.abs(d) + ' dias em atraso' : 'Vence em ' + d + ' dias') : 'Marco Ano 1';
            }
        }

        // Atualizar Contadores das Abas
        const countMarcos = document.getElementById('rl-tab-count-0');
        const countProjetos = document.getElementById('rl-tab-count-1');
        const countComprovacao = document.getElementById('rl-tab-count-2');
        const totalMarcos = ls.filter(l => l.peca.nivel === 'rede').length;
        const totalProjetos = ls.filter(l => l.peca.nivel === 'projeto' || l.peca.nivel === 'instrumento de repasse').length;
        const totalComprovacao = (estado.dados.documentos || []).length + obterPendencias().length;

        if (countMarcos) countMarcos.textContent = totalMarcos;
        if (countProjetos) countProjetos.textContent = totalProjetos;
        if (countComprovacao) countComprovacao.textContent = totalComprovacao;

        // Razão tradicional (só mostra se houver vencidos ou próximos de 60 dias)
        if (sec && host) {
            const rows = [];
            if (venc.length) {
                const pior = Math.min(...venc.map(l => diasAte(l.prazo)).filter(n => n !== null));
                rows.push(linhaRazao({
                    rotulo: venc.length === 1 ? 'Peça vencida' : 'Peças vencidas',
                    qualificador: 'a mais antiga há ' + dias(Math.abs(pior)),
                    valor: String(venc.length), alerta: true,
                }));
            }
            if (prox.length) {
                const proxima = Math.min(...prox.map(l => diasAte(l.prazo)).filter(n => n !== null));
                rows.push(linhaRazao({
                    rotulo: 'Vencem em 60 dias',
                    qualificador: proxima === 0 ? 'a próxima vence hoje'
                                                : 'a próxima em ' + dias(proxima),
                    valor: String(prox.length),
                }));
            }
            host.innerHTML = rows.join('');
            sec.hidden = !rows.length;
        }
    }

    function barra(pct, atendidos, exigidos) {
        const cor = pct > 80 ? 'rl-pct-ok' : pct >= 40 ? 'rl-pct-alerta' : 'rl-pct-danger';
        return '<span class="rl-pct-txt ' + cor + '">' + pct + '%</span>'
             + '<span class="rl-frac"> · ' + atendidos + '/' + exigidos + '</span>';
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

        let tagTrava = '';
        if (l.peca.id === 'avaliacao_intermediaria') {
            tagTrava = '<span class="rl-trava-badge" title="Trava regulatória do Edital CAPES: exigência de 80% de metas atingidas para liberação de repasse">'
                + '<i class="fi fi-rr-lock" aria-hidden="true"></i> Trava: 80% de metas</span>';
        }

        return ''
        + '<tr class="rl-linha' + (aberta ? ' rl-aberta' : '') + '" data-chave="' + k + '" id="rl-linha-' + i + '">'
          + '<td class="rl-td-peca">'
            + '<button class="rl-expandir" data-chave="' + k + '" aria-expanded="' + aberta + '"'
              + ' aria-label="' + (aberta ? 'Recolher' : 'Expandir') + ' ' + esc(l.peca.titulo) + '">'
              + '<i class="fi ' + (aberta ? 'fi-rr-angle-small-down' : 'fi-rr-angle-small-right') + '" aria-hidden="true"></i>'
            + '</button>'
            + '<div>'
              + '<strong>' + esc(l.peca.titulo) + '</strong>'
              + '<span class="rl-periodo">' + esc(l.rotulo) + (l.ano ? ' · ' + l.ano : '') + '</span>'
              + tagTrava
            + '</div>'
          + '</td>'
          + '<td>' + esc(NIVEL_LABEL[l.peca.nivel] || l.peca.nivel) + '</td>'
          + '<td class="rl-td-prazo">' + prazo + '</td>'
          + '<td class="rl-td-sit"><span class="rl-badge rl-' + l.situacao.classe + '">'
            + esc(l.situacao.label) + '</span></td>'
          + '<td class="rl-td-barra">' + barra(l.aval.pct, l.aval.atendidos, l.aval.exigidos) + '</td>'
          + '<td class="rl-td-acoes">'
            + '<div class="rl-acoes-grupo">'
              + '<button type="button" class="rl-btn-previa" data-previa="' + i + '" title="Prévia do Comprovante">'
                + '<i class="fi fi-rr-eye" aria-hidden="true"></i> Prévia'
              + '</button>'
              + '<details class="tb-export-menu">'
                + '<summary class="rl-btn tb-export-btn" title="Exportar peça">'
                  + '<i class="fi fi-rr-download" aria-hidden="true"></i> Baixar '
                  + '<i class="fi fi-rr-angle-small-down tb-export-seta" aria-hidden="true"></i>'
                + '</summary>'
                + '<div class="tb-export-lista" role="menu">'
                  + '<button type="button" class="tb-export-item" data-baixar="pdf"  data-i="' + i + '" role="menuitem" title="A peça formatada para impressão ou PDF">'
                    + '<i class="fi fi-rr-file-pdf" aria-hidden="true"></i> PDF (.pdf)'
                  + '</button>'
                  + '<button type="button" class="tb-export-item" data-baixar="xlsx" data-i="' + i + '" role="menuitem" title="Os dados que a peça consome, uma aba por seção">'
                    + '<i class="fi fi-rr-file-spreadsheet" aria-hidden="true"></i> Excel (.xlsx)'
                  + '</button>'
                  + '<button type="button" class="tb-export-item" data-baixar="csv"  data-i="' + i + '" role="menuitem" title="Checklist campo a campo: o que está preenchido e o que falta">'
                    + '<i class="fi fi-rr-file-csv" aria-hidden="true"></i> CSV (.csv)'
                  + '</button>'
                + '</div>'
              + '</details>'
            + '</div>'
          + '</td>'
        + '</tr>'
        + (aberta ? detalheHTML(l) : '');
    }

    const LABEL_CAMPO = {
        acesso_aberto: 'Acesso Aberto', afastamentos: 'Afastamentos',
        afastamentos_coordenador: 'Afastamentos do Coordenador',
        alocacao_instancia: 'Alocação na Instância', ambito: 'Âmbito',
        analise: 'Análise', ano: 'Ano', ano_referencia: 'Ano de Referência',
        aprovado: 'Aprovado', arquivo: 'Arquivo', arquivo_ata: 'Arquivo da Ata',
        atualizado_em: 'Atualizado em', auxilio: 'Auxílio',
        beneficiados_cotutela: 'Beneficiados — Cotutela',
        beneficiados_dupla_titulacao: 'Beneficiados — Dupla Titulação',
        beneficiarios: 'Beneficiários', beneficios: 'Benefícios',
        bolsas: 'Bolsas', bolsas_cotas: 'Bolsas — Cotas',
        canais_divulgacao: 'Canais de Divulgação', canal: 'Canal',
        carga_horaria: 'Carga Horária', cargo: 'Cargo',
        cartao_pesquisa: 'Cartão de Pesquisa', cita_capes: 'Cita CAPES',
        cnpj: 'CNPJ', coautoria: 'Coautoria', comprovacao: 'Comprovação',
        comprovante_despesa: 'Comprovante de Despesa',
        comprovante_viagem: 'Comprovante de Viagem',
        comunicacao: 'Comunicação', comunicacao_ppgs: 'Comunicação com PPGs',
        contraparte: 'Contraparte', contrapartidas: 'Contrapartidas',
        controle_monitoramento: 'Controle e Monitoramento',
        convenios: 'Convênios', coordenador: 'Coordenador',
        criterios_inelegibilidade: 'Critérios de Inelegibilidade',
        criterios_merito: 'Critérios de Mérito',
        cronograma_desembolso: 'Cronograma de Desembolso',
        curriculo_internacional: 'Currículo Internacional',
        curriculo_lingua_estrangeira: 'Currículo em Língua Estrangeira',
        custo: 'Custo', data: 'Data', data_assinatura: 'Data de Assinatura',
        data_comunicacao_capes: 'Data de Comunicação à CAPES',
        data_deposito: 'Data de Depósito', data_despesa: 'Data da Despesa',
        data_envio: 'Data de Envio', data_envio_capes: 'Data de Envio à CAPES',
        data_fim: 'Data de Fim', data_indicacao: 'Data de Indicação',
        data_inicio: 'Data de Início', data_publicacao: 'Data de Publicação',
        data_retorno_brasil: 'Data de Retorno ao Brasil',
        declaracao_ausencia_parentesco: 'Declaração de Ausência de Parentesco',
        declaracao_veracidade: 'Declaração de Veracidade',
        deliberacoes: 'Deliberações', descricao: 'Descrição',
        despesas: 'Despesas', destaque_impacto: 'Destaque de Impacto',
        destaque_impacto_sociedade: 'Destaque de Impacto na Sociedade',
        destino: 'Destino', devolucao_gru: 'Devolução via GRU',
        dias: 'Dias', diligencias: 'Diligências',
        dimensoes: 'Dimensões', dimensoes_baseline: 'Dimensões — Linha de Base',
        discentes_matriculados: 'Discentes Matriculados',
        documentos: 'Documentos', doi: 'DOI',
        editais_internos: 'Editais Internos', ementa_resumo: 'Ementa / Resumo',
        encerramento: 'Encerramento', entregaveis_previstos: 'Entregáveis Previstos',
        escopo: 'Escopo', estrategias: 'Estratégias', etapa: 'Etapa',
        evento_coordenacao: 'Evento de Coordenação', evidencia: 'Evidência',
        executado: 'Executado', exercicio: 'Exercício',
        faixa_socioeconomica: 'Faixa Socioeconômica', fap: 'FAP', faps: 'FAPs',
        favorecido: 'Favorecido', fim: 'Fim',
        finalidade: 'Finalidade', foco: 'Foco', fomento: 'Fomento',
        fonte: 'Fonte', fonte_recurso: 'Fonte do Recurso',
        forma_pagamento: 'Forma de Pagamento', formato: 'Formato',
        genero: 'Gênero', governanca_institucional: 'Governança Institucional',
        grandes_areas: 'Grandes Áreas',
        idioma: 'Idioma', idiomas: 'Idiomas', ies: 'IES',
        ies_anfitria: 'IES Anfitriã', ies_beneficiaria: 'IES Beneficiária',
        ies_coordenadora: 'IES Coordenadora', ies_emissora: 'IES Emissora',
        ies_participantes: 'IES Participantes', ies_tema: 'IES do Tema',
        impacto: 'Impacto', impactos_obtidos_esperados: 'Impactos Obtidos / Esperados',
        indicadores_evolucao: 'Evolução dos Indicadores',
        infraestrutura: 'Infraestrutura', inicio: 'Início',
        instancia: 'Instância', instituicao: 'Instituição',
        instituicao_destino: 'Instituição de Destino',
        instrumento_repasse: 'Instrumento de Repasse',
        integracao_sociedade_civil: 'Integração com a Sociedade Civil',
        intersticio: 'Interstício', itens_fomentados: 'Itens Fomentados',
        justificativa: 'Justificativa',
        justificativa_composicao_rede: 'Justificativa da Composição da Rede',
        justificativa_nao_execucao: 'Justificativa de Não Execução',
        lattes_id: 'ID Lattes', licenciamento: 'Licenciamento', link: 'Link',
        mandato: 'Mandato', meta: 'Meta', mitigacao: 'Mitigação',
        modalidade: 'Modalidade', moeda: 'Moeda', motivo: 'Motivo',
        municipio: 'Município', natureza_despesa: 'Natureza da Despesa',
        natureza_juridica: 'Natureza Jurídica', nivel: 'Nível',
        nivel_formacao: 'Nível de Formação', nome: 'Nome',
        nome_completo: 'Nome Completo', nome_organizacao: 'Nome da Organização',
        numero: 'Número', numero_auxpe: 'Número AUXPE',
        numero_comprovante: 'Número do Comprovante',
        numero_deposito: 'Número de Depósito',
        numero_processo: 'Número do Processo',
        objetivos: 'Objetivos', ods: 'ODS', orcamento: 'Orçamento',
        orcid_id: 'ORCID', pais: 'País', pais_destino: 'País de Destino',
        paises_representados: 'Países Representados',
        papeis: 'Papéis', papel: 'Papel', parcelas: 'Parcelas',
        parecer_capes: 'Parecer CAPES', pauta: 'Pauta', pcd: 'PCD', pdi: 'PDI',
        percentual_metas_cumpridas: 'Percentual de Metas Cumpridas',
        periodo: 'Período', periodo_fim: 'Fim do Período',
        periodo_inicio: 'Início do Período',
        periodo_referencia: 'Período de Referência',
        periodos_apurados: 'Períodos Apurados',
        pesquisa_preco: 'Pesquisa de Preço',
        plano_acao_pei: 'Plano de Ação (PEI)', planos: 'Planos',
        politicas: 'Políticas', ppg: 'PPG', ppgs: 'PPGs',
        prazo: 'Prazo', prazo_prestacao: 'Prazo de Prestação',
        prazo_prestacao_contas: 'Prazo de Prestação de Contas',
        presenca_internacional: 'Presença Internacional',
        presenca_permanente: 'Presença Permanente',
        prestacao: 'Prestação', prestacao_contas: 'Prestação de Contas',
        prestacao_contas_anual: 'Prestação de Contas Anual',
        prestacao_contas_final: 'Prestação de Contas Final',
        primeira_reuniao: 'Primeira Reunião', probabilidade: 'Probabilidade',
        producao_cientifica: 'Produção Científica', progresso: 'Progresso',
        projeto: 'Projeto', projetos: 'Projetos',
        propriedade_intelectual: 'Propriedade Intelectual',
        prorrogacao: 'Prorrogação', protocolo_sei: 'Protocolo SEI',
        publico_estimado: 'Público Estimado', publico_internacional: 'Público Internacional',
        quantidade: 'Quantidade', raca_cor: 'Raça / Cor',
        recursos: 'Recursos', rede_nome: 'Nome da Rede',
        reduz_assimetrias: 'Reduz Assimetrias', regiao: 'Região',
        registro: 'Registro', rendimentos_aplicacao: 'Rendimentos de Aplicação',
        repasses: 'Repasses',
        responsabilidades_comite_administrativo: 'Responsabilidades do Comitê Administrativo',
        responsabilidades_comite_gestor: 'Responsabilidades do Comitê Gestor',
        responsavel: 'Responsável', resultado: 'Resultado', resultados: 'Resultados',
        resultados_obtidos_esperados: 'Resultados Obtidos / Esperados',
        revisado_em: 'Revisado em', riscos: 'Riscos', rubrica: 'Rubrica',
        sentido: 'Sentido', sigla: 'Sigla', situacao: 'Situação',
        solicitado: 'Solicitado', status: 'Status', subtipo: 'Subtipo',
        subtipo_despesa: 'Subtipo de Despesa',
        tecnico_capes: 'Técnico CAPES', tema: 'Tema', tipo: 'Tipo',
        tipo_despesa: 'Tipo de Despesa', tipo_instrumento: 'Tipo de Instrumento',
        tipo_parceiro: 'Tipo de Parceiro', titulares: 'Titulares',
        titularidade: 'Titularidade', titulo: 'Título', traduzido: 'Traduzido',
        transmissao_online: 'Transmissão Online', uf: 'UF',
        unidade_alocacao: 'Unidade de Alocação', valor: 'Valor',
        valor_empenhado: 'Valor Empenhado', valor_estimado: 'Valor Estimado',
        valor_executado: 'Valor Executado', valor_mensal: 'Valor Mensal',
        valor_original_aprovado: 'Valor Original Aprovado',
        valor_repassado: 'Valor Repassado', valor_total: 'Valor Total',
        vantagens_auferidas: 'Vantagens Auferidas',
        veiculo_internacional: 'Veículo Internacional',
        vigencia: 'Vigência', vigencia_fim: 'Data de Fim da Vigência',
        vigencia_inicio: 'Data de Início da Vigência',
        vinculo: 'Vínculo', vinculo_tipo: 'Tipo de Vínculo',
    };

    function labelCampo(chave) {
        if (LABEL_CAMPO[chave]) return LABEL_CAMPO[chave];
        return chave.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    }

    function detalheHTML(l) {
        const linhas = [];
        l.aval.porColecao.forEach((c, colecao) => {
            const docs = (estado.dados[colecao] || []).length;
            const mod = MODULO[colecao];
            const onde = mod
                ? '<a href="' + esc(mod) + '" class="rl-link-onde">Ir para preenchimento <i class="fi fi-rr-arrow-right" aria-hidden="true"></i></a>'
                : '<span class="rl-sem-tela">sem tela — importe ou cadastre direto</span>';
            const falta = c.faltando.length
                ? '<div class="rl-faltando">' + c.faltando.map(f => '<span class="rl-chip-campo" title="' + esc(f) + '">' + esc(labelCampo(f)) + '</span>').join(' ') + '</div>'
                : '<div class="rl-completo"><i class="fi fi-rr-check" aria-hidden="true"></i> ' + c.ok + '/' + c.total + ' — tudo preenchido</div>';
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
          /* rl-det-corpo isola o scroll da sub-tabela: thead sticky funciona
             dentro deste container, sem conflitar com a linha sticky principal. */
          + '<div class="rl-det-corpo">'
            + '<table class="rl-det-tabela">'
              + '<thead><tr><th>coleção</th><th>campos</th><th>o que falta</th><th>onde preencher</th></tr></thead>'
              + '<tbody>' + linhas.join('') + '</tbody>'
            + '</table>'
          + '</div>'
        + '</td></tr>';
    }

    function render() {
        const paneMarcosProjetos = document.getElementById('rl-pane-marcos-projetos');
        const paneComprovacao = document.getElementById('rl-pane-comprovacao');
        const toolbarAcoes = document.querySelector('.rl-toolbar-acoes');

        if (estado.abaAtiva === 2) {
            if (paneMarcosProjetos) paneMarcosProjetos.style.display = 'none';
            if (toolbarAcoes) toolbarAcoes.style.display = 'none';
            if (paneComprovacao) paneComprovacao.style.display = 'flex';
            renderPendencias();
            renderDocumentosComprobatorios();
            renderKpis();
            return;
        }

        if (paneMarcosProjetos) paneMarcosProjetos.style.display = 'block';
        if (toolbarAcoes) toolbarAcoes.style.display = 'flex';
        if (paneComprovacao) paneComprovacao.style.display = 'none';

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
            const vigTxt = v
                ? ' · Vigência da Rede: ' + esc(fmtDataBR(v.inicio)) + (v.fim ? ' a ' + esc(fmtDataBR(v.fim)) : '')
                : ' · <strong>sem vigência cadastrada</strong> — os prazos não podem ser calculados';
            rodape.innerHTML = 'Exibindo ' + visiveis.length + ' de ' + estado.linhas.length + ' peças' + vigTxt;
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
        temas: 'Temas estratégicos',
        planos: 'Plano de ação',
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
     * Monta o HTML do Comprovante da Peça para prévia e impressão.
     */
    function gerarHTMLComprovante(l) {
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
              + '<span class="rl-imp-badge">Comprovante de Prévia Institucional · CAPES Global</span>'
              + '<h1>' + esc(l.peca.titulo) + '</h1>'
              + '<p class="rl-imp-sub">' + esc(estado.rede && estado.rede.nome ? estado.rede.nome : ('Rede ' + (window.CGT.REDE || '—')))
                + ' · ' + esc(l.rotulo) + (l.ano ? ' · ' + l.ano : '') + '</p>'
              + '<p class="rl-imp-meta">' + esc(l.peca.base)
                + ' · Prazo: ' + (l.prazo ? esc(fmtDataBR(l.prazo)) : '—')
                + ' · Completude de Dados: ' + l.aval.pct + '%'
                + ' · Emitido em ' + esc(fmtDataBR(new Date(new Date().toISOString().slice(0,10)))) + '</p>'
            + '</header>';

        const corpo = secoes.map(sec => {
            const blocos = sec.blocos.map(b => {
                const docs = estado.dados[b.colecao] || [];
                const tituloBloco = '<h3>' + esc(tituloDaColecao(b.colecao)) + '</h3>';
                if (!docs.length) {
                    return '<div class="rl-imp-bloco">' + tituloBloco
                         + '<p class="rl-imp-vazio">Sem dados cadastrados. ' + esc(b.porque) + '</p></div>';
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

        return cabecalho + corpo
            + '<footer class="rl-imp-rodape">Gerado pelo sistema da rede — não substitui a '
            + 'submissão pelo Sistema Global da CAPES.<br>'
            + 'Sistema desenvolvido e administrado pela Qaleph Tecnologia — '
            + 'global@qaleph.com</footer>';
    }

    function abrirPreviaComprovante(l) {
        const modal = document.getElementById('rl-modal-previa');
        const corpo = document.getElementById('rl-modal-previa-corpo');
        const tit = document.getElementById('rl-modal-previa-titulo');
        if (!modal || !corpo) return;

        estado.pecaEmPrevia = l;
        if (tit) tit.textContent = 'Prévia: ' + l.peca.titulo + (l.rotulo ? ' (' + l.rotulo + ')' : '');
        corpo.innerHTML = gerarHTMLComprovante(l);
        modal.classList.add('active');
    }

    function fecharPreviaComprovante() {
        const modal = document.getElementById('rl-modal-previa');
        if (modal) modal.classList.remove('active');
        estado.pecaEmPrevia = null;
    }

    /**
     * PDF: monta a peça num container próprio e chama a impressão. O CSS de
     * impressão esconde o resto da página. Sem biblioteca de PDF — o layout
     * já existe, e "Salvar como PDF" na caixa de impressão resolve.
     */
    function imprimirPeca(l) {
        const host = document.getElementById('rl-impressao');
        if (!host) return;

        host.innerHTML = gerarHTMLComprovante(l);
        document.body.classList.add('rl-imprimindo');
        window.print();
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

    /* ============================================================
     * Meus pedidos
     *
     * A outra metade da tela. Não tem nada a ver com as peças acima — não
     * compartilha catálogo, prazo, completude nem coleção — e por isso vive
     * num bloco próprio, com prefixo `rp-` na marcação e no CSS.
     *
     * O que ela é: a saída do pedido para fora do sistema. Três formatos, e a
     * escolha entre eles não é enfeite —
     *
     *   PDF de um       o que se anexa a um processo, a um pedido de
     *                   reembolso, a uma resposta de auditoria. Um pedido, um
     *                   arquivo, com a documentação inteira dele.
     *   PDF de todos    o que se arquiva de uma vez, no fim do exercício ou
     *                   quando o vínculo com a rede acaba. Vem com folha de
     *                   rosto, porque quem recebe precisa saber se está
     *                   completo sem contar à mão.
     *   XLSX e CSV      o que se soma, filtra e cruza. O CSV é uma linha por
     *                   pedido; o XLSX abre em seis abas, porque a conta, o
     *                   formulário, os anexos e a trilha não cabem numa linha.
     *
     * A montagem do documento em si NÃO mora aqui: mora em
     * `assets/pedido-dossie.js`, em funções puras, para que a mesma peça possa
     * sair de dentro de Pedidos amanhã sem as duas telas discordarem sobre o
     * que é "o pedido".
     * ============================================================ */

    /** Estados a partir dos quais o pedido virou dinheiro comprometido. */
    const PEDIDO_VALE = new Set([
        'aprovado', 'prest_pendente', 'prest_em_analise', 'prest_pendencia', 'prest_aprovada',
    ]);

    /** Estados em que o pedido está parado na mesa do Comitê Administrativo. */
    const PEDIDO_NA_FILA = new Set(['enviado', 'em_analise']);

    /** Tinta da etiqueta de situação. Presentacional, não é dado. */
    const TOM_SITUACAO = {
        enviado: 'rl-neutro', em_analise: 'rl-neutro',
        aprovado: 'rl-ok', prest_aprovada: 'rl-ok',
        devolvido: 'rl-danger', rejeitado: 'rl-danger',
        prest_pendente: 'rl-alerta', prest_em_analise: 'rl-alerta',
        prest_pendencia: 'rl-alerta',
    };

    /** O dossiê. Ausente só se a tag do arquivo cair do HTML. */
    function dossie() {
        return window.CGT_PEDIDO_DOSSIE || null;
    }

    /** O que o dossiê precisa saber que não está dentro do pedido. */
    function contexto() {
        const s = estado.sessao || {};
        return {
            rede: estado.rede,
            projetos: estado.projetos,
            pessoa: { nome: s.nome || '', email: s.email || '' },
        };
    }

    /**
     * Os meus pedidos — e "meus" aqui é `criadoPor`, não o escopo da consulta.
     *
     * A regra já entrega ao Coord. de Projeto os pedidos do projeto dele, que
     * inclui os dos colegas: um projeto tem mais de um coordenador ao longo da
     * vigência, e o Comitê Gestor lê a rede inteira. Um relatório chamado
     * "Meus pedidos" que trouxesse os dos outros seria uma declaração falsa
     * com aparência de extrato.
     *
     * Rascunho fica de fora. Não é pedido: é um formulário guardado no meio,
     * sem número, sem data de envio e sem nada a documentar — imprimir um
     * daria um dossiê que parece pedido e não é. O rodapé da tabela diz isso
     * em voz alta, senão quem tem três rascunhos abertos conta quatro pedidos
     * na tela de Pedidos e três aqui, e conclui que o relatório perdeu um.
     */
    function meusPedidos(lista) {
        const uid = (estado.sessao && estado.sessao.uid) || '';
        if (!uid) return [];
        return (Array.isArray(lista) ? lista : [])
            .filter(p => p && p.criadoPor === uid && p.status !== 'rascunho');
    }

    function renderPedidos() {
        const corpo = document.getElementById('rp-tabela-body');
        if (!corpo) return;
        const D = dossie();

        // Botão que não tem o que baixar nasce desligado e só liga quando há
        // lista: clicar e não acontecer nada é indistinguível de defeito.
        habilitarBotoesPedidos(!!D && estado.pedidosCarregados && estado.pedidos.length > 0);
        renderKpisPedidos();

        if (!D) {
            corpo.innerHTML = '<tr><td colspan="6" class="rl-vazio">'
                + 'O gerador de documentos não carregou. Recarregue a página.</td></tr>';
            return;
        }
        if (!estado.pedidosCarregados) {
            corpo.innerHTML = '<tr><td colspan="6" class="rl-vazio">Carregando seus pedidos…</td></tr>';
            return;
        }
        if (!estado.pedidos.length) {
            corpo.innerHTML = '<tr><td colspan="6" class="rl-vazio">'
                + 'Você ainda não enviou nenhum pedido. Quando enviar, ele aparece aqui '
                + 'com a documentação completa, pronta para baixar.</td></tr>';
            return;
        }

        corpo.innerHTML = estado.pedidos.map((p, i) => {
            const tom = TOM_SITUACAO[String(p.status)] || 'rl-neutro';
            return '<tr class="rl-linha">'
                + '<td class="rp-ordem">' + (i + 1) + '</td>'
                + '<td><div class="rl-td-peca"><div>'
                    + '<strong>' + esc(String(p.item || D.rotuloRubrica(p.rubrica) || 'Pedido')) + '</strong>'
                    + '<span class="rl-periodo">' + esc(D.codigo(p))
                    + (p.beneficiario ? ' · ' + esc(String(p.beneficiario)) : '')
                    + '</span>'
                + '</div></div></td>'
                + '<td>' + esc(D.dataCurta(p.criadoEm)) + '</td>'
                + '<td class="rp-valor">' + esc(window.CGT.fmtMoeda(D.totalDoPedido(p))) + '</td>'
                + '<td><span class="rl-badge ' + tom + '">' + esc(D.situacao(p)) + '</span></td>'
                + '<td class="rl-td-acoes">'
                    + '<button class="rl-btn" type="button" data-pedido="' + i + '" '
                    + 'title="Baixar a documentação completa deste pedido">'
                    + '<i class="fi fi-rr-print" aria-hidden="true"></i> PDF</button>'
                + '</td>'
                + '</tr>';
        }).join('');

        const rodape = document.getElementById('rp-rodape');
        if (rodape) {
            rodape.innerHTML = estado.pedidos.length + ' pedido(s), do mais antigo para o mais '
                + 'recente. Rascunho não entra: pedido só existe depois de enviado.';
        }
    }

    function renderKpisPedidos() {
        const D = dossie();
        const lista = estado.pedidos;
        const por = (id, v) => {
            const el = document.getElementById(id);
            if (el) el.textContent = v;
        };
        if (!D || !lista.length) {
            // Antes de a carga responder, travessão: um "0" ali afirmaria que
            // a pessoa não tem pedido nenhum, o que ainda não se sabe.
            const nada = estado.pedidosCarregados ? '0' : '—';
            por('rp-kpi-n', nada);
            por('rp-kpi-valor', estado.pedidosCarregados ? window.CGT.fmtMoeda(0) : '—');
            por('rp-kpi-aprovados', nada);
            por('rp-kpi-fila', nada);
            por('rp-kpi-periodo', '—');
            return;
        }
        por('rp-kpi-n', String(lista.length));
        por('rp-kpi-valor', window.CGT.fmtMoeda(
            lista.reduce((s, p) => s + D.totalDoPedido(p), 0)));
        por('rp-kpi-aprovados', String(lista.filter(p => PEDIDO_VALE.has(String(p.status))).length));
        por('rp-kpi-fila', String(lista.filter(p => PEDIDO_NA_FILA.has(String(p.status))).length));
        // A lista já vem ordenada por `criadoEm`: as pontas são o período.
        por('rp-kpi-periodo', D.dataCurta(lista[0].criadoEm) + ' – '
            + D.dataCurta(lista[lista.length - 1].criadoEm));
    }

    /** Botão que não tem o que baixar fica desligado, e não some. */
    function habilitarBotoesPedidos(ligado) {
        ['rp-btn-pdf-todos', 'rp-btn-xlsx', 'rp-btn-csv'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.disabled = !ligado;
        });
    }

    /** O título da aba enquanto ele está emprestado à caixa de impressão. */
    let tituloDaAba = null;
    function devolverTitulo() {
        if (tituloDaAba === null) return;
        document.title = tituloDaAba;
        tituloDaAba = null;
    }

    /**
     * PDF sem biblioteca de PDF: monta o documento no container de impressão e
     * chama a caixa do navegador, onde "Salvar como PDF" resolve. Mesmo
     * mecanismo da peça da CAPES, logo acima — e mesmo motivo: o layout já
     * existe em CSS, e uma biblioteca de PDF seria a terceira folha de estilo
     * para o mesmo documento.
     */
    function imprimirPedidos(lista) {
        const host = document.getElementById('rl-impressao');
        const D = dossie();
        if (!host || !D || !lista.length) return;

        const ctx = contexto();
        // Folha de rosto só no lote: num pedido só ela repetiria, em página
        // própria, o que o cabeçalho da página seguinte já diz.
        host.innerHTML = lista.length > 1
            ? D.capa(lista, ctx) + lista.map(p => D.html(p, ctx)).join('')
            : D.html(lista[0], ctx);

        // O nome que "Salvar como PDF" sugere sai do `<title>` da página — e
        // ele diz "Relatórios · CAPES Global · teste". Salvos assim, dez
        // pedidos viram dez arquivos com o mesmo nome e um número entre
        // parênteses atrás, o que derrota o objetivo de baixar um por pedido.
        // Trocado durante a impressão e devolvido depois: uma aba que continua
        // chamada como um arquivo é o defeito que isto não pode criar.
        //
        // `tituloDaAba` guarda o título ORIGINAL, e só a primeira troca o
        // grava: uma segunda impressão antes de a primeira devolver — dois
        // cliques rápidos, ou um navegador que não dispara `afterprint` —
        // salvaria como "original" o nome de arquivo da anterior, e a aba
        // ficaria chamada assim para sempre.
        if (tituloDaAba === null) tituloDaAba = document.title;
        const nome = lista.length > 1 ? nomePedidos('pdf') : D.nomeArquivo(lista[0], 'pdf');
        document.title = nome.replace(/\.pdf$/, '');
        if (window.addEventListener) {
            window.addEventListener('afterprint', devolverTitulo, { once: true });
        }
        // Rede de segurança para o navegador que não dispara `afterprint`.
        setTimeout(devolverTitulo, 3000);

        document.body.classList.add('rl-imprimindo');
        window.print();
        // Não limpa o conteúdo no `afterprint`: o usuário pode cancelar e
        // reimprimir, e remontar o lote inteiro a cada tentativa seria caro.
        setTimeout(() => document.body.classList.remove('rl-imprimindo'), 500);
    }

    /**
     * Nome do arquivo de planilha.
     *
     * Leva a rede e o dia. Quem baixa isto todo mês acaba com doze arquivos na
     * mesma pasta, e `pedidos.xlsx (3)` não diz qual é de quando.
     */
    function nomePedidos(ext) {
        const rede = (window.CGT.REDE || 'rede').toLowerCase().replace(/[^a-z0-9]+/g, '-');
        return 'meus-pedidos-' + rede + '-' + iso(new Date()) + '.' + ext;
    }

    function baixarPedidosXlsx() {
        const D = dossie();
        if (!D || !estado.pedidos.length) return;
        window.CGT_XLSX.baixar(nomePedidos('xlsx'), D.abasXlsx(estado.pedidos, contexto()));
    }

    function baixarPedidosCsv() {
        const D = dossie();
        if (!D || !estado.pedidos.length) return;
        window.CGT_XLSX.baixarCsv(nomePedidos('csv'), D.linhasCsv(estado.pedidos, contexto()));
    }

    function ligarEventosPedidos() {
        const corpo = document.getElementById('rp-tabela-body');
        if (corpo) {
            corpo.addEventListener('click', ev => {
                const btn = ev.target.closest('[data-pedido]');
                if (!btn) return;
                const p = estado.pedidos[Number(btn.dataset.pedido)];
                if (p) imprimirPedidos([p]);
            });
        }
        const liga = (id, fn) => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('click', () => {
                const menu = el.closest('details.tb-export-menu');
                if (menu) menu.open = false;
                fn();
            });
        };
        liga('rp-btn-pdf-todos', () => imprimirPedidos(estado.pedidos));
        liga('rp-btn-xlsx', baixarPedidosXlsx);
        liga('rp-btn-csv', baixarPedidosCsv);
    }

    async function carregarPedidos() {
        const D = dossie();
        // `projetos` está na faixa da rede — todo membro lê. `pedidos` vem
        // aparado pela regra (o projeto do coordenador, o tema, ou a rede
        // inteira para o Comitê Gestor); `meusPedidos` aperta até o autor.
        const [rede, projetos, pedidos] = await Promise.all([
            redeUmaVez(),
            carregar('projetos').catch(() => []),
            carregar('pedidos').catch(() => []),
        ]);
        estado.rede = estado.rede || rede;
        estado.projetos = projetos || [];
        const meus = meusPedidos(pedidos);
        estado.pedidos = D ? D.ordenar(meus) : meus;
        estado.pedidosCarregados = true;
    }

    /* ---------- Eventos ---------- */

    function ligarEventos() {
        const corpo = document.getElementById('rl-tabela-body');
        if (corpo) {
            corpo.addEventListener('click', ev => {
                const btnPrevia = ev.target.closest('[data-previa]');
                if (btnPrevia) {
                    const l = estado.linhas[Number(btnPrevia.dataset.previa)];
                    if (l) abrirPreviaComprovante(l);
                    return;
                }

                const btn = ev.target.closest('[data-baixar]');
                if (btn) {
                    const menu = btn.closest('details.tb-export-menu');
                    if (menu) menu.open = false;
                    const l = estado.linhas[Number(btn.dataset.i)];
                    if (!l) return;
                    if (btn.dataset.baixar === 'csv') baixarChecklist(l);
                    else if (btn.dataset.baixar === 'xlsx') baixarDados(l);
                    else imprimirPeca(l);
                    return;
                }

                const exp = ev.target.closest('[data-chave]');
                if (exp) {
                    const chave = exp.dataset.chave;
                    estado.expandida = estado.expandida === chave ? null : chave;
                    render();
                }
            });
        }

        // Alternância de Abas
        const tab0 = document.getElementById('rl-tab-btn-0');
        const tab1 = document.getElementById('rl-tab-btn-1');
        const tab2 = document.getElementById('rl-tab-btn-2');

        function ativarAba(idx) {
            estado.abaAtiva = idx;
            [tab0, tab1, tab2].forEach((t, i) => {
                if (t) {
                    t.classList.toggle('active', i === idx);
                    t.setAttribute('aria-selected', i === idx ? 'true' : 'false');
                }
            });
            render();
        }

        if (tab0) tab0.addEventListener('click', () => ativarAba(0));
        if (tab1) tab1.addEventListener('click', () => ativarAba(1));
        if (tab2) tab2.addEventListener('click', () => ativarAba(2));

        // Botão de atalho para focar no próximo marco obrigatório
        const btnFocar = document.getElementById('rl-marco-btn-focar');
        if (btnFocar) {
            btnFocar.addEventListener('click', () => {
                ativarAba(0);
                const pecasRede = (estado.linhas || []).filter(l => l.peca.nivel === 'rede');
                const proximoMarco = pecasRede.find(l => diasAte(l.prazo) !== null && diasAte(l.prazo) >= 0) || pecasRede[0];
                if (proximoMarco) {
                    estado.expandida = chaveDaLinha(proximoMarco);
                    render();
                    const elLinha = document.getElementById('rl-linha-' + proximoMarco._i);
                    if (elLinha) elLinha.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            });
        }

        // Eventos do Modal de Documentos Comprobatórios
        const btnFecharDocs = document.getElementById('rl-modal-docs-btn-fechar');
        const modalDocs = document.getElementById('rl-modal-docs');
        if (btnFecharDocs) btnFecharDocs.addEventListener('click', fecharModalDocumento);
        if (modalDocs) {
            modalDocs.addEventListener('click', e => {
                if (e.target === modalDocs) fecharModalDocumento();
            });
        }
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && modalDocs && modalDocs.classList.contains('active')) {
                fecharModalDocumento();
            }
        });

        // Eventos do Modal de Prévia
        const btnFecharPrevia = document.getElementById('rl-modal-btn-fechar');
        const btnFecharPreviaRodape = document.getElementById('rl-modal-btn-fechar-rodape');
        const btnImprimirPrevia = document.getElementById('rl-modal-btn-imprimir');
        const modalPrevia = document.getElementById('rl-modal-previa');

        if (btnFecharPrevia) btnFecharPrevia.addEventListener('click', fecharPreviaComprovante);
        if (btnFecharPreviaRodape) btnFecharPreviaRodape.addEventListener('click', fecharPreviaComprovante);
        if (modalPrevia) {
            modalPrevia.addEventListener('click', e => {
                if (e.target === modalPrevia) fecharPreviaComprovante();
            });
        }
        if (btnImprimirPrevia) {
            btnImprimirPrevia.addEventListener('click', () => {
                if (estado.pecaEmPrevia) imprimirPeca(estado.pecaEmPrevia);
            });
        }

        const fn = document.getElementById('filtro-nivel');
        if (fn) fn.addEventListener('change', e => { estado.filtros.nivel = e.target.value; render(); });
        const fs = document.getElementById('filtro-situacao');
        if (fs) fs.addEventListener('change', e => { estado.filtros.situacao = e.target.value; render(); });

        // Menu de Exportações Gerais no cabeçalho
        let wrapExport = document.getElementById('rl-topbar-export');
        if (!wrapExport) {
            const acoesTopbar = document.querySelector('.cgt-topbar-acoes');
            if (acoesTopbar) {
                wrapExport = document.createElement('div');
                wrapExport.id = 'rl-topbar-export';
                wrapExport.className = 'rl-topbar-export';
                wrapExport.innerHTML = ''
                    + '<details class="tb-export-menu dm-cad-menu">'
                        + '<summary class="tb-btn dm-btn-cadastrar-topbar dm-cad-menu-btn" title="Exportações Gerais">'
                            + '<i class="fi fi-rr-download" aria-hidden="true"></i> Exportações Gerais <i class="fi fi-rr-angle-small-down tb-export-seta" style="font-size:11px;margin-left:2px;" aria-hidden="true"></i>'
                        + '</summary>'
                        + '<div class="tb-export-lista dm-cad-menu-lista" role="menu">'
                            + '<button class="tb-export-item dm-cad-menu-item" id="btn-base" type="button" role="menuitem">'
                                + '<i class="fi fi-rr-file-spreadsheet" aria-hidden="true"></i> Excel — Base completa (.xlsx)'
                            + '</button>'
                            + '<button class="tb-export-item dm-cad-menu-item" id="btn-situacao" type="button" role="menuitem">'
                                + '<i class="fi fi-rr-file-csv" aria-hidden="true"></i> CSV — Situação das peças (.csv)'
                            + '</button>'
                            + '<button class="tb-export-item dm-cad-menu-item" id="btn-checklist" type="button" role="menuitem">'
                                + '<i class="fi fi-rr-list-check" aria-hidden="true"></i> CSV — Checklist geral (.csv)'
                            + '</button>'
                        + '</div>'
                    + '</details>';
                acoesTopbar.insertBefore(wrapExport, acoesTopbar.firstChild);
            }
        }

        const liga = (id, fn2) => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('click', () => {
                const menu = el.closest('details.tb-export-menu');
                if (menu) menu.open = false;
                fn2();
            });
        };
        liga('btn-situacao', baixarSituacaoGeral);
        liga('btn-checklist', baixarChecklistGeral);
        liga('btn-base', baixarBaseCompleta);
    }

    /* ---------- Carga ---------- */

    /**
     * O documento da rede, lido uma vez só.
     *
     * As duas metades da tela precisam dele — as peças para a vigência, o
     * dossiê para o nome da rede no cabeçalho impresso — e para o Comitê
     * Gestor, que vê as duas, elas carregam em paralelo. Sem esta memória
     * seriam duas leituras do mesmo documento na mesma carga.
     */
    let redePronta = null;
    function redeUmaVez() {
        if (!redePronta) redePronta = configRede().catch(() => null);
        return redePronta;
    }

    /** Todas as coleções que alguma peça consome, sem repetir. */
    function colecoesNecessarias() {
        const s = new Set(['relatorios', 'termos', 'documentos', 'reunioes', 'projetos', 'repasses', 'painel']);
        CATALOGO.forEach(p => p.secoes.forEach(sec => s.add(sec.colecao)));
        s.delete('redes');      // vem de configRede(), não é coleção da rede
        return [...s];
    }

    async function carregarTudo() {
        const nomes = colecoesNecessarias();
        const el = document.getElementById('rl-tabela-body');
        if (el) carregando(el, `Lendo ${nomes.length} coleções…`);

        const [rede, ...resultados] = await Promise.all([
            redeUmaVez(),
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

    /** Mostra ou esconde uma das metades. As duas nascem escondidas no HTML. */
    function mostrar(id, sim) {
        const el = document.getElementById(id);
        if (el) el.hidden = !sim;
    }

    async function iniciarPecas() {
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

    async function iniciarPedidos() {
        renderPedidos();
        try {
            await carregarPedidos();
        } catch (e) {
            console.warn('[relatorios] falha ao carregar os pedidos:', e);
            estado.pedidosCarregados = true;
        }
        renderPedidos();
    }

    /**
     * Uma tela para quem não tem nenhuma das duas metades.
     *
     * Nenhum papel do menu cai aqui — `nav.js` só põe Relatórios na barra de
     * quem presta contas ou de quem pede. Cai quem digitou o endereço, ou quem
     * chegou por um link antigo com um vínculo que mudou desde então. Uma tela
     * em branco faria essa pessoa concluir que o sistema perdeu os dados dela.
     */
    function semMetade() {
        const main = document.querySelector('.rl-main');
        if (!main) return;
        const el = document.createElement('div');
        el.className = 'cgt-aviso';
        el.innerHTML = '<i class="fi fi-rr-info" aria-hidden="true"></i> <span>Esta tela reúne '
            + 'as peças que a Rede entrega à CAPES e os pedidos de quem os faz. O seu vínculo '
            + 'não alcança nenhum dos dois — se isso não deveria ser assim, procure o Comitê '
            + 'Administrativo da rede.</span>';
        main.insertBefore(el, main.firstChild);
    }

    let iniciado = false;
    async function iniciar() {
        if (iniciado) return;
        iniciado = true;
        ligarEventos();
        ligarEventosPedidos();

        // O vínculo ANTES de qualquer leitura, e não depois: é ele que decide
        // quais das 38 coleções vale a pena pedir. Sem isso, um coordenador
        // dispararia 38 consultas para receber 38 negativas da regra.
        estado.sessao = window.CGT_GATE
            ? await window.CGT_GATE.pronta.catch(() => null)
            : null;
        const s = estado.sessao;
        const pecas = prestaContas(s);
        const pedidos = ehSolicitante(s);

        mostrar('rl-pecas', pecas);
        mostrar('rp-secao', pedidos);
        if (!pecas && !pedidos) {
            semMetade();
            return;
        }

        // Em paralelo, para o Comitê Gestor: as 38 coleções das peças levam
        // segundos, e a lista de pedidos dele não tem por que esperar por elas.
        await Promise.all([
            pecas ? iniciarPecas() : null,
            pedidos ? iniciarPedidos() : null,
        ].filter(Boolean));
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
