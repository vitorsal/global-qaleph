/* ============================================================
 * curriculo-internacional.js — Currículo Internacional (CAPES Global · teste)
 *
 * Porte de /assets/js/curriculo-internacional-mock.js. As três abas, os
 * filtros, a frase estatística, o card da média (FAQ Q26), a tabela de
 * disciplinas, os cards de capacitação e a lista de eventos têm a mesma
 * lógica de render e as mesmas classes CSS do original. O que mudou:
 *
 *   - os blocos DISCIPLINAS / CURSOS_CAPACITACAO / EVENTOS_CAMPUS (dados
 *     fictícios) saíram; tudo vem da coleção `cgt_curriculo_internacional`,
 *     um documento por registro, discriminados pelo campo `registro`:
 *         'disciplina' → aba 1      'curso'  → aba 2
 *         'evento'     → aba 3      'ies'    → cadastro das IES da rede
 *     Coleção única (e não uma por aba) porque o módulo Dimensões lê esta
 *     mesma coleção para calcular D3/D4 — no original ele consumia os
 *     arrays window.CI_* que este arquivo expunha;
 *   - a dimensão "rede" saiu (sistema de rede única), junto com as pills,
 *     o `estado.rede`, o handler onRedeClick e o índice IES_POR_REDE;
 *   - IES, PPG, período e ano eram constantes no mock (IES_POR_REDE,
 *     PPGS_POR_IES, PERIODOS_REF) — ou seja, dado. Agora IES e PPG saem dos
 *     registros `registro:'ies'` (com fallback para o que os próprios
 *     lançamentos mostram), e período/ano saem dos lançamentos. Os selects
 *     que são enum de apresentação (idioma, tipo, público) ficam no HTML;
 *   - os três formulários de cadastro ("Nova disciplina", "Novo curso",
 *     "Novo evento") saíram: a página de teste é pública e não escreve.
 *     Restou um modal de detalhe, somente leitura, ligado ao botão "Ver"
 *     da tabela — no mock esse botão não tinha handler;
 *   - a média do FAQ Q26 dividia por 4 fixo. Aqui os períodos de referência
 *     são os 4 últimos presentes nos dados, e a divisão usa a quantidade
 *     realmente encontrada (sem NaN quando há menos de 4 ou zero);
 *   - esc() agora vem de CGT (db.js), que centraliza o que cada mock
 *     redefinia por conta própria.
 *
 * Schema — cgt_curriculo_internacional/{id}, por valor de `registro`:
 *
 *   'ies'         sigla, ppgs (string[])
 *
 *   'disciplina'  nome, ppg, ies, idioma ('ingles'|'espanhol'|'frances'|
 *                 'alemao'|'italiano'|'portugues'|'outro'), periodo
 *                 ('AAAA-S'), carga_horaria (number),
 *                 discentes_matriculados (number), docente_responsavel,
 *                 modalidade ('presencial'|'hibrida'|'remota'),
 *                 ementa_resumo
 *
 *   'curso'       nome, tipo ('idioma_estrangeiro'|
 *                 'portugues_estrangeiros'|'preparatorio'|'intercultural'),
 *                 idioma, ies, publico_alvo (string[]), parceiro, periodo,
 *                 status ('em_andamento'|'concluido'|'planejado'), vagas
 *                 (number), inscritos (number), carga_horaria (number),
 *                 certificacao (bool), compartilhado_rede (bool), descricao
 *
 *   'evento'      titulo, tipo ('seminario'|'congresso'|'conferencia'|
 *                 'aula_magna'|'coloquio'|'workshop'|'outro'), ies,
 *                 data_inicio ('AAAA-MM-DD'), data_fim, idiomas (string[]),
 *                 publico_estimado (number), publico_internacional
 *                 (number), paises_representados (string[]), parceiros
 *                 (string[]), tema_vinculado, local, transmissao_online
 *                 (bool), descricao
 * ============================================================ */
