/*
 * orcamento-painel.js — formulário de orçamento da rede na folha A4
 * (redes/cadastro.html?colecao=orcamento). O código do rateio veio de
 * controllers/configuracoes.js; aqui recebe os dados por parâmetro.
 */
(function () {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

    const estado = { dados: { orcamento: [], temas: [], termos: [] }, rede: null, salvou: '' };
    let aoFecharCtx = function () {};
    let aoSalvarCtx = async function () {};

    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    function suavidade() {
        return (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 'auto' : 'smooth';
    }
    function vigenciaEfetiva() {
        const manual = (estado.rede && estado.rede.vigencia) || {};
        const iso = (x) => {
            const m = /^(\d{4}-\d{2}-\d{2})/.exec(String(x || '').trim());
            return m ? m[1] : '';
        };
        const termo = (estado.dados.termos || [])
            .filter(t => t && (t.tipo === 'outorga_rede' || String(t.tipo || '').indexOf('adesao_coordenadora') === 0)
                && iso(t.vigencia_inicio || t.data_assinatura))
            .sort((a, b) => iso(a.vigencia_inicio || a.data_assinatura)
                .localeCompare(iso(b.vigencia_inicio || b.data_assinatura)))[0];
        if (termo) {
            return { inicio: iso(termo.vigencia_inicio) || iso(termo.data_assinatura), fim: iso(termo.vigencia_fim) || manual.fim || '' };
        }
        return { inicio: manual.inicio || '', fim: manual.fim || '' };
    }
    function fecharModalCadastro() { aoFecharCtx(); }
    async function recarregar() { await aoSalvarCtx(); }

    function fontesOrc() {
        return [
            { valor: 'capes', label: 'CAPES' },
            { valor: 'cnpq', label: 'CNPq' },
            { valor: 'fapeg', label: 'FAPEG' },
            { valor: 'fap', label: tr('Outra FAP estadual') },
            { valor: 'outra', label: tr('Outro') },
        ];
    }

    function rubricasOrc() {
        return [
            { valor: 'missoes_trabalho', label: tr('Missões de trabalho') },
            { valor: 'acoes_institucionais', label: tr('Ações institucionais') },
            { valor: 'manutencao_projetos', label: tr('Manutenção de projetos') },
            { valor: 'bolsas', label: tr('Bolsas') },
        ];
    }

    function exerciciosDaRede() {
        const v = vigenciaEfetiva();
        const ini = parseInt(String(v.inicio || '').slice(0, 4), 10);
        const fim = parseInt(String(v.fim || '').slice(0, 4), 10);
        if (ini && fim && fim >= ini && fim - ini < 12) {
            const anos = [];
            for (let a = ini; a <= fim; a++) anos.push(a);
            return anos;
        }

        const hoje = new Date().getFullYear();
        return [hoje, hoje + 1, hoje + 2, hoje + 3];
    }

    function opcoesOrcHTML(lista, vazio, escolhido) {
        return '<option value="">' + esc(vazio) + '</option>'
            + lista.map(function (o) {
                const v = typeof o === 'string' ? o : o.valor;
                const t = typeof o === 'string' ? o : o.label;
                return '<option value="' + esc(v) + '"'
                    + (escolhido && String(escolhido) === String(v) ? ' selected' : '')
                    + '>' + esc(t) + '</option>';
            }).join('');
    }

    function moeda(el) {
        return (el && window.CGT.moedaParaNumero(el.value)) || 0;
    }

    function linhaParaDotacao(d, env) {
        const tema = String(d.tema || '').trim();
        return {
            rede: window.CGT.REDE,

            exercicio: Number(d.ano) || env.exercicio,
            fonte: env.fonte,
            fonte_nome: env.fonte_nome,
            nivel: tema ? 'tema' : 'comite_gestor',
            escopo: 'tema',
            nome: tema || (estado.rede && estado.rede.sigla) || window.CGT.REDE,
            rubrica: String(d.rubrica || '').trim(),
            ies: '',
            tema: tema,
            aprovado: d.valor,
        };
    }

    function comEscolhido(lista, v) {
        const valores = lista.map(function (o) {
            return typeof o === 'string' ? o : o.valor;
        });
        return (v && valores.indexOf(v) < 0) ? lista.concat([v]) : lista;
    }

    function linhaOrcHTML(d) {
        d = d || {};
        const temas = comEscolhido((estado.dados.temas || [])
            .map(function (t) { return t.nome; }).filter(Boolean), d.tema);
        const anos = comEscolhido(exerciciosDaRede().map(String), d.ano);
        const valor = (d.valor != null && d.valor !== '')
            ? window.CGT.numeroParaMoeda(d.valor) : '';

        const travada = Number(d.executado) > 0;

        return '<tr class="cf-orc-linha"'
            + (d.id ? ' data-id="' + esc(d.id) + '"' : '')
            + (travada ? ' data-travada="1"' : '') + '>'
            + '<td><select class="cf-orc-tema" aria-label="' + esc(tr('Tema')) + '">'
              + opcoesOrcHTML(temas, tr('Selecione o tema…'), d.tema) + '</select></td>'
            + '<td><select class="cf-orc-ano" aria-label="' + esc(tr('Ano')) + '">'
              + opcoesOrcHTML(anos, tr('Selecione o ano…'), d.ano) + '</select></td>'
            + '<td><span class="fc-moeda">'
              + '<span class="fc-moeda-simbolo">R$</span>'
              + '<input type="text" inputmode="decimal"'
                + ' class="fc-moeda-campo cf-orc-valor" placeholder="0,00"'
                + ' value="' + esc(valor) + '"'
                + ' aria-label="' + esc(tr('Valor repassado')) + '"></span></td>'
            + '<td><select class="cf-orc-rubrica" aria-label="' + esc(tr('Rubrica')) + '">'
              + opcoesOrcHTML(rubricasOrc(), tr('Selecione a rubrica…'), d.rubrica) + '</select></td>'
            + '<td>' + (travada
                ? '<span class="cf-orc-travada" title="' + esc(tr('Já tem gasto lançado — altere na tela de Orçamento')) + '">'
                  + '<i class="fi fi-rr-lock" aria-hidden="true"></i></span>'
                : '<button type="button" class="cf-orc-x" data-orc-tirar'
                  + ' aria-label="' + esc(tr('Tirar esta linha')) + '">'
                  + '<i class="fi fi-rr-cross-small" aria-hidden="true"></i>'
                  + '</button>') + '</td>'
            + '</tr>';
    }

    function resolverFonteSelect(fonte, fonteNome) {
        const f = String(fonte || '').toLowerCase().trim();
        const fn = String(fonteNome || '').toUpperCase().trim();
        if (!f || f === 'capes') return 'capes';
        if (f === 'cnpq' || fn === 'CNPQ') return 'cnpq';
        if (f === 'fapeg' || (f === 'fap' && fn === 'FAPEG')) return 'fapeg';
        if (f === 'fap') return 'fap';
        if (f === 'outra' || f === 'outro') return 'outra';
        return 'outra';
    }

    function extrairFonteEnvelope(env) {
        const select = env.querySelector('.cf-orc-fonte');
        const inputNome = env.querySelector('.cf-orc-fonte-nome');
        const valSelect = select ? select.value : 'capes';
        const textoNome = inputNome ? inputNome.value.trim() : '';

        if (valSelect === 'capes') {
            return { fonte: 'capes', fonte_nome: '' };
        }
        if (valSelect === 'cnpq') {
            return { fonte: 'cnpq', fonte_nome: 'CNPq' };
        }
        if (valSelect === 'fapeg') {
            return { fonte: 'fap', fonte_nome: 'FAPEG' };
        }
        if (valSelect === 'fap') {
            return { fonte: 'fap', fonte_nome: textoNome };
        }
        if (valSelect === 'outra') {
            return { fonte: 'outra', fonte_nome: textoNome };
        }
        return { fonte: valSelect || 'capes', fonte_nome: textoNome };
    }

    // ── Orçamento em formato A4 (nov/2026) ───────────────────────────────────
    // Rateio agrupado por exercício e rubrica. Cada linha editável continua sendo
    // um tr.cf-orc-linha com .cf-orc-tema/.cf-orc-ano/.cf-orc-valor/.cf-orc-rubrica,
    // então a gravação (dotacoesDoEnvelope/envelopePayloadDoForm) não muda.
    // Linhas de IES (escopo 'ies') aparecem fixas: entram na soma e não são apagadas.
    function rotuloRubricaOrc(rub) {
        const mapa = {
            missoes_trabalho: tr('Missões de trabalho'),
            acoes_institucionais: tr('Ações institucionais'),
            manutencao_projetos: tr('Manutenção de projetos'),
            bolsas: tr('Bolsas'),
            bolsas_mobilidade: tr('Bolsas de mobilidade'),
            '': tr('Sem rubrica'),
        };
        return Object.prototype.hasOwnProperty.call(mapa, rub) ? mapa[rub] : rub;
    }
    const ORDEM_RUBRICA_ORC = ['acoes_institucionais', 'bolsas', 'bolsas_mobilidade', 'manutencao_projetos', 'missoes_trabalho', ''];

    function linhaOrcA4HTML(d, idx) {
        d = d || {};
        const temas = comEscolhido((estado.dados.temas || [])
            .map(function (t) { return t.nome; }).filter(Boolean), d.tema);
        const valor = (d.valor != null && d.valor !== '') ? window.CGT.numeroParaMoeda(d.valor) : '';
        const travada = Number(d.executado) > 0;
        return '<tr class="cf-orc-linha"'
            + (d.id ? ' data-id="' + esc(d.id) + '"' : '')
            + (idx != null ? ' data-idx="' + idx + '"' : '')
            + (travada ? ' data-travada="1"' : '') + '>'
            + '<td class="cf-orc-c-dot"><span class="gv-dot gv-dot--aviso cf-orc-dup-dot" aria-hidden="true"></span></td>'
            + '<td><select class="cf-orc-tema" aria-label="' + esc(tr('Destino')) + '">'
              + opcoesOrcHTML(temas, tr('Selecione o tema…'), d.tema) + '</select>'
              + '<input type="hidden" class="cf-orc-ano" value="' + esc(d.ano || '') + '">'
              + '<input type="hidden" class="cf-orc-rubrica" value="' + esc(d.rubrica || '') + '"></td>'
            + '<td class="cf-orc-c-valor"><span class="fc-moeda"><span class="fc-moeda-simbolo">R$</span>'
              + '<input type="text" inputmode="decimal" class="fc-moeda-campo cf-orc-valor" placeholder="0,00"'
              + ' value="' + esc(valor) + '" aria-label="' + esc(tr('Valor')) + '"></span></td>'
            + '<td class="cf-orc-c-x">' + (travada
                ? '<span class="cf-orc-travada" title="' + esc(tr('Já tem gasto lançado — altere na tela de Orçamento')) + '"><i class="fi fi-rr-lock" aria-hidden="true"></i></span>'
                : '<button type="button" class="cf-orc-x" data-orc-tirar aria-label="' + esc(tr('Tirar esta linha')) + '">✕</button>') + '</td>'
            + '</tr>';
    }

    function linhaFixaA4HTML(f) {
        return '<tr class="cf-orc-fixa" data-id="' + esc(f.id) + '" data-valor="' + Number(f.valor || 0) + '"'
            + ' data-ano="' + esc(f.ano || '') + '" data-rubrica="' + esc(f.rubrica || '') + '" data-destino="ies:' + esc(f.ies) + '">'
            + '<td class="cf-orc-c-dot"><span class="gv-dot gv-dot--aviso cf-orc-dup-dot" aria-hidden="true"></span></td>'
            + '<td><span class="cf-orc-fixa-dest">' + esc(f.ies) + ' <span>(IES)</span></span></td>'
            + '<td class="cf-orc-c-valor"><span class="cf-orc-fixa-valor">' + esc(window.CGT.numeroParaMoeda(f.valor)) + '</span></td>'
            + '<td class="cf-orc-c-x"><span class="cf-orc-travada" title="' + esc(tr('Linha de IES: altere na tela de Orçamento')) + '"><i class="fi fi-rr-lock" aria-hidden="true"></i></span></td>'
            + '</tr>';
    }

    function blocoRubricaA4HTML(ano, rub, linhas, fixas) {
        const n = linhas.length + fixas.length;
        return '<details class="cf-orc-rub" data-rubrica="' + esc(rub) + '"' + (n ? '' : '') + '>'
            + '<summary><span class="cf-orc-car" aria-hidden="true"></span>'
              + '<span class="cf-orc-rub-nome">' + esc(rotuloRubricaOrc(rub)) + '</span>'
              + '<span class="cf-orc-n" data-orc-n></span><span class="cf-orc-sub" data-orc-sub></span></summary>'
            + '<div class="cf-orc-rub-corpo">'
              + '<table class="cf-orc-tab"><thead><tr><th class="cf-orc-c-dot"></th><th>' + esc(tr('Destino · tema ou IES')) + '</th><th class="cf-orc-c-valor">' + esc(tr('Valor')) + '</th><th class="cf-orc-c-x"></th></tr></thead>'
              + '<tbody>' + fixas.map(linhaFixaA4HTML).join('') + linhas.map(function (l) { return linhaOrcA4HTML(l, l._idx); }).join('') + '</tbody></table>'
              + (rub ? '<button type="button" class="cf-orc-mais" data-orc-linha data-ano="' + esc(ano) + '" data-rubrica="' + esc(rub) + '">' + esc(tr('+ Acrescentar linha')) + '</button>' : '')
            + '</div></details>';
    }

    function blocoAnoA4HTML(ano, linhas, fixas, aberto) {
        // Grupos vazios só para as rubricas que o backend aceita (edital 13/2025);
        // as demais aparecem quando já têm linhas.
        const ACEITAS = ['bolsas', 'manutencao_projetos', 'missoes_trabalho'];
        const temLinha = function (r) {
            return linhas.concat(fixas).some(function (l) { return String(l.rubrica || '') === r; });
        };
        const rubs = ORDEM_RUBRICA_ORC.filter(function (r) {
            return r === '' ? linhas.some(function (l) { return !l.rubrica; }) : (ACEITAS.indexOf(r) >= 0 || temLinha(r));
        });
        // rubricas fora da lista (ex.: valores antigos) entram também
        linhas.concat(fixas).forEach(function (l) { if (l.rubrica && rubs.indexOf(l.rubrica) < 0) rubs.push(l.rubrica); });
        return '<details class="cf-orc-ano-bloco" data-ano="' + esc(ano) + '"' + (aberto ? ' open' : '') + '>'
            + '<summary><span class="cf-orc-car" aria-hidden="true"></span><b>' + esc(ano || tr('Sem exercício')) + '</b>'
              + '<span class="cf-orc-n" data-orc-n></span><span class="cf-orc-sub" data-orc-sub></span></summary>'
            + rubs.map(function (r) {
                return blocoRubricaA4HTML(ano, r,
                    linhas.filter(function (l) { return String(l.rubrica || '') === r; }),
                    fixas.filter(function (f) { return String(f.rubrica || '') === r; }));
            }).join('')
            + '<p class="cf-orc-dup-aviso" hidden><span class="gv-dot gv-dot--aviso" aria-hidden="true"></span>'
              + '<span data-orc-dup-txt></span> <button type="button" class="cf-orc-link" data-orc-dedup>' + esc(tr('Manter uma e remover as outras')) + '</button></p>'
            + '</details>';
    }

    function rateioA4HTML(dados) {
        const linhas = (dados.linhas || []).map(function (l, i) { return Object.assign({}, l, { _idx: i }); });
        const fixas = dados.fixas || [];
        const anosSet = new Set(linhas.concat(fixas).map(function (l) { return String(l.ano || ''); }).filter(Boolean));
        if (!anosSet.size) {
            const ex = exerciciosDaRede();
            if (ex.length) anosSet.add(String(ex[0]));
        }
        const anos = Array.from(anosSet).sort();
        const semAno = linhas.filter(function (l) { return !l.ano; });
        return '<div class="cf-orc-anos">'
            + anos.map(function (a, i) {
                return blocoAnoA4HTML(a,
                    linhas.filter(function (l) { return String(l.ano || '') === a; }),
                    fixas.filter(function (f) { return String(f.ano || '') === a; }), i === 0);
            }).join('')
            + (semAno.length ? blocoAnoA4HTML('', semAno, [], true) : '')
            + '</div>'
            + '<button type="button" class="cf-orc-link cf-orc-mais-ano" data-orc-ano>' + esc(tr('+ Acrescentar exercício')) + '</button>';
    }

    // Subtotais, contagens, repetidas e o resumo do rodapé.
    function atualizarRateioA4(form) {
        if (!form) return;
        const fmt = window.CGT.fmtMoeda;
        const valorDe = function (tr) {
            return tr.classList.contains('cf-orc-fixa') ? Number(tr.dataset.valor || 0) : moeda(tr.querySelector('.cf-orc-valor'));
        };
        const destinoDe = function (tr) {
            if (tr.classList.contains('cf-orc-fixa')) return tr.dataset.destino;
            const s = tr.querySelector('.cf-orc-tema');
            return 'tema:' + (s ? s.value : '');
        };
        let distrib = 0;
        const porAno = [];
        form.querySelectorAll('.cf-orc-ano-bloco').forEach(function (ab) {
            let somaAno = 0, nAno = 0, dups = 0, dupValor = 0;
            const vistos = {};
            const nomesDup = {};
            ab.querySelectorAll('.cf-orc-rub').forEach(function (rb) {
                let s = 0, n = 0;
                rb.querySelectorAll('tbody tr').forEach(function (tr) {
                    const v = valorDe(tr);
                    tr.classList.remove('is-dup');
                    if (!v) return;
                    s += v; n++;
                    const k = rb.dataset.rubrica + '|' + destinoDe(tr) + '|' + v.toFixed(2);
                    if (vistos[k]) {
                        tr.classList.add('is-dup'); dups++; dupValor += v;
                        const nome = destinoDe(tr).replace(/^(tema|ies):/, '');
                        nomesDup[nome] = (nomesDup[nome] || 1) + 1;
                    } else vistos[k] = true;
                });
                const nEl = rb.querySelector('[data-orc-n]');
                const sEl = rb.querySelector('[data-orc-sub]');
                if (nEl) nEl.textContent = n === 1 ? tr('%{n} linha', { n: n }) : tr('%{n} linhas', { n: n });
                if (sEl) sEl.textContent = n ? fmt(s) : '—';
                somaAno += s; nAno += n;
            });
            const nEl = ab.querySelector(':scope > summary [data-orc-n]');
            const sEl = ab.querySelector(':scope > summary [data-orc-sub]');
            if (nEl) nEl.innerHTML = (dups ? '<span class="gv-dot gv-dot--aviso" aria-hidden="true"></span> ' + esc(dups === 1 ? tr('%{n} linha repetida', { n: dups }) : tr('%{n} linhas repetidas', { n: dups })) + ' · ' : '')
                + esc(nAno === 1 ? tr('%{n} linha', { n: nAno }) : tr('%{n} linhas', { n: nAno }));
            if (sEl) sEl.textContent = fmt(somaAno);
            const av = ab.querySelector('.cf-orc-dup-aviso');
            if (av) {
                av.hidden = !dups;
                const t = av.querySelector('[data-orc-dup-txt]');
                if (t) t.textContent = Object.keys(nomesDup).map(function (k) { return tr('%{nome} aparece %{n} vezes com o mesmo valor', { nome: k, n: nomesDup[k] }); }).join('; ') + '.';
            }
            distrib += somaAno;
            if (ab.dataset.ano) porAno.push({ ano: ab.dataset.ano, v: somaAno, dupValor: dupValor });
        });
        const res = form.querySelector('.cf-orc-resumo');
        if (!res) return;
        const total = moeda(form.querySelector('.cf-orc-total'));
        const dupTot = porAno.reduce(function (a, b) { return a + b.dupValor; }, 0);
        const dif = total - distrib;
        const tons = ['#1a1a1a', '#3f3f3d', '#6b6b68', '#9a9a96', '#b8b8b3', '#d6d6d2'];
        res.innerHTML = '<div class="cf-orc-res-l1"><span>' + tr('Distribuído <strong>%{distrib}</strong> de %{total}', { distrib: esc(fmt(distrib)), total: esc(fmt(total)) })
            + (Math.abs(dif) > 0.004 ? (dif > 0 ? ' · ' + esc(tr('faltam %{valor}', { valor: fmt(dif) })) : ' · ' + esc(tr('passa em %{valor}', { valor: fmt(-dif) }))) : '') + '</span>'
            + (dupTot ? '<span class="cf-orc-res-dup"><span class="gv-dot gv-dot--aviso" aria-hidden="true"></span>' + esc(tr('linhas repetidas somam %{valor}', { valor: fmt(dupTot) })) + '</span>' : '')
            + '</div>'
            + (porAno.length ? '<div class="cf-orc-res-barra">' + porAno.map(function (a, i) {
                return '<span data-style-flex="' + Math.max(a.v, 0.0001) + '" data-style-bg="' + tons[i % tons.length] + '" title="' + esc(a.ano + ' · ' + fmt(a.v)) + '"></span>';
            }).join('') + '</div><div class="cf-orc-res-anos">' + porAno.map(function (a) {
                return '<span>' + esc(a.ano) + ' · ' + esc(tr('%{valor} mi', { valor: (a.v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) })) + '</span>';
            }).join('') + '</div>' : '');
    }

    function envelopeOrcHTML(primeiro, dados) {
        dados = dados || {};
        const anos = comEscolhido(exerciciosDaRede().map(String),
                                  dados.exercicio && String(dados.exercicio));
        const linhas = dados.linhas || [];
        const total = (dados.total != null && dados.total !== '')
            ? window.CGT.numeroParaMoeda(dados.total) : '';
        const ex = dados.exercicio ? String(dados.exercicio) : (anos[0] || '');

        const fonteSelect = resolverFonteSelect(dados.fonte, dados.fonte_nome);
        const exibirNome = (fonteSelect === 'outra' || fonteSelect === 'fap');
        let valorNome = '';
        if (fonteSelect === 'fap') {
            valorNome = (dados.fonte_nome && String(dados.fonte_nome).toUpperCase().trim() !== 'FAPEG')
                ? dados.fonte_nome : '';
        } else if (fonteSelect === 'outra') {
            valorNome = dados.fonte_nome || (dados.fonte && dados.fonte !== 'outra' ? dados.fonte : '');
        }
        const placeholderNome = fonteSelect === 'fap' ? tr('Ex.: FAPESP, FAPEMIG…') : tr('Digite o nome da agência');

        const opcoesFonte = fontesOrc().map(function (f) {
            return '<option value="' + esc(f.valor) + '"'
                + (f.valor === fonteSelect ? ' selected' : '')
                + '>' + esc(f.label) + '</option>';
        }).join('');

        return '<fieldset class="cf-orc-env">'
            + '<div class="cf-orc-cab">'
              + '<label class="cf-orc-label-total">' + esc(tr('Valor total aprovado')) + '<span class="mb-req">*</span>'
                + '<span class="fc-moeda">'
                + '<span class="fc-moeda-simbolo">R$</span>'
                + '<input type="text" inputmode="decimal"'
                  + ' class="fc-moeda-campo cf-orc-total" placeholder="0,00"'
                  + ' value="' + esc(total) + '" required>'
                + '</span></label>'
              + '<label class="cf-orc-label-fonte">' + esc(tr('Agência financiadora')) + '<span class="mb-req">*</span>'
                + '<select class="cf-orc-fonte">'
                  + opcoesFonte
                + '</select>'
              + '</label>'
              + '<label class="cf-orc-label-fonte-nome' + (exibirNome ? '' : ' is-hidden') + '">' + esc(tr('Nome da agência')) + '<span class="mb-req">*</span>'
                + '<input type="text" class="cf-orc-fonte-nome"'
                  + ' placeholder="' + esc(placeholderNome) + '"'
                  + ' value="' + esc(valorNome) + '">'
              + '</label>'
              + '<input type="hidden" class="cf-orc-exercicio" value="' + esc(ex) + '">'
            + '</div>'
            + '<div class="cf-orc-rateio">'
              + '<div class="cf-orc-rateio-cab"><h2>' + esc(tr('Rateio por exercício')) + '</h2><span class="cf-orc-n" data-orc-total-linhas></span></div>'
              + rateioA4HTML(dados)
            + '</div>'
            + '</fieldset>';
    }

    function envelopesDoBanco() {
        const todos = estado.dados.orcamento || [];

        // New-format envelopes (created via POST /api/rede/{id}/orcamentos)
        const novos = todos
            .filter(function (l) { return l.envelope === true; })
            .map(function (l) {
                return {
                    id: l.id,
                    _novoFormato: true,
                    fonte: l.fonte || 'capes',
                    fonte_nome: l.fonte_nome || '',
                    agenciaFinanciadora: l.agenciaFinanciadora || '',
                    total: Number(l.valorTotalAprovado || l.aprovado) || 0,
                    exercicio: l.exercicio || null,
                    vigenciaInicio: l.vigenciaInicio || null,
                    vigenciaFim: l.vigenciaFim || null,
                    linhas: (l.linhas || []).map(function (lr) {
                        return {
                            id: l.id,
                            valor: lr.valor,
                            ano: lr.ano && String(lr.ano),
                            tema: lr.tema || '',
                            rubrica: lr.rubrica || '',
                            executado: 0,
                        };
                    }),
                    ids: [l.id],
                };
            });

        // Old-format flat records (legacy, grouped by fonte+fonte_nome)
        const grupos = new Map();
        todos.filter(function (l) { return !l.envelope; }).forEach(function (l) {
            const fonte = String(l.fonte || 'capes');
            const nome = String(l.fonte_nome || '');
            const ch = fonte + '\u0000' + nome;
            if (!grupos.has(ch)) {
                grupos.set(ch, { fonte: fonte, fonte_nome: nome, total: 0,
                                 exercicio: null, linhas: [], fixas: [], ids: [] });
            }
            const g = grupos.get(ch);
            g.total += Number(l.aprovado) || 0;
            g.ids.push(l.id);
            if (l.escopo !== 'ies' && (l.tema || l.rubrica)) {
                g.linhas.push({
                    id: l.id, valor: l.aprovado, ano: l.exercicio && String(l.exercicio),
                    tema: l.tema || (l.escopo === 'tema' ? l.nome : ''),
                    rubrica: l.rubrica || '', executado: l.executado,
                });
            } else if (l.escopo === 'ies' && l.rubrica) {
                g.fixas.push({
                    id: l.id, valor: l.aprovado, ano: l.exercicio && String(l.exercicio),
                    ies: l.ies || l.instituicao_id || l.nome || '', rubrica: l.rubrica,
                });
            } else if (!g.exercicio) {
                g.exercicio = l.exercicio;
            }
        });

        const velhos = Array.from(grupos.values());
        return novos.concat(velhos).sort(function (a, b) {
            return (a.fonte === 'capes' ? 0 : 1) - (b.fonte === 'capes' ? 0 : 1);
        });
    }

    function formatarCampoMoeda(el) {
        if (!el || !el.classList || !el.classList.contains('fc-moeda-campo')) return;
        const val = el.value;
        if (!val) {
            el.value = '';
            return;
        }
        const limpo = val.replace(/\D/g, '').slice(0, 14);
        if (!limpo || Number(limpo) === 0) {
            el.value = '';
            return;
        }
        const num = Number(limpo) / 100;
        const formatado = num.toLocaleString('pt-BR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
        if (el.value !== formatado) {
            el.value = formatado;
            try {
                el.setSelectionRange(formatado.length, formatado.length);
            } catch (_) {}
        }
    }

    function conferirEnvelope(env) {
        const total = moeda(env.querySelector('.cf-orc-total'));
        let soma = 0;
        let linhasComValor = 0;
        env.querySelectorAll('.cf-orc-valor').forEach(function (i) {
            const v = moeda(i);
            soma += v;
            if (v > 0) linhasComValor++;
        });
        env.querySelectorAll('.cf-orc-fixa').forEach(function (tr) { soma += Number(tr.dataset.valor || 0); linhasComValor++; });
        const tl = env.querySelector('[data-orc-total-linhas]');
        if (tl) tl.textContent = linhasComValor === 1 ? tr('%{n} linha', { n: linhasComValor }) : tr('%{n} linhas', { n: linhasComValor });
        atualizarRateioA4(env.closest('form'));
        const resto = total - soma;
        const faixa = env.querySelector('.cf-orc-confere');
        const badge = env.querySelector('.cf-orc-detalhes-badge');
        const fmt = window.CGT.fmtMoeda;

        if (badge) {
            badge.textContent = linhasComValor ? (linhasComValor === 1 ? tr('%{n} linha', { n: linhasComValor }) : tr('%{n} linhas', { n: linhasComValor })) : '';
            badge.style.display = linhasComValor ? '' : 'none';
        }

        if (!faixa) return;
        if (!total && !soma) {
            faixa.textContent = '';
            faixa.className = 'cf-orc-confere';
            return;
        }
        if (resto < -0.004) {
            faixa.className = 'cf-orc-confere cf-orc-passou';
            faixa.textContent = tr('A distribuição passa do total em %{valor}. Dá para salvar assim — confira o total.', { valor: fmt(-resto) });
            return;
        }
        faixa.className = 'cf-orc-confere';
        faixa.textContent = resto > 0.004
            ? tr('Distribuído %{soma} · sem destino %{resto}, que fica como envelope da rede.', { soma: fmt(soma), resto: fmt(resto) })
            : tr('Distribuído %{soma} · tudo com destino.', { soma: fmt(soma) });
    }

    function dotacoesDoEnvelope(env) {
        const fInfo = extrairFonteEnvelope(env);
        const dados = {
            exercicio: Number(env.querySelector('.cf-orc-exercicio').value) || 0,
            fonte: fInfo.fonte,
            fonte_nome: fInfo.fonte_nome,
        };

        const fora = [];
        let soma = 0;
        env.querySelectorAll('.cf-orc-linha').forEach(function (tr) {
            const valor = moeda(tr.querySelector('.cf-orc-valor'));
            if (!valor) return;
            soma += valor;
            const anoEl = tr.querySelector('.cf-orc-ano');
            const temaEl = tr.querySelector('.cf-orc-tema');
            const rubEl = tr.querySelector('.cf-orc-rubrica');
            fora.push({
                de: tr.dataset.id || null,
                d: linhaParaDotacao({
                    valor: valor,
                    ano: anoEl ? anoEl.value : '',
                    tema: temaEl ? temaEl.value : '',
                    rubrica: rubEl ? rubEl.value : '',
                }, dados),
            });
        });

        env.querySelectorAll('.cf-orc-fixa').forEach(function (tr) { soma += Number(tr.dataset.valor || 0); });
        const resto = moeda(env.querySelector('.cf-orc-total')) - soma;
        if (resto > 0.004) {
            fora.push({ de: null, d: linhaParaDotacao({ valor: resto }, dados) });
        }
        return fora;
    }

    function pedacoDeId(v) {
        return String(v == null ? '' : v)
            .normalize('NFD').replace(/[̀-ͯ]/g, '')
            .toLowerCase().replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '').slice(0, 40);
    }

    function idSemRubrica(d) {
        const fonteId = d.fonte_nome ? (d.fonte + '-' + pedacoDeId(d.fonte_nome)) : pedacoDeId(d.fonte);
        return [d.exercicio, fonteId, 'sem-rubrica',
                pedacoDeId(d.escopo), pedacoDeId(d.nome)]
            .concat(d.ies && d.ies !== d.nome ? [pedacoDeId(d.ies)] : [])
            .join('__');
    }

    async function gravarDotacao(d, novoRegistro) {
        if (!d.rubrica) {
            const dados = {};
            Object.keys(d).forEach(function (k) {
                if (k !== 'rede' && k !== 'rubrica' && d[k] !== '') dados[k] = d[k];
            });
            const id = novoRegistro ? null : idSemRubrica(d);
            await window.CGT_FORM.gravar('orcamento', dados, id);
            return { id: id };
        }
        const r = await window.CGT_CALL.registrarOrcamento(d);
        return r.ok ? { id: r.dados && r.dados.orcamento_id } : { erro: r.erro };
    }

    function agenciaDaFonte(fonte, fonteNome) {
        if (fonte === 'capes') return 'CAPES';
        if (fonte === 'cnpq') return 'CNPq';
        if (fonte === 'fap' || fonte === 'fapeg') return fonteNome || 'FAP';
        return fonteNome || fonte || 'Outra';
    }

    async function gravarEnvelopeAPI(payload, envelopeId) {
        const token = localStorage.getItem('cgt_token');
        const headers = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = 'Bearer ' + token;
        const url = envelopeId
            ? '/api/rede/' + window.CGT.REDE + '/orcamentos/' + envelopeId
            : '/api/rede/' + window.CGT.REDE + '/orcamentos';
        const resp = await fetch(url, {
            method: envelopeId ? 'PUT' : 'POST',
            headers: headers,
            body: JSON.stringify(payload),
        });
        if (!resp.ok) {
            const err = await resp.json().catch(function () { return {}; });
            return { erro: (err.detail && (typeof err.detail === 'string' ? err.detail : JSON.stringify(err.detail))) || tr('Erro ao salvar') };
        }
        const dados = await resp.json().catch(function () { return {}; });
        return { id: dados.id };
    }

    function envelopePayloadDoForm(env) {
        const fInfo = extrairFonteEnvelope(env);
        const totalValor = moeda(env.querySelector('.cf-orc-total'));
        const agencia = agenciaDaFonte(fInfo.fonte, fInfo.fonte_nome);
        const linhasPayload = [];
        env.querySelectorAll('.cf-orc-linha').forEach(function (tr) {
            const valor = moeda(tr.querySelector('.cf-orc-valor'));
            if (!valor) return;
            const anoEl = tr.querySelector('.cf-orc-ano');
            const temaEl = tr.querySelector('.cf-orc-tema');
            const rubEl = tr.querySelector('.cf-orc-rubrica');
            linhasPayload.push({
                tema: temaEl ? (temaEl.value.trim() || null) : null,
                rubrica: rubEl ? (rubEl.value.trim() || null) : null,
                ano: anoEl ? (Number(anoEl.value) || null) : null,
                valor: valor,
            });
        });
        return {
            agenciaFinanciadora: agencia,
            valorTotalAprovado: totalValor,
            vigenciaInicio: null,
            vigenciaFim: null,
            linhas: linhasPayload,
        };
    }

    async function apagarDotacoes(ids) {
        const porId = {};
        (estado.dados.orcamento || []).forEach(function (l) { porId[l.id] = l; });

        const poupadas = [];
        const alvo = [];
        ids.forEach(function (id) {
            const l = porId[id];
            if (l && Number(l.executado) > 0) poupadas.push(l);
            else alvo.push(id);
        });
        if (!alvo.length) return poupadas;

        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
        const token = localStorage.getItem('cgt_token');
        for (const id of alvo) {
            await fetch(`/api/orcamento/${encodeURIComponent(rede)}/${encodeURIComponent(id)}`, {
                method: 'DELETE',
                headers: token ? { 'Authorization': `Bearer ${token}` } : {},
            }).catch(e => console.warn('[configuracoes] falha ao deletar linha orcamento:', e));
        }
        return poupadas;
    }

    function adicionarEnvelopeOrcamento(container) {
        if (!container) return null;
        const temp = document.createElement('div');
        temp.innerHTML = envelopeOrcHTML(false, null, true);
        const novoEl = temp.firstElementChild;
        container.appendChild(novoEl);
        conferirEnvelope(novoEl);
        novoEl.scrollIntoView({ block: 'nearest', behavior: suavidade() });
        const campoTotal = novoEl.querySelector('.cf-orc-total');
        if (campoTotal) campoTotal.focus();
        return novoEl;
    }

    function montarPainelOrcamento(painel, opcoes) {
        opcoes = opcoes || {};
        const modo = opcoes.modo || 'novo';
        const envelopeEditar = opcoes.envelope || null;

        const idsAbertos = new Set();
        if (modo === 'edicao' && envelopeEditar && envelopeEditar.ids) {
            envelopeEditar.ids.forEach(function (id) { idsAbertos.add(id); });
        }

        const corpo = (modo === 'edicao' && envelopeEditar)
            ? envelopeOrcHTML(true, envelopeEditar)
            : envelopeOrcHTML(true, null);

        painel.innerHTML = ''
            + '<form class="mb-form cf-orc">'
              + '<div class="cf-orc-envelopes">' + corpo + '</div>'
              + '<div class="mb-acoes cf-orc-rodape">'
                + '<div class="cf-orc-rodape-in">'
                  + '<div class="cf-orc-resumo" aria-live="polite"></div>'
                  + '<span class="mb-status" role="status" aria-live="polite"></span>'
                  + '<button type="button" class="mb-btn mb-btn-secundario" data-orc-fechar>' + esc(tr('Cancelar')) + '</button>'
                  + '<button type="submit" class="mb-btn mb-btn-primario">'
                    + esc(modo === 'edicao' ? tr('Salvar alterações') : tr('Salvar orçamento'))
                    + '</button>'
                + '</div>'
              + '</div>'
            + '</form>';

        const form = painel.querySelector('form');
        const status = form.querySelector('.mb-status');

        form.querySelectorAll('.cf-orc-env').forEach(conferirEnvelope);

        form.addEventListener('input', function (ev) {
            if (ev.target && ev.target.classList && ev.target.classList.contains('fc-moeda-campo')) {
                formatarCampoMoeda(ev.target);
            }
            const env = ev.target.closest('.cf-orc-env');
            if (env) conferirEnvelope(env);
        });

        form.addEventListener('paste', function (ev) {
            const el = ev.target;
            if (!el || !el.classList || !el.classList.contains('fc-moeda-campo')) return;
            const texto = (ev.clipboardData || window.clipboardData).getData('text');
            if (texto && /^\d+$/.test(texto.trim())) {
                ev.preventDefault();
                const n = parseInt(texto.trim(), 10);
                el.value = n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                el.dispatchEvent(new Event('input', { bubbles: true }));
            }
        }, true);

        form.addEventListener('blur', function (ev) {
            const el = ev.target;
            if (!el.classList || !el.classList.contains('fc-moeda-campo')) return;
            if (!String(el.value || '').trim()) return;
            const n = window.CGT.moedaParaNumero(el.value);
            if (n !== null) el.value = window.CGT.numeroParaMoeda(n);
        }, true);

        form.addEventListener('click', function (ev) {
            const fechar = ev.target.closest('[data-orc-fechar]');
            if (fechar) {
                ev.preventDefault();
                fecharModalCadastro('orcamento');
                return;
            }
            const tirar = ev.target.closest('[data-orc-tirar]');
            if (tirar) {
                const env = tirar.closest('.cf-orc-env');
                tirar.closest('tr').remove();
                conferirEnvelope(env);
                return;
            }
            const maisLinha = ev.target.closest('[data-orc-linha]');
            if (maisLinha) {
                const env = maisLinha.closest('.cf-orc-env');
                const alvo = maisLinha.closest('.cf-orc-rub').querySelector('tbody');
                alvo.insertAdjacentHTML('beforeend', linhaOrcA4HTML({
                    ano: maisLinha.dataset.ano, rubrica: maisLinha.dataset.rubrica,
                }));
                const campo = alvo.lastElementChild.querySelector('select');
                if (campo) campo.focus();
                conferirEnvelope(env);
                return;
            }
            const dedup = ev.target.closest('[data-orc-dedup]');
            if (dedup) {
                const bloco = dedup.closest('.cf-orc-ano-bloco');
                bloco.querySelectorAll('tr.cf-orc-linha.is-dup:not([data-travada])').forEach(function (tr) { tr.remove(); });
                conferirEnvelope(dedup.closest('.cf-orc-env'));
                return;
            }
            const maisAno = ev.target.closest('[data-orc-ano]');
            if (maisAno) {
                const env = maisAno.closest('.cf-orc-env');
                const cont = env.querySelector('.cf-orc-anos');
                const tem = Array.from(cont.querySelectorAll('.cf-orc-ano-bloco'))
                    .map(function (b) { return Number(b.dataset.ano) || 0; });
                const livres = exerciciosDaRede().filter(function (a) { return tem.indexOf(a) < 0; });
                const prox = livres.length ? livres[0] : (Math.max.apply(null, tem.concat([new Date().getFullYear() - 1])) + 1);
                cont.querySelectorAll('.cf-orc-ano-bloco[open]').forEach(function (b) { b.open = false; });
                cont.insertAdjacentHTML('beforeend', blocoAnoA4HTML(String(prox), [], [], true));
                conferirEnvelope(env);
                const novo = cont.lastElementChild;
                if (novo) novo.scrollIntoView({ block: 'start', behavior: suavidade() });
                return;
            }
        });

        form.addEventListener('change', function (ev) {
            if (ev.target && ev.target.classList && ev.target.classList.contains('cf-orc-fonte')) {
                const select = ev.target;
                const env = select.closest('.cf-orc-env');
                if (!env) return;
                const wrapNome = env.querySelector('.cf-orc-label-fonte-nome');
                const inputNome = env.querySelector('.cf-orc-fonte-nome');
                if (!wrapNome || !inputNome) return;

                const val = select.value;
                if (val === 'outra') {
                    wrapNome.classList.remove('is-hidden');
                    inputNome.placeholder = tr('Digite o nome da agência');
                    inputNome.focus();
                } else if (val === 'fap') {
                    wrapNome.classList.remove('is-hidden');
                    inputNome.placeholder = tr('Ex.: FAPESP, FAPEMIG…');
                    inputNome.focus();
                } else {
                    wrapNome.classList.add('is-hidden');
                    inputNome.value = '';
                }
            }
        });

        let salvando = false;

        form.addEventListener('submit', async function (ev) {
            ev.preventDefault();
            if (salvando) return;

            const semNomeAgencia = [].slice.call(form.querySelectorAll('.cf-orc-env'))
                .find(function (env) {
                    const sel = env.querySelector('.cf-orc-fonte');
                    const v = sel ? sel.value : '';
                    const nome = (env.querySelector('.cf-orc-fonte-nome').value || '').trim();
                    return (v === 'outra' || v === 'fap') && !nome && dotacoesDoEnvelope(env).length;
                });
            if (semNomeAgencia) {
                status.textContent = tr('Informe o nome da agência financiadora.');
                status.className = 'mb-status mb-erro';
                semNomeAgencia.querySelector('.cf-orc-fonte-nome').focus();
                return;
            }

            const semFonte = [].slice.call(form.querySelectorAll('.cf-orc-env'))
                .find(function (env) {
                    return !env.querySelector('.cf-orc-fonte').value
                        && dotacoesDoEnvelope(env).length;
                });
            if (semFonte) {
                status.textContent = tr('Escolha a origem do recurso.');
                status.className = 'mb-status mb-erro';
                semFonte.querySelector('.cf-orc-fonte').focus();
                return;
            }

            // Collect envelopes with a valid fonte
            const envsAlvo = [].slice.call(form.querySelectorAll('.cf-orc-env'))
                .filter(function (env) { return !!env.querySelector('.cf-orc-fonte').value; });

            // Validate at least one envelope has a total value
            const algumComValor = envsAlvo.some(function (env) {
                return moeda(env.querySelector('.cf-orc-total')) > 0;
            });
            if (!algumComValor) {
                status.textContent = tr('Informe ao menos um valor.');
                status.className = 'mb-status mb-erro';
                const campo = form.querySelector('.cf-orc-total');
                if (campo) campo.focus();
                return;
            }

            salvando = true;
            const botao = form.querySelector('button[type="submit"]');
            botao.disabled = true;
            status.className = 'mb-status';
            status.textContent = tr('Salvando…');

            let erro = null;
            let feitas = 0;

            // New-format: use envelope API
            const usarNovaAPI = modo === 'novo' || (envelopeEditar && envelopeEditar._novoFormato);

            if (usarNovaAPI) {
                try {
                    if (modo === 'edicao' && envelopeEditar && envelopeEditar._novoFormato) {
                        // Single PUT for the edited envelope
                        const env = envsAlvo[0];
                        if (env) {
                            const payload = envelopePayloadDoForm(env);
                            const r = await gravarEnvelopeAPI(payload, envelopeEditar.id);
                            if (r.erro) { erro = r.erro; }
                            else { feitas++; }
                        }
                    } else {
                        // POST one per envelope
                        for (const env of envsAlvo) {
                            const totalValor = moeda(env.querySelector('.cf-orc-total'));
                            if (!totalValor) continue;
                            const payload = envelopePayloadDoForm(env);
                            const r = await gravarEnvelopeAPI(payload, null);
                            if (r.erro) { erro = r.erro; break; }
                            feitas++;
                        }
                    }
                } catch (e) {
                    console.warn('[configuracoes] orçamento envelope:', (e && e.code) || e);
                    erro = tr('Não foi possível salvar. Tente de novo — se continuar, fale com quem administra a rede.');
                }
            } else {
                // Legacy path: flat dotações
                const alvo = [];
                envsAlvo.forEach(function (env) { alvo.push.apply(alvo, dotacoesDoEnvelope(env)); });
                const sobreviventes = new Set();
                try {
                    // Linhas fixas (IES) não passam pelo formulário: continuam como estão.
                    form.querySelectorAll('.cf-orc-fixa').forEach(function (tr) { if (tr.dataset.id) sobreviventes.add(tr.dataset.id); });
                    for (const item of alvo) {
                        const r = await gravarDotacao(item.d, modo === 'novo');
                        if (r.erro) { erro = r.erro; break; }
                        if (r.id) sobreviventes.add(r.id);
                        feitas++;
                    }
                } catch (e) {
                    console.warn('[configuracoes] orçamento:', (e && e.code) || e);
                    erro = tr('Não foi possível salvar. Tente de novo — se continuar, fale com quem administra a rede.');
                }
                if (!erro && modo === 'edicao' && idsAbertos.size) {
                    try {
                        const orfas = Array.from(idsAbertos)
                            .filter(function (id) { return !sobreviventes.has(id); });
                        if (orfas.length) await apagarDotacoes(orfas);
                    } catch (e) {
                        console.warn('[configuracoes] orçamento, limpeza:', (e && e.code) || e);
                    }
                }
            }

            if (erro) {
                status.textContent = erro;
                status.className = 'mb-status mb-erro';
                salvando = false;
                botao.disabled = false;
                return;
            }

            status.textContent = tr('Orçamento salvo com sucesso.');
            status.className = 'mb-status mb-ok';
            estado.salvou = 'orcamento';
            fecharModalCadastro('orcamento');
            await recarregar();
        });
    }


    function montar(host, opts) {
        opts = opts || {};
        estado.dados = Object.assign({ orcamento: [], temas: [], termos: [] }, opts.dados || {});
        estado.rede = opts.rede || null;
        aoFecharCtx = opts.aoFechar || function () {};
        aoSalvarCtx = opts.aoSalvar || async function () {};
        const envs = envelopesDoBanco();
        const editar = opts.modo === 'edicao' && envs.length;
        const env = editar ? (envs[Number(opts.envIdx) || 0] || envs[0]) : null;
        montarPainelOrcamento(host, { modo: env ? 'edicao' : 'novo', envelope: env });
        const form = host.querySelector('form');
        if (!form) return;
        if (opts.linhaIdx !== undefined && opts.linhaIdx !== null && opts.linhaIdx !== '') {
            const tr = form.querySelector('.cf-orc-linha[data-idx="' + Number(opts.linhaIdx) + '"]');
            if (tr) {
                let d = tr.parentElement;
                while (d && d !== form) { if (d.tagName === 'DETAILS') d.open = true; d = d.parentElement; }
                setTimeout(function () {
                    tr.scrollIntoView({ block: 'center' });
                    const c = tr.querySelector('.cf-orc-valor');
                    if (c) c.focus({ preventScroll: true });
                }, 50);
                return;
            }
        }
        const primeiro = form.querySelector('.cf-orc-total');
        if (primeiro) primeiro.focus({ preventScroll: true });
    }

    window.CGT_ORC_PAINEL = { montar: montar, envelopesDoBanco: envelopesDoBanco };
})();
