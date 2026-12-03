(function () {
  'use strict';

  const __A4 = {
    campoDe(form, nome) {
      return form.querySelector('.fc-grade [data-campo="' + nome + '"]');
    },
    trocarRotulo(el, texto) {
      const rot = el && el.querySelector('.fc-rot');
      if (!rot) return;
      const sufixo = rot.querySelector('.fc-rot-sufixo');
      rot.textContent = texto;
      if (sufixo) rot.appendChild(sufixo);
    },
    semAcento(v) {
      return String(v == null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
    },
    isoDe(v) {
      const s = String(v || '').trim();
      let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (m) return m[1] + '-' + m[2] + '-' + m[3];
      m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
      return m ? m[3] + '-' + m[2] + '-' + m[1] : '';
    },
    anoDe(v) {
      const iso = __A4.isoDe(v);
      return iso ? Number(iso.slice(0, 4)) : null;
    },
    lerPpg(sel) {
      const o = sel && sel.selectedOptions && sel.selectedOptions[0];
      if (!o || !o.value) return null;
      const m = String(o.textContent || '').match(/—\s*([^·—]+?)\s*(?:·\s*Nota\s*(\S+))?\s*$/i);
      return m ? { ies: m[1].trim(), nota: m[2] || '' } : null;
    },
    inteiroNaoNegativo(v) {
      if (v === '' || v == null) return 0;
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 ? Math.trunc(n) : 0;
    },
    dica(pai, texto, classe) {
      const sm = document.createElement('small');
      sm.className = 'a4f-dica' + (classe ? ' ' + classe : '');
      sm.textContent = texto;
      pai.appendChild(sm);
      return sm;
    },
  };

(function () {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

    const estado = { dados: { orcamento: [], temas: [], diagnostico: [], termos: [] }, rede: null, salvou: '' };
    let aoFecharCtx = function () {};
    let aoSalvarCtx = async function () {};

    const RUBRICAS_POR_NIVEL = {
        comite_gestor: [
            {
                codigo: 'missoes_trabalho',
                label: 'Missões de Trabalho',
                desc: 'Diárias, passagens e deslocamentos internacionais da gestão.',
            },
            {
                codigo: 'acoes_institucionais',
                label: 'Ações Institucionais',
                desc: 'Ações transversais e institucionais da IES no âmbito da rede.',
            },
            {
                codigo: 'bolsas',
                label: 'Bolsas',
                desc: 'Cotas de bolsas vinculadas ao Comitê Gestor nesta IES.',
            },
        ],
        tema: [
            {
                codigo: 'missoes_trabalho',
                label: 'Missões de Trabalho',
                desc: 'Missões científicas, visitas técnicas e articulação do tema.',
            },
            {
                codigo: 'manutencao_projetos',
                label: 'Manutenção de Projetos',
                desc: 'Custeio e manutenção das atividades e ações do tema estratégico.',
            },
            {
                codigo: 'bolsas',
                label: 'Bolsas',
                desc: 'Cotas de bolsas no país e no exterior alocadas ao tema.',
            },
        ],
    };

    const esc = (s) => window.CGT.esc(s);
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

    function exerciciosDaRede() {
        const v = vigenciaEfetiva();
        const ini = parseInt(String(v.inicio || '').slice(0, 4), 10);
        const fim = parseInt(String(v.fim || '').slice(0, 4), 10);
        if (ini && fim && fim >= ini && fim - ini < 12) {
            const anos = [];
            for (let a = Math.max(2026, ini); a <= Math.min(2031, fim); a++) anos.push(a);
            if (anos.length) return anos;
        }
        return [2026, 2027, 2028, 2029, 2030, 2031];
    }

    function moeda(el) {
        return (el && window.CGT.moedaParaNumero(el.value)) || 0;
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

    function extrairFonteForm(form) {
        const select = form.querySelector('.cf-orc-fonte');
        const inputNome = form.querySelector('.cf-orc-fonte-nome');
        const valSelect = select ? select.value : 'capes';
        const textoNome = inputNome ? inputNome.value.trim() : '';

        if (valSelect === 'capes') return { fonte: 'capes', fonte_nome: '' };
        if (valSelect === 'cnpq') return { fonte: 'cnpq', fonte_nome: 'CNPq' };
        if (valSelect === 'fapeg') return { fonte: 'fap', fonte_nome: 'FAPEG' };
        if (valSelect === 'fap') return { fonte: 'fap', fonte_nome: textoNome };
        if (valSelect === 'outra') return { fonte: 'outra', fonte_nome: textoNome };
        return { fonte: valSelect || 'capes', fonte_nome: textoNome };
    }

    function iesDisponiveis(temaSelId) {
        const vistas = new Set();
        const lista = [];
        const add = (sigla) => {
            const s = String(sigla || '').trim();
            if (!s) return;
            const low = s.toLowerCase();
            if (low === 'comite_gestor' || low === 'geral' || low === 'rede') return;
            if (!vistas.has(low)) {
                vistas.add(low);
                lista.push(s);
            }
        };
        (estado.dados.diagnostico || []).forEach(function (d) {
            add(d.sigla || d.ies || d.id);
        });
        if (temaSelId) {
            const tObj = (estado.dados.temas || []).find(function (t) {
                return String(t.id || '') === String(temaSelId) || String(t.nome || '') === String(temaSelId);
            });
            if (tObj && Array.isArray(tObj.ies_participantes)) {
                tObj.ies_participantes.forEach(add);
            }
        }
        (estado.dados.orcamento || []).forEach(function (l) {
            add(l.ies || l.instituicao_id);
        });
        return lista.sort(function (a, b) { return a.localeCompare(b, 'pt-BR'); });
    }

    function normalizarIesLinha(l) {
        const v = String((l && (l.ies || l.instituicao_id)) || '').trim();
        const low = v.toLowerCase();
        if (!v || low === 'comite_gestor' || low === 'geral' || low === 'rede') return '';
        return v;
    }

    function normalizarNivelLinha(l) {
        const nv = String((l && (l.nivel || l.escopo)) || '').toLowerCase();
        if (nv === 'tema' || (l && (l.tema_id || l.tema))) return 'tema';
        return 'comite_gestor';
    }

    function grupoChaveLinha(l) {
        const nivel = normalizarNivelLinha(l);
        const ies = normalizarIesLinha(l);
        const temaRef = nivel === 'tema' ? String(l.tema_id || l.tema || '') : '';
        const ex = String(l.exercicio || '');
        const fSel = resolverFonteSelect(l.fonte, l.fonte_nome);
        const fNome = String(l.fonte_nome || '').trim().toUpperCase();
        return [nivel, ies.toUpperCase(), temaRef, ex, fSel, fNome].join('|');
    }

    function envelopesDoBanco() {
        const todos = estado.dados.orcamento || [];
        const grupos = new Map();
        todos.filter(function (l) { return !l.envelope; }).forEach(function (l) {
            const ch = grupoChaveLinha(l);
            if (!grupos.has(ch)) {
                grupos.set(ch, {
                    nivel: normalizarNivelLinha(l),
                    ies: normalizarIesLinha(l),
                    tema_id: l.tema_id ? String(l.tema_id) : '',
                    tema: String(l.tema || l.tema_nome || ''),
                    exercicio: l.exercicio || 2026,
                    fonte: l.fonte || 'capes',
                    fonte_nome: l.fonte_nome || '',
                    total: 0,
                    linhas: [],
                    ids: [],
                });
            }
            const g = grupos.get(ch);
            g.total += Number(l.aprovado) || 0;
            g.ids.push(l.id);
            g.linhas.push(l);
        });
        return Array.from(grupos.values());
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
        const n = Number(limpo) / 100;
        const formatado = n.toLocaleString('pt-BR', {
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

    function lerNivel(form) {
        const ativo = form && form.querySelector('.cf-orc-nivel-seg [data-orc-nivel].on');
        return (ativo && ativo.getAttribute('data-orc-nivel')) || 'comite_gestor';
    }

    function registrosDoGrupoAtual(form) {
        const nivel = lerNivel(form);
        const iesSel = form.querySelector('.cf-orc-ies-sel');
        const ies = iesSel ? iesSel.value.trim() : '';
        const temaSel = form.querySelector('.cf-orc-tema-sel');
        const temaId = (nivel === 'tema' && temaSel) ? temaSel.value.trim() : '';
        const ex = Number((form.querySelector('.cf-orc-exercicio') || {}).value) || 0;
        const fInfo = extrairFonteForm(form);
        const fSel = resolverFonteSelect(fInfo.fonte, fInfo.fonte_nome);
        const fNome = String(fInfo.fonte_nome || '').trim().toUpperCase();

        return (estado.dados.orcamento || []).filter(function (l) {
            if (!l || l.envelope || l.ativa === false) return false;
            if (normalizarNivelLinha(l) !== nivel) return false;
            if (normalizarIesLinha(l).toUpperCase() !== ies.toUpperCase()) return false;
            if (Number(l.exercicio || 0) !== ex) return false;
            if (resolverFonteSelect(l.fonte, l.fonte_nome) !== fSel) return false;
            if (String(l.fonte_nome || '').trim().toUpperCase() !== fNome) return false;
            if (nivel === 'tema') {
                const lt = String(l.tema_id || l.tema || '');
                const tOpt = temaSel && temaSel.selectedOptions && temaSel.selectedOptions[0];
                const temaNome = tOpt ? String(tOpt.dataset.temaNome || '').trim() : '';
                return lt === temaId || (temaNome && String(l.tema || l.tema_nome || '') === temaNome);
            }
            return true;
        });
    }

    function tabelaRubricasHTML(nivel, valoresPorRubrica, existentesPorRubrica) {
        const rubricas = RUBRICAS_POR_NIVEL[nivel] || RUBRICAS_POR_NIVEL.comite_gestor;
        return '<div class="a4f-orc-rubricas">'
            + rubricas.map(function (r) {
                const valNum = Number(valoresPorRubrica[r.codigo] || 0);
                const valStr = valNum > 0 ? window.CGT.numeroParaMoeda(valNum) : '';
                const exItem = existentesPorRubrica[r.codigo] || null;
                const executado = exItem ? (Number(exItem.executado) || 0) : 0;
                return '<div class="cf-orc-linha a4f-orc-rub-linha" data-rubrica="' + esc(r.codigo) + '"'
                    + (exItem && exItem.id ? ' data-id="' + esc(exItem.id) + '"' : '')
                    + (executado > 0 ? ' data-executado="' + executado + '"' : '') + '>'
                    + '<div class="a4f-orc-rub-info">'
                      + '<span class="fc-rot">' + esc(tr(r.label)) + '</span>'
                      + '<small class="a4f-dica">' + esc(tr(r.desc))
                        + (executado > 0
                            ? ' · ' + esc(tr('Executado: %{v}', { v: window.CGT.fmtMoeda(executado) }))
                            : '')
                      + '</small>'
                    + '</div>'
                    + '<div class="a4f-orc-rub-ctrl">'
                      + '<div class="fc-moeda"><span class="fc-moeda-simbolo">R$</span>'
                        + '<input type="text" inputmode="decimal" class="fc-moeda-campo cf-orc-rub-valor"'
                          + ' data-rubrica="' + esc(r.codigo) + '" placeholder="0,00"'
                          + ' value="' + esc(valStr) + '" aria-label="' + esc(tr(r.label)) + '">'
                      + '</div>'
                      + '<span class="a4f-orc-rub-pct" data-rub-pct>—</span>'
                      + '<button type="button" class="a4f-link a4f-orc-completar" data-orc-completar="' + esc(r.codigo) + '"'
                        + ' title="' + esc(tr('Preencher com o valor restante')) + '" hidden>'
                        + esc(tr('+ Restante'))
                      + '</button>'
                    + '</div>'
                  + '</div>';
            }).join('')
            + '</div>';
    }

    function atualizarResumoForm(form) {
        if (!form) return;
        const fmt = window.CGT.fmtMoeda;
        const total = moeda(form.querySelector('.cf-orc-total'));
        let soma = 0;

        form.querySelectorAll('.cf-orc-linha').forEach(function (rowEl) {
            const inp = rowEl.querySelector('.cf-orc-rub-valor');
            const v = moeda(inp);
            soma += v;
            const pct = total > 0 ? (v / total) * 100 : 0;
            const pctEl = rowEl.querySelector('[data-rub-pct]');
            if (pctEl) {
                pctEl.textContent = v > 0
                    ? pct.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%'
                    : '—';
            }
        });

        const dif = total - soma;
        form.querySelectorAll('[data-orc-completar]').forEach(function (btn) {
            btn.hidden = !(total > 0 && dif > 0.004);
        });

        const res = form.querySelector('#cf-orc-resumo');
        if (!res) return;
        res.classList.remove('a4f-resumo--falta');
        if (total <= 0 && soma <= 0) {
            res.textContent = tr('Informe o valor total aprovado e distribua entre as rubricas.');
            return;
        }
        if (Math.abs(dif) <= 0.004 && total > 0) {
            res.textContent = tr('Distribuído %{distrib} de %{total} (100%)', {
                distrib: fmt(soma),
                total: fmt(total),
            });
            return;
        }
        res.classList.add('a4f-resumo--falta');
        res.textContent = dif > 0
            ? tr('Distribuído %{distrib} de %{total} — faltam %{valor}', {
                distrib: fmt(soma),
                total: fmt(total),
                valor: fmt(dif),
            })
            : tr('Distribuído %{distrib} de %{total} — passa em %{valor}', {
                distrib: fmt(soma),
                total: fmt(total),
                valor: fmt(-dif),
            });
    }

    function montarPainelOrcamento(painel, opcoes) {
        opcoes = opcoes || {};
        const modo = opcoes.modo || 'novo';
        const filtroEd = opcoes.filtroEdicao || {};
        const temas = (estado.dados.temas || []).slice().sort(function (a, b) {
            return (Number(a.numero || 999) - Number(b.numero || 999))
                || String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR');
        });

        let initNivel = (filtroEd.nivel === 'tema' || filtroEd.tema_id) ? 'tema' : 'comite_gestor';
        let initTemaId = String(filtroEd.tema_id || '');
        let initIes = String(filtroEd.ies || '');
        let initExercicio = String(filtroEd.exercicio || '');
        let initFonte = filtroEd.fonte || 'capes';
        let initFonteNome = filtroEd.fonte_nome || '';

        const envs = envelopesDoBanco();
        if (modo === 'edicao' && !filtroEd.nivel && !filtroEd.ies && !filtroEd.tema_id && envs.length) {
            const g0 = envs[Number(opcoes.envIdx) || 0] || envs[0];
            initNivel = g0.nivel;
            initTemaId = g0.tema_id || g0.tema || '';
            initIes = g0.ies || '';
            initExercicio = String(g0.exercicio || '');
            initFonte = g0.fonte || 'capes';
            initFonteNome = g0.fonte_nome || '';
        }

        const anos = exerciciosDaRede().map(String);
        if (initExercicio && anos.indexOf(initExercicio) < 0) anos.unshift(initExercicio);
        if (!initExercicio) initExercicio = anos[0] || '2026';

        if (initTemaId) {
            const tAchado = temas.find(function (t) {
                return String(t.id) === initTemaId || String(t.nome).toLowerCase() === initTemaId.toLowerCase();
            });
            if (tAchado) initTemaId = String(tAchado.id);
        } else if (initNivel === 'tema' && temas.length) {
            initTemaId = String(temas[0].id);
        }

        const iesListaInit = iesDisponiveis(initNivel === 'tema' ? initTemaId : '');
        if (!initIes && iesListaInit.length === 1) initIes = iesListaInit[0];

        const fonteSel = resolverFonteSelect(initFonte, initFonteNome);
        const exibirNomeAg = (fonteSel === 'fap' || fonteSel === 'outra');
        const valNomeAg = fonteSel === 'fap'
            ? (String(initFonteNome).toUpperCase().trim() === 'FAPEG' ? '' : initFonteNome)
            : (fonteSel === 'outra' ? initFonteNome : '');

        painel.innerHTML = ''
            + '<form class="fc-form a4-familias orc-a4" novalidate>'
              + '<h1 class="a4f-titulo">' + esc(tr('Orçamento aprovado')) + '</h1>'
              + '<div class="fc-grade">'
                + '<div class="a4f-familia" data-familia="1">'
                  + '<label data-campo="nivel">'
                    + '<span class="fc-rot">' + esc(tr('Tipo de alocação')) + '</span>'
                    + '<div class="fc-seg cf-orc-nivel-seg" role="radiogroup" aria-label="' + esc(tr('Tipo de alocação')) + '">'
                      + '<button type="button" class="' + (initNivel === 'comite_gestor' ? 'on' : '') + '" data-orc-nivel="comite_gestor" aria-pressed="' + (initNivel === 'comite_gestor' ? 'true' : 'false') + '">'
                        + esc(tr('Comitê Gestor (por IES)'))
                      + '</button>'
                      + '<button type="button" class="' + (initNivel === 'tema' ? 'on' : '') + '" data-orc-nivel="tema" aria-pressed="' + (initNivel === 'tema' ? 'true' : 'false') + '">'
                        + esc(tr('Por Tema'))
                      + '</button>'
                    + '</div>'
                    + '<small class="a4f-dica" id="cf-orc-nivel-dica"></small>'
                  + '</label>'

                  + '<label data-campo="tema_id"' + (initNivel === 'tema' ? '' : ' hidden') + '>'
                    + '<span class="fc-rot">' + esc(tr('Tema estratégico')) + '</span>'
                    + '<select class="cf-orc-tema-sel">'
                      + '<option value="">' + esc(tr('Selecione o tema…')) + '</option>'
                      + temas.map(function (t) {
                          const tid = String(t.id || t.nome || '');
                          return '<option value="' + esc(tid) + '" data-tema-nome="' + esc(t.nome || '') + '"'
                              + (initTemaId && tid === initTemaId ? ' selected' : '')
                              + '>' + esc(t.nome || tid) + '</option>';
                      }).join('')
                    + '</select>'
                  + '</label>'

                  + '<div class="a4f-par a4f-par--orc-destino">'
                    + '<label data-campo="ies">'
                      + '<span class="fc-rot">' + esc(tr('IES')) + '</span>'
                      + '<select class="cf-orc-ies-sel">'
                        + '<option value="">' + esc(tr('Selecione a IES…')) + '</option>'
                        + iesListaInit.map(function (sigla) {
                            return '<option value="' + esc(sigla) + '"'
                                + (initIes && initIes.toUpperCase() === sigla.toUpperCase() ? ' selected' : '')
                                + '>' + esc(sigla) + '</option>';
                        }).join('')
                      + '</select>'
                    + '</label>'

                    + '<label data-campo="aprovado">'
                      + '<span class="fc-rot">' + esc(tr('Valor total aprovado')) + '</span>'
                      + '<div class="fc-moeda">'
                        + '<span class="fc-moeda-simbolo">R$</span>'
                        + '<input type="text" inputmode="decimal" class="fc-moeda-campo cf-orc-total" placeholder="0,00" value="" required>'
                      + '</div>'
                    + '</label>'
                  + '</div>'
                  + '<input type="hidden" class="cf-orc-exercicio" value="' + esc(initExercicio) + '">'

                  + '<div class="a4f-par a4f-par--orc-fonte">'
                    + '<label data-campo="fonte">'
                      + '<span class="fc-rot">' + esc(tr('Agência financiadora')) + '</span>'
                      + '<select class="cf-orc-fonte">'
                        + fontesOrc().map(function (f) {
                            return '<option value="' + esc(f.valor) + '"' + (f.valor === fonteSel ? ' selected' : '') + '>' + esc(f.label) + '</option>';
                        }).join('')
                      + '</select>'
                    + '</label>'

                    + '<label data-campo="fonte_nome"' + (exibirNomeAg ? '' : ' hidden') + '>'
                      + '<span class="fc-rot">' + esc(tr('Nome da agência')) + '</span>'
                      + '<input type="text" class="cf-orc-fonte-nome" placeholder="' + esc(fonteSel === 'fap' ? tr('Ex.: FAPESP, FAPEMIG…') : tr('Digite o nome da agência')) + '" value="' + esc(valNomeAg) + '">'
                    + '</label>'
                  + '</div>'

                  + '<div class="a4f-aviso" id="cf-orc-existente-aviso" hidden></div>'
                + '</div>'

                + '<div class="a4f-familia" data-familia="2">'
                  + '<div class="a4f-grupo">'
                    + '<span class="a4f-grupo-rot" id="cf-orc-rub-titulo">' + esc(tr('Detalhamento por rubrica')) + '</span>'
                    + '<small class="a4f-dica" id="cf-orc-rub-sub">' + esc(tr('Divida o valor total informado entre as rubricas permitidas.')) + '</small>'
                  + '</div>'
                  + '<div id="cf-orc-rubricas-host"></div>'
                + '</div>'
              + '</div>'

              + '<div class="mb-acoes">'
                + '<div class="a4f-resumo" id="cf-orc-resumo" aria-live="polite"></div>'
                + '<span class="mb-status" role="status" aria-live="polite"></span>'
                + '<button type="button" class="mb-btn mb-btn-secundario" data-orc-fechar>' + esc(tr('Cancelar')) + '</button>'
                + '<button type="submit" class="mb-btn mb-btn-primario">'
                  + esc(modo === 'edicao' ? tr('Salvar alterações') : tr('Salvar'))
                + '</button>'
              + '</div>'
            + '</form>';

        const form = painel.querySelector('form');
        const status = form.querySelector('.mb-status');
        const rubHost = form.querySelector('#cf-orc-rubricas-host');
        const totalInput = form.querySelector('.cf-orc-total');
        const avisoExistente = form.querySelector('#cf-orc-existente-aviso');
        let existentesGrupo = [];

        function lerValoresDigitados() {
            const mapa = {};
            form.querySelectorAll('.cf-orc-rub-valor').forEach(function (inp) {
                mapa[inp.dataset.rubrica] = moeda(inp);
            });
            return mapa;
        }

        function atualizarOpcoesIes(preservarValor) {
            const nivel = lerNivel(form);
            const temaId = nivel === 'tema' ? (form.querySelector('.cf-orc-tema-sel').value || '') : '';
            const selIes = form.querySelector('.cf-orc-ies-sel');
            const atual = preservarValor !== undefined ? preservarValor : (selIes ? selIes.value : '');
            const lista = iesDisponiveis(temaId);
            if (atual && !lista.some(function (s) { return s.toUpperCase() === atual.toUpperCase(); })) {
                lista.push(atual);
            }
            if (selIes) {
                selIes.innerHTML = '<option value="">' + esc(tr('Selecione a IES…')) + '</option>'
                    + lista.map(function (s) {
                        return '<option value="' + esc(s) + '"'
                            + (atual && atual.toUpperCase() === s.toUpperCase() ? ' selected' : '')
                            + '>' + esc(s) + '</option>';
                    }).join('');
            }
        }

        function sincronizarRubricas(carregarDoBanco) {
            const nivel = lerNivel(form);
            const campoTema = form.querySelector('label[data-campo="tema_id"]');
            if (campoTema) campoTema.hidden = (nivel !== 'tema');

            const dicaNivel = form.querySelector('#cf-orc-nivel-dica');
            if (dicaNivel) {
                dicaNivel.textContent = nivel === 'comite_gestor'
                    ? tr('Missões de trabalho, ações institucionais e bolsas da IES.')
                    : tr('Missões de trabalho, manutenção de projetos e bolsas do tema.');
            }

            const titRub = form.querySelector('#cf-orc-rub-titulo');
            const subRub = form.querySelector('#cf-orc-rub-sub');
            if (titRub) {
                titRub.textContent = nivel === 'comite_gestor'
                    ? tr('Detalhamento por rubrica — Comitê Gestor (por IES)')
                    : tr('Detalhamento por rubrica — Por Tema');
            }
            if (subRub) {
                subRub.textContent = nivel === 'comite_gestor'
                    ? tr('Divida o valor total entre Missões de Trabalho, Ações Institucionais e Bolsas.')
                    : tr('Divida o valor total entre Missões de Trabalho, Manutenção de Projetos e Bolsas.');
            }

            existentesGrupo = registrosDoGrupoAtual(form);
            const existentesPorRubrica = {};
            let somaExistente = 0;
            existentesGrupo.forEach(function (l) {
                const rub = String(l.rubrica || '');
                if (!rub) return;
                if (!existentesPorRubrica[rub]) {
                    existentesPorRubrica[rub] = { id: l.id, aprovado: 0, executado: 0 };
                }
                existentesPorRubrica[rub].aprovado += Number(l.aprovado) || 0;
                existentesPorRubrica[rub].executado += Number(l.executado) || 0;
                somaExistente += Number(l.aprovado) || 0;
            });

            if (avisoExistente) {
                if (existentesGrupo.length > 0 && modo !== 'edicao') {
                    avisoExistente.hidden = false;
                    avisoExistente.innerHTML = tr('<strong>Já existe alocação salva para esta seleção (%{total}).</strong> Os valores foram carregados para atualização.', {
                        total: esc(window.CGT.fmtMoeda(somaExistente)),
                    });
                } else {
                    avisoExistente.hidden = true;
                    avisoExistente.innerHTML = '';
                }
            }

            let valores = carregarDoBanco ? {} : lerValoresDigitados();
            if (carregarDoBanco && existentesGrupo.length > 0) {
                Object.keys(existentesPorRubrica).forEach(function (rub) {
                    valores[rub] = existentesPorRubrica[rub].aprovado;
                });
                if (totalInput) totalInput.value = somaExistente > 0 ? window.CGT.numeroParaMoeda(somaExistente) : '';
            } else if (carregarDoBanco && !moeda(totalInput)) {
                valores = {};
            }

            rubHost.innerHTML = tabelaRubricasHTML(nivel, valores, existentesPorRubrica);
            atualizarResumoForm(form);
        }

        sincronizarRubricas(true);

        form.addEventListener('input', function (ev) {
            if (ev.target && ev.target.classList && ev.target.classList.contains('fc-moeda-campo')) {
                formatarCampoMoeda(ev.target);
            }
            status.textContent = '';
            status.className = 'mb-status';
            atualizarResumoForm(form);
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

        form.addEventListener('change', function (ev) {
            const alvo = ev.target;
            if (!alvo) return;
            if (alvo.classList.contains('cf-orc-tema-sel')) {
                atualizarOpcoesIes();
                sincronizarRubricas(registrosDoGrupoAtual(form).length > 0);
                return;
            }
            if (alvo.classList.contains('cf-orc-ies-sel') || alvo.classList.contains('cf-orc-exercicio')) {
                sincronizarRubricas(registrosDoGrupoAtual(form).length > 0);
                return;
            }
            if (alvo.classList.contains('cf-orc-fonte')) {
                const wrapNome = form.querySelector('label[data-campo="fonte_nome"]');
                const inputNome = form.querySelector('.cf-orc-fonte-nome');
                const val = alvo.value;
                if (wrapNome && inputNome) {
                    if (val === 'outra' || val === 'fap') {
                        wrapNome.hidden = false;
                        inputNome.placeholder = val === 'fap' ? tr('Ex.: FAPESP, FAPEMIG…') : tr('Digite o nome da agência');
                    } else {
                        wrapNome.hidden = true;
                        inputNome.value = '';
                    }
                }
                sincronizarRubricas(registrosDoGrupoAtual(form).length > 0);
            }
        });

        form.addEventListener('click', function (ev) {
            const btnNivel = ev.target.closest('[data-orc-nivel]');
            if (btnNivel) {
                ev.preventDefault();
                const seg = btnNivel.closest('.cf-orc-nivel-seg');
                if (seg) {
                    seg.querySelectorAll('[data-orc-nivel]').forEach(function (b) {
                        const on = b === btnNivel;
                        b.classList.toggle('on', on);
                        b.setAttribute('aria-pressed', on ? 'true' : 'false');
                    });
                }
                atualizarOpcoesIes();
                sincronizarRubricas(existentesGrupo.length > 0 || registrosDoGrupoAtual(form).length > 0);
                return;
            }
            const fechar = ev.target.closest('[data-orc-fechar]');
            if (fechar) {
                ev.preventDefault();
                fecharModalCadastro('orcamento');
                return;
            }
            const comp = ev.target.closest('[data-orc-completar]');
            if (comp) {
                ev.preventDefault();
                const rub = comp.getAttribute('data-orc-completar');
                const total = moeda(totalInput);
                const somaAtual = Object.values(lerValoresDigitados()).reduce(function (a, b) { return a + b; }, 0);
                const dif = total - somaAtual;
                if (dif <= 0.004) return;
                const inp = form.querySelector('.cf-orc-rub-valor[data-rubrica="' + rub + '"]');
                if (inp) {
                    const novoVal = Math.round((moeda(inp) + dif) * 100) / 100;
                    inp.value = window.CGT.numeroParaMoeda(novoVal);
                    atualizarResumoForm(form);
                    inp.focus();
                }
            }
        });

        let salvando = false;

        form.addEventListener('submit', async function (ev) {
            ev.preventDefault();
            if (salvando) return;

            const nivel = lerNivel(form);
            const selTema = form.querySelector('.cf-orc-tema-sel');
            const temaId = nivel === 'tema' && selTema ? selTema.value.trim() : '';
            const temaNome = (nivel === 'tema' && selTema && selTema.selectedOptions[0])
                ? String(selTema.selectedOptions[0].dataset.temaNome || selTema.selectedOptions[0].textContent || '').trim()
                : '';
            const selIes = form.querySelector('.cf-orc-ies-sel');
            const ies = selIes ? selIes.value.trim() : '';
            const exercicio = Number((form.querySelector('.cf-orc-exercicio') || {}).value) || 2026;
            const fInfo = extrairFonteForm(form);
            const fonteSelAtual = (form.querySelector('.cf-orc-fonte') || {}).value || 'capes';
            const total = moeda(totalInput);

            function erroMsg(msg, foco) {
                status.textContent = msg;
                status.className = 'mb-status mb-erro';
                if (foco) foco.focus();
            }

            if (nivel === 'tema' && !temaId) {
                erroMsg(tr('Selecione o tema estratégico.'), selTema);
                return;
            }
            if (!ies) {
                erroMsg(tr('Selecione a IES.'), selIes);
                return;
            }
            if ((fonteSelAtual === 'fap' || fonteSelAtual === 'outra') && !fInfo.fonte_nome) {
                erroMsg(tr('Informe o nome da agência financiadora.'), form.querySelector('.cf-orc-fonte-nome'));
                return;
            }
            if (!(total > 0)) {
                erroMsg(tr('Informe o valor total aprovado.'), totalInput);
                return;
            }

            const rubricasPermitidas = RUBRICAS_POR_NIVEL[nivel] || RUBRICAS_POR_NIVEL.comite_gestor;
            const valores = lerValoresDigitados();
            let soma = 0;
            for (const r of rubricasPermitidas) {
                const v = Number(valores[r.codigo] || 0);
                soma += v;
                const row = form.querySelector('.cf-orc-linha[data-rubrica="' + r.codigo + '"]');
                const exe = row ? (Number(row.dataset.executado) || 0) : 0;
                if (exe > 0 && v < exe - 0.004) {
                    erroMsg(tr('%{rub}: o valor não pode ser menor que o já executado (%{v}).', {
                        rub: tr(r.label),
                        v: window.CGT.fmtMoeda(exe),
                    }), row.querySelector('.cf-orc-rub-valor'));
                    return;
                }
            }

            const dif = total - soma;
            if (Math.abs(dif) > 0.01) {
                erroMsg(dif > 0
                    ? tr('Faltam %{v} para fechar o valor total aprovado. Distribua nas rubricas ou use "+ Restante".', { v: window.CGT.fmtMoeda(dif) })
                    : tr('A soma das rubricas ultrapassa o valor total em %{v}.', { v: window.CGT.fmtMoeda(-dif) }),
                form.querySelector('.cf-orc-rub-valor'));
                return;
            }

            salvando = true;
            const botao = form.querySelector('button[type="submit"]');
            botao.disabled = true;
            status.className = 'mb-status';
            status.textContent = tr('Salvando…');

            const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
            const token = localStorage.getItem('cgt_token');
            const headers = { 'Content-Type': 'application/json' };
            if (token) headers['Authorization'] = 'Bearer ' + token;

            const existentesPorRub = {};
            existentesGrupo.forEach(function (l) {
                if (l && l.rubrica && !existentesPorRub[l.rubrica]) {
                    existentesPorRub[l.rubrica] = l;
                }
            });

            let erro = null;
            try {
                for (const r of rubricasPermitidas) {
                    const v = Math.round(Number(valores[r.codigo] || 0) * 100) / 100;
                    const existente = existentesPorRub[r.codigo];

                    if (v > 0) {
                        const payload = {
                            exercicio: exercicio,
                            fonte: fInfo.fonte,
                            fonte_nome: fInfo.fonte_nome,
                            nivel: nivel,
                            rubrica: r.codigo,
                            ies: ies,
                            instituicao_id: nivel === 'comite_gestor' ? ies : null,
                            tema_id: nivel === 'tema' ? temaId : null,
                            tema: nivel === 'tema' ? temaNome : null,
                            aprovado: v,
                            solicitado: v,
                        };
                        const resp = await fetch(`/api/orcamento/${encodeURIComponent(rede)}`, {
                            method: 'POST',
                            headers: headers,
                            body: JSON.stringify(payload),
                        });
                        if (!resp.ok) {
                            const errJson = await resp.json().catch(function () { return {}; });
                            erro = typeof errJson.detail === 'string'
                                ? errJson.detail
                                : tr('Erro ao salvar rubrica %{r}.', { r: tr(r.label) });
                            break;
                        }
                    } else if (existente && existente.id && !(Number(existente.executado) > 0)) {
                        await fetch(`/api/orcamento/${encodeURIComponent(rede)}/${encodeURIComponent(existente.id)}`, {
                            method: 'DELETE',
                            headers: token ? { Authorization: 'Bearer ' + token } : {},
                        });
                    }
                }
            } catch (e) {
                console.warn('[orcamento] falha ao salvar:', e);
                erro = tr('Não foi possível salvar o orçamento. Tente novamente.');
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
        estado.dados = Object.assign({ orcamento: [], temas: [], diagnostico: [], termos: [] }, opts.dados || {});
        estado.rede = opts.rede || null;
        aoFecharCtx = opts.aoFechar || function () {};
        aoSalvarCtx = opts.aoSalvar || async function () {};
        montarPainelOrcamento(host, opts);
        const primeiro = host.querySelector('.cf-orc-total') || host.querySelector('select, input');
        if (primeiro) primeiro.focus({ preventScroll: true });
    }

    window.CGT_ORC_PAINEL = { montar: montar, envelopesDoBanco: envelopesDoBanco };
})();

(function () {
  'use strict';

  const { trocarRotulo, dica } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const PUBLICADOS = ['Publicado e integrado ao PDI', 'Publicado (aguardando integração ao PDI)'];
  const NAO_POSSUI = 'Não possui';

  // Famílias, na ordem da folha. Cada item: nome do campo ou um par de campos.
  const FAMILIAS = [
    ['ies', 'status'],
    [['ato_normativo', 'data_envio']],
    [['ano_inicio', 'ano_fim']],
    ['arquivo', 'link_publico'],
    ['eixos', 'metas_resumo'],
  ];

  const esc = (s) => window.CGT.esc(s);

  function labelDe(form, nome) {
    return form.querySelector('.fc-grade label[data-campo="' + nome + '"]');
  }



  function valor(form, nome) {
    // Grupos de checkbox (ex.: eixos) não têm name: o form-cadastro lê pelo data-campo.
    const grupo = form.querySelector('.fc-check[data-campo="' + nome + '"]');
    if (grupo) return Array.from(grupo.querySelectorAll('input[type="checkbox"]:checked')).map((i) => i.value);
    const el = form.elements[nome];
    if (!el) return '';
    if (typeof el.length === 'number' && !el.tagName) {
      return Array.from(el).filter((i) => i.checked).map((i) => i.value);
    }
    return String(el.value || '').trim();
  }

  async function iesComPlano(rede) {
    try {
      const token = localStorage.getItem('cgt_token');
      const r = await fetch('/api/planejamento/' + encodeURIComponent(rede) + '/pei', {
        headers: token ? { Authorization: 'Bearer ' + token } : {},
      });
      const lista = r.ok ? await r.json() : [];
      return new Set((Array.isArray(lista) ? lista : []).map((p) => String(p.ies || '')));
    } catch (_) {
      return new Set();
    }
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('pei-a4')) return;
    opts = opts || {};
    form.classList.add('pei-a4', 'a4-familias');

    const ROTULOS = {
      ies: tr('Instituição'),
      status: tr('Situação do plano'),
      ato_normativo: tr('Ato normativo'),
      data_envio: tr('Data de aprovação'),
      ano_inicio: tr('Início'),
      ano_fim: tr('Término'),
      arquivo: tr('PDF do plano'),
      link_publico: tr('Link público'),
      eixos: tr('Eixos contemplados'),
      metas_resumo: tr('Principais metas e indicadores'),
    };

    // Rótulos curtos no segmentado (o valor gravado não muda).
    const SITUACAO_CURTA = {
      'Publicado (aguardando integração ao PDI)': tr('Publicado, sem integração'),
    };

    // Exigidos quando publicado (mesma regra da API: _validar_regras_pei).
    const EXIGIDOS_PUBLICADO = {
      ato_normativo: tr('ato normativo'),
      data_envio: tr('data de aprovação'),
      ano_inicio: tr('início'),
      ano_fim: tr('término'),
      eixos: tr('eixos'),
    };

    // Título da folha (a barra do topo já diz "Cadastrar…").
    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Plano Estratégico de Internacionalização');
    form.insertBefore(h1, form.firstChild);

    Object.keys(ROTULOS).forEach((n) => trocarRotulo(labelDe(form, n), ROTULOS[n]));
    // Dica por extenso no lugar do ícone "?".
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    // Famílias: mover os rótulos existentes (com seus controles e eventos).
    const familias = FAMILIAS.map((itens, i) => {
      const fam = document.createElement('div');
      fam.className = 'a4f-familia';
      fam.dataset.familia = String(i + 1);
      itens.forEach((it) => {
        if (Array.isArray(it)) {
          const par = document.createElement('div');
          par.className = 'a4f-par a4f-par--' + it[0];
          it.forEach((n) => { const l = labelDe(form, n); if (l) par.appendChild(l); });
          fam.appendChild(par);
        } else {
          const l = labelDe(form, it);
          if (l) fam.appendChild(l);
        }
      });
      return fam;
    });
    // Qualquer campo que o catálogo venha a ganhar entra na última família.
    Array.from(grade.children).forEach((resto) => familias[familias.length - 1].appendChild(resto));
    familias.forEach((f) => grade.appendChild(f));

    const lStatus = labelDe(form, 'status');
    const lIes = labelDe(form, 'ies');
    const lFim = labelDe(form, 'ano_fim');
    const lArq = labelDe(form, 'arquivo');
    const lLink = labelDe(form, 'link_publico');

    // A lista de IES pode ser recarregada depois do render: reaplica o texto.
    const selIes = form.elements.ies;
    const txtSelIes = tr('Selecione a instituição…');
    const textoIes = () => {
      const o = selIes && selIes.options && selIes.options[0];
      if (o && !o.value && o.textContent !== txtSelIes) o.textContent = txtSelIes;
    };
    if (selIes && selIes.tagName === 'SELECT') {
      textoIes();
      new MutationObserver(textoIes).observe(selIes, { childList: true });
    }

    // Situação: controle segmentado com rótulos curtos.
    const sel = form.elements.status;
    if (sel && sel.tagName === 'SELECT') {
      Array.from(sel.options).forEach((o) => { if (SITUACAO_CURTA[o.value]) o.textContent = SITUACAO_CURTA[o.value]; });
      if (window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
    }
    const dicaStatus = lStatus ? dica(lStatus, '') : null;
    const aviso = document.createElement('div');
    aviso.className = 'a4f-aviso';
    aviso.hidden = true;
    aviso.innerHTML = tr('<strong>As outras informações não se aplicam.</strong> A instituição conta como sem plano no indicador da Dimensão 1.');
    if (lStatus) lStatus.insertAdjacentElement('afterend', aviso);

    // Vigência: resumo e término antes do início.
    const parVig = form.querySelector('.a4f-par--ano_inicio');
    const resumoVig = document.createElement('small');
    resumoVig.className = 'a4f-dica a4f-dica--par';
    const erroFim = document.createElement('span');
    erroFim.className = 'a4f-erro';
    erroFim.setAttribute('role', 'alert');
    erroFim.hidden = true;
    if (parVig) { parVig.insertAdjacentElement('afterend', resumoVig); resumoVig.insertAdjacentElement('afterend', erroFim); }

    // Documento: PDF ou link (basta um), como a API aceita.
    if (lArq && lLink) {
      const ou = document.createElement('div');
      ou.className = 'a4f-ou';
      ou.textContent = tr('ou');
      lArq.insertAdjacentElement('afterend', ou);
      lArq.classList.add('a4f-sem-opcional');
      lLink.classList.add('a4f-sem-opcional');
      dica(lLink, tr('Basta o PDF ou o link.'));
    }

    // IES que já tem plano: salvar atualiza o existente (um plano por IES).
    const dicaIes = lIes ? dica(lIes, '') : null;
    let comPlano = new Set();
    if (!opts.id && opts.rede) iesComPlano(opts.rede).then((s) => { comPlano = s; atualizar(); });

    // Pé da folha: o que falta, e o botão diz a ação.
    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Salvar plano');

    function atualizar() {
      const st = valor(form, 'status');
      const publicado = PUBLICADOS.indexOf(st) >= 0;
      const naoPossui = st === NAO_POSSUI;

      familias.slice(1).forEach((f) => { f.hidden = naoPossui; });
      aviso.hidden = !naoPossui;
      if (dicaStatus) {
        dicaStatus.textContent = publicado ? tr('Publicado exige aprovação, vigência, eixos e o documento.')
          : (st === 'Em elaboração' ? tr('Em elaboração: tudo abaixo é opcional.') : '');
        dicaStatus.hidden = !dicaStatus.textContent;
      }

      // "opcional" calculado aqui: o grupo de eixos não tem atributo required.
      form.querySelectorAll('.fc-grade label[data-campo]').forEach((l) => {
        const n = l.dataset.campo;
        const exigido = n === 'ies' || n === 'status' || (publicado && n in EXIGIDOS_PUBLICADO);
        l.classList.toggle('a4f-opcional', !exigido && !l.classList.contains('a4f-sem-opcional'));
      });

      const ini = Number(valor(form, 'ano_inicio')) || 0;
      const fim = Number(valor(form, 'ano_fim')) || 0;
      const invertido = !!(ini && fim && fim < ini);
      erroFim.hidden = !invertido;
      erroFim.textContent = invertido ? tr('O término não pode ser antes do início (%{ini}).', { ini }) : '';
      if (lFim) lFim.classList.toggle('a4f-invalido', invertido);
      if (ini && fim && !invertido) {
        const anos = fim - ini + 1;
        const hoje = new Date().getFullYear();
        const situacao = hoje < ini
          ? tr('começa em %{ano}', { ano: ini })
          : (hoje > fim ? tr('encerrada em %{ano}', { ano: fim }) : tr('vigente em %{ano}', { ano: hoje }));
        resumoVig.textContent = anos === 1
          ? tr('%{n} ano · %{situacao}.', { n: anos, situacao })
          : tr('%{n} anos · %{situacao}.', { n: anos, situacao });
      } else {
        resumoVig.textContent = '';
      }
      resumoVig.hidden = !resumoVig.textContent;

      if (dicaIes) {
        const ies = valor(form, 'ies');
        dicaIes.textContent = (!opts.id && ies && comPlano.has(ies))
          ? tr('A %{ies} já tem plano cadastrado: salvar atualiza o existente.', { ies }) : '';
        dicaIes.hidden = !dicaIes.textContent;
      }

      if (publicado) {
        const faltam = Object.keys(EXIGIDOS_PUBLICADO).filter((n) => {
          const v = valor(form, n);
          return Array.isArray(v) ? !v.length : !v;
        }).map((n) => EXIGIDOS_PUBLICADO[n]);
        const inp = form.elements.arquivo;
        const temArq = !!(inp && inp.files && inp.files.length) || !!opts.temArquivo;
        if (!temArq && !valor(form, 'link_publico')) faltam.push(tr('PDF ou link'));
        if (invertido) faltam.push(tr('vigência'));
        resumo.textContent = faltam.length
          ? (faltam.length === 1
            ? tr('Falta 1 item: %{itens}.', { itens: faltam.join(', ') })
            : tr('Faltam %{n} itens: %{itens}.', { n: faltam.length, itens: faltam.join(', ') }))
          : tr('Tudo certo para um plano publicado.');
        resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
      } else {
        resumo.textContent = '';
        resumo.classList.remove('a4f-resumo--falta');
      }
    }

    // "Não possui": o que estiver nas famílias escondidas não vai para a API.
    // Captura: roda antes do envio do form-cadastro.
    form.addEventListener('submit', () => {
      if (valor(form, 'status') !== NAO_POSSUI) return;
      familias.slice(1).forEach((f) => {
        f.querySelectorAll('input, select, textarea').forEach((el) => {
          if (el.type === 'checkbox' || el.type === 'radio') el.checked = false;
          else if (el.type === 'file') el.value = '';
          else el.value = '';
        });
      });
    }, true);

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    atualizar();
  }

  window.CGT_PEI_A4 = { ajustar };
})();

(function () {
  'use strict';

  const { trocarRotulo, semAcento, dica } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const escHtml = (s) => (window.CGT_I18N && window.CGT_I18N.esc
    ? window.CGT_I18N.esc(s)
    : String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));

  const ESTADOS = ['sim', 'nao', 'em_inclusao', 'parceria_externa'];

  // Textos gravados pela proposta → códigos da lista (mesmo mapa do painel).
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
  const CODIGOS = ['escritorio_ri', 'laboratorio_linguas', 'centro_apoio', 'coil', 'plataformas',
    'repositorios', 'prog_mobilidade', 'delegacoes', 'imersao', 'boas_vindas'];

  const ROTULOS = {
    ies: tr('Instituição'),
    ano: tr('Ano'),
    unidade_ri: tr('Unidade de relações internacionais no organograma'),
    centro_linguistico: tr('Centro de capacitação linguística'),
    recursos: tr('Recursos e infraestrutura disponíveis'),
    recursos_descricao: tr('Descrição dos recursos'),
    unidade_ri_arquivo_id: tr('Organograma ou ato de criação'),
    centro_linguistico_arquivo_id: tr('Ato de criação ou termo'),
    recursos_arquivo_id: tr('Comprovante ou regulamento'),
    ppgs_nota_5: tr('Nota 5'),
    ppgs_nota_6: tr('Nota 6'),
    ppgs_nota_7: tr('Nota 7'),
    observacoes: tr('Observações'),
  };
  const EXIGIDOS = ['ies', 'ano', 'unidade_ri', 'centro_linguistico'];
  // Campos sem a marca "opcional": exigidos ou "um ou outro" (recursos/descrição).
  const SEM_MARCA = EXIGIDOS.concat(['recursos']);

  const ESTRUTURAS = [
    { campo: 'unidade_ri', arquivo: 'unidade_ri_arquivo_id', nome: tr('Nome da unidade'), ph: tr('Ex.: Secretaria de Relações Internacionais (SRI)') },
    { campo: 'centro_linguistico', arquivo: 'centro_linguistico_arquivo_id', nome: tr('Nome do centro'), ph: tr('Ex.: Centro de Línguas (CL)') },
  ];

  let formAtual = null;


  // Valor gravado → estado conhecido, ou o nome como está.
  function estadoOuNome(v) {
    const t = String(v == null ? '' : v).trim();
    const s = semAcento(t);
    if (!s) return '';
    if (s === 'n' || s === 'nao possui') return 'nao';
    return ESTADOS.indexOf(s) >= 0 ? s : t;
  }

  function codigosRecursos(lista) {
    const out = [];
    (lista || []).forEach((r) => {
      const s = semAcento(r);
      const c = CODIGOS.indexOf(s) >= 0 ? s : RECURSO_POR_TEXTO[s];
      if (c && out.indexOf(c) < 0) out.push(c);
    });
    return out;
  }

  function nomeDe(form, campo) {
    const el = form && form.querySelector('input[data-a4f-nome="' + campo + '"]');
    return el ? el.value.trim() : '';
  }

  // Envio: com "Sim" e nome, grava o nome no lugar de "sim".
  function derivar(dados) {
    const out = {};
    ESTRUTURAS.forEach((e) => {
      if (dados && dados[e.campo] === 'sim') {
        const nome = nomeDe(formAtual, e.campo);
        if (nome) out[e.campo] = nome;
      }
    });
    return out;
  }

  function labelDe(form, nome) {
    return form.querySelector('.fc-grade [data-campo="' + nome + '"]');
  }



  function disparar(el, tipo) { if (el) el.dispatchEvent(new Event(tipo || 'change', { bubbles: true })); }

  async function registros(rede) {
    try {
      const token = localStorage.getItem('cgt_token');
      const r = await fetch('/api/diagnostico/' + encodeURIComponent(rede) + '/governanca', {
        headers: token ? { Authorization: 'Bearer ' + token } : {},
      });
      const lista = r.ok ? await r.json() : [];
      return Array.isArray(lista) ? lista : [];
    } catch (_) {
      return [];
    }
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('gov-ies-a4')) return;
    opts = opts || {};
    formAtual = form;
    form.classList.add('gov-ies-a4', 'a4-familias');

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Infraestrutura institucional');
    form.insertBefore(h1, form.firstChild);

    Object.keys(ROTULOS).forEach((n) => trocarRotulo(labelDe(form, n), ROTULOS[n]));
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());
    const semTxt = form.querySelector('[data-campo="sem_recursos"] .fc-checkbox-unico span');
    if (semTxt) semTxt.textContent = tr('A instituição não possui nenhum destes recursos');

    const selIes = form.elements.ies;
    const textoIes = () => {
      const o = selIes && selIes.options && selIes.options[0];
      const phIes = tr('Selecione a instituição…');
      if (o && !o.value && o.textContent !== phIes) o.textContent = phIes;
    };
    if (selIes && selIes.tagName === 'SELECT') { textoIes(); new MutationObserver(textoIes).observe(selIes, { childList: true }); }
    const selAno = form.elements.ano;
    if (selAno && selAno.options && selAno.options[0] && !selAno.options[0].value) selAno.options[0].textContent = tr('Ano…');

    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const mover = (destino, nome) => { const l = labelDe(form, nome); if (l) destino.appendChild(l); return l; };

    // 1. Instituição e ano
    const f1 = fam();
    const par = document.createElement('div');
    par.className = 'a4f-par a4f-par--ies';
    mover(par, 'ies'); mover(par, 'ano');
    f1.appendChild(par);
    const dicaAno = document.createElement('small');
    dicaAno.className = 'a4f-dica a4f-dica--par';
    f1.appendChild(dicaAno);
    const aviso = document.createElement('div');
    aviso.className = 'a4f-aviso';
    aviso.hidden = true;
    f1.appendChild(aviso);

    // 2 e 3. Unidade de RI e centro linguístico: estado + (nome e documento)
    const subs = {};
    const familiasEstr = ESTRUTURAS.map((e) => {
      const f = fam();
      const l = mover(f, e.campo);
      const sub = document.createElement('div');
      sub.className = 'a4f-sub';
      const lNome = document.createElement('label');
      lNome.className = 'a4f-nome';
      lNome.dataset.campo = e.campo + '__nome';
      lNome.innerHTML = '<span class="fc-rot"></span><input type="text" autocomplete="off">';
      lNome.querySelector('.fc-rot').textContent = e.nome;
      const inp = lNome.querySelector('input');
      inp.dataset.a4fNome = e.campo;
      inp.placeholder = e.ph;
      sub.appendChild(lNome);
      mover(sub, e.arquivo);
      f.appendChild(sub);
      subs[e.campo] = sub;
      // Estado + nome a partir do valor gravado (o select só conhece os estados).
      // Pelo rótulo: a família ainda não está no form, então form.elements não a vê.
      const sel = l && l.querySelector('select');
      const bruto = opts.valores ? estadoOuNome(opts.valores[e.campo]) : '';
      if (sel && bruto) {
        if (ESTADOS.indexOf(bruto) >= 0) sel.value = bruto;
        else { sel.value = 'sim'; inp.value = bruto; }
      }
      if (sel && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
      return f;
    });

    // 4. Recursos
    const f4 = fam();
    mover(f4, 'recursos'); mover(f4, 'sem_recursos'); mover(f4, 'recursos_descricao'); mover(f4, 'recursos_arquivo_id');
    const lDesc = labelDe(form, 'recursos_descricao');
    const taDesc = lDesc && lDesc.querySelector('textarea');
    if (taDesc && !taDesc.placeholder) taDesc.placeholder = tr('O que existe, onde fica, quem atende.');
    if (taDesc) taDesc.placeholder = tr('O que existe, onde fica, quem atende.');

    // 5. PPGs por nota
    const f5 = fam();
    const grupo = document.createElement('div');
    grupo.className = 'a4f-grupo a4f-opcional';
    const grupoRot = document.createElement('span');
    grupoRot.className = 'a4f-grupo-rot';
    grupoRot.textContent = tr('PPGs da instituição por nota CAPES');
    const grupoNum3 = document.createElement('div');
    grupoNum3.className = 'a4f-num3';
    grupo.appendChild(grupoRot);
    grupo.appendChild(grupoNum3);
    ['ppgs_nota_3', 'ppgs_nota_4', 'ppgs_nota_5', 'ppgs_nota_6', 'ppgs_nota_7'].forEach((n) => mover(grupoNum3, n));
    const totalPpg = dica(grupo, '');
    f5.appendChild(grupo);

    // 6. Observações (e o que o catálogo vier a acrescentar)
    const f6 = fam();
    mover(f6, 'observacoes');
    Array.from(grade.children).forEach((resto) => { if (!resto.classList.contains('fc-secao-titulo')) f6.appendChild(resto); });

    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1].concat(familiasEstr, [f4, f5, f6]).forEach((f) => grade.appendChild(f));

    form.querySelectorAll('.fc-grade label[data-campo]').forEach((l) => {
      const n = l.dataset.campo;
      if (SEM_MARCA.indexOf(n) < 0 && !/^ppgs_nota_/.test(n)) l.classList.add('a4f-opcional');
    });

    // Pé da folha
    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Salvar');

    // Registros existentes: mesma IES + ano abre o registro; ano novo pode
    // começar com os dados do ano anterior (preenche a folha, não grava nada).
    let lista = [];
    if (!opts.id && opts.rede) registros(opts.rede).then((l) => { lista = l; atualizar(); });

    function preencher(rec) {
      ESTRUTURAS.forEach((e) => {
        const sel = form.elements[e.campo];
        const v = estadoOuNome(rec[e.campo]);
        const inp = form.querySelector('input[data-a4f-nome="' + e.campo + '"]');
        if (!sel) return;
        if (ESTADOS.indexOf(v) >= 0) { sel.value = v; if (inp) inp.value = ''; }
        else if (v) { sel.value = 'sim'; if (inp) inp.value = v; }
        disparar(sel);
      });
      const cods = codigosRecursos(rec.recursos);
      form.querySelectorAll('.fc-check[data-campo="recursos"] input[type="checkbox"]').forEach((c) => {
        c.checked = cods.indexOf(c.value) >= 0; disparar(c);
      });
      const sem = form.elements.sem_recursos;
      if (sem) { sem.checked = !!rec.sem_recursos; disparar(sem); }
      ['recursos_descricao', 'ppgs_nota_3', 'ppgs_nota_4', 'ppgs_nota_5', 'ppgs_nota_6', 'ppgs_nota_7', 'observacoes'].forEach((n) => {
        const el = form.elements[n];
        if (el) { el.value = rec[n] == null ? '' : rec[n]; disparar(el, 'input'); }
      });
      atualizar();
    }

    function atualizar() {
      ESTRUTURAS.forEach((e) => {
        const sel = form.elements[e.campo];
        if (subs[e.campo]) subs[e.campo].hidden = !(sel && sel.value === 'sim');
      });

      const ano = Number(selAno && selAno.value) || 0;
      dicaAno.textContent = !ano ? '' : (ano <= 2025 ? tr('%{ano} entra no diagnóstico.', { ano: ano }) : tr('%{ano} entra no acompanhamento.', { ano: ano }));
      dicaAno.hidden = !dicaAno.textContent;

      const ies = selIes ? selIes.value : '';
      let bloqueia = false;
      aviso.hidden = true;
      aviso.innerHTML = '';
      if (!opts.id && ies && ano && lista.length) {
        const daIes = lista.filter((r) => String(r.ies) === ies);
        const mesmo = daIes.find((r) => Number(r.ano) === ano);
        const anterior = daIes.filter((r) => Number(r.ano) < ano).sort((a, b) => b.ano - a.ano)[0];
        if (mesmo) {
          bloqueia = true;
          const url = new URL(location.href);
          url.searchParams.set('id', mesmo.id);
          aviso.innerHTML = tr(
            '<strong>A %{ies} já tem %{ano}.</strong> <a class="a4f-link" href="%{href}">Abrir esse registro</a> para alterar.',
            { ies: escHtml(ies), ano: ano, href: escHtml(url.pathname + url.search) }
          );
          aviso.hidden = false;
        } else if (anterior) {
          aviso.innerHTML = tr(
            '<strong>A %{ies} já tem %{ano}.</strong> <button type="button" class="a4f-link">Começar com os dados de %{ano}</button> e ajustar o que mudou.',
            { ies: escHtml(ies), ano: anterior.ano }
          );
          aviso.querySelector('button').addEventListener('click', () => preencher(anterior));
          aviso.hidden = false;
        }
      }

      const n = ['ppgs_nota_3', 'ppgs_nota_4', 'ppgs_nota_5', 'ppgs_nota_6', 'ppgs_nota_7'].map((k) => Number(form.elements[k] && form.elements[k].value) || 0);
      const total = n.reduce((a, b) => a + b, 0);
      totalPpg.textContent = total === 0
        ? tr('todos os da instituição, não só os vinculados à rede.')
        : (total === 1
          ? tr('%{total} PPG nota 3 a 7 · todos os da instituição, não só os vinculados à rede.', { total: total })
          : tr('%{total} PPGs nota 3 a 7 · todos os da instituição, não só os vinculados à rede.', { total: total }));

      if (btn) btn.disabled = bloqueia;
      resumo.textContent = bloqueia ? tr('Esse ano já tem registro: abra-o para alterar.') : '';
      resumo.classList.toggle('a4f-resumo--falta', bloqueia);
    }

    // Envio: "Não"/"Em inclusão" não levam o PDF escolhido antes.
    form.addEventListener('submit', () => {
      ESTRUTURAS.forEach((e) => {
        const sel = form.elements[e.campo];
        if (sel && sel.value !== 'sim') {
          const arq = subs[e.campo] && subs[e.campo].querySelector('input[type="file"]');
          if (arq) arq.value = '';
        }
      });
    }, true);

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    atualizar();
  }

  window.CGT_GOV_IES_A4 = { ajustar, derivar, estadoOuNome, codigosRecursos };
})();

(function () {
  'use strict';

  const { campoDe, trocarRotulo, dica } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const ROTULOS = {
    organograma_deliberativo: tr('Organograma deliberativo e atribuições'),
    politica_distribuicao_recursos: tr('Política de distribuição equitativa de recursos'),
    contrapartidas_institucionais: tr('Contrapartidas institucionais da rede'),
    diretrizes_inclusao_assimetrias: tr('Diretrizes de inclusão e redução de assimetrias'),
    plano_comunicacao_difusao: tr('Plano de comunicação e difusão científica'),
    gestao_riscos_mitigacao: tr('Gestão de riscos, controle e mitigação'),
    ano_vigencia: tr('Ano de vigência'),
    arquivo_id: tr('Plano de governança assinado (PDF)'),
  };

  const DICAS = {
    organograma_deliberativo: tr('Consolida as responsabilidades do Comitê Gestor, Comitê Administrativo, Coordenadores de Temas Estratégicos e justificativa da composição da Rede.'),
    politica_distribuicao_recursos: tr('Regras e critérios transparentes de rateio de recursos e bolsas entre as IES e os Temas Estratégicos.'),
    contrapartidas_institucionais: tr('Compromissos institucionais e aportes das IES consorciadas (Compromissos I a V do Edital).'),
    diretrizes_inclusao_assimetrias: tr('Ações afirmativas, inclusão, compartilhamento e estratégias de superação de assimetrias regionais.'),
    plano_comunicacao_difusao: tr('Estratégias de divulgação científica e comunicação institucional em português e língua estrangeira.'),
    gestao_riscos_mitigacao: tr('Mecanismos de controle, monitoramento de metas e planos de contingência e mitigação de riscos.'),
  };

  const ITENS_RESUMO = [
    ['organograma_deliberativo', tr('organograma e atribuições')],
    ['politica_distribuicao_recursos', tr('distribuição de recursos')],
    ['contrapartidas_institucionais', tr('contrapartidas')],
    ['diretrizes_inclusao_assimetrias', tr('inclusão e assimetrias')],
    ['plano_comunicacao_difusao', tr('comunicação e difusão')],
    ['gestao_riscos_mitigacao', tr('gestão de riscos')],
    ['ano_vigencia', tr('ano de vigência')],
    ['arquivo_id', tr('PDF assinado')],
  ];




  function temConteudoInicial(valores) {
    if (!valores || typeof valores !== 'object') return false;
    return ITENS_RESUMO.some(([nome]) => {
      const v = valores[nome];
      return v != null && String(v).trim() !== '';
    });
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('governanca-a4')) return;
    opts = opts || {};
    form.classList.add('governanca-a4', 'a4-familias');
    form.noValidate = true;

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Plano de Governança da Rede');
    form.insertBefore(h1, form.firstChild);

    Object.keys(ROTULOS).forEach((n) => trocarRotulo(campoDe(form, n), ROTULOS[n]));
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    // Dicas por extenso abaixo do rótulo (no lugar do ícone "?").
    Object.keys(DICAS).forEach((n) => {
      const l = campoDe(form, n);
      const rot = l && l.querySelector('.fc-rot');
      if (rot) {
        const sm = document.createElement('small');
        sm.className = 'a4f-dica';
        sm.textContent = DICAS[n];
        rot.insertAdjacentElement('afterend', sm);
      }
    });

    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('textarea, input:not([type="hidden"])');

    // 1. Instâncias, recursos e contrapartidas
    const f1 = fam();
    const taOrg = controle(mover(f1, 'organograma_deliberativo'));
    const taPol = controle(mover(f1, 'politica_distribuicao_recursos'));
    const taCon = controle(mover(f1, 'contrapartidas_institucionais'));

    // 2. Estratégias transversais
    const f2 = fam();
    const taDir = controle(mover(f2, 'diretrizes_inclusao_assimetrias'));
    const taCom = controle(mover(f2, 'plano_comunicacao_difusao'));
    const taRis = controle(mover(f2, 'gestao_riscos_mitigacao'));

    // 3. Vigência e formalização
    const f3 = fam();
    const p3 = par('a4f-par--gov-formalizacao');
    const lAno = mover(p3, 'ano_vigencia');
    const lArq = mover(p3, 'arquivo_id');
    f3.appendChild(p3);

    const inpAno = controle(lAno);
    if (inpAno && !inpAno.placeholder) inpAno.placeholder = tr('Ex.: 2025');
    const erroAno = document.createElement('span');
    erroAno.className = 'a4f-erro';
    erroAno.setAttribute('role', 'alert');
    erroAno.hidden = true;
    f3.appendChild(erroAno);
    if (lArq) dica(lArq, tr('Documento oficial assinado do Plano de Governança.'));
    const inpArq = lArq && lArq.querySelector('input[type="file"]');

    Array.from(grade.children).forEach((resto) => {
      if (!resto.classList.contains('fc-secao-titulo')) f3.appendChild(resto);
    });
    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3].forEach((f) => grade.appendChild(f));

    // Pé da folha: progresso/pendências e ação do botão.
    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);

    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = temConteudoInicial(opts.valores) ? tr('Salvar alterações') : tr('Salvar plano');

    const camposTexto = {
      organograma_deliberativo: taOrg,
      politica_distribuicao_recursos: taPol,
      contrapartidas_institucionais: taCon,
      diretrizes_inclusao_assimetrias: taDir,
      plano_comunicacao_difusao: taCom,
      gestao_riscos_mitigacao: taRis,
    };

    function anoValido(raw) {
      if (!raw) return true;
      const n = Number(raw);
      return Number.isInteger(n) && n >= 2020 && n <= 2040;
    }

    function atualizar() {
      const anoRaw = String((inpAno && inpAno.value) || '').trim();
      const anoOk = anoValido(anoRaw);
      erroAno.hidden = anoOk;
      erroAno.textContent = anoOk ? '' : tr('Informe um ano de vigência inteiro entre 2020 e 2040.');
      if (lAno) lAno.classList.toggle('a4f-invalido', !anoOk);

      const temNovoArq = !!(inpArq && inpArq.files && inpArq.files.length > 0);
      const temArq = temNovoArq || !!opts.temArquivo;

      const faltam = ITENS_RESUMO.filter(([nome]) => {
        if (nome === 'arquivo_id') return !temArq;
        if (nome === 'ano_vigencia') return !anoRaw;
        const el = camposTexto[nome];
        return !String((el && el.value) || '').trim();
      }).map(([, rot]) => rot);

      if (!anoOk && faltam.indexOf(tr('ano de vigência')) < 0) faltam.push(tr('ano de vigência'));

      if (faltam.length) {
        resumo.textContent = faltam.length === 1
          ? tr('Falta 1 item: %{itens}.', { itens: faltam.join(', ') })
          : tr('Faltam %{n} itens: %{itens}.', { n: faltam.length, itens: faltam.join(', ') });
        resumo.classList.add('a4f-resumo--falta');
      } else {
        resumo.textContent = tr('Todos os 8 itens do plano preenchidos.');
        resumo.classList.remove('a4f-resumo--falta');
      }
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    atualizar();
  }

  window.CGT_GOVERNANCA_A4 = { ajustar };
})();

(function () {
  'use strict';

  const { trocarRotulo, semAcento } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const RESPONSAVEIS = [
    { valor: 'comite_gestor', label: 'Comitê Gestor', nomes: ['comite gestor'] },
    { valor: 'comite_administrativo', label: 'Comitê Administrativo', nomes: ['comite administrativo'] },
    { valor: 'coordenacao_tema', label: 'Coordenação de Tema', nomes: ['coordenacao de tema', 'coordenador de tema', 'coordenacao tema'] },
  ];

  // Campos sem a marca "opcional": os exigidos pela API (titulo, categoria,
  // probabilidade, impacto, responsavel, status, mitigacao).
  // "Qual instância" (responsavel__outra) é exigida quando aparece (Outra).
  const SEM_MARCA = ['titulo', 'categoria', 'probabilidade', 'impacto', 'status', 'responsavel', 'responsavel__outra', 'mitigacao'];

  const NIVEL_P = { baixa: 0, media: 1, alta: 2 };
  const NIVEL_I = { baixo: 0, medio: 1, alto: 2 };


  // Mesma regra do quadro de riscos do painel de Governança (governanca-dashboard.js).
  function nivel(prob, imp) {
    const p = NIVEL_P[prob];
    const i = NIVEL_I[imp];
    if (p == null || i == null) return null;
    const soma = p + i;
    return soma === 4 ? 3 : (soma >= 3 ? 2 : (soma >= 2 ? 1 : 0));
  }

  // Valor gravado (livre) → código do segmentado, ou "outra" quando não bate
  // com nenhuma das três instâncias fixas.
  function codigoResponsavel(v) {
    const s = semAcento(v);
    if (!s) return '';
    const achado = RESPONSAVEIS.filter((r) => r.nomes.indexOf(s) >= 0)[0];
    return achado ? achado.valor : 'outra';
  }

  // O texto livre a restaurar no sub-campo "Outra" (vazio se bateu com uma das fixas).
  function textoResponsavel(v) {
    const s = semAcento(v);
    const bateu = RESPONSAVEIS.some((r) => r.nomes.indexOf(s) >= 0);
    return bateu ? '' : String(v == null ? '' : v).trim();
  }

  function labelDe(form, nome) {
    return form.querySelector('.fc-grade label[data-campo="' + nome + '"]');
  }


  let formAtual = null;

  // Envio: código fixo → grava o nome por extenso (como os registros atuais);
  // "outra" → grava o texto digitado no sub-campo.
  function derivar(dados) {
    const achado = RESPONSAVEIS.filter((r) => r.valor === dados.responsavel)[0];
    if (achado) return { responsavel: achado.label };
    if (dados.responsavel === 'outra') {
      const inp = formAtual && formAtual.querySelector('input[data-a4f-nome="responsavel"]');
      return { responsavel: inp ? inp.value.trim() : '' };
    }
    return {};
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('riscos-a4')) return;
    opts = opts || {};
    formAtual = form;
    form.classList.add('riscos-a4', 'a4-familias');

    const ROTULOS = {
      titulo: tr('Descrição do risco'),
      categoria: tr('Categoria'),
      probabilidade: tr('Probabilidade'),
      impacto: tr('Impacto'),
      instituicao_id: tr('IES'),
      tema_id: tr('Tema'),
      ano_referencia: tr('Ano'),
      status: tr('Situação'),
      responsavel: tr('Instância responsável'),
      mitigacao: tr('Ação de mitigação'),
      prazo_mitigacao: tr('Prazo da mitigação'),
      evidencia_arquivo_id: tr('Evidência'),
    };

    const NIVEL_MSG = [
      tr('<strong>Nível baixo.</strong> Entra no quadro de riscos do painel de Governança.'),
      tr('<strong>Nível médio.</strong> Entra no quadro de riscos do painel de Governança.'),
      tr('<strong>Nível alto.</strong> Enquanto não for mitigado, aparece em destaque no painel de Governança.'),
      tr('<strong>Nível crítico.</strong> Enquanto não for mitigado, aparece em destaque no painel de Governança.'),
    ];

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Risco institucional');
    form.insertBefore(h1, form.firstChild);

    Object.keys(ROTULOS).forEach((n) => trocarRotulo(labelDe(form, n), ROTULOS[n]));
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    // "Toda a rede" / "Todos os temas" no lugar do placeholder genérico.
    const selIes = form.elements.instituicao_id;
    const txtTodaRede = tr('Toda a rede');
    const textoIes = () => {
      const o = selIes && selIes.options && selIes.options[0];
      if (o && !o.value && o.textContent !== txtTodaRede) o.textContent = txtTodaRede;
    };
    if (selIes && selIes.tagName === 'SELECT') { textoIes(); new MutationObserver(textoIes).observe(selIes, { childList: true }); }
    const selTema = form.elements.tema_id;
    const txtTodosTemas = tr('Todos os temas');
    const textoTema = () => {
      const o = selTema && selTema.options && selTema.options[0];
      if (o && !o.value && o.textContent !== txtTodosTemas) o.textContent = txtTodosTemas;
    };
    if (selTema && selTema.tagName === 'SELECT') { textoTema(); new MutationObserver(textoTema).observe(selTema, { childList: true }); }

    // mover() desloca o <label> (com seu controle) para dentro de um container
    // ainda não anexado ao form; nesse intervalo "form.elements" não o
    // encontra. Por isso cada select que precisa virar segmentado é pego pela
    // referência que mover() devolve (l.querySelector('select')), nunca por
    // form.elements, até tudo ser reanexado à grade no fim da função.
    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const mover = (destino, nome) => { const l = labelDe(form, nome); if (l) destino.appendChild(l); return l; };

    // 1. O risco
    const f1 = fam();
    mover(f1, 'titulo');
    mover(f1, 'categoria');

    // 2. Classificação, com o nível calculado ao vivo.
    const f2 = fam();
    const par2 = document.createElement('div');
    par2.className = 'a4f-par a4f-par--classificacao';
    const lProb = mover(par2, 'probabilidade');
    const lImp = mover(par2, 'impacto');
    f2.appendChild(par2);
    const selProb = lProb && lProb.querySelector('select');
    const selImp = lImp && lImp.querySelector('select');
    if (selProb && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(selProb);
    if (selImp && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(selImp);
    const nivelBox = document.createElement('div');
    nivelBox.className = 'a4f-aviso';
    nivelBox.hidden = true;
    f2.appendChild(nivelBox);

    // 3. Escopo: IES, tema, ano (todos opcionais; vazio = toda a rede/todos os temas).
    const f3 = fam();
    const par3 = document.createElement('div');
    par3.className = 'a4f-par a4f-par--escopo';
    mover(par3, 'instituicao_id');
    mover(par3, 'tema_id');
    mover(par3, 'ano_referencia');
    f3.appendChild(par3);

    // 4. Mitigação e controle: situação e instância segmentadas, "Outra" com campo.
    const f4 = fam();
    const lStatus = mover(f4, 'status');
    const selStatus = lStatus && lStatus.querySelector('select');
    if (selStatus && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(selStatus);

    const lResp = mover(f4, 'responsavel');
    const selResp = lResp && lResp.querySelector('select');
    if (selResp && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(selResp);
    const subResp = document.createElement('div');
    subResp.className = 'a4f-sub';
    subResp.hidden = true;
    const lOutra = document.createElement('label');
    lOutra.className = 'a4f-nome';
    lOutra.dataset.campo = 'responsavel__outra';
    lOutra.innerHTML = '<span class="fc-rot"></span><input type="text" autocomplete="off">';
    lOutra.querySelector('.fc-rot').textContent = tr('Qual instância');
    const inpOutra = lOutra.querySelector('input');
    inpOutra.placeholder = tr('Ex.: Pró-reitoria de pós-graduação da UFG');
    inpOutra.dataset.a4fNome = 'responsavel';
    inpOutra.value = (opts.valores && opts.valores.responsavel_texto) || '';
    subResp.appendChild(lOutra);
    if (lResp) lResp.insertAdjacentElement('afterend', subResp);

    mover(f4, 'mitigacao');
    const par4 = document.createElement('div');
    par4.className = 'a4f-par a4f-par--mitigacaodoc';
    mover(par4, 'prazo_mitigacao');
    mover(par4, 'evidencia_arquivo_id');
    f4.appendChild(par4);

    Array.from(grade.children).forEach((resto) => { if (!resto.classList.contains('fc-secao-titulo')) f4.appendChild(resto); });
    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3, f4].forEach((f) => grade.appendChild(f));

    form.querySelectorAll('.fc-grade label[data-campo]').forEach((l) => {
      const n = l.dataset.campo;
      if (SEM_MARCA.indexOf(n) < 0) l.classList.add('a4f-opcional');
    });

    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar risco');

    function atualizar() {
      if (selResp) {
        const outra = selResp.value === 'outra';
        subResp.hidden = !outra;
        inpOutra.required = outra;
      }

      const n = nivel(selProb && selProb.value, selImp && selImp.value);
      if (n == null) {
        nivelBox.hidden = true;
      } else {
        nivelBox.hidden = false;
        nivelBox.innerHTML = NIVEL_MSG[n];
      }
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    atualizar();
  }

  window.CGT_RISCOS_A4 = { ajustar, derivar, codigoResponsavel, textoResponsavel };
})();

(function () {
  'use strict';

  const { trocarRotulo, dica } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const UF_REGIAO_IBGE = {
    AC: 'NORTE', AL: 'NORDESTE', AM: 'NORTE', AP: 'NORTE', BA: 'NORDESTE',
    CE: 'NORDESTE', DF: 'CENTRO_OESTE', ES: 'SUDESTE', GO: 'CENTRO_OESTE',
    MA: 'NORDESTE', MG: 'SUDESTE', MS: 'CENTRO_OESTE', MT: 'CENTRO_OESTE',
    PA: 'NORTE', PB: 'NORDESTE', PE: 'NORDESTE', PI: 'NORDESTE', PR: 'SUL',
    RJ: 'SUDESTE', RN: 'NORDESTE', RO: 'NORTE', RR: 'NORTE', RS: 'SUL',
    SC: 'SUL', SE: 'NORDESTE', SP: 'SUDESTE', TO: 'NORTE',
  };

  const REGIAO_ROTULO = {
    NORTE: 'Norte',
    NORDESTE: 'Nordeste',
    CENTRO_OESTE: 'Centro-Oeste',
    SUDESTE: 'Sudeste',
    SUL: 'Sul',
  };

  const NATUREZA_ROTULO = {
    PUBLICA_FEDERAL: 'Pública Federal',
    PUBLICA_ESTADUAL: 'Pública Estadual',
    PUBLICA_MUNICIPAL: 'Pública Municipal',
    PRIVADA_SEM_FINS_LUCRATIVOS: 'Privada sem fins lucrativos',
    IP_PUBLICA: 'Instituição de Pesquisa Pública',
    IP_PRIVADA_SEM_FINS_LUCRATIVOS: 'Instituição de Pesquisa Privada sem fins lucrativos',
  };

  const PAPEL_ROTULO = {
    coordenadora: 'Coordenadora',
    associada: 'Associada',
  };

  const SEM_OPCIONAL = ['ies', 'papel', 'regiao'];

  function formatarCnpj(v) {
    const d = String(v || '').replace(/\D/g, '').slice(0, 14);
    if (!d) return '';
    if (d.length <= 2) return d;
    if (d.length <= 5) return d.slice(0, 2) + '.' + d.slice(2);
    if (d.length <= 8) return d.slice(0, 2) + '.' + d.slice(2, 5) + '.' + d.slice(5);
    if (d.length <= 12) return d.slice(0, 2) + '.' + d.slice(2, 5) + '.' + d.slice(5, 8) + '/' + d.slice(8);
    return d.slice(0, 2) + '.' + d.slice(2, 5) + '.' + d.slice(5, 8) + '/' + d.slice(8, 12) + '-' + d.slice(12);
  }

  function labelDe(form, nome) {
    return form.querySelector('.fc-grade label[data-campo="' + nome + '"]');
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('diagnostico-a4')) return;
    opts = opts || {};
    form.classList.add('diagnostico-a4', 'a4-familias');

    const ROTULOS = {
      ies: tr('Instituição'),
      papel: tr('Papel na rede'),
      nome_completo: tr('Nome completo da instituição'),
      cnpj: tr('CNPJ'),
      natureza_juridica: tr('Natureza jurídica'),
      uf_sede: tr('UF da sede'),
      municipio_sede: tr('Cidade / Município da sede'),
      regiao: tr('Região geográfica'),
      endereco_sede: tr('Endereço da sede'),
      dirigente_nome: tr('Nome do dirigente máximo'),
      dirigente_cargo: tr('Cargo do dirigente'),
      dirigente_inicio_mandato: tr('Início do mandato'),
    };

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Ficha institucional da IES');
    form.insertBefore(h1, form.firstChild);

    Object.keys(ROTULOS).forEach((n) => trocarRotulo(labelDe(form, n), ROTULOS[n]));
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const mover = (destino, nome) => { const l = labelDe(form, nome); if (l) destino.appendChild(l); return l; };

    // 1. Identificação na rede
    const f1 = fam();
    const par1 = document.createElement('div');
    par1.className = 'a4f-par a4f-par--diag-id';
    const lIes = mover(par1, 'ies');
    const lPapel = mover(par1, 'papel');
    f1.appendChild(par1);
    const selIes = lIes && lIes.querySelector('select');
    if (selIes && selIes.disabled) selIes.classList.add('pn-travado');
    const selPapel = lPapel && lPapel.querySelector('select');
    if (selPapel) {
      Array.from(selPapel.options).forEach((o) => {
        if (PAPEL_ROTULO[o.value]) o.textContent = tr(PAPEL_ROTULO[o.value]);
      });
      if (window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(selPapel);
    }
    const lNome = mover(f1, 'nome_completo');
    const inpNome = lNome && lNome.querySelector('input');
    if (inpNome && !inpNome.placeholder) inpNome.placeholder = tr('Ex.: Universidade Federal de Goiás');

    // 2. Dados jurídicos
    const f2 = fam();
    const par2 = document.createElement('div');
    par2.className = 'a4f-par a4f-par--diag-jur';
    const lCnpj = mover(par2, 'cnpj');
    const lNat = mover(par2, 'natureza_juridica');
    f2.appendChild(par2);
    const inpCnpj = lCnpj && lCnpj.querySelector('input');
    if (inpCnpj) {
      inpCnpj.maxLength = 18;
      inpCnpj.inputMode = 'numeric';
      if (inpCnpj.value) inpCnpj.value = formatarCnpj(inpCnpj.value);
      inpCnpj.addEventListener('input', () => {
        const fmt = formatarCnpj(inpCnpj.value);
        if (inpCnpj.value !== fmt) inpCnpj.value = fmt;
      });
    }
    const selNat = lNat && lNat.querySelector('select');
    if (selNat) {
      Array.from(selNat.options).forEach((o) => {
        if (!o.value) o.textContent = tr('Selecione a natureza jurídica…');
        else if (NATUREZA_ROTULO[o.value]) o.textContent = tr(NATUREZA_ROTULO[o.value]);
      });
    }

    // 3. Localização da sede
    const f3 = fam();
    const par3 = document.createElement('div');
    par3.className = 'a4f-par a4f-par--diag-local';
    const lUf = mover(par3, 'uf_sede');
    const lCidade = mover(par3, 'municipio_sede');
    const lRegiao = mover(par3, 'regiao');
    f3.appendChild(par3);
    dica(f3, tr('A região geográfica é definida automaticamente a partir da UF da sede.'), 'a4f-dica--par');
    const lEnd = mover(f3, 'endereco_sede');

    const selUf = lUf && lUf.querySelector('select');
    if (selUf && selUf.options[0] && !selUf.options[0].value) selUf.options[0].textContent = tr('UF…');
    const inpCidade = lCidade && lCidade.querySelector('input');
    if (inpCidade && !inpCidade.placeholder) inpCidade.placeholder = tr('Ex.: Goiânia');
    const selRegiao = lRegiao && lRegiao.querySelector('select');
    if (selRegiao) {
      selRegiao.classList.add('pn-travado');
      Array.from(selRegiao.options).forEach((o) => {
        if (!o.value) o.textContent = tr('Definida pela UF');
        else if (REGIAO_ROTULO[o.value]) o.textContent = tr(REGIAO_ROTULO[o.value]);
      });
    }
    const inpEnd = lEnd && lEnd.querySelector('input');
    if (inpEnd && !inpEnd.placeholder) inpEnd.placeholder = tr('Logradouro, número, bairro, CEP');

    // 4. Dirigente máximo
    const f4 = fam();
    const lDirNome = mover(f4, 'dirigente_nome');
    const inpDirNome = lDirNome && lDirNome.querySelector('input');
    if (inpDirNome && !inpDirNome.placeholder) inpDirNome.placeholder = tr('Nome completo do(a) reitor(a) ou dirigente');
    const par4 = document.createElement('div');
    par4.className = 'a4f-par a4f-par--diag-dir';
    mover(par4, 'dirigente_cargo');
    mover(par4, 'dirigente_inicio_mandato');
    f4.appendChild(par4);

    Array.from(grade.children).forEach((resto) => { if (!resto.classList.contains('fc-secao-titulo')) f4.appendChild(resto); });
    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3, f4].forEach((f) => grade.appendChild(f));

    form.querySelectorAll('.fc-grade label[data-campo]').forEach((l) => {
      const n = l.dataset.campo;
      if (SEM_OPCIONAL.indexOf(n) < 0) l.classList.add('a4f-opcional');
    });

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Salvar ficha');

    function atualizar() {
      const uf = selUf ? String(selUf.value || '').trim().toUpperCase() : '';
      const regCod = UF_REGIAO_IBGE[uf] || '';
      if (selRegiao && regCod && selRegiao.value !== regCod) {
        selRegiao.value = regCod;
      } else if (selRegiao && !uf && selRegiao.value) {
        selRegiao.value = '';
      }

      const cidade = inpCidade ? String(inpCidade.value || '').trim() : '';
      const regNome = regCod && REGIAO_ROTULO[regCod] ? tr(REGIAO_ROTULO[regCod]) : '';
      if (uf && cidade) {
        resumo.textContent = [cidade + ' — ' + uf, regNome].filter(Boolean).join(' · ');
        resumo.classList.remove('a4f-resumo--falta');
      } else if (uf && !cidade) {
        resumo.textContent = tr('Informe também a cidade da sede.');
        resumo.classList.add('a4f-resumo--falta');
      } else {
        resumo.textContent = tr('Preencha UF e cidade da sede.');
        resumo.classList.add('a4f-resumo--falta');
      }
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    atualizar();
  }

  window.CGT_DIAGNOSTICO_A4 = { ajustar };
})();

(function () {
  'use strict';

  const { trocarRotulo, dica } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const SEM_OPCIONAL = ['nome'];

  function labelDe(form, nome) {
    return form.querySelector('.fc-grade label[data-campo="' + nome + '"]');
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('temas-a4')) return;
    opts = opts || {};
    form.classList.add('temas-a4', 'a4-familias');

    const ROTULOS = {
      nome: tr('Nome do tema'),
      coordenador: tr('Coordenador do tema'),
      ies_participantes: tr('IES participantes'),
      objetivos: tr('Objetivo do tema'),
      justificativa: tr('Justificativa'),
      ods: tr('ODS vinculados'),
      politicas: tr('Políticas nacionais (Anexo IV)'),
    };

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Tema estratégico');
    form.insertBefore(h1, form.firstChild);

    Object.keys(ROTULOS).forEach((n) => trocarRotulo(labelDe(form, n), ROTULOS[n]));
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const mover = (destino, nome) => { const l = labelDe(form, nome); if (l) destino.appendChild(l); return l; };

    // 1. Identificação do tema e IES participantes
    const f1 = fam();
    const par1 = document.createElement('div');
    par1.className = 'a4f-par a4f-par--tema-id';
    const lNome = mover(par1, 'nome');
    const lCoord = mover(par1, 'coordenador');
    f1.appendChild(par1);

    const inpNome = lNome && lNome.querySelector('input');
    if (inpNome && !inpNome.placeholder) {
      inpNome.placeholder = tr('Ex.: Saúde Única e Sustentabilidade');
    }
    const inpCoord = lCoord && lCoord.querySelector('input');
    if (inpCoord && !inpCoord.placeholder) inpCoord.placeholder = tr('Nome ou e-mail');

    dica(
      f1,
      opts.id
        ? tr('Alterar o nome do tema atualiza automaticamente o rótulo nas ações e vínculos associados.')
        : tr('Use o nome do tema como está na proposta. O coordenador pode ser definido depois.'),
      'a4f-dica--par'
    );
    const lIes = mover(f1, 'ies_participantes');
    if (lIes) dica(lIes, tr('Demonstra a atuação conjunta entre a coordenadora e as associadas no tema.'));

    // 2. Diretrizes e justificativa
    const f2 = fam();
    const lObj = mover(f2, 'objetivos');
    const taObj = lObj && lObj.querySelector('textarea');
    if (taObj && !taObj.placeholder) taObj.placeholder = tr('Resultado estratégico proposto para este tema na rede.');
    const lJust = mover(f2, 'justificativa');
    const taJust = lJust && lJust.querySelector('textarea');
    if (taJust && !taJust.placeholder) taJust.placeholder = tr('Justificativa da escolha considerando a composição e a vocação das IES participantes.');

    // 3. Alinhamento estratégico (ODS e Políticas do Anexo IV)
    const f3 = fam();
    mover(f3, 'ods');
    mover(f3, 'politicas');

    Array.from(grade.children).forEach((resto) => {
      if (!resto.classList.contains('fc-secao-titulo') && !resto.classList.contains('fc-secao-hr')) {
        f3.appendChild(resto);
      }
    });
    grade.querySelectorAll('.fc-secao-titulo, .fc-secao-hr').forEach((t) => t.remove());
    [f1, f2, f3].forEach((f) => grade.appendChild(f));

    form.querySelectorAll('.fc-grade label[data-campo]').forEach((l) => {
      const n = l.dataset.campo;
      if (SEM_OPCIONAL.indexOf(n) < 0) l.classList.add('a4f-opcional');
    });

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Salvar tema');

    function contar(campo) {
      const box = form.querySelector('.fc-check[data-campo="' + campo + '"]');
      return box ? box.querySelectorAll('input[type="checkbox"]:checked').length : 0;
    }

    function atualizar() {
      const nomeVal = inpNome ? String(inpNome.value || '').trim() : '';
      if (!nomeVal) {
        resumo.textContent = tr('Informe o nome do tema.');
        resumo.classList.add('a4f-resumo--falta');
        return;
      }
      const nIes = contar('ies_participantes');
      const nOds = contar('ods');
      const nPol = contar('politicas');
      const partes = [
        nIes === 1 ? tr('1 IES') : tr('%{n} IES', { n: nIes }),
        nOds === 1 ? tr('1 ODS') : tr('%{n} ODS', { n: nOds }),
        nPol === 1 ? tr('1 política') : tr('%{n} políticas', { n: nPol }),
      ];
      resumo.textContent = partes.join(' · ');
      resumo.classList.remove('a4f-resumo--falta');
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    atualizar();
  }

  window.CGT_TEMAS_A4 = { ajustar };
})();

(function () {
  'use strict';

  const { campoDe, trocarRotulo, dica } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const ROTULOS = {
    titulo_acao: tr('Título'),
    tipo_midia: tr('Tipo'),
    canal: tr('Canal'),
    instituicao_id: tr('Instituição'),
    data_publicacao: tr('Data de publicação'),
    tema_id: tr('Tema'),
    idioma: tr('Idioma'),
    cita_capes: tr('Cita a CAPES'),
    url_comprovacao: tr('Link da publicação'),
    arquivo_id: tr('PDF da publicação'),
    autor: tr('Autor ou setor'),
    resumo: tr('Resumo'),
  };

  // Marcados como "opcional" (os demais são exigidos, ou link/PDF: basta um).
  const OPCIONAIS = ['instituicao_id', 'tema_id', 'autor', 'resumo'];

  // O <label> de cada campo; o checkbox único vem num <div data-campo>.



  function anoDaData(v) {
    const s = String(v || '').trim();
    let m = s.match(/^(\d{4})-\d{2}-\d{2}/);
    if (m) return Number(m[1]);
    m = s.match(/^\d{2}\/\d{2}\/(\d{4})$/);
    return m ? Number(m[1]) : 0;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('comunicacao-a4')) return;
    opts = opts || {};
    form.classList.add('comunicacao-a4', 'a4-familias');

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Ação de comunicação');
    form.insertBefore(h1, form.firstChild);

    Object.keys(ROTULOS).forEach((n) => trocarRotulo(campoDe(form, n), ROTULOS[n]));
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    // Placeholders "Toda a rede" / "Todos os temas" (as listas recarregam depois).
    [['instituicao_id', tr('Toda a rede')], ['tema_id', tr('Todos os temas')]].forEach(([nome, texto]) => {
      const sel = form.elements[nome];
      if (!sel || sel.tagName !== 'SELECT') return;
      const aplicar = () => {
        const o = sel.options[0];
        if (o && !o.value && o.textContent !== texto) o.textContent = texto;
      };
      aplicar();
      new MutationObserver(aplicar).observe(sel, { childList: true });
    });

    // mover() tira o campo da grade e o põe num container ainda fora do form;
    // até tudo voltar para a grade, form.elements não o enxerga. Por isso os
    // controles são pegos pela referência que mover() devolve.
    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const segmentar = (l) => {
      const sel = l && l.querySelector('select');
      if (sel && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
      return sel;
    };

    // 1. A publicação
    const f1 = fam();
    mover(f1, 'titulo_acao');
    const p1 = par('a4f-par--tipo');
    mover(p1, 'tipo_midia');
    mover(p1, 'canal');
    f1.appendChild(p1);

    // 2. Instituição e data (o ano sai da data); tema
    const f2 = fam();
    const p2 = par('a4f-par--quando');
    mover(p2, 'instituicao_id');
    const lData = mover(p2, 'data_publicacao');
    f2.appendChild(p2);
    const dicaAno = dica(f2, '', 'a4f-dica--par');
    mover(f2, 'tema_id');
    const inpData = lData && lData.querySelector('input:not([type="hidden"]):not(.fc-data-picker)');

    // 3. Idioma e crédito à CAPES (o que o painel conta)
    const f3 = fam();
    const p3 = par('a4f-par--idioma');
    const lIdioma = mover(p3, 'idioma');
    const lCapes = mover(p3, 'cita_capes');
    f3.appendChild(p3);
    segmentar(lIdioma);
    segmentar(lCapes);
    if (lCapes) dica(lCapes, tr('O edital exige o crédito à CAPES.'));

    // 4. Comprovação: link ou PDF, basta um
    const f4 = fam();
    const lLink = mover(f4, 'url_comprovacao');
    const ou = document.createElement('div');
    ou.className = 'a4f-ou';
    ou.textContent = tr('ou');
    f4.appendChild(ou);
    const lArq = mover(f4, 'arquivo_id');
    if (lLink) { lLink.classList.add('a4f-sem-opcional'); dica(lLink, tr('Basta o link ou o PDF.')); }
    if (lArq) lArq.classList.add('a4f-sem-opcional');
    const inpLink = lLink && lLink.querySelector('input');
    const inpArq = lArq && lArq.querySelector('input[type="file"]');

    // 5. Detalhes opcionais (e o que o catálogo vier a acrescentar)
    const f5 = fam();
    mover(f5, 'autor');
    mover(f5, 'resumo');
    mover(f5, 'destaque');
    Array.from(grade.children).forEach((resto) => { if (!resto.classList.contains('fc-secao-titulo')) f5.appendChild(resto); });

    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3, f4, f5].forEach((f) => grade.appendChild(f));

    OPCIONAIS.forEach((n) => { const l = campoDe(form, n); if (l) l.classList.add('a4f-opcional'); });

    // Pé da folha: o que falta, e o botão diz a ação.
    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Registrar ação');

    function atualizar() {
      const ano = anoDaData(inpData && inpData.value);
      dicaAno.textContent = !ano ? '' : (ano <= 2025 ? tr('Entra em %{ano}, no diagnóstico.', { ano: ano }) : tr('Entra em %{ano}, no acompanhamento.', { ano: ano }));
      dicaAno.hidden = !dicaAno.textContent;

      const temLink = !!(inpLink && inpLink.value.trim());
      const temArq = !!(inpArq && inpArq.files && inpArq.files.length) || !!opts.temArquivo;
      const falta = !temLink && !temArq;
      resumo.textContent = falta ? tr('Falta o link ou o PDF da publicação.') : '';
      resumo.classList.toggle('a4f-resumo--falta', falta);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    atualizar();
  }

  window.CGT_COMUNICACAO_A4 = { ajustar };
})();

(function () {
  'use strict';

  const { campoDe, trocarRotulo, isoDe, dica } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const ROTULOS = {
    tipo_reuniao: tr('Tipo de reunião / checkpoint'),
    periodo_referencia: tr('Período de referência'),
    instancia: tr('Instância'),
    tema_id: tr('Tema estratégico'),
    ies: tr('IES'),
    primeira_reuniao: tr('Primeira reunião do Comitê Gestor'),
    data: tr('Data da reunião'),
    data_envio_capes: tr('Envio à CAPES'),
    ano: tr('Ano de referência'),
    pauta: tr('Pauta'),
    participantes: tr('Participantes'),
    deliberacoes: tr('Deliberações e encaminhamentos'),
    url_gravacao: tr('Link da gravação ou reunião'),
    arquivo_id: tr('PDF da ata assinada'),
    anexos: tr('Comprovantes complementares'),
  };

  function derivar(dados) {
    const out = {};
    const tipoReuniao = (dados && dados.tipo_reuniao) || 'ordinaria';
    const ehCheckpoint = tipoReuniao === 'checkpoint_semestral' || tipoReuniao === 'checkpoint_trimestral_tema';
    const inst = (dados && dados.instancia)
      || (tipoReuniao === 'checkpoint_trimestral_tema' ? 'coordenacao_tema' : 'comite_gestor');
    out.tipo_reuniao = tipoReuniao;
    out.instancia = inst;

    const dataIso = isoDe(dados && dados.data);
    const envioIso = isoDe(dados && dados.data_envio_capes);
    if (dataIso && !envioIso) {
      out.data_envio_capes = dataIso;
    }
    if (!(dados && dados.ano) && dataIso) {
      out.ano = Number(dataIso.slice(0, 4));
    }
    if (ehCheckpoint || inst !== 'comite_gestor') {
      out.primeira_reuniao = false;
    }
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('reunioes-a4')) return;
    opts = opts || {};
    form.classList.add('reunioes-a4', 'a4-familias');

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = opts.id ? tr('Editar reunião ou checkpoint') : tr('Reunião ou checkpoint');
    form.insertBefore(h1, form.firstChild);

    Object.keys(ROTULOS).forEach((n) => trocarRotulo(campoDe(form, n), ROTULOS[n]));
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    // Placeholders descritivos para selects carregados assincronamente.
    [['ies', tr('Toda a rede')], ['tema_id', tr('Selecione o tema estratégico…')]].forEach(([nome, texto]) => {
      const sel = form.elements[nome];
      if (!sel || sel.tagName !== 'SELECT') return;
      const aplicar = () => {
        const o = sel.options && sel.options[0];
        if (o && !o.value && o.textContent !== texto) o.textContent = texto;
      };
      aplicar();
      new MutationObserver(aplicar).observe(sel, { childList: true });
    });

    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };

    // 1. Classificação e escopo da reunião / checkpoint
    const f1 = fam();
    const p1 = par('a4f-par--reuniao-tipo');
    const lTipo = mover(p1, 'tipo_reuniao');
    const lPeriodo = mover(p1, 'periodo_referencia');
    if (p1.children.length) f1.appendChild(p1);
    const dicaTipo = dica(f1, '', 'a4f-dica--par');

    const p1b = par('a4f-par--reuniao-escopo');
    const lInst = mover(p1b, 'instancia');
    const lIes = mover(p1b, 'ies');
    if (p1b.children.length) f1.appendChild(p1b);

    const lTema = mover(f1, 'tema_id');
    const dicaTema = lTema ? dica(lTema, '') : null;

    const lPrimeira = mover(f1, 'primeira_reuniao');
    const selPrimeira = lPrimeira && lPrimeira.querySelector('select');
    if (selPrimeira && window.CGT_FORM && window.CGT_FORM.segmentado) {
      window.CGT_FORM.segmentado(selPrimeira);
    }
    const avisoPrimeira = document.createElement('div');
    avisoPrimeira.className = 'a4f-aviso';
    avisoPrimeira.hidden = true;
    avisoPrimeira.innerHTML = tr('<strong>Primeira reunião do Comitê Gestor.</strong> A ata comprova o início das atividades da rede (Edital 13/2025, item 25.3) e registra a entrega do marco dos 60 dias.');
    if (lPrimeira) lPrimeira.insertAdjacentElement('afterend', avisoPrimeira);

    // 2. Datas e envio à CAPES
    const f2 = fam();
    const p2 = par('a4f-par--reuniao-datas');
    const lData = mover(p2, 'data');
    const lEnvio = mover(p2, 'data_envio_capes');
    const lAno = mover(p2, 'ano');
    if (p2.children.length) f2.appendChild(p2);
    dica(f2, tr('Sem envio informado, vale a data da reunião. Se o ano ficar em branco, será preenchido pela data da reunião.'), 'a4f-dica--par');
    const erroEnvio = document.createElement('span');
    erroEnvio.className = 'a4f-erro';
    erroEnvio.setAttribute('role', 'alert');
    erroEnvio.hidden = true;
    f2.appendChild(erroEnvio);

    // 3. Pauta, participantes e deliberações
    const f3 = fam();
    const lPauta = mover(f3, 'pauta');
    const taPauta = lPauta && lPauta.querySelector('textarea');
    if (taPauta && !taPauta.placeholder) taPauta.placeholder = tr('Principais assuntos e decisões da reunião ou checkpoint');
    const lDelib = mover(f3, 'deliberacoes');
    const taDelib = lDelib && lDelib.querySelector('textarea');
    if (taDelib && !taDelib.placeholder) taDelib.placeholder = tr('Decisões, bloqueios resolvidos e encaminhamentos');
    const lPart = mover(f3, 'participantes');
    if (lPart) dica(lPart, tr('Separe nomes ou e-mails por vírgula.'));

    // 4. Ata, comprovantes e gravação
    const f4 = fam();
    const lArq = mover(f4, 'arquivo_id');
    const lAnexos = mover(f4, 'anexos');
    const lUrl = mover(f4, 'url_gravacao');
    const erroUrl = document.createElement('span');
    erroUrl.className = 'a4f-erro';
    erroUrl.setAttribute('role', 'alert');
    erroUrl.hidden = true;
    if (lUrl) lUrl.appendChild(erroUrl);

    if (opts.valores && opts.valores.arquivo_id && lArq) {
      const box = document.createElement('div');
      box.className = 'a4f-anexos-atuais';
      const linkAta = document.createElement('a');
      linkAta.className = 'a4f-anexo-link';
      linkAta.href = '/api/files/' + encodeURIComponent(opts.valores.arquivo_id);
      linkAta.target = '_blank';
      linkAta.rel = 'noopener';
      linkAta.innerHTML = '<i class="fi fi-rr-file-pdf" aria-hidden="true"></i> ';
      linkAta.appendChild(document.createTextNode(tr('Visualizar ata atual (PDF)')));
      box.appendChild(linkAta);
      lArq.appendChild(box);
    }

    if (opts.valores && Array.isArray(opts.valores.anexos) && opts.valores.anexos.length && lAnexos) {
      const boxAnexos = document.createElement('div');
      boxAnexos.className = 'a4f-anexos-atuais';
      opts.valores.anexos.forEach((a, idx) => {
        if (!a || (!a.arquivo_id && !a.url)) return;
        const rawHref = a.url || ('/api/files/' + encodeURIComponent(a.arquivo_id));
        const href = /^(https?:\/\/|\/)/i.test(String(rawHref)) ? String(rawHref) : '#';
        const nome = a.nome_original || tr('Comprovante %{n}', { n: idx + 1 });
        const linkAnexo = document.createElement('a');
        linkAnexo.className = 'a4f-anexo-link';
        linkAnexo.href = href;
        linkAnexo.target = '_blank';
        linkAnexo.rel = 'noopener';
        linkAnexo.innerHTML = '<i class="fi fi-rr-clip" aria-hidden="true"></i> ';
        linkAnexo.appendChild(document.createTextNode(nome));
        boxAnexos.appendChild(linkAnexo);
      });
      if (boxAnexos.children.length) lAnexos.appendChild(boxAnexos);
    }

    // Campos futuros do catálogo caem na última família.
    Array.from(grade.children).forEach((resto) => {
      if (!resto.classList.contains('fc-secao-titulo') && !resto.classList.contains('fc-secao-hr')) {
        f4.appendChild(resto);
      }
    });
    grade.querySelectorAll('.fc-secao-titulo, .fc-secao-hr').forEach((t) => t.remove());
    [f1, f2, f3, f4].forEach((f) => grade.appendChild(f));

    // Referências dos controles após retorno à grade.
    const selTipo = lTipo && lTipo.querySelector('select');
    const inpPeriodo = lPeriodo && lPeriodo.querySelector('input');
    const selInst = lInst && lInst.querySelector('select');
    const selTema = lTema && lTema.querySelector('select');
    const inpData = lData && (lData.querySelector('.fc-data-campo') || lData.querySelector('input'));
    const inpEnvio = lEnvio && (lEnvio.querySelector('.fc-data-campo') || lEnvio.querySelector('input'));
    const inpAno = lAno && lAno.querySelector('input');
    const inpUrl = lUrl && lUrl.querySelector('input');
    const inpArq = lArq && lArq.querySelector('input[type="file"]');
    const inpAnexos = lAnexos && lAnexos.querySelector('input[type="file"]');

    if (inpData) inpData.required = true;
    if (selTipo) selTipo.required = true;

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);

    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar reunião / checkpoint');

    if (selTipo && selInst) {
      selTipo.addEventListener('change', () => {
        if (selTipo.value === 'checkpoint_semestral' && !selInst.value) {
          selInst.value = 'comite_gestor';
        } else if (selTipo.value === 'checkpoint_trimestral_tema' && !selInst.value) {
          selInst.value = 'coordenacao_tema';
        }
      });
    }

    function validarRegras() {
      const tipo = selTipo ? String(selTipo.value || '').trim() : '';
      const inst = selInst ? String(selInst.value || '').trim() : '';
      const ehCkSem = tipo === 'checkpoint_semestral';
      const ehCkTema = tipo === 'checkpoint_trimestral_tema';
      const ehCheckpoint = ehCkSem || ehCkTema;

      const dIso = isoDe(inpData && inpData.value);
      const eIso = isoDe(inpEnvio && inpEnvio.value);
      const envioInvertido = !!(dIso && eIso && eIso < dIso);

      const urlVal = String((inpUrl && inpUrl.value) || '').trim();
      const urlInvalida = !!(urlVal && !/^https?:\/\/\S+/i.test(urlVal));

      const exigeTema = ehCkTema || (inst === 'coordenacao_tema' && !!selTema);
      const faltaTema = !!(exigeTema && selTema && !String(selTema.value || '').trim());

      return {
        tipo, inst, ehCkSem, ehCkTema, ehCheckpoint,
        dIso, eIso, envioInvertido, urlInvalida, exigeTema, faltaTema,
      };
    }

    function atualizar() {
      const r = validarRegras();

      if (dicaTipo) {
        if (r.ehCkSem) {
          dicaTipo.textContent = tr('Checkpoint semestral do Comitê Gestor (ex.: 2026-S1).');
        } else if (r.ehCkTema) {
          dicaTipo.textContent = tr('Checkpoint trimestral de Tema Estratégico (ex.: 2026-T1). Selecione o tema correspondente.');
        } else if (r.tipo === 'comite_internacionalizacao') {
          dicaTipo.textContent = tr('Reunião do Comitê de Internacionalização de uma IES da rede.');
        } else {
          dicaTipo.textContent = tr('Atas do Comitê Gestor (Edital 13/2025, item 25.3) e reuniões de governança.');
        }
      }

      if (inpPeriodo) {
        inpPeriodo.placeholder = r.ehCkTema ? tr('Ex.: 2026-T1') : tr('Ex.: 2026-S1 ou 2026-T2');
      }

      if (lTema && selTema) {
        selTema.required = r.ehCkTema;
        if (dicaTema) {
          dicaTema.textContent = r.ehCkTema
            ? tr('Obrigatório em checkpoints trimestrais de Tema.')
            : tr('Informe quando a reunião ou checkpoint for vinculado a um Tema Estratégico.');
        }
      }

      if (lPrimeira) {
        const mostrarPrimeira = !r.ehCheckpoint && (!r.inst || r.inst === 'comite_gestor');
        lPrimeira.hidden = !mostrarPrimeira;
        const valPrim = selPrimeira ? selPrimeira.value : '';
        avisoPrimeira.hidden = !mostrarPrimeira || valPrim !== 'sim';
      }

      if (inpAno && r.dIso && !inpAno.placeholder) {
        inpAno.placeholder = r.dIso.slice(0, 4);
      }

      erroEnvio.hidden = !r.envioInvertido;
      erroEnvio.textContent = r.envioInvertido ? tr('A data de envio à CAPES não pode ser anterior à data da reunião.') : '';
      if (lEnvio) lEnvio.classList.toggle('a4f-invalido', r.envioInvertido);

      erroUrl.hidden = !r.urlInvalida;
      erroUrl.textContent = r.urlInvalida ? tr('Informe uma URL válida iniciando com http:// ou https://.') : '';
      if (lUrl) lUrl.classList.toggle('a4f-invalido', r.urlInvalida);

      const obrigatorios = new Set(['tipo_reuniao', 'data']);
      if (r.ehCkTema) obrigatorios.add('tema_id');
      form.querySelectorAll('.fc-grade label[data-campo]').forEach((l) => {
        const n = l.dataset.campo;
        l.classList.toggle('a4f-opcional', !obrigatorios.has(n));
      });

      const faltam = [];
      if (selTipo && !r.tipo) faltam.push(tr('tipo'));
      if (!r.dIso) faltam.push(tr('data da reunião'));
      if (r.ehCkTema && r.faltaTema) faltam.push(tr('tema estratégico'));
      if (r.envioInvertido) faltam.push(tr('envio à CAPES válido'));
      if (r.urlInvalida) faltam.push(tr('link da gravação válido'));

      if (faltam.length) {
        resumo.textContent = faltam.length === 1
          ? tr('Falta 1 item: %{itens}.', { itens: faltam.join(', ') })
          : tr('Faltam %{n} itens: %{itens}.', { n: faltam.length, itens: faltam.join(', ') });
        resumo.classList.add('a4f-resumo--falta');
      } else {
        const temAta = !!(inpArq && inpArq.files && inpArq.files.length) || !!opts.temArquivo;
        const nAnexos = (inpAnexos && inpAnexos.files ? inpAnexos.files.length : 0)
          + (opts.valores && Array.isArray(opts.valores.anexos) ? opts.valores.anexos.length : 0);
        const partes = [tr('Pronto para salvar')];
        if (temAta) partes.push(tr('ata PDF anexada'));
        if (nAnexos > 0) partes.push(nAnexos === 1 ? tr('1 comprovante extra') : tr('%{n} comprovantes extras', { n: nAnexos }));
        resumo.textContent = partes.join(' · ') + '.';
        resumo.classList.remove('a4f-resumo--falta');
      }
    }

    form.addEventListener('submit', (ev) => {
      const r = validarRegras();
      if (r.envioInvertido) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        atualizar();
        if (inpEnvio) inpEnvio.focus();
        return;
      }
      if (r.urlInvalida) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        atualizar();
        if (inpUrl) inpUrl.focus();
        return;
      }
      if (r.ehCkTema && r.faltaTema) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        atualizar();
        if (selTema) selTema.focus();
      }
    }, true);

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    atualizar();
  }

  window.CGT_REUNIOES_A4 = { ajustar, derivar };
})();

(function () {
  'use strict';

  const { campoDe, semAcento, anoDe, dica } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const REGIOES = {
    AFRICA: tr('África'),
    AMERICA_NORTE: tr('América do Norte'),
    AMERICA_LATINA_CARIBE: tr('América Latina e Caribe'),
    AMERICA_SUL: tr('América Latina e Caribe'),
    ASIA: tr('Ásia'),
    EUROPA: tr('Europa'),
    OCEANIA: tr('Oceania'),
  };

  const OPCIONAIS = ['data_fim', 'descricao', 'tema_id', 'arquivo_id'];

  let estado = null; // { form, modoInicio, cotutela, comPpg }





  // Envio: início pela data ou pelo ano; campos que não se aplicam vão vazios
  // (na edição, isso também limpa o que estava gravado).
  function derivar(dados) {
    if (!estado) return {};
    const out = {};
    if (estado.modoInicio === 'ano') {
      const inp = estado.form.elements.ano;
      out.data_inicio = null;
      out.ano = inp && inp.value ? Number(inp.value) : null;
    } else {
      out.ano = anoDe(dados.data_inicio);
    }
    if (!estado.cotutela) {
      out.tipo_titulacao = null;
      out.qtd_alunos_beneficiados = null;
    }
    if (!estado.comPpg) out.ppg_id = null;
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('convenios-a4')) return;
    opts = opts || {};
    const valores = opts.valores || {};
    form.classList.add('convenios-a4', 'a4-familias');
    estado = {
      form,
      modoInicio: valores.data_inicio ? 'data' : (valores.ano ? 'ano' : 'data'),
      cotutela: false,
      comPpg: false,
    };

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Acordo de cooperação');
    form.insertBefore(h1, form.firstChild);
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    // mover() tira o campo da grade e o põe num container ainda fora do form;
    // até tudo voltar para a grade, form.elements não o enxerga. Os controles
    // são pegos pela referência que mover() devolve.
    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('select, input:not([type="hidden"]):not(.fc-data-picker), textarea');
    const segmentar = (l) => {
      const sel = l && l.querySelector('select');
      if (sel && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
      return sel;
    };

    // 1. Quem e com quem
    const f1 = fam();
    const p1 = par('a4f-par--quem');
    mover(p1, 'instituicao_id');
    mover(p1, 'nome_parceiro');
    f1.appendChild(p1);
    const lPais = mover(f1, 'pais');
    const selPais = controle(lPais);
    const dicaPais = lPais ? dica(lPais, '') : null;
    if (lPais) lPais.classList.add('a4f-campo-medio');
    mover(f1, 'is_parceiro_nao_academico');

    // 2. Tipo de vínculo, finalidade, abrangência (+ programa e cotutela)
    const f2 = fam();
    const p2 = par('a4f-par--vinculo');
    const selInstr = controle(mover(p2, 'instrumento'));
    const selFin = controle(mover(p2, 'finalidade'));
    f2.appendChild(p2);
    const selNivel = segmentar(mover(f2, 'nivel_abrangencia'));
    if (selNivel && !selNivel.value) { selNivel.value = 'institucional'; selNivel.dispatchEvent(new Event('change', { bubbles: true })); }
    const sub = document.createElement('div');
    sub.className = 'a4f-sub';
    const selPpg = controle(mover(sub, 'ppg_id'));
    const pCot = par('a4f-par--cotutela');
    const selTit = segmentar(mover(pCot, 'tipo_titulacao'));
    const inpQtd = controle(mover(pCot, 'qtd_alunos_beneficiados'));
    sub.appendChild(pCot);
    f2.appendChild(sub);

    // 3. Situação e vigência
    const f3 = fam();
    segmentar(mover(f3, 'status'));
    const p3 = par('a4f-par--vigencia');
    const caixaInicio = document.createElement('div');
    caixaInicio.className = 'a4f-inicio';
    const lData = mover(caixaInicio, 'data_inicio');
    const lAno = mover(caixaInicio, 'ano');
    const trocar = document.createElement('button');
    trocar.type = 'button';
    trocar.className = 'a4f-link a4f-dica';
    caixaInicio.appendChild(trocar);
    p3.appendChild(caixaInicio);
    const lFim = mover(p3, 'data_fim');
    if (lFim) dica(lFim, tr('Em branco: sem prazo.'));
    f3.appendChild(p3);
    const inpData = controle(lData);
    const inpAno = controle(lAno);

    // 4. Objeto, tema e documento
    const f4 = fam();
    mover(f4, 'descricao');
    const p4 = par('a4f-par--doc');
    mover(p4, 'tema_id');
    mover(p4, 'arquivo_id');
    f4.appendChild(p4);
    Array.from(grade.children).forEach((resto) => { if (!resto.classList.contains('fc-secao-titulo')) f4.appendChild(resto); });

    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3, f4].forEach((f) => grade.appendChild(f));

    OPCIONAIS.forEach((n) => { const l = campoDe(form, n); if (l) l.classList.add('a4f-opcional'); });

    // "Todos os temas" no lugar do placeholder (a lista é recarregada depois).
    const selTema = form.elements.tema_id;
    if (selTema && selTema.tagName === 'SELECT') {
      const aplicar = () => {
        const o = selTema.options[0];
        const todos = tr('Todos os temas');
        if (o && !o.value && o.textContent !== todos) o.textContent = todos;
      };
      aplicar();
      new MutationObserver(aplicar).observe(selTema, { childList: true });
    }

    trocar.addEventListener('click', () => {
      estado.modoInicio = estado.modoInicio === 'ano' ? 'data' : 'ano';
      // Ao passar para o ano, aproveita o ano da data já digitada.
      if (estado.modoInicio === 'ano' && inpAno && !inpAno.value) {
        const a = anoDe(inpData && inpData.value);
        if (a) inpAno.value = String(a);
      }
      atualizar();
      const alvo = estado.modoInicio === 'ano' ? inpAno : inpData;
      if (alvo) alvo.focus();
    });

    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar acordo');

    // Região e BRICS a partir do país (mesma lista da derivação no envio).
    let paises = null;
    if (window.CGT_LISTAS && typeof window.CGT_LISTAS.paises === 'function') {
      Promise.resolve(window.CGT_LISTAS.paises()).then((l) => { paises = Array.isArray(l) ? l : null; atualizar(); }).catch(() => {});
    }
    function leituraPais(nome) {
      if (!nome || !paises) return '';
      const k = semAcento(nome);
      const p = paises.filter((x) => semAcento(x.nome) === k || semAcento(x.nome_en) === k)[0];
      if (!p) return '';
      const reg = REGIOES[String(p.regiao || '').toUpperCase()] || '';
      return [reg, p.brics ? 'BRICS' : tr('fora do BRICS')].filter(Boolean).join(' · ');
    }

    function atualizar() {
      estado.cotutela = (selInstr && selInstr.value === 'COTUTELA_DUPLA')
        || (selFin && selFin.value === 'COTUTELA_DUPLA_TITULACAO');
      estado.comPpg = estado.cotutela || (selNivel && selNivel.value === 'ppg');
      sub.hidden = !estado.comPpg;
      pCot.hidden = !estado.cotutela;
      if (selPpg) selPpg.required = estado.comPpg;
      if (selTit) selTit.required = estado.cotutela;
      if (inpQtd) inpQtd.required = estado.cotutela;

      const porAno = estado.modoInicio === 'ano';
      if (lData) lData.hidden = porAno;
      if (lAno) lAno.hidden = !porAno;
      if (inpData) inpData.required = !porAno;
      if (inpAno) inpAno.required = porAno;
      trocar.textContent = porAno ? tr('Informar a data') : tr('Só sei o ano');

      if (dicaPais) {
        dicaPais.textContent = leituraPais(selPais && selPais.value);
        dicaPais.hidden = !dicaPais.textContent;
      }
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    // A lista de países (e o valor gravado) chega depois de montada, sem "change".
    if (selPais && selPais.tagName === 'SELECT') new MutationObserver(() => setTimeout(atualizar, 0)).observe(selPais, { childList: true });
    atualizar();
  }

  window.CGT_CONVENIOS_A4 = { ajustar, derivar };
})();

(function () {
  'use strict';

  const { campoDe, semAcento, anoDe, lerPpg, dica } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const REGIOES = {
    AFRICA: tr('África'),
    AMERICA_NORTE: tr('América do Norte'),
    AMERICA_LATINA_CARIBE: tr('América Latina e Caribe'),
    AMERICA_SUL: tr('América Latina e Caribe'),
    ASIA: tr('Ásia'),
    EUROPA: tr('Europa'),
    OCEANIA: tr('Oceania'),
  };

  const OPCIONAIS = ['tema_id', 'arquivo_id'];

  // O form-cadastro troca "Presencial"/"Remota" pelo vocabulário de eventos
  // ("Presencial no Campus", "Remota / EAD"); aqui vale o da banca.
  const ROTULO_FORMATO = {
    'Presencial': tr('Presencial'),
    'Remota / Videoconferência': tr('Remota'),
    'Híbrida': tr('Híbrida'),
  };

  let formAtual = null;





  // "Letras e Linguística (52001016004P2) — UFG · Nota 6" → { ies: 'UFG', nota: '6' }

  // Envio: IES da rede pelo programa; ano pela data da defesa.
  function derivar(dados) {
    const out = {};
    const p = formAtual && lerPpg(formAtual.elements.ppg_id);
    if (p && p.ies) out.instituicao_id = p.ies;
    const ano = anoDe(dados.data_defesa);
    if (ano) out.ano = ano;
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('bancas-a4')) return;
    opts = opts || {};
    formAtual = form;
    form.classList.add('bancas-a4', 'a4-familias');

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Banca internacional');
    form.insertBefore(h1, form.firstChild);
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    // mover() tira o campo da grade e o põe num container ainda fora do form;
    // até tudo voltar para a grade, form.elements não o enxerga. Os controles
    // são pegos pela referência que mover() devolve.
    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('select, input:not([type="hidden"]):not(.fc-data-picker), textarea');
    const segmentar = (l) => {
      const sel = l && l.querySelector('select');
      if (sel && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
      return sel;
    };

    // 1. A defesa
    const f1 = fam();
    const p1 = par('a4f-par--programa');
    const lPpg = mover(p1, 'ppg_id');
    segmentar(mover(p1, 'nivel'));
    f1.appendChild(p1);
    const selPpg = controle(lPpg);
    const dicaPpg = lPpg ? dica(lPpg, '') : null;
    mover(f1, 'titulo_trabalho');
    mover(f1, 'discente_nome');

    // 2. O membro estrangeiro
    const f2 = fam();
    mover(f2, 'membro_estrangeiro_nome');
    const selPart = segmentar(mover(f2, 'tipo_participacao'));
    // Participação é obrigatória; um cadastro novo começa no padrão da API.
    if (selPart && !selPart.value && !opts.id) {
      selPart.value = 'examinador_externo';
      selPart.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const p2 = par('a4f-par--membro');
    mover(p2, 'ies_estrangeira');
    const lPais = mover(p2, 'pais_estrangeiro');
    f2.appendChild(p2);
    const selPais = controle(lPais);
    const dicaPais = lPais ? dica(lPais, '') : null;

    // 3. Data e formato
    const f3 = fam();
    const p3 = par('a4f-par--defesa');
    const lData = mover(p3, 'data_defesa');
    const lFormato = mover(p3, 'formato');
    const selFormato = lFormato && lFormato.querySelector('select');
    if (selFormato) Array.from(selFormato.options).forEach((o) => { if (ROTULO_FORMATO[o.value]) o.textContent = ROTULO_FORMATO[o.value]; });
    segmentar(lFormato);
    f3.appendChild(p3);
    const inpData = controle(lData);
    const dicaAno = lData ? dica(lData, '') : null;

    // 4. Tema e ata
    const f4 = fam();
    const p4 = par('a4f-par--doc');
    mover(p4, 'tema_id');
    mover(p4, 'arquivo_id');
    f4.appendChild(p4);
    Array.from(grade.children).forEach((resto) => { if (!resto.classList.contains('fc-secao-titulo')) f4.appendChild(resto); });

    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3, f4].forEach((f) => grade.appendChild(f));

    OPCIONAIS.forEach((n) => { const l = campoDe(form, n); if (l) l.classList.add('a4f-opcional'); });

    const selTema = form.elements.tema_id;
    if (selTema && selTema.tagName === 'SELECT') {
      const aplicar = () => {
        const o = selTema.options[0];
        const todos = tr('Todos os temas');
        if (o && !o.value && o.textContent !== todos) o.textContent = todos;
      };
      aplicar();
      new MutationObserver(aplicar).observe(selTema, { childList: true });
    }

    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar banca');

    let paises = null;
    if (window.CGT_LISTAS && typeof window.CGT_LISTAS.paises === 'function') {
      Promise.resolve(window.CGT_LISTAS.paises()).then((l) => { paises = Array.isArray(l) ? l : null; atualizar(); }).catch(() => {});
    }
    function leituraPais(nome) {
      if (!nome || !paises) return '';
      const k = semAcento(nome);
      const p = paises.filter((x) => semAcento(x.nome) === k || semAcento(x.nome_en) === k)[0];
      if (!p) return '';
      const reg = REGIOES[String(p.regiao || '').toUpperCase()] || '';
      return [reg, p.brics ? 'BRICS' : tr('fora do BRICS')].filter(Boolean).join(' · ');
    }

    function atualizar() {
      if (dicaPpg) {
        const p = lerPpg(selPpg);
        dicaPpg.textContent = p ? p.ies + (p.nota ? ' · ' + tr('nota %{nota}', { nota: p.nota }) : '') : '';
        dicaPpg.hidden = !dicaPpg.textContent;
      }
      if (dicaPais) {
        dicaPais.textContent = leituraPais(selPais && selPais.value);
        dicaPais.hidden = !dicaPais.textContent;
      }
      if (dicaAno) {
        const ano = anoDe(inpData && inpData.value);
        dicaAno.textContent = ano ? tr('Entra em %{ano}.', { ano: ano }) : '';
        dicaAno.hidden = !dicaAno.textContent;
      }
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    // Programa e país recebem as opções (e o valor gravado) depois, sem "change".
    [selPpg, selPais].forEach((sel) => {
      if (sel && sel.tagName === 'SELECT') new MutationObserver(() => setTimeout(atualizar, 0)).observe(sel, { childList: true });
    });
    atualizar();
  }

  window.CGT_BANCAS_A4 = { ajustar, derivar };
})();

(function () {
  'use strict';

  const { campoDe, semAcento, isoDe, anoDe, lerPpg, dica } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const SIMBOLOS_MOEDA = {
    BRL: 'R$',
    USD: 'US$',
    EUR: '€',
    GBP: '£',
    CAD: 'CA$',
    AUD: 'AU$',
    CNY: 'CN¥',
    JPY: '¥',
  };

  const OPCIONAIS = [
    'ppg_id',
    'valor_captado',
    'moeda',
    'data_assinatura',
    'data_fim',
    'descricao',
    'tema_id',
    'arquivo_id',
  ];






  // "Letras e Linguística (52001016004P2) — UFG · Nota 6" → { ies: 'UFG', nota: '6' }

  function derivar(dados) {
    const out = {};
    const anoIni = anoDe(dados.data_inicio);
    const anoAss = anoDe(dados.data_assinatura);
    const ano = anoIni || anoAss;
    if (ano) out.ano = ano;
    if (anoIni) out.ano_inicio = anoIni;
    if (!dados.moeda) out.moeda = 'BRL';
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('projetos-a4')) return;
    opts = opts || {};
    form.classList.add('projetos-a4', 'a4-familias');

    const REGIOES = {
      AFRICA: tr('África'),
      AMERICA_NORTE: tr('América do Norte'),
      AMERICA_LATINA_CARIBE: tr('América Latina e Caribe'),
      AMERICA_SUL: tr('América Latina e Caribe'),
      ASIA: tr('Ásia'),
      EUROPA: tr('Europa'),
      OCEANIA: tr('Oceania'),
    };

    const OBRIGATORIOS = [
      ['nome_projeto', tr('nome do projeto')],
      ['instituicao_id', tr('instituição')],
      ['ies_estrangeira_parceira', tr('instituição parceira')],
      ['pais_parceiro', tr('país')],
      ['fomento', tr('fomento')],
      ['status', tr('situação')],
      ['data_inicio', tr('data de início')],
    ];

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Projeto de cooperação internacional');
    form.insertBefore(h1, form.firstChild);
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('select, input:not([type="hidden"]):not(.fc-data-picker), textarea');
    const segmentar = (l) => {
      const sel = l && l.querySelector('select');
      if (sel && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
      return sel;
    };

    // 1. O projeto e execução
    const f1 = fam();
    const inpNome = controle(mover(f1, 'nome_projeto'));
    const p1 = par('a4f-par--vinculo');
    const selIes = controle(mover(p1, 'instituicao_id'));
    const lPpg = mover(p1, 'ppg_id');
    f1.appendChild(p1);
    const selPpg = controle(lPpg);
    const dicaPpg = lPpg ? dica(lPpg, '') : null;

    // 2. Parceiro estrangeiro
    const f2 = fam();
    const p2 = par('a4f-par--vinculo');
    const inpParceiro = controle(mover(p2, 'ies_estrangeira_parceira'));
    const lPais = mover(p2, 'pais_parceiro');
    f2.appendChild(p2);
    const selPais = controle(lPais);
    const dicaPais = lPais ? dica(lPais, '') : null;

    // 3. Fomento, financiamento, situação e datas
    const f3 = fam();
    const selFomento = segmentar(mover(f3, 'fomento'));

    const pFin = par('a4f-par--financiamento');
    const lValor = mover(pFin, 'valor_captado');
    const selMoeda = controle(mover(pFin, 'moeda'));
    f3.appendChild(pFin);
    const simboloMoeda = lValor && lValor.querySelector('.fc-moeda-simbolo');
    if (selMoeda && !selMoeda.value && !opts.id) {
      selMoeda.value = 'BRL';
      selMoeda.dispatchEvent(new Event('change', { bubbles: true }));
    }

    const selStatus = segmentar(mover(f3, 'status'));
    if (selStatus && !selStatus.value && !opts.id) {
      selStatus.value = 'ativo';
      selStatus.dispatchEvent(new Event('change', { bubbles: true }));
    }

    const pDatas = par('a4f-par--datas3');
    const lIni = mover(pDatas, 'data_inicio');
    const lAss = mover(pDatas, 'data_assinatura');
    const lFim = mover(pDatas, 'data_fim');
    f3.appendChild(pDatas);
    const inpIni = controle(lIni);
    const inpAss = controle(lAss);
    const inpFim = controle(lFim);
    const dicaAno = lIni ? dica(lIni, '') : null;
    if (lFim) dica(lFim, tr('Em branco: sem prazo.'));
    const erroFim = document.createElement('span');
    erroFim.className = 'a4f-erro';
    erroFim.setAttribute('role', 'alert');
    erroFim.hidden = true;
    f3.appendChild(erroFim);

    // 4. Descrição, tema e termo
    const f4 = fam();
    mover(f4, 'descricao');
    const p4 = par('a4f-par--doc');
    mover(p4, 'tema_id');
    mover(p4, 'arquivo_id');
    f4.appendChild(p4);
    Array.from(grade.children).forEach((resto) => { if (!resto.classList.contains('fc-secao-titulo')) f4.appendChild(resto); });

    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3, f4].forEach((f) => grade.appendChild(f));

    OPCIONAIS.forEach((n) => { const l = campoDe(form, n); if (l) l.classList.add('a4f-opcional'); });

    const selTema = form.elements.tema_id;
    const txtTodosTemas = tr('Todos os temas');
    if (selTema && selTema.tagName === 'SELECT') {
      const aplicar = () => { const o = selTema.options[0]; if (o && !o.value && o.textContent !== txtTodosTemas) o.textContent = txtTodosTemas; };
      aplicar();
      new MutationObserver(aplicar).observe(selTema, { childList: true });
    }

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar projeto');

    let paises = null;
    if (window.CGT_LISTAS && typeof window.CGT_LISTAS.paises === 'function') {
      Promise.resolve(window.CGT_LISTAS.paises()).then((l) => { paises = Array.isArray(l) ? l : null; atualizar(); }).catch(() => {});
    }
    function leituraPais(nome) {
      if (!nome || !paises) return '';
      const k = semAcento(nome);
      const p = paises.filter((x) => semAcento(x.nome) === k || semAcento(x.nome_en) === k)[0];
      if (!p) return '';
      const reg = REGIOES[String(p.regiao || '').toUpperCase()] || '';
      return [reg, p.brics ? 'BRICS' : tr('fora do BRICS')].filter(Boolean).join(' · ');
    }

    const refs = {
      nome_projeto: inpNome,
      instituicao_id: selIes,
      ies_estrangeira_parceira: inpParceiro,
      pais_parceiro: selPais,
      fomento: selFomento,
      status: selStatus,
      data_inicio: inpIni,
    };

    function atualizar() {
      if (dicaPpg) {
        const p = lerPpg(selPpg);
        dicaPpg.textContent = p ? [p.ies, p.nota ? tr('nota %{nota}', { nota: p.nota }) : ''].filter(Boolean).join(' · ') : '';
        dicaPpg.hidden = !dicaPpg.textContent;
      }
      if (dicaPais) {
        dicaPais.textContent = leituraPais(selPais && selPais.value);
        dicaPais.hidden = !dicaPais.textContent;
      }
      if (simboloMoeda && selMoeda) {
        const cod = String(selMoeda.value || 'BRL').toUpperCase();
        simboloMoeda.textContent = SIMBOLOS_MOEDA[cod] || cod;
      }
      const isoIni = isoDe(inpIni && inpIni.value) || isoDe(inpAss && inpAss.value);
      const isoFim = isoDe(inpFim && inpFim.value);
      if (dicaAno) {
        const ano = anoDe(inpIni && inpIni.value) || anoDe(inpAss && inpAss.value);
        dicaAno.textContent = ano ? tr('Entra em %{ano}.', { ano }) : '';
        dicaAno.hidden = !dicaAno.textContent;
      }
      const invertido = !!(isoIni && isoFim && isoFim < isoIni);
      erroFim.hidden = !invertido;
      erroFim.textContent = invertido ? tr('A data de término não pode ser anterior ao início.') : '';
      if (lFim) lFim.classList.toggle('a4f-invalido', invertido);

      const faltam = OBRIGATORIOS
        .filter(([campo]) => !String((refs[campo] && refs[campo].value) || '').trim())
        .map(([, rotulo]) => rotulo);
      if (invertido) {
        resumo.textContent = tr('Corrija as datas antes de salvar.');
        resumo.classList.add('a4f-resumo--falta');
      } else if (faltam.length) {
        resumo.textContent = tr('Faltam: %{itens}.', { itens: faltam.join(', ') });
        resumo.classList.add('a4f-resumo--falta');
      } else {
        resumo.textContent = '';
        resumo.classList.remove('a4f-resumo--falta');
      }
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    [selPpg, selPais, selIes].forEach((sel) => {
      if (sel && sel.tagName === 'SELECT') new MutationObserver(() => setTimeout(atualizar, 0)).observe(sel, { childList: true });
    });
    atualizar();
  }

  window.CGT_PROJETOS_A4 = { ajustar, derivar };
})();

(function () {
  'use strict';

  const { campoDe, semAcento, lerPpg, dica } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const OPCIONAIS = ['sigla', 'ppg_id', 'qtd_paises', 'tema_id', 'evidencia_arquivo_id'];




  // "Letras e Linguística (52001016004P2) — UFG · Nota 6" → { ies: 'UFG', nota: '6' }

  function derivar(dados) {
    const out = {};
    if (dados.ano_ingresso != null && dados.ano_ingresso !== '') {
      const ano = Number(dados.ano_ingresso);
      if (Number.isFinite(ano)) out.ano = ano;
    }
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('redes-a4')) return;
    opts = opts || {};
    form.classList.add('redes-a4', 'a4-familias');

    const REGIOES = {
      AFRICA: tr('África'),
      AMERICA_NORTE: tr('América do Norte'),
      AMERICA_LATINA_CARIBE: tr('América Latina e Caribe'),
      AMERICA_SUL: tr('América Latina e Caribe'),
      ASIA: tr('Ásia'),
      EUROPA: tr('Europa'),
      OCEANIA: tr('Oceania'),
    };

    const OBRIGATORIOS = [
      ['nome_rede', tr('nome da rede')],
      ['instituicao_id', tr('instituição')],
      ['papel_ies', tr('papel da instituição')],
      ['pais_sede', tr('país-sede')],
      ['status', tr('situação')],
      ['ano_ingresso', tr('ano de ingresso')],
    ];

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Rede ou consórcio internacional');
    form.insertBefore(h1, form.firstChild);
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('select, input:not([type="hidden"]):not(.fc-data-picker), textarea');
    const segmentar = (l) => {
      const sel = l && l.querySelector('select');
      if (sel && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
      return sel;
    };

    // 1. A rede e a instituição
    const f1 = fam();
    const p1a = par('a4f-par--rede');
    const inpNome = controle(mover(p1a, 'nome_rede'));
    mover(p1a, 'sigla');
    f1.appendChild(p1a);
    const p1b = par('a4f-par--vinculo');
    const selIes = controle(mover(p1b, 'instituicao_id'));
    const lPpg = mover(p1b, 'ppg_id');
    f1.appendChild(p1b);
    const selPpg = controle(lPpg);
    const dicaPpg = lPpg ? dica(lPpg, '') : null;

    // 2. Papel e abrangência
    const f2 = fam();
    const selPapel = segmentar(mover(f2, 'papel_ies'));
    if (selPapel && !selPapel.value && !opts.id) {
      selPapel.value = 'membro_pleno';
      selPapel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const p2 = par('a4f-par--rede-geo');
    const lPais = mover(p2, 'pais_sede');
    const lQtd = mover(p2, 'qtd_paises');
    f2.appendChild(p2);
    const selPais = controle(lPais);
    const dicaPais = lPais ? dica(lPais, '') : null;
    if (lQtd) dica(lQtd, tr('Total de países na rede.'));

    // 3. Situação e ingresso
    const f3 = fam();
    const p3 = par('a4f-par--situacao-ano');
    const selStatus = segmentar(mover(p3, 'status'));
    if (selStatus && !selStatus.value && !opts.id) {
      selStatus.value = 'ativa';
      selStatus.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const lAno = mover(p3, 'ano_ingresso');
    f3.appendChild(p3);
    const inpAno = controle(lAno);
    const dicaAno = lAno ? dica(lAno, '') : null;

    // 4. Tema e comprovante
    const f4 = fam();
    const p4 = par('a4f-par--doc');
    mover(p4, 'tema_id');
    mover(p4, 'evidencia_arquivo_id');
    f4.appendChild(p4);
    Array.from(grade.children).forEach((resto) => { if (!resto.classList.contains('fc-secao-titulo')) f4.appendChild(resto); });

    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3, f4].forEach((f) => grade.appendChild(f));

    OPCIONAIS.forEach((n) => { const l = campoDe(form, n); if (l) l.classList.add('a4f-opcional'); });

    const selTema = form.elements.tema_id;
    const txtTodosTemas = tr('Todos os temas');
    if (selTema && selTema.tagName === 'SELECT') {
      const aplicar = () => { const o = selTema.options[0]; if (o && !o.value && o.textContent !== txtTodosTemas) o.textContent = txtTodosTemas; };
      aplicar();
      new MutationObserver(aplicar).observe(selTema, { childList: true });
    }

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar rede');

    let paises = null;
    if (window.CGT_LISTAS && typeof window.CGT_LISTAS.paises === 'function') {
      Promise.resolve(window.CGT_LISTAS.paises()).then((l) => { paises = Array.isArray(l) ? l : null; atualizar(); }).catch(() => {});
    }
    function leituraPais(nome) {
      if (!nome || !paises) return '';
      const k = semAcento(nome);
      const p = paises.filter((x) => semAcento(x.nome) === k || semAcento(x.nome_en) === k)[0];
      if (!p) return '';
      const reg = REGIOES[String(p.regiao || '').toUpperCase()] || '';
      return [reg, p.brics ? 'BRICS' : tr('fora do BRICS')].filter(Boolean).join(' · ');
    }

    const refs = {
      nome_rede: inpNome,
      instituicao_id: selIes,
      papel_ies: selPapel,
      pais_sede: selPais,
      status: selStatus,
      ano_ingresso: inpAno,
    };

    function atualizar() {
      if (dicaPpg) {
        const p = lerPpg(selPpg);
        dicaPpg.textContent = p ? [p.ies, p.nota ? tr('nota %{nota}', { nota: p.nota }) : ''].filter(Boolean).join(' · ') : '';
        dicaPpg.hidden = !dicaPpg.textContent;
      }
      if (dicaPais) {
        dicaPais.textContent = leituraPais(selPais && selPais.value);
        dicaPais.hidden = !dicaPais.textContent;
      }
      if (dicaAno) {
        const ano = Number(inpAno && inpAno.value);
        dicaAno.textContent = (ano >= 1950 && ano <= 2035) ? tr('Entra em %{ano}.', { ano }) : '';
        dicaAno.hidden = !dicaAno.textContent;
      }

      const faltam = OBRIGATORIOS
        .filter(([campo]) => !String((refs[campo] && refs[campo].value) || '').trim())
        .map(([, rotulo]) => rotulo);
      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    [selPpg, selPais, selIes].forEach((sel) => {
      if (sel && sel.tagName === 'SELECT') new MutationObserver(() => setTimeout(atualizar, 0)).observe(sel, { childList: true });
    });
    atualizar();
  }

  window.CGT_REDES_A4 = { ajustar, derivar };
})();

(function () {
  'use strict';

  const { campoDe, semAcento, anoDe, lerPpg, dica } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const OPCIONAIS = [
    'entidade_organizadora',
    'ppg_id',
    'categoria_participante',
    'papel_participacao',
    'cidade',
    'publico_estimado',
    'descricao',
    'tema_id',
    'evidencia_arquivo_id',
  ];

  let formAtual = null;





  // "Letras e Linguística (52001016004P2) — UFG · Nota 6" → { ies: 'UFG', nota: '6' }

  function derivar(dados) {
    const out = {};
    const ano = anoDe(dados.data_evento);
    if (ano) out.ano = ano;
    if (dados.tipo_registro !== 'evento_exterior') {
      out.publico_estimado = 0;
    } else if (dados.publico_estimado == null || dados.publico_estimado === '') {
      out.publico_estimado = 0;
    }
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('visibilidade-a4')) return;
    opts = opts || {};
    formAtual = form;
    form.classList.add('visibilidade-a4', 'a4-familias');

    const REGIOES = {
      AFRICA: tr('África'),
      AMERICA_NORTE: tr('América do Norte'),
      AMERICA_LATINA_CARIBE: tr('América Latina e Caribe'),
      AMERICA_SUL: tr('América Latina e Caribe'),
      ASIA: tr('Ásia'),
      EUROPA: tr('Europa'),
      OCEANIA: tr('Oceania'),
    };

    const OBRIGATORIOS = [
      ['tipo_registro', tr('tipo')],
      ['titulo', tr('título')],
      ['instituicao_id', tr('instituição')],
      ['pais', tr('país')],
      ['data_evento', tr('data')],
    ];

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Visibilidade internacional');
    form.insertBefore(h1, form.firstChild);
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('select, input:not([type="hidden"]):not(.fc-data-picker), textarea');
    const segmentar = (l) => {
      const sel = l && l.querySelector('select');
      if (sel && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
      return sel;
    };

    // 1. O registro
    const f1 = fam();
    const selTipo = segmentar(mover(f1, 'tipo_registro'));
    if (selTipo && !selTipo.value && !opts.id) {
      selTipo.value = 'evento_exterior';
      selTipo.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const inpTitulo = controle(mover(f1, 'titulo'));
    mover(f1, 'entidade_organizadora');

    // 2. Quem participou
    const f2 = fam();
    const p2a = par('a4f-par--vinculo');
    const selIes = controle(mover(p2a, 'instituicao_id'));
    const lPpg = mover(p2a, 'ppg_id');
    f2.appendChild(p2a);
    const selPpg = controle(lPpg);
    const dicaPpg = lPpg ? dica(lPpg, '') : null;

    const p2b = par('a4f-par--vinculo');
    mover(p2b, 'categoria_participante');
    mover(p2b, 'papel_participacao');
    f2.appendChild(p2b);

    // 3. Onde e quando
    const f3 = fam();
    const p3a = par('a4f-par--vinculo');
    const lPais = mover(p3a, 'pais');
    mover(p3a, 'cidade');
    f3.appendChild(p3a);
    const selPais = controle(lPais);
    const dicaPais = lPais ? dica(lPais, '') : null;

    const p3b = par('a4f-par--visib-quando');
    const lData = mover(p3b, 'data_evento');
    const lPub = mover(p3b, 'publico_estimado');
    f3.appendChild(p3b);
    const inpData = controle(lData);
    const dicaAno = lData ? dica(lData, '') : null;

    // 4. Detalhes, tema e comprovante
    const f4 = fam();
    mover(f4, 'descricao');
    const p4 = par('a4f-par--doc');
    mover(p4, 'tema_id');
    mover(p4, 'evidencia_arquivo_id');
    f4.appendChild(p4);
    Array.from(grade.children).forEach((resto) => { if (!resto.classList.contains('fc-secao-titulo')) f4.appendChild(resto); });

    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3, f4].forEach((f) => grade.appendChild(f));

    OPCIONAIS.forEach((n) => { const l = campoDe(form, n); if (l) l.classList.add('a4f-opcional'); });

    const selTema = form.elements.tema_id;
    const txtTodosTemas = tr('Todos os temas');
    if (selTema && selTema.tagName === 'SELECT') {
      const aplicar = () => { const o = selTema.options[0]; if (o && !o.value && o.textContent !== txtTodosTemas) o.textContent = txtTodosTemas; };
      aplicar();
      new MutationObserver(aplicar).observe(selTema, { childList: true });
    }

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar registro');

    let paises = null;
    if (window.CGT_LISTAS && typeof window.CGT_LISTAS.paises === 'function') {
      Promise.resolve(window.CGT_LISTAS.paises()).then((l) => { paises = Array.isArray(l) ? l : null; atualizar(); }).catch(() => {});
    }
    function leituraPais(nome) {
      if (!nome || !paises) return '';
      const k = semAcento(nome);
      const p = paises.filter((x) => semAcento(x.nome) === k || semAcento(x.nome_en) === k)[0];
      if (!p) return '';
      const reg = REGIOES[String(p.regiao || '').toUpperCase()] || '';
      return [reg, p.brics ? 'BRICS' : tr('fora do BRICS')].filter(Boolean).join(' · ');
    }

    const refs = {
      tipo_registro: selTipo,
      titulo: inpTitulo,
      instituicao_id: selIes,
      pais: selPais,
      data_evento: inpData,
    };

    function atualizar() {
      const ehEvento = !selTipo || !selTipo.value || selTipo.value === 'evento_exterior';
      if (lPub) lPub.hidden = !ehEvento;

      if (dicaPpg) {
        const p = lerPpg(selPpg);
        dicaPpg.textContent = p ? [p.ies, p.nota ? tr('nota %{nota}', { nota: p.nota }) : ''].filter(Boolean).join(' · ') : '';
        dicaPpg.hidden = !dicaPpg.textContent;
      }
      if (dicaPais) {
        dicaPais.textContent = leituraPais(selPais && selPais.value);
        dicaPais.hidden = !dicaPais.textContent;
      }
      if (dicaAno) {
        const ano = anoDe(inpData && inpData.value);
        dicaAno.textContent = ano ? tr('Entra em %{ano}.', { ano }) : '';
        dicaAno.hidden = !dicaAno.textContent;
      }

      const faltam = OBRIGATORIOS
        .filter(([campo]) => !String((refs[campo] && refs[campo].value) || '').trim())
        .map(([, rotulo]) => rotulo);
      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    [selPpg, selPais, selIes].forEach((sel) => {
      if (sel && sel.tagName === 'SELECT') new MutationObserver(() => setTimeout(atualizar, 0)).observe(sel, { childList: true });
    });
    atualizar();
  }

  window.CGT_VISIBILIDADE_A4 = { ajustar, derivar };
})();

(function () {
  'use strict';

  const { campoDe, anoDe, dica } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const OPCIONAIS = ['observacoes', 'tema_id'];

  const OBRIGATORIOS = [
    ['ies', tr('instituição')],
    ['ppg', tr('programa')],
    ['nota', tr('nota CAPES')],
    ['situacao_pagina', tr('situação')],
    ['idiomas', tr('idiomas')],
    ['link', tr('link da página')],
    ['traducao_verificada_em', tr('data da verificação')],
  ];




  function derivar(dados) {
    const out = {};
    const ano = anoDe(dados.traducao_verificada_em);
    if (ano) out.ano = ano;
    const temIdioma = Array.isArray(dados.idiomas) ? dados.idiomas.length > 0 : Boolean(dados.idiomas);
    out.traduzido = Boolean(dados.link || temIdioma);
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('comunicacao-ppgs-a4')) return;
    opts = opts || {};
    form.classList.add('comunicacao-ppgs-a4', 'a4-familias');

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Página de PPG em língua estrangeira');
    form.insertBefore(h1, form.firstChild);
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('select, input:not([type="hidden"]):not(.fc-data-picker), textarea');
    const segmentar = (l) => {
      const sel = l && l.querySelector('select');
      if (sel && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
      return sel;
    };

    // 1. O programa
    const f1 = fam();
    const p1 = par('a4f-par--vinculo');
    const selIes = controle(mover(p1, 'ies'));
    const selPpg = controle(mover(p1, 'ppg'));
    f1.appendChild(p1);
    const lNota = mover(f1, 'nota');
    const selNota = segmentar(lNota);
    if (lNota) dica(lNota, tr('Preenchida pelo programa quando cadastrado na rede.'));

    // 2. Situação e idiomas
    const f2 = fam();
    const selSit = segmentar(mover(f2, 'situacao_pagina'));
    if (selSit && !selSit.value && !opts.id) {
      selSit.value = 'ativa';
      selSit.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const lIdiomas = mover(f2, 'idiomas');
    const outroWrap = form.querySelector('.fc-idioma-outro-wrap');
    const subOutro = document.createElement('div');
    subOutro.className = 'a4f-sub';
    subOutro.hidden = true;
    if (outroWrap) {
      outroWrap.style.display = '';
      const lOutro = document.createElement('label');
      lOutro.className = 'a4f-nome';
      const rotOutro = document.createElement('span');
      rotOutro.className = 'fc-rot';
      rotOutro.textContent = tr('Quais idiomas');
      lOutro.appendChild(rotOutro);
      lOutro.appendChild(outroWrap);
      subOutro.appendChild(lOutro);
      f2.appendChild(subOutro);
    }

    // 3. Endereço e verificação
    const f3 = fam();
    const p3 = par('a4f-par--quando');
    const inpLink = controle(mover(p3, 'link'));
    const lData = mover(p3, 'traducao_verificada_em');
    f3.appendChild(p3);
    const inpData = controle(lData);
    const dicaAno = lData ? dica(lData, '') : null;

    // 4. Conteúdos e tema
    const f4 = fam();
    mover(f4, 'observacoes');
    mover(f4, 'tema_id');
    Array.from(grade.children).forEach((resto) => { if (!resto.classList.contains('fc-secao-titulo')) f4.appendChild(resto); });

    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3, f4].forEach((f) => grade.appendChild(f));

    OPCIONAIS.forEach((n) => { const l = campoDe(form, n); if (l) l.classList.add('a4f-opcional'); });

    const selTema = form.elements.tema_id;
    if (selTema && selTema.tagName === 'SELECT') {
      const aplicar = () => {
        const o = selTema.options[0];
        const todos = tr('Todos os temas');
        if (o && !o.value && o.textContent !== todos) o.textContent = todos;
      };
      aplicar();
      new MutationObserver(aplicar).observe(selTema, { childList: true });
    }

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar página');

    const chkOutro = lIdiomas && lIdiomas.querySelector('input[type="checkbox"][value="Outro(s)"]');
    function temIdiomasMarcados() {
      return Boolean(lIdiomas && lIdiomas.querySelector('input[type="checkbox"]:checked'));
    }

    function atualizar() {
      if (outroWrap) {
        const ativo = Boolean(chkOutro && chkOutro.checked);
        subOutro.hidden = !ativo;
        outroWrap.style.display = '';
      }
      if (dicaAno) {
        const ano = anoDe(inpData && inpData.value);
        dicaAno.textContent = ano ? tr('Entra em %{ano}.', { ano: ano }) : '';
        dicaAno.hidden = !dicaAno.textContent;
      }

      const faltam = OBRIGATORIOS.filter(([campo]) => {
        if (campo === 'idiomas') return !temIdiomasMarcados();
        const el = campo === 'ies' ? selIes
          : (campo === 'ppg' ? selPpg
            : (campo === 'nota' ? selNota
              : (campo === 'situacao_pagina' ? selSit
                : (campo === 'link' ? inpLink : inpData))));
        return !String((el && el.value) || '').trim();
      }).map(([, rotulo]) => rotulo);

      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    [selIes, selPpg].forEach((sel) => {
      if (sel && sel.tagName === 'SELECT') new MutationObserver(() => setTimeout(atualizar, 0)).observe(sel, { childList: true });
    });
    atualizar();
  }

  window.CGT_COMUNICACAO_PPGS_A4 = { ajustar, derivar };
})();

(function () {
  'use strict';

  const { campoDe, lerPpg, dica } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const IDIOMAS_PADRAO = [
    'Inglês',
    'Espanhol',
    'Francês',
    'Alemão',
    'Italiano',
    'Português (PLE)',
    'Libras',
  ];

  const OPCIONAIS = ['tema_id', 'arquivo_id'];

  const OBRIGATORIOS = [
    ['nome', tr('nome da disciplina')],
    ['instituicao_id', tr('instituição')],
    ['ppg_id', tr('programa')],
    ['idioma', tr('idioma')],
    ['idioma__outro', tr('qual idioma')],
    ['ano_letivo', tr('ano letivo')],
    ['semestre', tr('semestre')],
    ['matriculados', tr('matriculados')],
  ];

  let formAtual = null;



  // "Letras e Linguística (52001016004P2) — UFG · Nota 6" → { ies: 'UFG', nota: '6' }

  function derivar(dados) {
    const out = {};
    if (dados.idioma === 'Outro') {
      const inp = formAtual && formAtual.querySelector('input[data-a4f-nome="idioma"]');
      const txt = (inp ? inp.value : dados.idioma_outro || '').trim();
      if (txt) out.idioma = txt;
    }
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('disciplina-a4')) return;
    opts = opts || {};
    formAtual = form;
    form.classList.add('disciplina-a4', 'a4-familias');

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Disciplina em língua estrangeira');
    form.insertBefore(h1, form.firstChild);
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('select, input:not([type="hidden"]):not(.fc-data-picker), textarea');
    const segmentar = (l) => {
      const sel = l && l.querySelector('select');
      if (sel && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
      return sel;
    };

    // 1. A disciplina e o programa
    const f1 = fam();
    const inpNome = controle(mover(f1, 'nome'));
    const p1 = par('a4f-par--vinculo');
    const selIes = controle(mover(p1, 'instituicao_id'));
    const lPpg = mover(p1, 'ppg_id');
    f1.appendChild(p1);
    const selPpg = controle(lPpg);
    const dicaPpg = lPpg ? dica(lPpg, '') : null;

    // 2. Idioma e oferta
    const f2 = fam();
    const lIdiomaOutroExistente = campoDe(form, 'idioma_outro');
    if (lIdiomaOutroExistente) lIdiomaOutroExistente.remove();
    const lIdioma = mover(f2, 'idioma');
    if (lIdioma) lIdioma.classList.add('a4f-campo-medio');
    const selIdioma = controle(lIdioma);
    const subOutro = document.createElement('div');
    subOutro.className = 'a4f-sub';
    subOutro.hidden = true;
    const lOutro = document.createElement('label');
    lOutro.className = 'a4f-nome a4f-campo-medio';
    lOutro.dataset.campo = 'idioma__outro';
    const rotOutro = document.createElement('span');
    rotOutro.className = 'fc-rot';
    rotOutro.textContent = tr('Qual idioma');
    const inpOutro = document.createElement('input');
    inpOutro.type = 'text';
    inpOutro.autocomplete = 'off';
    inpOutro.maxLength = 64;
    inpOutro.placeholder = tr('Ex.: Japonês, Mandarim');
    lOutro.appendChild(rotOutro);
    lOutro.appendChild(inpOutro);
    inpOutro.dataset.a4fNome = 'idioma';
    if (opts.valores && opts.valores.idioma_outro) inpOutro.value = String(opts.valores.idioma_outro);
    subOutro.appendChild(lOutro);
    f2.appendChild(subOutro);

    const p2 = par('a4f-par--oferta');
    const inpAno = controle(mover(p2, 'ano_letivo'));
    const selSem = segmentar(mover(p2, 'semestre'));
    const inpMat = controle(mover(p2, 'matriculados'));
    f2.appendChild(p2);

    // 3. Tema e ementa
    const f3 = fam();
    const p3 = par('a4f-par--doc');
    mover(p3, 'tema_id');
    mover(p3, 'arquivo_id');
    f3.appendChild(p3);
    Array.from(grade.children).forEach((resto) => { if (!resto.classList.contains('fc-secao-titulo')) f3.appendChild(resto); });

    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3].forEach((f) => grade.appendChild(f));

    OPCIONAIS.forEach((n) => { const l = campoDe(form, n); if (l) l.classList.add('a4f-opcional'); });

    const selTema = form.elements.tema_id;
    if (selTema && selTema.tagName === 'SELECT') {
      const aplicar = () => {
        const o = selTema.options[0];
        const todos = tr('Todos os temas');
        if (o && !o.value && o.textContent !== todos) o.textContent = todos;
      };
      aplicar();
      new MutationObserver(aplicar).observe(selTema, { childList: true });
    }

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar disciplina');

    const refs = {
      nome: inpNome,
      instituicao_id: selIes,
      ppg_id: selPpg,
      idioma: selIdioma,
      idioma__outro: inpOutro,
      ano_letivo: inpAno,
      semestre: selSem,
      matriculados: inpMat,
    };

    function atualizar() {
      const ehOutro = Boolean(selIdioma && selIdioma.value === 'Outro');
      subOutro.hidden = !ehOutro;
      inpOutro.required = ehOutro;

      if (dicaPpg) {
        const p = lerPpg(selPpg);
        dicaPpg.textContent = p ? [p.ies, p.nota ? tr('nota %{nota}', { nota: p.nota }) : ''].filter(Boolean).join(' · ') : '';
        dicaPpg.hidden = !dicaPpg.textContent;
      }

      const faltam = OBRIGATORIOS.filter(([campo]) => {
        if (campo === 'idioma__outro' && !ehOutro) return false;
        const el = refs[campo];
        const v = el ? el.value : '';
        return v === undefined || v === null || !String(v).trim();
      }).map(([, rotulo]) => rotulo);

      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    [selIes, selPpg].forEach((sel) => {
      if (sel && sel.tagName === 'SELECT') new MutationObserver(() => setTimeout(atualizar, 0)).observe(sel, { childList: true });
    });
    atualizar();
  }

  window.CGT_DISCIPLINA_A4 = { ajustar, derivar, IDIOMAS_PADRAO };
})();

(function () {
  'use strict';

  const { campoDe, anoDe, lerPpg, inteiroNaoNegativo, dica } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const OPCIONAIS = ['ppg_id', 'docentes', 'discentes', 'tecnicos', 'tema_id', 'arquivo_id'];

  const OBRIGATORIOS = [
    ['nome', tr('nome')],
    ['tipo', tr('tipo')],
    ['instituicao_id', tr('instituição')],
    ['data_inicio', tr('data de início')],
  ];

  const DICA_TIPO = {
    PLE_PLA_ESTRANGEIROS: tr('Conta em diversificação curricular (Dimensão 3).'),
    REFORMA_MATRIZ_CURRICULAR: tr('Conta em diversificação curricular (Dimensão 3).'),
    COIL_MODULO_INTERNACIONAL: tr('Conta em diversificação curricular (Dimensão 3).'),
    LINGUA_ESTRANGEIRA: tr('Conta em capacitação linguística e intercultural (Dimensão 4).'),
    INTERCULTURALIDADE: tr('Conta em capacitação linguística e intercultural (Dimensão 4).'),
    GESTAO_RI: tr('Conta em capacitação linguística e intercultural (Dimensão 4).'),
  };




  // "Letras e Linguística (52001016004P2) — UFG · Nota 6" → { ies: 'UFG', nota: '6' }


  function derivar(dados) {
    const out = {
      docentes: inteiroNaoNegativo(dados && dados.docentes),
      discentes: inteiroNaoNegativo(dados && dados.discentes),
      tecnicos: inteiroNaoNegativo(dados && dados.tecnicos),
    };
    const ano = anoDe(dados && dados.data_inicio);
    if (ano) out.ano = ano;
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('curso-a4')) return;
    opts = opts || {};
    form.classList.add('curso-a4', 'a4-familias');

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Curso ou iniciativa formativa');
    form.insertBefore(h1, form.firstChild);
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('select, input:not([type="hidden"]):not(.fc-data-picker), textarea');

    // 1. A iniciativa
    const f1 = fam();
    const inpNome = controle(mover(f1, 'nome'));
    const lTipo = mover(f1, 'tipo');
    const selTipo = controle(lTipo);
    const dicaTipo = lTipo ? dica(lTipo, '') : null;

    const p1 = par('a4f-par--vinculo');
    const selIes = controle(mover(p1, 'instituicao_id'));
    const lPpg = mover(p1, 'ppg_id');
    f1.appendChild(p1);
    const selPpg = controle(lPpg);
    const dicaPpg = lPpg ? dica(lPpg, '') : null;

    const lData = mover(f1, 'data_inicio');
    if (lData) lData.classList.add('a4f-campo-curto');
    const inpData = controle(lData);
    const dicaAno = lData ? dica(lData, '') : null;

    // 2. Público participante (três números lado a lado)
    const f2 = fam();
    const grupoPart = document.createElement('div');
    grupoPart.className = 'a4f-grupo a4f-opcional';
    const rotPart = document.createElement('span');
    rotPart.className = 'a4f-grupo-rot';
    rotPart.textContent = tr('Público participante');
    grupoPart.appendChild(rotPart);
    const num3 = document.createElement('div');
    num3.className = 'a4f-num3';
    const inpDoc = controle(mover(num3, 'docentes'));
    const inpDisc = controle(mover(num3, 'discentes'));
    const inpTec = controle(mover(num3, 'tecnicos'));
    grupoPart.appendChild(num3);
    const dicaPart = dica(grupoPart, '');
    f2.appendChild(grupoPart);

    // 3. Tema e comprovante
    const f3 = fam();
    const p3 = par('a4f-par--doc');
    mover(p3, 'tema_id');
    mover(p3, 'arquivo_id');
    f3.appendChild(p3);
    Array.from(grade.children).forEach((resto) => {
      if (!resto.classList.contains('fc-secao-titulo')) f3.appendChild(resto);
    });

    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3].forEach((f) => grade.appendChild(f));

    OPCIONAIS.forEach((n) => { const l = campoDe(form, n); if (l) l.classList.add('a4f-opcional'); });

    const selTema = form.elements.tema_id;
    if (selTema && selTema.tagName === 'SELECT') {
      const aplicar = () => {
        const o = selTema.options[0];
        const todos = tr('Todos os temas');
        if (o && !o.value && o.textContent !== todos) o.textContent = todos;
      };
      aplicar();
      new MutationObserver(aplicar).observe(selTema, { childList: true });
    }

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar iniciativa');

    const refs = {
      nome: inpNome,
      tipo: selTipo,
      instituicao_id: selIes,
      data_inicio: inpData,
    };

    function atualizar() {
      if (dicaTipo) {
        const txt = selTipo && selTipo.value ? (DICA_TIPO[selTipo.value] || '') : '';
        dicaTipo.textContent = txt;
        dicaTipo.hidden = !txt;
      }
      if (dicaPpg) {
        const p = lerPpg(selPpg);
        dicaPpg.textContent = p ? [p.ies, p.nota ? tr('nota %{nota}', { nota: p.nota }) : ''].filter(Boolean).join(' · ') : '';
        dicaPpg.hidden = !dicaPpg.textContent;
      }
      if (dicaAno) {
        const ano = anoDe(inpData && inpData.value);
        let msg = '';
        if (ano) {
          if (ano >= 2026) msg = tr('Entra em %{ano} · vigência do edital.', { ano: ano });
          else if (ano >= 2017 && ano <= 2024) msg = tr('Entra em %{ano} · período histórico (2017–2024).', { ano: ano });
          else msg = tr('Entra em %{ano}.', { ano: ano });
        }
        dicaAno.textContent = msg;
        dicaAno.hidden = !msg;
      }
      if (dicaPart) {
        const total = inteiroNaoNegativo(inpDoc && inpDoc.value)
          + inteiroNaoNegativo(inpDisc && inpDisc.value)
          + inteiroNaoNegativo(inpTec && inpTec.value);
        const totalFmt = total.toLocaleString(document.documentElement.lang || 'pt-BR');
        dicaPart.textContent = total > 0
          ? (total === 1 ? tr('Total: %{total} participante.', { total: totalFmt }) : tr('Total: %{total} participantes.', { total: totalFmt }))
          : '';
        dicaPart.hidden = !dicaPart.textContent;
      }

      const faltam = OBRIGATORIOS
        .filter(([campo]) => !String((refs[campo] && refs[campo].value) || '').trim())
        .map(([, rotulo]) => rotulo);
      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    [selIes, selPpg].forEach((sel) => {
      if (sel && sel.tagName === 'SELECT') new MutationObserver(() => setTimeout(atualizar, 0)).observe(sel, { childList: true });
    });
    atualizar();
  }

  window.CGT_CURSO_A4 = { ajustar, derivar };
})();

(function () {
  'use strict';

  const { campoDe, anoDe, inteiroNaoNegativo, dica } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const OPCIONAIS = ['publico_estimado', 'publico_internacional', 'tema_id', 'arquivo_id'];

  const OBRIGATORIOS = [
    ['titulo', tr('título')],
    ['tipo_evento', tr('tipo')],
    ['instituicao_id', tr('instituição')],
    ['data_realizacao', tr('data')],
    ['descricao', tr('descrição')],
  ];





  function derivar(dados) {
    const out = {
      publico_estimado: inteiroNaoNegativo(dados && dados.publico_estimado),
      publico_internacional: inteiroNaoNegativo(dados && dados.publico_internacional),
      is_seminario_anual_rede: Boolean(
        dados && (
          dados.is_seminario_anual_rede === true
          || dados.is_seminario_anual_rede === 'sim'
          || dados.is_seminario_anual_rede === 'true'
        )
      ),
    };
    const ano = anoDe(dados && dados.data_realizacao);
    if (ano) out.ano = ano;
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('evento-a4')) return;
    opts = opts || {};
    form.classList.add('evento-a4', 'a4-familias');

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Evento internacional no campus');
    form.insertBefore(h1, form.firstChild);
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('select, input:not([type="hidden"]):not(.fc-data-picker), textarea');
    const segmentar = (l) => {
      const sel = l && l.querySelector('select');
      if (sel && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
      return sel;
    };

    // 1. O evento
    const f1 = fam();
    const inpTitulo = controle(mover(f1, 'titulo'));
    const selTipo = segmentar(mover(f1, 'tipo_evento'));

    const p1 = par('a4f-par--quando');
    const selIes = controle(mover(p1, 'instituicao_id'));
    const lData = mover(p1, 'data_realizacao');
    f1.appendChild(p1);
    const inpData = controle(lData);
    const dicaAno = lData ? dica(lData, '') : null;

    mover(f1, 'is_seminario_anual_rede');

    // 2. Público e atividades
    const f2 = fam();
    const p2 = par('a4f-par--vinculo');
    const lPubEst = mover(p2, 'publico_estimado');
    const lPubInt = mover(p2, 'publico_internacional');
    f2.appendChild(p2);
    const inpPubEst = controle(lPubEst);
    const inpPubInt = controle(lPubInt);

    const dicaPublico = document.createElement('small');
    dicaPublico.className = 'a4f-dica a4f-dica--par';
    dicaPublico.hidden = true;
    const erroPublico = document.createElement('span');
    erroPublico.className = 'a4f-erro';
    erroPublico.setAttribute('role', 'alert');
    erroPublico.hidden = true;
    p2.insertAdjacentElement('afterend', dicaPublico);
    dicaPublico.insertAdjacentElement('afterend', erroPublico);

    const lDesc = mover(f2, 'descricao');
    const inpDesc = controle(lDesc);
    const dicaDesc = lDesc ? dica(lDesc, '') : null;

    // 3. Tema e comprovante
    const f3 = fam();
    const p3 = par('a4f-par--doc');
    mover(p3, 'tema_id');
    mover(p3, 'arquivo_id');
    f3.appendChild(p3);
    Array.from(grade.children).forEach((resto) => {
      if (!resto.classList.contains('fc-secao-titulo')) f3.appendChild(resto);
    });

    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3].forEach((f) => grade.appendChild(f));

    OPCIONAIS.forEach((n) => { const l = campoDe(form, n); if (l) l.classList.add('a4f-opcional'); });

    const selTema = form.elements.tema_id;
    if (selTema && selTema.tagName === 'SELECT') {
      const aplicar = () => {
        const o = selTema.options[0];
        const todos = tr('Todos os temas');
        if (o && !o.value && o.textContent !== todos) o.textContent = todos;
      };
      aplicar();
      new MutationObserver(aplicar).observe(selTema, { childList: true });
    }

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar evento');

    const refs = {
      titulo: inpTitulo,
      tipo_evento: selTipo,
      instituicao_id: selIes,
      data_realizacao: inpData,
      descricao: inpDesc,
    };

    function atualizar() {
      if (dicaAno) {
        const ano = anoDe(inpData && inpData.value);
        let msg = '';
        if (ano) {
          if (ano >= 2026) msg = tr('Entra em %{ano} · vigência do edital.', { ano: ano });
          else if (ano >= 2017 && ano <= 2024) msg = tr('Entra em %{ano} · período histórico (2017–2024).', { ano: ano });
          else msg = tr('Entra em %{ano}.', { ano: ano });
        }
        dicaAno.textContent = msg;
        dicaAno.hidden = !msg;
      }

      const tot = inteiroNaoNegativo(inpPubEst && inpPubEst.value);
      const intl = inteiroNaoNegativo(inpPubInt && inpPubInt.value);
      const excede = tot > 0 && intl > tot;
      if (lPubInt) lPubInt.classList.toggle('a4f-invalido', excede);
      erroPublico.hidden = !excede;
      erroPublico.textContent = excede
        ? tr('O público internacional (%{intl}) não pode ser maior que o total (%{tot}).', { intl: intl, tot: tot })
        : '';
      if (!excede && tot > 0 && inpPubInt && inpPubInt.value !== '') {
        const pct = Math.round((intl / tot) * 100);
        dicaPublico.textContent = tr('%{pct}% de público internacional.', { pct: pct });
        dicaPublico.hidden = false;
      } else {
        dicaPublico.textContent = '';
        dicaPublico.hidden = true;
      }

      const descTxt = String((inpDesc && inpDesc.value) || '').trim();
      const descCurta = descTxt.length > 0 && descTxt.length < 5;
      if (dicaDesc) {
        dicaDesc.textContent = descCurta ? tr('Mínimo de 5 caracteres (%{len}/5).', { len: descTxt.length }) : '';
        dicaDesc.hidden = !dicaDesc.textContent;
      }

      const faltam = OBRIGATORIOS
        .filter(([campo]) => !String((refs[campo] && refs[campo].value) || '').trim())
        .map(([, rotulo]) => rotulo);
      if (descCurta && !faltam.includes(tr('descrição'))) faltam.push(tr('descrição (mín. 5 caracteres)'));
      if (excede) faltam.push(tr('público'));

      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    if (selIes && selIes.tagName === 'SELECT') {
      new MutationObserver(() => setTimeout(atualizar, 0)).observe(selIes, { childList: true });
    }
    atualizar();
  }

  window.CGT_EVENTO_A4 = { ajustar, derivar };
})();

(function () {
  'use strict';

  const { campoDe, semAcento, isoDe, anoDe, lerPpg, dica } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const OPCIONAIS = ['identificador', 'ppg_id', 'data_fim', 'observacao', 'tema_id', 'arquivo_id'];






  // "Letras e Linguística (52001016004P2) — UFG · Nota 6" → { ies: 'UFG', nota: '6' }

  function derivar(dados) {
    const out = {};
    const ano = anoDe(dados && dados.data_inicio);
    if (ano) out.ano = ano;
    const ehMob = Boolean(
      dados && (
        dados.tipo_vinculo === 'mobilidade_formal'
        || dados.is_mobilidade_formal === true
        || dados.is_mobilidade_formal === 'sim'
        || dados.is_mobilidade_formal === 'true'
      )
    );
    out.is_mobilidade_formal = ehMob;
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('presenca-a4')) return;
    opts = opts || {};
    form.classList.add('presenca-a4', 'a4-familias');

    const REGIOES = {
      AFRICA: tr('África'),
      AMERICA_NORTE: tr('América do Norte'),
      AMERICA_LATINA_CARIBE: tr('América Latina e Caribe'),
      AMERICA_SUL: tr('América Latina e Caribe'),
      ASIA: tr('Ásia'),
      EUROPA: tr('Europa'),
      OCEANIA: tr('Oceania'),
    };

    const OBRIGATORIOS = [
      ['nome', tr('nome')],
      ['pais_origem', tr('país de origem')],
      ['categoria', tr('categoria')],
      ['instituicao_id', tr('instituição')],
      ['tipo_vinculo', tr('tipo de vínculo')],
      ['data_inicio', tr('data de início')],
    ];

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Estrangeiro presente na instituição');
    form.insertBefore(h1, form.firstChild);
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('select, input:not([type="hidden"]):not(.fc-data-picker), textarea');
    const segmentar = (l) => {
      const sel = l && l.querySelector('select');
      if (sel && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
      return sel;
    };

    // 1. A pessoa
    const f1 = fam();
    const inpNome = controle(mover(f1, 'nome'));
    const p1 = par('a4f-par--vinculo');
    const lPais = mover(p1, 'pais_origem');
    const lIdent = mover(p1, 'identificador');
    f1.appendChild(p1);
    const selPais = controle(lPais);
    const dicaPais = lPais ? dica(lPais, '') : null;
    if (lIdent) dica(lIdent, tr('Para distinguir pessoas únicas sem expor dados sensíveis.'));
    const selCat = segmentar(mover(f1, 'categoria'));

    // 2. Vínculo e permanência
    const f2 = fam();
    const p2a = par('a4f-par--vinculo');
    const selIes = controle(mover(p2a, 'instituicao_id'));
    const lPpg = mover(p2a, 'ppg_id');
    f2.appendChild(p2a);
    const selPpg = controle(lPpg);
    const dicaPpg = lPpg ? dica(lPpg, '') : null;

    const lVinc = mover(f2, 'tipo_vinculo');
    if (lVinc) lVinc.classList.add('a4f-campo-medio');
    const selVinc = controle(lVinc);

    const wMob = mover(f2, 'is_mobilidade_formal');
    const chkMob = wMob ? wMob.querySelector('input[type="checkbox"]') : null;
    const avisoMob = document.createElement('div');
    avisoMob.className = 'a4f-aviso';
    avisoMob.hidden = true;
    avisoMob.innerHTML = tr('<strong>Excluído da contagem da Dimensão 4.</strong> Vínculos de mobilidade formal são computados na Dimensão 5 para evitar dupla contagem.');
    if (wMob) wMob.insertAdjacentElement('afterend', avisoMob);

    const p2b = par('a4f-par--vigencia');
    const lIni = mover(p2b, 'data_inicio');
    const lFim = mover(p2b, 'data_fim');
    f2.appendChild(p2b);
    const inpIni = controle(lIni);
    const inpFim = controle(lFim);
    const dicaIni = lIni ? dica(lIni, '') : null;
    if (lFim) dica(lFim, tr('Em branco se em andamento.'));

    const erroFim = document.createElement('span');
    erroFim.className = 'a4f-erro';
    erroFim.setAttribute('role', 'alert');
    erroFim.hidden = true;
    p2b.insertAdjacentElement('afterend', erroFim);

    // 3. Observações, tema e comprovante
    const f3 = fam();
    mover(f3, 'observacao');
    const p3 = par('a4f-par--doc');
    mover(p3, 'tema_id');
    mover(p3, 'arquivo_id');
    f3.appendChild(p3);
    Array.from(grade.children).forEach((resto) => {
      if (!resto.classList.contains('fc-secao-titulo')) f3.appendChild(resto);
    });

    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3].forEach((f) => grade.appendChild(f));

    OPCIONAIS.forEach((n) => { const l = campoDe(form, n); if (l) l.classList.add('a4f-opcional'); });

    const selTema = form.elements.tema_id;
    const txtTodosTemas = tr('Todos os temas');
    if (selTema && selTema.tagName === 'SELECT') {
      const aplicar = () => {
        const o = selTema.options[0];
        if (o && !o.value && o.textContent !== txtTodosTemas) o.textContent = txtTodosTemas;
      };
      aplicar();
      new MutationObserver(aplicar).observe(selTema, { childList: true });
    }

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar presença');

    let paises = null;
    if (window.CGT_LISTAS && typeof window.CGT_LISTAS.paises === 'function') {
      Promise.resolve(window.CGT_LISTAS.paises()).then((l) => {
        paises = Array.isArray(l) ? l : null;
        atualizar();
      }).catch(() => {});
    }
    function leituraPais(nome) {
      if (!nome || !paises) return '';
      const k = semAcento(nome);
      const p = paises.filter((x) => semAcento(x.nome) === k || semAcento(x.nome_en) === k)[0];
      if (!p) return '';
      const reg = REGIOES[String(p.regiao || '').toUpperCase()] || '';
      return [reg, p.brics ? 'BRICS' : tr('fora do BRICS')].filter(Boolean).join(' · ');
    }

    if (selVinc && chkMob) {
      selVinc.addEventListener('change', () => {
        if (selVinc.value === 'mobilidade_formal' && !chkMob.checked) {
          chkMob.checked = true;
        }
      });
    }

    const refs = {
      nome: inpNome,
      pais_origem: selPais,
      categoria: selCat,
      instituicao_id: selIes,
      tipo_vinculo: selVinc,
      data_inicio: inpIni,
    };

    function atualizar() {
      if (dicaPais) {
        dicaPais.textContent = leituraPais(selPais && selPais.value);
        dicaPais.hidden = !dicaPais.textContent;
      }
      if (dicaPpg) {
        const p = lerPpg(selPpg);
        dicaPpg.textContent = p ? [p.ies, p.nota ? tr('nota %{nota}', { nota: p.nota }) : ''].filter(Boolean).join(' · ') : '';
        dicaPpg.hidden = !dicaPpg.textContent;
      }

      const ehMob = (selVinc && selVinc.value === 'mobilidade_formal') || (chkMob && chkMob.checked);
      if (chkMob && selVinc && selVinc.value === 'mobilidade_formal') chkMob.checked = true;
      avisoMob.hidden = !ehMob;

      const isoIni = isoDe(inpIni && inpIni.value);
      const isoFim = isoDe(inpFim && inpFim.value);
      const invertido = !!(isoIni && isoFim && isoFim < isoIni);
      if (lFim) lFim.classList.toggle('a4f-invalido', invertido);
      erroFim.hidden = !invertido;
      erroFim.textContent = invertido ? tr('O término não pode ser anterior ao início.') : '';

      if (dicaIni) {
        const ano = anoDe(inpIni && inpIni.value);
        let msg = '';
        if (ano) {
          if (ano >= 2026) msg = tr('Entra em %{ano} · vigência do edital.', { ano });
          else if (ano >= 2017 && ano <= 2024) msg = tr('Entra em %{ano} · período histórico (2017–2024).', { ano });
          else msg = tr('Entra em %{ano}.', { ano });
        }
        dicaIni.textContent = msg;
        dicaIni.hidden = !msg;
      }

      const faltam = OBRIGATORIOS
        .filter(([campo]) => !String((refs[campo] && refs[campo].value) || '').trim())
        .map(([, rotulo]) => rotulo);
      if (invertido) faltam.push(tr('datas válidas'));

      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    [selPais, selIes, selPpg].forEach((sel) => {
      if (sel && sel.tagName === 'SELECT') new MutationObserver(() => setTimeout(atualizar, 0)).observe(sel, { childList: true });
    });
    atualizar();
  }

  window.CGT_PRESENCA_A4 = { ajustar, derivar };
})();

(function () {
  'use strict';

  const { campoDe, isoDe, anoDe, dica } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const EIXO_DESC = {
    ALJ: tr('Alojamento ou moradia para estudantes e pesquisadores estrangeiros.'),
    AUX: tr('Apoio financeiro, bolsas complementares ou auxílio material.'),
    PSI: tr('Apoio psicossocial, integração e acompanhamento na instituição.'),
    PLE: tr('Ensino de Português como Língua Estrangeira / Adicional.'),
    VAM: tr('Visitas técnicas, recepção e orientação migratória / regularização.'),
  };

  const EIXO_CURTO = {
    ALJ: tr('Moradia'),
    AUX: tr('Auxílio'),
    PSI: tr('Psicossocial'),
    PLE: tr('Português'),
    VAM: tr('Migração'),
    'Moradia (ALJ)': tr('Moradia'),
    'Auxílio (AUX)': tr('Auxílio'),
    'Psicossocial (PSI)': tr('Psicossocial'),
    'Português (PLE)': tr('Português'),
    'Migração (VAM)': tr('Migração'),
  };

  const OPCIONAIS = [
    'data_fim',
    'periodicidade',
    'atendidos',
    'equipe_responsavel',
    'paises_representados',
    'descricao',
    'tema_id',
    'arquivo_id',
  ];

  const OBRIGATORIOS = [
    ['titulo', tr('título')],
    ['tipo', tr('eixo')],
    ['instituicao_id', tr('instituição')],
    ['data_inicio', tr('data de início')],
  ];





  function derivar(dados) {
    const out = {};
    const ano = anoDe(dados && dados.data_inicio);
    if (ano) out.ano = ano;
    if (dados && dados.instituicao_id) out.ies = dados.instituicao_id;
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('acolhimento-a4')) return;
    opts = opts || {};
    form.classList.add('acolhimento-a4', 'a4-familias');

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Ação de acolhimento');
    form.insertBefore(h1, form.firstChild);
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('select, input:not([type="hidden"]):not(.fc-data-picker), textarea');
    const segmentar = (l) => {
      const sel = l && l.querySelector('select');
      if (sel && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
      return sel;
    };

    // 1. A ação
    const f1 = fam();
    const inpTitulo = controle(mover(f1, 'titulo'));
    const lTipo = mover(f1, 'tipo');
    const selTipoRaw = lTipo && lTipo.querySelector('select');
    if (selTipoRaw) {
      Array.from(selTipoRaw.options).forEach((o) => {
        const curto = EIXO_CURTO[o.value] || EIXO_CURTO[o.textContent];
        if (curto) o.textContent = curto;
      });
    }
    const selTipo = segmentar(lTipo);
    const dicaEixo = lTipo ? dica(lTipo, '') : null;

    const lIes = mover(f1, 'instituicao_id');
    if (lIes) lIes.classList.add('a4f-campo-medio');
    const selIes = controle(lIes);

    // 2. Funcionamento e alcance
    const f2 = fam();
    const p2a = par('a4f-par--vigencia');
    const lIni = mover(p2a, 'data_inicio');
    const lFim = mover(p2a, 'data_fim');
    f2.appendChild(p2a);
    const inpIni = controle(lIni);
    const inpFim = controle(lFim);
    const dicaIni = lIni ? dica(lIni, '') : null;
    if (lFim) dica(lFim, tr('Em branco se for contínua.'));

    const erroFim = document.createElement('span');
    erroFim.className = 'a4f-erro';
    erroFim.setAttribute('role', 'alert');
    erroFim.hidden = true;
    p2a.insertAdjacentElement('afterend', erroFim);

    const p2b = par('a4f-par--vinculo');
    mover(p2b, 'periodicidade');
    const lAtend = mover(p2b, 'atendidos');
    f2.appendChild(p2b);
    if (lAtend) dica(lAtend, tr('Quantas pessoas a ação alcançou.'));

    const p2c = par('a4f-par--vinculo');
    mover(p2c, 'equipe_responsavel');
    const lPaises = mover(p2c, 'paises_representados');
    f2.appendChild(p2c);
    if (lPaises) dica(lPaises, tr('Separe por vírgula.'));

    // 3. Descrição, tema e comprovante
    const f3 = fam();
    mover(f3, 'descricao');
    const p3 = par('a4f-par--doc');
    mover(p3, 'tema_id');
    mover(p3, 'arquivo_id');
    f3.appendChild(p3);
    Array.from(grade.children).forEach((resto) => {
      if (!resto.classList.contains('fc-secao-titulo')) f3.appendChild(resto);
    });

    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3].forEach((f) => grade.appendChild(f));

    OPCIONAIS.forEach((n) => { const l = campoDe(form, n); if (l) l.classList.add('a4f-opcional'); });

    const selTema = form.elements.tema_id;
    if (selTema && selTema.tagName === 'SELECT') {
      const aplicar = () => {
        const o = selTema.options[0];
        const todos = tr('Todos os temas');
        if (o && !o.value && o.textContent !== todos) o.textContent = todos;
      };
      aplicar();
      new MutationObserver(aplicar).observe(selTema, { childList: true });
    }

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar ação');

    const refs = {
      titulo: inpTitulo,
      tipo: selTipo,
      instituicao_id: selIes,
      data_inicio: inpIni,
    };

    function atualizar() {
      if (dicaEixo) {
        const txt = selTipo && selTipo.value ? (EIXO_DESC[selTipo.value] || '') : '';
        dicaEixo.textContent = txt;
        dicaEixo.hidden = !txt;
      }

      const isoIni = isoDe(inpIni && inpIni.value);
      const isoFim = isoDe(inpFim && inpFim.value);
      const invertido = !!(isoIni && isoFim && isoFim < isoIni);
      if (lFim) lFim.classList.toggle('a4f-invalido', invertido);
      erroFim.hidden = !invertido;
      erroFim.textContent = invertido ? tr('O término não pode ser anterior ao início.') : '';

      if (dicaIni) {
        const ano = anoDe(inpIni && inpIni.value);
        let msg = '';
        if (ano) {
          if (ano >= 2026) msg = tr('Entra em %{ano} · vigência do edital.', { ano: ano });
          else if (ano >= 2017 && ano <= 2024) msg = tr('Entra em %{ano} · período histórico (2017–2024).', { ano: ano });
          else msg = tr('Entra em %{ano}.', { ano: ano });
        }
        dicaIni.textContent = msg;
        dicaIni.hidden = !msg;
      }

      const faltam = OBRIGATORIOS
        .filter(([campo]) => !String((refs[campo] && refs[campo].value) || '').trim())
        .map(([, rotulo]) => rotulo);
      if (invertido) faltam.push(tr('datas válidas'));

      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    if (selIes && selIes.tagName === 'SELECT') {
      new MutationObserver(() => setTimeout(atualizar, 0)).observe(selIes, { childList: true });
    }
    atualizar();
  }

  window.CGT_ACOLHIMENTO_A4 = { ajustar, derivar };
})();

(function () {
  'use strict';

  const { campoDe, isoDe, anoDe, dica } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const OPCIONAIS = [
    'data_publicacao',
    'data_resultado',
    'link',
    'arquivo_id',
    'meios_divulgacao',
    'prazo_recurso_dias',
    'data_limite_recurso',
    'qtd_recursos_interpostos',
    'data_resposta_recursos',
    'arquivo_decisao_recursos_id',
    'tema_id',
  ];

  const OBRIGATORIOS = [
    ['numero', tr('número do edital')],
    ['ies_emissora', tr('IES emissora')],
    ['titulo', tr('título da chamada')],
    ['tipo_fluxo', tr('sentido do fluxo')],
    ['publico_alvo', tr('modalidade')],
    ['vagas', tr('cotas / vagas')],
    ['criterios_merito', tr('critérios de mérito')],
    ['criterios_inelegibilidade', tr('critérios de inelegibilidade')],
    ['declaracao_lei_15124', tr('declaração da Lei nº 15.124/2025')],
  ];





  function derivar(dados) {
    const out = {
      declaracao_lei_15124: Boolean(
        dados && (
          dados.declaracao_lei_15124 === true
          || dados.declaracao_lei_15124 === 'sim'
          || dados.declaracao_lei_15124 === 'true'
        )
      ),
    };
    const ano = anoDe(dados && dados.data_publicacao);
    if (ano) out.ano = ano;
    if (dados && (dados.qtd_recursos_interpostos === '' || dados.qtd_recursos_interpostos == null)) {
      out.qtd_recursos_interpostos = 0;
    }
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('edital-interno-a4')) return;
    opts = opts || {};
    form.classList.add('edital-interno-a4', 'a4-familias');

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Chamada interna de mobilidade');
    form.insertBefore(h1, form.firstChild);
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('select, input:not([type="hidden"]):not(.fc-data-picker), textarea');
    const segmentar = (l) => {
      const sel = l && l.querySelector('select');
      if (sel && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
      return sel;
    };

    // 1. A chamada
    const f1 = fam();
    const p1a = par('a4f-par--vinculo');
    const inpNum = controle(mover(p1a, 'numero'));
    const selIes = controle(mover(p1a, 'ies_emissora'));
    f1.appendChild(p1a);

    const inpTitulo = controle(mover(f1, 'titulo'));
    const selFluxo = segmentar(mover(f1, 'tipo_fluxo'));

    const lMod = mover(f1, 'publico_alvo');
    const chkMod = lMod ? lMod.querySelector('.fc-check[data-campo="publico_alvo"]') : null;
    const lVagas = mover(f1, 'vagas');
    if (lVagas) lVagas.classList.add('a4f-campo-curto');
    const inpVagas = controle(lVagas);

    // 2. Cronograma e divulgação
    const f2 = fam();
    const p2a = par('a4f-par--vigencia');
    const lPub = mover(p2a, 'data_publicacao');
    const lRes = mover(p2a, 'data_resultado');
    f2.appendChild(p2a);
    const inpPub = controle(lPub);
    const inpRes = controle(lRes);
    const dicaAno = lPub ? dica(lPub, '') : null;

    const erroRes = document.createElement('span');
    erroRes.className = 'a4f-erro';
    erroRes.setAttribute('role', 'alert');
    erroRes.hidden = true;
    p2a.insertAdjacentElement('afterend', erroRes);

    const p2b = par('a4f-par--doc');
    mover(p2b, 'link');
    mover(p2b, 'arquivo_id');
    f2.appendChild(p2b);

    const lMeios = mover(f2, 'meios_divulgacao');
    if (lMeios) dica(lMeios, tr('Separe por vírgula (ex.: Portal da IES, Diário Oficial, redes sociais).'));

    // 3. Critérios e recursos (Edital 13/2025, item 16)
    const f3 = fam();
    const inpMerito = controle(mover(f3, 'criterios_merito'));
    const inpIneleg = controle(mover(f3, 'criterios_inelegibilidade'));

    const p3a = par('a4f-par--vinculo');
    mover(p3a, 'prazo_recurso_dias');
    const lLimRec = mover(p3a, 'data_limite_recurso');
    f3.appendChild(p3a);
    const inpLimRec = controle(lLimRec);

    const p3b = par('a4f-par--vinculo');
    mover(p3b, 'qtd_recursos_interpostos');
    const lRespRec = mover(p3b, 'data_resposta_recursos');
    f3.appendChild(p3b);
    const inpRespRec = controle(lRespRec);

    const erroRec = document.createElement('span');
    erroRec.className = 'a4f-erro';
    erroRec.setAttribute('role', 'alert');
    erroRec.hidden = true;
    p3b.insertAdjacentElement('afterend', erroRec);

    mover(f3, 'arquivo_decisao_recursos_id');

    const wLei = mover(f3, 'declaracao_lei_15124');
    const chkLei = wLei ? wLei.querySelector('input[type="checkbox"]') : null;
    if (wLei) {
      dica(wLei, tr('Exigência do item 16.2 do Edital 13/2025 e da Lei nº 15.124/2025.'));
    }

    // 4. Tema
    const f4 = fam();
    const lTema = mover(f4, 'tema_id');
    if (lTema) lTema.classList.add('a4f-campo-medio');
    Array.from(grade.children).forEach((resto) => {
      if (!resto.classList.contains('fc-secao-titulo')) f4.appendChild(resto);
    });

    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3, f4].forEach((f) => grade.appendChild(f));

    OPCIONAIS.forEach((n) => { const l = campoDe(form, n); if (l) l.classList.add('a4f-opcional'); });

    const selTema = form.elements.tema_id;
    if (selTema && selTema.tagName === 'SELECT') {
      const aplicar = () => {
        const o = selTema.options[0];
        const todos = tr('Todos os temas');
        if (o && !o.value && o.textContent !== todos) o.textContent = todos;
      };
      aplicar();
      new MutationObserver(aplicar).observe(selTema, { childList: true });
    }

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar chamada');

    const refs = {
      numero: inpNum,
      ies_emissora: selIes,
      titulo: inpTitulo,
      tipo_fluxo: selFluxo,
      vagas: inpVagas,
      criterios_merito: inpMerito,
      criterios_inelegibilidade: inpIneleg,
      declaracao_lei_15124: chkLei,
    };

    function atualizar() {
      const isoPub = isoDe(inpPub && inpPub.value);
      const isoRes = isoDe(inpRes && inpRes.value);
      const resInv = !!(isoPub && isoRes && isoRes < isoPub);
      if (lRes) lRes.classList.toggle('a4f-invalido', resInv);
      erroRes.hidden = !resInv;
      erroRes.textContent = resInv ? tr('O resultado não pode ser anterior à publicação.') : '';

      if (dicaAno) {
        const ano = anoDe(inpPub && inpPub.value);
        dicaAno.textContent = ano ? tr('Entra em %{ano}.', { ano: ano }) : '';
        dicaAno.hidden = !dicaAno.textContent;
      }

      const isoLim = isoDe(inpLimRec && inpLimRec.value);
      const isoResp = isoDe(inpRespRec && inpRespRec.value);
      const limInv = !!(isoPub && isoLim && isoLim < isoPub);
      const respInv = !!(isoLim && isoResp && isoResp < isoLim);
      if (lLimRec) lLimRec.classList.toggle('a4f-invalido', limInv);
      if (lRespRec) lRespRec.classList.toggle('a4f-invalido', respInv);
      erroRec.hidden = !(limInv || respInv);
      erroRec.textContent = limInv
        ? tr('O prazo limite para recurso não pode ser anterior à publicação.')
        : (respInv ? tr('A resposta aos recursos não pode ser anterior ao prazo limite.') : '');

      const faltam = OBRIGATORIOS
        .filter(([campo]) => {
          if (campo === 'publico_alvo') {
            return !(chkMod && chkMod.querySelector('input[type="checkbox"]:checked'));
          }
          const el = refs[campo];
          if (!el) return false;
          if (el.type === 'checkbox') return !el.checked;
          return !String(el.value || '').trim();
        })
        .map(([, rotulo]) => rotulo);
      if (resInv || limInv || respInv) faltam.push(tr('datas válidas'));

      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    if (selIes && selIes.tagName === 'SELECT') {
      new MutationObserver(() => setTimeout(atualizar, 0)).observe(selIes, { childList: true });
    }
    atualizar();
  }

  window.CGT_EDITAL_INTERNO_A4 = { ajustar, derivar };
})();

(function () {
  'use strict';

  const { campoDe, semAcento, isoDe, anoDe, dica } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const REGIOES = {
    AFRICA: tr('África'),
    AMERICA_NORTE: tr('América do Norte'),
    AMERICA_LATINA_CARIBE: tr('América Latina e Caribe'),
    AMERICA_SUL: tr('América Latina e Caribe'),
    ASIA: tr('Ásia'),
    EUROPA: tr('Europa'),
    OCEANIA: tr('Oceania'),
  };

  const MODALIDADES_POR_FLUXO = {
    OUT: [
      'DOUTORADO_SANDUICHE_EXTERIOR',
      'PROFESSOR_VISITANTE_SENIOR',
      'PROFESSOR_VISITANTE_JUNIOR',
      'CAPACITACAO_CURTA_DURACAO',
      'DOUTORADO_SANDUICHE',
      'PROFESSOR_VISITANTE_OUT',
      'CAPACITACAO_CURTA',
    ],
    IN: [
      'PROFESSOR_VISITANTE_BRASIL',
      'JOVEM_TALENTO_BRASIL',
      'POS_DOUTORADO_BRASIL',
      'DOUTORADO_SANDUICHE_BRASIL',
      'PROFESSOR_VISITANTE_IN',
      'JOVEM_TALENTO',
      'POS_DOC_IN',
    ],
  };

  const REGRAS_DURACAO = {
    DOUTORADO_SANDUICHE_EXTERIOR: { unidade: 'meses', min: 4, max: 9, dica: tr('Entre 4 e 9 meses.') },
    DOUTORADO_SANDUICHE: { unidade: 'meses', min: 4, max: 9, dica: tr('Entre 4 e 9 meses.') },
    PROFESSOR_VISITANTE_SENIOR: { unidade: 'meses', min: 2, max: 10, dica: tr('Entre 2 e 10 meses.') },
    PROFESSOR_VISITANTE_JUNIOR: { unidade: 'meses', min: 2, max: 10, dica: tr('Entre 2 e 10 meses.') },
    PROFESSOR_VISITANTE_OUT: { unidade: 'meses', min: 2, max: 10, dica: tr('Entre 2 e 10 meses.') },
    CAPACITACAO_CURTA_DURACAO: { unidade: 'dias', min: 15, max: 90, dica: tr('Entre 15 e 90 dias.') },
    CAPACITACAO_CURTA: { unidade: 'dias', min: 15, max: 90, dica: tr('Entre 15 e 90 dias.') },
    PROFESSOR_VISITANTE_BRASIL: { unidade: 'meses', min: 0.5, max: 12, dica: tr('De 0,5 a 12 meses.') },
    PROFESSOR_VISITANTE_IN: { unidade: 'meses', min: 0.5, max: 12, dica: tr('De 0,5 a 12 meses.') },
    JOVEM_TALENTO_BRASIL: { unidade: 'meses', min: 6, max: 12, dica: tr('Entre 6 e 12 meses.') },
    JOVEM_TALENTO: { unidade: 'meses', min: 6, max: 12, dica: tr('Entre 6 e 12 meses.') },
    POS_DOUTORADO_BRASIL: { unidade: 'meses', min: 6, max: 12, dica: tr('Entre 6 e 12 meses.') },
    POS_DOC_IN: { unidade: 'meses', min: 6, max: 12, dica: tr('Entre 6 e 12 meses.') },
    DOUTORADO_SANDUICHE_BRASIL: { unidade: 'meses', min: 6, max: 10, dica: tr('Entre 6 e 10 meses.') },
  };

  const OPCIONAIS = ['ppg_id', 'data_fim', 'tema_id', 'arquivo_id'];

  let estado = null; // { form, fluxo, usaDias }






  function derivar(dados) {
    const out = {};
    const fluxo = String((dados && dados.tipo_fluxo) || (estado && estado.fluxo) || 'OUT').trim().toUpperCase();
    const mod = String((dados && dados.modalidade) || '').trim().toUpperCase();
    const regra = REGRAS_DURACAO[mod];
    const usaDias = !!(regra && regra.unidade === 'dias');

    out.com_acordo = Boolean(
      dados && (dados.com_acordo === true || dados.com_acordo === 'true' || dados.com_acordo === 'sim')
    );

    if (fluxo === 'IN') {
      out.pais_destino = null;
    } else {
      out.pais_origem = null;
    }

    if (usaDias) {
      out.duracao_meses = null;
      const d = dados && dados.duracao_dias !== '' && dados.duracao_dias != null
        ? parseInt(dados.duracao_dias, 10)
        : null;
      out.duracao_dias = Number.isFinite(d) ? d : null;
    } else {
      out.duracao_dias = null;
      const m = dados && dados.duracao_meses !== '' && dados.duracao_meses != null
        ? Number(String(dados.duracao_meses).replace(',', '.'))
        : null;
      out.duracao_meses = Number.isFinite(m) ? m : null;
    }

    const ano = anoDe(dados && dados.data_inicio);
    out.ano = ano && ano >= 2026 && ano <= 2031 ? ano : null;

    if (!dados || !dados.ppg_id) out.ppg_id = null;
    if (!dados || !dados.tema_id) out.tema_id = null;
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('afastamento-a4')) return;
    opts = opts || {};
    form.classList.add('afastamento-a4', 'a4-familias');

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Afastamento / Concessão');
    form.insertBefore(h1, form.firstChild);
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('select, input:not([type="hidden"]):not(.fc-data-picker), textarea');
    const segmentar = (l) => {
      const sel = l && l.querySelector('select');
      if (sel && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
      return sel;
    };

    // 1. Pessoa e vínculo
    const f1 = fam();
    const inpBen = controle(mover(f1, 'beneficiario_nome'));
    const p1 = par('a4f-par--vinculo');
    const selCat = controle(mover(p1, 'categoria_beneficiario'));
    const selIes = controle(mover(p1, 'instituicao_id'));
    f1.appendChild(p1);
    const lPpg = mover(f1, 'ppg_id');
    if (lPpg) lPpg.classList.add('a4f-campo-medio');

    // 2. Mobilidade, modalidade e país
    const f2 = fam();
    const p2a = par('a4f-par--vinculo');
    const selFluxo = segmentar(mover(p2a, 'tipo_fluxo'));
    const selFormato = segmentar(mover(p2a, 'formato'));
    f2.appendChild(p2a);

    const lMod = mover(f2, 'modalidade');
    const selMod = controle(lMod);
    const opcoesMod = selMod
      ? Array.from(selMod.options).map((o) => ({ value: o.value, text: o.textContent }))
      : [];

    const lDest = mover(f2, 'pais_destino');
    const selDest = controle(lDest);
    const dicaDest = lDest ? dica(lDest, '') : null;
    if (lDest) lDest.classList.add('a4f-campo-medio');

    const lOrig = mover(f2, 'pais_origem');
    const selOrig = controle(lOrig);
    const dicaOrig = lOrig ? dica(lOrig, '') : null;
    if (lOrig) lOrig.classList.add('a4f-campo-medio');

    const lAcordo = mover(f2, 'com_acordo');
    segmentar(lAcordo);

    // 3. Duração, vigência e situação
    const f3 = fam();
    const lDurMeses = mover(f3, 'duracao_meses');
    const inpMeses = controle(lDurMeses);
    if (lDurMeses) lDurMeses.classList.add('a4f-campo-curto');
    const dicaMeses = lDurMeses ? dica(lDurMeses, '') : null;

    const lDurDias = mover(f3, 'duracao_dias');
    const inpDias = controle(lDurDias);
    if (lDurDias) lDurDias.classList.add('a4f-campo-curto');
    const dicaDias = lDurDias ? dica(lDurDias, '') : null;

    const erroDur = document.createElement('span');
    erroDur.className = 'a4f-erro';
    erroDur.setAttribute('role', 'alert');
    erroDur.hidden = true;
    f3.appendChild(erroDur);

    const p3a = par('a4f-par--vigencia');
    const lIni = mover(p3a, 'data_inicio');
    const lFim = mover(p3a, 'data_fim');
    f3.appendChild(p3a);
    const inpIni = controle(lIni);
    const inpFim = controle(lFim);
    const dicaAno = lIni ? dica(lIni, '') : null;

    const erroDatas = document.createElement('span');
    erroDatas.className = 'a4f-erro';
    erroDatas.setAttribute('role', 'alert');
    erroDatas.hidden = true;
    p3a.insertAdjacentElement('afterend', erroDatas);

    const p3b = par('a4f-par--vinculo');
    const selStatus = controle(mover(p3b, 'status'));
    const selFonte = controle(mover(p3b, 'fonte_recurso'));
    f3.appendChild(p3b);

    // 4. Tema e comprovante
    const f4 = fam();
    const p4 = par('a4f-par--doc');
    mover(p4, 'tema_id');
    mover(p4, 'arquivo_id');
    f4.appendChild(p4);
    Array.from(grade.children).forEach((resto) => {
      if (!resto.classList.contains('fc-secao-titulo')) f4.appendChild(resto);
    });

    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3, f4].forEach((f) => grade.appendChild(f));

    OPCIONAIS.forEach((n) => { const l = campoDe(form, n); if (l) l.classList.add('a4f-opcional'); });

    const selTema = form.elements.tema_id;
    if (selTema && selTema.tagName === 'SELECT') {
      const aplicar = () => {
        const o = selTema.options[0];
        const todos = tr('Todos os temas');
        if (o && !o.value && o.textContent !== todos) o.textContent = todos;
      };
      aplicar();
      new MutationObserver(aplicar).observe(selTema, { childList: true });
    }

    let paises = null;
    if (window.CGT_LISTAS && typeof window.CGT_LISTAS.paises === 'function') {
      Promise.resolve(window.CGT_LISTAS.paises()).then((l) => {
        paises = Array.isArray(l) ? l : null;
        atualizar();
      }).catch(() => {});
    }

    function leituraPais(nome) {
      if (!nome || !paises) return '';
      const k = semAcento(nome);
      const p = paises.filter((x) => semAcento(x.nome) === k || semAcento(x.nome_en) === k)[0];
      if (!p) return '';
      const reg = REGIOES[String(p.regiao || '').toUpperCase()] || '';
      return [reg, p.brics ? 'BRICS' : tr('fora do BRICS')].filter(Boolean).join(' · ');
    }

    function filtrarModalidades(fluxo) {
      if (!selMod || !opcoesMod.length) return;
      const permitidas = MODALIDADES_POR_FLUXO[fluxo] || MODALIDADES_POR_FLUXO.OUT;
      const atual = selMod.value;
      const filtradas = opcoesMod.filter((o) => !o.value || permitidas.includes(o.value));
      const chaveNova = filtradas.map((o) => o.value).join('|');
      if (selMod.dataset.filtroChave !== chaveNova) {
        selMod.dataset.filtroChave = chaveNova;
        selMod.innerHTML = '';
        filtradas.forEach((o) => {
          const opt = document.createElement('option');
          opt.value = o.value;
          opt.textContent = o.text;
          selMod.appendChild(opt);
        });
      }
      if (atual && permitidas.includes(atual)) {
        selMod.value = atual;
      } else {
        const primeira = filtradas.find((o) => o.value);
        selMod.value = primeira ? primeira.value : '';
      }
    }

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Registrar afastamento');

    estado = { form: form, fluxo: 'OUT', usaDias: false };

    function atualizar() {
      const fluxo = String((selFluxo && selFluxo.value) || 'OUT').trim().toUpperCase();
      estado.fluxo = fluxo === 'IN' ? 'IN' : 'OUT';
      filtrarModalidades(estado.fluxo);

      const isIn = estado.fluxo === 'IN';
      if (lDest) lDest.hidden = isIn;
      if (lOrig) lOrig.hidden = !isIn;
      if (selDest) selDest.required = !isIn;
      if (selOrig) selOrig.required = isIn;

      if (dicaDest) {
        dicaDest.textContent = !isIn ? leituraPais(selDest && selDest.value) : '';
        dicaDest.hidden = !dicaDest.textContent;
      }
      if (dicaOrig) {
        dicaOrig.textContent = isIn ? leituraPais(selOrig && selOrig.value) : '';
        dicaOrig.hidden = !dicaOrig.textContent;
      }

      const mod = String((selMod && selMod.value) || '').trim().toUpperCase();
      const regra = REGRAS_DURACAO[mod] || { unidade: 'meses', min: 0.5, max: 12, dica: '' };
      const usaDias = regra.unidade === 'dias';
      estado.usaDias = usaDias;

      if (lDurMeses) lDurMeses.hidden = usaDias;
      if (lDurDias) lDurDias.hidden = !usaDias;
      if (inpMeses) {
        inpMeses.required = !usaDias;
        inpMeses.min = String(usaDias ? 0.5 : regra.min);
        inpMeses.max = String(usaDias ? 12 : regra.max);
      }
      if (inpDias) {
        inpDias.required = usaDias;
        inpDias.min = String(regra.min);
        inpDias.max = String(regra.max);
      }
      if (dicaMeses) {
        dicaMeses.textContent = !usaDias ? regra.dica : '';
        dicaMeses.hidden = !dicaMeses.textContent;
      }
      if (dicaDias) {
        dicaDias.textContent = usaDias ? regra.dica : '';
        dicaDias.hidden = !dicaDias.textContent;
      }

      let durInv = false;
      let msgDur = '';
      if (usaDias) {
        const raw = inpDias && String(inpDias.value || '').trim();
        if (raw !== '') {
          const val = Number(raw);
          if (!Number.isFinite(val) || val < regra.min || val > regra.max) {
            durInv = true;
            msgDur = tr('Para esta modalidade, a duração deve estar entre %{min} e %{max} dias.', { min: regra.min, max: regra.max });
          }
        }
        if (lDurDias) lDurDias.classList.toggle('a4f-invalido', durInv);
        if (lDurMeses) lDurMeses.classList.remove('a4f-invalido');
      } else {
        const raw = inpMeses && String(inpMeses.value || '').trim();
        if (raw !== '') {
          const val = Number(raw.replace(',', '.'));
          if (!Number.isFinite(val) || val < regra.min || val > regra.max) {
            durInv = true;
            msgDur = tr('Para esta modalidade, a duração deve estar entre %{min} e %{max} meses.', { min: regra.min, max: regra.max });
          }
        }
        if (lDurMeses) lDurMeses.classList.toggle('a4f-invalido', durInv);
        if (lDurDias) lDurDias.classList.remove('a4f-invalido');
      }
      erroDur.hidden = !durInv;
      erroDur.textContent = msgDur;

      const isoIni = isoDe(inpIni && inpIni.value);
      const isoFim = isoDe(inpFim && inpFim.value);
      const datasInv = !!(isoIni && isoFim && isoFim < isoIni);
      if (lFim) lFim.classList.toggle('a4f-invalido', datasInv);
      erroDatas.hidden = !datasInv;
      erroDatas.textContent = datasInv ? tr('A data de fim não pode ser anterior à data de início.') : '';

      if (dicaAno) {
        const ano = anoDe(inpIni && inpIni.value);
        dicaAno.textContent = ano && ano >= 2026 && ano <= 2031 ? tr('Entra em %{ano}.', { ano: ano }) : '';
        dicaAno.hidden = !dicaAno.textContent;
      }

      const faltam = [];
      const checar = (el, rotulo) => {
        if (!el || !String(el.value || '').trim()) faltam.push(rotulo);
      };
      checar(inpBen, tr('beneficiário'));
      checar(selCat, tr('categoria'));
      checar(selIes, tr('IES'));
      checar(selFluxo, tr('sentido do fluxo'));
      checar(selFormato, tr('formato'));
      checar(selMod, tr('modalidade'));
      if (isIn) checar(selOrig, tr('país de origem'));
      else checar(selDest, tr('país de destino'));
      if (usaDias) checar(inpDias, tr('duração (dias)'));
      else checar(inpMeses, tr('duração (meses)'));
      if (durInv) faltam.push(tr('duração válida'));
      checar(inpIni, tr('data de início'));
      if (datasInv) faltam.push(tr('datas válidas'));
      checar(selStatus, tr('situação'));
      checar(selFonte, tr('fonte de recurso'));

      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    [selIes, selDest, selOrig].forEach((sel) => {
      if (sel && sel.tagName === 'SELECT') {
        new MutationObserver(() => setTimeout(atualizar, 0)).observe(sel, { childList: true });
      }
    });
    atualizar();
  }

  window.CGT_AFASTAMENTO_A4 = { ajustar, derivar };
})();

(function () {
  'use strict';

  function tr(k, vars) {
    return window.CGT_I18N && window.CGT_I18N.t ? window.CGT_I18N.t(k, vars) : k;
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function ajustarBolsa54(host, opts) {
    const form = host && host.querySelector('form');
    if (!form) return;
    const v = (opts && opts.valores) || {};
    const orig = String(v.origem_registro || '').toUpperCase();

    // Faixa informativa de rastreabilidade, embarque e atualização cadastral (10 dias pós-retorno)
    const avisos = [];
    avisos.push(
      orig === 'SISTEMA_PEDIDOS'
        ? tr('Origem: Sistema de Pedidos (Form 9.4 → Ficha Completa Form 5.4)')
        : tr('Origem: Manual / Externo (Ficha Completa Form 5.4)')
    );
    if (v.perda_auxilios_embarque) {
      avisos.push(tr('Alerta: embarque antecipado sem autorização CAPES — auxílios deslocamento/instalação zerados (Anexos XI/XII).'));
    }
    if (String(v.tipo_fluxo || '').toUpperCase() === 'OUT' && v.atualizacao_cadastral_pendente) {
      const prazo = v.prazo_atualizacao_cadastral ? String(v.prazo_atualizacao_cadastral).slice(0, 10) : '';
      avisos.push(
        prazo
          ? tr('Atualização cadastral pós-retorno pendente (prazo 10 dias: %{prazo}).', { prazo: prazo })
          : tr('Atualização cadastral pós-retorno pendente (prazo de 10 dias — Anexo XI, Cláusula 6ª, XXV).')
      );
    }
    if (avisos.length) {
      const strip = document.createElement('div');
      strip.className = 'a4f-aviso-normativo';
      strip.setAttribute('role', 'status');
      strip.style.cssText = 'margin:0 0 12px;padding:10px 12px;border-radius:6px;background:var(--color-bg-subtle,#f3f4f6);border:1px solid var(--color-border,#d1d5db);font-size:0.875rem;line-height:1.45;';
      strip.innerHTML = avisos.map((a) => '<div>' + esc(a) + '</div>').join('');
      form.insertBefore(strip, form.firstChild);
    }

    // Derivação automática de continente e is_brics a partir do país
    const selCont = form.elements['continente'];
    const selBrics = form.elements['is_brics'];
    const inpDest = form.elements['pais_destino'];
    const inpOrig = form.elements['pais_origem'];
    const selFluxo = form.elements['tipo_fluxo'];
    const paisInfo = window.CGT_TABELA && window.CGT_TABELA.DERIVACOES && window.CGT_TABELA.DERIVACOES.paisInfo;

    function atualizarGeo() {
      if (typeof paisInfo !== 'function') return;
      const fluxo = String((selFluxo && selFluxo.value) || 'OUT').toUpperCase();
      const pais = fluxo === 'IN' ? (inpOrig && inpOrig.value) : (inpDest && inpDest.value);
      if (!pais) return;
      const info = paisInfo(pais);
      if (info) {
        if (selCont && info.continente) selCont.value = info.continente;
        if (selBrics) selBrics.value = info.brics ? 'true' : 'false';
      }
    }
    if (inpDest) inpDest.addEventListener('change', atualizarGeo);
    if (inpOrig) inpOrig.addEventListener('change', atualizarGeo);
    if (selFluxo) selFluxo.addEventListener('change', atualizarGeo);
  }

  // Cache simples de cotações PTAX/BCB por moeda durante a sessão
  const cachePtax = {};

  async function buscarPtaxMoeda(moeda) {
    const cod = String(moeda || '').trim().toUpperCase();
    if (!cod || cod === 'BRL') return { valor: 1, dia: new Date().toISOString().slice(0, 10), moeda: 'BRL' };
    if (cachePtax[cod] !== undefined) return cachePtax[cod];

    const pad = (n) => String(n).padStart(2, '0');
    const fmt = (d) => pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '-' + d.getFullYear();
    const ini = fmt(new Date(Date.now() - 10 * 86400000));
    const fim = fmt(new Date());
    const url = 'https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/'
      + "CotacaoMoedaPeriodo(moeda=@moeda,dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)"
      + '?@moeda=%27' + encodeURIComponent(cod) + '%27'
      + '&@dataInicial=%27' + ini + '%27'
      + '&@dataFinalCotacao=%27' + fim + '%27'
      + '&$format=json&$top=200';
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      const v = (j.value || []).filter((x) => x && x.cotacaoVenda != null);
      const ultimo = v[v.length - 1];
      if (!ultimo) throw new Error('sem cotação na janela');
      cachePtax[cod] = {
        valor: Number(ultimo.cotacaoVenda),
        dia: String(ultimo.dataHoraCotacao || '').slice(0, 10),
        moeda: cod,
      };
    } catch (e) {
      console.warn('[CGT] PTAX indisponível para ' + cod + ':', e && e.message ? e.message : e);
      cachePtax[cod] = false;
    }
    return cachePtax[cod];
  }

  function ajustarMissao(host, opts) {
    const form = host && host.querySelector('form');
    if (!form) return;
    const selMoeda = form.elements['moeda_diaria'];
    const inpTaxa = form.elements['taxa_conversao_bc'];
    if (!selMoeda || !inpTaxa) return;

    const wrapTaxa = inpTaxa.closest('.fc-campo, .a4f-campo, label') || inpTaxa.parentElement;
    if (!wrapTaxa) return;

    const box = document.createElement('div');
    box.className = 'a4f-ptax-box';
    box.style.cssText = 'margin-top:6px;font-size:0.8125rem;';
    box.innerHTML = ''
      + '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">'
      + '  <span id="cgt-m55-ptax-status" role="status" aria-live="polite" style="color:var(--color-text-muted,#6b7280);"></span>'
      + '  <button type="button" id="cgt-m55-ptax-manual-btn" class="btn btn-sec btn-xs" style="padding:2px 8px;font-size:0.75rem;" hidden>'
      +      esc(tr('Informar manualmente'))
      + '  </button>'
      + '</div>'
      + '<div id="cgt-m55-ptax-fallback" hidden style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;margin-top:8px;">'
      + '  <div>'
      + '    <label for="cgt-m55-ptax-fonte" style="display:block;font-weight:500;margin-bottom:2px;">' + esc(tr('Fonte do câmbio manual')) + '</label>'
      + '    <input type="text" id="cgt-m55-ptax-fonte" name="fonte_taxa" class="input" placeholder="' + esc(tr('Ex.: BCB consulta manual, Banco do Brasil')) + '">'
      + '  </div>'
      + '  <div>'
      + '    <label for="cgt-m55-ptax-data" style="display:block;font-weight:500;margin-bottom:2px;">' + esc(tr('Data de referência do câmbio')) + '</label>'
      + '    <input type="date" id="cgt-m55-ptax-data" name="data_taxa" class="input">'
      + '  </div>'
      + '</div>';
    wrapTaxa.appendChild(box);

    const statusEl = box.querySelector('#cgt-m55-ptax-status');
    const btnManual = box.querySelector('#cgt-m55-ptax-manual-btn');
    const fallbackEl = box.querySelector('#cgt-m55-ptax-fallback');
    const inpFonte = box.querySelector('#cgt-m55-ptax-fonte');
    const inpData = box.querySelector('#cgt-m55-ptax-data');
    const inpDataPag = form.elements['data_pagamento_diaria'];

    if (inpData && inpDataPag && inpDataPag.value && !inpData.value) {
      inpData.value = String(inpDataPag.value).slice(0, 10);
    }
    if (inpData && inpDataPag) {
      inpData.addEventListener('change', () => {
        if (!inpDataPag.value && inpData.value) inpDataPag.value = inpData.value;
      });
    }

    let modoManual = false;

    function ativarFallback(motivo) {
      modoManual = true;
      inpTaxa.readOnly = false;
      fallbackEl.hidden = false;
      if (btnManual) btnManual.hidden = true;
      if (inpFonte && !inpFonte.value) inpFonte.value = tr('Consulta manual BCB');
      if (inpData && !inpData.value) inpData.value = new Date().toISOString().slice(0, 10);
      if (statusEl) statusEl.textContent = motivo;
    }

    if (btnManual) {
      btnManual.addEventListener('click', () => {
        ativarFallback(tr('Preenchimento manual ativado — informe a fonte e a data de referência.'));
      });
    }

    async function atualizarPtax() {
      const moeda = String(selMoeda.value || '').trim().toUpperCase();
      if (!moeda) {
        if (statusEl) statusEl.textContent = '';
        fallbackEl.hidden = true;
        if (btnManual) btnManual.hidden = true;
        return;
      }
      if (moeda === 'BRL') {
        inpTaxa.value = '1.0000';
        inpTaxa.readOnly = true;
        fallbackEl.hidden = true;
        if (btnManual) btnManual.hidden = true;
        if (statusEl) statusEl.textContent = tr('Moeda nacional (BRL): fator de conversão 1,0000.');
        return;
      }
      if (modoManual && opts && opts.id && inpTaxa.value) return;

      if (statusEl) statusEl.textContent = tr('Consultando PTAX/BCB para %{moeda}…', { moeda: moeda });
      const res = await buscarPtaxMoeda(moeda);
      if (String(selMoeda.value || '').trim().toUpperCase() !== moeda) return;

      if (!res) {
        ativarFallback(tr('API PTAX do Banco Central indisponível para %{moeda}. Informe a taxa, a fonte e a data manualmente.', { moeda: moeda }));
        return;
      }

      modoManual = false;
      inpTaxa.value = Number(res.valor).toFixed(4);
      inpTaxa.readOnly = false;
      fallbackEl.hidden = true;
      if (btnManual) btnManual.hidden = false;
      const p = String(res.dia || '').split('-');
      const dataFmt = p.length === 3 ? (p[2] + '/' + p[1] + '/' + p[0]) : res.dia;
      if (statusEl) {
        statusEl.textContent = tr('PTAX/BCB (%{data}): R$ %{valor}', {
          data: dataFmt,
          valor: Number(res.valor).toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 }),
        });
      }
    }

    selMoeda.addEventListener('change', () => {
      modoManual = false;
      atualizarPtax();
    });
    if (selMoeda.value && !inpTaxa.value) {
      atualizarPtax();
    } else if (selMoeda.value && selMoeda.value !== 'BRL' && btnManual) {
      btnManual.hidden = false;
    }
  }

  window.CGT_BOLSA_54_A4 = { ajustar: ajustarBolsa54 };
  window.CGT_MISSAO_A4 = { ajustar: ajustarMissao };
})();

(function () {
  'use strict';

  const { campoDe, semAcento, lerPpg, dica } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const SUBTIPOS_POR_TIPO = {
    BIBLIOGRAFICA: ['artigo', 'capitulo', 'livro', 'anais', 'outro'],
    TECNICA: ['patente', 'software', 'produto_tecnologico', 'relatorio_tecnico', 'outro'],
    ARTISTICO_CULTURAL: ['curadoria', 'exposicao', 'obra_artistica', 'apresentacao_artistica', 'outro'],
    TRABALHO_DE_CONCLUSAO: ['dissertacao', 'tese', 'outro'],
  };

  const OPCIONAIS = [
    'ppg_id',
    'subtipo',
    'doi',
    'issn_isbn',
    'pais_veiculo',
    'paises_coautores',
    'texto_credito_capes',
    'is_destaque_impacto',
    'registrado_lattes_inpi',
    'agencias_fomentadoras',
    'descricao',
    'resultados_obtidos_esperados',
    'impactos_obtidos_esperados',
    'arquivo_id',
  ];

  let paisesLista = null;
  let paisIndex = null;
  let formAtual = null;




  // "Letras e Linguística (52001016004P2) — UFG · Nota 6" → { ies: 'UFG', nota: '6' }

  function construirIndicePaises(lista) {
    const regioes = {
      AFRICA: tr('África'),
      AMERICA_NORTE: tr('América do Norte'),
      AMERICA_LATINA_CARIBE: tr('América Latina e Caribe'),
      AMERICA_SUL: tr('América Latina e Caribe'),
      ASIA: tr('Ásia'),
      EUROPA: tr('Europa'),
      OCEANIA: tr('Oceania'),
    };
    const idx = new Map();
    (lista || []).forEach((p) => {
      if (!p || !p.iso2) return;
      const item = {
        iso2: String(p.iso2).toUpperCase(),
        iso3: String(p.iso3 || '').toUpperCase(),
        nome: p.nome || p.iso2,
        regiao: regioes[String(p.regiao || '').toUpperCase()] || '',
        brics: !!p.brics,
      };
      idx.set(item.iso2.toLowerCase(), item);
      if (item.iso3) idx.set(item.iso3.toLowerCase(), item);
      if (p.nome) idx.set(semAcento(p.nome), item);
      if (p.nome_en) idx.set(semAcento(p.nome_en), item);
    });
    return idx;
  }

  function resolverPais(raw) {
    const txt = String(raw || '').trim();
    if (!txt) return null;
    if (paisIndex) {
      const achado = paisIndex.get(semAcento(txt));
      if (achado) return achado;
    }
    if (/^[A-Za-z]{2}$/.test(txt)) {
      const cod = txt.toUpperCase();
      let nome = cod;
      try {
        const lang = (window.CGT_I18N && window.CGT_I18N.idioma && window.CGT_I18N.idioma()) || 'pt-BR';
        nome = new Intl.DisplayNames([lang], { type: 'region' }).of(cod) || cod;
      } catch (_) {}
      return { iso2: cod, iso3: '', nome, regiao: '', brics: false };
    }
    return null;
  }

  function resolverPaisesLista(val) {
    const tokens = Array.isArray(val)
      ? val.map((x) => String(x || '').trim()).filter(Boolean)
      : String(val || '').split(/[,;]+/).map((x) => x.trim()).filter(Boolean);
    const codigos = [];
    const nomes = [];
    const naoReconhecidos = [];
    let apenasBrasil = false;
    let teveBrasil = false;
    tokens.forEach((t) => {
      const p = resolverPais(t);
      if (!p) {
        naoReconhecidos.push(t);
        return;
      }
      if (p.iso2 === 'BR') {
        teveBrasil = true;
        return;
      }
      if (!codigos.includes(p.iso2)) {
        codigos.push(p.iso2);
        nomes.push(p.nome + ' (' + p.iso2 + ')');
      }
    });
    apenasBrasil = teveBrasil && codigos.length === 0;
    return { codigos, nomes, naoReconhecidos, apenasBrasil };
  }

  function temEvidenciaD6(dados) {
    if (!dados) return false;
    const veic = dados.is_veiculo_internacional === true || dados.is_veiculo_internacional === 'sim' || dados.is_veiculo_internacional === 'true';
    if (veic) return true;
    if (String(dados.coautores_estrangeiros || '').trim()) return true;
    const lista = resolverPaisesLista(dados.paises_coautores);
    return lista.codigos.length > 0;
  }

  function derivar(dados) {
    const out = {};
    const veic = Boolean(dados && (dados.is_veiculo_internacional === true || dados.is_veiculo_internacional === 'sim'));
    const cred = Boolean(dados && (dados.possui_credito_capes === true || dados.possui_credito_capes === 'sim'));
    out.is_veiculo_internacional = veic;
    out.possui_credito_capes = cred;
    out.is_destaque_impacto = Boolean(dados && (dados.is_destaque_impacto === true || dados.is_destaque_impacto === 'sim'));
    out.registrado_lattes_inpi = Boolean(dados && (dados.registrado_lattes_inpi === true || dados.registrado_lattes_inpi === 'sim'));

    if (!dados || !String(dados.ppg_id || '').trim()) out.ppg_id = null;
    if (!dados || !String(dados.subtipo || '').trim()) out.subtipo = null;
    if (dados && dados.ano !== undefined && dados.ano !== null && dados.ano !== '') {
      const n = parseInt(dados.ano, 10);
      out.ano = Number.isFinite(n) ? n : null;
    }

    if (!veic) {
      out.pais_veiculo = null;
    } else {
      const pVeic = resolverPais(dados && dados.pais_veiculo);
      out.pais_veiculo = pVeic ? pVeic.iso2 : (String((dados && dados.pais_veiculo) || '').trim() || null);
    }

    const resLista = resolverPaisesLista(dados && dados.paises_coautores);
    out.paises_coautores = resLista.codigos.length ? resLista.codigos : null;

    if (!cred || !String((dados && dados.texto_credito_capes) || '').trim()) {
      out.texto_credito_capes = null;
    }
    return out;
  }

  function extrairDoi(raw) {
    const m = /(10\.\d{4,9}\/[^\s"<>]+)/i.exec(String(raw || '').trim());
    return m ? m[1].replace(/[.,;)]+$/, '') : '';
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('producao-a4')) return;
    opts = opts || {};
    formAtual = form;
    form.classList.add('producao-a4', 'a4-familias');

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Produção intelectual');
    form.insertBefore(h1, form.firstChild);
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('select, input:not([type="hidden"]):not(.fc-data-picker), textarea');
    const segmentar = (l) => {
      const sel = l && l.querySelector('select');
      if (sel && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
      return sel;
    };
    const definirValor = (sel, val) => {
      if (!sel || sel.value) return;
      sel.value = val;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    };

    const f1 = fam();
    const p1a = par('a4f-par--vinculo');
    const selIes = controle(mover(p1a, 'instituicao_id'));
    const lPpg = mover(p1a, 'ppg_id');
    f1.appendChild(p1a);
    const selPpg = controle(lPpg);
    const dicaPpg = lPpg ? dica(lPpg, '') : null;

    const lTema = mover(f1, 'tema_id');
    const selTema = controle(lTema);
    if (lTema) lTema.classList.add('a4f-campo-medio');

    const selFase = segmentar(mover(f1, 'fase_projeto'));
    const p1b = par('a4f-par--tipo');
    const selTipoManual = controle(mover(p1b, 'tipo_manual'));
    const lSubtipo = mover(p1b, 'subtipo');
    const selSubtipo = controle(lSubtipo);
    f1.appendChild(p1b);
    const opcoesSubtipo = selSubtipo
      ? Array.from(selSubtipo.options).map((o) => ({ value: o.value, text: o.textContent }))
      : [];

    const selCategoria = segmentar(mover(f1, 'categoria'));

    const f2 = fam();
    const lDoi = mover(f2, 'doi');
    const inpDoi = controle(lDoi);
    const acaoDoi = document.createElement('button');
    acaoDoi.type = 'button';
    acaoDoi.className = 'a4f-link a4f-dica';
    acaoDoi.textContent = tr('Buscar metadados pelo DOI');
    acaoDoi.hidden = true;
    if (lDoi) lDoi.appendChild(acaoDoi);
    const dicaDoi = lDoi ? dica(lDoi, '') : null;

    const inpTitulo = controle(mover(f2, 'titulo'));
    const p2 = par('a4f-par--prod-veiculo');
    const inpVeiculo = controle(mover(p2, 'veiculo'));
    const inpAno = controle(mover(p2, 'ano'));
    const inpIssn = controle(mover(p2, 'issn_isbn'));
    f2.appendChild(p2);

    const f3 = fam();
    const lVeicInt = mover(f3, 'is_veiculo_internacional');
    const selVeicInt = segmentar(lVeicInt);

    const subPaisVeic = document.createElement('div');
    subPaisVeic.className = 'a4f-sub';
    const lPaisVeic = mover(subPaisVeic, 'pais_veiculo');
    if (lPaisVeic) lPaisVeic.classList.add('a4f-campo-medio');
    const inpPaisVeic = controle(lPaisVeic);
    const dicaPaisVeic = lPaisVeic ? dica(lPaisVeic, '') : null;
    f3.appendChild(subPaisVeic);

    const lPaisesCoaut = mover(f3, 'paises_coautores');
    const inpPaisesCoaut = controle(lPaisesCoaut);
    const dicaPaisesCoaut = lPaisesCoaut ? dica(lPaisesCoaut, '') : null;

    const lCoautores = mover(f3, 'coautores_estrangeiros');
    const inpCoautores = controle(lCoautores);

    const erroD6 = document.createElement('span');
    erroD6.className = 'a4f-erro';
    erroD6.setAttribute('role', 'alert');
    erroD6.hidden = true;
    f3.appendChild(erroD6);

    const f4 = fam();
    const lCredito = mover(f4, 'possui_credito_capes');
    const selCredito = segmentar(lCredito);
    const subCredito = document.createElement('div');
    subCredito.className = 'a4f-sub';
    mover(subCredito, 'texto_credito_capes');
    f4.appendChild(subCredito);

    const p4a = par('a4f-par--vinculo');
    const selDestaque = segmentar(mover(p4a, 'is_destaque_impacto'));
    const selLattes = segmentar(mover(p4a, 'registrado_lattes_inpi'));
    f4.appendChild(p4a);

    const lAgencias = mover(f4, 'agencias_fomentadoras');
    if (lAgencias) lAgencias.classList.add('a4f-campo-medio');
    mover(f4, 'descricao');
    mover(f4, 'resultados_obtidos_esperados');
    mover(f4, 'impactos_obtidos_esperados');
    mover(f4, 'arquivo_id');

    Array.from(grade.children).forEach((resto) => {
      if (!resto.classList.contains('fc-secao-titulo')) f4.appendChild(resto);
    });
    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3, f4].forEach((f) => grade.appendChild(f));

    OPCIONAIS.forEach((n) => {
      const l = campoDe(form, n);
      if (l) l.classList.add('a4f-opcional');
    });

    // Datalist de países para pais_veiculo
    let dlPaises = document.getElementById('a4f-prod-paises');
    if (!dlPaises) {
      dlPaises = document.createElement('datalist');
      dlPaises.id = 'a4f-prod-paises';
      document.body.appendChild(dlPaises);
    }
    if (inpPaisVeic) inpPaisVeic.setAttribute('list', 'a4f-prod-paises');

    if (window.CGT_LISTAS && typeof window.CGT_LISTAS.paises === 'function') {
      Promise.resolve(window.CGT_LISTAS.paises()).then((lista) => {
        paisesLista = Array.isArray(lista) ? lista : [];
        paisIndex = construirIndicePaises(paisesLista);
        if (!dlPaises.childElementCount && paisesLista.length) {
          dlPaises.innerHTML = paisesLista
            .filter((p) => p && p.nome && p.iso2 !== 'BR')
            .map((p) => '<option value="' + p.nome.replace(/"/g, '&quot;') + '">')
            .join('');
        }
        atualizar();
      }).catch(() => {});
    }

    // Defaults em cadastro novo (sem bloquear crédito CAPES: apenas marca Sim)
    if (!opts.id) {
      definirValor(selFase, 'EXECUCAO_VIGENCIA');
      definirValor(selCategoria, 'CIENTIFICA');
      definirValor(selTipoManual, 'BIBLIOGRAFICA');
      definirValor(selCredito, 'sim');
      definirValor(selDestaque, 'nao');
      definirValor(selLattes, 'nao');
    }

    let ultimoTipoManual = null;
    function filtrarSubtipos() {
      if (!selSubtipo || !opcoesSubtipo.length) return;
      const tm = String((selTipoManual && selTipoManual.value) || '').trim().toUpperCase();
      if (tm === ultimoTipoManual) return;
      ultimoTipoManual = tm;
      const permitidos = SUBTIPOS_POR_TIPO[tm] || null;
      const atual = selSubtipo.value;
      const filtradas = permitidos
        ? opcoesSubtipo.filter((o) => !o.value || permitidos.includes(o.value))
        : opcoesSubtipo;
      selSubtipo.innerHTML = '';
      filtradas.forEach((o) => {
        const opt = document.createElement('option');
        opt.value = o.value;
        opt.textContent = o.text;
        selSubtipo.appendChild(opt);
      });
      if (atual && (!permitidos || permitidos.includes(atual))) {
        selSubtipo.value = atual;
      } else {
        selSubtipo.value = '';
      }
    }

    function aplicarPlaceholdersSubtipo() {
      const sub = String((selSubtipo && selSubtipo.value) || '').trim().toLowerCase();
      const ehReg = sub === 'patente' || sub === 'software' || sub === 'produto_tecnologico';
      if (inpVeiculo) {
        inpVeiculo.placeholder = ehReg
          ? tr('Órgão depositário / registro (ex.: INPI, USPTO)')
          : tr('Nome do periódico, editora, evento ou órgão');
      }
      if (inpIssn) {
        inpIssn.placeholder = ehReg
          ? tr('Ex.: BR 10 2026 000000-0 ou nº do registro')
          : tr('Ex.: 0000-0000 ou ISBN');
      }
    }

    // Busca automática no OpenAlex / Crossref por DOI
    let ultimoDoiBuscado = '';
    let buscandoDoi = false;
    async function buscarPorDoi(forcar) {
      const doi = extrairDoi(inpDoi && inpDoi.value);
      if (!doi || buscandoDoi) return;
      if (!forcar && doi === ultimoDoiBuscado) return;
      ultimoDoiBuscado = doi;
      buscandoDoi = true;
      if (dicaDoi) {
        dicaDoi.textContent = tr('Buscando metadados pelo DOI…');
        dicaDoi.hidden = false;
      }
      try {
        let titulo = '';
        let veiculo = '';
        let ano = '';
        let issn = '';
        let paisVeic = '';
        let paisesCoaut = [];
        let coautoresNomes = [];

        const rOa = await fetch('https://api.openalex.org/works/doi:' + encodeURIComponent(doi));
        if (rOa.ok) {
          const w = await rOa.json();
          titulo = w.title || w.display_name || '';
          const loc = w.primary_location || {};
          const src = loc.source || {};
          veiculo = src.display_name || (w.host_venue && w.host_venue.display_name) || src.host_organization_name || '';
          ano = w.publication_year ? String(w.publication_year) : '';
          issn = src.issn_l || (Array.isArray(src.issn) && src.issn[0]) || '';
          if (src.country_code) paisVeic = String(src.country_code).toUpperCase();
          else if (src.id) {
            try {
              const rSrc = await fetch('https://api.openalex.org/sources/' + encodeURIComponent(String(src.id).split('/').pop()));
              if (rSrc.ok) {
                const js = await rSrc.json();
                if (js && js.country_code) paisVeic = String(js.country_code).toUpperCase();
              }
            } catch (_) {}
          }
          const codSet = new Set();
          (w.authorships || []).forEach((a) => {
            const insts = a.institutions || [];
            const paisesAutor = new Set();
            insts.forEach((inst) => {
              if (inst && inst.country_code) {
                const cc = String(inst.country_code).toUpperCase();
                paisesAutor.add(cc);
                if (cc !== 'BR') codSet.add(cc);
              }
            });
            (a.countries || []).forEach((c) => {
              const cc = String(c || '').toUpperCase();
              if (cc) {
                paisesAutor.add(cc);
                if (cc !== 'BR') codSet.add(cc);
              }
            });
            const ehEstrangeiro = Array.from(paisesAutor).some((cc) => cc !== 'BR');
            const nomeAutor = a.author && a.author.display_name;
            if (ehEstrangeiro && nomeAutor) {
              const instNome = (insts[0] && insts[0].display_name) ? ' (' + insts[0].display_name + ')' : '';
              coautoresNomes.push(nomeAutor + instNome);
            }
          });
          paisesCoaut = Array.from(codSet);
        } else {
          const rCr = await fetch('https://api.crossref.org/works/' + encodeURIComponent(doi));
          if (rCr.ok) {
            const cr = await rCr.json();
            const msg = (cr && cr.message) || {};
            if (Array.isArray(msg.title) && msg.title[0]) {
              titulo = String(msg.title[0]).replace(/<[^>]+>/g, '').trim();
            }
            if (Array.isArray(msg['container-title']) && msg['container-title'][0]) {
              veiculo = String(msg['container-title'][0]).trim();
            }
            const parts = msg.issued && msg.issued['date-parts'] && msg.issued['date-parts'][0];
            if (Array.isArray(parts) && parts[0]) ano = String(parts[0]);
            if (Array.isArray(msg.ISSN) && msg.ISSN[0]) issn = String(msg.ISSN[0]);
          }
        }

        if (titulo && inpTitulo && (!inpTitulo.value.trim() || inpTitulo.value.startsWith('Artigo Científico Internacional ('))) {
          inpTitulo.value = titulo;
        }
        if (veiculo && inpVeiculo && (!inpVeiculo.value.trim() || inpVeiculo.value.includes('Periódico Internacional Indexado'))) {
          inpVeiculo.value = veiculo;
        }
        if (ano && inpAno && !inpAno.value.trim()) {
          inpAno.value = ano;
        }
        if (issn && inpIssn && !inpIssn.value.trim()) {
          inpIssn.value = issn;
        }
        if (paisVeic && selVeicInt && !selVeicInt.value) {
          selVeicInt.value = paisVeic !== 'BR' ? 'sim' : 'nao';
          selVeicInt.dispatchEvent(new Event('change', { bubbles: true }));
        }
        if (paisVeic && paisVeic !== 'BR' && inpPaisVeic && !inpPaisVeic.value.trim()) {
          const pInfo = resolverPais(paisVeic);
          inpPaisVeic.value = pInfo ? pInfo.nome : paisVeic;
        }
        if (paisesCoaut.length && inpPaisesCoaut && !inpPaisesCoaut.value.trim()) {
          inpPaisesCoaut.value = paisesCoaut.join(', ');
        }
        if (coautoresNomes.length && inpCoautores && !inpCoautores.value.trim()) {
          inpCoautores.value = coautoresNomes.slice(0, 8).join('; ');
        }

        if (dicaDoi) {
          dicaDoi.textContent = titulo ? tr('Metadados preenchidos pelo DOI.') : tr('DOI não localizado no OpenAlex ou Crossref.');
          dicaDoi.hidden = false;
        }
      } catch (_) {
        if (dicaDoi) {
          dicaDoi.textContent = tr('Não foi possível consultar o DOI agora.');
          dicaDoi.hidden = false;
        }
      } finally {
        buscandoDoi = false;
        atualizar();
      }
    }

    if (inpDoi) {
      inpDoi.addEventListener('change', () => { buscarPorDoi(false); });
    }
    acaoDoi.addEventListener('click', () => { buscarPorDoi(true); });

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar produção');

    function atualizar() {
      filtrarSubtipos();
      aplicarPlaceholdersSubtipo();

      if (selFase && selFase.value === 'EXECUCAO_VIGENCIA' && selCredito && !selCredito.value) {
        definirValor(selCredito, 'sim');
      }

      if (acaoDoi) {
        acaoDoi.hidden = !extrairDoi(inpDoi && inpDoi.value);
      }

      if (dicaPpg) {
        const p = lerPpg(selPpg);
        dicaPpg.textContent = p ? [p.ies, p.nota ? tr('nota %{nota}', { nota: p.nota }) : ''].filter(Boolean).join(' · ') : '';
        dicaPpg.hidden = !dicaPpg.textContent;
      }

      const ehVeicInt = selVeicInt && selVeicInt.value === 'sim';
      subPaisVeic.hidden = !ehVeicInt;
      if (lPaisVeic) lPaisVeic.style.display = ehVeicInt ? '' : 'none';

      if (dicaPaisVeic) {
        const p = ehVeicInt ? resolverPais(inpPaisVeic && inpPaisVeic.value) : null;
        if (p) {
          dicaPaisVeic.textContent = [p.nome + ' (' + p.iso2 + ')', p.regiao, p.brics ? 'BRICS' : ''].filter(Boolean).join(' · ');
          dicaPaisVeic.hidden = false;
        } else {
          dicaPaisVeic.textContent = '';
          dicaPaisVeic.hidden = true;
        }
      }

      const listaCoaut = resolverPaisesLista(inpPaisesCoaut && inpPaisesCoaut.value);
      if (dicaPaisesCoaut) {
        if (listaCoaut.nomes.length) {
          dicaPaisesCoaut.textContent = tr('Países reconhecidos: %{paises}', { paises: listaCoaut.nomes.join(', ') })
            + (listaCoaut.naoReconhecidos.length
              ? ' · ' + tr('não reconhecido: %{itens}', { itens: listaCoaut.naoReconhecidos.join(', ') })
              : '');
          dicaPaisesCoaut.hidden = false;
        } else if (listaCoaut.apenasBrasil) {
          dicaPaisesCoaut.textContent = tr('Brasil (BR) não conta como coautoria internacional.');
          dicaPaisesCoaut.hidden = false;
        } else {
          dicaPaisesCoaut.textContent = '';
          dicaPaisesCoaut.hidden = true;
        }
      }

      const temCoautTexto = Boolean(inpCoautores && inpCoautores.value.trim());
      const temEvidencia = ehVeicInt || listaCoaut.codigos.length > 0 || temCoautTexto;
      if (lCoautores) {
        lCoautores.classList.toggle('a4f-opcional', ehVeicInt || listaCoaut.codigos.length > 0);
      }
      const mostrarErroD6 = Boolean(selVeicInt && selVeicInt.value === 'nao' && !temEvidencia);
      erroD6.hidden = !mostrarErroD6;
      erroD6.textContent = mostrarErroD6
        ? tr('Sem veículo internacional, informe os coautores estrangeiros ou ao menos um país estrangeiro.')
        : '';

      const temCred = selCredito && selCredito.value === 'sim';
      subCredito.hidden = !temCred;

      const faltam = [];
      const checar = (el, rotulo) => {
        if (!el || !String(el.value || '').trim()) faltam.push(rotulo);
      };
      checar(selIes, tr('IES'));
      checar(selTema, tr('tema estratégico'));
      checar(selFase, tr('fase'));
      checar(selTipoManual, tr('tipo oficial'));
      checar(selCategoria, tr('categoria'));
      checar(inpTitulo, tr('título'));
      checar(inpVeiculo, tr('veículo'));
      const anoNum = inpAno && String(inpAno.value || '').trim();
      if (!anoNum) faltam.push(tr('ano'));
      else if (Number(anoNum) < 2017 || Number(anoNum) > 2031) faltam.push(tr('ano entre 2017 e 2031'));
      checar(selVeicInt, tr('veículo internacional'));
      if (selVeicInt && selVeicInt.value && !temEvidencia) {
        faltam.push(tr('coautoria estrangeira (Critério D6)'));
      }

      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    [selIes, selPpg, selTema].forEach((sel) => {
      if (sel && sel.tagName === 'SELECT') {
        new MutationObserver(() => setTimeout(atualizar, 0)).observe(sel, { childList: true });
      }
    });
    atualizar();
  }

  window.CGT_PRODUCAO_A4 = { ajustar, derivar, temEvidenciaD6 };
})();

(function () {
  'use strict';

  const { campoDe, semAcento, isoDe, anoDe, dica } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const OPCIONAIS = [
    'pais',
    'is_internacional',
    'status',
    'instrumento_formalizacao',
    'data_inicio',
    'data_fim',
    'arquivo_id',
  ];



  function ehBrasil(pais) {
    const p = semAcento(pais);
    return !p || p === 'brasil' || p === 'brazil' || p === 'br';
  }




  function derivar(dados) {
    const out = {};
    const pais = String((dados && dados.pais) || '').trim() || 'Brasil';
    const estrang = !ehBrasil(pais);
    out.pais = pais;
    out.is_internacional = estrang || Boolean(dados && (dados.is_internacional === true || dados.is_internacional === 'sim'));
    const ano = anoDe(dados && dados.data_inicio);
    out.ano = ano || null;
    if (!dados || !String(dados.data_inicio || '').trim()) out.data_inicio = null;
    if (!dados || !String(dados.data_fim || '').trim()) out.data_fim = null;
    if (!dados || !String(dados.instrumento_formalizacao || '').trim()) out.instrumento_formalizacao = null;
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('setor-nao-academico-a4')) return;
    opts = opts || {};
    form.classList.add('setor-nao-academico-a4', 'a4-familias');

    const REGIOES = {
      AFRICA: tr('África'),
      AMERICA_NORTE: tr('América do Norte'),
      AMERICA_LATINA_CARIBE: tr('América Latina e Caribe'),
      AMERICA_SUL: tr('América Latina e Caribe'),
      ASIA: tr('Ásia'),
      EUROPA: tr('Europa'),
      OCEANIA: tr('Oceania'),
    };

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Parceria com o setor não acadêmico');
    form.insertBefore(h1, form.firstChild);
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('select, input:not([type="hidden"]):not(.fc-data-picker), textarea');
    const segmentar = (l) => {
      const sel = l && l.querySelector('select');
      if (sel && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
      return sel;
    };

    const f1 = fam();
    const inpNome = controle(mover(f1, 'nome_entidade'));
    const p1 = par('a4f-par--vinculo');
    const selIes = controle(mover(p1, 'instituicao_id'));
    const selTema = controle(mover(p1, 'tema_id'));
    f1.appendChild(p1);
    const lTipo = mover(f1, 'tipo_entidade');
    if (lTipo) lTipo.classList.add('a4f-campo-medio');
    const selTipo = controle(lTipo);

    const f2 = fam();
    const p2 = par('a4f-par--programa');
    const lPais = mover(p2, 'pais');
    const lIntl = mover(p2, 'is_internacional');
    const selIntl = segmentar(lIntl);
    f2.appendChild(p2);
    const selPais = controle(lPais);
    const dicaPais = lPais ? dica(lPais, '') : null;

    const f3 = fam();
    const lEixos = mover(f3, 'eixos_atuacao');
    const chkEixos = lEixos ? lEixos.querySelector('.fc-check[data-campo="eixos_atuacao"]') : null;
    const selStatus = segmentar(mover(f3, 'status'));
    const lInstr = mover(f3, 'instrumento_formalizacao');
    if (lInstr) lInstr.classList.add('a4f-campo-medio');

    const p3 = par('a4f-par--vigencia');
    const lIni = mover(p3, 'data_inicio');
    const lFim = mover(p3, 'data_fim');
    f3.appendChild(p3);
    const inpIni = controle(lIni);
    const inpFim = controle(lFim);
    const dicaAno = lIni ? dica(lIni, '') : null;

    const erroDatas = document.createElement('span');
    erroDatas.className = 'a4f-erro';
    erroDatas.setAttribute('role', 'alert');
    erroDatas.hidden = true;
    p3.insertAdjacentElement('afterend', erroDatas);

    const f4 = fam();
    const lJust = mover(f4, 'justificativa');
    const txtJust = controle(lJust);
    const erroJust = document.createElement('span');
    erroJust.className = 'a4f-erro';
    erroJust.setAttribute('role', 'alert');
    erroJust.hidden = true;
    if (lJust) f4.appendChild(erroJust);
    mover(f4, 'arquivo_id');

    Array.from(grade.children).forEach((resto) => {
      if (!resto.classList.contains('fc-secao-titulo')) f4.appendChild(resto);
    });
    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3, f4].forEach((f) => grade.appendChild(f));

    OPCIONAIS.forEach((n) => {
      const l = campoDe(form, n);
      if (l) l.classList.add('a4f-opcional');
    });

    // Defaults em cadastro novo
    if (!opts.id) {
      if (selStatus && !selStatus.value) {
        selStatus.value = 'ativa';
        selStatus.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (selIntl && !selIntl.value) {
        selIntl.value = 'nao';
        selIntl.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (selPais && !selPais.value) {
        selPais.value = 'Brasil';
      }
    }

    let paises = null;
    if (window.CGT_LISTAS && typeof window.CGT_LISTAS.paises === 'function') {
      Promise.resolve(window.CGT_LISTAS.paises()).then((l) => {
        paises = Array.isArray(l) ? l : null;
        atualizar();
      }).catch(() => {});
    }

    function leituraPais(nome) {
      if (!nome || ehBrasil(nome)) return '';
      if (!paises) return tr('Sede fora do Brasil: marcada como internacional.');
      const k = semAcento(nome);
      const p = paises.filter((x) => semAcento(x.nome) === k || semAcento(x.nome_en) === k)[0];
      if (!p) return tr('Sede fora do Brasil: marcada como internacional.');
      const reg = REGIOES[String(p.regiao || '').toUpperCase()] || '';
      return [reg, p.brics ? 'BRICS' : tr('fora do BRICS'), tr('marcada como internacional')].filter(Boolean).join(' · ');
    }

    // Quando país passa para fora do Brasil, marca internacional automaticamente.
    let ultimoPais = selPais ? selPais.value : '';
    function sincronizarPaisIntl() {
      if (!selPais || !selIntl) return;
      const atual = selPais.value;
      if (!ehBrasil(atual) && selIntl.value !== 'sim') {
        selIntl.value = 'sim';
        selIntl.dispatchEvent(new Event('change', { bubbles: true }));
      } else if (ehBrasil(atual) && !ehBrasil(ultimoPais) && selIntl.value === 'sim') {
        selIntl.value = 'nao';
        selIntl.dispatchEvent(new Event('change', { bubbles: true }));
      }
      ultimoPais = atual;
    }

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar parceria');

    function atualizar() {
      sincronizarPaisIntl();

      if (dicaPais) {
        const lido = leituraPais(selPais && selPais.value);
        dicaPais.textContent = lido || (ehBrasil(selPais && selPais.value)
          ? tr('No Brasil: marque "Sim" ao lado apenas para organismos internacionais (ex.: UNESCO, ACNUR).')
          : '');
        dicaPais.hidden = !dicaPais.textContent;
      }

      if (dicaAno) {
        const ano = anoDe(inpIni && inpIni.value);
        dicaAno.textContent = ano ? tr('Entra em %{ano}.', { ano }) : '';
        dicaAno.hidden = !dicaAno.textContent;
      }

      const isoIni = isoDe(inpIni && inpIni.value);
      const isoFim = isoDe(inpFim && inpFim.value);
      const datasInv = !!(isoIni && isoFim && isoFim < isoIni);
      if (lFim) lFim.classList.toggle('a4f-invalido', datasInv);
      erroDatas.hidden = !datasInv;
      erroDatas.textContent = datasInv ? tr('A data de término não pode ser anterior ao início.') : '';

      const justTxt = String((txtJust && txtJust.value) || '').trim();
      const justCurta = justTxt.length > 0 && justTxt.length < 5;
      if (lJust) lJust.classList.toggle('a4f-invalido', justCurta);
      erroJust.hidden = !justCurta;
      erroJust.textContent = justCurta ? tr('Escreva ao menos 5 caracteres na justificativa.') : '';

      const faltam = [];
      const checar = (el, rotulo) => {
        if (!el || !String(el.value || '').trim()) faltam.push(rotulo);
      };
      checar(inpNome, tr('nome da entidade'));
      checar(selIes, tr('IES'));
      checar(selTema, tr('tema estratégico'));
      checar(selTipo, tr('classificação'));
      const temEixo = Boolean(chkEixos && chkEixos.querySelector('input[type="checkbox"]:checked'));
      if (!temEixo) faltam.push(tr('ao menos um eixo de atuação'));
      if (datasInv) faltam.push(tr('datas válidas'));
      if (justTxt.length < 5) faltam.push(tr('justificativa'));

      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    [selIes, selTema, selPais].forEach((sel) => {
      if (sel && sel.tagName === 'SELECT') {
        new MutationObserver(() => {
          if (sel === selPais && !sel.value && !opts.id) sel.value = 'Brasil';
          setTimeout(atualizar, 0);
        }).observe(sel, { childList: true });
      }
    });
    atualizar();
  }

  window.CGT_SETOR_NAO_ACADEMICO_A4 = { ajustar, derivar };
})();

(function () {
  'use strict';

  const { campoDe, dica } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const OPCIONAIS = [
    'ano',
    'autores',
    'parceiro_id',
    'nome_parceiro',
    'arquivo_id',
  ];



  function derivar(dados) {
    const out = {};
    if (!dados || !String(dados.parceiro_id || '').trim()) out.parceiro_id = null;
    if (!dados || !String(dados.nome_parceiro || '').trim()) out.nome_parceiro = null;
    if (!dados || !String(dados.autores || '').trim()) out.autores = null;
    if (dados && dados.ano !== undefined && dados.ano !== null && dados.ano !== '') {
      const n = parseInt(dados.ano, 10);
      out.ano = Number.isFinite(n) ? n : null;
    } else {
      out.ano = null;
    }
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('producao-impacto-a4')) return;
    opts = opts || {};
    const valores = opts.valores || {};
    form.classList.add('producao-impacto-a4', 'a4-familias');

    const ROTULO_TIPO_PARCEIRO = {
      EMPRESA: tr('Empresa'),
      GOVERNO: tr('Governo'),
      SOCIEDADE_CIVIL: tr('Sociedade civil'),
      POLO_INOVACAO: tr('Polo de inovação'),
      POLO_DESENVOLVIMENTO: tr('Polo de desenvolvimento'),
      TERCEIRO_SETOR: tr('Terceiro setor'),
      INSTITUICAO_CULTURAL: tr('Instituição cultural'),
    };

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Produção de impacto na sociedade');
    form.insertBefore(h1, form.firstChild);
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('select, input:not([type="hidden"]):not(.fc-data-picker), textarea');

    const f1 = fam();
    const inpTitulo = controle(mover(f1, 'titulo'));
    const p1 = par('a4f-par--rede');
    const selTipo = controle(mover(p1, 'tipo_producao'));
    const lAno = mover(p1, 'ano');
    const inpAno = controle(lAno);
    f1.appendChild(p1);

    const f2 = fam();
    const p2 = par('a4f-par--vinculo');
    const selIes = controle(mover(p2, 'instituicao_id'));
    const selTema = controle(mover(p2, 'tema_id'));
    f2.appendChild(p2);
    mover(f2, 'autores');

    const f3 = fam();
    const lParc = mover(f3, 'parceiro_id');
    const selParc = controle(lParc);
    const dicaParc = lParc ? dica(lParc, '') : null;
    const inpNomeParc = controle(mover(f3, 'nome_parceiro'));

    const f4 = fam();
    const txtImpacto = controle(mover(f4, 'impacto_gerado'));
    mover(f4, 'arquivo_id');

    Array.from(grade.children).forEach((resto) => {
      if (!resto.classList.contains('fc-secao-titulo')) f4.appendChild(resto);
    });
    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3, f4].forEach((f) => grade.appendChild(f));

    OPCIONAIS.forEach((n) => {
      const l = campoDe(form, n);
      if (l) l.classList.add('a4f-opcional');
    });

    if (!opts.id && selTipo && !selTipo.value) {
      selTipo.value = 'tecnica';
    }

    // Carrega parceiros cadastrados na rede para popular parceiro_id
    const mapaParceiros = new Map();
    const rede = (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede())
      || (window.CGT && window.CGT.REDE)
      || new URLSearchParams(window.location.search).get('rede')
      || '';

    if (selParc && rede) {
      const token = localStorage.getItem('cgt_token');
      fetch('/api/impacto/' + encodeURIComponent(rede) + '/parceiros', {
        credentials: 'include',
        headers: token ? { Authorization: 'Bearer ' + token } : {},
      })
        .then((r) => (r.ok ? r.json() : []))
        .then((lista) => {
          const arr = (Array.isArray(lista) ? lista : [])
            .filter((p) => p && p.id && p.nome_entidade)
            .slice()
            .sort((a, b) => String(a.nome_entidade).localeCompare(String(b.nome_entidade), 'pt-BR'));
          const atual = selParc.value || valores.parceiro_id || '';
          selParc.innerHTML = '<option value="">' + tr('Selecione a parceria (opcional)…') + '</option>';
          arr.forEach((p) => {
            const idStr = String(p.id);
            mapaParceiros.set(idStr, p);
            const opt = document.createElement('option');
            opt.value = idStr;
            opt.textContent = p.nome_entidade + (p.instituicao_id ? ' — ' + p.instituicao_id : '');
            if (idStr === String(atual)) opt.selected = true;
            selParc.appendChild(opt);
          });
          if (atual && !mapaParceiros.has(String(atual))) {
            const opt = document.createElement('option');
            opt.value = String(atual);
            opt.textContent = valores.nome_parceiro || String(atual);
            opt.selected = true;
            selParc.appendChild(opt);
          }
          if (atual) selParc.value = String(atual);
          atualizar();
        })
        .catch(() => {});
    }

    if (selParc) {
      selParc.addEventListener('change', () => {
        const p = mapaParceiros.get(String(selParc.value || ''));
        if (p && inpNomeParc && !inpNomeParc.value.trim()) {
          inpNomeParc.value = p.nome_entidade || '';
        }
      });
    }

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar produção');

    function atualizar() {
      if (dicaParc) {
        const p = mapaParceiros.get(String((selParc && selParc.value) || ''));
        if (p) {
          const tipo = ROTULO_TIPO_PARCEIRO[String(p.tipo_entidade || '').toUpperCase()] || p.tipo_entidade || '';
          dicaParc.textContent = [p.instituicao_id, tipo, p.pais].filter(Boolean).join(' · ');
          dicaParc.hidden = false;
        } else {
          dicaParc.textContent = '';
          dicaParc.hidden = true;
        }
      }

      const anoTxt = String((inpAno && inpAno.value) || '').trim();
      const anoNum = anoTxt ? Number(anoTxt) : null;
      const anoInv = Boolean(anoTxt && (!Number.isInteger(anoNum) || anoNum < 2017 || anoNum > 2031));
      if (lAno) lAno.classList.toggle('a4f-invalido', anoInv);

      const faltam = [];
      const checar = (el, rotulo) => {
        if (!el || !String(el.value || '').trim()) faltam.push(rotulo);
      };
      checar(inpTitulo, tr('título'));
      checar(selTipo, tr('tipo de produção'));
      checar(selIes, tr('IES'));
      checar(selTema, tr('tema estratégico'));
      checar(txtImpacto, tr('impacto gerado'));
      if (anoInv) faltam.push(tr('ano entre 2017 e 2031'));

      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    [selIes, selTema].forEach((sel) => {
      if (sel && sel.tagName === 'SELECT') {
        new MutationObserver(() => setTimeout(atualizar, 0)).observe(sel, { childList: true });
      }
    });
    atualizar();
  }

  window.CGT_PRODUCAO_IMPACTO_A4 = { ajustar, derivar };
})();

(function () {
  'use strict';

  const { campoDe, trocarRotulo, isoDe } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const OPCIONAIS = [
    'ies',
    'tipo',
    'parceiro',
    'reduz_assimetrias',
    'data_inicio',
    'data_fim',
    'prazo',
    'status',
    'progresso',
    'responsavel',
    'responsavel_email',
    'orcamento',
    'descricao',
    'justificativa',
    'objetivos',
    'acoes_inclusao',
    'estrategias_comunicacao_externa',
    'mecanismos_transferencia_conhecimento',
    'ies_participantes',
    'ods',
    'politicas',
    'marco_ano_avaliacao',
    'meta_1_ano',
    'valor_atingido_1_ano',
    'meta_2_ano',
    'valor_atingido_2_ano',
    'meta_3_ano',
    'valor_atingido_3_ano',
    'meta_5_ano',
    'valor_atingido_5_ano',
    'indicadores',
    'arquivo_id',
  ];

  const CAMPOS_METAS_NUM = [
    'meta_2_ano',
    'valor_atingido_2_ano',
    'meta_5_ano',
    'valor_atingido_5_ano',
    'meta_1_ano',
    'valor_atingido_1_ano',
    'meta_3_ano',
    'valor_atingido_3_ano',
  ];




  function dica(pai, texto, classe) {
    if (!pai) return null;
    const existente = Array.from(pai.children).find((el) => el.classList && el.classList.contains('fc-dica-campo'));
    if (existente) {
      existente.className = 'a4f-dica' + (classe ? ' ' + classe : '');
      existente.textContent = texto;
      return existente;
    }
    const sm = document.createElement('small');
    sm.className = 'a4f-dica' + (classe ? ' ' + classe : '');
    sm.textContent = texto;
    pai.appendChild(sm);
    return sm;
  }

  function par(classe, ...itens) {
    const els = itens.filter(Boolean);
    if (!els.length) return null;
    if (els.length === 1) return els[0];
    const div = document.createElement('div');
    div.className = 'a4f-par ' + classe;
    els.forEach((el) => div.appendChild(el));
    return div;
  }

  function expansivel(titulo, grupo, abertoInicial, ...itens) {
    const els = itens.filter(Boolean);
    if (!els.length) return null;
    const det = document.createElement('details');
    det.className = 'a4f-expansivel';
    if (grupo) det.dataset.grupo = grupo;
    if (abertoInicial) det.open = true;
    const sum = document.createElement('summary');
    sum.textContent = titulo;
    det.appendChild(sum);
    const corpo = document.createElement('div');
    corpo.className = 'a4f-expansivel-corpo';
    els.forEach((el) => corpo.appendChild(el));
    det.appendChild(corpo);
    return det;
  }

  function temConteudo(el) {
    if (!el) return false;
    const ctrl = el.querySelector('input, select, textarea');
    return !!(ctrl && String(ctrl.value || '').trim() !== '');
  }

  function derivar(dados) {
    const out = {};
    if (dados && !dados.tema_nome && dados.tema) {
      out.tema_nome = String(dados.tema).trim();
    }
    if (dados && typeof dados.reduz_assimetrias === 'string') {
      out.reduz_assimetrias = dados.reduz_assimetrias === 'sim' || dados.reduz_assimetrias === 'true';
    }
    if (dados && Array.isArray(dados.ods)) {
      out.ods = dados.ods
        .map((n) => parseInt(n, 10))
        .filter((n) => Number.isFinite(n));
    }
    if (dados && typeof dados.marco_ano_avaliacao === 'string' && !dados.marco_ano_avaliacao.trim()) {
      out.marco_ano_avaliacao = null;
    }
    CAMPOS_METAS_NUM.forEach((k) => {
      if (dados && dados[k] === '') out[k] = null;
    });
    if (dados && dados.progresso === '') {
      out.progresso = 0;
    }
    if (dados && !String(dados.arquivo_id || '').trim()) {
      out.arquivo_id = null;
    }
    if (dados && typeof dados.responsavel === 'string') {
      const rLimpo = dados.responsavel.trim();
      out.responsavel = rLimpo || null;
    }
    if (dados && typeof dados.responsavel_email === 'string') {
      const eLimpo = dados.responsavel_email.trim().toLowerCase();
      out.responsavel_email = eLimpo || null;
    }
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form.fc-form');
    if (!form) return;
    opts = opts || {};
    form.classList.add('a4-familias');

    const ROTULOS_TRAD = {
      tema_nome: tr('Tema estratégico'),
      titulo: tr('Título da ação'),
      ies: tr('IES responsável'),
      tipo: tr('Tipo de ação'),
      parceiro: tr('Instituição estrangeira parceira'),
      reduz_assimetrias: tr('Redução de assimetrias regionais'),
      data_inicio: tr('Início'),
      data_fim: tr('Término previsto'),
      prazo: tr('Prazo'),
      status: tr('Situação'),
      progresso: tr('Progresso (%)'),
      responsavel: tr('Responsável pela ação'),
      responsavel_email: tr('E-mail do responsável (avisos)'),
      orcamento: tr('Orçamento previsto'),
      justificativa_nao_execucao: tr('Justificativa de não execução'),
      descricao: tr('Descrição da ação'),
      justificativa: tr('Justificativa estratégica'),
      objetivos: tr('Objetivos e metas estratégicas'),
      acoes_inclusao: tr('Ações afirmativas, redução de assimetrias e inclusão'),
      estrategias_comunicacao_externa: tr('Estratégias de comunicação externa'),
      mecanismos_transferencia_conhecimento: tr('Mecanismos de transferência de conhecimento'),
      ies_participantes: tr('IES participantes na ação'),
      ods: tr('ODS vinculados'),
      politicas: tr('Políticas nacionais (Anexo IV)'),
      marco_ano_avaliacao: tr('Marco de avaliação'),
      meta_1_ano: tr('Meta quantitativa (1º ano)'),
      valor_atingido_1_ano: tr('Valor atingido (1º ano)'),
      meta_2_ano: tr('Meta quantitativa (2º ano)'),
      valor_atingido_2_ano: tr('Valor atingido (2º ano)'),
      meta_3_ano: tr('Meta quantitativa (3º ano)'),
      valor_atingido_3_ano: tr('Valor atingido (3º ano)'),
      meta_5_ano: tr('Meta quantitativa (5º ano)'),
      valor_atingido_5_ano: tr('Valor atingido (5º ano)'),
      indicadores: tr('Indicadores e metas'),
      arquivo_id: tr('PDF comprobatório'),
    };

    const grade = form.querySelector('.fc-grade');
    const acoes = form.querySelector('.mb-acoes');
    if (!grade) return;

    const tituloPage = document.createElement('h1');
    tituloPage.className = 'a4f-titulo';
    tituloPage.textContent = opts.id ? tr('Editar ação do plano de ação') : tr('Cadastrar ação do plano de ação');
    form.insertBefore(tituloPage, grade);

    if (opts.temaFixo) {
      const subTema = document.createElement('p');
      subTema.className = 'a4f-dica';
      subTema.style.margin = '6px 0 0';
      subTema.textContent = tr('Tema estratégico: %{tema}', { tema: opts.temaFixo });
      form.insertBefore(subTema, grade);
    }

    const els = {};
    Object.keys(ROTULOS_TRAD).forEach((nome) => {
      const el = campoDe(form, nome);
      if (!el) return;
      els[nome] = el;
      trocarRotulo(el, ROTULOS_TRAD[nome]);
      if (OPCIONAIS.includes(nome)) el.classList.add('a4f-opcional');
    });

    if (els.ies) dica(els.ies, tr('Quem executa a ação — coordenadora e associadas cadastram no mesmo tema.'));
    if (els.prazo) dica(els.prazo, tr('Data-limite — referência para cálculo de atraso.'));
    if (els.orcamento) dica(els.orcamento, tr('Calculado a partir das dotações em Orçamento.'));
    if (els.justificativa_nao_execucao) dica(els.justificativa_nao_execucao, tr('Obrigatória quando a ação estiver cancelada ou em andamento com progresso abaixo de 100%.'));
    if (els.responsavel) dica(els.responsavel, tr('Opcional — pesquise por membro da rede ou informe o nome.'));
    const dicaRespEmail = els.responsavel_email
      ? dica(els.responsavel_email, tr('Opcional — se informado, o responsável passa a receber avisos por e-mail e notificações de prazos.'))
      : null;
    if (els.meta_2_ano) dica(els.meta_2_ano, tr('Base para o gatilho >= 80% no 2º ano.'));
    if (els.meta_5_ano) dica(els.meta_5_ano, tr('Base para a avaliação final >= 80% no 5º ano.'));
    if (els.indicadores) dica(els.indicadores, tr('No quantitativo informe números; no qualitativo descreva a meta.'));

    const erroDatas = document.createElement('div');
    erroDatas.className = 'a4f-erro';
    erroDatas.hidden = true;

    const erroProgresso = document.createElement('div');
    erroProgresso.className = 'a4f-erro';
    erroProgresso.hidden = true;

    const erroMetas = document.createElement('div');
    erroMetas.className = 'a4f-erro';
    erroMetas.hidden = true;

    const erroMetas13 = document.createElement('div');
    erroMetas13.className = 'a4f-erro';
    erroMetas13.hidden = true;

    const erroRespEmail = document.createElement('div');
    erroRespEmail.className = 'a4f-erro';
    erroRespEmail.hidden = true;

    const familias = [];

    // 1. Identificação da ação (inclui responsável opcional já na criação)
    familias.push([
      els.tema_nome,
      els.titulo,
      par('a4f-par--plano-exec', els.ies, els.tipo),
      par('a4f-par--plano-parceria', els.parceiro, els.reduz_assimetrias),
      par('a4f-par--plano-resp-acao', els.responsavel, els.responsavel_email),
      erroRespEmail,
    ]);

    // 2. Cronograma
    const linhaDatas = els.prazo
      ? par('a4f-par--plano-datas3', els.data_inicio, els.data_fim, els.prazo)
      : par('a4f-par--plano-datas', els.data_inicio, els.data_fim);
    familias.push([linhaDatas, erroDatas]);

    // 3. Acompanhamento (apenas em edição)
    const subJust = els.justificativa_nao_execucao ? document.createElement('div') : null;
    if (subJust && els.justificativa_nao_execucao) {
      subJust.className = 'a4f-sub';
      subJust.appendChild(els.justificativa_nao_execucao);
    }
    if (els.status || els.progresso || els.orcamento || subJust) {
      familias.push([
        par('a4f-par--plano-status', els.status, els.progresso),
        erroProgresso,
        els.orcamento,
        subJust,
      ]);
    }

    // 4. Descrição e detalhamento estratégico adicional (expansível)
    const estrategiaCampos = [
      els.justificativa,
      els.objetivos,
      els.acoes_inclusao,
      els.estrategias_comunicacao_externa,
      els.mecanismos_transferencia_conhecimento,
    ].filter(Boolean);
    const estrategiaAberta = estrategiaCampos.some(temConteudo);
    const grupoEstrategia = expansivel(
      tr('Detalhamento estratégico adicional (justificativa, objetivos, inclusão e comunicação)'),
      'estrategia-capes',
      estrategiaAberta,
      ...estrategiaCampos
    );
    if (els.descricao || grupoEstrategia) {
      familias.push([els.descricao, grupoEstrategia]);
    }

    // 5. Alinhamento e participação
    if (els.ies_participantes || els.ods || els.politicas) {
      familias.push([els.ies_participantes, els.ods, els.politicas]);
    }

    // 6. Indicadores e metas (2º e 5º ano principais + grupo expansível para 1º e 3º ano)
    const metas13Itens = opts.id
      ? [
          par('a4f-par--plano-metas', els.meta_1_ano, els.valor_atingido_1_ano),
          par('a4f-par--plano-metas', els.meta_3_ano, els.valor_atingido_3_ano),
        ]
      : [par('a4f-par--plano-metas', els.meta_1_ano, els.meta_3_ano)];
    const metas13Aberto = [
      els.meta_1_ano,
      els.valor_atingido_1_ano,
      els.meta_3_ano,
      els.valor_atingido_3_ano,
    ].some(temConteudo);
    const grupoMetas13 = expansivel(
      tr('Metas anuais adicionais (1º e 3º ano)'),
      'metas-1-3',
      metas13Aberto,
      ...metas13Itens,
      erroMetas13
    );

    const metasPrincipais = opts.id
      ? [
          par('a4f-par--plano-metas', els.meta_2_ano, els.valor_atingido_2_ano),
          par('a4f-par--plano-metas', els.meta_5_ano, els.valor_atingido_5_ano),
        ]
      : [par('a4f-par--plano-metas', els.meta_2_ano, els.meta_5_ano)];

    familias.push([
      els.marco_ano_avaliacao,
      ...metasPrincipais,
      erroMetas,
      grupoMetas13,
      els.indicadores,
    ]);

    // 7. Evidência documental
    if (els.arquivo_id) {
      familias.push([els.arquivo_id]);
    }

    grade.innerHTML = '';
    familias.forEach((itens) => {
      const lista = itens.filter(Boolean);
      if (!lista.length) return;
      const fam = document.createElement('div');
      fam.className = 'a4f-familia';
      lista.forEach((el) => fam.appendChild(el));
      grade.appendChild(fam);
    });

    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (acoes) acoes.insertBefore(resumo, acoes.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar ação');

    const selTema = form.elements['tema_nome'] || form.elements['tema_id'];
    const inpTitulo = form.elements['titulo'];
    const inpIni = form.elements['data_inicio'];
    const inpFim = form.elements['data_fim'];
    const selStatus = form.elements['status'];
    const inpProg = form.elements['progresso'];
    const txtJust = form.elements['justificativa_nao_execucao'];
    const inpResp = form.elements['responsavel'];
    const inpRespEmail = form.elements['responsavel_email'];
    const RE_EMAIL_PLANO = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

    // Autocomplete opcional de membros da rede para responsável + e-mail de avisos
    let membrosRede = [];
    const redeAtiva = opts.rede || (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede()) || '';
    let dlMembrosNome = null;
    let dlMembrosEmail = null;
    if (inpResp) {
      dlMembrosNome = document.createElement('datalist');
      dlMembrosNome.id = 'a4f-dl-resp-nome-' + Math.random().toString(36).slice(2, 7);
      inpResp.setAttribute('list', dlMembrosNome.id);
      inpResp.setAttribute('autocomplete', 'off');
      inpResp.insertAdjacentElement('afterend', dlMembrosNome);
    }
    if (inpRespEmail) {
      dlMembrosEmail = document.createElement('datalist');
      dlMembrosEmail.id = 'a4f-dl-resp-email-' + Math.random().toString(36).slice(2, 7);
      inpRespEmail.setAttribute('list', dlMembrosEmail.id);
      inpRespEmail.setAttribute('autocomplete', 'off');
      inpRespEmail.insertAdjacentElement('afterend', dlMembrosEmail);
    }

    function popularDatalistMembros() {
      const ativos = membrosRede.filter((m) => m && m.ativo !== false && m.email);
      if (dlMembrosNome) {
        dlMembrosNome.innerHTML = '';
        ativos.forEach((m) => {
          const nomeM = String(m.nome || '').trim();
          if (!nomeM) return;
          const opt = document.createElement('option');
          opt.value = nomeM;
          opt.label = [m.email, m.ies_origem || m.ies].filter(Boolean).join(' · ');
          dlMembrosNome.appendChild(opt);
        });
      }
      if (dlMembrosEmail) {
        dlMembrosEmail.innerHTML = '';
        ativos.forEach((m) => {
          const emailM = String(m.email || '').trim().toLowerCase();
          if (!emailM) return;
          const opt = document.createElement('option');
          opt.value = emailM;
          opt.label = [m.nome, m.ies_origem || m.ies].filter(Boolean).join(' · ');
          dlMembrosEmail.appendChild(opt);
        });
      }
    }

    if (redeAtiva && (inpResp || inpRespEmail) && typeof fetch === 'function') {
      const token = localStorage.getItem('cgt_token');
      fetch('/api/membros/' + encodeURIComponent(redeAtiva), {
        headers: token ? { Authorization: 'Bearer ' + token } : {},
      })
        .then((r) => (r.ok ? r.json() : []))
        .then((lista) => {
          membrosRede = Array.isArray(lista) ? lista : [];
          popularDatalistMembros();
        })
        .catch(() => {});
    }

    if (inpResp && inpRespEmail) {
      inpResp.addEventListener('change', () => {
        const val = String(inpResp.value || '').trim().toLowerCase();
        if (!val) return;
        const matches = membrosRede.filter(
          (m) => m && m.ativo !== false && String(m.nome || '').trim().toLowerCase() === val
        );
        if (matches.length === 1 && matches[0].email) {
          inpRespEmail.value = String(matches[0].email).trim().toLowerCase();
          atualizar();
        }
      });
      inpRespEmail.addEventListener('change', () => {
        const val = String(inpRespEmail.value || '').trim().toLowerCase();
        if (!val) return;
        const achado = membrosRede.find(
          (m) => m && m.ativo !== false && String(m.email || '').trim().toLowerCase() === val
        );
        if (achado && achado.nome && !String(inpResp.value || '').trim()) {
          inpResp.value = String(achado.nome).trim();
        }
      });
    }

    function numeroInvalido(nome, min, max) {
      const el = form.elements[nome];
      if (!el) return false;
      const raw = String(el.value || '').trim();
      if (!raw) return false;
      const n = Number(raw);
      if (!Number.isFinite(n)) return true;
      if (min !== undefined && n < min) return true;
      if (max !== undefined && n > max) return true;
      return false;
    }

    function atualizar() {
      const isoIni = isoDe(inpIni && inpIni.value);
      const isoFim = isoDe(inpFim && inpFim.value);
      const datasInv = !!(isoIni && isoFim && isoFim < isoIni);
      if (els.data_fim) els.data_fim.classList.toggle('a4f-invalido', datasInv);
      erroDatas.hidden = !datasInv;
      erroDatas.textContent = datasInv ? tr('O término previsto não pode ser anterior ao início.') : '';

      const progInv = numeroInvalido('progresso', 0, 100);
      if (els.progresso) els.progresso.classList.toggle('a4f-invalido', progInv);
      erroProgresso.hidden = !progInv;
      erroProgresso.textContent = progInv ? tr('O progresso deve ficar entre 0% e 100%.') : '';

      const metasPrincKeys = ['meta_2_ano', 'valor_atingido_2_ano', 'meta_5_ano', 'valor_atingido_5_ano'];
      const metasPrincInv = metasPrincKeys.some((k) => {
        const inv = numeroInvalido(k, 0);
        if (els[k]) els[k].classList.toggle('a4f-invalido', inv);
        return inv;
      });
      erroMetas.hidden = !metasPrincInv;
      erroMetas.textContent = metasPrincInv ? tr('As metas e valores atingidos devem ser maiores ou iguais a zero.') : '';

      const metas13Keys = ['meta_1_ano', 'valor_atingido_1_ano', 'meta_3_ano', 'valor_atingido_3_ano'];
      const metas13Inv = metas13Keys.some((k) => {
        const inv = numeroInvalido(k, 0);
        if (els[k]) els[k].classList.toggle('a4f-invalido', inv);
        return inv;
      });
      erroMetas13.hidden = !metas13Inv;
      erroMetas13.textContent = metas13Inv ? tr('As metas e valores atingidos devem ser maiores ou iguais a zero.') : '';
      if (metas13Inv && grupoMetas13) grupoMetas13.open = true;

      if (subJust && els.justificativa_nao_execucao && txtJust) {
        const precisaJust = !els.justificativa_nao_execucao.hidden && txtJust.required;
        subJust.hidden = !precisaJust;
        els.justificativa_nao_execucao.classList.toggle('a4f-opcional', !precisaJust);
      }

      const emailRespVal = inpRespEmail ? String(inpRespEmail.value || '').trim() : '';
      const emailRespInv = Boolean(emailRespVal && !RE_EMAIL_PLANO.test(emailRespVal));
      if (els.responsavel_email) els.responsavel_email.classList.toggle('a4f-invalido', emailRespInv);
      erroRespEmail.hidden = !emailRespInv;
      erroRespEmail.textContent = emailRespInv ? tr('Informe um e-mail válido para o responsável pela ação.') : '';
      if (dicaRespEmail) {
        if (emailRespVal && !emailRespInv) {
          dicaRespEmail.textContent = tr('Avisos ativos: %{email} receberá notificações por e-mail e no sino da plataforma.', {
            email: emailRespVal.toLowerCase(),
          });
        } else {
          dicaRespEmail.textContent = tr('Opcional — se informado, o responsável passa a receber avisos por e-mail e notificações de prazos.');
        }
      }

      const faltam = [];
      if (selTema && !opts.temaFixo && !String(selTema.value || '').trim()) {
        faltam.push(tr('tema estratégico'));
      }
      if (!inpTitulo || !String(inpTitulo.value || '').trim()) {
        faltam.push(tr('título da ação'));
      }
      if (datasInv) faltam.push(tr('datas válidas'));
      if (progInv) faltam.push(tr('progresso de 0 a 100%'));
      if (metasPrincInv || metas13Inv) faltam.push(tr('metas não negativas'));
      if (emailRespInv) faltam.push(tr('e-mail válido do responsável'));
      if (txtJust && txtJust.required && !txtJust.disabled && !String(txtJust.value || '').trim()) {
        faltam.push(tr('justificativa de não execução'));
      }

      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    if (selTema) {
      new MutationObserver(() => setTimeout(atualizar, 0)).observe(selTema, { childList: true });
    }
    if (selStatus) selStatus.addEventListener('change', () => setTimeout(atualizar, 0));
    if (inpProg) inpProg.addEventListener('input', () => setTimeout(atualizar, 0));
    atualizar();
  }

  window.CGT_PLANOS_A4 = { ajustar, derivar };
})();

(function () {
  'use strict';

  const { campoDe, trocarRotulo, isoDe } = __A4;

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const OPCIONAIS = [
    'ies_executora',
    'status',
    'descricao',
    'coordenador',
    'regime_vinculo',
    'data_titulacao_doutorado',
    'ppg_vinculado',
    'coordenador_beneficiario_id',
    'vigencia_inicio',
    'vigencia_fim',
    'numero_auxpe',
    'arquivo_id',
  ];

  function cpfValido(cpfStr) {
    const dig = String(cpfStr || '').replace(/\D/g, '');
    if (dig.length !== 11 || /^(\d)\1{10}$/.test(dig)) return false;
    for (let t = 9; t < 11; t++) {
      let soma = 0;
      for (let i = 0; i < t; i++) soma += Number(dig[i]) * (t + 1 - i);
      const dv = ((10 * soma) % 11) % 10;
      if (Number(dig[t]) !== dv) return false;
    }
    return true;
  }

  function mascararCpfDigitado(val) {
    const d = String(val || '').replace(/\D/g, '').slice(0, 11);
    if (d.length <= 3) return d;
    if (d.length <= 6) return d.slice(0, 3) + '.' + d.slice(3);
    if (d.length <= 9) return d.slice(0, 3) + '.' + d.slice(3, 6) + '.' + d.slice(6);
    return d.slice(0, 3) + '.' + d.slice(3, 6) + '.' + d.slice(6, 9) + '-' + d.slice(9);
  }




  function dica(pai, texto, classe) {
    if (!pai) return null;
    const existente = Array.from(pai.children).find((el) => el.classList && el.classList.contains('fc-dica-campo'));
    if (existente) {
      existente.className = 'a4f-dica' + (classe ? ' ' + classe : '');
      existente.textContent = texto;
      return existente;
    }
    const sm = document.createElement('small');
    sm.className = 'a4f-dica' + (classe ? ' ' + classe : '');
    sm.textContent = texto;
    pai.appendChild(sm);
    return sm;
  }

  function par(classe, ...itens) {
    const els = itens.filter(Boolean);
    if (!els.length) return null;
    if (els.length === 1) return els[0];
    const div = document.createElement('div');
    div.className = 'a4f-par ' + classe;
    els.forEach((el) => div.appendChild(el));
    return div;
  }

  function derivar(dados) {
    const out = {};
    if (dados && !dados.tema_id && dados.tema) {
      out.tema_id = String(dados.tema).trim();
    }
    if (dados && typeof dados.coordenador_cpf === 'string' && dados.coordenador_cpf.includes('*')) {
      delete out.coordenador_cpf;
      dados.coordenador_cpf = undefined;
    }
    ['regime_vinculo', 'ppg_vinculado', 'coordenador_beneficiario_id', 'numero_auxpe', 'arquivo_id'].forEach((k) => {
      if (dados && typeof dados[k] === 'string' && !dados[k].trim()) {
        out[k] = null;
      }
    });
    return out;
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form.fc-form');
    if (!form) return;
    opts = opts || {};
    form.classList.add('a4-familias');

    const DECLARACOES = [
      ['declaracao_nacionalidade', tr('Nacionalidade brasileira ou situação regular / visto permanente (inciso I)')],
      ['declaracao_saude', tr('Aptidão física e mental para exercício das atividades do projeto (inciso V)')],
      ['declaracao_militar', tr('Quitação com as obrigações militares, quando aplicável (inciso VI)')],
      ['declaracao_eleitoral', tr('Quitação com as obrigações eleitorais (inciso VII)')],
      ['declaracao_sem_impedimento_saida', tr('Ausência de impedimento legal para se ausentar do país (inciso VIII)')],
      ['declaracao_sem_restricao_cadin', tr('Ausência de restrições na Dívida Ativa da União e no CADIN (inciso IX)')],
      ['declaracao_adimplente_capes', tr('Adimplência junto à CAPES para prestação de contas (inciso IX)')],
    ];

    const ROTULOS = {
      tema_id: tr('Tema estratégico'),
      titulo: tr('Título do projeto'),
      ies_executora: tr('IES executora principal'),
      status: tr('Situação'),
      descricao: tr('Descrição e objetivos'),
      coordenador: tr('Coordenador do projeto'),
      coordenador_cpf: tr('CPF do coordenador'),
      regime_vinculo: tr('Regime de vínculo (Anexo X)'),
      data_titulacao_doutorado: tr('Titulação do doutorado'),
      ppg_vinculado: tr('PPG vinculado'),
      coordenador_beneficiario_id: tr('ID do coordenador em Beneficiários (UUID)'),
      vigencia_inicio: tr('Início da vigência'),
      vigencia_fim: tr('Fim da vigência'),
      numero_auxpe: tr('Número do AUXPE'),
      arquivo_id: tr('Termo / Projeto de cooperação (PDF)'),
    };

    const grade = form.querySelector('.fc-grade');
    const acoes = form.querySelector('.mb-acoes');
    if (!grade) return;

    const tituloPage = document.createElement('h1');
    tituloPage.className = 'a4f-titulo';
    tituloPage.textContent = opts.id ? tr('Editar projeto da rede') : tr('Cadastrar projeto da rede');
    form.insertBefore(tituloPage, grade);

    if (opts.temaFixo) {
      const subTema = document.createElement('p');
      subTema.className = 'a4f-dica';
      subTema.style.margin = '6px 0 0';
      subTema.textContent = tr('Tema estratégico: %{tema}', { tema: opts.temaFixo });
      form.insertBefore(subTema, grade);
    }

    const els = {};
    Object.keys(ROTULOS).forEach((nome) => {
      const el = campoDe(form, nome);
      if (!el) return;
      els[nome] = el;
      trocarRotulo(el, ROTULOS[nome]);
      if (OPCIONAIS.includes(nome)) el.classList.add('a4f-opcional');
    });

    if (els.status) {
      const selSt = els.status.querySelector('select');
      if (selSt && !selSt.value) selSt.value = 'ativo';
      if (selSt && window.CGT_FORM && window.CGT_FORM.segmentado) {
        window.CGT_FORM.segmentado(selSt);
      }
    }

    const inpCpf = form.elements['coordenador_cpf'];
    const cpfMascaradoInicial = !!(opts.id && inpCpf && String(inpCpf.value || '').includes('*'));
    if (els.coordenador_cpf) {
      dica(
        els.coordenador_cpf,
        cpfMascaradoInicial
          ? tr('CPF já registrado em sigilo — informe outro apenas se desejar substituir.')
          : tr('Exigido pelo Anexo X (apenas um projeto por coordenador na rede).')
      );
    }
    if (els.coordenador_beneficiario_id) {
      dica(els.coordenador_beneficiario_id, tr('Opcional — vincule o UUID de beneficiário, se aplicável.'));
    }
    if (els.ppg_vinculado) {
      dica(els.ppg_vinculado, tr('Informe o código Sucupira do PPG (autocomplete pelos PPGs da rede).'));
    }

    const erroCpf = document.createElement('div');
    erroCpf.className = 'a4f-erro';
    erroCpf.hidden = true;

    const erroBenef = document.createElement('div');
    erroBenef.className = 'a4f-erro';
    erroBenef.hidden = true;

    const erroVigencia = document.createElement('div');
    erroVigencia.className = 'a4f-erro';
    erroVigencia.hidden = true;

    // Grupo organizado das 7 declarações do Anexo X
    const boxDecl = document.createElement('div');
    boxDecl.className = 'a4f-declaracoes';
    const topoDecl = document.createElement('div');
    topoDecl.className = 'a4f-declaracoes-topo';
    const rotDecl = document.createElement('span');
    rotDecl.className = 'a4f-declaracoes-rot';
    rotDecl.textContent = tr('Declarações de elegibilidade do coordenador (Anexo X, Cláusula 3ª)');
    const btnTodas = document.createElement('button');
    btnTodas.type = 'button';
    btnTodas.className = 'a4f-link';
    btnTodas.style.fontSize = 'var(--a4-fs-sm, 12.5px)';
    btnTodas.textContent = tr('Marcar todas');
    topoDecl.appendChild(rotDecl);
    topoDecl.appendChild(btnTodas);
    boxDecl.appendChild(topoDecl);

    const listaDecl = document.createElement('div');
    listaDecl.className = 'a4f-declaracoes-lista';
    const declCheckboxes = [];
    DECLARACOES.forEach(([nome, rotTexto]) => {
      const wrap = campoDe(form, nome);
      if (!wrap) return;
      const spanTexto = wrap.querySelector('.fc-checkbox-unico span');
      if (spanTexto) {
        const sufixo = spanTexto.querySelector('.fc-rot-sufixo');
        spanTexto.textContent = rotTexto;
        if (sufixo) spanTexto.appendChild(sufixo);
      }
      const chk = wrap.querySelector('input[type="checkbox"]');
      if (chk) declCheckboxes.push(chk);
      listaDecl.appendChild(wrap);
    });
    boxDecl.appendChild(listaDecl);
    const dicaDecl = dica(boxDecl, '');

    btnTodas.addEventListener('click', () => {
      const marcar = declCheckboxes.some((c) => !c.checked);
      declCheckboxes.forEach((c) => {
        c.checked = marcar;
      });
      atualizar();
    });

    const familias = [
      [
        els.tema_id,
        els.titulo,
        par('a4f-par--proj-ies', els.ies_executora, els.status),
        els.descricao,
      ],
      [
        par('a4f-par--proj-coord', els.coordenador, els.coordenador_cpf),
        erroCpf,
        par('a4f-par--proj-vinculo', els.regime_vinculo, els.data_titulacao_doutorado),
        par('a4f-par--proj-ppg', els.ppg_vinculado, els.coordenador_beneficiario_id),
        erroBenef,
        declCheckboxes.length ? boxDecl : null,
      ],
      [
        par('a4f-par--proj-vigencia', els.vigencia_inicio, els.vigencia_fim, els.numero_auxpe),
        erroVigencia,
        els.arquivo_id,
      ],
    ];

    grade.innerHTML = '';
    familias.forEach((itens) => {
      const lista = itens.filter(Boolean);
      if (!lista.length) return;
      const fam = document.createElement('div');
      fam.className = 'a4f-familia';
      lista.forEach((el) => fam.appendChild(el));
      grade.appendChild(fam);
    });

    // Autocomplete de PPGs da rede em tema_ppgs (filtra por IES quando selecionada)
    const inpPpg = form.elements['ppg_vinculado'];
    const selIes = form.elements['ies_executora'];
    let ppgsRede = [];
    let dlPpg = null;
    if (inpPpg) {
      dlPpg = document.createElement('datalist');
      dlPpg.id = 'a4f-dl-ppgs-rede-' + Math.random().toString(36).slice(2, 7);
      inpPpg.setAttribute('list', dlPpg.id);
      inpPpg.insertAdjacentElement('afterend', dlPpg);
    }

    function atualizarDatalistPpg() {
      if (!dlPpg) return;
      const iesSel = selIes ? String(selIes.value || '').trim().toUpperCase() : '';
      const ordenados = ppgsRede
        .slice()
        .sort((a, b) => {
          const aMatch = iesSel && String(a.ies || '').trim().toUpperCase() === iesSel ? 0 : 1;
          const bMatch = iesSel && String(b.ies || '').trim().toUpperCase() === iesSel ? 0 : 1;
          if (aMatch !== bMatch) return aMatch - bMatch;
          return String(a.nome_ppg || '').localeCompare(String(b.nome_ppg || ''), 'pt-BR');
        });
      const vistos = new Set();
      const ops = [];
      ordenados.forEach((p) => {
        const cod = String(p.codigo_ppg || '').trim();
        if (!cod || vistos.has(cod.toUpperCase())) return;
        vistos.add(cod.toUpperCase());
        const meta = [p.nome_ppg, p.ies, p.nota ? tr('Nota %{nota}', { nota: p.nota }) : ''].filter(Boolean).join(' · ');
        const opt = document.createElement('option');
        opt.value = cod;
        if (meta) opt.label = meta;
        ops.push(opt);
      });
      dlPpg.innerHTML = '';
      ops.forEach((o) => dlPpg.appendChild(o));
    }

    const dicaPpg = els.ppg_vinculado ? els.ppg_vinculado.querySelector('.a4f-dica') : null;
    function atualizarDicaPpg() {
      if (!dicaPpg || !inpPpg) return;
      const val = String(inpPpg.value || '').trim();
      if (!val) {
        dicaPpg.textContent = tr('Opcional — selecione ou digite o código Sucupira de um PPG da rede.');
        return;
      }
      const achado = ppgsRede.find((p) => String(p.codigo_ppg || '').trim().toUpperCase() === val.toUpperCase());
      if (achado) {
        dicaPpg.textContent = [achado.nome_ppg, achado.ies, achado.nota ? tr('Nota %{nota}', { nota: achado.nota }) : ''].filter(Boolean).join(' · ');
      } else if (ppgsRede.length) {
        dicaPpg.textContent = tr('Código não encontrado na lista carregada de PPGs da rede.');
      }
    }

    const rede = opts.rede || (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede()) || '';
    if (rede && inpPpg && typeof fetch === 'function') {
      const token = localStorage.getItem('cgt_token');
      fetch('/api/rede/' + encodeURIComponent(rede) + '/tema_ppgs', {
        headers: token ? { Authorization: 'Bearer ' + token } : {},
      })
        .then((r) => (r.ok ? r.json() : []))
        .then((lista) => {
          ppgsRede = Array.isArray(lista) ? lista : [];
          atualizarDatalistPpg();
          atualizarDicaPpg();
        })
        .catch(() => {});
    }

    if (inpCpf) {
      inpCpf.addEventListener('input', () => {
        const raw = String(inpCpf.value || '');
        if (!raw.includes('*')) {
          const formatado = mascararCpfDigitado(raw);
          if (inpCpf.value !== formatado) inpCpf.value = formatado;
        }
      });
    }

    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (acoes) acoes.insertBefore(resumo, acoes.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar projeto');

    const selTema = form.elements['tema_id'];
    const inpTitulo = form.elements['titulo'];
    const inpBenef = form.elements['coordenador_beneficiario_id'];
    const inpIni = form.elements['vigencia_inicio'];
    const inpFim = form.elements['vigencia_fim'];
    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    function atualizar() {
      const cpfTxt = String((inpCpf && inpCpf.value) || '').trim();
      const cpfEhMascara = cpfTxt.includes('*');
      const cpfInvalido = Boolean(cpfTxt && !cpfEhMascara && !cpfValido(cpfTxt));
      if (els.coordenador_cpf) els.coordenador_cpf.classList.toggle('a4f-invalido', cpfInvalido);
      erroCpf.hidden = !cpfInvalido;
      erroCpf.textContent = cpfInvalido ? tr('CPF inválido — confira os 11 dígitos.') : '';

      const benefTxt = String((inpBenef && inpBenef.value) || '').trim();
      const benefInv = Boolean(benefTxt && !UUID_RE.test(benefTxt));
      if (els.coordenador_beneficiario_id) els.coordenador_beneficiario_id.classList.toggle('a4f-invalido', benefInv);
      erroBenef.hidden = !benefInv;
      erroBenef.textContent = benefInv ? tr('Informe um UUID válido (ex.: 550e8400-e29b-41d4-a716-446655440000).') : '';

      const isoIni = isoDe(inpIni && inpIni.value);
      const isoFim = isoDe(inpFim && inpFim.value);
      const vigInv = Boolean(isoIni && isoFim && isoFim < isoIni);
      if (els.vigencia_fim) els.vigencia_fim.classList.toggle('a4f-invalido', vigInv);
      erroVigencia.hidden = !vigInv;
      erroVigencia.textContent = vigInv ? tr('O fim da vigência não pode ser anterior ao início.') : '';

      const marcadas = declCheckboxes.filter((c) => c.checked).length;
      btnTodas.textContent = marcadas === declCheckboxes.length ? tr('Desmarcar todas') : tr('Marcar todas');
      if (dicaDecl) {
        dicaDecl.textContent = tr('%{marcadas} de %{total} declarações confirmadas.', { marcadas, total: declCheckboxes.length });
      }

      const faltam = [];
      if (selTema && !opts.temaFixo && !String(selTema.value || '').trim()) {
        faltam.push(tr('tema estratégico'));
      }
      if (!inpTitulo || !String(inpTitulo.value || '').trim()) {
        faltam.push(tr('título do projeto'));
      }
      if (!cpfTxt && !cpfMascaradoInicial) {
        faltam.push(tr('CPF do coordenador'));
      } else if (cpfInvalido) {
        faltam.push(tr('CPF válido'));
      }
      if (benefInv) faltam.push(tr('UUID válido de beneficiário'));
      if (declCheckboxes.length && marcadas < declCheckboxes.length) {
        faltam.push(tr('declarações do Anexo X (%{n})', { n: declCheckboxes.length - marcadas }));
      }
      if (vigInv) faltam.push(tr('datas de vigência válidas'));

      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    if (inpPpg) {
      inpPpg.addEventListener('input', atualizarDicaPpg);
      inpPpg.addEventListener('change', atualizarDicaPpg);
    }
    if (selIes) selIes.addEventListener('change', atualizarDatalistPpg);
    if (selTema) {
      new MutationObserver(() => setTimeout(atualizar, 0)).observe(selTema, { childList: true });
    }
    atualizar();
  }

  window.CGT_PROJETOS_REDE_A4 = { ajustar, derivar, cpfValido };
})();

(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const esc = (s) => window.CGT.esc(s);

  function normalizarTipoParceriaParaForm(v) {
    if (!v) return '';
    const s = String(v).toLowerCase().trim();
    if (s.includes('cotutela') || s.includes('dupla')) return 'Cotutela / Dupla Titulação';
    if (s.includes('mobilidade')) return 'Mobilidade (Discente / Docente)';
    if (s.includes('pesquisa') || s.includes('inovacao') || s.includes('inovação') || s.includes('cientifica') || s.includes('científica')) return 'Pesquisa & Inovação';
    if (s.includes('rede') || s.includes('consorcio') || s.includes('consórcio') || s.includes('grupo')) return 'Redes, Grupos & Consórcios';
    if (s.includes('ensino') || s.includes('curricul') || s.includes('currícul')) return 'Ensino & Desenvolvimento Curricular';
    if (s.includes('outro') || s.includes('ampla') || s.includes('institucional') || s.includes('convenio') || s.includes('convênio') || s.includes('cooperacao') || s.includes('cooperação')) return 'Outros / Cooperação Institucional Ampla';
    return v;
  }

  function normalizarValoresColecao(colecao, doc, variante) {
    if (!doc) return undefined;
    if (colecao === 'convenios') {
      return Object.assign({}, doc, {
        instituicao_id: doc.instituicao_id || doc.ies || '',
        nome_parceiro: doc.nome_parceiro || doc.instituicao || doc.titulo || '',
        pais: doc.pais || '',
        numero_processo: doc.numero_processo || '',
        tipo_parceria: normalizarTipoParceriaParaForm(doc.tipo_parceria || doc.tipo),
        tema_id: doc.tema_id || doc.tema || '',
        inicio: doc.inicio || doc.data_inicio || '',
        fim: doc.fim || doc.data_fim || '',
        beneficiados_cotutela: doc.beneficiados_cotutela != null ? doc.beneficiados_cotutela : (doc.beneficiarios_cotutela || ''),
        ppgs_envolvidos: doc.ppgs_envolvidos || '',
        beneficiarios_mobilidade: doc.beneficiarios_mobilidade != null ? doc.beneficiarios_mobilidade : (doc.beneficiarios || ''),
        descricao: doc.descricao || doc.objeto || '',
        // A API devolve is_parceiro_nao_academico = null; a verdade está em tipo_parceria.
        is_parceiro_nao_academico: String(doc.tipo_parceria || '').toUpperCase() === 'MULTISSETORIAL_INOVACAO',
        ano: doc.ano != null && doc.ano !== '' ? String(doc.ano) : '',
        data_inicio: doc.data_inicio || '',
        data_fim: doc.data_fim || '',
      });
    }
    if (colecao === 'projetos_cooperacao') {
      return Object.assign({}, doc, {
        instituicao_id: doc.instituicao_id || doc.ies || '',
        ppg_id: doc.ppg_id || '',
        nome_projeto: doc.nome_projeto || doc.titulo || '',
        fomento: doc.fomento ? String(doc.fomento).toLowerCase() : '',
        ies_estrangeira_parceira: doc.ies_estrangeira_parceira || doc.parceiro_estrangeiro || '',
        pais_parceiro: doc.pais_parceiro || doc.pais || '',
        data_inicio: doc.data_inicio || '',
        data_assinatura: doc.data_assinatura || '',
        data_fim: doc.data_fim || '',
        status: doc.status ? String(doc.status).toLowerCase() : 'ativo',
        valor_captado: doc.valor_captado != null ? doc.valor_captado : '',
        moeda: doc.moeda ? String(doc.moeda).toUpperCase() : 'BRL',
        tema_id: doc.tema_id || doc.tema || '',
        descricao: doc.descricao || '',
        arquivo_id: doc.arquivo_id || '',
      });
    }
    if (colecao === 'redes_internacionais') {
      return Object.assign({}, doc, {
        instituicao_id: doc.instituicao_id || doc.ies || '',
        ppg_id: doc.ppg_id || '',
        tema_id: doc.tema_id || doc.tema || '',
        nome_rede: doc.nome_rede || '',
        sigla: doc.sigla || '',
        pais_sede: doc.pais_sede || '',
        papel_ies: doc.papel_ies ? String(doc.papel_ies).toLowerCase() : 'membro_pleno',
        qtd_paises: doc.qtd_paises != null && doc.qtd_paises !== '' ? String(doc.qtd_paises) : '',
        ano_ingresso: doc.ano_ingresso != null && doc.ano_ingresso !== '' ? String(doc.ano_ingresso) : (doc.ano != null && doc.ano !== '' ? String(doc.ano) : ''),
        status: doc.status ? String(doc.status).toLowerCase() : 'ativa',
        evidencia_arquivo_id: doc.evidencia_arquivo_id || doc.arquivo_id || '',
      });
    }
    if (colecao === 'visibilidade_internacional') {
      return Object.assign({}, doc, {
        instituicao_id: doc.instituicao_id || doc.ies || '',
        ppg_id: doc.ppg_id || '',
        tema_id: doc.tema_id || doc.tema || '',
        tipo_registro: doc.tipo_registro ? String(doc.tipo_registro).toLowerCase() : 'evento_exterior',
        titulo: doc.titulo || '',
        entidade_organizadora: doc.entidade_organizadora || '',
        pais: doc.pais || '',
        cidade: doc.cidade || '',
        data_evento: doc.data_evento || '',
        categoria_participante: doc.categoria_participante ? String(doc.categoria_participante).toLowerCase() : '',
        papel_participacao: doc.papel_participacao ? String(doc.papel_participacao).toLowerCase() : '',
        publico_estimado: doc.publico_estimado != null ? doc.publico_estimado : '',
        descricao: doc.descricao || '',
        evidencia_arquivo_id: doc.evidencia_arquivo_id || doc.arquivo_id || '',
      });
    }
    if (colecao === 'plano_acao_pei') {
      const statusNorm = doc.status === 'aprovado' ? 'aprovado_consuni' : (doc.status || '');
      return Object.assign({}, doc, {
        ies: doc.ies || doc.instituicao_id || '',
        status: statusNorm,
        ato_normativo: doc.ato_normativo || '',
        data_envio: doc.data_envio || '',
        ano_inicio: doc.ano_inicio != null && doc.ano_inicio !== '' ? String(doc.ano_inicio) : '',
        ano_fim: doc.ano_fim != null && doc.ano_fim !== '' ? String(doc.ano_fim) : '',
        link_publico: doc.link_publico || '',
        eixos: Array.isArray(doc.eixos) ? doc.eixos : (doc.eixos ? [doc.eixos] : []),
        metas_resumo: doc.metas_resumo || '',
      });
    }
    if (colecao === 'governanca_ies') {
      // unidade_ri / centro_linguistico: estado ('sim', 'nao'...) ou o NOME da unidade,
      // como a proposta importou. O nome fica como está (gov-ies-a4.js o mostra);
      // antes ele era rebaixado para minúsculas e se perdia ao salvar.
      // recursos: a proposta gravou os textos; a lista usa códigos.
      const G = window.CGT_GOV_IES_A4;
      const recursos = Array.isArray(doc.recursos) ? doc.recursos : (doc.recursos ? [doc.recursos] : []);
      return Object.assign({}, doc, {
        ies: doc.ies || doc.instituicao_id || '',
        ano: doc.ano != null && doc.ano !== '' ? String(doc.ano) : '',
        unidade_ri: G ? G.estadoOuNome(doc.unidade_ri) : (doc.unidade_ri || ''),
        centro_linguistico: G ? G.estadoOuNome(doc.centro_linguistico) : (doc.centro_linguistico || ''),
        recursos: G ? G.codigosRecursos(recursos) : recursos,
      });
    }
    if (colecao === 'comunicacao') {
      // Nomes da API (/api/governanca/{rede}/comunicacao), os mesmos do catálogo.
      // Registros antigos podem vir com titulo/data/link/ies.
      const up = (v) => (v != null && v !== '' ? String(v).toUpperCase() : '');
      return Object.assign({}, doc, {
        titulo_acao: doc.titulo_acao || doc.titulo || '',
        tipo_midia: up(doc.tipo_midia),
        canal: doc.canal || '',
        instituicao_id: doc.instituicao_id || doc.ies || '',
        data_publicacao: doc.data_publicacao || doc.data || '',
        idioma: up(doc.idioma),
        url_comprovacao: doc.url_comprovacao || doc.link || '',
        cita_capes: doc.cita_capes,
        autor: doc.autor || '',
        destaque: doc.destaque === true,
        resumo: doc.resumo || '',
        tema_id: doc.tema_id || '',
        arquivo_id: doc.arquivo_id || '',
      });
    }
    if (colecao === 'reunioes') {
      const partBruto = doc.participantes;
      let partLista = [];
      if (Array.isArray(partBruto)) {
        partLista = partBruto.map((p) => (typeof p === 'string' ? p.trim() : String((p && (p.email || p.nome)) || '').trim())).filter(Boolean);
      } else if (typeof partBruto === 'string' && partBruto.trim()) {
        partLista = partBruto.split(/[,;]+/).map((s) => s.trim()).filter(Boolean);
      }
      return Object.assign({}, doc, {
        tipo_reuniao: doc.tipo_reuniao || 'ordinaria',
        periodo_referencia: doc.periodo_referencia || '',
        instancia: doc.instancia || '',
        tema_id: doc.tema_id || '',
        ies: doc.ies || doc.instituicao_id || '',
        data: doc.data || '',
        data_envio_capes: doc.data_envio_capes || '',
        ano: doc.ano != null && doc.ano !== '' ? String(doc.ano) : '',
        primeira_reuniao: doc.primeira_reuniao,
        pauta: doc.pauta || '',
        participantes: partLista,
        deliberacoes: doc.deliberacoes || '',
        url_gravacao: doc.url_gravacao || '',
        arquivo_id: doc.arquivo_id || doc.arquivo_ata || '',
        anexos: Array.isArray(doc.anexos) ? doc.anexos : [],
      });
    }
    if (colecao === 'governanca') {
      const partesOrg = [
        doc.responsabilidades_comite_gestor,
        doc.responsabilidades_comite_administrativo,
        doc.responsabilidades_coordenadores_tema,
        doc.justificativa_composicao_rede,
      ].map(s => (typeof s === 'string' ? s.trim() : '')).filter(Boolean);
      return Object.assign({}, doc, {
        organograma_deliberativo: doc.organograma_deliberativo || partesOrg.join('\n\n'),
        politica_distribuicao_recursos: doc.politica_distribuicao_recursos || doc.distribuicao_equitativa || '',
        diretrizes_inclusao_assimetrias: doc.diretrizes_inclusao_assimetrias || doc.estrategias || '',
        plano_comunicacao_difusao: doc.plano_comunicacao_difusao || doc.estrategias_comunicacao_divulgacao || '',
        gestao_riscos_mitigacao: doc.gestao_riscos_mitigacao || doc.gestao_riscos_estrategia || doc.controle_monitoramento || '',
        contrapartidas_institucionais: doc.contrapartidas_institucionais || '',
        ano_vigencia: doc.ano_vigencia != null && doc.ano_vigencia !== '' ? String(doc.ano_vigencia) : '',
        arquivo_id: doc.arquivo_id || '',
      });
    }
    if (colecao === 'riscos') {
      // responsavel: texto gravado (livre ou uma das 3 instâncias fixas) vira
      // código do segmentado + sub-campo "Outra" (riscos-a4.js faz a leitura).
      const R = window.CGT_RISCOS_A4;
      return Object.assign({}, doc, {
        titulo: doc.titulo || doc.descricao || '',
        categoria: doc.categoria || '',
        probabilidade: doc.probabilidade != null ? String(doc.probabilidade).toLowerCase() : '',
        impacto: doc.impacto != null ? String(doc.impacto).toLowerCase() : '',
        responsavel: R ? R.codigoResponsavel(doc.responsavel) : (doc.responsavel || ''),
        responsavel_texto: R ? R.textoResponsavel(doc.responsavel) : '',
        status: doc.status != null ? String(doc.status).toLowerCase() : '',
        mitigacao: doc.mitigacao || '',
        instituicao_id: doc.instituicao_id || '',
        tema_id: doc.tema_id || '',
        ano_referencia: doc.ano_referencia != null && doc.ano_referencia !== '' ? String(doc.ano_referencia) : '',
        prazo_mitigacao: doc.prazo_mitigacao || '',
        evidencia_arquivo_id: doc.evidencia_arquivo_id || '',
      });
    }
    if (colecao === 'comunicacao_ppgs') {
      const idiomasRaw = doc.idiomas;
      const idiomasArr = [];
      let idiomaOutro = doc.idioma_outro || '';
      const opcoesPadrao = ['Inglês', 'Espanhol', 'Francês', 'Outro(s)'];
      const mapaNorm = {
        ingles: 'Inglês',
        'inglês': 'Inglês',
        en: 'Inglês',
        espanhol: 'Espanhol',
        es: 'Espanhol',
        frances: 'Francês',
        'francês': 'Francês',
        fr: 'Francês',
        outro: 'Outro(s)',
        outros: 'Outro(s)',
        'outro(s)': 'Outro(s)',
      };
      const bruto = Array.isArray(idiomasRaw)
        ? idiomasRaw
        : (typeof idiomasRaw === 'string' ? idiomasRaw.split(/[,;/]+/) : []);
      const extras = [];
      bruto.forEach(item => {
        const s = String(item || '').trim();
        if (!s) return;
        const norm = mapaNorm[s.toLowerCase()];
        if (norm) {
          if (!idiomasArr.includes(norm)) idiomasArr.push(norm);
        } else if (opcoesPadrao.includes(s)) {
          if (!idiomasArr.includes(s)) idiomasArr.push(s);
        } else {
          if (!idiomasArr.includes('Outro(s)')) idiomasArr.push('Outro(s)');
          extras.push(s);
        }
      });
      if (!idiomaOutro && extras.length) idiomaOutro = extras.join(', ');
      const sitRaw = String(doc.situacao_pagina || '').trim().toLowerCase();
      const mapaSit = {
        'publicada e ativa': 'ativa',
        'publicada': 'ativa',
        'ativa': 'ativa',
        'em atualização de conteúdo': 'desatualizada',
        'em atualizacao de conteudo': 'desatualizada',
        'em atualização': 'desatualizada',
        'em atualizacao': 'desatualizada',
        'desatualizada': 'desatualizada',
        'em processo de tradução': 'em_construcao',
        'em processo de traducao': 'em_construcao',
        'em tradução': 'em_construcao',
        'em traducao': 'em_construcao',
        'em construção': 'em_construcao',
        'em construcao': 'em_construcao',
        'em_construcao': 'em_construcao',
        'inativa': 'inativa',
        'pendente': 'inativa',
      };
      return Object.assign({}, doc, {
        ppg: doc.ppg || '',
        ies: doc.ies || doc.instituicao_id || '',
        nota: doc.nota != null && doc.nota !== '' ? String(doc.nota) : '',
        idiomas: idiomasArr,
        idioma_outro: idiomaOutro,
        link: doc.link || '',
        traducao_verificada_em: doc.traducao_verificada_em || '',
        situacao_pagina: mapaSit[sitRaw] || doc.situacao_pagina || '',
        observacoes: doc.observacoes || '',
        tema_id: doc.tema_id || doc.tema || '',
      });
    }
    if (colecao === 'planos') {
      const arr = (v) => Array.isArray(v) ? v : (v == null || v === '' ? [] : [v]);
      return Object.assign({}, doc, {
        titulo: doc.titulo || '',
        tema_nome: doc.tema_nome || doc.tema || '',
        tema: doc.tema || doc.tema_nome || '',
        ies: doc.ies || doc.instituicao_id || '',
        tipo: doc.tipo || '',
        parceiro: doc.parceiro || '',
        reduz_assimetrias: doc.reduz_assimetrias,
        data_inicio: doc.data_inicio || '',
        data_fim: doc.data_fim || '',
        prazo: doc.prazo || '',
        status: doc.status || '',
        responsavel: doc.responsavel || '',
        responsavel_email: doc.responsavel_email || '',
        orcamento: doc.orcamento,
        progresso: doc.progresso,
        descricao: doc.descricao || '',
        justificativa_nao_execucao: doc.justificativa_nao_execucao || '',
        justificativa: doc.justificativa || '',
        objetivos: doc.objetivos || '',
        acoes_inclusao: doc.acoes_inclusao || '',
        estrategias_comunicacao_externa: doc.estrategias_comunicacao_externa || '',
        mecanismos_transferencia_conhecimento: doc.mecanismos_transferencia_conhecimento || '',
        marco_ano_avaliacao: doc.marco_ano_avaliacao || '',
        ies_participantes: arr(doc.ies_participantes).map(String),
        ods: arr(doc.ods).map(String),
        politicas: arr(doc.politicas).map(String),
        arquivo_id: doc.arquivo_id || '',
        // Os indicadores ficam gravados em `indicadores_metas` (titulo, tipo, situacao_atual,
        // meta_2_ano, meta_final); o formulário edita no formato de colunas abaixo.
        indicadores: (Array.isArray(doc.indicadores) && doc.indicadores.length)
          ? doc.indicadores
          : (Array.isArray(doc.indicadores_metas) ? doc.indicadores_metas : []).map(i => Object.assign({}, i, {
              nome: i.titulo || i.nome || '',
              natureza: /quali/i.test(String(i.tipo || i.natureza || '')) ? 'qualitativo' : 'quantitativo',
              unidade: i.unidade || '',
              situacao_atual: i.situacao_atual == null ? '' : String(i.situacao_atual),
              meta_2_ano: i.meta_2_ano == null ? '' : String(i.meta_2_ano),
              meta_5_ano: i.meta_final == null ? '' : String(i.meta_final),
            })),
      });
    }
    if (colecao === 'projetos') {
      return Object.assign({}, doc, {
        tema_id: doc.tema_id || doc.tema || '',
        tema: doc.tema || doc.tema_id || '',
        titulo: doc.titulo || doc.nome || '',
        ies_executora: doc.ies_executora || doc.ies || '',
        coordenador: doc.coordenador || '',
        status: doc.status || 'ativo',
        descricao: doc.descricao || '',
        coordenador_cpf: doc.coordenador_cpf || '',
        coordenador_beneficiario_id: doc.coordenador_beneficiario_id || '',
        data_titulacao_doutorado: doc.data_titulacao_doutorado || '',
        regime_vinculo: doc.regime_vinculo || '',
        ppg_vinculado: doc.ppg_vinculado || '',
        declaracao_nacionalidade: !!doc.declaracao_nacionalidade,
        declaracao_militar: !!doc.declaracao_militar,
        declaracao_eleitoral: !!doc.declaracao_eleitoral,
        declaracao_sem_impedimento_saida: !!doc.declaracao_sem_impedimento_saida,
        declaracao_sem_restricao_cadin: !!doc.declaracao_sem_restricao_cadin,
        declaracao_adimplente_capes: !!doc.declaracao_adimplente_capes,
        declaracao_saude: !!doc.declaracao_saude,
        vigencia_inicio: doc.vigencia_inicio || doc.data_inicio || '',
        vigencia_fim: doc.vigencia_fim || doc.data_fim || '',
        numero_auxpe: doc.numero_auxpe || '',
        arquivo_id: doc.arquivo_id || '',
      });
    }
    if (colecao === 'temas') {
      const arr = (v) => Array.isArray(v) ? v : (v == null || v === '' ? [] : [v]);
      return Object.assign({}, doc, {
        nome: doc.nome || '',
        coordenador: doc.coordenador || doc.coordenador_id || '',
        ies_participantes: arr(doc.ies_participantes),
        objetivos: doc.objetivos || '',
        justificativa: doc.justificativa || '',
        ods: arr(doc.ods).map(String),
        politicas: arr(doc.politicas),
      });
    }
    if (colecao === 'presencas_internacionais') {
      const ALIAS_CAT = {
        professor: 'docente',
        'pós-graduando': 'pos_graduando',
        'pos-graduando': 'pos_graduando',
        'técnico': 'tecnico',
      };
      const catRaw = String(doc.categoria || '').trim().toLowerCase();
      const vincRaw = String(doc.tipo_vinculo || doc.natureza_vinculo || '').trim().toLowerCase();
      return Object.assign({}, doc, {
        instituicao_id: doc.instituicao_id || doc.ies || '',
        ppg_id: doc.ppg_id || '',
        identificador: doc.identificador || '',
        nome: doc.nome || '',
        categoria: ALIAS_CAT[catRaw] || catRaw,
        pais_origem: doc.pais_origem || doc.pais || '',
        tipo_vinculo: vincRaw,
        is_mobilidade_formal: vincRaw === 'mobilidade_formal' || doc.is_mobilidade_formal === true || doc.is_mobilidade_formal === 'sim' || doc.is_mobilidade_formal === 'true',
        data_inicio: doc.data_inicio || doc.inicio || '',
        data_fim: doc.data_fim || doc.fim || '',
        observacao: doc.observacao || '',
        tema_id: doc.tema_id || doc.tema || '',
        arquivo_id: doc.arquivo_id || '',
      });
    }
    if (colecao === 'curriculo_internacional' && (variante || doc.registro) === 'acolhimento') {
      const ALIAS_EIXO = {
        moradia: 'ALJ',
        alojamento_moradia: 'ALJ',
        curso_portugues: 'PLE',
        documentacao: 'VAM',
        suporte_visto_documentacao: 'VAM',
        recepcao: 'PSI',
        tutoria: 'PSI',
        integracao: 'PSI',
        outro: 'PSI',
      };
      const tipoRaw = String(doc.tipo || '').trim();
      const tipoNorm = ALIAS_EIXO[tipoRaw.toLowerCase()] || tipoRaw.toUpperCase();
      const paisesRaw = doc.paises_representados;
      const paisesStr = Array.isArray(paisesRaw) ? paisesRaw.join(', ') : (paisesRaw || '');
      const atendVal = doc.atendidos != null && doc.atendidos !== ''
        ? String(doc.atendidos)
        : (doc.qtd_atendidos != null && doc.qtd_atendidos !== '' ? String(doc.qtd_atendidos) : '');
      return Object.assign({}, doc, {
        instituicao_id: doc.instituicao_id || doc.ies || '',
        titulo: doc.titulo || doc.nome || '',
        tipo: tipoNorm,
        data_inicio: doc.data_inicio || '',
        data_fim: doc.data_fim || '',
        atendidos: atendVal,
        periodicidade: doc.periodicidade != null ? String(doc.periodicidade).toLowerCase() : '',
        equipe_responsavel: doc.equipe_responsavel || '',
        paises_representados: paisesStr,
        descricao: doc.descricao || '',
        tema_id: doc.tema_id || doc.tema || '',
        arquivo_id: doc.arquivo_id || '',
      });
    }
    if (colecao === 'curriculo_internacional' && (variante || doc.registro) === 'evento') {
      const ALIAS_EVENTO = {
        'seminário': 'seminario',
        'conferência': 'conferencia',
        'reunião da rede': 'reuniao_rede',
        'reunião de rede': 'reuniao_rede',
        'reuniao de rede': 'reuniao_rede',
        'aula magna': 'aula_magna',
        'colóquio': 'coloquio',
      };
      const tipoRaw = String(doc.tipo_evento || doc.tipo || '').trim();
      const tipoNorm = ALIAS_EVENTO[tipoRaw.toLowerCase()] || tipoRaw.toLowerCase();
      return Object.assign({}, doc, {
        instituicao_id: doc.instituicao_id || doc.ies || '',
        titulo: doc.titulo || doc.nome || '',
        tipo_evento: tipoNorm,
        data_realizacao: doc.data_realizacao || doc.data_inicio || '',
        is_seminario_anual_rede: doc.is_seminario_anual_rede === true || doc.is_seminario_anual_rede === 'sim' || doc.is_seminario_anual_rede === 'true',
        publico_estimado: doc.publico_estimado != null && doc.publico_estimado !== '' ? String(doc.publico_estimado) : '',
        publico_internacional: doc.publico_internacional != null && doc.publico_internacional !== '' ? String(doc.publico_internacional) : '',
        descricao: doc.descricao || '',
        tema_id: doc.tema_id || doc.tema || '',
        arquivo_id: doc.arquivo_id || '',
      });
    }
    if (colecao === 'curriculo_internacional' && (variante || doc.registro) === 'curso') {
      const ALIAS_TIPO = {
        capacitacao_linguistica: 'LINGUA_ESTRANGEIRA',
        diversificacao_curricular: 'REFORMA_MATRIZ_CURRICULAR',
      };
      const tipoRaw = String(doc.tipo || '').trim();
      const tipoNorm = ALIAS_TIPO[tipoRaw.toLowerCase()] || tipoRaw.toUpperCase();
      return Object.assign({}, doc, {
        instituicao_id: doc.instituicao_id || doc.ies || '',
        ppg_id: doc.ppg_id || '',
        nome: doc.nome || doc.titulo || '',
        tipo: tipoNorm,
        data_inicio: doc.data_inicio || '',
        docentes: doc.docentes != null && doc.docentes !== ''
          ? String(doc.docentes)
          : (doc.docentes_envolvidos != null && doc.docentes_envolvidos !== '' ? String(doc.docentes_envolvidos) : ''),
        discentes: doc.discentes != null && doc.discentes !== ''
          ? String(doc.discentes)
          : (doc.discentes_matriculados != null && doc.discentes_matriculados !== '' ? String(doc.discentes_matriculados) : ''),
        tecnicos: doc.tecnicos != null && doc.tecnicos !== ''
          ? String(doc.tecnicos)
          : (doc.tecnicos_envolvidos != null && doc.tecnicos_envolvidos !== '' ? String(doc.tecnicos_envolvidos) : ''),
        tema_id: doc.tema_id || doc.tema || '',
        arquivo_id: doc.arquivo_id || '',
      });
    }
    if (colecao === 'curriculo_internacional' && ((variante || doc.registro) === 'disciplina' || !(variante || doc.registro))) {
      const D = window.CGT_DISCIPLINA_A4;
      const padrao = D ? D.IDIOMAS_PADRAO : ['Inglês', 'Espanhol', 'Francês', 'Alemão', 'Italiano', 'Português (PLE)', 'Libras'];
      const idiomaBruto = String(doc.idioma || '').trim();
      const s = idiomaBruto.toLowerCase();
      const mapaIdioma = {
        ingles: 'Inglês',
        'inglês': 'Inglês',
        espanhol: 'Espanhol',
        frances: 'Francês',
        'francês': 'Francês',
        alemao: 'Alemão',
        'alemão': 'Alemão',
        italiano: 'Italiano',
        portugues: 'Português (PLE)',
        'português': 'Português (PLE)',
        ple: 'Português (PLE)',
        'português (ple)': 'Português (PLE)',
        libras: 'Libras',
      };
      const idiomaNorm = mapaIdioma[s] || (padrao.includes(idiomaBruto) ? idiomaBruto : '');
      const ehOutro = Boolean(idiomaBruto && !idiomaNorm);
      return Object.assign({}, doc, {
        instituicao_id: doc.instituicao_id || doc.ies || '',
        ppg_id: doc.ppg_id || '',
        nome: doc.nome || doc.disciplina || '',
        idioma: ehOutro ? 'Outro' : (idiomaNorm || (idiomaBruto === 'Outro' ? 'Outro' : '')),
        idioma_outro: ehOutro && idiomaBruto !== 'Outro' ? idiomaBruto : '',
        ano_letivo: doc.ano_letivo != null && doc.ano_letivo !== '' ? String(doc.ano_letivo) : '',
        semestre: doc.semestre != null && doc.semestre !== '' ? String(doc.semestre) : '',
        matriculados: doc.matriculados != null && doc.matriculados !== ''
          ? String(doc.matriculados)
          : (doc.discentes_matriculados != null && doc.discentes_matriculados !== '' ? String(doc.discentes_matriculados) : ''),
        tema_id: doc.tema_id || doc.tema || '',
        arquivo_id: doc.arquivo_id || '',
      });
    }
    if (colecao === 'diagnostico') {
      const ufRef = String(doc.uf_sede || doc.uf || '').trim().toUpperCase();
      return Object.assign({}, doc, {
        ies: doc.ies || doc.sigla || '',
        uf_sede: ufRef,
        municipio_sede: doc.municipio_sede || doc.municipio || '',
        regiao: doc.regiao ? String(doc.regiao).toUpperCase() : '',
        dirigente_nome: doc.dirigente_nome || doc.dirigente_maximo || '',
        dirigente_cargo: doc.dirigente_cargo || '',
        dirigente_inicio_mandato: doc.dirigente_inicio_mandato || '',
      });
    }
    if (colecao === 'diagnostico_mobilidade') {
      return Object.assign({}, doc, {
        instituicao_id: doc.instituicao_id || doc.ies || '',
        continente: doc.continente != null ? String(doc.continente).toUpperCase() : '',
        tipo_fluxo: doc.tipo_fluxo != null ? String(doc.tipo_fluxo).toUpperCase() : '',
        modalidade: doc.modalidade || '',
        qtd_bolsas: doc.qtd_bolsas != null && doc.qtd_bolsas !== '' ? doc.qtd_bolsas : '',
        ano_referencia: doc.ano_referencia != null && doc.ano_referencia !== '' ? String(doc.ano_referencia) : '',
      });
    }
    if (colecao === 'editais_internos') {
      const mapaModalidadeEdital = {
        'Prof. Visitante Sênior': 'Professor Visitante Sênior',
        'Prof. Visitante Júnior': 'Professor Visitante Júnior',
        'Capacitação': 'Capacitação de Curta Duração',
        'Pós-Doutorado': 'Pós-Doutorado com Experiência no Exterior',
      };
      const pubAlvoBruto = doc.publico_alvo;
      const pubLista = (Array.isArray(pubAlvoBruto)
        ? pubAlvoBruto
        : String(pubAlvoBruto || '').split(/[,;]+/))
        .map(s => String(s || '').trim())
        .filter(Boolean)
        .map(s => mapaModalidadeEdital[s] || s);
      const meios = Array.isArray(doc.meios_divulgacao)
        ? doc.meios_divulgacao.join(', ')
        : (doc.meios_divulgacao || '');
      return Object.assign({}, doc, {
        numero: doc.numero || '',
        titulo: doc.titulo || '',
        ies_emissora: doc.ies_emissora || doc.ies || doc.instituicao_id || '',
        tipo_fluxo: doc.tipo_fluxo != null ? String(doc.tipo_fluxo).toUpperCase() : '',
        publico_alvo: pubLista,
        vagas: doc.vagas != null && doc.vagas !== '' ? String(doc.vagas) : '',
        data_publicacao: doc.data_publicacao || '',
        data_resultado: doc.data_resultado || '',
        link: doc.link || '',
        arquivo_id: doc.arquivo_id || '',
        meios_divulgacao: meios,
        criterios_merito: doc.criterios_merito || '',
        criterios_inelegibilidade: doc.criterios_inelegibilidade || '',
        prazo_recurso_dias: doc.prazo_recurso_dias != null && doc.prazo_recurso_dias !== '' ? String(doc.prazo_recurso_dias) : '',
        data_limite_recurso: doc.data_limite_recurso || '',
        qtd_recursos_interpostos: doc.qtd_recursos_interpostos != null && doc.qtd_recursos_interpostos !== '' ? String(doc.qtd_recursos_interpostos) : '',
        data_resposta_recursos: doc.data_resposta_recursos || '',
        arquivo_decisao_recursos_id: doc.arquivo_decisao_recursos_id || '',
        declaracao_lei_15124: doc.declaracao_lei_15124 === true || doc.declaracao_lei_15124 === 'sim' || doc.declaracao_lei_15124 === 'true',
        tema_id: doc.tema_id || '',
      });
    }
    if (colecao === 'afastamentos') {
      const fluxoNorm = String(doc.tipo_fluxo || 'OUT').trim().toUpperCase() === 'IN' ? 'IN' : 'OUT';
      return Object.assign({}, doc, {
        beneficiario_nome: doc.beneficiario_nome || doc.beneficiario || '',
        categoria_beneficiario: doc.categoria_beneficiario || '',
        instituicao_id: doc.instituicao_id || doc.ies || '',
        ppg_id: doc.ppg_id || '',
        tipo_fluxo: fluxoNorm,
        formato: doc.formato || 'presencial',
        modalidade: doc.modalidade || '',
        pais_destino: doc.pais_destino || doc.destino || '',
        pais_origem: doc.pais_origem || '',
        com_acordo: doc.com_acordo === true || doc.com_acordo === 'true' ? 'true' : 'false',
        duracao_meses: doc.duracao_meses != null && doc.duracao_meses !== '' ? doc.duracao_meses : '',
        duracao_dias: doc.duracao_dias != null && doc.duracao_dias !== '' ? doc.duracao_dias : '',
        data_inicio: doc.data_inicio || '',
        data_fim: doc.data_fim || '',
        status: doc.status || 'planejada',
        fonte_recurso: doc.fonte_recurso || 'capes',
        tema_id: doc.tema_id || '',
        arquivo_id: doc.arquivo_id || '',
      });
    }
    if (colecao === 'producao_cientifica') {
      const boolParaStr = (v) => (v === true || v === 'true' || v === 'sim' ? 'sim' : (v === false || v === 'false' || v === 'nao' ? 'nao' : ''));
      const paisesBrutos = Array.isArray(doc.paises_coautores)
        ? doc.paises_coautores
        : (typeof doc.paises_coautores === 'string' && doc.paises_coautores.trim()
            ? doc.paises_coautores.split(/[,;]+/)
            : []);
      const paisesEstrangeiros = paisesBrutos
        .map((c) => String(c || '').trim().toUpperCase())
        .filter((c) => c && c !== 'BR' && c !== 'BRASIL');
      return Object.assign({}, doc, {
        instituicao_id: doc.instituicao_id || doc.ies || '',
        ppg_id: doc.ppg_id || '',
        tema_id: doc.tema_id || doc.tema_rede || doc.tema || '',
        fase_projeto: doc.fase_projeto ? String(doc.fase_projeto).trim().toUpperCase() : 'EXECUCAO_VIGENCIA',
        tipo_manual: doc.tipo_manual ? String(doc.tipo_manual).trim().toUpperCase() : '',
        subtipo: doc.subtipo ? String(doc.subtipo).trim().toLowerCase() : '',
        categoria: doc.categoria ? String(doc.categoria).trim().toUpperCase() : 'CIENTIFICA',
        ano: doc.ano != null && doc.ano !== '' ? String(doc.ano) : '',
        titulo: doc.titulo || '',
        veiculo: doc.veiculo || doc.fonte || doc.periodico || '',
        issn_isbn: doc.issn_isbn || doc.issn || doc.isbn || '',
        doi: doc.doi || doc.url || '',
        is_veiculo_internacional: doc.is_veiculo_internacional == null ? '' : boolParaStr(doc.is_veiculo_internacional),
        pais_veiculo: doc.pais_veiculo || '',
        paises_coautores: paisesEstrangeiros,
        coautores_estrangeiros: doc.coautores_estrangeiros || doc.coautores_internacionais || doc.autores_internacionais || doc.coautores || '',
        possui_credito_capes: doc.possui_credito_capes == null ? '' : boolParaStr(doc.possui_credito_capes),
        texto_credito_capes: doc.texto_credito_capes || '',
        is_destaque_impacto: doc.is_destaque_impacto == null ? 'nao' : boolParaStr(doc.is_destaque_impacto),
        registrado_lattes_inpi: doc.registrado_lattes_inpi == null ? 'nao' : boolParaStr(doc.registrado_lattes_inpi),
        agencias_fomentadoras: doc.agencias_fomentadoras || doc.fomentadoras || '',
        descricao: doc.descricao || '',
        resultados_obtidos_esperados: doc.resultados_obtidos_esperados || '',
        impactos_obtidos_esperados: doc.impactos_obtidos_esperados || '',
        arquivo_id: doc.arquivo_id || '',
      });
    }
    if (colecao === 'setor_nao_academico') {
      const mapaStatus = {
        ativo: 'ativa',
        ativa: 'ativa',
        em_negociacao: 'em_prospeccao',
        prospeccao: 'em_prospeccao',
        em_prospeccao: 'em_prospeccao',
        concluido: 'encerrada',
        encerrado: 'encerrada',
        encerrada: 'encerrada',
      };
      const stRaw = String(doc.status || '').trim().toLowerCase();
      const eixosBrutos = Array.isArray(doc.eixos_atuacao)
        ? doc.eixos_atuacao
        : (typeof doc.eixos_atuacao === 'string' && doc.eixos_atuacao.trim()
            ? doc.eixos_atuacao.split(/[,;]+/)
            : []);
      const eixosNorm = eixosBrutos
        .map((e) => String(e || '').trim().toLowerCase())
        .filter(Boolean);
      return Object.assign({}, doc, {
        instituicao_id: doc.instituicao_id || doc.ies || '',
        tema_id: doc.tema_id || doc.tema || '',
        nome_entidade: doc.nome_entidade || doc.nome_parceiro || doc.nome_organizacao || '',
        tipo_entidade: doc.tipo_entidade != null ? String(doc.tipo_entidade).trim().toUpperCase() : (doc.tipo_parceiro != null ? String(doc.tipo_parceiro).trim().toUpperCase() : ''),
        pais: doc.pais || 'Brasil',
        is_internacional: doc.is_internacional === true || doc.is_internacional === 'true' || doc.is_internacional === 'sim' ? 'sim' : 'nao',
        eixos_atuacao: eixosNorm,
        status: mapaStatus[stRaw] || (doc.status || 'ativa'),
        instrumento_formalizacao: doc.instrumento_formalizacao || '',
        data_inicio: doc.data_inicio || doc.inicio || '',
        data_fim: doc.data_fim || doc.fim || '',
        justificativa: doc.justificativa || doc.descricao || doc.objeto || '',
        arquivo_id: doc.arquivo_id || '',
      });
    }
    if (colecao === 'producoes_impacto_sociedade' || colecao === 'producoes_impacto') {
      return Object.assign({}, doc, {
        instituicao_id: doc.instituicao_id || doc.ies || '',
        tema_id: doc.tema_id || doc.tema || '',
        titulo: doc.titulo || '',
        tipo_producao: doc.tipo_producao ? String(doc.tipo_producao).trim().toLowerCase() : 'tecnica',
        ano: doc.ano != null && doc.ano !== '' ? String(doc.ano) : '',
        parceiro_id: doc.parceiro_id ? String(doc.parceiro_id) : '',
        nome_parceiro: doc.nome_parceiro || '',
        autores: doc.autores || '',
        impacto_gerado: doc.impacto_gerado || '',
        arquivo_id: doc.arquivo_id || '',
      });
    }
    return doc;
  }

  function localizarBlocoTaxonomia(colecao, variante) {
    const dims = Array.isArray(window.CGT_DIMENSOES) ? window.CGT_DIMENSOES : [];
    let candidato = null;
    for (let i = 0; i < dims.length; i++) {
      const d = dims[i];
      const blocos = Array.isArray(d.blocos) ? d.blocos : [];
      for (let j = 0; j < blocos.length; j++) {
        const b = blocos[j];
        if (!b || b.colecao !== colecao) continue;
        if (variante && (b.variante === variante || (b.filtro && b.filtro.valor === variante))) {
          return { dimensao: d, bloco: b };
        }
        if (!candidato) {
          candidato = { dimensao: d, bloco: b };
        }
      }
    }
    return candidato;
  }

  function resolverMetadados(colecao, variante, sessao) {
    const tax = localizarBlocoTaxonomia(colecao, variante);
    const dimensao = tax ? tax.dimensao : null;
    const bloco = tax ? tax.bloco : null;

    if (bloco && window.CGT_TABELA && typeof window.CGT_TABELA.cadastroDoBloco === 'function') {
      const cad = window.CGT_TABELA.cadastroDoBloco(bloco, sessao);
      if (cad && Array.isArray(cad.campos) && cad.campos.length) {
        const derivarKey = (bloco.cadastro && bloco.cadastro.derivar) || bloco.derivar || (colecao === 'convenios' ? 'convenioCooperacao' : null);
        const derivarFn = (derivarKey && window.CGT_TABELA.DERIVACOES && window.CGT_TABELA.DERIVACOES[derivarKey])
          ? window.CGT_TABELA.DERIVACOES[derivarKey]
          : null;
        return {
          dimensao: dimensao,
          bloco: bloco,
          tituloBase: (bloco.singular || bloco.titulo || cad.titulo || colecao),
          subtitulo: bloco.subtitulo || (dimensao && dimensao.pergunta) || '',
          campos: cad.campos,
          principais: cad.principais,
          fixos: Object.assign({}, cad.fixos || {}, (bloco.cadastro && bloco.cadastro.fixos) || {}),
          exclusivo: Boolean(cad.exclusivo || (bloco.cadastro && bloco.cadastro.exclusivo) || colecao === 'convenios' || colecao === 'projetos_cooperacao' || colecao === 'redes_internacionais' || colecao === 'visibilidade_internacional' || colecao === 'bancas_internacionais' || colecao === 'plano_acao_pei' || colecao === 'governanca_ies' || colecao === 'governanca' || colecao === 'riscos' || colecao === 'comunicacao' || colecao === 'reunioes' || colecao === 'comunicacao_ppgs' || colecao === 'presencas_internacionais' || colecao === 'temas' || colecao === 'projetos' || colecao === 'planos' || (colecao === 'curriculo_internacional' && (variante === 'disciplina' || variante === 'curso' || variante === 'evento' || variante === 'acolhimento')) || colecao === 'diagnostico_mobilidade' || colecao === 'editais_internos' || colecao === 'afastamentos' || colecao === 'producao_cientifica' || colecao === 'setor_nao_academico' || colecao === 'producoes_impacto_sociedade' || colecao === 'producoes_impacto'),
          derivar: derivarFn,
          ajuda: bloco.cadastroAjuda,
          gravar: bloco.gravar,
        };
      }
    }

    const catBruto = (typeof window.CGT_CAMPOS_DE === 'function')
      ? window.CGT_CAMPOS_DE(colecao, variante)
      : ((window.CGT_CAMPOS && window.CGT_CAMPOS[colecao]) || []);
    const camposBrutos = Array.isArray(catBruto)
      ? catBruto
      : (catBruto && Array.isArray(catBruto.campos) ? catBruto.campos : []);

    const NOMES_AMIGAVEIS = {
      convenios: tr('Acordo / Convênio'),
      projetos_cooperacao: tr('Projeto de Cooperação Internacional'),
      redes_internacionais: tr('Rede ou Consórcio Internacional'),
      visibilidade_internacional: tr('Evento no Exterior / Marco de Visibilidade'),
      bancas_internacionais: tr('Banca com Participação Internacional'),
      plano_acao_pei: tr('Plano Estratégico de Internacionalização (PEI / PDI)'),
      governanca_ies: tr('Infraestrutura Institucional da IES'),
      governanca: tr('Plano de Governança da Rede'),
      mobilidade: tr('Mobilidade Acadêmica'),
      diagnostico_mobilidade: tr('Linha de Base de Mobilidade (2017–2024)'),
      editais_internos: tr('Chamada Interna de Mobilidade'),
      afastamentos: tr('Afastamento / Concessão'),
      curriculo: tr('Ação Curricular Internacional'),
      curriculo_internacional: variante === 'disciplina' ? tr('Disciplina em Língua Estrangeira') : (variante === 'curso' ? tr('Curso / Atividade Formativa') : (variante === 'evento' ? tr('Evento') : variante === 'acolhimento' ? tr('Ação de Acolhimento') : tr('Ação Curricular Internacional'))),
      producao: tr('Produção Intelectual'),
      producao_cientifica: tr('Produção Intelectual em Colaboração Internacional'),
      setor_nao_academico: tr('Parceria / Acordo Intersetorial'),
      producoes_impacto_sociedade: tr('Produção de Impacto na Sociedade'),
      producoes_impacto: tr('Produção de Impacto na Sociedade'),
      beneficiarios: tr('Beneficiário'),
      diagnostico: tr('Ficha da IES'),
      riscos: tr('Risco Institucional'),
      comunicacao: tr('Ação de Comunicação e Divulgação'),
      reunioes: tr('Reunião / Checkpoint'),
      comunicacao_ppgs: tr('Página do Programa de Pós-Graduação em Língua Estrangeira'),
      presencas_internacionais: tr('Estrangeiro Presente'),
      temas: tr('Tema Estratégico'),
      projetos: tr('Projeto'),
      planos: tr('Ação do Plano'),
      plano_acao: tr('Meta do Plano de Ação'),
      relatorios: tr('Relatório / Instrumento'),
      pedidos: tr('Solicitação de Custeio'),
      bolsas: tr('Indicação de Bolsa (Brasil / Exterior)'),
    };

    const derivarPadrao = (colecao === 'convenios' && window.CGT_TABELA && window.CGT_TABELA.DERIVACOES)
      ? window.CGT_TABELA.DERIVACOES.convenioCooperacao
      : ((colecao === 'plano_acao_pei' && window.CGT_TABELA && window.CGT_TABELA.DERIVACOES)
        ? window.CGT_TABELA.DERIVACOES.papelDaIes
        : null);

    return {
      dimensao: dimensao,
      bloco: bloco,
      tituloBase: NOMES_AMIGAVEIS[colecao] || (bloco && (bloco.singular || bloco.titulo)) || colecao,
      subtitulo: (bloco && bloco.subtitulo) || (dimensao && dimensao.pergunta) || '',
      campos: Array.isArray(camposBrutos) ? camposBrutos.map(c => Object.assign({}, c)) : [],
      principais: null,
      fixos: Object.assign({}, (bloco && bloco.filtro) ? { [bloco.filtro.campo]: bloco.filtro.valor } : (colecao === 'curriculo_internacional' && variante ? { registro: variante } : {})),
      exclusivo: colecao === 'convenios' || colecao === 'projetos_cooperacao' || colecao === 'redes_internacionais' || colecao === 'visibilidade_internacional' || colecao === 'bancas_internacionais' || colecao === 'plano_acao_pei' || colecao === 'governanca_ies' || colecao === 'governanca' || colecao === 'riscos' || colecao === 'comunicacao' || colecao === 'reunioes' || colecao === 'comunicacao_ppgs' || colecao === 'presencas_internacionais' || colecao === 'temas' || colecao === 'projetos' || colecao === 'planos' || (colecao === 'curriculo_internacional' && (variante === 'disciplina' || variante === 'curso' || variante === 'evento' || variante === 'acolhimento')) || colecao === 'diagnostico_mobilidade' || colecao === 'editais_internos' || colecao === 'afastamentos' || colecao === 'producao_cientifica' || colecao === 'setor_nao_academico' || colecao === 'producoes_impacto_sociedade' || colecao === 'producoes_impacto',
      derivar: derivarPadrao,
      ajuda: bloco && bloco.cadastroAjuda,
      gravar: bloco && bloco.gravar,
    };
  }

  async function carregarRegistro(rede, colecao, id, variante) {
    const token = localStorage.getItem('cgt_token');
    const cfgResolver = variante ? { variante: variante, fixos: { registro: variante } } : null;
    const resolverItem = window.CGT_FORM && typeof window.CGT_FORM.resolverUrlItemRelacional === 'function'
      ? window.CGT_FORM.resolverUrlItemRelacional
      : null;
    const resolver = window.CGT_FORM && typeof window.CGT_FORM.resolverEndpointRelacional === 'function'
      ? window.CGT_FORM.resolverEndpointRelacional
      : null;
    const base = resolver
      ? resolver(colecao, rede, null, cfgResolver)
      : ('/api/' + encodeURIComponent(rede) + '/' + encodeURIComponent(colecao));
    const url = resolverItem
      ? resolverItem(colecao, rede, id, null, cfgResolver)
      : ((colecao === 'governanca' || colecao === 'plano_governanca_rede')
          ? base
          : (colecao === 'diagnostico' ? (base + '/ies/' + encodeURIComponent(id)) : (base + '/' + encodeURIComponent(id))));
    const res = await fetch(url, {
      method: 'GET',
      headers: token ? { 'Authorization': 'Bearer ' + token } : {}
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || err.error || tr('Não foi possível carregar o registro (HTTP %{status}).', { status: res.status }));
    }
    const payload = await res.json();
    if (payload && typeof payload === 'object' && payload.dados && typeof payload.dados === 'object') {
      return Object.assign({}, payload.dados, { id: payload.id || id });
    }
    return Object.assign({}, payload, { id: (payload && payload.id) || id });
  }

  function resolverDestinoRetorno(paramRetorno, rede, dimensao) {
    if (paramRetorno) {
      try {
        const u = new URL(paramRetorno, window.location.origin);
        if (u.origin === window.location.origin && u.pathname !== window.location.pathname) {
          return u.pathname + u.search + u.hash;
        }
      } catch (_) {}
    }

    if (document.referrer) {
      try {
        const ref = new URL(document.referrer);
        if (ref.origin === window.location.origin && ref.pathname !== window.location.pathname) {
          return ref.pathname + ref.search + ref.hash;
        }
      } catch (_) {}
    }

    const base = (window.CGT_ROTAS && typeof window.CGT_ROTAS.base === 'function')
      ? window.CGT_ROTAS.base()
      : (rede ? '/' + rede + '/' : '/redes/');

    if (dimensao && dimensao.slug) {
      return base + 'dimensoes/' + dimensao.slug + '/';
    }
    return base + 'painel/';
  }

  function navegarDeVolta(paramRetorno, rede, dimensao) {
    if (paramRetorno) {
      const dest = resolverDestinoRetorno(paramRetorno, rede, dimensao);
      window.location.href = dest;
      return;
    }
    if (document.referrer) {
      try {
        const ref = new URL(document.referrer);
        if (ref.origin === window.location.origin && ref.pathname !== window.location.pathname) {
          window.location.href = ref.pathname + ref.search + ref.hash;
          return;
        }
      } catch (_) {}
    }
    if (window.history.length > 1) {
      window.history.back();
      return;
    }
    window.location.href = resolverDestinoRetorno(null, rede, dimensao);
  }

  function montarBarraNoCabecalho(opcoes) {
    const topbar = document.querySelector('.top-navbar');
    const navbarLeft = document.querySelector('.top-navbar .navbar-left');
    const navbarRight = document.querySelector('.top-navbar .cgt-topbar-acoes');

    if (navbarLeft) {
      const h1Padrao = navbarLeft.querySelector('.cg-topbar-title');
      if (h1Padrao) h1Padrao.style.display = 'none';

      let wrapLeft = document.getElementById('a4-topbar-left');
      if (!wrapLeft) {
        wrapLeft = document.createElement('div');
        wrapLeft.id = 'a4-topbar-left';
        wrapLeft.className = 'a4-topbar-left';
        navbarLeft.appendChild(wrapLeft);
      }

      wrapLeft.innerHTML = ''
        + '<button type="button" class="mb-btn mb-btn-secundario" id="a4-btn-voltar">'
        + '  <i class="fi fi-rr-arrow-left" aria-hidden="true"></i>'
        + '  <span>' + esc(tr('Voltar')) + '</span>'
        + '</button>';

      const btnVoltar = wrapLeft.querySelector('#a4-btn-voltar');
      if (btnVoltar && typeof opcoes.aoVoltar === 'function') {
        btnVoltar.addEventListener('click', opcoes.aoVoltar);
      }
    }

    if (topbar) {
      let wrapCenter = document.getElementById('a4-topbar-center');
      if (!wrapCenter) {
        wrapCenter = document.createElement('div');
        wrapCenter.id = 'a4-topbar-center';
        wrapCenter.className = 'a4-topbar-center';
        if (navbarRight && navbarRight.parentNode === topbar) {
          topbar.insertBefore(wrapCenter, navbarRight);
        } else {
          topbar.appendChild(wrapCenter);
        }
      }

      wrapCenter.innerHTML = ''
        + '<strong class="a4-topbar-center-title" id="a4-bc-entidade">'
        + esc(opcoes.entidadeTexto || tr('Documento'))
        + '</strong>';
    }

    if (navbarRight) {
      let wrapRight = document.getElementById('a4-topbar-right');
      if (!wrapRight) {
        wrapRight = document.createElement('div');
        wrapRight.id = 'a4-topbar-right';
        wrapRight.className = 'a4-topbar-right';
        navbarRight.insertBefore(wrapRight, navbarRight.firstChild);
      }

      wrapRight.innerHTML = ''
        + '<button type="button" class="mb-btn mb-btn-secundario" id="a4-btn-imprimir">'
        + '  <i class="fi fi-rr-print" aria-hidden="true"></i>'
        + '  <span>' + esc(tr('Imprimir / Salvar PDF')) + '</span>'
        + '</button>';

      const btnImprimir = wrapRight.querySelector('#a4-btn-imprimir');
      if (btnImprimir) {
        btnImprimir.addEventListener('click', () => {
          window.print();
        });
      }
    }
  }


  // Orçamento da rede: Comitê Gestor (por IES) ou Tema -> rubricas.
  async function iniciarOrcamento(host, rede, params, retorno) {
    const editar = (params.get('modo') || '').toLowerCase() === 'edicao';
    const titulo = editar ? tr('Editar orçamento') : tr('Cadastrar orçamento');
    const voltar = () => navegarDeVolta(retorno, rede, null);
    montarBarraNoCabecalho({ dimensaoTexto: '', entidadeTexto: titulo, aoVoltar: voltar });
    document.title = titulo + ' · CAPES Global';
    const carregar = (c) => window.CGT.carregar(c).catch(() => []);
    const [orcamento, temas, diagnostico, termos, redeCfg] = await Promise.all([
      carregar('orcamento'), carregar('temas'), carregar('diagnostico'), carregar('termos'),
      (window.CGT.configRede ? window.CGT.configRede({ estrito: false }).catch(() => null) : Promise.resolve(null)),
    ]);
    if (!host) return;
    host.innerHTML = '';
    window.CGT_ORC_PAINEL.montar(host, {
      modo: editar ? 'edicao' : 'novo',
      envIdx: params.get('env') || 0,
      linhaIdx: params.get('linha'),
      filtroEdicao: {
        nivel: params.get('nivel') || '',
        ies: params.get('ies') || '',
        tema_id: params.get('tema_id') || params.get('tema') || '',
        exercicio: params.get('exercicio') || '',
        fonte: params.get('fonte') || '',
        fonte_nome: params.get('fonte_nome') || '',
      },
      dados: { orcamento: orcamento || [], temas: temas || [], diagnostico: diagnostico || [], termos: termos || [] },
      rede: redeCfg,
      aoFechar: voltar,
      aoSalvar: async () => {},
    });
  }

  async function iniciar() {
    const params = new URLSearchParams(window.location.search);
    const redeParam = params.get('rede');
    const rede = redeParam
      || (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede())
      || (window.CGT && window.CGT.REDE)
      || '';
    const colecao = (params.get('colecao') || '').trim();
    const id = (params.get('id') || '').trim();
    const variante = (params.get('variante') || '').trim();
    const modo = (params.get('modo') || '').trim().toLowerCase();
    const retorno = (params.get('retorno') || '').trim();

    const host = document.getElementById('a4-form-host');

    montarBarraNoCabecalho({
      dimensaoTexto: '',
      entidadeTexto: tr('Carregando…'),
      aoVoltar: () => navegarDeVolta(retorno, rede, null)
    });

    let sessao = null;
    if (window.CGT_GATE && window.CGT_GATE.pronta) {
      try {
        sessao = await window.CGT_GATE.pronta;
      } catch (_) {}
    }

    if (!colecao) {
      montarBarraNoCabecalho({
        dimensaoTexto: '',
        entidadeTexto: tr('Coleção não informada'),
        aoVoltar: () => navegarDeVolta(retorno, rede, null)
      });
      if (host) {
        host.innerHTML = ''
          + '<div class="a4-state-box a4-state-error" role="alert">'
          + '  <i class="fi fi-rr-exclamation" aria-hidden="true"></i>'
          + '  <p>' + tr('O parâmetro <code>colecao</code> não foi informado na URL.') + '</p>'
          + '</div>';
      }
      return;
    }

    if (colecao === 'orcamento' && window.CGT_ORC_PAINEL) {
      await iniciarOrcamento(host, rede, params, retorno);
      return;
    }

    const meta = resolverMetadados(colecao, variante, sessao);

    if (colecao === 'temas') {
      let listaOds = [];
      let listaPol = [];
      try {
        if (window.CGT_LISTAS) {
          listaOds = (await window.CGT_LISTAS.ods()) || [];
          listaPol = (await window.CGT_LISTAS.politicas()) || [];
        }
      } catch (_) {}
      meta.campos = [
        { nome: 'nome', label: tr('Nome do tema'), obrigatorio: true, frente: true, colSpan: 8, secao: tr('Seção 1 — Dados do Tema') },
        { nome: 'coordenador', label: tr('Coordenador'), frente: true, colSpan: 4 },
        { nome: 'ies_participantes', label: tr('IES participantes'), tipo: 'checklist', listaVertical: true, filtroPlaceholder: tr('Filtrar IES...'), itens: [], frente: true, colSpan: 12, largo: true },
        { nome: 'objetivos', label: tr('Objetivo do tema'), tipo: 'area', rows: 3, largo: true, frente: true, colSpan: 12 },
        { nome: 'justificativa', label: tr('Justificativa'), tipo: 'area', rows: 3, largo: true, frente: true, colSpan: 12 },
        { nome: 'ods', label: tr('ODS Vinculados'), tipo: 'checklist', numerico: true, listaVertical: true, filtroPlaceholder: tr('Filtrar ODS...'), largo: true, frente: true, colSpan: 12,
          secao: tr('Seção 2 — Alinhamento Estratégico'), secaoHr: true,
          itens: listaOds.map(o => ({ valor: String(o.num), label: tr('ODS %{num} — %{nome}', { num: o.num, nome: o.nome }) })) },
        { nome: 'politicas', label: tr('Políticas Nacionais (Anexo IV)'), tipo: 'checklist', listaVertical: true, filtroPlaceholder: tr('Filtrar política nacional...'), largo: true, frente: true, colSpan: 12,
          itens: listaPol.map(pp => ({ valor: pp.sigla, label: pp.nome ? pp.nome + ' (' + pp.sigla + ')' : pp.sigla })) },
      ];
      meta.principais = meta.campos.map(c => c.nome);
      meta.exclusivo = true;
    }

    const temaCtx = (params.get('tema_id') || params.get('tema') || '').trim();
    if (colecao === 'planos') {
      let temasPl = [];
      let listaOdsPl = [];
      let listaPolPl = [];
      try {
        if (window.CGT && typeof window.CGT.carregar === 'function') temasPl = (await window.CGT.carregar('temas')) || [];
        if (window.CGT_LISTAS) {
          listaOdsPl = (await window.CGT_LISTAS.ods()) || [];
          listaPolPl = (await window.CGT_LISTAS.politicas()) || [];
        }
      } catch (_) {}
      const defPlanos = (window.CGT_CAMPOS_DE && window.CGT_CAMPOS_DE('planos', '')) || null;
      const baseCamposPl = defPlanos && Array.isArray(defPlanos.campos)
        ? defPlanos.campos.map(c => Object.assign({}, c))
        : [];
      const camposPl = [];
      baseCamposPl.forEach((c, idx) => {
        if (c.nome === 'tema_nome' || c.nome === 'tema') {
          if (temaCtx) {
            meta.fixos = Object.assign({}, meta.fixos, { tema_id: temaCtx, tema_nome: temaCtx, tema: temaCtx });
            return;
          }
          c.opcoes = temasPl.map(t => ({
            valor: t.id || t.nome,
            label: (t.numero != null && t.numero !== '' ? tr('Tema %{num}: ', { num: t.numero }) : '') + (t.nome || t.titulo || ''),
          }));
        } else if (!id && (c.nome === 'data_inicio' || c.nome === 'data_fim')) {
          c.colSpan = 6;
        } else if (c.nome === 'titulo' && temaCtx && idx > 0) {
          c.secao = tr('Seção 1 — Dados da Ação');
        } else if (c.nome === 'ods') {
          c.itens = listaOdsPl.map(o => ({
            valor: String(o.num),
            label: tr('ODS %{num} — %{nome}', { num: o.num, nome: o.nome }),
          }));
        } else if (c.nome === 'politicas') {
          c.itens = listaPolPl.map(pp => ({
            valor: pp.sigla,
            label: (pp.nome ? pp.nome + ' (' + pp.sigla + ')' : pp.sigla),
          }));
        }
        camposPl.push(c);
      });
      meta.campos = camposPl;
      meta.principais = camposPl.map(c => c.nome);
      meta.exclusivo = true;
    }

    const UF_REGIAO_IBGE = {
      AC: 'NORTE', AL: 'NORDESTE', AM: 'NORTE', AP: 'NORTE', BA: 'NORDESTE',
      CE: 'NORDESTE', DF: 'CENTRO_OESTE', ES: 'SUDESTE', GO: 'CENTRO_OESTE',
      MA: 'NORDESTE', MG: 'SUDESTE', MS: 'CENTRO_OESTE', MT: 'CENTRO_OESTE',
      PA: 'NORTE', PB: 'NORDESTE', PE: 'NORDESTE', PI: 'NORDESTE', PR: 'SUL',
      RJ: 'SUDESTE', RN: 'NORDESTE', RO: 'NORTE', RR: 'NORTE', RS: 'SUL',
      SC: 'SUL', SE: 'NORDESTE', SP: 'SUDESTE', TO: 'NORTE',
    };

    if (colecao === 'diagnostico') {
      const defDiag = (window.CGT_CAMPOS_DE && window.CGT_CAMPOS_DE('diagnostico', '')) || null;
      const baseDiag = defDiag && Array.isArray(defDiag.campos)
        ? defDiag.campos.map(c => Object.assign({}, c))
        : [];
      const permitidosDiag = new Set([
        'ies', 'papel', 'nome_completo', 'cnpj', 'natureza_juridica',
        'uf_sede', 'municipio_sede', 'regiao', 'endereco_sede',
      ]);
      const camposDiag = baseDiag
        .filter(c => permitidosDiag.has(c.nome))
        .map(c => {
          if (c.nome === 'ies' && id) return Object.assign({}, c, { readonly: true, colSpan: 4 });
          if (c.nome === 'papel') return Object.assign({}, c, { colSpan: 4 });
          if (c.nome === 'nome_completo') return Object.assign({}, c, { colSpan: 8 });
          if (c.nome === 'cnpj') return Object.assign({}, c, { colSpan: 4 });
          if (c.nome === 'natureza_juridica') return Object.assign({}, c, { colSpan: 4 });
          if (c.nome === 'uf_sede') return Object.assign({}, c, { colSpan: 3 });
          if (c.nome === 'municipio_sede') return Object.assign({}, c, { label: tr('Cidade / Município da Sede'), colSpan: 5 });
          if (c.nome === 'regiao') return Object.assign({}, c, { colSpan: 4 });
          if (c.nome === 'endereco_sede') return Object.assign({}, c, { colSpan: 12 });
          return c;
        });
      camposDiag.push(
        { nome: 'dirigente_nome', label: tr('Nome do Dirigente Máximo'), tipo: 'texto', frente: true, colSpan: 5 },
        { nome: 'dirigente_cargo', label: tr('Cargo do Dirigente'), tipo: 'texto', frente: true, colSpan: 4, placeholder: tr('Ex.: Reitor(a)') },
        { nome: 'dirigente_inicio_mandato', label: tr('Início do Mandato'), tipo: 'data', frente: true, colSpan: 3 }
      );
      meta.campos = camposDiag;
      meta.principais = camposDiag.map(c => c.nome);
      meta.exclusivo = true;
      meta.derivar = (d) => {
        const out = Object.assign({}, d || {});
        const ufSede = String(out.uf_sede || '').trim().toUpperCase();
        if (ufSede) {
          out.uf_sede = ufSede;
          out.uf = ufSede;
          if (UF_REGIAO_IBGE[ufSede]) out.regiao = UF_REGIAO_IBGE[ufSede];
        }
        if (out.municipio_sede) out.municipio = String(out.municipio_sede).trim();
        if (out.cnpj) {
          const limpo = String(out.cnpj).replace(/\D/g, '');
          out.cnpj = limpo || null;
        }
        return out;
      };
    }

    if (colecao === 'projetos') {
      const defProj = (window.CGT_CAMPOS_DE && window.CGT_CAMPOS_DE('projetos', '')) || null;
      const baseCamposProj = defProj && Array.isArray(defProj.campos)
        ? defProj.campos.map(c => Object.assign({}, c))
        : [];
      const camposProj = [];
      baseCamposProj.forEach((c) => {
        if (c.nome === 'tema_id' && temaCtx) {
          meta.fixos = Object.assign({}, meta.fixos, { tema_id: temaCtx, tema: temaCtx });
          return;
        }
        camposProj.push(c);
      });
      meta.campos = camposProj;
      meta.principais = camposProj.map(c => c.nome);
      meta.exclusivo = true;
    }

    const tituloLimpo = String(meta.tituloBase || colecao)
      .replace(/^(novo|nova|cadastrar|registrar|editar)\s+/i, '');
    const tituloDocumento = modo === 'visualizar'
      ? tr('Visualizar %{titulo}', { titulo: tituloLimpo })
      : (id
        ? tr('Editar %{titulo}', { titulo: tituloLimpo })
        : (colecao === 'afastamentos'
          ? tr('Registrar %{titulo}', { titulo: tituloLimpo })
          : tr('Cadastrar %{titulo}', { titulo: tituloLimpo })));

    document.title = tituloDocumento + ' · CAPES Global';

    montarBarraNoCabecalho({
      dimensaoTexto: meta.dimensao ? (meta.dimensao.curto || meta.dimensao.nome || meta.dimensao.titulo) : '',
      entidadeTexto: tituloDocumento,
      aoVoltar: () => navegarDeVolta(retorno, rede, meta.dimensao)
    });

    if (colecao === 'pedidos') {
      if (!window.CGT_PEDIDO || typeof window.CGT_PEDIDO.abrir !== 'function') {
        if (host) {
          host.innerHTML = ''
            + '<div class="a4-state-box a4-state-error" role="alert">'
            + '  <i class="fi fi-rr-exclamation" aria-hidden="true"></i>'
            + '  <p>' + esc(tr('O módulo de Solicitação de Custeio não foi carregado.')) + '</p>'
            + '</div>';
        }
        return;
      }
      let pedido = null;
      if (id) {
        try {
          pedido = await carregarRegistro(rede, 'pedidos', id);
        } catch (err) {
          if (host) {
            host.innerHTML = ''
              + '<div class="a4-state-box a4-state-error" role="alert">'
              + '  <i class="fi fi-rr-exclamation" aria-hidden="true"></i>'
              + '  <p>' + esc(err && err.message ? err.message : tr('Erro ao carregar pedido.')) + '</p>'
              + '</div>';
          }
          return;
        }
      }
      const modo = (params.get('modo') || '').trim();
      const projetoNome = (params.get('projeto_nome') || '').trim();
      await window.CGT_PEDIDO.abrir({
        host: host,
        sessao: sessao,
        rede: rede,
        pedido: pedido,
        modo: modo || undefined,
        projeto_nome: projetoNome || undefined,
        aoGravar: () => navegarDeVolta(retorno, rede, meta.dimensao),
        aoCancelar: () => navegarDeVolta(retorno, rede, meta.dimensao),
      });
      return;
    }

    let bolsaPreCarregada = null;
    if (colecao === 'bolsas') {
      let bolsa = null;
      if (id) {
        try {
          const token = localStorage.getItem('cgt_token');
          const rBolsa = await fetch('/api/mobilidade/' + encodeURIComponent(rede) + '/bolsas/' + encodeURIComponent(id), {
            headers: token ? { Authorization: 'Bearer ' + token } : {},
          });
          if (!rBolsa.ok) {
            const errB = await rBolsa.json().catch(() => ({}));
            throw new Error(errB.detail || tr('Erro ao carregar indicação de bolsa (HTTP %{status}).', { status: rBolsa.status }));
          }
          bolsa = await rBolsa.json();
        } catch (err) {
          if (host) {
            host.innerHTML = ''
              + '<div class="a4-state-box a4-state-error" role="alert">'
              + '  <i class="fi fi-rr-exclamation" aria-hidden="true"></i>'
              + '  <p>' + esc(err && err.message ? err.message : tr('Erro ao carregar indicação de bolsa.')) + '</p>'
              + '</div>';
          }
          return;
        }
      }
      const abrirFicha54 = !!(bolsa && String(bolsa.origem_registro || '').toUpperCase() === 'SISTEMA_PEDIDOS')
        || params.get('ficha') === '5.4';
      if (!abrirFicha54) {
        if (!window.CGT_BOLSA || typeof window.CGT_BOLSA.abrir !== 'function') {
          if (host) {
            host.innerHTML = ''
              + '<div class="a4-state-box a4-state-error" role="alert">'
              + '  <i class="fi fi-rr-exclamation" aria-hidden="true"></i>'
              + '  <p>' + esc(tr('O módulo de Indicação de Bolsa não foi carregado.')) + '</p>'
              + '</div>';
          }
          return;
        }
        await window.CGT_BOLSA.abrir({
          host: host,
          sessao: sessao,
          rede: rede,
          bolsa: bolsa,
          aoSalvar: () => navegarDeVolta(retorno, rede, meta.dimensao),
          aoCancelar: () => navegarDeVolta(retorno, rede, meta.dimensao),
        });
        return;
      }
      bolsaPreCarregada = bolsa;
      const tituloFicha54 = modo === 'visualizar'
        ? tr('Visualizar Ficha da Bolsa (Form 5.4)')
        : tr('Editar Ficha da Bolsa (Form 5.4)');
      document.title = tituloFicha54 + ' · CAPES Global';
      montarBarraNoCabecalho({
        dimensaoTexto: meta.dimensao ? (meta.dimensao.curto || meta.dimensao.nome || meta.dimensao.titulo) : tr('Mobilidade'),
        entidadeTexto: tituloFicha54,
        aoVoltar: () => navegarDeVolta(retorno, rede, meta.dimensao),
      });
    }

    if (!meta.campos || !meta.campos.length) {
      if (host) {
        host.innerHTML = ''
          + '<div class="a4-state-box a4-state-error" role="alert">'
          + '  <i class="fi fi-rr-exclamation" aria-hidden="true"></i>'
          + '  <p>' + tr('Nenhum metadado de formulário encontrado para a coleção <code>%{colecao}</code>.', { colecao: esc(colecao) }) + '</p>'
          + '</div>';
      }
      return;
    }

    let idResolvido = id;
    let valores;
    if (bolsaPreCarregada) {
      valores = normalizarValoresColecao(colecao, bolsaPreCarregada, variante);
    } else if (idResolvido) {
      try {
        const docBruto = await carregarRegistro(rede, colecao, idResolvido, variante);
        valores = normalizarValoresColecao(colecao, docBruto, variante);
      } catch (err) {
        if (host) {
          host.innerHTML = ''
            + '<div class="a4-state-box a4-state-error" role="alert">'
            + '  <i class="fi fi-rr-exclamation" aria-hidden="true"></i>'
            + '  <p>' + esc(err && err.message ? err.message : tr('Erro ao carregar os dados do registro.')) + '</p>'
            + '</div>';
        }
        return;
      }
    } else if (colecao === 'governanca') {
      try {
        const token = localStorage.getItem('cgt_token');
        const resGov = await fetch('/api/governanca/' + encodeURIComponent(rede) + '/plano', {
          headers: token ? { 'Authorization': 'Bearer ' + token } : {}
        });
        const docGov = resGov.ok ? await resGov.json().catch(() => null) : null;
        if (docGov && docGov.id) {
          idResolvido = String(docGov.id);
          valores = normalizarValoresColecao(colecao, docGov);
        }
      } catch (_) {}
    }

    // Opções de tema_id/tema_rede: o próprio form-cadastro.js preenche via
    // obterTemasDaRede() quando o campo chega sem opções (usa o nome do tema,
    // que é a chave real; temas do GAIA não têm "numero" nem "id" confiáveis,
    // e o bloco antigo aqui gravava "undefined" como valor do select).

    if (!idResolvido && (colecao === 'presencas_internacionais' || (colecao === 'curriculo_internacional' && (variante === 'curso' || variante === 'evento' || variante === 'acolhimento'))) && sessao) {
      const iesSessao = sessao.instituicao_id || sessao.ies || sessao.instituicao || '';
      if (iesSessao && (!valores || !valores.instituicao_id)) {
        valores = Object.assign({}, valores || {}, { instituicao_id: iesSessao });
      }
    }

    if (!idResolvido && colecao === 'editais_internos' && sessao) {
      const iesSessao = sessao.instituicao_id || sessao.ies || sessao.instituicao || '';
      if (iesSessao && (!valores || !valores.ies_emissora)) {
        valores = Object.assign({}, valores || {}, { ies_emissora: iesSessao });
      }
    }

  async function renderVisualizacaoA4(host, opts) {
    if (!host) return;
    const { colecao, doc, rede, id, retorno, dimensao, gravar } = opts;
    const d = doc || {};
    const fmtData = v => {
      if (!v) return '—';
      const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})/);
      return m ? `${m[3]}/${m[2]}/${m[1]}` : String(v);
    };
    const fmtMoeda = v => {
      if (v === '' || v == null) return '—';
      const n = Number(v);
      return Number.isFinite(n)
        ? n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
        : String(v);
    };
    const STATUS_MAP = {
      planejado: tr('Planejado'),
      em_planejamento: tr('Em planejamento'),
      em_andamento: tr('Em andamento'),
      em_execucao: tr('Em execução'),
      concluido: tr('Concluído'),
      cancelado: tr('Cancelado')
    };
    const TIPO_MAP = {
      pesquisa: tr('Pesquisa'),
      projeto_pesquisa: tr('Projeto de Pesquisa'),
      ensino: tr('Ensino'),
      extensao: tr('Extensão'),
      missao_tecnica: tr('Missão Técnica'),
      workshop: tr('Workshop / Evento'),
      processo_seletivo: tr('Processo Seletivo'),
      publicacao: tr('Publicação'),
      edital_interno: tr('Edital Interno'),
      outro: tr('Outro')
    };

    const ehPlano = colecao === 'planos';
    const tituloDoc = ehPlano
      ? ((d.numero != null ? d.numero + '. ' : '') + (d.titulo || tr('Ação do Plano de Ação')))
      : (d.nome || d.titulo || tr('Projeto de Pesquisa'));
    const temaTexto = d.tema || '';
    const statusTexto = STATUS_MAP[d.status] || d.status || (ehPlano ? tr('Em planejamento') : '—');
    const tipoTexto = TIPO_MAP[d.tipo] || d.tipo || '—';

    let listaOds = [];
    let listaPol = [];
    if (ehPlano && window.CGT_LISTAS) {
      try {
        listaOds = (await window.CGT_LISTAS.ods()) || [];
        listaPol = (await window.CGT_LISTAS.politicas()) || [];
      } catch (_) {}
    }
    const odsMap = Object.fromEntries(listaOds.map(o => [String(o.num), tr('ODS %{num} — %{nome}', { num: o.num, nome: o.nome })]));
    const polMap = Object.fromEntries(listaPol.map(p => [String(p.sigla || p.codigo || p.id), `${p.nome} (${p.sigla || p.codigo || p.id})`]));

    const campoKV = (rot, val, span) => `
      <div class="a4-view-field${span ? ' a4-view-field--full' : ''}">
        <span class="a4-view-label">${esc(rot)}</span>
        <span class="a4-view-value">${esc(val || '—')}</span>
      </div>`;

    let sec1Html = '';
    let sec2Html = '';
    let sec3Html = '';

    if (ehPlano) {
      const progressoStr = d.progresso != null && d.progresso !== '' ? `${d.progresso}%` : '0%';
      sec1Html = `
        <div class="a4-section-header">${esc(tr('Seção 1 — Dados da Ação'))}</div>
        <div class="a4-view-grid">
          ${campoKV(tr('IES Responsável'), d.ies || '—')}
          ${campoKV(tr('Tipo de Ação'), tipoTexto)}
          ${campoKV(tr('Redução de Assimetrias'), d.reduz_assimetrias ? tr('Sim') : tr('Não'))}
          ${campoKV(tr('Início'), fmtData(d.data_inicio))}
          ${campoKV(tr('Término Previsto'), fmtData(d.data_fim))}
          ${campoKV(tr('Prazo'), fmtData(d.prazo))}
          ${campoKV(tr('Situação'), statusTexto)}
          ${campoKV(tr('Responsável'), d.responsavel || '—')}
          ${campoKV(tr('E-mail para Avisos'), d.responsavel_email || '—')}
          ${campoKV(tr('Orçamento Previsto'), fmtMoeda(d.orcamento))}
          ${campoKV(tr('Progresso'), progressoStr)}
        </div>
        <div class="a4-view-text-block">
          <span class="a4-view-label">${esc(tr('Descrição da Ação'))}</span>
          <p class="a4-view-paragraph">${d.descricao ? esc(d.descricao) : esc(tr('Nenhuma descrição cadastrada.'))}</p>
        </div>
        ${d.justificativa_nao_execucao ? `
        <div class="a4-view-text-block a4-view-text-block--warn">
          <span class="a4-view-label">${esc(tr('Justificativa de Não Execução'))}</span>
          <p class="a4-view-paragraph">${esc(d.justificativa_nao_execucao)}</p>
        </div>` : ''}`;

      const odsArr = Array.isArray(d.ods) ? d.ods : [];
      const polArr = Array.isArray(d.politicas) ? d.politicas : [];
      sec2Html = `
        <hr class="fc-secao-hr">
        <div class="a4-section-header">${esc(tr('Seção 2 — Alinhamento Estratégico'))}</div>
        <div class="a4-view-text-block">
          <span class="a4-view-label">${esc(tr('ODS Vinculados (%{n})', { n: odsArr.length }))}</span>
          ${odsArr.length
            ? `<ul class="a4-view-list">${odsArr.map(v => `<li>${esc(odsMap[String(v)] || tr('ODS %{num}', { num: v }))}</li>`).join('')}</ul>`
            : `<p class="a4-view-empty">${esc(tr('Nenhum ODS vinculado.'))}</p>`}
        </div>
        <div class="a4-view-text-block">
          <span class="a4-view-label">${esc(tr('Políticas Nacionais (Anexo IV) (%{n})', { n: polArr.length }))}</span>
          ${polArr.length
            ? `<ul class="a4-view-list">${polArr.map(v => `<li>${esc(polMap[String(v)] || v)}</li>`).join('')}</ul>`
            : `<p class="a4-view-empty">${esc(tr('Nenhuma política nacional vinculada.'))}</p>`}
        </div>`;

      const indArr = (Array.isArray(d.indicadores) && d.indicadores.length) ? d.indicadores
        : (Array.isArray(d.indicadores_metas) ? d.indicadores_metas : []).map(i => ({
            nome: i.titulo || i.nome, natureza: /quali/i.test(String(i.tipo || '')) ? 'qualitativo' : 'quantitativo',
            unidade: i.unidade, situacao_atual: i.situacao_atual, meta_2_ano: i.meta_2_ano, meta_5_ano: i.meta_final,
          }));
      sec3Html = `
        <hr class="fc-secao-hr">
        <div class="a4-section-header">${esc(tr('Seção 3 — Indicadores & Metas (%{n})', { n: indArr.length }))}</div>
        ${indArr.length ? `
          <div class="a4-view-table-wrap">
            <table class="a4-view-table">
              <thead>
                <tr>
                  <th>${esc(tr('Indicador'))}</th>
                  <th>${esc(tr('Natureza'))}</th>
                  <th>${esc(tr('Unidade'))}</th>
                  <th>${esc(tr('Situação Atual'))}</th>
                  <th>${esc(tr('Meta 2º Ano'))}</th>
                  <th>${esc(tr('Meta Final'))}</th>
                </tr>
              </thead>
              <tbody>
                ${indArr.map(ind => `
                  <tr>
                    <td>${esc(ind.nome || ind.indicador || '—')}</td>
                    <td>${esc(ind.natureza === 'qualitativo' ? tr('Qualitativo') : tr('Quantitativo'))}</td>
                    <td>${esc(ind.unidade || '—')}</td>
                    <td>${esc(ind.situacao_atual != null && ind.situacao_atual !== '' ? ind.situacao_atual : '—')}</td>
                    <td>${esc([ind.meta_2_ano, ind.meta_2ano, ind.meta_intermediaria].find(v => v != null && v !== '') ?? '—')}</td>
                    <td>${esc([ind.meta_5_ano, ind.meta_5ano, ind.meta_final].find(v => v != null && v !== '') ?? '—')}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>` : `<p class="a4-view-empty">${esc(tr('Nenhum indicador cadastrado.'))}</p>`}`;
    } else {
      const declLista = [
        ['declaracao_nacionalidade', tr('Nacionalidade brasileira ou visto permanente')],
        ['declaracao_saude', tr('Aptidão física e mental (Anexo X Cl. 3ª-V)')],
        ['declaracao_militar', tr('Quitação com obrigações militares')],
        ['declaracao_eleitoral', tr('Quitação com obrigações eleitorais')],
        ['declaracao_sem_impedimento_saida', tr('Ausência de impedimento de saída do país')],
        ['declaracao_sem_restricao_cadin', tr('Ausência de restrição no CADIN / Dívida Ativa')],
        ['declaracao_adimplente_capes', tr('Adimplência junto à CAPES')],
      ];
      sec1Html = `
        <div class="a4-section-header">${esc(tr('Seção 1 — Dados do Projeto'))}</div>
        <div class="a4-view-grid">
          ${campoKV(tr('IES Executora'), d.ies_executora || d.ies || '—')}
          ${campoKV(tr('Coordenador'), d.coordenador || '—')}
          ${campoKV(tr('CPF do Coordenador'), d.coordenador_cpf || '—')}
          ${campoKV(tr('Regime de Vínculo'), d.regime_vinculo === 'efetivo_permanente' ? tr('Efetivo permanente') : (d.regime_vinculo || '—'))}
          ${campoKV(tr('Titulação do Doutorado'), fmtData(d.data_titulacao_doutorado))}
          ${campoKV(tr('PPG Vinculado'), d.ppg_vinculado || '—')}
          ${campoKV(tr('Início da Vigência'), fmtData(d.vigencia_inicio || d.inicio || d.data_inicio))}
          ${campoKV(tr('Fim da Vigência'), fmtData(d.vigencia_fim || d.fim || d.data_fim))}
          ${campoKV(tr('Número do AUXPE'), d.numero_auxpe || '—')}
          ${campoKV(tr('Situação'), statusTexto)}
        </div>
        <div class="a4-view-text-block">
          <span class="a4-view-label">${esc(tr('Descrição'))}</span>
          <p class="a4-view-paragraph">${d.descricao ? esc(d.descricao) : esc(tr('Nenhuma descrição cadastrada.'))}</p>
        </div>`;

      sec2Html = `
        <hr class="fc-secao-hr">
        <div class="a4-section-header">${esc(tr('Seção 2 — Elegibilidade do Coordenador (Anexo X)'))}</div>
        <div class="a4-view-checklist">
          ${declLista.map(([k, lbl]) => `
            <span class="a4-view-check-item">${d[k] ? '☑' : '☐'} ${esc(lbl)}</span>`).join('')}
        </div>`;
    }

    const editParams = new URLSearchParams();
    if (rede) editParams.set('rede', rede);
    editParams.set('colecao', colecao);
    editParams.set('id', String(id));
    if (temaTexto) editParams.set('tema', temaTexto);
    if (retorno) editParams.set('retorno', retorno);
    const editUrl = '/redes/cadastro.html?' + editParams.toString();

    const podeEditar = !gravar || (window.CGT_GATE && typeof window.CGT_GATE.pode === 'function' ? window.CGT_GATE.pode(gravar) : true);

    host.innerHTML = `
      <header class="a4-doc-header">
        <div class="a4-doc-title-group">
          <span class="a4-doc-badge">${esc(ehPlano ? tr('Ação do Plano de Ação') : tr('Projeto de Pesquisa'))}</span>
          <h1 class="a4-doc-title">${esc(tituloDoc)}</h1>
          ${temaTexto ? `<p class="a4-doc-subtitle">${esc(tr('Tema Estratégico: %{tema}', { tema: temaTexto }))}</p>` : ''}
        </div>
        <div class="a4-doc-meta">
          <div class="a4-doc-meta-row">
            <span class="a4-doc-meta-label">${esc(tr('Situação'))}</span>
            <span class="a4-doc-meta-val">${esc(statusTexto)}</span>
          </div>
          <div class="a4-doc-meta-row">
            <span class="a4-doc-meta-label">IES</span>
            <span class="a4-doc-meta-val">${esc(d.ies || d.ies_executora || '—')}</span>
          </div>
          ${ehPlano ? `
          <div class="a4-doc-meta-row">
            <span class="a4-doc-meta-label">${esc(tr('Progresso'))}</span>
            <span class="a4-doc-meta-val">${esc(String(d.progresso != null && d.progresso !== '' ? d.progresso : 0))}%</span>
          </div>` : ''}
        </div>
      </header>
      <div class="a4-view-content">
        ${sec1Html}
        ${sec2Html}
        ${sec3Html}
      </div>
      <div class="a4-view-actions">
        <button type="button" class="mb-btn mb-btn-secundario" id="a4-view-voltar">${esc(tr('Voltar'))}</button>
        ${ehPlano && podeEditar && d.responsavel_email ? `<button type="button" class="mb-btn mb-btn-secundario" id="a4-view-avisar">${esc(tr('Enviar aviso ao responsável'))}</button>` : ''}
        ${podeEditar ? `<a class="mb-btn mb-btn-primario" href="${esc(editUrl)}">${esc(tr('Editar'))}</a>` : ''}
      </div>
    `;

    document.getElementById('a4-view-voltar')?.addEventListener('click', () => {
      navegarDeVolta(retorno, rede, dimensao);
    });
    const btnAvisar = document.getElementById('a4-view-avisar');
    if (btnAvisar) {
      btnAvisar.addEventListener('click', async () => {
        btnAvisar.disabled = true;
        try {
          const token = localStorage.getItem('cgt_token');
          const res = await fetch('/api/planejamento/' + encodeURIComponent(rede) + '/planos/' + encodeURIComponent(id) + '/avisar-responsavel', {
            method: 'POST',
            headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}),
            body: JSON.stringify({}),
          });
          const body = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(typeof body.detail === 'string' ? body.detail : tr('Falha ao enviar aviso.'));
          if (window.CGT_FORM && typeof window.CGT_FORM.toast === 'function') {
            window.CGT_FORM.toast(tr('Aviso enviado para %{email}.', { email: d.responsavel_email }));
          }
        } catch (err) {
          if (window.CGT_FORM && typeof window.CGT_FORM.toast === 'function') {
            window.CGT_FORM.toast((err && err.message) || tr('Não foi possível enviar o aviso.'), 'erro');
          }
        } finally {
          btnAvisar.disabled = false;
        }
      });
    }
  }

    if (modo === 'visualizar' && idResolvido && (colecao === 'planos' || colecao === 'projetos')) {
      await renderVisualizacaoA4(host, {
        colecao,
        doc: valores,
        rede,
        id: idResolvido,
        retorno,
        dimensao: meta.dimensao,
        gravar: meta.gravar
      });
      return;
    }

    if (!host || !window.CGT_FORM || typeof window.CGT_FORM.render !== 'function') return;

    window.CGT_FORM.render(host, {
      colecao: colecao,
      id: idResolvido || undefined,
      valores: valores,
      titulo: tituloDocumento,
      campos: meta.campos,
      principais: meta.principais,
      fixos: meta.fixos,
      exclusivo: meta.exclusivo,
      // Infraestrutura da IES: com "Sim", grava o nome da unidade (gov-ies-a4.js).
      derivar: (colecao === 'governanca_ies' && window.CGT_GOV_IES_A4)
        ? window.CGT_GOV_IES_A4.derivar
        : (colecao === 'riscos' && window.CGT_RISCOS_A4)
          ? window.CGT_RISCOS_A4.derivar
          : (colecao === 'bancas_internacionais' && window.CGT_BANCAS_A4)
            // IES da rede pelo programa; ano pela data (bancas-a4.js).
            ? async (d) => Object.assign({}, meta.derivar ? (await meta.derivar(d)) || {} : {}, window.CGT_BANCAS_A4.derivar(d))
          : (colecao === 'projetos_cooperacao' && window.CGT_PROJETOS_A4)
            // Ano e moeda derivados (projetos-a4.js).
            ? async (d) => Object.assign({}, meta.derivar ? (await meta.derivar(d)) || {} : {}, window.CGT_PROJETOS_A4.derivar(d))
          : (colecao === 'redes_internacionais' && window.CGT_REDES_A4)
            // Ano derivado do ano de ingresso (redes-a4.js).
            ? async (d) => Object.assign({}, meta.derivar ? (await meta.derivar(d)) || {} : {}, window.CGT_REDES_A4.derivar(d))
          : (colecao === 'visibilidade_internacional' && window.CGT_VISIBILIDADE_A4)
            // Ano derivado da data do evento/marco (visibilidade-a4.js).
            ? async (d) => Object.assign({}, meta.derivar ? (await meta.derivar(d)) || {} : {}, window.CGT_VISIBILIDADE_A4.derivar(d))
          : (colecao === 'comunicacao_ppgs' && window.CGT_COMUNICACAO_PPGS_A4)
            // Ano e traduzido derivados (comunicacao-ppgs-a4.js).
            ? async (d) => Object.assign({}, meta.derivar ? (await meta.derivar(d)) || {} : {}, window.CGT_COMUNICACAO_PPGS_A4.derivar(d))
          : (colecao === 'curriculo_internacional' && variante === 'disciplina' && window.CGT_DISCIPLINA_A4)
            // Idioma "Outro" → texto digitado (disciplina-a4.js).
            ? async (d) => Object.assign({}, meta.derivar ? (await meta.derivar(d)) || {} : {}, window.CGT_DISCIPLINA_A4.derivar(d))
          : (colecao === 'curriculo_internacional' && variante === 'curso' && window.CGT_CURSO_A4)
            // Ano pela data de início e participantes inteiros >= 0 (curso-a4.js).
            ? async (d) => Object.assign({}, meta.derivar ? (await meta.derivar(d)) || {} : {}, window.CGT_CURSO_A4.derivar(d))
          : (colecao === 'curriculo_internacional' && variante === 'evento' && window.CGT_EVENTO_A4)
            // Ano pela data de realização, público inteiro >= 0 e booleano do seminário anual (evento-a4.js).
            ? async (d) => Object.assign({}, meta.derivar ? (await meta.derivar(d)) || {} : {}, window.CGT_EVENTO_A4.derivar(d))
          : (colecao === 'presencas_internacionais' && window.CGT_PRESENCA_A4)
            // Ano pela data de início e coerência entre vínculo e is_mobilidade_formal (presenca-a4.js).
            ? async (d) => Object.assign({}, meta.derivar ? (await meta.derivar(d)) || {} : {}, window.CGT_PRESENCA_A4.derivar(d))
          : (colecao === 'curriculo_internacional' && variante === 'acolhimento' && window.CGT_ACOLHIMENTO_A4)
            // Ano pela data de início e sincronização ies = instituicao_id (acolhimento-a4.js).
            ? async (d) => Object.assign({}, meta.derivar ? (await meta.derivar(d)) || {} : {}, window.CGT_ACOLHIMENTO_A4.derivar(d))
          : (colecao === 'editais_internos' && window.CGT_EDITAL_INTERNO_A4)
            // Ano pela data de publicação e declaração booleana (edital-interno-a4.js).
            ? async (d) => Object.assign({}, meta.derivar ? (await meta.derivar(d)) || {} : {}, window.CGT_EDITAL_INTERNO_A4.derivar(d))
          : (colecao === 'afastamentos' && window.CGT_AFASTAMENTO_A4)
            // Duração por modalidade, país por fluxo e ano 2026-2031 (afastamento-a4.js).
            ? async (d) => Object.assign({}, meta.derivar ? (await meta.derivar(d)) || {} : {}, window.CGT_AFASTAMENTO_A4.derivar(d))
          : (colecao === 'convenios' && window.CGT_CONVENIOS_A4)
            // Região/BRICS (convenioCooperacao) + início, cotutela e PPG (convenios-a4.js).
            ? async (d) => Object.assign({}, meta.derivar ? (await meta.derivar(d)) || {} : {}, window.CGT_CONVENIOS_A4.derivar(d))
          : (colecao === 'producao_cientifica' && window.CGT_PRODUCAO_A4)
            // País ISO-2, coautores e campos opcionais (producao-a4.js).
            ? async (d) => Object.assign({}, meta.derivar ? (await meta.derivar(d)) || {} : {}, window.CGT_PRODUCAO_A4.derivar(d))
          : (colecao === 'setor_nao_academico' && window.CGT_SETOR_NAO_ACADEMICO_A4)
            // Ano pela data de início e alcance internacional pelo país (setor-nao-academico-a4.js).
            ? async (d) => Object.assign({}, meta.derivar ? (await meta.derivar(d)) || {} : {}, window.CGT_SETOR_NAO_ACADEMICO_A4.derivar(d))
          : ((colecao === 'producoes_impacto_sociedade' || colecao === 'producoes_impacto') && window.CGT_PRODUCAO_IMPACTO_A4)
            // Campos opcionais e ano inteiro (producao-impacto-a4.js).
            ? async (d) => Object.assign({}, meta.derivar ? (await meta.derivar(d)) || {} : {}, window.CGT_PRODUCAO_IMPACTO_A4.derivar(d))
          : (colecao === 'planos' && window.CGT_PLANOS_A4)
            // Booleano, ODS numéricos, marcos e vazios (planos-a4.js).
            ? async (d) => Object.assign({}, meta.derivar ? (await meta.derivar(d)) || {} : {}, window.CGT_PLANOS_A4.derivar(d))
          : (colecao === 'projetos' && window.CGT_PROJETOS_REDE_A4)
            // Tema, preservação de CPF mascarado e vazios (projetos-rede-a4.js).
            ? async (d) => Object.assign({}, meta.derivar ? (await meta.derivar(d)) || {} : {}, window.CGT_PROJETOS_REDE_A4.derivar(d))
            : (colecao === 'reunioes' && window.CGT_REUNIOES_A4)
              // Tipo/instância, data_envio_capes e ano derivados (reunioes-a4).
              ? async (d) => Object.assign({}, meta.derivar ? (await meta.derivar(d)) || {} : {}, window.CGT_REUNIOES_A4.derivar(d))
              : meta.derivar,
      aberto: true,
      layoutA4: true,
      ajuda: meta.ajuda,
      gravar: meta.gravar,
      aoSalvar: () => {
        navegarDeVolta(retorno, rede, meta.dimensao);
      },
      aoCancelar: () => {
        navegarDeVolta(retorno, rede, meta.dimensao);
      }
    });

    // Infraestrutura da IES: famílias, estados com nome, PPGs por nota (gov-ies-a4.js).
    if (colecao === 'governanca_ies' && window.CGT_GOV_IES_A4) {
      window.CGT_GOV_IES_A4.ajustar(host, { rede: rede, id: idResolvido || '', valores: valores || null });
    }

    // Plano de Governança da Rede: famílias, vigência e formalização em PDF (governanca-a4.js).
    if (colecao === 'governanca' && window.CGT_GOVERNANCA_A4) {
      window.CGT_GOVERNANCA_A4.ajustar(host, {
        id: idResolvido || '',
        valores: valores || null,
        temArquivo: !!(valores && valores.arquivo_id),
      });
    }

    // PEI / PDI: famílias, situação segmentada e pé da folha (pei-a4.js).
    if (colecao === 'plano_acao_pei' && window.CGT_PEI_A4) {
      window.CGT_PEI_A4.ajustar(host, {
        rede: rede,
        id: idResolvido || '',
        temArquivo: !!(valores && (valores.arquivo || valores.arquivo_id)),
      });
    }

    // Risco institucional: famílias, nível calculado e instância segmentada (riscos-a4.js).
    if (colecao === 'riscos' && window.CGT_RISCOS_A4) {
      window.CGT_RISCOS_A4.ajustar(host, { valores: valores || null });
    }

    // Banca internacional: famílias, segmentados, IES pelo programa (bancas-a4.js).
    if (colecao === 'bancas_internacionais' && window.CGT_BANCAS_A4) {
      window.CGT_BANCAS_A4.ajustar(host, { id: idResolvido || '' });
    }

    // Projeto de cooperação: famílias, fomento/situação segmentados, moeda e datas (projetos-a4.js).
    if (colecao === 'projetos_cooperacao' && window.CGT_PROJETOS_A4) {
      window.CGT_PROJETOS_A4.ajustar(host, { id: idResolvido || '' });
    }

    // Rede ou consórcio internacional: famílias, papel/situação segmentados (redes-a4.js).
    if (colecao === 'redes_internacionais' && window.CGT_REDES_A4) {
      window.CGT_REDES_A4.ajustar(host, { id: idResolvido || '' });
    }

    // Visibilidade internacional: famílias, tipo segmentado, público só em eventos (visibilidade-a4.js).
    if (colecao === 'visibilidade_internacional' && window.CGT_VISIBILIDADE_A4) {
      window.CGT_VISIBILIDADE_A4.ajustar(host, { id: idResolvido || '' });
    }

    // Página de PPG em língua estrangeira: famílias, nota/situação segmentadas (comunicacao-ppgs-a4.js).
    if (colecao === 'comunicacao_ppgs' && window.CGT_COMUNICACAO_PPGS_A4) {
      window.CGT_COMUNICACAO_PPGS_A4.ajustar(host, { id: idResolvido || '' });
    }

    // Disciplina em língua estrangeira: famílias, semestre segmentado e idioma "Outro" (disciplina-a4.js).
    if (colecao === 'curriculo_internacional' && variante === 'disciplina' && window.CGT_DISCIPLINA_A4) {
      window.CGT_DISCIPLINA_A4.ajustar(host, { id: idResolvido || '', valores: valores || null });
    }

    // Curso / iniciativa formativa: famílias, PPG opcional e participantes em 3 colunas (curso-a4.js).
    if (colecao === 'curriculo_internacional' && variante === 'curso' && window.CGT_CURSO_A4) {
      window.CGT_CURSO_A4.ajustar(host, { id: idResolvido || '', valores: valores || null });
    }

    // Evento no campus: famílias, tipo segmentado e validação de público (evento-a4.js).
    if (colecao === 'curriculo_internacional' && variante === 'evento' && window.CGT_EVENTO_A4) {
      window.CGT_EVENTO_A4.ajustar(host, { id: idResolvido || '', valores: valores || null });
    }

    // Estrangeiro presente na IES: famílias, país/BRICS e guarda de mobilidade formal (presenca-a4.js).
    if (colecao === 'presencas_internacionais' && window.CGT_PRESENCA_A4) {
      window.CGT_PRESENCA_A4.ajustar(host, { id: idResolvido || '', valores: valores || null });
    }

    // Ação de acolhimento: famílias, eixo segmentado e validação de datas (acolhimento-a4.js).
    if (colecao === 'curriculo_internacional' && variante === 'acolhimento' && window.CGT_ACOLHIMENTO_A4) {
      window.CGT_ACOLHIMENTO_A4.ajustar(host, { id: idResolvido || '', valores: valores || null });
    }

    // Chamada interna de mobilidade: famílias e item 16 do Edital 13/2025 (edital-interno-a4.js).
    if (colecao === 'editais_internos' && window.CGT_EDITAL_INTERNO_A4) {
      window.CGT_EDITAL_INTERNO_A4.ajustar(host, { id: idResolvido || '', valores: valores || null });
    }

    // Ficha completa da bolsa (Form 5.4): rastreabilidade, embarque, atualização cadastral e geografia.
    if (colecao === 'bolsas' && window.CGT_BOLSA_54_A4) {
      window.CGT_BOLSA_54_A4.ajustar(host, { id: idResolvido || '', valores: valores || null });
    }

    // Missão de trabalho (Form 5.5): consulta PTAX/BCB com fallback manual (fonte + data).
    if (colecao === 'missoes_trabalho' && window.CGT_MISSAO_A4) {
      window.CGT_MISSAO_A4.ajustar(host, { id: idResolvido || '', valores: valores || null });
    }

    // Afastamento / Concessão: famílias, modalidades por fluxo e regras de duração (afastamento-a4.js).
    if (colecao === 'afastamentos' && window.CGT_AFASTAMENTO_A4) {
      window.CGT_AFASTAMENTO_A4.ajustar(host, { id: idResolvido || '', valores: valores || null });
    }

    // Acordo de cooperação: famílias, início por data ou ano, cotutela e PPG (convenios-a4.js).
    if (colecao === 'convenios' && window.CGT_CONVENIOS_A4) {
      window.CGT_CONVENIOS_A4.ajustar(host, { id: idResolvido || '', valores: valores || null });
    }

    // Produção intelectual: famílias, busca por DOI, subtipos e Critério D6 (producao-a4.js).
    if (colecao === 'producao_cientifica' && window.CGT_PRODUCAO_A4) {
      window.CGT_PRODUCAO_A4.ajustar(host, { id: idResolvido || '', valores: valores || null });
    }

    // Parceria com o setor não acadêmico: famílias, alcance e vigência (setor-nao-academico-a4.js).
    if (colecao === 'setor_nao_academico' && window.CGT_SETOR_NAO_ACADEMICO_A4) {
      window.CGT_SETOR_NAO_ACADEMICO_A4.ajustar(host, { id: idResolvido || '', valores: valores || null });
    }

    // Produção de impacto na sociedade: famílias e vínculo com parceria (producao-impacto-a4.js).
    if ((colecao === 'producoes_impacto_sociedade' || colecao === 'producoes_impacto') && window.CGT_PRODUCAO_IMPACTO_A4) {
      window.CGT_PRODUCAO_IMPACTO_A4.ajustar(host, { id: idResolvido || '', valores: valores || null });
    }

    // Ação de comunicação: famílias, idioma e CAPES segmentados, link ou PDF (comunicacao-a4.js).
    if (colecao === 'comunicacao' && window.CGT_COMUNICACAO_A4) {
      window.CGT_COMUNICACAO_A4.ajustar(host, {
        id: idResolvido || '',
        temArquivo: !!(valores && valores.arquivo_id),
      });
    }

    // Ação do Plano de Ação: famílias, metas 1/3 expansíveis e validação CAPES (planos-a4.js).
    if (colecao === 'planos' && window.CGT_PLANOS_A4) {
      window.CGT_PLANOS_A4.ajustar(host, {
        rede: rede,
        id: idResolvido || '',
        temaFixo: temaCtx || '',
        valores: valores || null,
      });
    }

    // Projeto da Rede: famílias, autocomplete de PPG e Anexo X (projetos-rede-a4.js).
    if (colecao === 'projetos' && window.CGT_PROJETOS_REDE_A4) {
      window.CGT_PROJETOS_REDE_A4.ajustar(host, {
        rede: rede,
        id: idResolvido || '',
        temaFixo: temaCtx || '',
        valores: valores || null,
      });
    }

    // Ficha institucional da IES: famílias, papel segmentado, CNPJ mascarado e região por UF (diagnostico-a4).
    if (colecao === 'diagnostico' && window.CGT_DIAGNOSTICO_A4) {
      window.CGT_DIAGNOSTICO_A4.ajustar(host, {
        id: idResolvido || '',
        valores: valores || null,
      });
    }

    // Tema estratégico: famílias, checklists alinhados, resumo de vínculos (temas-a4).
    if (colecao === 'temas' && window.CGT_TEMAS_A4) {
      window.CGT_TEMAS_A4.ajustar(host, {
        id: idResolvido || '',
        valores: valores || null,
      });
    }

    // Reunião ou checkpoint: famílias, validação de datas/URL e comprovantes (reunioes-a4).
    if (colecao === 'reunioes' && window.CGT_REUNIOES_A4) {
      window.CGT_REUNIOES_A4.ajustar(host, {
        id: idResolvido || '',
        valores: valores || null,
        temArquivo: !!(valores && valores.arquivo_id),
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();

})();
