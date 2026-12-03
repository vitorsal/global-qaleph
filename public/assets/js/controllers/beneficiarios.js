(() => {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

    const { carregar, esc, cor, carregando, fmtData, fmtMoeda, REDE } = window.CGT;

    const COLUNAS = 14;

    const VINCULO_LABEL = {
        docente:     { label: tr('Docente'),     cls: 'bn-chip--vinculo-docente'     },
        discente:    { label: tr('Discente'),    cls: 'bn-chip--vinculo-discente'    },
        tecnico:     { label: tr('Técnico'),     cls: 'bn-chip--vinculo-tecnico'     },
        pesquisador: { label: tr('Pesquisador'), cls: 'bn-chip--vinculo-pesquisador' },
        externo:     { label: tr('Externo'),     cls: 'bn-chip--vinculo-externo'     },
    };

    const GENERO_LABEL = {
        feminino:      tr('Feminino'),
        masculino:     tr('Masculino'),
        nao_binario:   tr('Não binário'),
        outro:         tr('Outro'),
        nao_informado: tr('Não declarado'),
    };

    const GENERO_BADGE = {
        feminino:    { simb: tr('Fem.'),       title: tr('Feminino')    },
        masculino:   { simb: tr('Masc.'),      title: tr('Masculino')   },
        nao_binario: { simb: tr('Não bin.'),   title: tr('Não binário') },
        outro:       { simb: tr('Outro'),      title: tr('Outro')       },
    };

    const PCD_LABEL = {
        nao_declarado: tr('Não declarado'),
        nao_possui:    tr('Não possui'),
        fisica:        tr('Física'),
        visual:        tr('Visual'),
        auditiva:      tr('Auditiva'),
        intelectual:   tr('Intelectual'),
        multipla:      tr('Múltipla'),
    };

    const RACA_LABEL = {
        branca:        tr('Branca'),
        preta:         tr('Preta'),
        parda:         tr('Parda'),
        amarela:       tr('Amarela'),
        indigena:      tr('Indígena'),
        nao_declarado: tr('Não declarado'),
    };

    const REGIME_LABEL = {
        efetivo_permanente: tr('Efetivo / Permanente'),
        substituto:         tr('Substituto'),
        visitante:          tr('Visitante'),
        voluntario:         tr('Voluntário'),
        temporario:         tr('Temporário'),
        aposentado:         tr('Aposentado'),
        discente:           tr('Discente'),
        pos_doc:            tr('Pós-doutorando'),
        sem_vinculo:        tr('Sem vínculo'),
    };

    const AVATAR_PALETA = ['#378ADD', '#534AB7', '#1D9E75', '#D85A30', '#8A4B0A', '#A63333', '#0F6E56', '#AD5400'];

    const estado = {
        itens: [],
        iesRede: [],
        ocorrencias: [],
        carregado: false,
        filtros: {
            busca: '',
            vinculo: '',
            ies: '',
            ppg: '',
            bolsa: '',
            modalidade: '',
            statusCad: '',
            pendencia: '',
            genero: '',
            pcd: '',
            bolsaGrupo: '',
            participacao: '',
        },
    };

    function txt(v) {
        return (v === null || v === undefined) ? '' : String(v);
    }

    function iniciais(nome) {
        const partes = txt(nome).trim().split(/\s+/).filter(Boolean);
        if (!partes.length) return '?';
        return partes.map(p => p[0]).slice(0, 2).join('').toUpperCase();
    }

    function corAvatar(nome) {
        let h = 0;
        for (const c of txt(nome)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
        return AVATAR_PALETA[h % AVATAR_PALETA.length];
    }

    function statusBolsa(b) {
        const s = txt(b.bolsa_status).toLowerCase();
        return (s === 'ativa' || s === 'expirada') ? s : 'sem';
    }

    function generoDe(b) {
        return txt(b.genero).toLowerCase() || 'nao_informado';
    }

    function pcdDeclarado(b) {
        const p = txt(b.pcd).toLowerCase();
        return Boolean(p && p !== 'nao_possui' && p !== 'nao_declarado');
    }

    function temDadosBancarios(b) {
        return Boolean(txt(b.banco).trim() && txt(b.agencia).trim() && txt(b.conta).trim());
    }

    function bolsaTemApolice(bl) {
        return Array.isArray(bl && bl.anexos) && bl.anexos.some(a => a && a.tipo_documento === 'apolice_seguro');
    }

    function pendenteSeguroSaude(b) {
        const bolsas = Array.isArray(b.bolsas) ? b.bolsas : [];
        const ativa = bolsas.find(bl => ['implementada', 'em_andamento', 'em_curso'].includes(txt(bl.status).toLowerCase()));
        return Boolean(ativa && !bolsaTemApolice(ativa));
    }

    function temDocNascimento(b) {
        return Boolean((b.cpf_registrado || txt(b.passaporte).trim()) && txt(b.data_nascimento).trim());
    }

    function licencaAtiva(lic) {
        if (!lic || typeof lic !== 'object') return false;
        if (lic.ativa) return true;
        if (!lic.inicio || !lic.fim) return false;
        const inicio = new Date(lic.inicio);
        const fim = new Date(lic.fim);
        if (isNaN(inicio) || isNaN(fim)) return false;
        const hoje = new Date();
        return inicio <= hoje && hoje <= fim;
    }

    function redeSlug() {
        return (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || REDE || '';
    }

    function baseRedeUrl() {
        const r = redeSlug();
        return r ? '/' + encodeURIComponent(r) + '/' : '/';
    }

    function classificarBolsasItem(b) {
        const bolsas = Array.isArray(b.bolsas) ? b.bolsas : [];
        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);
        let planejada = false;
        let ativa = false;
        let concluida = false;
        let retorno60 = false;
        let licencaParental = false;
        bolsas.forEach(bl => {
            const st = txt(bl.status).toLowerCase();
            if (st === 'planejada' || st === 'concedida') planejada = true;
            if (st === 'implementada' || st === 'em_andamento' || st === 'em_curso') ativa = true;
            if (st === 'em_intersticio' || st === 'concluida' || st === 'finalizada') concluida = true;
            if (st === 'suspensa_licenca_parental' || /parental|maternidade/i.test(txt(bl.motivo_suspensao))) {
                licencaParental = true;
            }
            const dtRet = bl.data_retorno_previsto || bl.data_fim;
            if (dtRet && st !== 'concluida' && st !== 'finalizada' && st !== 'cancelada') {
                const d = new Date(String(dtRet).slice(0, 10) + 'T00:00:00');
                if (!isNaN(d.getTime())) {
                    const diff = Math.round((d - hoje) / 86400000);
                    if (diff >= -30 && diff <= 60) retorno60 = true;
                }
            }
        });
        const pendenciaContas = txt(b.situacao_prestacao_contas).toLowerCase() === 'inadimplente'
            || txt(b.situacao_prestacao_contas).toLowerCase() === 'pendente';
        return { planejada, ativa, concluida, retorno60, licencaParental, pendenciaContas };
    }

    function renderRoteiro() {
        const sec = document.getElementById('bn-roteiro');
        const paineis = document.getElementById('bn-paineis');
        const tabSec = document.getElementById('bn-secao-tabela');
        if (!sec) return;

        const base = baseRedeUrl();
        const etapas = [
            {
                titulo: tr('Indicação de bolsa de mobilidade'),
                detalhe: tr('Indique bolsistas no exterior (OUT) ou no Brasil (IN). O sistema cria a ficha mínima em beneficiários e envia convite automático para Meus dados.'),
                href: base + 'cadastro.html?colecao=bolsas',
                cta: tr('Indicar bolsista'),
                primario: true,
            },
            {
                titulo: tr('Solicitação de custeio ou missão de trabalho'),
                detalhe: tr('Registre missões e serviços nominais de pessoa física no módulo de pedidos para vincular o beneficiário automaticamente à rede.'),
                href: base + 'cadastro.html?colecao=pedidos',
                cta: tr('Novo pedido de custeio'),
                primario: false,
            },
            {
                titulo: tr('Complementação pelo próprio beneficiário'),
                detalhe: tr('Cada pessoa indicada acessa Meus dados com o e-mail institucional/Google para informar endereço, conta corrente, procurador e aceite de domicílio eletrônico.'),
                href: base + 'meus-dados/',
                cta: tr('Abrir Meus dados'),
                primario: false,
            },
        ];

        sec.hidden = false;
        if (paineis) paineis.hidden = true;
        if (tabSec) tabSec.hidden = true;

        sec.innerHTML = '<div class="gv-onb">'
            + '<h2 class="gv-onb-tit" id="bn-rot-tit">' + esc(tr('Ainda não há beneficiários cadastrados na rede')) + '</h2>'
            + '<p class="gv-onb-txt">' + esc(tr('Os beneficiários entram automaticamente a partir das indicações de bolsas e dos pedidos de custeio ou missão, completando suas fichas cadastrais em Meus dados.')) + '</p>'
            + '<div class="gv-onb-prog" role="img" aria-label="' + esc(tr('Fluxo de 3 etapas para cadastro de beneficiários')) + '">'
              + '<span class="on"></span><span></span><span></span>'
            + '</div>'
            + '<ol class="gv-etapas">'
              + etapas.map((e, i) => '<li class="gv-etapa">'
                + '<span class="gv-etapa-num" aria-hidden="true">' + (i + 1) + '</span>'
                + '<div class="gv-etapa-txt"><strong>' + esc(e.titulo) + '</strong><span>' + esc(e.detalhe) + '</span></div>'
                + '<a class="gv-btn' + (e.primario ? ' gv-btn--primario' : '') + '" href="' + esc(e.href) + '">' + esc(e.cta) + '</a>'
              + '</li>').join('')
            + '</ol>'
            + '</div>';
    }

    function toggleFiltroPendencia(chave) {
        estado.filtros.pendencia = (estado.filtros.pendencia === chave) ? '' : chave;
        const sel = document.getElementById('filtro-pendencia');
        if (sel) sel.value = estado.filtros.pendencia;
        renderAll();
    }

    function renderPainelProntidao(base) {
        const total = base.length;
        const completos = base.filter(b => b.cadastro_completo).length;
        const pendentes = total - completos;
        const pct = total ? Math.round((completos / total) * 100) : 0;

        const badge = document.getElementById('bn-badge-prontidao');
        if (badge) badge.textContent = tr('%{ok} de %{total} completos', { ok: completos, total });

        const pendencias = [
            { chave: 'cadastro_incompleto', rotulo: tr('Ficha incompleta'), n: pendentes, critico: pendentes > 0 },
            { chave: 'orcid', rotulo: tr('Sem ORCID'), n: base.filter(b => !b.orcid).length, critico: false },
            { chave: 'lattes', rotulo: tr('Sem Lattes'), n: base.filter(b => !b.lattes).length, critico: false },
            { chave: 'doc_nasc', rotulo: tr('Sem doc./nascimento'), n: base.filter(b => !temDocNascimento(b)).length, critico: true },
            { chave: 'lgpd_consentimento', rotulo: tr('Sem consentimento LGPD'), n: base.filter(b => !b.data_consentimento).length, critico: true },
            { chave: 'apolice_seguro', rotulo: tr('Pendente seguro-saúde'), n: base.filter(pendenteSeguroSaude).length, critico: true },
            { chave: 'domicilio', rotulo: tr('Sem domicílio eletrônico'), n: base.filter(b => !b.aceite_domicilio_eletronico).length, critico: true },
        ];

        const host = document.getElementById('bn-body-prontidao');
        if (!host) return;
        host.innerHTML = ''
            + '<div class="bn-painel-metrica">'
              + '<strong>' + pct + '%</strong>'
              + '<span>' + esc(tr('%{p} pendente(s) de complementação em Meus dados', { p: pendentes })) + '</span>'
            + '</div>'
            + '<div class="gv-barra bn-barra-prontidao" role="img" aria-label="' + esc(tr('%{pct}% dos beneficiários com cadastro completo', { pct })) + '">'
              + '<span data-style-w="' + pct + '%"></span>'
            + '</div>'
            + '<div class="gv-pills">'
              + pendencias.map(p => {
                  const ativo = estado.filtros.pendencia === p.chave;
                  const dotCls = p.n === 0 ? 'gv-dot--ok' : (p.critico ? 'gv-dot--critico' : 'gv-dot--aviso');
                  return '<button type="button" class="gv-pill bn-pill-btn' + (ativo ? ' is-ativo' : '') + '" data-pend-filtro="' + esc(p.chave) + '">'
                    + '<span class="gv-dot ' + dotCls + '" aria-hidden="true"></span>'
                    + '<span>' + esc(p.rotulo) + ': <strong>' + p.n + '</strong></span>'
                  + '</button>';
              }).join('')
            + '</div>';

        host.querySelectorAll('[data-pend-filtro]').forEach(btn => {
            btn.addEventListener('click', () => toggleFiltroPendencia(btn.getAttribute('data-pend-filtro')));
        });
    }

    function renderPainelCobertura(base) {
        const porIes = new Map();
        estado.iesRede.forEach(sigla => porIes.set(sigla, 0));
        base.forEach(b => {
            const sigla = txt(b.ies).trim() || tr('Não informada');
            porIes.set(sigla, (porIes.get(sigla) || 0) + 1);
        });

        const linhasIes = Array.from(porIes.entries())
            .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'));
        const maxIes = Math.max(1, ...linhasIes.map(x => x[1]));
        const semBenef = linhasIes.filter(x => x[1] === 0 && x[0] !== tr('Não informada')).map(x => x[0]);

        const badge = document.getElementById('bn-badge-cobertura');
        if (badge) {
            const comBen = linhasIes.filter(x => x[1] > 0).length;
            badge.textContent = tr('%{n} IES atendidas', { n: comBen });
        }

        const vincContagem = ['docente', 'discente', 'tecnico', 'pesquisador', 'externo'].map(v => ({
            cod: v,
            label: (VINCULO_LABEL[v] || { label: v }).label,
            n: base.filter(b => txt(b.vinculo).toLowerCase() === v).length,
        })).filter(x => x.n > 0);

        const modPart = [
            { cod: 'bolsa_out', label: tr('Bolsa OUT'), n: base.filter(b => (b.tipos_participacao || []).includes('bolsa_out')).length },
            { cod: 'bolsa_in', label: tr('Bolsa IN'), n: base.filter(b => (b.tipos_participacao || []).includes('bolsa_in')).length },
            { cod: 'missao_custeio', label: tr('Missão / Custeio'), n: base.filter(b => (b.tipos_participacao || []).includes('missao_custeio')).length },
        ];

        const porIesView = (estado.cobertura145 && Array.isArray(estado.cobertura145.por_ies))
            ? estado.cobertura145.por_ies
            : [];
        const resumo145Html = porIesView.length
            ? '<div class="bn-subbloco">'
                + '<p class="bn-subbloco-tit">' + esc(tr('Cobertura oficial de bolsas e missões por IES (Edital 14.5)')) + '</p>'
                + '<div class="gv-pills">'
                  + porIesView.map(r => '<span class="gv-pill">'
                    + '<strong>' + esc(r.instituicao_id) + '</strong>: '
                    + esc(tr('%{b} bolsas · %{m} missões · %{d} distintos', {
                        b: r.bolsas || 0, m: r.missoes || 0, d: r.beneficiarios_distintos || 0,
                    }))
                  + '</span>').join('')
                + '</div>'
              + '</div>'
            : '';

        const host = document.getElementById('bn-body-cobertura');
        if (!host) return;
        host.innerHTML = ''
            + '<div class="gv-barras">'
              + linhasIes.map(([sigla, n]) => {
                  const pct = Math.round((n / maxIes) * 100);
                  const zero = n === 0;
                  return '<button type="button" class="gv-barra-linha bn-barra-btn' + (zero ? ' is-sem-beneficiario' : '') + '" data-ies-filtro="' + esc(sigla) + '">'
                    + '<span>' + esc(sigla) + '</span>'
                    + '<span class="gv-barra"><span data-style-w="' + (zero ? 0 : Math.max(6, pct)) + '%"></span></span>'
                    + '<span class="n">' + n + '</span>'
                  + '</button>';
              }).join('')
            + '</div>'
            + (semBenef.length
                ? '<div class="bn-alerta-ies" role="status">'
                    + '<i class="fi fi-rr-exclamation" aria-hidden="true"></i>'
                    + '<span>' + esc(tr('IES participantes sem beneficiários vinculados (alerta Edital 13/2025, item 14.5): %{ies}.', { ies: semBenef.join(', ') })) + '</span>'
                  + '</div>'
                : '')
            + resumo145Html
            + '<div class="bn-subbloco">'
              + '<p class="bn-subbloco-tit">' + esc(tr('Por vínculo e modalidade de participação')) + '</p>'
              + '<div class="gv-pills">'
                + vincContagem.map(v => '<button type="button" class="gv-pill bn-pill-btn' + (estado.filtros.vinculo === v.cod ? ' is-ativo' : '') + '" data-vinc-filtro="' + esc(v.cod) + '">' + esc(v.label) + ': <strong>' + v.n + '</strong></button>').join('')
                + modPart.map(m => '<button type="button" class="gv-pill bn-pill-btn' + (estado.filtros.participacao === m.cod ? ' is-ativo' : '') + '" data-part-filtro="' + esc(m.cod) + '"><span class="gv-dot ' + (m.n > 0 ? 'gv-dot--ok' : 'gv-dot--neutro') + '" aria-hidden="true"></span>' + esc(m.label) + ': <strong>' + m.n + '</strong></button>').join('')
              + '</div>'
            + '</div>';

        host.querySelectorAll('[data-ies-filtro]').forEach(btn => {
            btn.addEventListener('click', () => {
                const v = btn.getAttribute('data-ies-filtro');
                estado.filtros.ies = (estado.filtros.ies === v) ? '' : v;
                const sel = document.getElementById('filtro-ies');
                if (sel) sel.value = estado.filtros.ies;
                renderAll();
            });
        });
        host.querySelectorAll('[data-vinc-filtro]').forEach(btn => {
            btn.addEventListener('click', () => {
                const v = btn.getAttribute('data-vinc-filtro');
                estado.filtros.vinculo = (estado.filtros.vinculo === v) ? '' : v;
                const sel = document.getElementById('filtro-vinculo');
                if (sel) sel.value = estado.filtros.vinculo;
                renderAll();
            });
        });
        host.querySelectorAll('[data-part-filtro]').forEach(btn => {
            btn.addEventListener('click', () => {
                const v = btn.getAttribute('data-part-filtro');
                estado.filtros.participacao = (estado.filtros.participacao === v) ? '' : v;
                renderAll();
            });
        });
    }

    function renderPainelBolsas(base) {
        const classificacoes = base.map(classificarBolsasItem);
        const cont = {
            planejada: classificacoes.filter(c => c.planejada).length,
            ativa: classificacoes.filter(c => c.ativa).length,
            concluida: classificacoes.filter(c => c.concluida).length,
            retorno60: classificacoes.filter(c => c.retorno60).length,
            licencaParental: classificacoes.filter(c => c.licencaParental).length,
            pendenciaContas: classificacoes.filter(c => c.pendenciaContas).length,
        };
        const comBolsa = base.filter(b => Array.isArray(b.bolsas) && b.bolsas.length > 0).length;
        const badge = document.getElementById('bn-badge-bolsas');
        if (badge) badge.textContent = tr('%{n} com bolsa vinculada', { n: comBolsa });

        const pills = [
            { cod: 'planejada', label: tr('Planejadas / concedidas'), n: cont.planejada, dot: 'gv-dot--neutro' },
            { cod: 'ativa', label: tr('Ativas / em andamento'), n: cont.ativa, dot: 'gv-dot--ok' },
            { cod: 'concluida', label: tr('Em interstício / concluídas'), n: cont.concluida, dot: 'gv-dot--ok' },
            { cod: 'retorno60', label: tr('Retornos previstos (60 dias)'), n: cont.retorno60, dot: cont.retorno60 > 0 ? 'gv-dot--aviso' : 'gv-dot--neutro' },
            { cod: 'licencaParental', label: tr('Em licença parental'), n: cont.licencaParental, dot: cont.licencaParental > 0 ? 'gv-dot--aviso' : 'gv-dot--neutro' },
            { cod: 'pendenciaContas', label: tr('Pendência de prestação de contas'), n: cont.pendenciaContas, dot: cont.pendenciaContas > 0 ? 'gv-dot--critico' : 'gv-dot--ok' },
        ];

        const host = document.getElementById('bn-body-bolsas');
        if (!host) return;
        host.innerHTML = '<div class="gv-pills">'
            + pills.map(p => {
                const ativo = estado.filtros.bolsaGrupo === p.cod;
                return '<button type="button" class="gv-pill bn-pill-btn' + (ativo ? ' is-ativo' : '') + '" data-bolsa-grupo="' + esc(p.cod) + '">'
                  + '<span class="gv-dot ' + p.dot + '" aria-hidden="true"></span>'
                  + '<span>' + esc(p.label) + ': <strong>' + p.n + '</strong></span>'
                + '</button>';
            }).join('')
            + '</div>';

        host.querySelectorAll('[data-bolsa-grupo]').forEach(btn => {
            btn.addEventListener('click', () => {
                const g = btn.getAttribute('data-bolsa-grupo');
                estado.filtros.bolsaGrupo = (estado.filtros.bolsaGrupo === g) ? '' : g;
                renderAll();
            });
        });
    }

    function renderPainelDiversidade(base) {
        const total = base.length;
        const acoesAfirmSim = base.filter(b => b.beneficiario_acoes_afirmativas === true).length;
        const badge = document.getElementById('bn-badge-diversidade');
        if (badge) badge.textContent = tr('%{n} em ações afirmativas', { n: acoesAfirmSim });

        const contarGrupo = (opcoes, getter, ndVal) => {
            return opcoes.map(([k, lbl]) => ({
                label: lbl,
                n: base.filter(b => getter(b) === k).length,
                nd: k === ndVal,
            })).filter(x => x.n > 0 || x.nd);
        };

        const genLinhas = contarGrupo(
            [['feminino', tr('Feminino')], ['masculino', tr('Masculino')], ['nao_binario', tr('Não binário')], ['outro', tr('Outro')], ['nao_informado', tr('Não declarado')]],
            b => generoDe(b),
            'nao_informado'
        );
        const pcdLinhas = [
            { label: tr('Com deficiência (PcD)'), n: base.filter(pcdDeclarado).length, nd: false },
            { label: tr('Não possui'), n: base.filter(b => txt(b.pcd).toLowerCase() === 'nao_possui').length, nd: false },
            { label: tr('Não declarado'), n: base.filter(b => !b.pcd || txt(b.pcd).toLowerCase() === 'nao_declarado').length, nd: true },
        ];
        const racaLinhas = contarGrupo(
            [['branca', tr('Branca')], ['preta', tr('Preta')], ['parda', tr('Parda')], ['amarela', tr('Amarela')], ['indigena', tr('Indígena')], ['nao_declarado', tr('Não declarado')]],
            b => txt(b.raca_cor).toLowerCase() || 'nao_declarado',
            'nao_declarado'
        );
        const faixaLinhas = [
            { label: 'Faixa A', n: base.filter(b => txt(b.faixa_socioeconomica).toUpperCase() === 'A').length, nd: false },
            { label: 'Faixa B', n: base.filter(b => txt(b.faixa_socioeconomica).toUpperCase() === 'B').length, nd: false },
            { label: 'Faixa C', n: base.filter(b => txt(b.faixa_socioeconomica).toUpperCase() === 'C').length, nd: false },
            { label: 'Faixa D-E', n: base.filter(b => txt(b.faixa_socioeconomica).toUpperCase() === 'D-E').length, nd: false },
            { label: tr('Não declarado'), n: base.filter(b => !txt(b.faixa_socioeconomica).trim()).length, nd: true },
        ];

        const renderCaixa = (titulo, linhas) => '<div class="bn-div-grupo">'
            + '<p class="bn-subbloco-tit">' + esc(titulo) + '</p>'
            + '<ul class="bn-div-lista">'
              + linhas.map(l => '<li class="' + (l.nd ? 'is-nd' : '') + '"><span>' + esc(l.label) + '</span><strong>' + l.n + '</strong></li>').join('')
            + '</ul>'
            + '</div>';

        const host = document.getElementById('bn-body-diversidade');
        if (!host) return;
        host.innerHTML = ''
            + '<div class="bn-div-grid">'
              + renderCaixa(tr('Gênero'), genLinhas)
              + renderCaixa(tr('Pessoa com deficiência'), pcdLinhas)
              + renderCaixa(tr('Raça / Cor'), racaLinhas)
              + renderCaixa(tr('Faixa socioeconômica'), faixaLinhas)
            + '</div>'
            + '<p class="gv-sub mt-2">'
              + esc(tr('Ações afirmativas: %{sim} declararam participação · %{nao} não participam · %{nd} não declarados (de %{total}).', {
                  sim: acoesAfirmSim,
                  nao: base.filter(b => b.beneficiario_acoes_afirmativas === false).length,
                  nd: base.filter(b => b.beneficiario_acoes_afirmativas == null).length,
                  total,
              }))
            + '</p>';
    }

    function renderPainelAcademico(base) {
        const total = base.length;
        const comOrcid = base.filter(b => Boolean(b.orcid)).length;
        const comLattes = base.filter(b => Boolean(b.lattes)).length;
        const comAmbos = base.filter(b => Boolean(b.orcid && b.lattes)).length;
        const validados = base.filter(b => b.orcid_valido === true).length;
        const divergencias = base.filter(b => Array.isArray(b.orcid_divergencias) && b.orcid_divergencias.length > 0).length;

        const badge = document.getElementById('bn-badge-academico');
        if (badge) badge.textContent = tr('%{n} com ORCID + Lattes', { n: comAmbos });

        const host = document.getElementById('bn-body-academico');
        if (!host) return;
        const pctAmbos = total ? Math.round((comAmbos / total) * 100) : 0;
        host.innerHTML = ''
            + '<div class="bn-painel-metrica">'
              + '<strong>' + pctAmbos + '%</strong>'
              + '<span>' + esc(tr('cobertura simultânea ORCID + Lattes (%{n} de %{t})', { n: comAmbos, t: total })) + '</span>'
            + '</div>'
            + '<div class="gv-barra bn-barra-prontidao"><span data-style-w="' + pctAmbos + '%"></span></div>'
            + '<div class="gv-pills">'
              + '<span class="gv-pill"><span class="gv-dot gv-dot--ok" aria-hidden="true"></span>' + esc(tr('Com ORCID:')) + ' <strong>' + comOrcid + '</strong></span>'
              + '<span class="gv-pill"><span class="gv-dot gv-dot--ok" aria-hidden="true"></span>' + esc(tr('Com Lattes:')) + ' <strong>' + comLattes + '</strong></span>'
              + '<span class="gv-pill"><span class="gv-dot ' + (validados > 0 ? 'gv-dot--ok' : 'gv-dot--neutro') + '" aria-hidden="true"></span>' + esc(tr('ORCIDs validados:')) + ' <strong>' + validados + '</strong></span>'
              + '<button type="button" class="gv-pill bn-pill-btn' + (estado.filtros.pendencia === 'divergencia_orcid' ? ' is-ativo' : '') + '" id="bn-btn-div-orcid">'
                + '<span class="gv-dot ' + (divergencias > 0 ? 'gv-dot--critico' : 'gv-dot--ok') + '" aria-hidden="true"></span>'
                + '<span>' + esc(tr('Divergências de afiliação ORCID:')) + ' <strong>' + divergencias + '</strong></span>'
              + '</button>'
            + '</div>';

        const btnDiv = document.getElementById('bn-btn-div-orcid');
        if (btnDiv) {
            btnDiv.addEventListener('click', () => toggleFiltroPendencia('divergencia_orcid'));
        }
    }

    function popularSelectIes() {
        const sel = document.getElementById('filtro-ies');
        if (!sel) return;

        const todasIes = new Set(estado.iesRede);
        estado.itens.forEach(b => {
            const s = txt(b.ies).trim();
            if (s) todasIes.add(s);
        });
        const lista = Array.from(todasIes).sort((a, b) => a.localeCompare(b, 'pt-BR'));

        while (sel.options.length > 1) sel.remove(1);
        lista.forEach(nome => {
            const opt = document.createElement('option');
            opt.value = nome;
            opt.textContent = nome;
            sel.appendChild(opt);
        });

        if (estado.filtros.ies && lista.indexOf(estado.filtros.ies) === -1) {
            estado.filtros.ies = '';
        }
        sel.value = estado.filtros.ies;
    }

    function popularSelectPpg() {
        const sel = document.getElementById('filtro-ppg');
        if (!sel) return;

        const todosPpgs = new Set();
        estado.itens.forEach(b => {
            const s = txt(b.ppg).trim();
            if (s) todosPpgs.add(s);
        });
        const lista = Array.from(todosPpgs).sort((a, b) => a.localeCompare(b, 'pt-BR'));

        while (sel.options.length > 1) sel.remove(1);
        lista.forEach(nome => {
            const opt = document.createElement('option');
            opt.value = nome;
            opt.textContent = nome;
            sel.appendChild(opt);
        });

        if (estado.filtros.ppg && lista.indexOf(estado.filtros.ppg) === -1) {
            estado.filtros.ppg = '';
        }
        sel.value = estado.filtros.ppg;
    }

    function popularSelectModalidade() {
        const sel = document.getElementById('filtro-modalidade');
        if (!sel) return;

        const modalidades = new Map();
        estado.itens.forEach(b => {
            (Array.isArray(b.bolsas) ? b.bolsas : []).forEach(bl => {
                const cod = txt(bl.modalidade).trim();
                const rot = txt(bl.modalidade_label || bl.modalidade).trim();
                if (cod && !modalidades.has(cod)) modalidades.set(cod, rot || cod);
            });
        });
        const lista = Array.from(modalidades.entries()).sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'));

        while (sel.options.length > 1) sel.remove(1);
        lista.forEach(([cod, rot]) => {
            const opt = document.createElement('option');
            opt.value = cod;
            opt.textContent = rot;
            sel.appendChild(opt);
        });

        if (estado.filtros.modalidade && !modalidades.has(estado.filtros.modalidade)) {
            estado.filtros.modalidade = '';
        }
        sel.value = estado.filtros.modalidade;
    }

    function limparFiltros() {
        Object.keys(estado.filtros).forEach(k => { estado.filtros[k] = ''; });
        const ids = [
            'bn-busca', 'filtro-vinculo', 'filtro-ies', 'filtro-ppg', 'filtro-bolsa',
            'filtro-modalidade', 'filtro-status-cad', 'filtro-pendencia', 'filtro-genero', 'filtro-pcd',
        ];
        ids.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });
        renderAll();
    }

    function bindFiltros() {
        const busca = document.getElementById('bn-busca');
        if (busca) {
            busca.addEventListener('input', () => {
                estado.filtros.busca = busca.value.toLowerCase();
                renderTabela();
                atualizarBtnLimpar();
            });
        }

        [
            ['filtro-vinculo',    'vinculo'],
            ['filtro-ies',        'ies'],
            ['filtro-ppg',        'ppg'],
            ['filtro-bolsa',      'bolsa'],
            ['filtro-modalidade', 'modalidade'],
            ['filtro-status-cad', 'statusCad'],
            ['filtro-pendencia',  'pendencia'],
            ['filtro-genero',     'genero'],
            ['filtro-pcd',        'pcd'],
        ].forEach(([id, key]) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('change', () => {
                estado.filtros[key] = el.value;
                renderAll();
            });
        });

        const btnLimpar = document.getElementById('bn-limpar-filtros');
        if (btnLimpar) btnLimpar.addEventListener('click', limparFiltros);

        const body = document.getElementById('bn-tabela-body');
        if (body) {
            body.addEventListener('click', ev => {
                const trEl = ev.target.closest('tr[data-id]');
                if (!trEl) return;
                const bid = trEl.getAttribute('data-id');
                const ben = estado.itens.find(x => String(x.id) === String(bid));
                if (ben) abrirDetalhe(ben);
            });
        }

        const btnFechar = document.getElementById('bn-det-fechar');
        const dlg = document.getElementById('bn-detalhe-dialog');
        if (btnFechar && dlg) {
            btnFechar.addEventListener('click', () => dlg.close());
            dlg.addEventListener('click', ev => {
                if (ev.target === dlg) dlg.close();
            });
        }
    }

    function atualizarBtnLimpar() {
        const btn = document.getElementById('bn-limpar-filtros');
        if (!btn) return;
        const temAtivo = Object.values(estado.filtros).some(Boolean);
        btn.classList.toggle('is-hidden', !temAtivo);
    }

    function aplica(b) {
        const f = estado.filtros;
        if (f.busca) {
            const alvo = [
                b.nome, b.email, b.orcid, b.cpf_mascarado, b.passaporte,
                b.projeto, b.ies, b.ppg, b.codigo_sucupira_ppg,
            ].map(txt).join(' ').toLowerCase();
            if (!alvo.includes(f.busca)) return false;
        }
        if (f.vinculo && txt(b.vinculo).toLowerCase() !== f.vinculo) return false;
        if (f.ies && txt(b.ies).trim() !== f.ies) return false;
        if (f.ppg && txt(b.ppg).trim() !== f.ppg) return false;
        if (f.bolsa && statusBolsa(b) !== f.bolsa) return false;
        if (f.modalidade && !(Array.isArray(b.bolsas) && b.bolsas.some(bl => txt(bl.modalidade).trim() === f.modalidade))) {
            return false;
        }
        if (f.statusCad === 'completo' && !b.cadastro_completo) return false;
        if (f.statusCad === 'pendente' && b.cadastro_completo) return false;
        if (f.statusCad === 'aguardando_beneficiario') {
            const agBolsa = Array.isArray(b.bolsas) && b.bolsas.some(bl => txt(bl.status).toLowerCase() === 'aguardando_beneficiario');
            if (b.cadastro_completo && !agBolsa) return false;
        }
        if (f.statusCad === 'pendente_seguro_saude' && !pendenteSeguroSaude(b)) return false;
        if (f.statusCad === 'em_intersticio') {
            const emInter = Array.isArray(b.bolsas) && b.bolsas.some(bl => txt(bl.status).toLowerCase() === 'em_intersticio');
            if (!emInter) return false;
        }
        if (f.statusCad === 'prestacao_pendente') {
            const sit = txt(b.situacao_prestacao_contas).toLowerCase();
            if (sit !== 'pendente' && sit !== 'inadimplente') return false;
        }

        if (f.pendencia === 'cadastro_incompleto' && b.cadastro_completo) return false;
        if (f.pendencia === 'orcid' && b.orcid) return false;
        if (f.pendencia === 'lattes' && b.lattes) return false;
        if (f.pendencia === 'ambos' && (b.orcid || b.lattes)) return false;
        if (f.pendencia === 'doc_nasc' && temDocNascimento(b)) return false;
        if (f.pendencia === 'lgpd_consentimento' && b.data_consentimento) return false;
        if (f.pendencia === 'apolice_seguro' && !pendenteSeguroSaude(b)) return false;
        if (f.pendencia === 'domicilio' && b.aceite_domicilio_eletronico) return false;
        if (f.pendencia === 'divergencia_orcid' && !(Array.isArray(b.orcid_divergencias) && b.orcid_divergencias.length > 0)) return false;

        if (f.genero && generoDe(b) !== f.genero) return false;
        if (f.pcd === 'sim' && !pcdDeclarado(b)) return false;
        if (f.pcd === 'nao' && pcdDeclarado(b)) return false;

        if (f.participacao && !(b.tipos_participacao || []).includes(f.participacao)) return false;
        if (f.bolsaGrupo) {
            const cls = classificarBolsasItem(b);
            if (!cls[f.bolsaGrupo]) return false;
        }
        return true;
    }

    function renderDiversidade(b) {
        const out = [];
        const g = GENERO_BADGE[generoDe(b)];
        if (g) out.push('<span class="bn-badge bn-badge-genero" title="' + esc(g.title) + '">' + esc(g.simb) + '</span>');

        if (pcdDeclarado(b)) {
            out.push('<span class="bn-badge bn-badge-pcd" title="' + esc(tr('PcD: %{tipo}', { tipo: PCD_LABEL[b.pcd] || b.pcd })) + '">' + esc(tr('PcD')) + '</span>');
        }

        const lic = b.licenca_maternidade;
        if (licencaAtiva(lic)) {
            out.push('<span class="bn-badge bn-badge-licenca" title="' + esc(tr('Em licença parental até %{data}', { data: fmtData(lic.fim) })) + '">' + esc(tr('Em licença')) + '</span>');
        }
        return out.join('');
    }

    function diasDesde(dataStr) {
        if (!dataStr) return null;
        const d = new Date(String(dataStr).slice(0, 10) + 'T00:00:00');
        if (isNaN(d.getTime())) return null;
        const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
        return Math.round((hoje - d) / 86400000);
    }

    function colDadosBancariosLgpd(b) {
        const temBanc = temDadosBancarios(b);
        const temConsent = Boolean(b.data_consentimento);
        const temDom = Boolean(b.aceite_domicilio_eletronico);
        const sufixoBanc = temBanc ? ' · ' + tr('Dados bancários') : '';
        if (temConsent && temDom) {
            return '<span class="bn-bolsa-status ativa">' + esc(tr('LGPD e domicílio OK') + sufixoBanc) + '</span>';
        }
        if (!temConsent) {
            return '<span class="bn-bolsa-status expirada">' + esc(tr('Consentimento LGPD pendente')) + '</span>';
        }
        return '<span class="bn-bolsa-status">' + esc(tr('Domicílio eletrônico pendente')) + '</span>';
    }

    function colSeguroSaude(b) {
        const bolsas = Array.isArray(b.bolsas) ? b.bolsas : [];
        const ativa = bolsas.find(bl => ['implementada', 'em_andamento', 'em_curso'].includes(txt(bl.status).toLowerCase()));
        if (!ativa) return '<span class="bn-bolsa-status sem">—</span>';
        if (bolsaTemApolice(ativa)) return '<span class="bn-bolsa-status ativa">' + esc(tr('Apólice entregue')) + '</span>';
        if (!ativa.data_inicio) {
            return ativa.valor_seguro_saude != null
                ? '<span class="bn-bolsa-status">' + esc(tr('Valor informado · apólice pendente')) + '</span>'
                : '<span class="bn-bolsa-status sem">—</span>';
        }
        const dias = diasDesde(ativa.data_inicio);
        if (dias === null) return '<span class="bn-bolsa-status sem">—</span>';
        if (dias > 30) return '<span class="bn-bolsa-status expirada">' + esc(tr('Prazo de 30 dias vencido')) + '</span>';
        if (ativa.valor_seguro_saude != null) {
            return '<span class="bn-bolsa-status">' + esc(tr('Valor informado · apólice pendente (%{n}/30 d)', { n: dias })) + '</span>';
        }
        return '<span class="bn-bolsa-status">' + esc(tr('%{n} de 30 dias', { n: dias })) + '</span>';
    }

    function colRetornoIntersticio(b) {
        const bolsas = Array.isArray(b.bolsas) ? b.bolsas : [];
        const emCurso = bolsas.find(bl => ['implementada', 'em_andamento', 'em_curso'].includes(txt(bl.status).toLowerCase())
            && (bl.data_retorno_previsto || bl.data_fim));
        const emIntersticio = bolsas.find(bl => txt(bl.status).toLowerCase() === 'em_intersticio');
        if (emIntersticio && emIntersticio.intersticio_fim) {
            const diasFim = diasDesde(emIntersticio.intersticio_fim);
            if (diasFim !== null && diasFim > 0) return '<span class="bn-bolsa-status expirada">' + esc(tr('Interstício vencido')) + '</span>';
            return '<span class="bn-bolsa-status">' + esc(tr('Em interstício')) + '</span>';
        }
        if (emCurso) {
            const alvo = emCurso.data_retorno_previsto || emCurso.data_fim;
            const dias = diasDesde(alvo);
            if (dias !== null) {
                if (dias > 60) return '<span class="bn-bolsa-status expirada">' + esc(tr('Retorno em atraso')) + '</span>';
                if (dias >= -60) return '<span class="bn-bolsa-status">' + esc(tr('Retorno em %{n} dias', { n: -dias })) + '</span>';
            }
        }
        return '<span class="bn-bolsa-status sem">—</span>';
    }

    function colPrestacaoContasGru(b) {
        const sit = txt(b.situacao_prestacao_contas).toLowerCase();
        if (sit === 'inadimplente') return '<span class="bn-bolsa-status expirada">' + esc(tr('Inadimplente')) + '</span>';
        if (sit === 'pendente') return '<span class="bn-bolsa-status">' + esc(tr('Pendente')) + '</span>';
        if (sit === 'adimplente') return '<span class="bn-bolsa-status ativa">' + esc(tr('Adimplente')) + '</span>';
        return '<span class="bn-bolsa-status sem">—</span>';
    }

    function renderLinha(b) {
        const v = VINCULO_LABEL[txt(b.vinculo).toLowerCase()] || VINCULO_LABEL.externo;
        const pend = !b.cadastro_completo || !b.orcid || !b.lattes;
        const projs = Array.isArray(b.projetos) && b.projetos.length
            ? b.projetos
            : (txt(b.projeto).trim() ? [txt(b.projeto).trim()] : []);

        const projeto = projs.length
            ? '<div class="bn-projetos-cell">' + projs.slice(0, 2).map(p => '<span class="bn-chip" title="' + esc(p) + '">' + esc(p) + '</span>').join('') + '</div>'
            : '<span class="bn-bolsa-status sem">—</span>';

        const bolsaTxt = txt(b.bolsa).trim()
            || ((Array.isArray(b.pedidos) && b.pedidos.length) ? tr('Pedido de custeio (%{n})', { n: b.pedidos.length }) : '');
        const bolsa = bolsaTxt
            ? '<span class="bn-bolsa-status ' + esc(statusBolsa(b)) + '">' + esc(bolsaTxt) + '</span>'
            : '<span class="bn-bolsa-status sem">—</span>';

        const statusCad = b.cadastro_completo
            ? '<span class="bn-status-cad ok">' + esc(tr('Completo')) + '</span>'
            : '<span class="bn-status-cad pend">' + esc(tr('Pendente em Meus dados')) + '</span>';

        return '<tr data-id="' + esc(b.id) + '" class="' + (pend ? 'bn-pendente' : '') + '">'
            + '<td>'
              + '<div class="bn-nome-cell">'
                + '<span class="bn-avatar" data-style-bg="' + cor(corAvatar(b.nome), AVATAR_PALETA[0]) + '">' + esc(iniciais(b.nome)) + '</span>'
                + '<span>' + esc(b.nome) + '</span>'
              + '</div>'
            + '</td>'
            + '<td><span class="bn-chip ' + v.cls + '">' + esc(v.label) + '</span></td>'
            + '<td>' + esc(b.ies || '—') + '</td>'
            + '<td>' + esc(b.ppg || b.codigo_sucupira_ppg || '—') + '</td>'
            + '<td>' + projeto + '</td>'
            + '<td>' + (b.orcid ? '<i class="fi fi-rr-check bn-check-icon ok" aria-hidden="true"></i>' : '<i class="fi fi-rr-cross bn-check-icon miss" aria-hidden="true"></i>') + '</td>'
            + '<td>' + (b.lattes ? '<i class="fi fi-rr-check bn-check-icon ok" aria-hidden="true"></i>' : '<i class="fi fi-rr-cross bn-check-icon miss" aria-hidden="true"></i>') + '</td>'
            + '<td>' + bolsa + '</td>'
            + '<td>' + statusCad + '</td>'
            + '<td><div class="bn-diversidade-cell">' + renderDiversidade(b) + '</div></td>'
            + '<td>' + colDadosBancariosLgpd(b) + '</td>'
            + '<td>' + colSeguroSaude(b) + '</td>'
            + '<td>' + colRetornoIntersticio(b) + '</td>'
            + '<td>' + colPrestacaoContasGru(b) + '</td>'
            + '</tr>';
    }

    function renderTabela() {
        const body = document.getElementById('bn-tabela-body');
        const wrap = document.getElementById('bn-tabela-wrap');
        const estEl = document.getElementById('bn-tabela-estado');
        const contagem = document.getElementById('bn-contagem');
        if (!body) return;

        if (!estado.carregado) {
            if (estEl) { estEl.hidden = false; carregando(estEl, tr('Carregando beneficiários…')); }
            if (wrap) wrap.hidden = true;
            return;
        }

        const lista = estado.itens.filter(aplica);
        if (contagem) {
            contagem.textContent = lista.length === estado.itens.length
                ? (lista.length === 1 ? tr('1 registro') : tr('%{n} registros', { n: lista.length }))
                : tr('%{n} de %{t} registros', { n: lista.length, t: estado.itens.length });
        }

        if (!lista.length) {
            if (wrap) wrap.hidden = true;
            if (estEl) {
                estEl.hidden = false;
                estEl.innerHTML = '<p class="cgt-sem-registro cgt-sem-registro--pad">'
                    + '<i class="fi fi-rr-search-alt" aria-hidden="true"></i>'
                    + '<span>' + esc(tr('Nenhum beneficiário corresponde aos filtros selecionados')) + '</span>'
                    + '</p>';
            }
            return;
        }

        if (estEl) { estEl.hidden = true; estEl.innerHTML = ''; }
        if (wrap) wrap.hidden = false;
        body.innerHTML = lista.map(renderLinha).join('');
    }

    function dlItem(rotulo, valor) {
        return '<div><dt>' + esc(rotulo) + '</dt><dd>' + esc(valor || '—') + '</dd></div>';
    }

    function abrirDetalhe(b) {
        const dlg = document.getElementById('bn-detalhe-dialog');
        const tit = document.getElementById('bn-det-titulo');
        const sub = document.getElementById('bn-det-sub');
        const body = document.getElementById('bn-det-body');
        const footer = document.getElementById('bn-det-footer');
        if (!dlg || !body || !footer) return;

        if (tit) tit.textContent = b.nome || tr('Ficha do Beneficiário');
        if (sub) {
            sub.textContent = [
                b.ies,
                (VINCULO_LABEL[txt(b.vinculo).toLowerCase()] || {}).label || b.vinculo,
                b.cadastro_completo ? tr('Cadastro completo') : tr('Pendente em Meus dados'),
            ].filter(Boolean).join(' · ');
        }

        const endBr = [b.endereco_brasil, b.cidade_brasil, b.uf_brasil, b.cep_brasil].filter(Boolean).join(' — ');
        const bolsas = Array.isArray(b.bolsas) ? b.bolsas : [];
        const pedidos = Array.isArray(b.pedidos) ? b.pedidos : [];
        const anexos = Array.isArray(b.anexos_ficha) ? b.anexos_ficha : [];
        const vinculoIds = new Set([
            ...bolsas.map(bl => String(bl.id || '')),
            ...pedidos.map(p => String(p.id || '')),
        ].filter(Boolean));
        const ocorrenciasBen = (estado.ocorrencias || []).filter(oc => vinculoIds.has(String(oc.vinculo_id || '')));

        body.innerHTML = ''
            + '<div class="bn-det-secao">'
              + '<h4>' + esc(tr('Identificação e contato')) + '</h4>'
              + '<dl class="bn-det-grid">'
                + dlItem(tr('E-mail (domicílio eletrônico)'), b.email)
                + dlItem(tr('Telefone'), b.telefone)
                + dlItem(tr('CPF'), b.cpf_mascarado || (b.cpf_registrado ? '***.***.***-**' : ''))
                + dlItem(tr('Passaporte'), b.passaporte)
                + dlItem(tr('Data de nascimento'), b.data_nascimento ? fmtData(b.data_nascimento) : '')
                + dlItem(tr('Nacionalidade'), b.nacionalidade)
                + dlItem(tr('País de residência'), b.pais_residencia)
              + '</dl>'
            + '</div>'
            + '<div class="bn-det-secao">'
              + '<h4>' + esc(tr('Vínculo, PPG e identificação acadêmica')) + '</h4>'
              + '<dl class="bn-det-grid">'
                + dlItem(tr('IES'), b.ies)
                + dlItem(tr('PPG'), b.ppg || b.codigo_sucupira_ppg)
                + dlItem(tr('Regime de vínculo'), REGIME_LABEL[b.regime_vinculo] || b.regime_vinculo)
                + dlItem(tr('Aposentado'), b.aposentado ? tr('Sim') : tr('Não'))
                + dlItem(tr('Titulação doutorado'), b.data_titulacao_doutorado ? fmtData(b.data_titulacao_doutorado) : '')
                + dlItem(tr('Situação migratória'), b.situacao_migratoria)
                + dlItem('ORCID', b.orcid ? (b.orcid + (b.orcid_valido ? ' (' + tr('validado') + ')' : '')) : '')
                + dlItem('Lattes', b.lattes)
                + dlItem(tr('Afiliação ORCID'), b.orcid_afiliacao_atual)
              + '</dl>'
              + ((Array.isArray(b.orcid_divergencias) && b.orcid_divergencias.length)
                  ? '<div class="bn-alerta-ies mt-2"><i class="fi fi-rr-exclamation" aria-hidden="true"></i><span>'
                    + esc(tr('Divergências ORCID para revisão do Comitê Administrativo: %{lista}', { lista: b.orcid_divergencias.join('; ') }))
                    + '</span></div>'
                  : '')
            + '</div>'
            + '<div class="bn-det-secao">'
              + '<h4>' + esc(tr('Endereços, dados bancários e procurador')) + '</h4>'
              + '<dl class="bn-det-grid">'
                + dlItem(tr('Endereço no Brasil'), endBr)
                + dlItem(tr('Endereço profissional'), b.endereco_profissional)
                + dlItem(tr('Instituição no exterior'), b.instituicao_exterior)
                + dlItem(tr('Endereço no exterior'), b.endereco_exterior)
                + dlItem(tr('Dados bancários (opcional)'), temDadosBancarios(b) ? (b.banco + ' · Ag. ' + b.agencia + ' · C/C ' + b.conta) : tr('Não informado (opcional)'))
                + dlItem(tr('Procurador no Brasil'), b.procurador_nome ? (b.procurador_nome + (b.procurador_documento ? ' (' + b.procurador_documento + ')' : '')) : '')
                + dlItem(tr('Domicílio eletrônico'), b.aceite_domicilio_eletronico ? tr('Aceito') : tr('Pendente'))
                + dlItem(tr('Consentimento LGPD'), b.data_consentimento ? fmtData(b.data_consentimento) : tr('Pendente'))
              + '</dl>'
            + '</div>'
            + '<div class="bn-det-secao">'
              + '<h4>' + esc(tr('Diversidade e ações afirmativas')) + '</h4>'
              + '<dl class="bn-det-grid">'
                + dlItem(tr('Gênero'), GENERO_LABEL[generoDe(b)] || b.genero)
                + dlItem(tr('PcD'), PCD_LABEL[txt(b.pcd).toLowerCase()] || b.pcd)
                + dlItem(tr('Raça / Cor'), RACA_LABEL[txt(b.raca_cor).toLowerCase()] || b.raca_cor)
                + dlItem(tr('Faixa socioeconômica'), b.faixa_socioeconomica)
                + dlItem(tr('Ações afirmativas'), b.beneficiario_acoes_afirmativas === true ? tr('Sim') : (b.beneficiario_acoes_afirmativas === false ? tr('Não') : tr('Não declarado')))
              + '</dl>'
            + '</div>'
            + (bolsas.length
                ? '<div class="bn-det-secao"><h4>' + esc(tr('Bolsas vinculadas')) + '</h4><ul class="bn-det-lista">'
                  + bolsas.map(bl => '<li><strong>' + esc(bl.modalidade_label || bl.modalidade) + '</strong> · '
                    + esc([
                        bl.tipo_fluxo,
                        bl.instituicao_id,
                        bl.status,
                        bl.pais_destino || bl.pais_origem,
                        bl.projeto_titulo,
                        bolsaTemApolice(bl) ? tr('Apólice entregue') : tr('Apólice pendente'),
                    ].filter(Boolean).join(' · '))
                    + '</li>').join('')
                  + '</ul></div>'
                : '')
            + (ocorrenciasBen.length
                ? '<div class="bn-det-secao"><h4>' + esc(tr('Histórico de ocorrências (Form 9.12)')) + '</h4><ul class="bn-det-lista">'
                  + ocorrenciasBen.map(oc => '<li><strong>' + esc(oc.tipo_ocorrencia || tr('Ocorrência')) + '</strong> · '
                    + esc([
                        oc.data_ocorrencia ? fmtData(oc.data_ocorrencia) : '',
                        oc.fora_do_prazo ? tr('Fora do prazo') : '',
                        oc.gru_numero ? ('GRU ' + oc.gru_numero) : '',
                        oc.valor_devolucao != null ? fmtMoeda(oc.valor_devolucao) : '',
                        oc.justificativa,
                    ].filter(Boolean).join(' · '))
                    + '</li>').join('')
                  + '</ul></div>'
                : '')
            + (pedidos.length
                ? '<div class="bn-det-secao"><h4>' + esc(tr('Pedidos vinculados')) + '</h4><ul class="bn-det-lista">'
                  + pedidos.map(p => '<li><strong>' + esc(p.item || p.rubrica || p.id) + '</strong> · '
                    + esc([p.status, p.ano, p.valor != null ? fmtMoeda(p.valor) : '', p.projeto_titulo].filter(Boolean).join(' · '))
                    + '</li>').join('')
                  + '</ul></div>'
                : '')
            + (anexos.length
                ? '<div class="bn-det-secao"><h4>' + esc(tr('Documentos anexados')) + '</h4><ul class="bn-det-lista">'
                  + anexos.map(a => '<li><strong>' + esc(a.rotulo) + ':</strong> <a href="/api/files/' + esc(a.arquivo_id) + '" target="_blank" rel="noopener">' + esc(a.nome_original) + '</a></li>').join('')
                  + '</ul></div>'
                : '');

        const linkMeusDados = window.location.origin + baseRedeUrl() + 'meus-dados';
        footer.innerHTML = ''
            + '<span class="bn-det-feedback" id="bn-det-feedback" role="status" aria-live="polite"></span>'
            + '<div class="bn-det-acoes">'
              + '<button type="button" class="gv-btn" id="bn-det-copiar">'
                + '<i class="fi fi-rr-link" aria-hidden="true"></i> ' + esc(tr('Copiar link de Meus dados'))
              + '</button>'
              + ((!b.cadastro_completo && b.email)
                  ? '<button type="button" class="gv-btn gv-btn--primario" id="bn-det-lembrete">'
                      + '<i class="fi fi-rr-envelope" aria-hidden="true"></i> ' + esc(tr('Reenviar lembrete'))
                    + '</button>'
                  : '')
            + '</div>';

        const feedback = document.getElementById('bn-det-feedback');
        document.getElementById('bn-det-copiar')?.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(linkMeusDados);
                if (feedback) {
                    feedback.textContent = tr('Link copiado para a área de transferência.');
                    feedback.className = 'bn-det-feedback ok';
                }
            } catch (_) {
                if (feedback) {
                    feedback.textContent = linkMeusDados;
                    feedback.className = 'bn-det-feedback';
                }
            }
        });

        const btnLemb = document.getElementById('bn-det-lembrete');
        if (btnLemb) {
            btnLemb.addEventListener('click', async () => {
                btnLemb.disabled = true;
                if (feedback) {
                    feedback.textContent = tr('Enviando lembrete…');
                    feedback.className = 'bn-det-feedback';
                }
                try {
                    const token = localStorage.getItem('cgt_token');
                    const res = await fetch('/api/membros/' + encodeURIComponent(redeSlug()) + '/beneficiarios/' + encodeURIComponent(b.id) + '/lembrete', {
                        method: 'POST',
                        headers: token ? { Authorization: 'Bearer ' + token } : {},
                        credentials: 'same-origin',
                    });
                    const bodyRes = await res.json().catch(() => ({}));
                    if (!res.ok) throw new Error(bodyRes.detail || tr('Falha ao enviar lembrete.'));
                    if (feedback) {
                        feedback.textContent = bodyRes.mensagem || tr('Lembrete enviado com sucesso.');
                        feedback.className = 'bn-det-feedback ok';
                    }
                } catch (err) {
                    if (feedback) {
                        feedback.textContent = err && err.message ? err.message : tr('Erro ao enviar lembrete.');
                        feedback.className = 'bn-det-feedback erro';
                    }
                } finally {
                    btnLemb.disabled = false;
                }
            });
        }

        window.CGT.abrirDialog(dlg);
    }

    function renderAll() {
        const secRot = document.getElementById('bn-roteiro');
        const paineis = document.getElementById('bn-paineis');
        const tabSec = document.getElementById('bn-secao-tabela');

        if (estado.carregado && !estado.itens.length) {
            renderRoteiro();
            return;
        }

        if (secRot) { secRot.hidden = true; secRot.innerHTML = ''; }
        if (paineis) paineis.hidden = !estado.carregado;
        if (tabSec) tabSec.hidden = false;

        if (estado.carregado) {
            renderPainelProntidao(estado.itens);
            renderPainelCobertura(estado.itens);
            renderPainelBolsas(estado.itens);
            renderPainelDiversidade(estado.itens);
            renderPainelAcademico(estado.itens);
        }
        atualizarBtnLimpar();
        renderTabela();
    }

    async function init() {
        bindFiltros();
        const qs = (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.queryString === 'function')
            ? window.CGT_FILTROS_GLOBAIS.queryString()
            : '';
        if (qs && window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.obter === 'function') {
            const fg = window.CGT_FILTROS_GLOBAIS.obter();
            if (fg && fg.ies !== undefined && estado.filtros) estado.filtros.ies = fg.ies || '';
        }
        renderAll();

        const redeId = redeSlug();
        const token = localStorage.getItem('cgt_token');
        const hdrs = token ? { Authorization: 'Bearer ' + token } : {};
        const [itens, diag, cobertura145, ocorrencias] = await Promise.all([
            carregar('beneficiarios').catch(() => []),
            carregar('diagnostico').catch(() => []),
            redeId
                ? fetch('/api/indicadores/' + encodeURIComponent(redeId) + '/cobertura-item-14-5', { headers: hdrs })
                    .then(r => (r.ok ? r.json() : null))
                    .catch(() => null)
                : Promise.resolve(null),
            redeId
                ? fetch('/api/ocorrencias/' + encodeURIComponent(redeId), { headers: hdrs })
                    .then(r => (r.ok ? r.json() : []))
                    .catch(() => [])
                : Promise.resolve([]),
        ]);
        estado.cobertura145 = cobertura145;
        estado.ocorrencias = Array.isArray(ocorrencias) ? ocorrencias : [];

        const listaIes = [];
        const vistas = new Set();
        (Array.isArray(diag) ? diag : []).forEach(d => {
            const sigla = txt(d && (d.sigla || d.ies || d.id)).trim();
            if (sigla && !vistas.has(sigla.toUpperCase())) {
                vistas.add(sigla.toUpperCase());
                listaIes.push(sigla);
            }
        });
        estado.iesRede = listaIes;

        const ordenados = Array.isArray(itens) ? itens.slice() : [];
        ordenados.sort((a, b) => txt(a.nome).localeCompare(txt(b.nome), 'pt-BR'));

        estado.itens = ordenados;
        estado.carregado = true;

        popularSelectIes();
        popularSelectPpg();
        popularSelectModalidade();
        renderAll();
        document.dispatchEvent(new CustomEvent('cgt-pagina-pronta'));
    }

    if (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.aoMudar === 'function') {
        window.CGT_FILTROS_GLOBAIS.aoMudar(() => init());
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
