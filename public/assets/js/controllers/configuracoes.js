
(() => {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);
    const { carregar, esc, carregando } = window.CGT;

    const PAPEIS_ADMIN = ['comite_administrativo', 'comite_gestor', 'plataforma'];

    const estado = { dados: {}, uid: null, papel: null,
                     liberado: false, sessao: null, rede: null,
                     instituicoes: [],
                     temaPpgs: [],

                     cadastroAberto: new Set(), salvou: null,

                     vigenciaAberta: false,
                     orcPaginacao: {},
                     planosPaginacao: { pagina: 1, acumulado: false },
                     abaAtiva: (function () {
                         try {
                             const n = parseInt(new URLSearchParams(window.location.search).get('aba'), 10);
                             return n >= 1 && n <= 3 ? n - 1 : 0;
                         } catch (_) { return 0; }
                     })() };

    const COLECOES = ['membros', 'temas', 'planos', 'projetos',
                      'diagnostico', 'orcamento', 'termos', 'reunioes'];

    function abaDaColecao(colecao) {
        if (colecao === 'diagnostico' || colecao === 'temas') return 0;
        if (colecao === 'orcamento') return 1;
        if (colecao === 'termos' || colecao === 'reunioes') return 2;
        return 0;
    }

    function podeCadastrar() {
        return estado.papel === 'comite_administrativo'
            || estado.papel === 'comite_gestor'
            || estado.plataforma === true;
    }

    async function resolverSessao() {

        const doGate = window.CGT_GATE && await window.CGT_GATE.pronta.catch(() => null);
        if (doGate) {
            estado.sessao = doGate;
            estado.uid = doGate.uid;
            estado.papel = doGate.papel;
            estado.plataforma = doGate.plataforma;
            estado.liberado = PAPEIS_ADMIN.indexOf(doGate.papel) >= 0 || doGate.plataforma;
            return;
        }
        const sessaoLocal = localStorage.getItem('cgt_sessao');
        if (sessaoLocal) {
            try {
                const s = JSON.parse(sessaoLocal);
                estado.sessao = s;
                estado.uid = s.uid || s.email;
                estado.papel = s.papel;
                estado.plataforma = !!s.plataforma;
                estado.liberado = PAPEIS_ADMIN.indexOf(s.papel) >= 0 || estado.plataforma;
                return;
            } catch (_) {}
        }
    }

    const BLOCOS = [];

    function renderNominal() {
        const host = document.getElementById('cf-nominal');
        if (!host) return;

        if (!estado.liberado) {
            host.hidden = false;
            host.innerHTML = ''
                + '<div class="cf-restrito">'
                  + '<i class="fi fi-rr-lock" aria-hidden="true"></i>'
                  + '<div>'
                    + '<strong>' + esc(tr('Dados nominais restritos ao Comitê Administrativo.')) + '</strong>'
                    + '<p>' + esc(tr('Nome, CPF, passaporte, e-mail, situação de adimplência e os campos de diversidade são pessoais — parte deles sensíveis pela LGPD. Quem precisa completar o próprio cadastro recebe link por e-mail; quem precisa do conjunto pede ao Comitê Administrativo.')) + '</p>'
                    + '<p class="cf-restrito-tec">'
                      + esc(estado.uid
                         ? tr('Sessão ativa como %{papel}.', { papel: window.CGT.papelLabel(estado.papel) || tr('sem papel na rede') })
                         : tr('Sem sessão nesta página.'))
                    + '</p>'
                  + '</div>'
                + '</div>';
            return;
        }

        host.innerHTML = '';
        if (!BLOCOS.length) {
            host.hidden = true;
            return;
        }
        host.hidden = false;
        BLOCOS.forEach((b, i) => {
            const sec = document.createElement('section');
            sec.className = 'dm-bloco';
            sec.id = 'cf-bloco-' + i;
            host.appendChild(sec);
            window.CGT_TABELA.render(sec, Object.assign({}, b, {
                docs: estado.dados[b.colecao] || [],
                sessao: estado.sessao,
                aoSalvar: recarregar,
            }));
        });
    }

    function renderRestrito() {
        ['cf-rede', 'cf-implantacao', 'cf-membros'].forEach(id => {
            const el = document.getElementById(id);
            if (el) { el.innerHTML = ''; el.hidden = true; }
        });
        const host = document.getElementById('cf-nominal');
        if (!host) return;
        host.innerHTML = ''
            + '<div class="cf-restrito"><i class="fi fi-rr-lock" aria-hidden="true"></i><div>'
              + '<strong>' + esc(tr('Configurações são do Comitê Administrativo.')) + '</strong>'
              + '<p>' + esc(tr('Aqui ficam o cadastro de membros e os dados nominais dos beneficiários — nome, CPF, passaporte e os campos de diversidade, parte deles sensíveis pela LGPD.')) + '</p>'
              + '<p class="cf-restrito-tec">'
                + esc(estado.uid
                   ? tr('Sessão ativa como %{papel}.', { papel: window.CGT.papelLabel(estado.papel) || tr('sem papel na rede') })
                   : tr('Sem sessão nesta página.'))
              + '</p>'
            + '</div></div>';
    }

    const IMPLANTACAO = [
        {
            colecao: 'diagnostico', titulo: tr('IES da Rede'),

            singular: tr('instituição'), plural: tr('instituições'), acao: tr('IES'), rotulo: 'sigla',

            campos: ['sigla', 'papel'],

            chave: 'sigla',

            obrigatorios: ['sigla', 'papel'],
            lista: 'instituicoes',
            labels: {
                sigla: tr('Instituição'),
                papel: tr('Papel na rede'),
            },
            tipos: {
                papel: [
                    { valor: 'associada', label: tr('Associada') },
                    { valor: 'coordenadora', label: tr('Coordenadora') },
                ],
            },
        },
        {
            colecao: 'temas', titulo: tr('Temas estratégicos'),
            singular: tr('tema'), plural: tr('temas'), rotulo: 'nome',
            campos: ['nome', 'coordenador'],
            obrigatorios: ['nome'],
            labels: { nome: tr('Nome do tema'), coordenador: tr('Coordenador do tema') },
            dicas: {
                nome: tr('Use o nome do tema como está na proposta.'),
                coordenador: tr('Pode ser definido depois.'),
            },
            placeholders: { nome: tr('Ex.: Saúde Única'), coordenador: tr('Nome ou e-mail') },
            chave: 'nome',
            completa: { onde: tr('Plano de Ação'), href: '../plano-acao/' },
            porque: tr('O tema precisa existir antes de alguém coordená-lo.'),
        },
        {
            colecao: 'orcamento', titulo: tr('Orçamento da Rede'),
            singular: tr('linha'), plural: tr('linhas'), rotulo: 'aprovado', acao: tr('orçamento'),
            painel: 'orcamento',
            completa: { onde: tr('Orçamento'), href: '../orcamento/' },
        },
        {
            colecao: 'planos', titulo: tr('Plano de Ação'),
            singular: tr('ação'), plural: tr('ações'), acao: tr('Ação'), rotulo: 'titulo', depende: 'temas',
            campos: ['titulo', 'tema', 'responsavel'],
            obrigatorios: ['titulo', 'tema'],
            labels: {
                titulo: tr('Título da Ação / Projeto'),
                tema: tr('Tema Estratégico'),
                responsavel: tr('Responsável'),
            },
            dicas: {
                titulo: tr('Ação estratégica ou projeto da rede vinculado ao tema'),
                tema: tr('Tema ao qual esta ação pertence'),
                responsavel: tr('Coordenador ou pesquisador responsável'),
            },
            lista: 'temas',
            completa: { onde: tr('Plano de Ação'), href: '../plano-acao/' },
            porque: tr('As ações do plano de ação pertencem a um tema — cadastre os temas primeiro.'),
        },
        {
            colecao: 'termos', titulo: tr('Termo de outorga'),
            singular: tr('termo'), plural: tr('termos'), rotulo: 'tipo',

            // arquivo_id: é a coluna do termo (a API descarta "arquivo" em silêncio).
            campos: ['tipo', 'parte_id', 'data_assinatura', 'arquivo_id'],
            obrigatorios: ['tipo', 'data_assinatura', 'arquivo_id'],
            labels: {
                tipo: tr('Termo'), parte_id: tr('Instituição associada'),
                data_assinatura: tr('Data de assinatura'), arquivo_id: tr('PDF assinado'),
            },

            // "Rótulo — Anexo": o segmentado mostra o anexo como sub-rótulo.
            tipos: {
                tipo: [
                    { valor: 'adesao_coordenadora',
                      label: tr('Da coordenadora — Anexo VIII') },
                    { valor: 'adesao_associada',
                      label: tr('De associada — Anexo IX') },
                ],
            },

            dicas: { data_assinatura: '' },
            porque: tr('A data de assinatura é o que faz o sistema calcular TODOS os prazos da Rede.'),
        },
        {
            colecao: 'reunioes', titulo: tr('Ata de reunião do Comitê Gestor'),
            singular: tr('ata'), plural: tr('atas'), acao: tr('ata'), rotulo: 'data',
            campos: ['data', 'data_envio_capes', 'pauta', 'arquivo_id'],
            obrigatorios: ['data', 'arquivo_id'],
            labels: {
                data: tr('Data da reunião'),
                data_envio_capes: tr('Envio à CAPES'),
                pauta: tr('Pauta e deliberações'),
                arquivo_id: tr('PDF da ata assinada'),
            },
            // A dica do envio vai abaixo do par de datas (ajustarModalAta).
            dicas: { data: '', data_envio_capes: '', pauta: '' },
            placeholders: { pauta: tr('Principais assuntos e decisões da reunião') },
            porque: tr('A ata da primeira reunião do Comitê Gestor comprova o início das atividades da Rede (Edital 13/2025, item 25.3).'),
        },
    ];

    function camposBasicos(colecao, nomes, escopo) {
        const cat = window.CGT_CAMPOS_DE && window.CGT_CAMPOS_DE(colecao);
        const porNome = {};
        ((cat && cat.campos) || []).forEach(c => { porNome[c.nome] = c; });
        return nomes
            .filter(n => !(n in escopo))
            .map(n => porNome[n] || {
                nome: n, label: window.CGT_TABELA.rotulo(n),
            });
    }

    function comOpcoes(campos, nome, opcoes, extras) {
        return campos.map(c => (c.nome === nome
            ? Object.assign({}, c, { tipo: 'select', opcoes: opcoes, dica: '' },
                            extras || {})
            : c));
    }

    function comoArquivo(campos, b) {
        const ehTermos = b.colecao === 'termos';
        return campos.map(c => ((c.nome === 'arquivo_id' || c.nome === 'arquivo' || c.nome === 'arquivo_ata')
            ? Object.assign({}, c, {
                tipo: 'arquivo',
                label: (b.labels && b.labels[c.nome]) || tr('PDF assinado'),
                accept: 'application/pdf',
                // A dica do catálogo ("PDF da ata"...) repetiria a do campo.
                dica: '',
                // Termos: 5 MB, o mesmo limite da API (storage_service, Edital 20.2).
                maxBytes: ehTermos ? 5 * 1024 * 1024 : undefined,
                dicaArquivo: ehTermos
                    ? tr('PDF com as assinaturas do dirigente máximo e do pró-reitor, até 5 MB.')
                    : tr('PDF, até 10 MB.'),
                obrigatorio: (b.obrigatorios || []).indexOf(c.nome) >= 0,
                largo: true,
            })
            : c));
    }

    function chave(s) {
        return String(s || '')
            .normalize('NFD').replace(/[̀-ͯ]/g, '')
            .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    }

    function redeDoEdital(redes) {
        const alvos = [chave(window.CGT.REDE),
                       chave(estado.rede && estado.rede.sigla),
                       chave(estado.rede && estado.rede.nome)].filter(Boolean);
        if (!alvos.length) return null;

        let melhor = null;
        (redes || []).forEach(r => {
            const palavras = chave(r.nome).split(' ');
            let pontos = 0;
            alvos.forEach((a, i) => {
                if (!a) return;

                if (palavras.indexOf(a) >= 0) pontos += (i < 2 ? 10 : 4);
                else if (a.length > 3 && chave(r.nome).indexOf(a) >= 0) pontos += 2;
            });
            if (!pontos) return;
            if (!melhor || pontos > melhor.pontos
                || (pontos === melhor.pontos && r.nome.length < melhor.r.nome.length)) {
                melhor = { r: r, pontos: pontos };
            }
        });
        return melhor ? melhor.r : null;
    }

    function sugestaoHTML(doEdital, jaTemBruto) {
        if (!doEdital || !doEdital.instituicoes) return '';
        // A sigla do edital nem sempre bate letra a letra com a cadastrada
        // ("IF Goiano" × "IFGOIANO"): compara sem acento, caixa, espaço e
        // pontuação, senão a IES já cadastrada aparece como pendente.
        const sigNorm = s => chave(s).replace(/ /g, '');
        const normCadastradas = new Set([...jaTemBruto].map(sigNorm).filter(Boolean));
        const jaTem = { has: s => normCadastradas.has(sigNorm(s)) };
        const faltam = doEdital.instituicoes.filter(s => !jaTem.has(s));
        if (!faltam.length) return '';

        const porSigla = {};
        (estado.instituicoes || []).forEach(i => { porSigla[i.sigla] = i; });

        return ''
            + '<div class="cf-sugestao">'
              + '<div class="cf-sugestao-cab">'
                + '<strong>' + esc(tr('O edital diz que esta rede tem %{n} instituições.', { n: doEdital.instituicoes.length })) + '</strong> '
                + '<span>' + esc(tr('Confira e cadastre as que faltam.')) + '</span>'
              + '</div>'

              + '<p class="cf-sugestao-fonte">' + esc(tr('Rede %{num} — %{nome}', { num: doEdital.numero, nome: doEdital.nome })) + '</p>'
              + '<div class="cf-sugestao-itens">'
                + doEdital.instituicoes.map(sigla => {
                    const info = porSigla[sigla];
                    const nome = info ? info.nome : '';
                    if (jaTem.has(sigla)) {
                        return '<span class="cf-sug-item cf-sug-ok" title="' + esc(nome) + '">'
                            + esc(tr('%{sigla} · cadastrada', { sigla })) + '</span>';
                    }
                    return '<button type="button" class="cf-sug-item cf-sug-add"'
                        + ' data-sigla="' + esc(sigla) + '" title="' + esc(nome) + '">'
                        + esc(sigla) + '</button>';
                }).join('')
              + '</div>'
            + '</div>';
    }

    function opcoesDoBloco(b) {
        if (b.lista === 'instituicoes') {
            return (estado.instituicoes || []).map(i => ({
                valor: i.sigla, label: i.sigla + ' — ' + i.nome,
            }));
        }
        if (b.lista === 'temas') {
            return (estado.dados.temas || [])
                .map(t => t.nome).filter(Boolean);
        }
        return null;
    }

    function opcoesIesDoTermo() {
        const rede = iesDaRede().filter(i => String(i.papel || '').toLowerCase() !== 'coordenadora');
        let lista = rede.map(i => ({
            valor: i.sigla, label: i.nome ? i.sigla + ' — ' + i.nome : i.sigla,
        }));
        if (!lista.length) {
            const previstas = (estado.doEdital && estado.doEdital.instituicoes) || [];
            const nomes = {};
            (estado.instituicoes || []).forEach(i => { nomes[i.sigla] = i.nome; });
            lista = previstas.map(sigla => ({
                valor: sigla, label: nomes[sigla] ? sigla + ' — ' + nomes[sigla] : sigla,
            }));
        }
        return lista;
    }

    // Quem já tem termo de adesão: a coordenadora (Anexo VIII) e cada associada (Anexo IX).
    // "completo" = não há termo de adesão a cadastrar (o botão some).
    function situacaoTermos() {
        const termos = estado.dados.termos || [];
        const siglaDe = t => String(t.ies_parte || t.parte_id || t.ies || '');
        const coordComTermo = termos.some(t => t.tipo === 'adesao_coordenadora');
        const siglasComTermo = new Set(termos
            .filter(t => t.tipo === 'adesao_associada').map(siglaDe).filter(Boolean));
        const associadas = opcoesIesDoTermo().map(o => o.valor);
        const livres = associadas.filter(s => !siglasComTermo.has(s)).length;
        return {
            coord: siglaCoordenadora(),
            coordComTermo: coordComTermo,
            siglasComTermo: siglasComTermo,
            associadas: associadas.length,
            associadasLivres: livres,
            completo: coordComTermo && livres === 0,
        };
    }

    function siglaCoordenadora() {
        const c = (estado.dados.diagnostico || []).find(
            i => String(i.papel || '').toLowerCase() === 'coordenadora');
        return c ? (c.sigla || c.id || '') : '';
    }

    function derivarDoBloco(b, docEdicao) {
        if (b.colecao === 'termos') {
            return (dados) => {
                if (!dados) return null;
                // Sem a dupla assinatura (dirigente máximo e pró-reitor) o banco recusa
                // termo de adesão "assinado"/"enviado"/"vigente" (ck_termos_adesao_dupla_assinatura):
                // o modal não coleta as assinaturas, então grava "pendente".
                const duplaOk = !!(docEdicao && docEdicao.assinatura_dirigente_maximo
                    && docEdicao.assinatura_pro_reitor);
                const situacao = duplaOk ? {} : { status: 'pendente' };
                // Edição: tipo e instituição não mudam (não estão no formulário).
                if (docEdicao) return Object.assign({ parte_tipo: 'ies' }, situacao);
                const sigla = dados.tipo === 'adesao_associada' ? dados.parte_id : siglaCoordenadora();
                // ies_parte preenchido ativa o índice único (rede, tipo, ies_parte): sem termo duplicado.
                return Object.assign({ parte_tipo: 'ies' },
                    sigla ? { parte_id: sigla, ies: sigla, ies_parte: sigla } : {}, situacao);
            };
        }
        if (b.colecao === 'planos') {
            return (dados) => {
                if (!dados) return null;
                return {
                    tema_nome: dados.tema || dados.tema_nome,
                    tema: dados.tema || dados.tema_nome,
                };
            };
        }
        if (b.colecao === 'reunioes') {
            return (dados) => {
                if (!dados) return null;
                const extra = {
                    instancia: dados.instancia || (docEdicao && docEdicao.instancia) || 'comite_gestor',
                    data_envio_capes: dados.data_envio_capes || dados.data || '',
                };
                // 1ª reunião: só a primeira ata da rede. Na edição, mantém o que está gravado.
                if (!docEdicao) extra.primeira_reuniao = !temPrimeiraReuniao();
                return extra;
            };
        }
        if (b.lista !== 'instituicoes') return null;
        return (dados) => {
            const escolhida = (estado.instituicoes || []).find(
                i => String(i.sigla) === String(dados.sigla));
            if (!escolhida) return null;

            const completado = { nome_completo: escolhida.nome, ies: escolhida.sigla };
            if (escolhida.uf) completado.uf = escolhida.uf;
            if (escolhida.municipio) completado.municipio = escolhida.municipio;
            return completado;
        };
    }

    function montaARede() {
        const s = estado.sessao;
        return !!s && (s.plataforma === true
            || s.papel === 'comite_gestor'
            || (s.papel === 'comite_administrativo' && s.coordenadora === true));
    }

    const RE_MES = /^\d{4}-(0[1-9]|1[0-2])$/;

    function mesBR(v) {
        if (!v) return '';
        const s = String(v).trim();
        const mIso = /^(\d{4})-(\d{2})/.exec(s);
        if (mIso) return mIso[2] + '/' + mIso[1];
        const mBr = /^(\d{1,2})\/(\d{4})$/.exec(s);
        if (mBr) return mBr[1].padStart(2, '0') + '/' + mBr[2];
        return s;
    }

    function mesISO(v) {
        if (!v) return '';
        const s = String(v).trim();
        const mIso = /^(\d{4})-(0[1-9]|1[0-2])/.exec(s);
        if (mIso) return mIso[1] + '-' + mIso[2];
        const mBr = /^(\d{1,2})\/(\d{4})$/.exec(s);
        if (mBr) {
            const mes = mBr[1].padStart(2, '0');
            const ano = mBr[2];
            const nMes = Number(mes);
            if (nMes >= 1 && nMes <= 12) {
                return ano + '-' + mes;
            }
        }
        return '';
    }

    function validarMesInput(input) {
        const val = String(input.value || '').trim();
        if (!val) {
            input.setCustomValidity('');
            return true;
        }
        const iso = mesISO(val);
        if (!iso) {
            input.setCustomValidity(tr('Mês e ano inválidos (use MM/AAAA)'));
            return false;
        }
        const ano = Number(iso.slice(0, 4));
        if (ano < 1900 || ano > 2100) {
            input.setCustomValidity(tr('Ano inválido'));
            return false;
        }
        input.setCustomValidity('');
        return true;
    }

    function ligarMascaraMesAno(input) {
        if (!input || input._mascaraMesLigada) return;
        input._mascaraMesLigada = true;

        const wrap = input.closest('.fc-data-wrap');
        const btn = wrap && wrap.querySelector('.fc-data-btn');
        const picker = wrap && wrap.querySelector('.fc-data-picker');

        if (picker && picker.type !== 'month') {
            picker.type = 'date';
        }

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Backspace') {
                const selStart = input.selectionStart;
                const selEnd = input.selectionEnd;
                if (selStart === selEnd && selStart > 0 && input.value[selStart - 1] === '/') {
                    e.preventDefault();
                    const val = input.value;
                    const antes = val.slice(0, selStart - 2);
                    const depois = val.slice(selStart);
                    input.value = antes + depois;
                    const newPos = Math.max(0, selStart - 2);
                    input.setSelectionRange(newPos, newPos);
                    input.dispatchEvent(new Event('input', { bubbles: true }));
                }
            }
        });

        input.addEventListener('input', () => {
            let val = input.value;

            if (/^\d{4}-\d{2}/.test(val)) {
                val = mesBR(val);
            }

            if (/^\d\//.test(val)) {
                val = '0' + val;
            }
            const limpo = val.replace(/\D/g, '').slice(0, 6);
            let formatado = limpo;
            if (limpo.length >= 3) {
                formatado = limpo.slice(0, 2) + '/' + limpo.slice(2);
            }

            if (input.value !== formatado) {
                const posAtual = input.selectionStart || 0;
                const diferenca = formatado.length - val.length;
                input.value = formatado;
                const novaPos = Math.max(0, posAtual + diferenca);
                input.setSelectionRange(novaPos, novaPos);
            }

            if (formatado.length === 7) {
                validarMesInput(input);
            } else {
                input.setCustomValidity('');
            }
        });

        input.addEventListener('blur', () => {
            const val = input.value.trim();
            if (!val) {
                input.setCustomValidity('');
                return;
            }
            const m = val.match(/^(\d)\/(\d{4})$/);
            if (m) {
                input.value = '0' + m[1] + '/' + m[2];
            }
            validarMesInput(input);
        });

        if (btn && picker) {
            btn.addEventListener('click', (ev) => {
                ev.preventDefault();
                const iso = mesISO(input.value);
                if (iso) {
                    if (picker.type === 'month') {
                        picker.value = iso;
                    } else {
                        picker.value = iso + '-01';
                    }
                }
                try {
                    if (typeof picker.showPicker === 'function') {
                        picker.showPicker();
                    } else {
                        picker.focus();
                        picker.click();
                    }
                } catch (_) {
                    input.focus();
                }
            });

            picker.addEventListener('change', () => {
                if (picker.value) {
                    input.value = mesBR(picker.value);
                    input.setCustomValidity('');
                    input.dispatchEvent(new Event('input', { bubbles: true }));
                    input.dispatchEvent(new Event('change', { bubbles: true }));
                }
            });
        }
    }

    function informaVigencia() {
        const s = estado.sessao;
        if (!s) return false;
        if (s.plataforma === true) return true;
        if (!s || (s.papel !== 'comite_administrativo' && s.papel !== 'comite_gestor')) return false;
        return s.coordenadora === true
            || !(estado.rede && estado.rede.ies_coordenadora);
    }

    // Vigência efetiva da Rede. O início vem do Termo de Outorga — adesão da
    // coordenadora (Anexo VIII), o mais antigo — e só cai para a vigência
    // informada manualmente (redes.config.vigencia) quando não há termo. O fim
    // vem do termo, ou da vigência manual. Mesma regra de relatorios.js
    // (resolverVigencia); termos de associadas (Anexo IX) nunca definem vigência.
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
            return {
                inicio: iso(termo.vigencia_inicio) || iso(termo.data_assinatura),
                fim: iso(termo.vigencia_fim) || manual.fim || '',
                assinatura: iso(termo.data_assinatura),
                origem: 'termo',
            };
        }
        return { inicio: manual.inicio || '', fim: manual.fim || '', origem: 'manual' };
    }

    function renderVigencia() {
        const host = document.getElementById('cf-rede');
        if (!host) return;
        host.innerHTML = '';

        if (estado.redeIlegivel) {
            return;
        }

        const v = vigenciaEfetiva();
        const temAmbas = !!(v.inicio && v.fim);
        const sufixoTermo = (v.origem === 'termo' && v.assinatura)
            ? ' <span class="cf-vigencia-origem" style="font-weight: 400; opacity: .75;">'
              + esc(tr('(Termo de Outorga assinado em %{data})', { data: window.CGT.fmtData ? window.CGT.fmtData(v.assinatura) : v.assinatura })) + '</span>'
            : '';
        const vigTexto = temAmbas
            ? esc(tr('%{ini} a %{fim}', { ini: mesBR(v.inicio), fim: mesBR(v.fim) })) + sufixoTermo
            : (v.inicio
                ? esc(tr('A partir de %{ini} — término não informado', { ini: mesBR(v.inicio) })) + sufixoTermo
                : esc(tr('Não informada (aguardando Termo de Outorga)')));
        const podeEditar = informaVigencia();
        const idForm = 'cf-vigencia-form';
        const idModal = 'cf-modal-vigencia';

        const wrap = document.createElement('div');
        wrap.className = 'cf-vigencia-wrap';
        wrap.innerHTML = '<header class="cf-vigencia-linha" id="cf-vigencia-linha">'
            + '<span class="cf-vigencia-texto">' + tr('Vigência: <strong>%{vig}</strong>', { vig: vigTexto }) + '</span>'
            + (podeEditar
                ? '<button type="button" class="cf-vigencia-btn-editar" id="cf-btn-toggle-vigencia" data-vigencia aria-haspopup="dialog" title="' + esc(tr('Editar vigência do edital')) + '">'
                  + esc(temAmbas ? tr('Editar') : tr('Definir vigência')) + '</button>'
                : '')
            + '</header>'
            + (podeEditar
                ? '<dialog class="cf-modal mb-modal" id="' + idModal + '" aria-labelledby="cf-modal-tit-vigencia">'
                    + '<div class="cf-modal-caixa mb-modal-caixa">'
                      + '<div class="cf-modal-header mb-modal-header">'
                        + '<div>'
                          + '<h3 id="cf-modal-tit-vigencia">' + esc(tr('Editar Vigência do Edital')) + '</h3>'
                          + '<span class="cf-modal-subt mb-modal-subt">' + esc(tr('Informe o mês e ano de início e fim da vigência da Rede')) + '</span>'
                        + '</div>'
                        + '<button type="button" class="cf-modal-fechar mb-modal-fechar" data-modal-fechar aria-label="' + esc(tr('Fechar modal')) + '">'
                          + '<i class="fi fi-rr-cross" aria-hidden="true"></i>'
                        + '</button>'
                      + '</div>'
                      + '<div class="cf-modal-body mb-modal-body">'
                        + '<form class="mb-form cf-vigencia-form" id="' + idForm + '">'
                          + '<div class="mb-linha">'
                            + '<label>' + esc(tr('Início')) + '<span class="mb-req">*</span>'
                              + '<div class="fc-data-wrap">'
                                + '<input type="text" inputmode="numeric" class="fc-data-campo" name="inicio" required'
                                  + ' placeholder="' + esc(tr('MM/AAAA')) + '" maxlength="7" autocomplete="off"'
                                  + ' value="' + esc(mesBR(v.inicio || '')) + '">'
                                + '<button type="button" class="fc-data-btn" title="' + esc(tr('Abrir calendário')) + '" tabindex="-1" aria-label="' + esc(tr('Abrir calendário')) + '">'
                                  + '<i class="fi fi-rr-calendar" aria-hidden="true"></i></button>'
                                + '<input type="month" class="fc-data-picker" tabindex="-1" aria-hidden="true">'
                              + '</div>'
                            + '</label>'
                            + '<label>' + esc(tr('Fim')) + '<span class="mb-req">*</span>'
                              + '<div class="fc-data-wrap">'
                                + '<input type="text" inputmode="numeric" class="fc-data-campo" name="fim" required'
                                  + ' placeholder="' + esc(tr('MM/AAAA')) + '" maxlength="7" autocomplete="off"'
                                  + ' value="' + esc(mesBR(v.fim || '')) + '">'
                                + '<button type="button" class="fc-data-btn" title="' + esc(tr('Abrir calendário')) + '" tabindex="-1" aria-label="' + esc(tr('Abrir calendário')) + '">'
                                  + '<i class="fi fi-rr-calendar" aria-hidden="true"></i></button>'
                                + '<input type="month" class="fc-data-picker" tabindex="-1" aria-hidden="true">'
                              + '</div>'
                            + '</label>'
                          + '</div>'
                          + '<div class="mb-acoes">'
                            + '<button type="button" class="mb-btn mb-btn-secundario" data-modal-cancelar>' + esc(tr('Cancelar')) + '</button>'
                            + '<button type="submit" class="mb-btn mb-btn-primario">' + esc(tr('Salvar')) + '</button>'
                            + '<span class="mb-status" aria-live="polite"></span>'
                          + '</div>'
                        + '</form>'
                      + '</div>'
                    + '</div>'
                  + '</dialog>'
                : '');
        host.appendChild(wrap);

        if (!podeEditar) return;

        const modal = wrap.querySelector('#' + idModal);
        const form = wrap.querySelector('#' + idForm);
        const status = wrap.querySelector('.mb-status');
        const botao = wrap.querySelector('[data-vigencia]');
        const btnFechar = wrap.querySelector('[data-modal-fechar]');
        const btnCancelar = wrap.querySelector('[data-modal-cancelar]');

        if (form) {
            form.querySelectorAll('.fc-data-wrap input.fc-data-campo').forEach(ligarMascaraMesAno);
        }

        function abrirModalVigencia() {
            if (!modal) return;
            if (typeof modal.showModal === 'function') {
                try { if (!modal.open) modal.showModal(); } catch (_) { modal.setAttribute('open', ''); }
            } else {
                modal.setAttribute('open', '');
            }
            if (form) {
                const primeiro = form.querySelector('.fc-data-campo');
                if (primeiro) primeiro.focus({ preventScroll: true });
            }
        }

        function fecharModalVigencia() {
            if (!modal) return;
            if (typeof modal.close === 'function') modal.close();
            else modal.removeAttribute('open');
        }

        if (botao) {
            botao.addEventListener('click', (ev) => {
                ev.preventDefault();
                abrirModalVigencia();
            });
        }
        if (btnFechar) {
            btnFechar.addEventListener('click', (ev) => {
                ev.preventDefault();
                fecharModalVigencia();
            });
        }
        if (btnCancelar) {
            btnCancelar.addEventListener('click', (ev) => {
                ev.preventDefault();
                fecharModalVigencia();
            });
        }
        if (modal) {
            modal.addEventListener('click', (ev) => {
                // Só o fundo (alvo = o próprio <dialog>) fecha: o input.click() do campo de arquivo
                // gera um clique sintético em (0,0), que pela posição pareceria "fora".
                if (ev.target !== modal) return;
                const rect = modal.getBoundingClientRect();
                const isInDialog = (
                    rect.top <= ev.clientY &&
                    ev.clientY <= rect.top + rect.height &&
                    rect.left <= ev.clientX &&
                    ev.clientX <= rect.left + rect.width
                );
                if (!isInDialog) fecharModalVigencia();
            });
        }

        if (form) {
            form.addEventListener('submit', async (ev) => {
                ev.preventDefault();
                const inicioRaw = String(form.inicio.value || '').trim();
                const fimRaw = String(form.fim.value || '').trim();
                const inicio = mesISO(inicioRaw);
                const fim = mesISO(fimRaw);

                if (!inicio || !fim) {
                    status.textContent = tr('Informe o mês e ano no formato MM/AAAA (ex.: 06/2026).');
                    status.className = 'mb-status mb-erro';
                    return;
                }
                if (fim < inicio) {
                    status.textContent = tr('O fim da vigência deve ser posterior ao início.');
                    status.className = 'mb-status mb-erro';
                    return;
                }
                status.textContent = tr('Salvando…');
                status.className = 'mb-status';
                const r = await window.CGT_CALL.definirVigencia({
                    rede: window.CGT.REDE, vigencia: { inicio: inicio, fim: fim },
                });
                if (!r.ok) {
                    status.textContent = r.erro;
                    status.className = 'mb-status mb-erro';
                    return;
                }
                if (estado.rede) estado.rede.vigencia = (r.dados && r.dados.vigencia) || { inicio: inicio, fim: fim };
                fecharModalVigencia();
                renderVigencia();
            });
        }
    }

    const FONTES_ORC = [
        { valor: 'capes', label: 'CAPES' },
        { valor: 'cnpq', label: 'CNPq' },
        { valor: 'fapeg', label: 'FAPEG' },
        { valor: 'fap', label: tr('Outra FAP estadual') },
        { valor: 'outra', label: tr('Outro') },
    ];

    const RUBRICAS_ORC = [
        { valor: 'missoes_trabalho', label: tr('Missões de trabalho') },
        { valor: 'acoes_institucionais', label: tr('Ações institucionais') },
        { valor: 'manutencao_projetos', label: tr('Manutenção de projetos') },
        { valor: 'bolsas', label: tr('Bolsas') },
    ];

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
              + opcoesOrcHTML(RUBRICAS_ORC, tr('Selecione a rubrica…'), d.rubrica) + '</select></td>'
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
    const ROTULO_RUBRICA_ORC = {
        missoes_trabalho: tr('Missões de trabalho'),
        acoes_institucionais: tr('Ações institucionais'),
        manutencao_projetos: tr('Manutenção de projetos'),
        bolsas: tr('Bolsas'),
        bolsas_mobilidade: tr('Bolsas de mobilidade'),
        '': tr('Sem rubrica'),
    };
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
            + '<td><span class="cf-orc-fixa-dest">' + esc(f.ies) + ' <span>' + esc(tr('(IES)')) + '</span></span></td>'
            + '<td class="cf-orc-c-valor"><span class="cf-orc-fixa-valor">' + esc(window.CGT.numeroParaMoeda(f.valor)) + '</span></td>'
            + '<td class="cf-orc-c-x"><span class="cf-orc-travada" title="' + esc(tr('Linha de IES: altere na tela de Orçamento')) + '"><i class="fi fi-rr-lock" aria-hidden="true"></i></span></td>'
            + '</tr>';
    }

    function blocoRubricaA4HTML(ano, rub, linhas, fixas) {
        const n = linhas.length + fixas.length;
        return '<details class="cf-orc-rub" data-rubrica="' + esc(rub) + '"' + (n ? '' : '') + '>'
            + '<summary><span class="cf-orc-car" aria-hidden="true"></span>'
              + '<span class="cf-orc-rub-nome">' + esc(ROTULO_RUBRICA_ORC[rub] || rub) + '</span>'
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
                if (nEl) nEl.textContent = n === 1 ? tr('1 linha') : tr('%{n} linhas', { n });
                if (sEl) sEl.textContent = n ? fmt(s) : '—';
                somaAno += s; nAno += n;
            });
            const nEl = ab.querySelector(':scope > summary [data-orc-n]');
            const sEl = ab.querySelector(':scope > summary [data-orc-sub]');
            if (nEl) nEl.innerHTML = (dups ? '<span class="gv-dot gv-dot--aviso" aria-hidden="true"></span> ' + esc(dups === 1 ? tr('1 linha repetida · ') : tr('%{n} linhas repetidas · ', { n: dups })) : '')
                + esc(nAno === 1 ? tr('1 linha') : tr('%{n} linhas', { n: nAno }));
            if (sEl) sEl.textContent = fmt(somaAno);
            const av = ab.querySelector('.cf-orc-dup-aviso');
            if (av) {
                av.hidden = !dups;
                const t = av.querySelector('[data-orc-dup-txt]');
                if (t) t.textContent = Object.keys(nomesDup).map(function (k) { return tr('%{k} aparece %{n} vezes com o mesmo valor', { k, n: nomesDup[k] }); }).join('; ') + '.';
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
        res.innerHTML = '<div class="cf-orc-res-l1"><span>'
            + tr('Distribuído <strong>%{dist}</strong> de %{tot}', { dist: esc(fmt(distrib)), tot: esc(fmt(total)) })
            + (Math.abs(dif) > 0.004 ? esc(dif > 0 ? tr(' · faltam %{v}', { v: fmt(dif) }) : tr(' · passa em %{v}', { v: fmt(-dif) })) : '') + '</span>'
            + (dupTot ? '<span class="cf-orc-res-dup"><span class="gv-dot gv-dot--aviso" aria-hidden="true"></span>' + esc(tr('linhas repetidas somam %{v}', { v: fmt(dupTot) })) + '</span>' : '')
            + '</div>'
            + (porAno.length ? '<div class="cf-orc-res-barra">' + porAno.map(function (a, i) {
                return '<span style="flex:' + Math.max(a.v, 0.0001) + ';background:' + tons[i % tons.length] + '" title="' + esc(a.ano + ' · ' + fmt(a.v)) + '"></span>';
            }).join('') + '</div><div class="cf-orc-res-anos">' + porAno.map(function (a) {
                return '<span>' + esc(a.ano) + ' · ' + esc(tr('%{v} mi', { v: (a.v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) })) + '</span>';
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

        const opcoesFonte = FONTES_ORC.map(function (f) {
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
              + '<label class="cf-orc-label-fonte-nome"' + (exibirNome ? '' : ' style="display:none;"') + '>' + esc(tr('Nome da agência')) + '<span class="mb-req">*</span>'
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
        if (tl) tl.textContent = linhasComValor === 1 ? tr('1 linha') : tr('%{n} linhas', { n: linhasComValor });
        atualizarRateioA4(env.closest('form'));
        const resto = total - soma;
        const faixa = env.querySelector('.cf-orc-confere');
        const badge = env.querySelector('.cf-orc-detalhes-badge');
        const fmt = window.CGT.fmtMoeda;

        if (badge) {
            badge.textContent = linhasComValor ? (linhasComValor === 1 ? tr('1 linha') : tr('%{n} linhas', { n: linhasComValor })) : '';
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
            faixa.textContent = tr('A distribuição passa do total em %{v}. Dá para salvar assim — confira o total.', { v: fmt(-resto) });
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
                    wrapNome.style.display = '';
                    inputNome.placeholder = tr('Digite o nome da agência');
                    inputNome.focus();
                } else if (val === 'fap') {
                    wrapNome.style.display = '';
                    inputNome.placeholder = tr('Ex.: FAPESP, FAPEMIG…');
                    inputNome.focus();
                } else {
                    wrapNome.style.display = 'none';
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

    function suavidade() {
        return (window.matchMedia
            && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
            ? 'auto' : 'smooth';
    }

    function metaModalCadastro(b) {
        if (b.colecao === 'diagnostico') {
            return {
                titulo: tr('Cadastrar IES da Rede'),
                subt: tr('Inclua uma instituição associada ou a coordenadora da rede.'),
            };
        }
        if (b.colecao === 'temas') {
            return {
                titulo: tr('Cadastrar tema estratégico'),
                subt: tr('Tema de pesquisa e desenvolvimento da rede.'),
            };
        }
        if (b.colecao === 'orcamento') {
            return {
                titulo: tr('Cadastrar orçamento'),
                subt: tr('Estrutura da Rede · Rateio orçamentário'),
            };
        }
        if (b.colecao === 'termos') {
            return {
                titulo: tr('Cadastrar termo de outorga'),
                subt: tr('A data de assinatura define todos os prazos da rede.'),
            };
        }
        if (b.colecao === 'reunioes') {
            return {
                titulo: tr('Cadastrar ata de reunião'),
                subt: tr('Comitê Gestor · PDF da ata assinada.'),
            };
        }
        return {
            titulo: tr('Cadastrar %{item}', { item: b.titulo || b.acao || b.singular }),
            subt: b.porque || tr('Preencha os dados para salvar na Rede'),
        };
    }

    function fecharModalCadastro(colecao) {
        const modal = document.getElementById('cf-modal-' + colecao);
        if (modal) {
            if (typeof modal.close === 'function') modal.close();
            else modal.removeAttribute('open');
        }
        estado.cadastroAberto.delete(colecao);
    }

    function montarCadastro(sec, b, escopo, painel, docEdicao) {
        const modalBloco = (sec && sec.querySelector('#cf-modal-' + b.colecao)) || document.getElementById('cf-modal-' + b.colecao);
        if (!painel) {
            painel = (modalBloco && modalBloco.querySelector('.cf-implant-form')) || document.getElementById('cf-cad-' + b.colecao);
        }
        if (!painel) return painel;
        // Título do modal acompanha o modo (cadastro × edição).
        const titModal = modalBloco && modalBloco.querySelector('#cf-modal-tit-' + b.colecao);
        if (titModal) {
            if (!titModal.dataset.tituloOriginal) titModal.dataset.tituloOriginal = titModal.textContent;
            titModal.textContent = docEdicao
                ? tr('Editar %{item}', { item: b.acao || b.singular })
                : titModal.dataset.tituloOriginal;
        }
        // Edição sempre remonta (valores do registro); e o próximo "Cadastrar"
        // também, para não herdar o formulário em modo edição.
        // Termo e ata: na edição o título diz qual registro é; o subtítulo, o tipo.
        if ((b.colecao === 'termos' || b.colecao === 'reunioes') && modalBloco) {
            const subt = modalBloco.querySelector('.mb-modal-subt');
            if (subt && subt.dataset.subtOriginal === undefined) subt.dataset.subtOriginal = subt.textContent;
            if (docEdicao && b.colecao === 'reunioes') {
                const dataFmt = docEdicao.data
                    ? (window.CGT.fmtData ? window.CGT.fmtData(docEdicao.data) : docEdicao.data) : '';
                if (titModal) {
                    titModal.textContent = (dataFmt ? tr('Ata de %{data}', { data: dataFmt }) : tr('Ata de reunião'))
                        + (docEdicao.primeira_reuniao ? tr(' · 1ª reunião') : '');
                }
                if (subt) subt.textContent = MAPA_INSTANCIAS_REUNIAO[docEdicao.instancia] || tr('Comitê Gestor');
            } else if (docEdicao) {
                const sigla = docEdicao.parte_id || docEdicao.ies_parte || docEdicao.ies || '';
                if (titModal) titModal.textContent = tr('Termo de outorga') + (sigla ? ' · ' + sigla : '');
                if (subt) subt.textContent = docEdicao.tipo === 'adesao_coordenadora'
                    ? tr('Adesão da coordenadora · Anexo VIII')
                    : (docEdicao.tipo === 'adesao_associada' ? tr('Adesão de associada · Anexo IX') : '');
            } else if (subt) {
                subt.textContent = subt.dataset.subtOriginal;
            }
        }
        if (docEdicao || painel.dataset.modoEdicao) {
            painel.innerHTML = '';
            delete painel.dataset.modoEdicao;
        }
        if (docEdicao) painel.dataset.modoEdicao = '1';
        // O seletor de IES do termo depende das IES cadastradas: remonta a cada abertura.
        if (painel.firstChild && b.colecao === 'termos') painel.innerHTML = '';
        if (painel.firstChild) return painel;

        if (b.painel === 'orcamento') {
            irParaOrcamentoA4('novo');
            return painel;
        }

        let campos = camposBasicos(b.colecao, b.campos, escopo);
        const exigidos = new Set(b.obrigatorios || []);
        campos = campos.map(c => (exigidos.has(c.nome)
            ? Object.assign({}, c, { obrigatorio: true })
            : c));
        campos = campos.map(c => ((b.dicas && c.nome in b.dicas)
            ? Object.assign({}, c, { dica: b.dicas[c.nome] })
            : c));
        if (b.placeholders) {
            campos = campos.map(c => (b.placeholders[c.nome]
                ? Object.assign({}, c, { placeholder: b.placeholders[c.nome] })
                : c));
        }
        if (b.labels) {
            campos = campos.map(c => (b.labels[c.nome]
                ? Object.assign({}, c, { label: b.labels[c.nome] })
                : c));
        }
        let opcoes = opcoesDoBloco(b);
        if (b.colecao === 'diagnostico' && opcoes) {
            const k = (v) => chave(v).replace(/ /g, '');
            const naRede = new Map(iesDaRede().map(i => [k(i.sigla), i]));
            const propria = docEdicao ? k(docEdicao.sigla || docEdicao.id) : '';
            opcoes = opcoes.map(o => {
                const ja = naRede.get(k(o.valor));
                return (ja && k(o.valor) !== propria)
                    ? Object.assign({}, o, { desabilitado: true, motivo: tr('já na rede · %{papel}', { papel: ja.papel === 'coordenadora' ? tr('coordenadora') : tr('associada') }) })
                    : o;
            });
        }
        if (opcoes && opcoes.length) {
            const alvo = b.lista === 'instituicoes' ? 'sigla' : 'tema';
            campos = comOpcoes(campos, alvo, opcoes, { obrigatorio: true });
        }
        Object.keys(b.tipos || {}).forEach(nome => {
            let ops = b.tipos[nome];
            let extras = { obrigatorio: true };
            if (b.colecao === 'diagnostico' && nome === 'papel') {
                const coord = iesDaRede().find(i => String(i.papel || '').toLowerCase() === 'coordenadora');
                const propria = docEdicao && String(docEdicao.sigla || docEdicao.id) === (coord && coord.sigla);
                if (coord && !propria) {
                    ops = ops.map(o => (o.valor === 'coordenadora'
                        ? Object.assign({}, o, { desabilitado: true, motivo: tr('%{sigla} já é a coordenadora', { sigla: coord.sigla }) })
                        : o));
                    extras = Object.assign(extras, { ajuda: tr('A %{sigla} já é a coordenadora. Para trocar, edite a %{sigla} primeiro.', { sigla: coord.sigla }) });
                }
            }
            if (b.colecao === 'termos' && nome === 'tipo' && !docEdicao) {
                // Opção sem termo a cadastrar fica indisponível, com o motivo.
                const sit = situacaoTermos();
                const semAssociadaLivre = sit.associadas > 0 && sit.associadasLivres === 0;
                ops = ops.map(o => {
                    if (o.valor === 'adesao_coordenadora' && sit.coordComTermo) {
                        return Object.assign({}, o, { desabilitado: true, motivo: tr('a coordenadora já tem termo') });
                    }
                    if (o.valor === 'adesao_associada' && semAssociadaLivre) {
                        return Object.assign({}, o, { desabilitado: true, motivo: tr('todas as associadas já têm termo') });
                    }
                    return o;
                });
                if (sit.coordComTermo) {
                    extras = Object.assign(extras, {
                        ajuda: tr('A %{coord} (coordenadora) já tem termo cadastrado.', { coord: sit.coord || tr('coordenadora') }),
                    });
                } else if (semAssociadaLivre) {
                    extras = Object.assign(extras, { ajuda: tr('Todas as associadas já têm termo cadastrado.') });
                }
            }
            campos = comOpcoes(campos, nome, ops, extras);
        });
        if (b.colecao === 'termos') {
            if (docEdicao) {
                // Tipo e instituição não mudam depois de cadastrados: viram título e linha fixa.
                campos = campos.filter(c => c.nome !== 'tipo' && c.nome !== 'parte_id');
            } else {
                // IES só se aplica à adesão da associada (Anexo IX); quem já tem termo fica indisponível.
                const comTermo = situacaoTermos().siglasComTermo;
                const ops = opcoesIesDoTermo().map(o => (comTermo.has(o.valor)
                    ? Object.assign({}, o, {
                        label: o.label + tr(' · já tem termo'), desabilitado: true, motivo: tr('já tem termo'),
                    })
                    : o));
                campos = comOpcoes(campos, 'parte_id', ops, {
                    obrigatorio: true,
                    placeholder: tr('Selecione a instituição...'),
                    visivelQuando: { campo: 'tipo', valor: 'adesao_associada' },
                });
            }
        }
        campos = comoArquivo(campos, b);

        window.CGT_FORM.render(painel, {
            colecao: b.colecao,
            titulo: docEdicao ? tr('Editar %{item}', { item: b.acao || b.singular }) : tr('Cadastrar %{item}', { item: b.acao || b.singular }),
            id: docEdicao ? docEdicao.id : undefined,
            valores: docEdicao || undefined,
            campos: campos,
            chave: b.chave,
            fixos: escopo,
            derivar: derivarDoBloco(b, docEdicao),
            aberto: true,
            textoSalvar: docEdicao ? tr('Salvar alterações') : tr('Cadastrar %{item}', { item: b.acao || b.singular }),
            aoCancelar: function () {
                fecharModalCadastro(b.colecao);
            },
            aoSalvar: function () {
                estado.salvou = b.colecao;
                fecharModalCadastro(b.colecao);
                return recarregar();
            },
        });
        if (b.colecao === 'termos') ajustarModalTermo(painel, docEdicao);
        if (b.colecao === 'reunioes') ajustarModalAta(painel, docEdicao);
        return painel;
    }

    function temPrimeiraReuniao() {
        return (estado.dados.reunioes || []).some(r => r.primeira_reuniao);
    }

    // "Remover …" discreto à esquerda do rodapé (modal pequeno, edição).
    function adicionarRemover(form, texto, confirmacao, colecao, id) {
        const acoes = form.querySelector('.mb-acoes');
        if (!acoes || acoes.querySelector('.fc-remover')) return;
        const rem = document.createElement('button');
        rem.type = 'button';
        rem.className = 'fc-remover';
        rem.textContent = texto;
        rem.addEventListener('click', async () => {
            if (!window.confirm(confirmacao)) return;
            fecharModalCadastro(colecao);
            try {
                await excluirDocumento(colecao, id);
                await recarregar();
            } catch (err) {
                alert(err.message || tr('Erro ao remover.'));
            }
        });
        acoes.insertBefore(rem, acoes.firstChild);
    }

    // Modal da ata: datas lado a lado com uma dica só, aviso da 1ª reunião,
    // envio não pode ser antes da reunião e, na edição, "Remover ata".
    function ajustarModalAta(painel, doc) {
        const form = painel.querySelector('form');
        const grade = form && form.querySelector('.fc-grade');
        if (!grade) return;
        const lData = grade.querySelector('label[data-campo="data"]');
        const lEnvio = grade.querySelector('label[data-campo="data_envio_capes"]');
        if (lData && lEnvio && !grade.querySelector('.fc-duas-col')) {
            const bloco = document.createElement('div');
            bloco.className = 'fc-par-bloco';
            bloco.innerHTML = '<div class="fc-duas-col"></div>'
                + '<small class="fc-ajuda">' + esc(tr('Sem envio informado, vale a data da reunião.')) + '</small>'
                + '<span class="fc-erro-inline" role="alert" hidden></span>';
            lData.insertAdjacentElement('beforebegin', bloco);
            bloco.firstChild.appendChild(lData);
            bloco.firstChild.appendChild(lEnvio);
            const erro = bloco.querySelector('.fc-erro-inline');
            const inData = lData.querySelector('.fc-data-campo') || form.elements.data;
            const inEnvio = lEnvio.querySelector('.fc-data-campo') || form.elements.data_envio_capes;
            const wrapEnvio = lEnvio.querySelector('.fc-data-wrap') || inEnvio;
            const iso = (el) => {
                const m = String((el && el.value) || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
                return m ? m[3] + '-' + m[2] + '-' + m[1] : '';
            };
            const limpar = () => { erro.hidden = true; if (wrapEnvio) wrapEnvio.classList.remove('fc-invalido'); };
            [inData, inEnvio].forEach(i => { if (i) i.addEventListener('input', limpar); });
            // Captura: roda antes do envio do form-cadastro e o interrompe.
            form.addEventListener('submit', (ev) => {
                const d = iso(inData);
                const e = iso(inEnvio);
                if (d && e && e < d) {
                    ev.preventDefault();
                    ev.stopImmediatePropagation();
                    erro.textContent = tr('O envio não pode ser antes da reunião.');
                    erro.hidden = false;
                    if (wrapEnvio) wrapEnvio.classList.add('fc-invalido');
                    if (inEnvio) inEnvio.focus();
                }
            }, true);
        }
        if (!doc && !temPrimeiraReuniao() && !grade.querySelector('.fc-aviso')) {
            const av = document.createElement('div');
            av.className = 'fc-aviso';
            av.innerHTML = '<p>' + tr('<strong>Primeira reunião do Comitê Gestor.</strong> A ata comprova o início das atividades da rede (Edital 13/2025, item 25.3) e registra a entrega do marco dos 60 dias.') + '</p>';
            grade.insertBefore(av, grade.firstChild);
        }
        if (doc) {
            const dataFmt = doc.data ? (window.CGT.fmtData ? window.CGT.fmtData(doc.data) : doc.data) : '';
            adicionarRemover(form, tr('Remover ata'),
                tr('Deseja realmente remover a ata da reunião de "%{data}"?', { data: dataFmt }), 'reunioes', doc.id);
        }
    }

    // Modal do termo: linha fixa "Instituição" (a coordenadora não se escolhe; na edição,
    // a instituição do termo) e, na edição, "Remover termo" discreto no rodapé.
    function ajustarModalTermo(painel, doc) {
        const form = painel.querySelector('form');
        const grade = form && form.querySelector('.fc-grade');
        if (!grade) return;
        const nomes = {};
        iesDaRede().forEach(i => { nomes[i.sigla] = i.nome; });
        const linha = document.createElement('div');
        linha.className = 'fc-fixo';
        const pintar = (sigla, compl) => {
            linha.innerHTML = '<span class="fc-rot">' + esc(tr('Instituição')) + '</span>'
                + '<span class="fc-fixo-valor"><strong>' + esc(sigla || '—') + '</strong>'
                + (compl ? ' <span>— ' + esc(compl) + '</span>' : '') + '</span>';
        };
        if (doc) {
            const sigla = doc.parte_id || doc.ies_parte || doc.ies || '';
            pintar(sigla, nomes[sigla] || '');
            grade.insertBefore(linha, grade.firstChild);
            const nome = (MAPA_TERMOS[doc.tipo] || tr('Termo')) + (sigla ? ' (' + sigla + ')' : '');
            adicionarRemover(form, tr('Remover termo'),
                tr('Deseja realmente remover o termo "%{nome}"?', { nome }), 'termos', doc.id);
            return;
        }
        const coord = siglaCoordenadora();
        const tipo = form.elements.tipo;
        const labelTipo = form.querySelector('label[data-campo="tipo"]');
        if (!coord || !tipo || !labelTipo) return;
        pintar(coord, nomes[coord] || tr('coordenadora da rede'));
        labelTipo.insertAdjacentElement('afterend', linha);
        const sincronizar = () => { linha.style.display = tipo.value === 'adesao_coordenadora' ? '' : 'none'; };
        tipo.addEventListener('change', sincronizar);
        sincronizar();
    }

    function abrirEdicaoBloco(sec, b, escopo, docId) {
        const doc = (estado.dados[b.colecao] || []).find(d => String(d.id) === String(docId));
        if (!doc) return;
        const modal = (sec && sec.querySelector('#cf-modal-' + b.colecao)) || document.getElementById('cf-modal-' + b.colecao);
        const painel = modal && (modal.querySelector('.cf-implant-form') || document.getElementById('cf-cad-' + b.colecao));
        if (!painel) return;
        montarCadastro(sec, b, escopo, painel, doc);
        if (typeof modal.showModal === 'function') {
            try { if (!modal.open) modal.showModal(); } catch (_) { modal.setAttribute('open', ''); }
        } else {
            modal.setAttribute('open', '');
        }
    }

    function alternarCadastro(sec, b, escopo, abrir) {
        const modal = (sec && sec.querySelector('#cf-modal-' + b.colecao)) || document.getElementById('cf-modal-' + b.colecao);
        if (!modal) return null;
        const painel = modal.querySelector('.cf-implant-form') || document.getElementById('cf-cad-' + b.colecao);
        if (!painel) return null;

        const estaAberto = modal.hasAttribute('open');
        if (abrir === undefined) {
            abrir = !estaAberto;
        }

        if (!abrir) {
            fecharModalCadastro(b.colecao);
            return null;
        }

        montarCadastro(sec, b, escopo, painel);

        if (typeof modal.showModal === 'function') {
            try {
                if (!modal.open) modal.showModal();
            } catch (_) {
                modal.setAttribute('open', '');
            }
        } else {
            modal.setAttribute('open', '');
        }

        return painel.querySelector('form');
    }

    // Orçamento abre na folha A4 do sistema (redes/cadastro.html?colecao=orcamento).
    function irParaOrcamentoA4(modo, envIdx, linhaIdx) {
        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE || '';
        const p = new URLSearchParams();
        if (rede) p.set('rede', rede);
        p.set('colecao', 'orcamento');
        if (modo === 'edicao') p.set('modo', 'edicao');
        if (envIdx !== undefined && envIdx !== null && envIdx !== '') p.set('env', String(envIdx));
        if (linhaIdx !== undefined && linhaIdx !== null && linhaIdx !== '') p.set('linha', String(linhaIdx));
        p.set('retorno', window.location.pathname + '?aba=2');
        window.location.href = '/redes/cadastro.html?' + p.toString();
    }

    function abrirPeloBotao(sec, b, escopo) {
        if (b.colecao === 'orcamento') {
            irParaOrcamentoA4('novo');
            return;
        }
        if (b.colecao === 'orcamento-modal-antigo') {
            const modal = (sec && sec.querySelector('#cf-modal-orcamento')) || document.getElementById('cf-modal-orcamento');
            if (!modal) return;
            const painel = modal.querySelector('.cf-implant-form') || document.getElementById('cf-cad-orcamento');
            if (!painel) return;

            const modalTit = modal.querySelector('#cf-modal-tit-orcamento');
            const modalSubt = modal.querySelector('.cf-modal-subt');
            if (modalTit) modalTit.textContent = tr('Cadastrar orçamento');
            if (modalSubt) modalSubt.textContent = tr('Estrutura da Rede · Rateio orçamentário');

            montarPainelOrcamento(painel, { modo: 'novo' });

            if (typeof modal.showModal === 'function') {
                try { if (!modal.open) modal.showModal(); } catch (_) { modal.setAttribute('open', ''); }
            } else {
                modal.setAttribute('open', '');
            }

            const primeiro = painel.querySelector('.cf-orc-total') || painel.querySelector('input, select');
            if (primeiro) primeiro.focus({ preventScroll: true });
            return;
        }

        const form = alternarCadastro(sec, b, escopo, true);
        if (!form) return;
        const primeiro = form.querySelector('input:not([type="hidden"]):not([disabled]), select, textarea');
        if (primeiro) primeiro.focus({ preventScroll: true });
    }

    function preencherComSugestao(sec, b, escopo, chip) {
        const form = alternarCadastro(sec, b, escopo, true);
        if (!form) return;
        const sigla = String(chip.dataset.sigla || '');
        const sigNorm = s => chave(s).replace(/ /g, '');
        const alvoNorm = sigNorm(sigla);
        const coord = String((estado.rede && estado.rede.ies_coordenadora) || '');

        const selSigla = form.elements.sigla;
        if (selSigla) {
            if (selSigla.tagName === 'SELECT') {
                const ops = Array.from(selSigla.options || []);
                const achada = ops.find(o => o.value === sigla)
                    || ops.find(o => o.value && sigNorm(o.value) === alvoNorm);
                if (achada && !achada.disabled) {
                    selSigla.value = achada.value;
                }
            } else {
                selSigla.value = sigla;
            }
            selSigla.dispatchEvent(new Event('change', { bubbles: true }));
        }

        const selPapel = form.elements.papel;
        if (selPapel) {
            const papelAlvo = alvoNorm && alvoNorm === sigNorm(coord) ? 'coordenadora' : 'associada';
            const ops = selPapel.options ? Array.from(selPapel.options) : [];
            const achado = ops.find(o => o.value === papelAlvo);
            if (!achado || !achado.disabled) {
                selPapel.value = papelAlvo;
                selPapel.dispatchEvent(new Event('change', { bubbles: true }));
            }
        }

        const submit = form.querySelector('button[type="submit"]');
        if (submit) submit.focus();
    }

    async function excluirDocumento(colecao, docId) {
        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
        const token = localStorage.getItem('cgt_token');
        const res = await fetch(`/api/${encodeURIComponent(rede)}/${encodeURIComponent(colecao)}/${encodeURIComponent(docId)}`, {
            method: 'DELETE',
            headers: token ? { 'Authorization': `Bearer ${token}` } : {},
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.detail || tr('Falha ao remover registro.'));
        }
        return await res.json();
    }

    function idDaChave(v) {
        return String(v == null ? '' : v)
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .toUpperCase().trim()
            .replace(/[^A-Z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
    }

    async function removerIesDireto(iesId, iesSigla) {
        const conf = window.confirm(tr('Deseja realmente remover a instituição "%{sigla}" da rede?', { sigla: iesSigla }));
        if (!conf) return;
        try {
            await excluirDocumento('diagnostico', iesId);
            await recarregar();
        } catch (err) {
            alert(err.message || tr('Erro ao remover instituição.'));
        }
    }

    // Casca do modal pequeno padrão (mesma do cadastro): cabeçalho branco,
    // campos em uma coluna, rodapé com "Remover" discreto à esquerda.
    function cascaModalPadrao(o) {
        return ''
            + '<div class="cf-modal-caixa mb-modal-caixa">'
              + '<div class="cf-modal-header mb-modal-header">'
                + '<div><h3>' + esc(o.titulo) + '</h3>'
                + (o.subt ? '<span class="cf-modal-subt mb-modal-subt">' + esc(o.subt) + '</span>' : '') + '</div>'
                + '<button type="button" class="cf-modal-fechar mb-modal-fechar" data-modal-fechar aria-label="' + esc(tr('Fechar')) + '">'
                  + '<i class="fi fi-rr-cross" aria-hidden="true"></i></button>'
              + '</div>'
              + '<div class="cf-modal-body mb-modal-body">'
                + '<form class="mb-form fc-form fc-modal-padrao" novalidate>'
                  + '<div class="fc-grade">' + o.corpo + '</div>'
                  + '<div class="mb-acoes fc-rodape">'
                    + (o.remover ? '<button type="button" class="fc-remover" data-modal-remover>' + esc(o.remover) + '</button>' : '')
                    + '<span class="mb-status" role="status" aria-live="polite"></span>'
                    + '<button type="button" class="mb-btn mb-btn-secundario" data-modal-fechar>' + esc(tr('Cancelar')) + '</button>'
                    + '<button type="submit" class="mb-btn mb-btn-primario">' + esc(tr('Salvar alterações')) + '</button>'
                  + '</div>'
                + '</form>'
              + '</div>'
            + '</div>';
    }

    function abrirModalEditarIes(iesId) {
        const doc = (estado.dados.diagnostico || []).find(d => String(d.id || d.sigla) === String(iesId));
        if (!doc) return;

        let modal = document.getElementById('cf-modal-ies');
        if (!modal) {
            modal = document.createElement('dialog');
            modal.className = 'cf-modal';
            modal.id = 'cf-modal-ies';
            document.body.appendChild(modal);
        }

        const porSigla = {};
        (estado.instituicoes || []).forEach(i => { porSigla[i.sigla] = i.nome; });
        const sigla = doc.sigla || doc.id;
        const nomeCompleto = doc.nome_completo || porSigla[sigla] || '';
        const papelAtual = doc.papel || 'associada';

        const coordOutra = iesDaRede().find(i => String(i.papel || '').toLowerCase() === 'coordenadora'
            && String(i.sigla) !== String(sigla));
        modal.className = 'cf-modal mb-modal';
        modal.innerHTML = cascaModalPadrao({
            titulo: tr('Editar instituição'),
            subt: sigla + (nomeCompleto ? ' — ' + nomeCompleto : ''),
            remover: tr('Remover da rede'),
            corpo: ''
                + '<label data-campo="papel"><span class="fc-rot">' + esc(tr('Papel na rede')) + '</span>'
                  + '<select name="papel" required>'
                    + '<option value="associada"' + (papelAtual !== 'coordenadora' ? ' selected' : '') + '>' + esc(tr('Associada')) + '</option>'
                    + '<option value="coordenadora"' + (papelAtual === 'coordenadora' ? ' selected' : '')
                      + (coordOutra ? ' disabled data-motivo="' + esc(tr('%{sigla} já é a coordenadora', { sigla: coordOutra.sigla })) + '"' : '') + '>' + esc(tr('Coordenadora')) + '</option>'
                  + '</select>'
                  + (coordOutra ? '<small class="fc-ajuda">' + esc(tr('A %{sigla} já é a coordenadora. Para trocar, edite a %{sigla} primeiro.', { sigla: coordOutra.sigla })) + '</small>' : '')
                + '</label>',
        });

        const form = modal.querySelector('form');
        const st = modal.querySelector('.mb-status');
        const fecharBtns = modal.querySelectorAll('[data-modal-fechar]');
        fecharBtns.forEach(b => b.addEventListener('click', () => modal.close()));

        modal.addEventListener('click', (ev) => {
            if (ev.target === modal) modal.close();
        });

        const btnRemover = modal.querySelector('[data-modal-remover]');
        if (btnRemover) {
            btnRemover.addEventListener('click', async () => {
                const conf = window.confirm(tr('Deseja realmente remover a instituição "%{sigla}" da rede?', { sigla }));
                if (!conf) return;
                try {
                    st.textContent = tr('Removendo…');
                    st.className = 'mb-status';
                    await excluirDocumento('diagnostico', doc.id || doc.sigla);
                    modal.close();
                    await recarregar();
                } catch (err) {
                    st.textContent = err.message || tr('Erro ao remover instituição.');
                    st.className = 'mb-status mb-erro';
                }
            });
        }

        form.addEventListener('submit', async (ev) => {
            ev.preventDefault();
            const novoPapel = form.papel.value;
            st.textContent = tr('Salvando…');
            st.className = 'mb-status';
            try {
                const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
                const token = localStorage.getItem('cgt_token');
                const targetId = doc.sigla || doc.ies || doc.id;
                const res = await fetch(`/api/diagnostico/${encodeURIComponent(rede)}/ies/${encodeURIComponent(targetId)}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
                    },
                    body: JSON.stringify({ papel: novoPapel }),
                });
                if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    throw new Error(err.detail || tr('Falha ao atualizar instituição.'));
                }
                modal.close();
                await recarregar();
            } catch (err) {
                st.textContent = err.message || tr('Erro ao salvar alterações.');
                st.className = 'mb-status mb-erro';
            }
        });

        if (window.CGT_FORM && window.CGT_FORM.enriquecerControles) window.CGT_FORM.enriquecerControles(form);
        modal.showModal();
    }

    function contagemPpgs(campo) {
        const mapa = {};
        (Array.isArray(estado.temaPpgs) ? estado.temaPpgs : []).forEach(p => {
            const k = String(p[campo] || '').trim();
            if (!k) return;
            (mapa[k] = mapa[k] || new Set()).add(String(p.codigo_ppg || p.id || p.nome_ppg));
        });
        const out = {};
        Object.keys(mapa).forEach(k => { out[k] = mapa[k].size; });
        return out;
    }

    function botaoContagemPpg(n, campo, valor, rotulo) {
        if (!n) return '<span class="cf-ppg-cont cf-ppg-cont--zero">0</span>';
        return '<button type="button" class="cf-ppg-cont" data-cf-ppg-filtro="' + esc(campo) + '"'
            + ' data-cf-ppg-valor="' + esc(valor) + '"'
            + ' title="' + esc(tr('Ver os PPGs de %{rotulo}', { rotulo })) + '">' + n + '</button>';
    }

    function filtrarPpgsPor(campo, valor) {
        estado.ppgFiltro = { ies: '', tema: '', nota: '', pagina: 1 };
        estado.ppgFiltro[campo] = valor;
        renderImplantacao();
        const alvo = document.getElementById('cf-tema-ppgs-secao');
        if (alvo) alvo.scrollIntoView({ behavior: suavidade(), block: 'start' });
    }

    document.addEventListener('click', function (ev) {
        const b = ev.target.closest && ev.target.closest('[data-cf-ppg-filtro]');
        if (!b) return;
        ev.preventDefault();
        ev.stopPropagation();
        filtrarPpgsPor(b.getAttribute('data-cf-ppg-filtro'), b.getAttribute('data-cf-ppg-valor') || '');
    }, true);

    function renderListaIesHTML(itens) {
        if (!itens || !itens.length) return '';

        const porSigla = {};
        (estado.instituicoes || []).forEach(i => { porSigla[i.sigla] = i.nome; });

        return ''
            + '<div class="tb-wrap cf-ies-tabela-wrap">'
              + '<table class="tb-tabela cf-ies-tabela">'
                + '<thead><tr>'
                  + '<th>' + esc(tr('Nome da Instituição')) + '</th>'
                  + '<th style="width: 110px;">' + esc(tr('Papel')) + '</th>'
                  + '<th style="width: 64px; text-align: right;">' + esc(tr('PPGs')) + '</th>'
                  + '<th style="width: 44px; text-align: right;" aria-label="' + esc(tr('Ações')) + '"></th>'
                + '</tr></thead>'
                + '<tbody>'
                  + itens.slice().sort((a, b) => {
                      const ca = String(a.papel).toLowerCase() === 'coordenadora' ? 0 : 1;
                      const cb = String(b.papel).toLowerCase() === 'coordenadora' ? 0 : 1;
                      return ca - cb || String(a.sigla || a.id).localeCompare(String(b.sigla || b.id));
                  }).map(i => {
                      const sigla = esc(i.sigla || i.id);
                      const docId = esc(i.id || i.sigla);
                      const nomeCompleto = esc(i.nome_completo || porSigla[i.sigla] || '');
                      const ehCoord = String(i.papel).toLowerCase() === 'coordenadora';
                      const badgePapel = ehCoord
                          ? '<span class="cf-papel cf-papel--coord">' + esc(tr('Coordenadora')) + '</span>'
                          : '<span class="cf-papel">' + esc(tr('Associada')) + '</span>';
                      const nPpg = contagemPpgs('ies')[String(i.sigla || i.id)] || 0;

                      return '<tr data-ies-linha="' + docId + '">'
                          + '<td>'
                            + '<strong class="cf-ies-sigla">' + sigla + '</strong>'
                            + (nomeCompleto ? ' <span class="cf-ies-nome">— ' + nomeCompleto + '</span>' : '')
                          + '</td>'
                          + '<td>' + badgePapel + '</td>'
                          + '<td style="text-align: right;">' + botaoContagemPpg(nPpg, 'ies', String(i.sigla || i.id), i.sigla || i.id) + '</td>'
                          + '<td style="text-align: right;">'
                            + '<div class="cf-dropdown-wrap">'
                              + '<button type="button" class="cf-dropdown-btn" data-cf-dropdown-trigger aria-haspopup="true" aria-expanded="false" title="' + esc(tr('Opções')) + '">'
                                + '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="3" r="1.6"/><circle cx="8" cy="8" r="1.6"/><circle cx="8" cy="13" r="1.6"/></svg>'
                              + '</button>'
                              + '<div class="cf-dropdown-menu" role="menu" hidden>'
                                + '<button type="button" class="cf-dropdown-item cf-btn-editar-ies" role="menuitem" data-ies-id="' + docId + '" data-ies-sigla="' + sigla + '">'
                                  + '<i class="fi fi-rr-edit" aria-hidden="true"></i> ' + esc(tr('Editar'))
                                + '</button>'
                                + '<button type="button" class="cf-dropdown-item cf-dropdown-item-danger cf-btn-remover-ies" role="menuitem" data-ies-id="' + docId + '" data-ies-sigla="' + sigla + '">'
                                  + '<i class="fi fi-rr-trash" aria-hidden="true"></i> ' + esc(tr('Remover'))
                                + '</button>'
                              + '</div>'
                            + '</div>'
                          + '</td>'
                        + '</tr>';
                  }).join('')
                + '</tbody>'
              + '</table>'
            + '</div>';
    }

    async function removerTemaDireto(temaId, temaNome) {
        const projetosVinculados = (estado.dados.projetos || []).filter(p => p.tema === temaNome);
        let msg = tr('Deseja realmente remover o tema "%{nome}" da rede?', { nome: temaNome });
        if (projetosVinculados.length > 0) {
            msg = tr('Atenção: existem %{n} projeto(s) vinculados a este tema. Ao removê-lo, esses projetos ficarão sem tema.\n\nDeseja realmente continuar e remover o tema "%{nome}"?', { n: projetosVinculados.length, nome: temaNome });
        }
        const conf = window.confirm(msg);
        if (!conf) return;
        try {
            await excluirDocumento('temas', temaId);
            await recarregar();
        } catch (err) {
            alert(err.message || tr('Erro ao remover tema.'));
        }
    }

    function abrirModalEditarTema(temaId) {
        const doc = (estado.dados.temas || []).find(d => String(d.id || idDaChave(d.nome) || d.nome) === String(temaId));
        if (!doc) return;

        let modal = document.getElementById('cf-modal-tema');
        if (!modal) {
            modal = document.createElement('dialog');
            modal.className = 'cf-modal';
            modal.id = 'cf-modal-tema';
            document.body.appendChild(modal);
        }

        const temaNome = doc.nome || doc.id || '';
        const temaCoord = doc.coordenador || doc.coordenador_id || '';
        const oldId = doc.id || idDaChave(doc.nome) || doc.nome;

        modal.className = 'cf-modal mb-modal';
        modal.innerHTML = cascaModalPadrao({
            titulo: tr('Editar tema estratégico'),
            subt: temaNome,
            remover: tr('Remover tema'),
            corpo: ''
                + '<label data-campo="nome"><span class="fc-rot">' + esc(tr('Nome do tema')) + '</span>'
                  + '<input type="text" name="nome" value="' + esc(temaNome) + '" required autocomplete="off">'
                  + '<small class="fc-ajuda">' + esc(tr('Ao renomear, as ações do plano passam para o novo nome.')) + '</small>'
                + '</label>'
                + '<label data-campo="coordenador"><span class="fc-rot">' + esc(tr('Coordenador do tema')) + '</span>'
                  + '<input type="text" name="coordenador" value="' + esc(temaCoord) + '" placeholder="' + esc(tr('Nome ou e-mail')) + '" autocomplete="off">'
                + '</label>',
        });

        const form = modal.querySelector('form');
        const st = modal.querySelector('.mb-status');
        const fecharBtns = modal.querySelectorAll('[data-modal-fechar]');
        fecharBtns.forEach(b => b.addEventListener('click', () => modal.close()));

        modal.addEventListener('click', (ev) => {
            if (ev.target === modal) modal.close();
        });

        const btnRemover = modal.querySelector('[data-modal-remover]');
        if (btnRemover) {
            btnRemover.addEventListener('click', async () => {
                const projetosVinculados = (estado.dados.projetos || []).filter(p => p.tema === doc.nome);
                let msg = tr('Deseja realmente remover o tema "%{nome}" da rede?', { nome: doc.nome });
                if (projetosVinculados.length > 0) {
                    msg = tr('Atenção: existem %{n} projeto(s) vinculados a este tema. Ao removê-lo, esses projetos ficarão sem tema.\n\nDeseja realmente continuar e remover o tema "%{nome}"?', { n: projetosVinculados.length, nome: doc.nome });
                }
                const conf = window.confirm(msg);
                if (!conf) return;
                try {
                    st.textContent = tr('Removendo…');
                    st.className = 'mb-status';
                    await excluirDocumento('temas', oldId);
                    modal.close();
                    await recarregar();
                } catch (err) {
                    st.textContent = err.message || tr('Erro ao remover tema.');
                    st.className = 'mb-status mb-erro';
                }
            });
        }

        form.addEventListener('submit', async (ev) => {
            ev.preventDefault();
            const novoNome = String(form.nome.value || '').trim();
            if (!novoNome) {
                st.textContent = tr('Informe o nome do tema.');
                st.className = 'mb-status mb-erro';
                return;
            }
            const novoId = idDaChave(novoNome);
            const existente = (estado.dados.temas || []).find(d => {
                const outroId = d.id || idDaChave(d.nome);
                return outroId === novoId && outroId !== oldId;
            });
            if (existente) {
                st.textContent = tr('Já existe um tema cadastrado com este nome.');
                st.className = 'mb-status mb-erro';
                return;
            }

            st.textContent = tr('Salvando…');
            st.className = 'mb-status';
            try {
                const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
                const token = localStorage.getItem('cgt_token');
                const novoCoord = String((form.coordenador && form.coordenador.value) || '').trim();
                const payload = Object.assign({}, doc, {
                    id: novoId,
                    nome: novoNome,
                    coordenador: novoCoord,
                    coordenador_id: novoCoord,
                    user_id: novoCoord,
                });
                const res = await fetch(`/api/planejamento/${encodeURIComponent(rede)}/temas/${encodeURIComponent(novoId)}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
                    },
                    body: JSON.stringify(payload),
                });
                if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    throw new Error(err.detail || tr('Falha ao salvar tema.'));
                }

                if (oldId && oldId !== novoId) {
                    await excluirDocumento('temas', oldId).catch(console.warn);
                }

                if (doc.nome && doc.nome !== novoNome && Array.isArray(estado.dados.projetos)) {
                    const vinculados = estado.dados.projetos.filter(p => p.tema === doc.nome);
                    for (const p of vinculados) {
                        const pId = p.id;
                        if (pId) {
                            await fetch(`/api/planejamento/${encodeURIComponent(rede)}/projetos/${encodeURIComponent(pId)}`, {
                                method: 'PUT',
                                headers: {
                                    'Content-Type': 'application/json',
                                    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
                                },
                                body: JSON.stringify(Object.assign({}, p, { tema_id: novoNome, tema: novoNome })),
                            }).catch(console.warn);
                        }
                    }
                }

                modal.close();
                await recarregar();
            } catch (err) {
                st.textContent = err.message || tr('Erro ao salvar alterações.');
                st.className = 'mb-status mb-erro';
            }
        });

        if (window.CGT_FORM && window.CGT_FORM.enriquecerControles) window.CGT_FORM.enriquecerControles(form);
        modal.showModal();
        const inputNome = form.querySelector('input[name="nome"]');
        if (inputNome) {
            setTimeout(() => {
                inputNome.focus();
                inputNome.select();
            }, 50);
        }
    }

    function renderListaTemasHTML(itens, porque) {
        if (!itens || !itens.length) {
            return porque ? '<p class="cf-implant-vazio">' + esc(porque) + '</p>' : '';
        }

        return ''
            + '<div class="tb-wrap cf-temas-tabela-wrap">'
              + '<table class="tb-tabela cf-temas-tabela">'
                + '<thead><tr>'
                  + '<th>' + esc(tr('Tema Estratégico')) + '</th>'
                  + '<th style="width: 64px; text-align: right;">' + esc(tr('PPGs')) + '</th>'
                  + '<th style="width: 44px; text-align: right;" aria-label="' + esc(tr('Ações')) + '"></th>'
                + '</tr></thead>'
                + '<tbody>'
                  + itens.map(t => {
                      const nome = esc(t.nome || t.id || '');
                      const coord = t.coordenador || t.coordenador_id || '';
                      const docId = esc(t.id || idDaChave(t.nome) || t.nome);
                      return '<tr data-tema-linha="' + docId + '">'
                          + '<td>'
                            + '<strong class="cf-tema-nome">' + nome + '</strong>'
                            + '<span class="cf-tema-coord">' + esc(coord ? tr('Coordenação: %{coord}', { coord }) : tr('Coordenação não informada')) + '</span>'
                          + '</td>'
                          + '<td style="text-align: right;">'
                            + botaoContagemPpg(contagemPpgs('tema_nome')[String(t.nome || '').trim()] || 0, 'tema', String(t.nome || '').trim(), t.nome || '')
                          + '</td>'
                          + '<td style="text-align: right;">'
                            + '<div class="cf-dropdown-wrap">'
                              + '<button type="button" class="cf-dropdown-btn" data-cf-dropdown-trigger aria-haspopup="true" aria-expanded="false" title="' + esc(tr('Opções')) + '">'
                                + '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="3" r="1.6"/><circle cx="8" cy="8" r="1.6"/><circle cx="8" cy="13" r="1.6"/></svg>'
                              + '</button>'
                              + '<div class="cf-dropdown-menu" role="menu" hidden>'
                                + '<button type="button" class="cf-dropdown-item cf-btn-editar-tema" role="menuitem" data-tema-id="' + docId + '" data-tema-nome="' + nome + '">'
                                  + '<i class="fi fi-rr-edit" aria-hidden="true"></i> ' + esc(tr('Editar'))
                                + '</button>'
                                + '<button type="button" class="cf-dropdown-item cf-dropdown-item-danger cf-btn-remover-tema" role="menuitem" data-tema-id="' + docId + '" data-tema-nome="' + nome + '">'
                                  + '<i class="fi fi-rr-trash" aria-hidden="true"></i> ' + esc(tr('Remover'))
                                + '</button>'
                              + '</div>'
                            + '</div>'
                          + '</td>'
                        + '</tr>';
                  }).join('')
                + '</tbody>'
              + '</table>'
            + '</div>';
    }

    function renderListaPlanosHTML(itens, porque) {
        if (!itens || !itens.length) {
            return porque ? '<p class="cf-implant-vazio">' + esc(porque) + '</p>' : '';
        }

        const total = itens.length;
        const pag = estado.planosPaginacao || (estado.planosPaginacao = { pagina: 1, acumulado: false });
        const totalPaginas = Math.max(1, Math.ceil(total / ORC_POR_PAGINA));
        if (pag.pagina > totalPaginas) pag.pagina = totalPaginas;
        if (pag.pagina < 1) pag.pagina = 1;

        const inicioIdx = pag.acumulado ? 0 : (pag.pagina - 1) * ORC_POR_PAGINA;
        const fimIdx = Math.min(
            pag.acumulado ? (pag.pagina * ORC_POR_PAGINA) : (inicioIdx + ORC_POR_PAGINA),
            total
        );
        const mostrados = itens.slice(inicioIdx, fimIdx);
        const numInicio = total === 0 ? 0 : (inicioIdx + 1);
        const numFim = fimIdx;

        const paginacaoHTML = total > ORC_POR_PAGINA
            ? '<div class="tb-paginacao" role="navigation" aria-label="' + esc(tr('Paginação do plano de ação')) + '">'
                + '<div class="tb-pag-resumo">' + tr('Mostrando <strong>%{ini}–%{fim}</strong> de <strong>%{total}</strong> ações', { ini: numInicio, fim: numFim, total }) + '</div>'
                + '<div class="tb-pag-botoes">'
                  + '<button type="button" class="tb-btn tb-btn-pag" data-planos-pag="ant"'
                    + (pag.pagina <= 1 ? ' disabled' : '') + ' aria-label="' + esc(tr('Página anterior')) + '">'
                    + '<i class="fi fi-rr-arrow-left" aria-hidden="true"></i> ' + esc(tr('Anterior')) + '</button>'
                  + '<span class="tb-pag-info">' + tr('Página <strong>%{pag}</strong> de <strong>%{total}</strong>', { pag: pag.pagina, total: totalPaginas }) + '</span>'
                  + '<button type="button" class="tb-btn tb-btn-pag" data-planos-pag="prox"'
                    + (pag.pagina >= totalPaginas ? ' disabled' : '') + ' aria-label="' + esc(tr('Próxima página')) + '">'
                    + esc(tr('Próxima')) + ' <i class="fi fi-rr-arrow-right" aria-hidden="true"></i></button>'
                  + '<button type="button" class="tb-btn tb-btn-pag tb-pag-mais" data-planos-pag="mais10"'
                    + (fimIdx >= total ? ' disabled' : '') + ' title="' + esc(tr('Expandir lista e mostrar mais 10 ações')) + '">'
                    + '<i class="fi fi-rr-plus" aria-hidden="true"></i> ' + esc(tr('Expandir +10')) + '</button>'
                  + (pag.acumulado && fimIdx > ORC_POR_PAGINA
                      ? '<button type="button" class="tb-btn tb-btn-pag" data-planos-pag="recolher"'
                        + ' title="' + esc(tr('Recolher para as 10 primeiras ações')) + '">'
                        + '<i class="fi fi-rr-minus" aria-hidden="true"></i> ' + esc(tr('Recolher')) + '</button>'
                      : '')
                + '</div>'
              + '</div>'
            : '';

        return ''
            + '<div class="tb-wrap cf-planos-tabela-wrap">'
              + '<table class="tb-tabela cf-planos-tabela">'
                + '<thead><tr>'
                  + '<th>' + esc(tr('Ação / Iniciativa')) + '</th>'
                  + '<th>' + esc(tr('Tema Estratégico')) + '</th>'
                  + '<th>' + esc(tr('Responsável')) + '</th>'
                  + '<th style="width: 140px; text-align: right;">' + esc(tr('Status')) + '</th>'
                + '</tr></thead>'
                + '<tbody>'
                  + mostrados.map(p => {
                      const tit = esc(p.titulo || p.nome || tr('Ação da Rede'));
                      const tema = esc(p.tema_nome || p.tema || tr('Geral'));
                      const resp = esc(p.responsavel || p.ies || '—');
                      const st = esc(p.status || 'em_planejamento');
                      return '<tr>'
                          + '<td><strong>' + tit + '</strong></td>'
                          + '<td><span class="tb-badge tb-neutro">' + tema + '</span></td>'
                          + '<td>' + resp + '</td>'
                          + '<td style="text-align: right;"><span class="tb-badge tb-info">' + st + '</span></td>'
                        + '</tr>';
                  }).join('')
                + '</tbody>'
              + '</table>'
            + '</div>'
            + paginacaoHTML;
    }

    const MAPA_TERMOS = {
        adesao_coordenadora: tr('Adesão da coordenadora — Anexo VIII'),
        adesao_associada: tr('Adesão da associada — Anexo IX'),
    };

    function urlArquivoTermo(arq) {
        if (!arq) return '';
        const s = String(arq).trim();
        if (!s) return '';
        if (s.startsWith('http://') || s.startsWith('https://') || s.startsWith('/')) return s;
        return '/api/files/' + encodeURIComponent(s);
    }

    // id: "Falta o PDF" vira botão que abre o registro para anexar o arquivo.
    // tipo: 'termo' (padrão) ou 'reuniao' — usa o mesmo gatilho do "Editar" do menu.
    function arquivoHTML(url, id, tipo) {
        if (url) {
            return '<a class="cf-arq cf-arq--ok" href="' + esc(url) + '" target="_blank" rel="noopener"><span class="cf-dot" aria-hidden="true"></span>' + esc(tr('PDF')) + '</a>';
        }
        const falta = '<span class="cf-dot cf-dot--alerta" aria-hidden="true"></span>' + esc(tr('Falta o PDF'));
        if (!id) return '<span class="cf-arq cf-arq--falta">' + falta + '</span>';
        const ehAta = tipo === 'reuniao';
        return '<button type="button" class="cf-arq cf-arq--falta '
            + (ehAta ? 'cf-btn-editar-reuniao" data-reuniao-id="' : 'cf-btn-editar-termo" data-termo-id="')
            + esc(id) + '" title="' + esc(tr('Anexar o PDF assinado')) + '">' + falta + '</button>';
    }

    function renderListaTermosHTML(itens, porque) {
        if (!itens || !itens.length) {
            return porque ? '<p class="cf-implant-vazio">' + esc(porque) + '</p>' : '';
        }
        const nomes = {};
        (estado.dados.diagnostico || []).forEach(i => { nomes[i.sigla || i.id] = i.nome_completo || ''; });
        const ordenados = itens.slice().sort((a, b) => {
            const ca = String(a.tipo).indexOf('coordenadora') >= 0 ? 0 : 1;
            const cb = String(b.tipo).indexOf('coordenadora') >= 0 ? 0 : 1;
            return ca - cb
                || String(a.parte_id || a.ies || '').localeCompare(String(b.parte_id || b.ies || ''))
                || String(a.data_assinatura || '').localeCompare(String(b.data_assinatura || ''));
        });
        return '<div class="tb-wrap cf-termos-tabela-wrap">'
            + '<table class="tb-tabela cf-termos-tabela">'
              + '<thead><tr>'
                + '<th>' + esc(tr('Instituição')) + '</th>'
                + '<th style="width: 260px;">' + esc(tr('Termo')) + '</th>'
                + '<th style="width: 130px;">' + esc(tr('Assinatura')) + '</th>'
                + '<th style="width: 130px;">' + esc(tr('Arquivo')) + '</th>'
                + '<th style="width: 44px; text-align: right;" aria-label="' + esc(tr('Ações')) + '"></th>'
              + '</tr></thead>'
              + '<tbody>'
                + ordenados.map(function (t) {
                    const id = String(t.id || '');
                    const rotuloTipo = MAPA_TERMOS[t.tipo] || t.tipo || tr('Termo');
                    const partes = rotuloTipo.split(' — ');
                    const dataFmt = t.data_assinatura
                        ? (window.CGT.fmtData ? window.CGT.fmtData(t.data_assinatura) : t.data_assinatura)
                        : '—';
                    const url = urlArquivoTermo(t.arquivo_id || t.arquivo);
                    const sigla = t.parte_id || t.ies || '';
                    const nome = nomes[sigla] || '';
                    return '<tr>'
                        + '<td>' + (sigla
                            ? '<strong class="cf-ies-sigla">' + esc(sigla) + '</strong>'
                              + (nome ? ' <span class="cf-ies-nome">— ' + esc(nome) + '</span>' : '')
                            : '—') + '</td>'
                        + '<td>' + esc(partes[0]) + (partes[1] ? ' <span class="cf-sec">· ' + esc(partes[1]) + '</span>' : '') + '</td>'
                        + '<td>' + esc(dataFmt) + '</td>'
                        + '<td>' + arquivoHTML(url, id) + '</td>'
                        + '<td style="text-align: right;">'
                          + '<div class="cf-dropdown-wrap">'
                            + '<button type="button" class="cf-dropdown-btn" data-cf-dropdown-trigger aria-haspopup="true" aria-expanded="false" title="' + esc(tr('Opções')) + '">'
                              + '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="3" r="1.6"/><circle cx="8" cy="8" r="1.6"/><circle cx="8" cy="13" r="1.6"/></svg>'
                            + '</button>'
                            + '<div class="cf-dropdown-menu" role="menu" hidden>'
                              + (url
                                  ? '<a class="cf-dropdown-item" href="' + esc(url) + '" target="_blank" rel="noopener" role="menuitem">'
                                    + '<i class="fi fi-rr-file-pdf" aria-hidden="true"></i> ' + esc(tr('Visualizar anexo'))
                                  + '</a>'
                                  : '')
                              + '<button type="button" class="cf-dropdown-item cf-btn-editar-termo" role="menuitem"'
                                + ' data-termo-id="' + esc(id) + '">'
                                + '<i class="fi fi-rr-pencil" aria-hidden="true"></i> ' + esc(url ? tr('Editar') : tr('Editar / anexar PDF'))
                              + '</button>'
                              + '<button type="button" class="cf-dropdown-item cf-dropdown-item-danger cf-btn-remover-termo" role="menuitem"'
                                + ' data-termo-id="' + esc(id) + '"'
                                + ' data-termo-nome="' + esc(rotuloTipo + (sigla ? ' (' + sigla + ')' : '')) + '">'
                                + '<i class="fi fi-rr-trash" aria-hidden="true"></i> ' + esc(tr('Remover'))
                              + '</button>'
                            + '</div>'
                          + '</div>'
                        + '</td>'
                      + '</tr>';
                }).join('')
              + '</tbody>'
            + '</table>'
          + '</div>';
    }

    async function removerTermoDireto(termoId, termoNome) {
        const conf = window.confirm(tr('Deseja realmente remover o termo "%{nome}"?', { nome: termoNome }));
        if (!conf) return;
        try {
            await excluirDocumento('termos', termoId);
            await recarregar();
        } catch (err) {
            alert(err.message || tr('Erro ao remover termo.'));
        }
    }

    const MAPA_INSTANCIAS_REUNIAO = {
        comite_gestor: tr('Comitê Gestor'),
        comite_administrativo: tr('Comitê Administrativo'),
        coordenacao_tema: tr('Coordenação de Tema'),
    };

    function renderListaReunioesHTML(itens, porque) {
        if (!itens || !itens.length) {
            return porque ? '<p class="cf-implant-vazio">' + esc(porque) + '</p>' : '';
        }
        return '<div class="tb-wrap cf-reunioes-tabela-wrap">'
            + '<table class="tb-tabela cf-reunioes-tabela">'
              + '<thead><tr>'
                + '<th style="width: 170px;">' + esc(tr('Data da reunião')) + '</th>'
                + '<th style="width: 180px;">' + esc(tr('Instância')) + '</th>'
                + '<th>' + esc(tr('Pauta / Deliberações')) + '</th>'
                + '<th style="width: 130px;">' + esc(tr('Envio à CAPES')) + '</th>'
                + '<th style="width: 130px;">' + esc(tr('Arquivo')) + '</th>'
                + '<th style="width: 44px; text-align: right;" aria-label="' + esc(tr('Ações')) + '"></th>'
              + '</tr></thead>'
              + '<tbody>'
                + itens.map(function (r) {
                    const id = String(r.id || '');
                    const dataFmt = window.CGT.fmtData ? window.CGT.fmtData(r.data) : (r.data || '—');
                    const envioFmt = r.data_envio_capes
                        ? (window.CGT.fmtData ? window.CGT.fmtData(r.data_envio_capes) : r.data_envio_capes)
                        : '—';
                    const pautaTxt = String(r.pauta || r.deliberacoes || '').trim();
                    const instTxt = MAPA_INSTANCIAS_REUNIAO[r.instancia] || r.instancia || tr('Comitê Gestor');
                    const badgePrimeira = r.primeira_reuniao
                        ? '<span class="cf-sec cf-reuniao-badge">' + esc(tr('1ª reunião')) + '</span>'
                        : '';
                    const url = urlArquivoTermo(r.arquivo_id || r.arquivo_ata || r.arquivo);
                    return '<tr>'
                        + '<td class="cf-reuniao-data-celula">'
                          + '<div class="cf-reuniao-data-wrap">'
                            + '<strong class="cf-reuniao-data-txt">' + esc(dataFmt) + '</strong>'
                            + badgePrimeira
                          + '</div>'
                        + '</td>'
                        + '<td>' + esc(instTxt) + '</td>'
                        + '<td>' + (pautaTxt ? esc(pautaTxt) : '<span class="cf-sec">' + esc(tr('Pauta não registrada')) + '</span>') + '</td>'
                        + '<td>' + (r.data_envio_capes ? esc(envioFmt) : '<span class="cf-sec">' + esc(tr('Não enviada')) + '</span>') + '</td>'
                        + '<td>' + arquivoHTML(url, id, 'reuniao') + '</td>'
                        + '<td style="text-align: right;">'
                          + '<div class="cf-dropdown-wrap">'
                            + '<button type="button" class="cf-dropdown-btn" data-cf-dropdown-trigger aria-haspopup="true" aria-expanded="false" title="' + esc(tr('Opções')) + '">'
                              + '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="3" r="1.6"/><circle cx="8" cy="8" r="1.6"/><circle cx="8" cy="13" r="1.6"/></svg>'
                            + '</button>'
                            + '<div class="cf-dropdown-menu" role="menu" hidden>'
                              + (url
                                  ? '<a class="cf-dropdown-item" href="' + esc(url) + '" target="_blank" rel="noopener" role="menuitem">'
                                    + '<i class="fi fi-rr-file-pdf" aria-hidden="true"></i> ' + esc(tr('Visualizar anexo'))
                                  + '</a>'
                                  : '')
                              + '<button type="button" class="cf-dropdown-item cf-btn-editar-reuniao" role="menuitem"'
                                + ' data-reuniao-id="' + esc(id) + '">'
                                + '<i class="fi fi-rr-pencil" aria-hidden="true"></i> ' + esc(tr('Editar'))
                              + '</button>'
                              + '<button type="button" class="cf-dropdown-item cf-dropdown-item-danger cf-btn-remover-reuniao" role="menuitem"'
                                + ' data-reuniao-id="' + esc(id) + '"'
                                + ' data-reuniao-data="' + esc(dataFmt) + '">'
                                + '<i class="fi fi-rr-trash" aria-hidden="true"></i> ' + esc(tr('Remover'))
                              + '</button>'
                            + '</div>'
                          + '</div>'
                        + '</td>'
                      + '</tr>';
                }).join('')
              + '</tbody>'
            + '</table>'
          + '</div>';
    }

    async function removerReuniaoDireto(reuniaoId, reuniaoData) {
        const conf = window.confirm(tr('Deseja realmente remover a ata da reunião de "%{data}"?', { data: reuniaoData }));
        if (!conf) return;
        try {
            await excluirDocumento('reunioes', reuniaoId);
            await recarregar();
        } catch (err) {
            alert(err.message || tr('Erro ao remover ata de reunião.'));
        }
    }

    const MAPA_RUBRICAS = {
        missoes_trabalho: tr('Missões de trabalho'),
        acoes_institucionais: tr('Ações institucionais'),
        manutencao_projetos: tr('Manutenção de projetos'),
        bolsas: tr('Bolsas'),
    };

    function labelDaAgencia(fonte, fonteNome) {
        const f = String(fonte || '').toLowerCase().trim();
        const fn = String(fonteNome || '').trim();
        if (f === 'capes') return 'CAPES';
        if (f === 'cnpq') return 'CNPq';
        if (f === 'fapeg' || (f === 'fap' && fn.toUpperCase() === 'FAPEG')) return 'FAPEG';
        if (f === 'fap') return fn ? ('FAP (' + fn + ')') : 'FAP';
        if (f === 'outra') return fn || tr('Outro');
        return fn || f.toUpperCase() || 'CAPES';
    }

    const ORC_POR_PAGINA = 10;

    function obterPaginacaoOrc(idx, total) {
        if (!estado.orcPaginacao[idx]) {
            estado.orcPaginacao[idx] = { pagina: 1, acumulado: false };
        }
        const pag = estado.orcPaginacao[idx];
        const totalPaginas = Math.max(1, Math.ceil(total / ORC_POR_PAGINA));
        if (pag.pagina > totalPaginas) pag.pagina = totalPaginas;
        if (pag.pagina < 1) pag.pagina = 1;
        return { pag, totalPaginas };
    }

    function renderResumoOrcamentoHTML(itens) {
        if (!itens || !itens.length) return '';
        const envelopes = envelopesDoBanco();
        if (!envelopes.length) return '';

        const totalGeral = envelopes.reduce(function (acc, e) { return acc + e.total; }, 0);
        const fmtPct = function (x) {
            return (Number.isFinite(x) ? x : 0).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%';
        };
        const barraHTML = function (pct, extraClasse) {
            const largura = Math.max(0, Math.min(100, pct || 0));
            return '<div class="cf-orc-pct">'
                + '<span class="cf-orc-pct-barra' + (extraClasse ? ' ' + extraClasse : '') + '" aria-hidden="true">'
                  + '<span style="width: ' + largura.toFixed(2) + '%;"></span>'
                + '</span>'
                + '<span class="cf-orc-pct-num">' + fmtPct(pct) + '</span>'
              + '</div>';
        };
        const menuHTML = function (attrs, rotulo, titulo) {
            return '<div class="cf-dropdown-wrap">'
                + '<button type="button" class="cf-dropdown-btn" data-cf-dropdown-trigger aria-haspopup="true" aria-expanded="false" title="' + esc(tr('Opções')) + '" aria-label="' + esc(titulo) + '">'
                  + '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="3" r="1.6"/><circle cx="8" cy="8" r="1.6"/><circle cx="8" cy="13" r="1.6"/></svg>'
                + '</button>'
                + '<div class="cf-dropdown-menu" role="menu" hidden>'
                  + '<button type="button" class="cf-dropdown-item" role="menuitem" data-orc-editar-detalhes ' + attrs + '>'
                    + '<i class="fi fi-rr-pencil" aria-hidden="true"></i> ' + esc(rotulo)
                  + '</button>'
                + '</div>'
              + '</div>';
        };

        const blocosHTML = envelopes.map(function (env, idx) {
            const agNome = labelDaAgencia(env.fonte, env.fonte_nome);
            const total = Number(env.total) || 0;
            const linhas = env.linhas || [];

            const topo = '<div class="cf-orc-env-topo">'
                + '<div class="cf-orc-env-tit">'
                  + '<strong class="cf-orc-env-valor">' + window.CGT.fmtMoeda(total) + '</strong>'
                  + '<span class="cf-orc-env-meta">' + esc(tr('aprovado · %{ag}', { ag: agNome })) + '</span>'
                + '</div>'
                + menuHTML('data-orc-env="' + idx + '"', tr('Editar orçamento'), tr('Ações do orçamento %{ag}', { ag: agNome }))
              + '</div>';

            if (!linhas.length) {
                return '<div class="cf-orc-env" data-orc-env-idx="' + idx + '">'
                    + topo
                    + '<p class="cf-orc-env-vazio"><i class="fi fi-rr-info" aria-hidden="true"></i> '
                      + tr('Rateio ainda não detalhado por tema, ano e rubrica. Use <strong>⋮ → Editar orçamento</strong> para distribuir o valor.') + '</p>'
                  + '</div>';
            }

            // Agrupa por tema e ordena do maior para o menor valor.
            const grupos = {};
            linhas.forEach(function (l, originalIdx) {
                const tema = String(l.tema || '').trim() || tr('Sem tema');
                if (!grupos[tema]) grupos[tema] = { tema: tema, total: 0, itens: [] };
                grupos[tema].total += Number(l.valor) || 0;
                grupos[tema].itens.push({ linha: l, originalIdx: originalIdx });
            });
            const listaGrupos = Object.keys(grupos).map(function (k) { return grupos[k]; })
                .sort(function (a, b) { return b.total - a.total || a.tema.localeCompare(b.tema); });
            const distribuido = listaGrupos.reduce(function (acc, g) { return acc + g.total; }, 0);
            const base = total > 0 ? total : distribuido;
            const sobra = Math.round((total - distribuido) * 100) / 100;

            let corpo = '';
            listaGrupos.forEach(function (g, gIdx) {
                const slug = 'orc-grupo-' + idx + '-' + gIdx;
                const pct = base > 0 ? (g.total / base) * 100 : 0;
                corpo += '<tr class="cf-orc-grupo-subcab recolhido" data-cf-toggle-grupo="' + slug + '" tabindex="0" role="button" aria-expanded="false" title="' + esc(tr('Clique para ver o detalhamento por ano e rubrica')) + '">'
                    + '<td>'
                      + '<span class="cf-orc-grupo-esquerda">'
                        + '<span class="cf-orc-grupo-seta" aria-hidden="true">'
                          + '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M4.646 6.646a.5.5 0 0 1 .708 0L8 9.293l2.646-2.647a.5.5 0 0 1 .708.708l-3 3a.5.5 0 0 1-.708 0l-3-3a.5.5 0 0 1 0-.708z"/></svg>'
                        + '</span>'
                        + '<strong class="cf-orc-grupo-tit">' + esc(g.tema) + '</strong>'
                      + '</span>'
                    + '</td>'
                    + '<td class="cf-orc-col-valor">' + window.CGT.fmtMoeda(g.total) + '</td>'
                    + '<td class="cf-orc-col-pct">' + barraHTML(pct) + '</td>'
                    + '<td class="cf-orc-col-acao"></td>'
                  + '</tr>';

                g.itens.slice().sort(function (a, b) {
                    const ca = String(a.linha.ano || '').localeCompare(String(b.linha.ano || ''));
                    if (ca !== 0) return ca;
                    return String(MAPA_RUBRICAS[a.linha.rubrica] || a.linha.rubrica || '')
                        .localeCompare(String(MAPA_RUBRICAS[b.linha.rubrica] || b.linha.rubrica || ''));
                }).forEach(function (it) {
                    const l = it.linha;
                    const rubrica = MAPA_RUBRICAS[l.rubrica] || l.rubrica || tr('Sem rubrica');
                    corpo += '<tr class="cf-orc-linha-item" data-cf-grupo-item="' + slug + '" style="display: none;">'
                        + '<td class="cf-orc-celula-ano">' + esc(l.ano || '—') + ' · ' + esc(rubrica) + '</td>'
                        + '<td class="cf-orc-col-valor">' + window.CGT.fmtMoeda(l.valor) + '</td>'
                        + '<td class="cf-orc-col-pct"></td>'
                        + '<td class="cf-orc-col-acao">'
                          + menuHTML('data-orc-linha-idx="' + it.originalIdx + '" data-orc-env="' + idx + '"', tr('Editar'), tr('Ações desta linha do rateio'))
                        + '</td>'
                      + '</tr>';
                });
            });

            if (Math.abs(sobra) >= 0.01) {
                const excedente = sobra < 0;
                const pctSobra = base > 0 ? (Math.abs(sobra) / base) * 100 : 0;
                corpo += '<tr class="cf-orc-rateio-sobra' + (excedente ? ' cf-orc-rateio-excedente' : '') + '">'
                    + '<td><span class="cf-orc-sobra-rot">'
                      + '<i class="fi ' + (excedente ? 'fi-rr-triangle-warning' : 'fi-rr-info') + '" aria-hidden="true"></i> '
                      + esc(excedente ? tr('Distribuído acima do aprovado') : tr('Não distribuído'))
                    + '</span></td>'
                    + '<td class="cf-orc-col-valor">' + (excedente ? '+ ' : '') + window.CGT.fmtMoeda(Math.abs(sobra)) + '</td>'
                    + '<td class="cf-orc-col-pct">' + barraHTML(pctSobra, 'cf-orc-pct-alerta') + '</td>'
                    + '<td class="cf-orc-col-acao"></td>'
                  + '</tr>';
            }

            return '<div class="cf-orc-env" data-orc-env-idx="' + idx + '">'
                + topo
                + '<div class="tb-wrap cf-orc-resumo-tabela-wrap">'
                  + '<table class="tb-tabela cf-orc-resumo-tabela cf-orc-rateio">'
                    + '<thead><tr>'
                      + '<th>' + esc(tr('Tema')) + '</th>'
                      + '<th class="cf-orc-col-valor">' + esc(tr('Valor')) + '</th>'
                      + '<th class="cf-orc-col-pct">' + esc(tr('% do total')) + '</th>'
                      + '<th class="cf-orc-col-acao" aria-label="' + esc(tr('Ações')) + '"></th>'
                    + '</tr></thead>'
                    + '<tbody>' + corpo + '</tbody>'
                    + '<tfoot><tr class="cf-orc-rateio-total">'
                      + '<td>' + esc(tr('Total')) + '</td>'
                      + '<td class="cf-orc-col-valor">' + window.CGT.fmtMoeda(total) + '</td>'
                      + '<td class="cf-orc-col-pct"><span class="cf-orc-pct-num">100%</span></td>'
                      + '<td class="cf-orc-col-acao"></td>'
                    + '</tr></tfoot>'
                  + '</table>'
                + '</div>'
              + '</div>';
        }).join('');

        const totalCard = envelopes.length > 1
            ? '<div class="cf-orc-total-rede">'
                + '<span class="cf-orc-total-rede-rotulo">' + esc(tr('Total da Rede (%{n} fontes)', { n: envelopes.length })) + '</span>'
                + '<strong class="cf-orc-total-rede-valor">' + window.CGT.fmtMoeda(totalGeral) + '</strong>'
              + '</div>'
            : '';

        return blocosHTML + totalCard;
    }

    function abrirEdicaoDetalhesOrcamento(sec, b, escopo, linhaIdx, envIdx) {
        irParaOrcamentoA4('edicao', envIdx || 0, linhaIdx);
    }

    function abrirEdicaoDetalhesOrcamentoModalAntigo(sec, b, escopo, linhaIdx, envIdx) {
        const modal = (sec && sec.querySelector('#cf-modal-orcamento')) || document.getElementById('cf-modal-orcamento');
        if (!modal) return;
        const painel = modal.querySelector('.cf-implant-form') || document.getElementById('cf-cad-orcamento');
        if (!painel) return;

        const modalTit = modal.querySelector('#cf-modal-tit-orcamento');
        const modalSubt = modal.querySelector('.cf-modal-subt');
        if (modalTit) modalTit.textContent = tr('Editar orçamento');
        if (modalSubt) modalSubt.textContent = tr('Estrutura da Rede · Rateio orçamentário');

        const doBanco = envelopesDoBanco();
        const eIdx = parseInt(envIdx || '0', 10);
        const envParaEditar = doBanco[eIdx] || doBanco[0] || null;

        montarPainelOrcamento(painel, { modo: 'edicao', envelope: envParaEditar });

        if (typeof modal.showModal === 'function') {
            try { if (!modal.open) modal.showModal(); } catch (_) { modal.setAttribute('open', ''); }
        } else {
            modal.setAttribute('open', '');
        }

        const form = painel.querySelector('form');
        if (!form) return;

        if (linhaIdx !== undefined && linhaIdx !== null && linhaIdx !== '') {
            const idx = parseInt(linhaIdx, 10);
            const tr = form.querySelector('.cf-orc-linha[data-idx="' + idx + '"]');
            if (tr) {
                let d = tr.parentElement;
                while (d && d !== form) { if (d.tagName === 'DETAILS') d.open = true; d = d.parentElement; }
                tr.scrollIntoView({ block: 'nearest', behavior: suavidade() });
                const campo = tr.querySelector('.cf-orc-valor') || tr.querySelector('input, select');
                if (campo) {
                    campo.focus();
                    return;
                }
            }
        }

        const primeiro = form.querySelector('.cf-orc-total') || form.querySelector('input, select');
        if (primeiro) primeiro.focus();
    }

    function fecharTodosDropdowns() {
        document.querySelectorAll('.cf-dropdown-menu').forEach(m => {
            m.hidden = true;
            const tr = m.closest('.cf-dropdown-wrap') && m.closest('.cf-dropdown-wrap').querySelector('[data-cf-dropdown-trigger]');
            if (tr) tr.setAttribute('aria-expanded', 'false');
        });
    }

    if (!window._cfDropdownGlobalListener) {
        window._cfDropdownGlobalListener = true;
        document.addEventListener('click', (ev) => {
            const trigger = ev.target.closest && ev.target.closest('[data-cf-dropdown-trigger]');
            if (trigger) {
                ev.preventDefault();
                const wrap = trigger.closest('.cf-dropdown-wrap');
                const menu = wrap && wrap.querySelector('.cf-dropdown-menu');
                const estaAberto = menu && !menu.hidden;

                fecharTodosDropdowns();

                if (!estaAberto && menu) {
                    menu.hidden = false;
                    trigger.setAttribute('aria-expanded', 'true');
                }
                return;
            }

            if (!ev.target.closest('.cf-dropdown-wrap') || ev.target.closest('.cf-dropdown-item')) {
                fecharTodosDropdowns();
            }
        });
        document.addEventListener('keydown', (ev) => {
            if (ev.key === 'Escape') fecharTodosDropdowns();
            if ((ev.key === 'Enter' || ev.key === ' ') && ev.target && ev.target.closest && ev.target.closest('[data-cf-toggle-grupo]')) {
                const tg = ev.target.closest('[data-cf-toggle-grupo]');
                ev.preventDefault();
                tg.click();
            }
        });
    }

    function aoClicarNoBloco(sec, b, escopo, ev) {
        const btnToggleGrupo = ev.target.closest && ev.target.closest('[data-cf-toggle-grupo]');
        if (btnToggleGrupo) {
            ev.preventDefault();
            const slug = btnToggleGrupo.getAttribute('data-cf-toggle-grupo');
            const estaExpandido = btnToggleGrupo.getAttribute('aria-expanded') === 'true';
            const novoEstado = !estaExpandido;
            btnToggleGrupo.setAttribute('aria-expanded', novoEstado ? 'true' : 'false');
            btnToggleGrupo.classList.toggle('recolhido', !novoEstado);

            const tabela = btnToggleGrupo.closest('table');
            if (tabela) {
                const linhasGrupo = tabela.querySelectorAll('[data-cf-grupo-item="' + slug + '"]');
                linhasGrupo.forEach(function (tr) {
                    tr.style.display = novoEstado ? '' : 'none';
                });
            }
            return;
        }

        const btnOrcPag = ev.target.closest && ev.target.closest('[data-orc-pag]');
        if (btnOrcPag && !btnOrcPag.disabled) {
            ev.preventDefault();
            const acao = btnOrcPag.getAttribute('data-orc-pag');
            const envIdx = parseInt(btnOrcPag.getAttribute('data-orc-env') || '0', 10);
            if (!estado.orcPaginacao[envIdx]) {
                estado.orcPaginacao[envIdx] = { pagina: 1, acumulado: false };
            }
            const pag = estado.orcPaginacao[envIdx];
            if (acao === 'ant' && pag.pagina > 1) {
                pag.pagina--;
                pag.acumulado = false;
            } else if (acao === 'prox') {
                pag.pagina++;
                pag.acumulado = false;
            } else if (acao === 'mais10') {
                pag.pagina++;
                pag.acumulado = true;
            } else if (acao === 'recolher') {
                pag.pagina = 1;
                pag.acumulado = false;
            }
            const hostResumo = sec.querySelector('.cf-orc-resumo-host');
            if (hostResumo) {
                hostResumo.innerHTML = renderResumoOrcamentoHTML(estado.dados.orcamento || []);
            }
            return;
        }
        const btnPlanosPag = ev.target.closest && ev.target.closest('[data-planos-pag]');
        if (btnPlanosPag && !btnPlanosPag.disabled) {
            ev.preventDefault();
            const acao = btnPlanosPag.getAttribute('data-planos-pag');
            const pag = estado.planosPaginacao || (estado.planosPaginacao = { pagina: 1, acumulado: false });
            if (acao === 'ant' && pag.pagina > 1) {
                pag.pagina--;
                pag.acumulado = false;
            } else if (acao === 'prox') {
                pag.pagina++;
                pag.acumulado = false;
            } else if (acao === 'mais10') {
                pag.pagina++;
                pag.acumulado = true;
            } else if (acao === 'recolher') {
                pag.pagina = 1;
                pag.acumulado = false;
            }
            const hostPlanos = sec.querySelector('.cf-planos-resumo-host');
            if (hostPlanos) {
                hostPlanos.innerHTML = renderListaPlanosHTML(estado.dados.planos || [], b.porque);
            }
            return;
        }

        const triggerDropdown = ev.target.closest && ev.target.closest('[data-cf-dropdown-trigger]');
        if (triggerDropdown) {
            ev.preventDefault();
            ev.stopPropagation();
            const wrap = triggerDropdown.closest('.cf-dropdown-wrap');
            const menu = wrap && wrap.querySelector('.cf-dropdown-menu');
            const estaAberto = menu && !menu.hidden;

            fecharTodosDropdowns();

            if (!estaAberto && menu) {
                menu.hidden = false;
                triggerDropdown.setAttribute('aria-expanded', 'true');
            }
            return;
        }

        const btnEditarDetalhes = ev.target.closest && ev.target.closest('[data-orc-editar-detalhes], .cf-btn-editar-detalhes');
        if (btnEditarDetalhes) {
            ev.preventDefault();
            fecharTodosDropdowns();
            abrirEdicaoDetalhesOrcamento(sec, b, escopo, btnEditarDetalhes.dataset.orcLinhaIdx, btnEditarDetalhes.dataset.orcEnv);
            return;
        }
        const btnEditar = ev.target.closest && ev.target.closest('.cf-btn-editar-ies');
        if (btnEditar) {
            ev.preventDefault();
            fecharTodosDropdowns();
            abrirModalEditarIes(btnEditar.dataset.iesId);
            return;
        }
        const btnRemover = ev.target.closest && ev.target.closest('.cf-btn-remover-ies');
        if (btnRemover) {
            ev.preventDefault();
            fecharTodosDropdowns();
            removerIesDireto(btnRemover.dataset.iesId, btnRemover.dataset.iesSigla);
            return;
        }
        const btnEditarTema = ev.target.closest && ev.target.closest('.cf-btn-editar-tema');
        if (btnEditarTema) {
            ev.preventDefault();
            fecharTodosDropdowns();
            abrirModalEditarTema(btnEditarTema.dataset.temaId);
            return;
        }
        const btnRemoverTema = ev.target.closest && ev.target.closest('.cf-btn-remover-tema');
        if (btnRemoverTema) {
            ev.preventDefault();
            fecharTodosDropdowns();
            removerTemaDireto(btnRemoverTema.dataset.temaId, btnRemoverTema.dataset.temaNome);
            return;
        }
        const btnEditarTermo = ev.target.closest && ev.target.closest('.cf-btn-editar-termo');
        if (btnEditarTermo) {
            ev.preventDefault();
            fecharTodosDropdowns();
            abrirEdicaoBloco(sec, b, escopo, btnEditarTermo.dataset.termoId);
            return;
        }
        const btnRemoverTermo = ev.target.closest && ev.target.closest('.cf-btn-remover-termo');
        if (btnRemoverTermo) {
            ev.preventDefault();
            removerTermoDireto(btnRemoverTermo.dataset.termoId, btnRemoverTermo.dataset.termoNome);
            return;
        }
        const btnEditarReuniao = ev.target.closest && ev.target.closest('.cf-btn-editar-reuniao');
        if (btnEditarReuniao) {
            ev.preventDefault();
            fecharTodosDropdowns();
            abrirEdicaoBloco(sec, b, escopo, btnEditarReuniao.dataset.reuniaoId);
            return;
        }
        const btnRemoverReuniao = ev.target.closest && ev.target.closest('.cf-btn-remover-reuniao');
        if (btnRemoverReuniao) {
            ev.preventDefault();
            removerReuniaoDireto(btnRemoverReuniao.dataset.reuniaoId, btnRemoverReuniao.dataset.reuniaoData);
            return;
        }

        const alvo = ev.target.closest
            && ev.target.closest('[data-cadastro], .cf-sug-add');
        if (!alvo || !sec.contains(alvo)) return;
        if (alvo.classList.contains('cf-sug-add')) {
            preencherComSugestao(sec, b, escopo, alvo);
        } else {
            abrirPeloBotao(sec, b, escopo);
        }
    }

    function reabrirCadastro(sec, b, escopo) {
        if (!estado.cadastroAberto.has(b.colecao)) return;
        const form = alternarCadastro(sec, b, escopo, true);
        if (!form || estado.salvou !== b.colecao) return;
        if (document.activeElement !== document.body) return;
        const primeiro = form.querySelector('input, select, textarea');
        if (primeiro) primeiro.focus({ preventScroll: true });
    }

    function integrarAbasNoCabecalho() {
        const nav = document.getElementById('cf-tabs-nav');
        if (!nav) return;
        const navbarLeft = document.querySelector('.top-navbar .navbar-left');
        if (!navbarLeft || nav.parentElement === navbarLeft) return;
        if (!navbarLeft.querySelector('.cf-tabs-sep')) {
            const sep = document.createElement('span');
            sep.className = 'nav-sep cf-tabs-sep';
            sep.setAttribute('aria-hidden', 'true');
            navbarLeft.appendChild(sep);
        }
        navbarLeft.appendChild(nav);
    }

    function atualizarBannerSinteticoEAbas() {
        integrarAbasNoCabecalho();
        const kpiVig = document.getElementById('cf-kpi-vigencia');
        const kpiOrc = document.getElementById('cf-kpi-orcamento');
        const kpiIes = document.getElementById('cf-kpi-ies');
        const kpiTem = document.getElementById('cf-kpi-temas');

        const v = vigenciaEfetiva();
        if (kpiVig) {
            if (v.inicio && v.fim) {
                kpiVig.textContent = tr('%{ini} a %{fim}', { ini: mesBR(v.inicio), fim: mesBR(v.fim) });
            } else if (v.inicio) {
                kpiVig.textContent = tr('A partir de %{ini}', { ini: mesBR(v.inicio) });
            } else {
                kpiVig.textContent = tr('Não informada');
            }
        }

        const orcItens = estado.dados.orcamento || [];
        const somaOrc = orcItens.reduce((acc, l) => acc + (Number(l.aprovado) || Number(l.valor) || 0), 0);
        if (kpiOrc) {
            kpiOrc.textContent = somaOrc > 0
                ? window.CGT.fmtMoeda(somaOrc)
                : 'R$ 0,00';
        }

        const iesItens = estado.dados.diagnostico || [];
        if (kpiIes) {
            kpiIes.textContent = iesItens.length === 1 ? tr('1 instituição') : tr('%{n} instituições', { n: iesItens.length });
        }

        const temasItens = estado.dados.temas || [];
        if (kpiTem) {
            kpiTem.textContent = temasItens.length === 1 ? tr('1 tema') : tr('%{n} temas', { n: temasItens.length });
        }

        const count0 = document.getElementById('cf-tab-count-0');
        const count1 = document.getElementById('cf-tab-count-1');
        const count2 = document.getElementById('cf-tab-count-2');
        if (count0) count0.textContent = tr('%{ies} IES · %{temas} Temas', { ies: iesItens.length, temas: temasItens.length });
        if (count1) count1.textContent = orcItens.length === 1 ? tr('1 Linha') : tr('%{n} Linhas', { n: orcItens.length });
        if (count2) count2.textContent = tr('Governança e Comitês');

        const nav = document.getElementById('cf-tabs-nav');
        if (nav) {
            nav.querySelectorAll('.ioc-tab-btn').forEach(b => {
                const idx = Number(b.getAttribute('data-cf-tab') || 0);
                const ativo = idx === estado.abaAtiva;
                b.classList.toggle('active', ativo);
                b.setAttribute('aria-selected', ativo ? 'true' : 'false');
                if (ativo) document.title = tr('%{aba} · Estrutura da Rede · CAPES Global', { aba: b.textContent.trim() });
            });

            if (!nav._ligado) {
                nav._ligado = true;
                nav.querySelectorAll('.ioc-tab-btn').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const tabIdx = Number(btn.getAttribute('data-cf-tab') || 0);
                        if (estado.abaAtiva === tabIdx) return;
                        estado.abaAtiva = tabIdx;
                        try {
                            const url = new URL(window.location.href);
                            url.searchParams.set('aba', String(tabIdx + 1));
                            window.history.replaceState(null, '', url);
                        } catch (_) { /* sem URL API: segue sem persistir */ }
                        atualizarBannerSinteticoEAbas();
                        renderImplantacao();
                    });
                });
            }
        }
    }

    function renderImplantacao() {
        const host = document.getElementById('cf-implantacao');
        if (!host || !window.CGT_FORM || !window.CGT_CAMPOS_DE) return;
        host.innerHTML = '';
        if (!montaARede()) return;

        const pane0 = document.getElementById('cf-tab-pane-0');
        const pane1 = document.getElementById('cf-tab-pane-1');
        const pane2 = document.getElementById('cf-tab-pane-2');

        const panes = [
            { el: pane0, display: 'grid' },
            { el: pane1, display: 'flex' },
            { el: pane2, display: 'flex' }
        ];

        panes.forEach((p, idx) => {
            if (!p.el) return;
            const ativo = (idx === estado.abaAtiva);
            p.el.classList.toggle('active', ativo);
            if (ativo) {
                p.el.innerHTML = '';
                p.el.removeAttribute('hidden');
                p.el.style.display = p.display;
            } else {
                p.el.setAttribute('hidden', '');
                p.el.style.display = 'none';
                p.el.innerHTML = '';
            }
        });

        if (estado.abaAtiva === 2 && pane2) {
            pane2.innerHTML = '<div id="cf-pane-inst-termos-reunioes" class="cf-col-termos-reunioes"></div>'
                            + '<section class="tl-secao tl-card" id="cf-membros"></section>';
        }

        const paneInst = document.getElementById('cf-pane-inst-termos-reunioes');

        for (const b of IMPLANTACAO) {
            if (b.colecao === 'planos') continue;

            if (abaDaColecao(b.colecao) !== estado.abaAtiva) continue;

            const escopo = window.CGT.escopoDeEscrita(b.colecao, estado.sessao);
            if (!escopo) continue;

            const itens = estado.dados[b.colecao] || [];

            const antes = (b.depende && !(estado.dados[b.depende] || []).length)
                ? IMPLANTACAO.find(function (x) { return x.colecao === b.depende; })
                : null;
            const idPainel = 'cf-cad-' + b.colecao;

            const meta = metaModalCadastro(b);
            const sec = document.createElement('section');
            sec.className = 'tl-secao tl-card';
            const contagem = b.colecao === 'orcamento'
                ? envelopesDoBanco().length
                : itens.length;
            const contagemLabel = b.colecao === 'orcamento'
                ? (contagem === 1 ? tr('1 fonte') : tr('%{n} fontes', { n: contagem }))
                : (contagem === 1 ? tr('1 %{item}', { item: b.singular }) : tr('%{n} %{itens}', { n: contagem, itens: b.plural || b.singular }));
            sec.innerHTML = '<div class="tb-cab"><div class="tb-cab-tit">'
                + '<h3>' + esc(b.titulo) + '</h3>'
                + '<span class="tb-contagem">' + esc(contagemLabel) + '</span>'
                + '</div><div class="tb-cab-acoes">'

                  + ((antes || (b.colecao === 'termos' && situacaoTermos().completo)) ? ''
                     : '<button type="button" class="tb-btn tb-btn-cadastro"'
                       + ' data-cadastro aria-haspopup="dialog">'
                       + '<i class="fi fi-rr-plus-small" aria-hidden="true"></i> ' + esc(tr('Cadastrar %{item}', { item: b.acao || b.singular }))
                       + '</button>')
                  + (b.completa
                     ? (b.colecao === 'orcamento'
                        ? '<a class="cf-link-discreto" href="' + esc(b.completa.href)
                          + '">' + esc(tr('Abrir em %{onde}', { onde: b.completa.onde })) + ' <span aria-hidden="true">→</span></a>'
                        : '<a class="cf-link-discreto" href="' + esc(b.completa.href)
                          + '" title="' + esc(tr('Completar em %{onde}', { onde: b.completa.onde })) + '">' + esc(b.completa.onde) + ' <span aria-hidden="true">→</span></a>')
                     : '')
                + '</div></div>'
                + (estado.salvou === b.colecao
                    ? '<div class="mb-status mb-ok" style="margin: 8px 0 12px; padding: 8px 12px; border-radius: 7px; background: var(--cgt-ok-bg, #E8F5E9); border: 1px solid var(--cgt-ok-borda, #C8E6C9); color: var(--cgt-ok-fg, #2E7D32); font-weight: 600;">'
                      + '<i class="fi fi-rr-check-circle" aria-hidden="true"></i> ' + esc(tr('Salvo com sucesso.'))
                      + '</div>'
                    : '')
                + (b.colecao === 'diagnostico'
                    ? renderListaIesHTML(itens)
                    : (b.colecao === 'temas'
                        ? renderListaTemasHTML(itens, b.porque)
                        : (b.colecao === 'orcamento'
                            ? '<div class="cf-orc-resumo-host">' + renderResumoOrcamentoHTML(itens) + '</div>'
                            : (b.colecao === 'planos'
                                ? '<div class="cf-planos-resumo-host">' + renderListaPlanosHTML(itens, b.porque) + '</div>'
                                : (b.colecao === 'termos'
                                    ? renderListaTermosHTML(itens, b.porque)
                                    : (b.colecao === 'reunioes'
                                        ? renderListaReunioesHTML(itens, b.porque)
                                        : (itens.length
                                            ? '<p class="cf-implant-itens">' + itens.slice(0, 12).map(function (i) {
                                                const cru = i[b.rotulo];
                                                const texto = (cru || i.id);
                                                return '<span class="tb-badge tb-neutro">'
                                                     + esc(texto) + '</span>';
                                              }).join(' ')
                                              + (itens.length > 12
                                                  ? ' <span class="cf-implant-mais">'
                                                    + esc(tr('e mais %{n}', { n: itens.length - 12 })) + '</span>'
                                                  : '')
                                              + '</p>'
                                            : (b.porque ? '<p class="cf-implant-vazio">' + esc(b.porque) + '</p>' : '')
                                          )
                                      )
                                  )
                              )
                          )
                      )
                  )

                + (b.lista === 'instituicoes'
                    ? sugestaoHTML(estado.doEdital,
                        new Set(itens.map(i => i.sigla || i.id)))
                    : '')

                + (antes
                    ? '<p class="cf-implant-vazio">'
                      + esc(tr('Cadastre antes: %{titulo}.', { titulo: antes.titulo })) + '</p>'
                    : '<dialog class="cf-modal mb-modal' + (b.colecao === 'orcamento' ? ' cf-modal-a4' : '') + '" id="cf-modal-' + b.colecao + '" aria-labelledby="cf-modal-tit-' + b.colecao + '">'
                        + '<div class="cf-modal-caixa mb-modal-caixa">'
                          + '<div class="cf-modal-header mb-modal-header">'
                            + '<div>'
                              + '<h3 id="cf-modal-tit-' + b.colecao + '">' + esc(meta.titulo) + '</h3>'
                              + '<span class="cf-modal-subt mb-modal-subt">' + esc(meta.subt) + '</span>'
                            + '</div>'
                            + '<button type="button" class="cf-modal-fechar mb-modal-fechar" data-modal-fechar aria-label="' + esc(tr('Fechar modal')) + '">'
                              + '<i class="fi fi-rr-cross" aria-hidden="true"></i>'
                            + '</button>'
                          + '</div>'
                          + '<div class="cf-modal-body mb-modal-body">'
                            + '<div class="cf-implant-form" id="' + idPainel + '"></div>'
                          + '</div>'
                        + '</div>'
                      + '</dialog>');

            let containerAlvo = host;
            if (pane0 && (b.colecao === 'diagnostico' || b.colecao === 'temas')) {
                containerAlvo = pane0;
            } else if (pane1 && b.colecao === 'orcamento') {
                containerAlvo = pane1;
            } else if (paneInst && (b.colecao === 'termos' || b.colecao === 'reunioes')) {
                containerAlvo = paneInst;
            }
            containerAlvo.appendChild(sec);

            if (antes) continue;

            const modalDialog = sec.querySelector('#cf-modal-' + b.colecao);
            if (modalDialog) {
                const btnFechar = modalDialog.querySelector('[data-modal-fechar]');
                if (btnFechar) {
                    btnFechar.addEventListener('click', () => fecharModalCadastro(b.colecao));
                }
                modalDialog.addEventListener('click', (ev) => {
                    // Só o fundo (alvo = o próprio <dialog>) fecha: o input.click() do campo de arquivo
                    // gera um clique sintético em (0,0), que pela posição pareceria "fora".
                    if (ev.target !== modalDialog) return;
                    const rect = modalDialog.getBoundingClientRect();
                    const isInDialog = (
                        rect.top <= ev.clientY &&
                        ev.clientY <= rect.top + rect.height &&
                        rect.left <= ev.clientX &&
                        ev.clientX <= rect.left + rect.width
                    );
                    if (!isInDialog) fecharModalCadastro(b.colecao);
                });
            }

            sec.addEventListener('click',
                (ev) => aoClicarNoBloco(sec, b, escopo, ev));
        }

        estado.salvou = null;

        if (estado.abaAtiva === 0 && pane0) {
            renderTemaPpgs(pane0);
        }

        if (estado.abaAtiva === 2) {
            renderMembros();
        } else {
            const hostMembros = document.getElementById('cf-membros');
            if (hostMembros) hostMembros.innerHTML = '';
        }

        atualizarBannerSinteticoEAbas();
    }

    function obterContextoRedeApi() {
        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
        const token = localStorage.getItem('cgt_token');
        const headers = token ? { Authorization: 'Bearer ' + token } : {};
        return { rede, headers };
    }

    async function carregarTemaPpgs() {
        const { rede, headers } = obterContextoRedeApi();
        if (!rede) return [];
        try {
            const res = await fetch(`/api/rede/${encodeURIComponent(rede)}/tema_ppgs`, { headers });
            if (!res.ok) return [];
            const data = await res.json();
            return Array.isArray(data) ? data : [];
        } catch (_) {
            return [];
        }
    }

    function renderTemaPpgs(pane0) {
        const lista = Array.isArray(estado.temaPpgs) ? estado.temaPpgs : [];
        const temas = (estado.dados.temas || []).map(t => t.nome || t.titulo || t.id).filter(Boolean);
        const iesLista = iesDaRede();
        const editavel = podeCadastrar();

        // Tabela única (sem agrupamento), ordenada por IES → Tema → Nota desc.
        const ordenados = lista.slice().sort((a, b) => {
            const cIes = String(a.ies || '').localeCompare(String(b.ies || ''));
            if (cIes !== 0) return cIes;
            const cTema = String(a.tema_nome || '').localeCompare(String(b.tema_nome || ''));
            if (cTema !== 0) return cTema;
            return (Number(b.nota) || 0) - (Number(a.nota) || 0);
        });

        if (!estado.ppgFiltro) estado.ppgFiltro = { ies: '', tema: '', nota: '', pagina: 1 };
        const PPG_POR_PAGINA = 10;
        const filtro = estado.ppgFiltro;
        const unicos = (campo) => Array.from(new Set(ordenados.map(p => String(p[campo] || '').trim()).filter(Boolean)))
            .sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
        // Descarta filtros cujo valor sumiu da lista (ex.: após remover o último vínculo daquela IES).
        [['ies', 'ies'], ['tema', 'tema_nome'], ['nota', 'nota']].forEach(([k, campo]) => {
            if (filtro[k] && !unicos(campo).includes(filtro[k])) filtro[k] = '';
        });
        const optsFiltro = (valores, atual, rotuloTodos, prefixo) => '<option value="">' + esc(rotuloTodos) + '</option>'
            + valores.map(v => '<option value="' + esc(v) + '"' + (atual === v ? ' selected' : '') + '>' + esc(prefixo === 'Nota ' ? tr('Nota %{v}', { v }) : ((prefixo || '') + v)) + '</option>').join('');

        const colunasTotal = editavel ? 5 : 4;
        const linhaHtml = (p) => {
            const badgeNota = Number(p.nota) >= 5 ? 'tb-ok' : 'tb-neutro';
            const id = esc(String(p.id));
            return '<tr data-id="' + id + '">'
                + '<td>' + esc(p.nome_ppg || '—') + '</td>'
                + '<td><span class="tb-badge tb-neutro">' + esc(p.ies || '—') + '</span></td>'
                + '<td>' + esc(p.tema_nome || '—') + '</td>'
                + '<td style="text-align: center;"><span class="tb-badge ' + badgeNota + '">' + esc(tr('Nota %{v}', { v: p.nota || '—' })) + '</span></td>'
                + (editavel
                    ? '<td class="tb-col-acao">'
                      + '<div class="tb-dropdown-wrap">'
                        + '<button type="button" class="tb-dropdown-btn" data-tb-dropdown-trigger aria-haspopup="true" aria-expanded="false" title="' + esc(tr('Opções')) + '" aria-label="' + esc(tr('Ações para este vínculo')) + '">'
                          + '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="3" r="1.6"/><circle cx="8" cy="8" r="1.6"/><circle cx="8" cy="13" r="1.6"/></svg>'
                        + '</button>'
                        + '<div class="tb-dropdown-menu" role="menu" hidden>'
                          + '<button type="button" class="tb-dropdown-item" role="menuitem" data-editar-tema-ppg="' + id + '">'
                            + '<i class="fi fi-rr-pencil" aria-hidden="true"></i> ' + esc(tr('Editar'))
                          + '</button>'
                          + '<button type="button" class="tb-dropdown-item tb-dropdown-item-danger" role="menuitem" data-remover-tema-ppg="' + id + '">'
                            + '<i class="fi fi-rr-trash" aria-hidden="true"></i> ' + esc(tr('Remover'))
                          + '</button>'
                        + '</div>'
                      + '</div>'
                    + '</td>'
                    : '')
                + '</tr>';
        };
        const filtrados = () => ordenados.filter(p =>
            (!filtro.ies || String(p.ies || '').trim() === filtro.ies)
            && (!filtro.tema || String(p.tema_nome || '').trim() === filtro.tema)
            && (!filtro.nota || String(p.nota || '').trim() === filtro.nota));
        const paginaAtual = () => {
            const total = filtrados().length;
            const totalPaginas = Math.max(1, Math.ceil(total / PPG_POR_PAGINA));
            if (!(filtro.pagina >= 1)) filtro.pagina = 1;
            if (filtro.pagina > totalPaginas) filtro.pagina = totalPaginas;
            return { total, totalPaginas, pagina: filtro.pagina };
        };
        const corpoTabelaHtml = () => {
            const itens = filtrados();
            const { pagina } = paginaAtual();
            const ini = (pagina - 1) * PPG_POR_PAGINA;
            return itens.length
                ? itens.slice(ini, ini + PPG_POR_PAGINA).map(linhaHtml).join('')
                : '<tr><td colspan="' + colunasTotal + '" class="tb-nada" style="text-align: center; padding: 14px;">' + esc(tr('Nenhum vínculo encontrado para os filtros selecionados.')) + '</td></tr>';
        };
        const paginacaoHtml = () => {
            const { total, totalPaginas, pagina } = paginaAtual();
            if (total <= PPG_POR_PAGINA) return '';
            const ini = (pagina - 1) * PPG_POR_PAGINA + 1;
            const fim = Math.min(pagina * PPG_POR_PAGINA, total);
            return '<div class="tb-paginacao" role="navigation" aria-label="' + esc(tr('Paginação dos PPGs vinculados')) + '">'
                + '<div class="tb-pag-resumo">' + tr('Mostrando <strong>%{ini}–%{fim}</strong> de <strong>%{total}</strong> vínculos', { ini, fim, total }) + '</div>'
                + '<div class="tb-pag-botoes">'
                  + '<button type="button" class="tb-btn tb-btn-pag" data-ppg-pag="ant"'
                    + (pagina <= 1 ? ' disabled' : '') + ' aria-label="' + esc(tr('Página anterior')) + '">'
                    + '<i class="fi fi-rr-arrow-left" aria-hidden="true"></i> ' + esc(tr('Anterior')) + '</button>'
                  + '<span class="tb-pag-info">' + tr('Página <strong>%{pag}</strong> de <strong>%{total}</strong>', { pag: pagina, total: totalPaginas }) + '</span>'
                  + '<button type="button" class="tb-btn tb-btn-pag" data-ppg-pag="prox"'
                    + (pagina >= totalPaginas ? ' disabled' : '') + ' aria-label="' + esc(tr('Próxima página')) + '">'
                    + esc(tr('Próxima')) + ' <i class="fi fi-rr-arrow-right" aria-hidden="true"></i></button>'
                + '</div>'
              + '</div>';
        };

        let tabelaHtml = '';
        if (!ordenados.length) {
            tabelaHtml = '<p class="cf-implant-vazio">' + tr('Nenhum Programa de Pós-Graduação (PPG) vinculado a Temas e IES ainda. Use <strong>+ Vincular PPG</strong> para cadastrar os programas participantes da Rede.') + '</p>';
        } else {
            tabelaHtml = '<div class="tb-barra-linha" style="margin-top: 8px;">'
                + '<select class="tb-filtro-select" data-filtro-tema-ppg="ies" aria-label="' + esc(tr('Filtrar por IES')) + '">'
                  + optsFiltro(unicos('ies'), filtro.ies, tr('Todas as IES')) + '</select>'
                + '<select class="tb-filtro-select" data-filtro-tema-ppg="tema" aria-label="' + esc(tr('Filtrar por Tema')) + '">'
                  + optsFiltro(unicos('tema_nome'), filtro.tema, tr('Todos os temas')) + '</select>'
                + '<select class="tb-filtro-select" data-filtro-tema-ppg="nota" aria-label="' + esc(tr('Filtrar por nota CAPES')) + '">'
                  + optsFiltro(unicos('nota'), filtro.nota, tr('Todas as notas'), 'Nota ') + '</select>'
                + '</div>'
                + '<div class="tb-wrap" style="margin-top: 8px;">'
                + '<table class="tb-tabela">'
                + '<thead><tr>'
                + '<th>' + esc(tr('Nome do PPG')) + '</th>'
                + '<th>' + esc(tr('IES')) + '</th>'
                + '<th>' + esc(tr('Tema')) + '</th>'
                + '<th style="text-align: center;">' + esc(tr('Nota CAPES')) + '</th>'
                + (editavel ? '<th class="tb-col-acao" aria-label="' + esc(tr('Ações')) + '"></th>' : '')
                + '</tr></thead>'
                + '<tbody id="cf-tema-ppgs-tbody">' + corpoTabelaHtml() + '</tbody>'
                + '</table></div>'
                + '<div id="cf-tema-ppgs-paginacao">' + paginacaoHtml() + '</div>';
        }

        const optTemas = ['<option value="">' + esc(tr('Selecione o tema…')) + '</option>']
            .concat(temas.map(t => '<option value="' + esc(t) + '">' + esc(t) + '</option>'))
            .join('');
        const optIes = ['<option value="">' + esc(tr('Selecione a IES…')) + '</option>']
            .concat(iesLista.map(i => '<option value="' + esc(i.sigla) + '">' + esc(i.sigla + (i.nome ? ' — ' + i.nome : '')) + '</option>'))
            .join('');
        const optNotas = ['<option value=""></option>']
            .concat(['3', '4', '5', '6', '7'].map(n => '<option value="' + n + '">' + n + '</option>'))
            .join('');

        const modalHtml = '<dialog class="cf-modal mb-modal" id="modal-tema-ppg" aria-labelledby="modal-tema-ppg-tit">'
            + '<div class="cf-modal-caixa mb-modal-caixa">'
              + '<div class="cf-modal-header mb-modal-header">'
                + '<div>'
                  + '<h3 id="modal-tema-ppg-tit">' + esc(tr('Vincular PPG')) + '</h3>'
                  + '<span class="cf-modal-subt mb-modal-subt">' + esc(tr('Programa da Plataforma Sucupira ligado a um tema e a uma IES da rede.')) + '</span>'
                + '</div>'
                + '<button type="button" class="cf-modal-fechar mb-modal-fechar" data-modal-fechar aria-label="' + esc(tr('Fechar')) + '">'
                  + '<i class="fi fi-rr-cross" aria-hidden="true"></i>'
                + '</button>'
              + '</div>'
              + '<div class="cf-modal-body mb-modal-body">'
                + '<form id="form-tema-ppg" class="mb-form fc-form fc-modal-padrao">'
                  + '<input type="hidden" name="vinculo_id" value="">'
                  + '<div class="fc-grade">'
                    + '<label data-campo="ies"><span class="fc-rot">' + esc(tr('IES')) + '</span>'
                      + '<select name="ies" required>' + optIes + '</select>'
                    + '</label>'
                    + '<label data-campo="tema_nome"><span class="fc-rot">' + esc(tr('Tema')) + '</span>'
                      + '<select name="tema_nome" required data-sem-enriquecer>' + optTemas + '</select>'
                    + '</label>'
                    + '<label data-campo="codigo_ppg"><span class="fc-rot">' + esc(tr('Código Sucupira')) + '</span>'
                      + '<input type="text" name="codigo_ppg" required placeholder="' + esc(tr('Ex.: 52001016001P0')) + '" autocomplete="off" spellcheck="false">'
                    + '</label>'
                    + '<label data-campo="nome_ppg"><span class="fc-rot">' + esc(tr('Nome do programa')) + '</span>'
                      + '<input type="text" name="nome_ppg" required placeholder="' + esc(tr('Ex.: Engenharia Elétrica')) + '" autocomplete="off">'
                    + '</label>'
                    + '<label data-campo="nota"><span class="fc-rot">' + esc(tr('Nota CAPES')) + '</span>'
                      + '<select name="nota" required data-seg>' + optNotas + '</select>'
                    + '</label>'
                  + '</div>'
                  + '<div class="mb-acoes fc-rodape">'
                    + '<span class="mb-status" id="tema-ppg-status" role="status" aria-live="polite"></span>'
                    + '<button type="button" class="mb-btn mb-btn-secundario" data-modal-cancelar>' + esc(tr('Cancelar')) + '</button>'
                    + '<button type="submit" class="mb-btn mb-btn-primario" id="tema-ppg-salvar">' + esc(tr('Vincular PPG')) + '</button>'
                  + '</div>'
                + '</form>'
              + '</div>'
            + '</div>'
          + '</dialog>';

        const sec = document.createElement('section');
        sec.className = 'tl-secao tl-card';
        sec.id = 'cf-tema-ppgs-secao';
        sec.style.gridColumn = '1 / -1';
        sec.innerHTML = '<div class="tb-cab"><div class="tb-cab-tit">'
            + '<h3>' + esc(tr('Programas de Pós-Graduação (PPGs) Vinculados')) + '</h3>'
            + '<span class="tb-contagem" id="cf-tema-ppgs-contagem"></span>'
            + '</div><div class="tb-cab-acoes">'
            + (editavel
                ? '<button type="button" class="tb-btn tb-btn-cadastro" id="btn-novo-tema-ppg" aria-haspopup="dialog">' + esc(tr('+ Vincular PPG')) + '</button>'
                : '')
            + '</div></div>'
            + tabelaHtml
            + modalHtml;

        pane0.appendChild(sec);

        const modal = sec.querySelector('#modal-tema-ppg');
        if (window.CGT_FORM && window.CGT_FORM.enriquecerControles) {
            window.CGT_FORM.enriquecerControles(sec.querySelector('#form-tema-ppg'));
        }
        const fecharModal = () => {
            if (!modal) return;
            if (typeof modal.close === 'function') modal.close();
            else modal.removeAttribute('open');
        };
        const formModal = sec.querySelector('#form-tema-ppg');
        const abrirModal = (item) => {
            if (!modal) return;
            const st = modal.querySelector('#tema-ppg-status');
            if (st) { st.textContent = ''; st.className = 'mb-status'; }
            const tit = modal.querySelector('#modal-tema-ppg-tit');
            if (tit) tit.textContent = item ? tr('Editar vínculo de PPG') : tr('Vincular PPG');
            const btnSalvar = modal.querySelector('#tema-ppg-salvar');
            if (btnSalvar) btnSalvar.textContent = item ? tr('Salvar alterações') : tr('Vincular PPG');
            if (formModal) {
                formModal.reset();
                const el = formModal.elements;
                el.vinculo_id.value = item ? String(item.id) : '';
                if (item) {
                    // Garante que valores legados fora das listas apareçam selecionados.
                    const setSelect = (sel, valor) => {
                        const v = String(valor || '').trim();
                        if (v && !Array.from(sel.options).some(o => o.value === v)) {
                            sel.add(new Option(v, v));
                        }
                        sel.value = v;
                    };
                    setSelect(el.tema_nome, item.tema_nome);
                    setSelect(el.ies, item.ies);
                    setSelect(el.nota, item.nota);
                    el.codigo_ppg.value = item.codigo_ppg || '';
                    el.nome_ppg.value = item.nome_ppg || '';
                }
                // Controles do modal padrão (segmentado/busca) acompanham os selects.
                ['ies', 'tema_nome', 'nota'].forEach(n => el[n] && el[n].dispatchEvent(new Event('change')));
            }
            if (typeof modal.showModal === 'function') {
                try { if (!modal.open) modal.showModal(); } catch (_) { modal.setAttribute('open', ''); }
            } else {
                modal.setAttribute('open', '');
            }
            if (formModal && formModal.elements.ies) formModal.elements.ies.focus();
        };

        const btnNovo = sec.querySelector('#btn-novo-tema-ppg');
        if (btnNovo) btnNovo.addEventListener('click', () => abrirModal(null));

        const tbody = sec.querySelector('#cf-tema-ppgs-tbody');
        const contagem = sec.querySelector('#cf-tema-ppgs-contagem');
        const atualizarContagem = () => {
            if (!contagem) return;
            const n = filtrados().length;
            const total = ordenados.length;
            const rot = (x) => x === 1 ? tr('1 vínculo') : tr('%{n} vínculos', { n: x });
            contagem.textContent = n === total ? rot(total) : tr('%{n} de %{rot}', { n, rot: rot(total) });
        };
        atualizarContagem();

        const pagHost = sec.querySelector('#cf-tema-ppgs-paginacao');
        const redesenharTabela = () => {
            if (tbody) tbody.innerHTML = corpoTabelaHtml();
            if (pagHost) pagHost.innerHTML = paginacaoHtml();
            atualizarContagem();
        };
        sec.querySelectorAll('[data-filtro-tema-ppg]').forEach(sel => {
            sel.addEventListener('change', () => {
                filtro[sel.getAttribute('data-filtro-tema-ppg')] = sel.value;
                filtro.pagina = 1;
                redesenharTabela();
            });
        });
        if (pagHost) {
            pagHost.addEventListener('click', (ev) => {
                const btn = ev.target.closest('[data-ppg-pag]');
                if (!btn || btn.disabled) return;
                filtro.pagina += btn.getAttribute('data-ppg-pag') === 'prox' ? 1 : -1;
                redesenharTabela();
            });
        }

        const fecharMenusTemaPpg = () => {
            sec.querySelectorAll('.tb-dropdown-menu:not([hidden])').forEach(m => {
                m.hidden = true;
                const tr = m.parentElement && m.parentElement.querySelector('[data-tb-dropdown-trigger]');
                if (tr) tr.setAttribute('aria-expanded', 'false');
            });
        };
        if (!estado.ppgMenuGlobalOk) {
            // Um único listener global: fecha o menu ⋮ ao clicar fora, rolar ou Esc.
            estado.ppgMenuGlobalOk = true;
            const fecharGlobal = () => {
                const s = document.getElementById('cf-tema-ppgs-secao');
                if (!s) return;
                s.querySelectorAll('.tb-dropdown-menu:not([hidden])').forEach(m => {
                    m.hidden = true;
                    const tr = m.parentElement && m.parentElement.querySelector('[data-tb-dropdown-trigger]');
                    if (tr) tr.setAttribute('aria-expanded', 'false');
                });
            };
            document.addEventListener('click', (ev) => {
                if (!ev.target.closest('#cf-tema-ppgs-secao .tb-dropdown-wrap')) fecharGlobal();
            });
            window.addEventListener('scroll', fecharGlobal, true);
            document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') fecharGlobal(); });
        }

        const removerVinculo = async (vinculoId) => {
            if (!vinculoId || !window.confirm(tr('Remover este vínculo de PPG?'))) return;
            const { rede, headers } = obterContextoRedeApi();
            try {
                const res = await fetch(`/api/rede/${encodeURIComponent(rede)}/tema_ppgs/${encodeURIComponent(vinculoId)}`, {
                    method: 'DELETE',
                    headers,
                });
                if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    throw new Error(err.detail || tr('Erro ao remover vínculo.'));
                }
                estado.temaPpgs = await carregarTemaPpgs();
                renderImplantacao();
            } catch (err) {
                window.alert(err.message || tr('Não foi possível remover o vínculo.'));
            }
        };

        if (tbody) {
            tbody.addEventListener('click', (ev) => {
                const trigger = ev.target.closest('[data-tb-dropdown-trigger]');
                if (trigger) {
                    const menu = trigger.parentElement.querySelector('.tb-dropdown-menu');
                    if (!menu) return;
                    const abrindo = menu.hidden;
                    fecharMenusTemaPpg();
                    if (abrindo) {
                        menu.hidden = false;
                        trigger.setAttribute('aria-expanded', 'true');
                        const rect = trigger.getBoundingClientRect();
                        const menuH = 90;
                        const sobraBaixo = window.innerHeight - rect.bottom;
                        menu.style.position = 'fixed';
                        if (sobraBaixo < menuH && rect.top > menuH) {
                            menu.style.top = 'auto';
                            menu.style.bottom = (window.innerHeight - rect.top + 4) + 'px';
                        } else {
                            menu.style.bottom = 'auto';
                            menu.style.top = (rect.bottom + 4) + 'px';
                        }
                        menu.style.right = (window.innerWidth - rect.right) + 'px';
                        menu.style.left = 'auto';
                    }
                    return;
                }
                const btnEditar = ev.target.closest('[data-editar-tema-ppg]');
                if (btnEditar) {
                    fecharMenusTemaPpg();
                    const id = btnEditar.getAttribute('data-editar-tema-ppg');
                    const item = ordenados.find(p => String(p.id) === String(id));
                    if (item) abrirModal(item);
                    return;
                }
                const btnRemover = ev.target.closest('[data-remover-tema-ppg]');
                if (btnRemover) {
                    fecharMenusTemaPpg();
                    removerVinculo(btnRemover.getAttribute('data-remover-tema-ppg'));
                }
            });
        }

        if (modal) {
            const btnFechar = modal.querySelector('[data-modal-fechar]');
            const btnCancelar = modal.querySelector('[data-modal-cancelar]');
            if (btnFechar) btnFechar.addEventListener('click', fecharModal);
            if (btnCancelar) btnCancelar.addEventListener('click', fecharModal);
            modal.addEventListener('click', (ev) => {
                // Só o fundo (alvo = o próprio <dialog>) fecha: o input.click() do campo de arquivo
                // gera um clique sintético em (0,0), que pela posição pareceria "fora".
                if (ev.target !== modal) return;
                const rect = modal.getBoundingClientRect();
                const dentro = (
                    rect.top <= ev.clientY && ev.clientY <= rect.top + rect.height &&
                    rect.left <= ev.clientX && ev.clientX <= rect.left + rect.width
                );
                if (!dentro) fecharModal();
            });
        }

        const form = sec.querySelector('#form-tema-ppg');
        if (form) {
            form.addEventListener('submit', async (ev) => {
                ev.preventDefault();
                const st = sec.querySelector('#tema-ppg-status');
                const { rede, headers } = obterContextoRedeApi();
                const payload = {
                    tema_nome: String(form.elements.tema_nome.value || '').trim(),
                    ies: String(form.elements.ies.value || '').trim(),
                    codigo_ppg: String(form.elements.codigo_ppg.value || '').trim(),
                    nome_ppg: String(form.elements.nome_ppg.value || '').trim(),
                    nota: parseInt(form.elements.nota.value, 10),
                };
                if (!payload.tema_nome || !payload.ies || !payload.codigo_ppg || !payload.nome_ppg || !(payload.nota >= 3 && payload.nota <= 7)) {
                    if (st) {
                        st.className = 'mb-status mb-erro';
                        st.textContent = tr('Preencha IES, tema, código, nome e nota.');
                    }
                    return;
                }
                const vinculoId = String(form.elements.vinculo_id.value || '').trim();
                const original = vinculoId ? ordenados.find(p => String(p.id) === vinculoId) : null;
                try {
                    // O POST faz upsert por (rede, tema, código Sucupira). Na edição,
                    // se Tema ou Código mudarem, o upsert cria outro registro — então
                    // o vínculo antigo é removido em seguida.
                    const res = await fetch(`/api/rede/${encodeURIComponent(rede)}/tema_ppgs`, {
                        method: 'POST',
                        headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
                        body: JSON.stringify(payload),
                    });
                    if (!res.ok) {
                        const err = await res.json().catch(() => ({}));
                        throw new Error(err.detail || tr('Erro ao salvar vínculo de PPG.'));
                    }
                    const salvo = await res.json().catch(() => ({}));
                    if (original && salvo && salvo.id && String(salvo.id) !== String(original.id)) {
                        const del = await fetch(`/api/rede/${encodeURIComponent(rede)}/tema_ppgs/${encodeURIComponent(original.id)}`, {
                            method: 'DELETE',
                            headers,
                        });
                        if (!del.ok) {
                            const err = await del.json().catch(() => ({}));
                            throw new Error(err.detail || tr('Vínculo atualizado, mas não foi possível remover o registro anterior.'));
                        }
                    }
                    fecharModal();
                    estado.temaPpgs = await carregarTemaPpgs();
                    renderImplantacao();
                } catch (err) {
                    if (st) {
                        st.className = 'mb-status mb-erro';
                        st.textContent = err.message || tr('Não foi possível salvar o vínculo.');
                    }
                }
            });
        }

    }

    function iesDaRede() {
        const vistas = new Set();
        const lista = [];
        (estado.dados.diagnostico || []).forEach(i => {
            const sigla = i.sigla || i.id;
            if (!sigla || vistas.has(sigla)) return;
            vistas.add(sigla);
            lista.push({ sigla: sigla, nome: i.nome_completo || '', papel: i.papel || '' });
        });
        return lista.sort((a, b) => a.sigla.localeCompare(b.sigla));
    }

    function renderMembros() {
        if (estado.abaAtiva !== 2) return;
        const host = document.getElementById('cf-membros');
        if (!host || !window.CGT_MEMBROS_UI) return;
        window.CGT_MEMBROS_UI.render(host, {
            membros: estado.dados.membros || [],
            // Nome + coordenador indicado no tema (dica no cadastro de coordenação de tema).
            temas: (estado.dados.temas || []).filter(t => t.nome)
                .map(t => ({ nome: t.nome, coordenador: t.coordenador || '' })),
            // PPGs vinculados aos temas: lista do campo PPG (representante de PPG).
            ppgs: (estado.temaPpgs || []).map(p => ({ ies: p.ies, nome: p.nome_ppg, tema: p.tema_nome })),
            projetos: estado.dados.projetos || [],
            ies: iesDaRede(),
            podeCadastrar: podeCadastrar(),

            sessao: estado.sessao,
            aoMudar: recarregar,
        });
    }

    async function recarregar() {
        const [res, temaPpgs] = await Promise.all([
            Promise.all(COLECOES.map(n => carregar(n).catch(() => []))),
            carregarTemaPpgs(),
        ]);
        COLECOES.forEach((n, i) => { estado.dados[n] = res[i] || []; });
        estado.temaPpgs = temaPpgs || [];

        try {
            estado.rede = await window.CGT.configRede({ estrito: true });
            estado.redeIlegivel = false;
        } catch (e) {
            estado.rede = null;
            estado.redeIlegivel = true;
        }

        estado.instituicoes = window.CGT_LISTAS
            ? await window.CGT_LISTAS.instituicoes().catch(() => [])
            : [];

        estado.doEdital = window.CGT_LISTAS
            ? redeDoEdital(await window.CGT_LISTAS.redes().catch(() => []))
            : null;

        renderVigencia();
        renderImplantacao();
        renderNominal();
        if (estado.abaAtiva === 2) renderMembros();
    }

    async function iniciar() {

        await resolverSessao();
        if (!estado.liberado) { renderRestrito(); return; }

        // A carga inicial também precisa dos vínculos PPG × Tema × IES; antes só
        // recarregar() (após salvar algo) os buscava, e a seção abria com
        // "0 vínculos" mesmo com PPGs cadastrados.
        const [res, temaPpgs] = await Promise.all([
            Promise.all(COLECOES.map(n => carregar(n).catch(() => []))),
            carregarTemaPpgs(),
        ]);
        COLECOES.forEach((n, i) => { estado.dados[n] = res[i] || []; });
        estado.temaPpgs = temaPpgs || [];

        try {
            estado.rede = await window.CGT.configRede({ estrito: true });
            estado.redeIlegivel = false;
        } catch (e) {
            estado.rede = null;
            estado.redeIlegivel = true;
        }

        estado.instituicoes = window.CGT_LISTAS
            ? await window.CGT_LISTAS.instituicoes().catch(() => [])
            : [];

        estado.doEdital = window.CGT_LISTAS
            ? redeDoEdital(await window.CGT_LISTAS.redes().catch(() => []))
            : null;

        renderVigencia();
        renderImplantacao();
        renderNominal();
        if (estado.abaAtiva === 2) renderMembros();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