(() => {
    'use strict';

    const { carregar, esc, cor, vazio, carregando, fmtMoeda, fmtData } = window.CGT;

    /* ---------- Rótulos (presentacional, não é dado) ---------- */
    const IDIOMA_LABEL = {
        ingles: 'Inglês',
        espanhol: 'Espanhol',
        frances: 'Francês',
        alemao: 'Alemão',
        italiano: 'Italiano',
        portugues: 'Português',
        outro: 'Outro',
    };

    const MODALIDADE_LABEL = {
        presencial: 'Presencial',
        hibrida: 'Híbrida',
        remota: 'Remota',
    };

    const TIPO_CAP_LABEL = {
        idioma_estrangeiro: 'Idioma estrangeiro',
        portugues_estrangeiros: 'Português para estrangeiros',
        preparatorio: 'Preparatório (TOEFL/IELTS)',
        intercultural: 'Competência intercultural',
    };

    const PUBLICO_CAP_LABEL = {
        discentes: 'Discentes',
        docentes: 'Docentes',
        tecnicos: 'Técnicos',
        comunidade: 'Comunidade externa',
    };

    const STATUS_CAP_LABEL = {
        em_andamento: 'Em andamento',
        concluido: 'Concluído',
        planejado: 'Planejado',
    };

    const TIPO_EVT_LABEL = {
        seminario: 'Seminário',
        congresso: 'Congresso',
        conferencia: 'Conferência',
        aula_magna: 'Aula magna',
        coloquio: 'Colóquio',
        workshop: 'Workshop',
        outro: 'Outro',
    };

    /* Quantos períodos entram na média anual do FAQ Q26. */
    const JANELA_PERIODOS = 4;

    /* Coleção única do módulo; o campo `registro` separa os quatro tipos. */
    const COLECAO = 'curriculo_internacional';

    /* ---------- Estado ---------- */
    const estado = {
        ies: [],
        disciplinas: [],
        cursos: [],
        eventos: [],
        carregado: false,
        aba: 'disciplinas',
        filtros: {
            disc: { ies: '', ppg: '', idioma: '', periodo: '' },
            cap:  { ies: '', tipo: '', publico: '' },
            evt:  { ies: '', tipo: '', ano: '' },
        },
    };

    /* ---------- Helpers ---------- */
    function texto(v) {
        return v === null || v === undefined ? '' : String(v);
    }

    function num(v) {
        const n = Number(v);
        return isFinite(n) ? n : 0;
    }

    /** Array vindo do banco pode não ser array. */
    function lista(v) {
        return Array.isArray(v) ? v : [];
    }

    /** Valores distintos de um campo, ordenados — alimenta os selects. */
    function distintos(itens, campo) {
        const set = new Set();
        itens.forEach(x => {
            const v = texto(x && x[campo]).trim();
            if (v) set.add(v);
        });
        return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
    }

    /** União ordenada de listas de strings, sem repetição nem vazio. */
    function uniao() {
        const set = new Set();
        Array.prototype.forEach.call(arguments, arr => {
            lista(arr).forEach(v => {
                const s = texto(v).trim();
                if (s) set.add(s);
            });
        });
        return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
    }

    /**
     * Classifica o documento. Mesma heurística do módulo Dimensões, que lê
     * esta coleção: `registro` manda; sem ele, o formato decide — assim um
     * seed incompleto não some da tela.
     */
    function tipoRegistro(d) {
        const r = texto(d && d.registro).trim().toLowerCase();
        if (r) return r;
        if (!d) return '';
        if (Array.isArray(d.ppgs)) return 'ies';
        if (d.ppg || d.discentes_matriculados !== undefined) return 'disciplina';
        if (d.publico_estimado !== undefined || d.data_inicio) return 'evento';
        if (d.vagas !== undefined || d.publico_alvo) return 'curso';
        return '';
    }

    function fmtPeriodo(p) {
        // "2025-1" -> "2025/1"
        return texto(p).replace('-', '/');
    }

    /** Só aceita AAAA-MM-DD; o 'T00:00:00' evita o recuo de fuso. */
    function parseISO(iso) {
        const s = texto(iso).trim();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
        const d = new Date(s + 'T00:00:00');
        return isNaN(d.getTime()) ? null : d;
    }

    function fmtDataCurta(iso) {
        const d = parseISO(iso);
        // Formato inesperado no banco cai no formatador genérico do CGT.
        if (!d) return fmtData(iso);
        return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
    }

    function fmtIntervaloDatas(ini, fim) {
        if (!texto(ini).trim()) return '—';
        if (!texto(fim).trim() || fim === ini) return fmtDataCurta(ini);
        const di = parseISO(ini);
        const df = parseISO(fim);
        if (!di || !df) return `${fmtDataCurta(ini)} – ${fmtDataCurta(fim)}`;
        const mesmoMes = di.getMonth() === df.getMonth() && di.getFullYear() === df.getFullYear();
        if (mesmoMes) {
            const mes = di.toLocaleDateString('pt-BR', { month: 'short' });
            return `${di.getDate()}–${df.getDate()} ${mes} ${df.getFullYear()}`;
        }
        return `${fmtDataCurta(ini)} – ${fmtDataCurta(fim)}`;
    }

    /**
     * `.ci-cards-grid` é um grid de colunas: o estado vazio/carregando precisa
     * de um filho que ocupe a linha inteira, senão fica espremido na 1ª coluna.
     */
    function faixaCompleta(host) {
        host.innerHTML = '<div style="grid-column:1/-1"></div>';
        return host.firstElementChild;
    }

    /** Estado vazio/carregando dentro do <tbody>, ocupando todas as colunas. */
    function linhaEspecial(tbody, colunas, preencher) {
        const td = document.createElement('td');
        td.colSpan = colunas;
        preencher(td);
        const tr = document.createElement('tr');
        tr.appendChild(td);
        tbody.innerHTML = '';
        tbody.appendChild(tr);
    }

    /* ---------- Média anual (FAQ Q26) ---------- */
    /**
     * Períodos de referência: os últimos presentes nos dados, no máximo
     * JANELA_PERIODOS. Saem das disciplinas inteiras (não das filtradas) para
     * que as colunas do card não mudem enquanto o usuário filtra.
     */
    function periodosReferencia() {
        return distintos(estado.disciplinas, 'periodo').slice(-JANELA_PERIODOS);
    }

    function mediaAnualDisciplinas(filtro) {
        const periodos = periodosReferencia();
        // Object.create(null): as chaves vêm do banco, não podem esbarrar em
        // 'constructor'/'__proto__' herdados de Object.prototype.
        const porPeriodo = Object.create(null);
        periodos.forEach(p => { porPeriodo[p] = { disc: 0, discentes: 0 }; });

        const itens = filtro ? estado.disciplinas.filter(filtro) : estado.disciplinas;
        itens.forEach(d => {
            const p = texto(d.periodo).trim();
            if (porPeriodo[p]) {
                porPeriodo[p].disc += 1;
                porPeriodo[p].discentes += num(d.discentes_matriculados);
            }
        });

        const totDisc = periodos.reduce((a, p) => a + porPeriodo[p].disc, 0);
        const totDiscentes = periodos.reduce((a, p) => a + porPeriodo[p].discentes, 0);
        const n = periodos.length;
        return {
            periodos,
            porPeriodo,
            totalDisc: totDisc,
            mediaDisc: n ? totDisc / n : 0,
            mediaDiscentes: n ? totDiscentes / n : 0,
        };
    }

    /* ---------- Frase estatística ---------- */
    function renderKpis() {
        const host = document.getElementById('ci-stat-sentence');
        if (!host) return;

        if (!estado.carregado) {
            carregando(host, 'Carregando indicadores…');
            return;
        }

        if (!estado.disciplinas.length && !estado.cursos.length && !estado.eventos.length) {
            // Cada aba já mostra, no seu estado vazio, o que popular — aqui
            // bastaria repetir, então fica só a frase.
            host.textContent = 'Sem indicadores para exibir — ainda não há disciplinas, cursos nem eventos registrados.';
            return;
        }

        const m = mediaAnualDisciplinas();
        const idiomas = new Set(
            estado.disciplinas.map(d => texto(d.idioma).trim()).filter(Boolean)
        );
        const cursosAtivos = estado.cursos.filter(c => c.status !== 'concluido').length;
        const publicoTotal = estado.eventos.reduce((a, e) => a + num(e.publico_estimado), 0);

        const mediaDisc = m.mediaDisc.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
        const mediaAlu = Math.round(m.mediaDiscentes);

        host.innerHTML = `
            A rede oferta uma média de <span class="num destaque">${mediaDisc}</span> disciplinas em língua estrangeira por período,
            alcançando <span class="num destaque">${mediaAlu}</span> discentes em
            <span class="num">${idiomas.size}</span> idiomas distintos.
            São <span class="num">${cursosAtivos}</span> cursos de capacitação linguística ativos na rede.
            <div class="ci-stat-d4">
                No campus, <span class="num destaque">${estado.eventos.length}</span> eventos internacionais estão programados,
                com público estimado de <span class="num">${publicoTotal.toLocaleString('pt-BR')}</span> participantes.
            </div>
        `;
    }

    /* ---------- Card de resumo da média (FAQ Q26) ---------- */
    function renderResumoMedia() {
        const host = document.getElementById('ci-resumo-media');
        if (!host) return;

        const f = estado.filtros.disc;
        const filtro = d =>
            (!f.ies    || d.ies === f.ies) &&
            (!f.ppg    || d.ppg === f.ppg) &&
            (!f.idioma || d.idioma === f.idioma);
        const m = mediaAnualDisciplinas(filtro);

        if (!m.totalDisc) {
            host.innerHTML = '';
            return;
        }

        const cels = m.periodos.map(p => {
            const d = m.porPeriodo[p];
            return `
                <div class="ci-media-periodo">
                    <div class="ci-media-periodo-label">${esc(fmtPeriodo(p))}</div>
                    <div class="ci-media-periodo-val">${d.disc} disc. · ${d.discentes} alunos</div>
                </div>
            `;
        }).join('');

        const mediaDisc = m.mediaDisc.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
        const mediaAlu = Math.round(m.mediaDiscentes);
        const nPeriodos = m.periodos.length;

        host.innerHTML = `
            <div class="ci-media-head">
                <h3>Média anual — Disciplinas em L.E.</h3>
                <span class="ci-media-badge">FAQ Q26 · Média dos ${nPeriodos} últimos períodos</span>
            </div>
            <div class="ci-media-grid">${cels}</div>
            <div class="ci-media-resultado">
                <span class="ci-media-resultado-label">Média anual:</span>
                <span class="ci-media-resultado-val">${mediaDisc} disciplinas · ${mediaAlu} discentes</span>
            </div>
        `;
    }

    /* ---------- Aba 1: tabela de disciplinas ---------- */
    function disciplinasFiltradas() {
        const f = estado.filtros.disc;
        return estado.disciplinas.filter(d =>
            (!f.ies     || d.ies === f.ies) &&
            (!f.ppg     || d.ppg === f.ppg) &&
            (!f.idioma  || d.idioma === f.idioma) &&
            (!f.periodo || d.periodo === f.periodo)
        );
    }

    function renderDisciplinas() {
        const tbody = document.getElementById('ci-disc-body');
        if (!tbody) return;

        if (!estado.carregado) {
            linhaEspecial(tbody, 8, td => carregando(td, 'Carregando disciplinas…'));
            return;
        }

        if (!estado.disciplinas.length) {
            linhaEspecial(tbody, 8, td => vazio(
                td,
                COLECAO,
                "documentos <code>registro:'disciplina'</code> — uma oferta de disciplina em língua estrangeira por documento (nome, ppg, ies, idioma, periodo, discentes_matriculados)"
            ));
            return;
        }

        const itens = disciplinasFiltradas();
        if (!itens.length) {
            tbody.innerHTML = '<tr><td colspan="8" class="ci-vazio">Nenhuma disciplina corresponde aos filtros.</td></tr>';
            return;
        }

        tbody.innerHTML = itens
            .slice()
            .sort((a, b) =>
                texto(b.periodo).localeCompare(texto(a.periodo)) ||
                texto(a.nome).localeCompare(texto(b.nome), 'pt-BR'))
            .map(d => {
                const idioma = IDIOMA_LABEL[d.idioma] || d.idioma;
                const docente = d.docente_responsavel
                    ? `<div class="ci-disc-docente">${esc(d.docente_responsavel)}</div>`
                    : '';
                return `
                    <tr data-disc-id="${esc(d.id)}">
                        <td>
                            <div class="ci-disc-nome">${esc(d.nome)}</div>
                            ${docente}
                        </td>
                        <td>${esc(d.ppg)}</td>
                        <td>${esc(d.ies)}</td>
                        <td><span class="ci-idioma-badge ci-idioma-${esc(d.idioma)}">${esc(idioma)}</span></td>
                        <td class="num">${esc(fmtPeriodo(d.periodo))}</td>
                        <td class="num">${esc(num(d.carga_horaria))}h</td>
                        <td class="num">${esc(num(d.discentes_matriculados))}</td>
                        <td><button type="button" class="ci-acao-btn" data-acao="ver-disc" data-id="${esc(d.id)}">Ver</button></td>
                    </tr>
                `;
            })
            .join('');
    }

    /* ---------- Aba 2: cards de capacitação ---------- */
    function cursosFiltrados() {
        const f = estado.filtros.cap;
        return estado.cursos.filter(c =>
            (!f.ies     || c.ies === f.ies) &&
            (!f.tipo    || c.tipo === f.tipo) &&
            (!f.publico || lista(c.publico_alvo).includes(f.publico))
        );
    }

    function renderCursos() {
        const host = document.getElementById('ci-cards-cap');
        if (!host) return;

        if (!estado.carregado) {
            carregando(faixaCompleta(host), 'Carregando cursos…');
            return;
        }

        if (!estado.cursos.length) {
            vazio(
                faixaCompleta(host),
                COLECAO,
                "documentos <code>registro:'curso'</code> — um curso de capacitação linguística por documento (nome, tipo, ies, publico_alvo, status)"
            );
            return;
        }

        const itens = cursosFiltrados();
        if (!itens.length) {
            host.innerHTML = '<div class="ci-vazio">Nenhum curso corresponde aos filtros.</div>';
            return;
        }

        // O mock exibia na ordem do array literal; a do Firestore é o id do
        // documento, que não significa nada. Ordem explícita: período mais
        // recente primeiro, depois nome.
        host.innerHTML = itens
            .slice()
            .sort((a, b) =>
                texto(b.periodo).localeCompare(texto(a.periodo)) ||
                texto(a.nome).localeCompare(texto(b.nome), 'pt-BR'))
            .map(c => {
                const tipoLbl = TIPO_CAP_LABEL[c.tipo] || c.tipo;
                const statusLbl = STATUS_CAP_LABEL[c.status] || c.status;
                const publico = lista(c.publico_alvo)
                    .map(p => `<span class="ci-cap-tag">${esc(PUBLICO_CAP_LABEL[p] || p)}</span>`)
                    .join('');
                const parceiro = c.parceiro
                    ? `<div class="ci-cap-parceiro" title="Parceiro"><i class="fi fi-rr-handshake" aria-hidden="true"></i> ${esc(c.parceiro)}</div>`
                    : '';
                const flags = [];
                if (c.compartilhado_rede) flags.push('<span class="ci-cap-flag" title="Compartilhado com a rede">Compartilhado</span>');
                if (c.certificacao)       flags.push('<span class="ci-cap-flag" title="Emite certificado">Certificação</span>');
                return `
                    <div class="ci-cap-card" data-cap-id="${esc(c.id)}">
                        <div class="ci-cap-card-head">
                            <span class="ci-cap-tipo-badge ci-cap-tipo-${esc(c.tipo)}">${esc(tipoLbl)}</span>
                            <span class="ci-cap-status ci-cap-status-${esc(c.status)}">${esc(statusLbl)}</span>
                        </div>
                        <h4 class="ci-cap-titulo">${esc(c.nome)}</h4>
                        <div class="ci-cap-meta">
                            <span><i class="fi fi-rr-building" aria-hidden="true"></i> ${esc(c.ies)}</span>
                            <span><i class="fi fi-rr-clock" aria-hidden="true"></i> ${esc(num(c.carga_horaria))}h</span>
                            <span><i class="fi fi-rr-users" aria-hidden="true"></i> ${esc(num(c.inscritos))}/${esc(num(c.vagas))} inscritos</span>
                            <span><i class="fi fi-rr-calendar" aria-hidden="true"></i> ${esc(fmtPeriodo(c.periodo))}</span>
                        </div>
                        ${publico ? `<div class="ci-cap-tags">${publico}</div>` : ''}
                        ${parceiro}
                        ${flags.length ? `<div class="ci-cap-flags">${flags.join('')}</div>` : ''}
                    </div>
                `;
            })
            .join('');
    }

    /* ---------- Aba 3: lista de eventos ---------- */
    function eventosFiltrados() {
        const f = estado.filtros.evt;
        return estado.eventos.filter(e =>
            (!f.ies  || e.ies === f.ies) &&
            (!f.tipo || e.tipo === f.tipo) &&
            (!f.ano  || texto(e.data_inicio).startsWith(f.ano))
        );
    }

    function renderEventos() {
        const host = document.getElementById('ci-eventos-lista');
        if (!host) return;

        if (!estado.carregado) {
            carregando(host, 'Carregando eventos…');
            return;
        }

        if (!estado.eventos.length) {
            vazio(
                host,
                COLECAO,
                "documentos <code>registro:'evento'</code> — um evento internacional no campus por documento (titulo, tipo, ies, data_inicio, publico_estimado)"
            );
            return;
        }

        const itens = eventosFiltrados();
        if (!itens.length) {
            host.innerHTML = '<div class="ci-vazio">Nenhum evento corresponde aos filtros.</div>';
            return;
        }

        host.innerHTML = itens
            .slice()
            .sort((a, b) => texto(a.data_inicio).localeCompare(texto(b.data_inicio)))
            .map(e => {
                const tipoLbl = TIPO_EVT_LABEL[e.tipo] || e.tipo;
                const idiomas = lista(e.idiomas)
                    .map(i => `<span class="ci-evt-idioma ci-idioma-${esc(i)}">${esc(IDIOMA_LABEL[i] || i)}</span>`)
                    .join('');
                const nPaises = lista(e.paises_representados).length;
                const paisesLinha = nPaises ? `${nPaises} ${nPaises === 1 ? 'país' : 'países'}` : '';
                const intl = num(e.publico_internacional);
                const intlLinha = intl
                    ? `<span><i class="fi fi-rr-world" aria-hidden="true"></i> ${esc(intl)} internacionais${paisesLinha ? ' · ' + esc(paisesLinha) : ''}</span>`
                    : '';
                const parceirosArr = lista(e.parceiros).map(texto).filter(Boolean);
                const parceiros = parceirosArr.length
                    ? `<div class="ci-evt-parceiros"><strong>Parceiros:</strong> ${esc(parceirosArr.join(', '))}</div>`
                    : '';
                const online = e.transmissao_online
                    ? '<span class="ci-evt-online"><i class="fi fi-rr-video-camera-alt" aria-hidden="true"></i> Transmissão online</span>'
                    : '';
                return `
                    <div class="ci-evt-card" data-evt-id="${esc(e.id)}">
                        <div class="ci-evt-card-head">
                            <div>
                                <span class="ci-evt-tipo-badge">${esc(tipoLbl)}</span>
                                <h4 class="ci-evt-titulo">${esc(e.titulo)}</h4>
                                <div class="ci-evt-meta">
                                    <span><i class="fi fi-rr-building" aria-hidden="true"></i> ${esc(e.ies)}</span>
                                    <span><i class="fi fi-rr-calendar" aria-hidden="true"></i> ${esc(fmtIntervaloDatas(e.data_inicio, e.data_fim))}</span>
                                    <span><i class="fi fi-rr-users" aria-hidden="true"></i> ~${esc(num(e.publico_estimado).toLocaleString('pt-BR'))} participantes</span>
                                    ${intlLinha}
                                </div>
                            </div>
                            ${online}
                        </div>
                        ${idiomas ? `<div class="ci-evt-idiomas">${idiomas}</div>` : ''}
                        ${parceiros}
                    </div>
                `;
            })
            .join('');
    }

    /* ---------- Modal de detalhe da disciplina (somente leitura) ---------- */
    function campoDetalhe(rotulo, valor) {
        const v = texto(valor).trim();
        if (!v) return '';
        return `<div class="ci-form-grupo"><label>${esc(rotulo)}</label><div>${esc(v)}</div></div>`;
    }

    function abrirDetalheDisc(id) {
        const dlg = document.getElementById('ci-modal-detalhe');
        if (!dlg) return;
        const d = estado.disciplinas.find(x => x.id === id);
        if (!d) return;

        dlg.innerHTML = `
            <div class="ci-modal-head">
                <div>
                    <h2 id="ci-modal-detalhe-titulo">${esc(d.nome)}</h2>
                    <div class="sub">Dimensão 3 · Internacionalização do currículo</div>
                </div>
                <button type="button" class="ci-modal-close" data-close aria-label="Fechar"><i class="fi fi-rr-cross-small" aria-hidden="true"></i></button>
            </div>
            <div class="ci-modal-body">
                ${campoDetalhe('PPG', d.ppg)}
                ${campoDetalhe('IES', d.ies)}
                ${campoDetalhe('Idioma', IDIOMA_LABEL[d.idioma] || d.idioma)}
                ${campoDetalhe('Período letivo', fmtPeriodo(d.periodo))}
                ${campoDetalhe('Carga horária', num(d.carga_horaria) + 'h')}
                ${campoDetalhe('Discentes matriculados', num(d.discentes_matriculados))}
                ${campoDetalhe('Docente responsável', d.docente_responsavel)}
                ${campoDetalhe('Modalidade', MODALIDADE_LABEL[d.modalidade] || d.modalidade)}
                ${campoDetalhe('Ementa resumida', d.ementa_resumo)}
            </div>
            <div class="ci-modal-foot">
                <span class="obrig">Somente leitura</span>
                <div class="ci-modal-foot-btns">
                    <button type="button" class="ci-btn-cancela" data-close>Fechar</button>
                </div>
            </div>
        `;

        dlg.querySelectorAll('[data-close]').forEach(b => {
            b.addEventListener('click', () => dlg.close());
        });

        if (typeof dlg.showModal === 'function') dlg.showModal();
        else dlg.setAttribute('open', '');
    }

    /* ---------- Filtros ---------- */
    /** Repõe as opções mantendo a 1ª (o "Todos …" estático do HTML). */
    function popularSelect(id, valores, formatar) {
        const sel = document.getElementById(id);
        if (!sel) return;
        const primeira = sel.querySelector('option');
        const base = primeira ? primeira.outerHTML : '';
        sel.innerHTML = base + valores
            .map(v => `<option value="${esc(v)}">${esc(formatar ? formatar(v) : v)}</option>`)
            .join('');
        sel.value = '';
    }

    /**
     * IES da rede: o cadastro (`registro:'ies'`) é a lista canônica — é ele
     * que substitui o IES_POR_REDE do mock. A união com o que aparece nos
     * próprios lançamentos evita que um cadastro incompleto torne registros
     * impossíveis de filtrar.
     */
    function iesOpcoes(registros) {
        return uniao(estado.ies.map(i => i.sigla), distintos(registros, 'ies'));
    }

    /** PPGs do cadastro da IES (substitui PPGS_POR_IES), unidos aos observados. */
    function ppgsOpcoes(sigla) {
        const doCadastro = [];
        estado.ies.forEach(i => {
            if (sigla && texto(i.sigla).trim() !== sigla) return;
            lista(i.ppgs).forEach(p => doCadastro.push(p));
        });
        const base = sigla
            ? estado.disciplinas.filter(d => d.ies === sigla)
            : estado.disciplinas;
        return uniao(doCadastro, distintos(base, 'ppg'));
    }

    function popularSelectPPGs() {
        popularSelect('filtro-ppg-disc', ppgsOpcoes(estado.filtros.disc.ies));
        estado.filtros.disc.ppg = '';
    }

    function anosDosEventos() {
        const set = new Set();
        estado.eventos.forEach(e => {
            const ano = texto(e.data_inicio).trim().slice(0, 4);
            if (/^\d{4}$/.test(ano)) set.add(ano);
        });
        return Array.from(set).sort();
    }

    function popularFiltros() {
        popularSelect('filtro-ies-disc', iesOpcoes(estado.disciplinas));
        popularSelect('filtro-ies-cap',  iesOpcoes(estado.cursos));
        popularSelect('filtro-ies-evt',  iesOpcoes(estado.eventos));
        popularSelect('filtro-periodo-disc', distintos(estado.disciplinas, 'periodo').reverse(), fmtPeriodo);
        popularSelect('filtro-ano-evt', anosDosEventos());
        popularSelectPPGs();
        estado.filtros.disc.ies = '';
        estado.filtros.disc.periodo = '';
        estado.filtros.cap.ies = '';
        estado.filtros.evt.ies = '';
        estado.filtros.evt.ano = '';
    }

    /* ---------- Abas ---------- */
    function onTab(btn) {
        const tab = btn.dataset.tab;
        estado.aba = tab;
        document.querySelectorAll('.ci-tab').forEach(t => {
            const ativo = t === btn;
            t.classList.toggle('active', ativo);
            t.setAttribute('aria-selected', ativo ? 'true' : 'false');
        });
        document.querySelectorAll('.ci-panel').forEach(p => { p.hidden = true; });
        const painel = document.getElementById('panel-' + tab);
        if (painel) painel.hidden = false;
    }

    /* ---------- Render geral ---------- */
    function renderAll() {
        renderKpis();
        renderResumoMedia();
        renderDisciplinas();
        renderCursos();
        renderEventos();
    }

    /* ---------- Handlers ---------- */
    function bindFiltrosDisc() {
        const wire = (id, campo, extraCb) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('change', () => {
                estado.filtros.disc[campo] = el.value;
                if (extraCb) extraCb();
                renderResumoMedia();
                renderDisciplinas();
            });
        };
        wire('filtro-ies-disc',     'ies', () => popularSelectPPGs());
        wire('filtro-ppg-disc',     'ppg');
        wire('filtro-idioma-disc',  'idioma');
        wire('filtro-periodo-disc', 'periodo');
    }

    function bindFiltrosCap() {
        [['filtro-ies-cap', 'ies'], ['filtro-tipo-cap', 'tipo'], ['filtro-publico-cap', 'publico']]
            .forEach(([id, campo]) => {
                const el = document.getElementById(id);
                if (!el) return;
                el.addEventListener('change', () => {
                    estado.filtros.cap[campo] = el.value;
                    renderCursos();
                });
            });
    }

    function bindFiltrosEvt() {
        [['filtro-ies-evt', 'ies'], ['filtro-tipo-evt', 'tipo'], ['filtro-ano-evt', 'ano']]
            .forEach(([id, campo]) => {
                const el = document.getElementById(id);
                if (!el) return;
                el.addEventListener('change', () => {
                    estado.filtros.evt[campo] = el.value;
                    renderEventos();
                });
            });
    }

    function bind() {
        document.querySelectorAll('.ci-tab').forEach(btn => {
            btn.addEventListener('click', () => onTab(btn));
        });
        bindFiltrosDisc();
        bindFiltrosCap();
        bindFiltrosEvt();

        // Delegado: o <tbody> é reescrito a cada render.
        const tbody = document.getElementById('ci-disc-body');
        if (tbody) {
            tbody.addEventListener('click', ev => {
                const btn = ev.target.closest('[data-acao="ver-disc"]');
                if (btn) abrirDetalheDisc(btn.dataset.id);
            });
        }

        const dlg = document.getElementById('ci-modal-detalhe');
        if (dlg) {
            dlg.addEventListener('click', ev => { if (ev.target === dlg) dlg.close(); });
        }
    }

    /* ---------- Init ---------- */
    async function init() {
        bind();
        renderAll();

        const docs = lista(await carregar(COLECAO));
        estado.ies         = docs.filter(d => tipoRegistro(d) === 'ies');
        estado.disciplinas = docs.filter(d => tipoRegistro(d) === 'disciplina');
        estado.cursos      = docs.filter(d => tipoRegistro(d) === 'curso');
        estado.eventos     = docs.filter(d => tipoRegistro(d) === 'evento');
        estado.carregado = true;

        popularFiltros();
        renderAll();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
