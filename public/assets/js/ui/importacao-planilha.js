/* importacao-planilha.js — Interface de importação assistida via CSV/XLSX (Seções 3.1 e 5.3). */
(function () {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);
    const esc = (v) => (window.CGT && window.CGT.esc ? window.CGT.esc(v) : String(v ?? ''));

    const PAPEIS_ESCRITA = new Set([
        'plataforma',
        'comite_administrativo',
        'comite_gestor',
        'coord_tema',
        'representante_programa',
    ]);

    const MODELOS = {
        baseline: {
            titulo: tr('Linha de base (2017–2024)'),
            arquivo: 'modelo-linha-base-2017-2024',
            aba: 'LinhaBase',
            dica: tr('Colunas obrigatórias: ies, dimensao, subdimensao_codigo, ano_referencia, valor.'),
            colunas: ['ies', 'dimensao', 'subdimensao_codigo', 'ano_referencia', 'valor', 'unidade', 'observacoes'],
            exemplo: ['UFG', 'D5_MOBILIDADE', '5.1', 2024, 12, 'bolsas', 'Carga histórica 2017-2024'],
        },
        ppgs: {
            titulo: tr('PPGs vinculados aos temas'),
            arquivo: 'modelo-ppgs-temas',
            aba: 'PPGs',
            dica: tr('Colunas obrigatórias: ies, codigo_ppg, nome_ppg, nota (use "A" ou 3 a 7).'),
            colunas: [
                'ies', 'tema_nome', 'codigo_ppg', 'nome_ppg', 'nota',
                'situacao_ppg', 'modalidade', 'is_ppg_em_rede',
                'ies_representante_sucupira', 'municipio_ppg', 'uf_ppg', 'idhm_municipio',
            ],
            exemplo: [
                'UFG', 'Tema 1', '52001016001P0', 'Engenharia Elétrica', 5,
                'em_funcionamento', 'AMBOS', 'nao', '', 'Goiânia', 'GO', 0.799,
            ],
        },
        producoes: {
            titulo: tr('Produções intelectuais'),
            arquivo: 'modelo-producoes-intelectuais',
            aba: 'Producoes',
            dica: tr('Colunas obrigatórias: instituicao_id, tema_id, titulo.'),
            colunas: [
                'instituicao_id', 'tema_id', 'titulo', 'tipo', 'ano',
                'doi', 'issn_isbn', 'veiculo', 'is_veiculo_internacional',
                'paises_coautores', 'possui_credito_capes', 'is_destaque_impacto',
            ],
            exemplo: [
                'UFG', 'Tema 1', 'Artigo em colaboração internacional', 'artigo', 2024,
                '10.1000/exemplo', '1234-5678', 'Journal of Example', 'sim',
                'US;GB', 'sim', 'nao',
            ],
        },
    };

    function tipoPadraoDaPagina() {
        const path = String(window.location.pathname || '').toLowerCase();
        if (path.indexOf('/producao') >= 0) return 'producoes';
        if (path.indexOf('/mobilidade') >= 0) return 'baseline';
        return 'ppgs';
    }

    function obterRede() {
        return (window.CGT_ROTAS && window.CGT_ROTAS.rede && window.CGT_ROTAS.rede())
            || (window.CGT && window.CGT.REDE)
            || '';
    }

    function headersAuth() {
        const token = localStorage.getItem('cgt_token');
        return token ? { Authorization: 'Bearer ' + token } : {};
    }

    function baixarModelo(tipo, formato) {
        const m = MODELOS[tipo] || MODELOS.baseline;
        const linhas = [m.colunas, m.exemplo];
        if (!window.CGT_XLSX) return;
        if (formato === 'csv') {
            window.CGT_XLSX.baixarCsv(m.arquivo + '.csv', linhas);
        } else {
            window.CGT_XLSX.baixar(m.arquivo + '.xlsx', [{ nome: m.aba, linhas }]);
        }
    }

    function garantirModal() {
        let dlg = document.getElementById('cgt-modal-importacao');
        if (dlg) return dlg;

        const opts = Object.keys(MODELOS).map(k =>
            '<option value="' + esc(k) + '">' + esc(MODELOS[k].titulo) + '</option>'
        ).join('');

        dlg = document.createElement('dialog');
        dlg.className = 'cf-modal mb-modal cgt-imp-modal';
        dlg.id = 'cgt-modal-importacao';
        dlg.setAttribute('aria-labelledby', 'cgt-imp-tit');
        dlg.innerHTML = ''
            + '<div class="cf-modal-caixa mb-modal-caixa">'
              + '<div class="cf-modal-header mb-modal-header">'
                + '<div>'
                  + '<h3 id="cgt-imp-tit">' + esc(tr('Importar planilha (CSV / XLSX)')) + '</h3>'
                  + '<span class="cf-modal-subt mb-modal-subt">' + esc(tr('Baixe o modelo padronizado, pré-visualize eventuais erros por linha e confirme a carga.')) + '</span>'
                + '</div>'
                + '<button type="button" class="cf-modal-fechar mb-modal-fechar" data-imp-fechar aria-label="' + esc(tr('Fechar')) + '">'
                  + '<i class="fi fi-rr-cross" aria-hidden="true"></i>'
                + '</button>'
              + '</div>'
              + '<div class="cf-modal-body mb-modal-body">'
                + '<form id="cgt-form-importacao" class="fc-form fc-modal-padrao">'
                  + '<div class="fc-grade">'
                    + '<label for="cgt-imp-tipo">'
                      + '<span class="fc-rot">' + esc(tr('Tipo de carga')) + '</span>'
                      + '<select id="cgt-imp-tipo" name="tipo" required>' + opts + '</select>'
                    + '</label>'
                    + '<label for="cgt-imp-arquivo">'
                      + '<span class="fc-rot">' + esc(tr('Planilha (.csv ou .xlsx, máx. 5 MB)')) + '</span>'
                      + '<input type="file" id="cgt-imp-arquivo" name="arquivo" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" required>'
                    + '</label>'
                  + '</div>'
                  + '<div class="cgt-imp-modelos">'
                    + '<span class="fc-dica" id="cgt-imp-dica"></span>'
                    + '<div class="cgt-imp-modelos-acoes">'
                      + '<button type="button" class="tb-btn tb-btn-secundario" id="cgt-imp-dl-xlsx">'
                        + '<i class="fi fi-rr-file-spreadsheet" aria-hidden="true"></i> ' + esc(tr('Baixar modelo (.xlsx)'))
                      + '</button>'
                      + '<button type="button" class="tb-btn tb-btn-secundario" id="cgt-imp-dl-csv">'
                        + '<i class="fi fi-rr-file-csv" aria-hidden="true"></i> ' + esc(tr('Baixar modelo (.csv)'))
                      + '</button>'
                    + '</div>'
                  + '</div>'
                  + '<div class="cgt-imp-resultado" id="cgt-imp-resultado" role="status" aria-live="polite" hidden></div>'
                  + '<div class="mb-acoes fc-rodape">'
                    + '<button type="button" class="mb-btn mb-btn-secundario" data-imp-fechar>' + esc(tr('Fechar')) + '</button>'
                    + '<button type="button" class="mb-btn tb-btn-secundario" id="cgt-imp-validar">' + esc(tr('Pré-visualizar erros')) + '</button>'
                    + '<button type="submit" class="mb-btn mb-btn-primario" id="cgt-imp-confirmar">' + esc(tr('Confirmar importação')) + '</button>'
                  + '</div>'
                + '</form>'
              + '</div>'
            + '</div>';
        document.body.appendChild(dlg);

        const form = dlg.querySelector('#cgt-form-importacao');
        const selTipo = dlg.querySelector('#cgt-imp-tipo');
        const dica = dlg.querySelector('#cgt-imp-dica');
        const resultado = dlg.querySelector('#cgt-imp-resultado');
        const btnValidar = dlg.querySelector('#cgt-imp-validar');
        const btnConfirmar = dlg.querySelector('#cgt-imp-confirmar');

        const atualizarDica = () => {
            const m = MODELOS[selTipo.value] || MODELOS.baseline;
            dica.textContent = m.dica;
        };
        selTipo.addEventListener('change', () => {
            atualizarDica();
            resultado.hidden = true;
            resultado.innerHTML = '';
        });
        atualizarDica();

        dlg.querySelector('#cgt-imp-dl-xlsx').addEventListener('click', () => baixarModelo(selTipo.value, 'xlsx'));
        dlg.querySelector('#cgt-imp-dl-csv').addEventListener('click', () => baixarModelo(selTipo.value, 'csv'));

        const fechar = () => {
            if (window.CGT && window.CGT.fecharDialog) window.CGT.fecharDialog(dlg);
            else if (typeof dlg.close === 'function') dlg.close();
        };
        dlg.querySelectorAll('[data-imp-fechar]').forEach(b => b.addEventListener('click', fechar));
        if (window.CGT && window.CGT.ligarFechamentoDialog) {
            window.CGT.ligarFechamentoDialog(dlg, fechar);
        }

        const enviar = async (somenteValidar) => {
            const rede = obterRede();
            if (!rede) {
                resultado.hidden = false;
                resultado.innerHTML = '<p class="mb-status mb-erro">' + esc(tr('Selecione uma rede antes de importar.')) + '</p>';
                return;
            }
            const inp = form.elements.arquivo;
            const arquivo = inp && inp.files && inp.files[0];
            if (!arquivo) {
                resultado.hidden = false;
                resultado.innerHTML = '<p class="mb-status mb-erro">' + esc(tr('Selecione um arquivo .csv ou .xlsx.')) + '</p>';
                return;
            }
            btnValidar.disabled = true;
            btnConfirmar.disabled = true;
            resultado.hidden = false;
            resultado.innerHTML = '<p class="mb-status">' + esc(somenteValidar ? tr('Validando linhas da planilha…') : tr('Importando registros…')) + '</p>';

            try {
                const fd = new FormData();
                fd.append('arquivo', arquivo);
                const tipo = encodeURIComponent(selTipo.value);
                const url = `/api/ingestao/${encodeURIComponent(rede)}/importar/${tipo}?somente_validar=${somenteValidar ? 'true' : 'false'}`;
                const res = await fetch(url, {
                    method: 'POST',
                    headers: headersAuth(),
                    body: fd,
                });
                const dados = await res.json().catch(() => ({}));
                if (!res.ok) {
                    throw new Error(typeof dados.detail === 'string' ? dados.detail : tr('Falha ao processar a planilha.'));
                }

                const total = Number(dados.total_linhas || 0);
                const okN = Number(dados.importados || 0);
                const errN = Number(dados.com_erro || 0);
                const erros = Array.isArray(dados.erros) ? dados.erros : [];

                const resumo = '<div class="cgt-imp-resumo">'
                    + '<span class="tb-badge tb-neutro">' + esc(tr('Total: %{n}', { n: total })) + '</span>'
                    + '<span class="tb-badge tb-ok">' + esc(somenteValidar ? tr('Válidas: %{n}', { n: okN }) : tr('Importadas: %{n}', { n: okN })) + '</span>'
                    + '<span class="tb-badge ' + (errN ? 'tb-aviso' : 'tb-neutro') + '">' + esc(tr('Com erro: %{n}', { n: errN })) + '</span>'
                    + '</div>';

                const tabelaErros = erros.length
                    ? '<div class="tb-wrap cgt-imp-erros-wrap"><table class="tb-tabela"><thead><tr>'
                        + '<th>' + esc(tr('Linha')) + '</th><th>' + esc(tr('Erro identificado')) + '</th>'
                        + '</tr></thead><tbody>'
                        + erros.map(e => '<tr><td>' + esc(e.linha) + '</td><td>' + esc(e.erro) + '</td></tr>').join('')
                        + '</tbody></table></div>'
                    : '<p class="mb-status mb-ok">' + esc(somenteValidar
                        ? tr('Nenhuma inconsistência encontrada. Clique em Confirmar importação para gravar.')
                        : tr('Importação concluída com sucesso.')) + '</p>';

                resultado.innerHTML = resumo + tabelaErros;

                if (!somenteValidar && okN > 0) {
                    window.dispatchEvent(new CustomEvent('cgt:importacao-concluida', {
                        detail: { tipo: selTipo.value, importados: okN, com_erro: errN },
                    }));
                }
            } catch (err) {
                resultado.innerHTML = '<p class="mb-status mb-erro">' + esc((err && err.message) || tr('Erro ao importar planilha.')) + '</p>';
            } finally {
                btnValidar.disabled = false;
                btnConfirmar.disabled = false;
            }
        };

        btnValidar.addEventListener('click', () => enviar(true));
        form.addEventListener('submit', (ev) => {
            ev.preventDefault();
            enviar(false);
        });

        return dlg;
    }

    function abrir(tipo) {
        const dlg = garantirModal();
        const sel = dlg.querySelector('#cgt-imp-tipo');
        const form = dlg.querySelector('#cgt-form-importacao');
        const resultado = dlg.querySelector('#cgt-imp-resultado');
        if (form) form.reset();
        if (sel && tipo && MODELOS[tipo]) {
            sel.value = tipo;
            sel.dispatchEvent(new Event('change'));
        }
        if (resultado) {
            resultado.hidden = true;
            resultado.innerHTML = '';
        }
        if (window.CGT && window.CGT.abrirDialog) window.CGT.abrirDialog(dlg);
        else if (typeof dlg.showModal === 'function') dlg.showModal();
        if (sel) sel.focus();
    }

    async function montarBotaoTopbar() {
        if (document.getElementById('cgt-btn-importar-planilha')) return;
        const sessao = window.CGT_GATE ? await window.CGT_GATE.pronta.catch(() => null) : null;
        if (sessao && !sessao.plataforma && !PAPEIS_ESCRITA.has(sessao.papel)) return;

        const tentar = () => {
            if (document.getElementById('cgt-btn-importar-planilha')) return true;
            const acoes = document.querySelector('.cgt-topbar-acoes');
            if (!acoes) return false;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'cgt-btn-importar-planilha';
            btn.className = 'tb-btn tb-btn-secundario';
            btn.setAttribute('aria-haspopup', 'dialog');
            btn.innerHTML = '<i class="fi fi-rr-upload" aria-hidden="true"></i> ' + esc(tr('Importar planilha'));
            btn.addEventListener('click', () => abrir(tipoPadraoDaPagina()));
            acoes.insertBefore(btn, acoes.firstChild);
            return true;
        };

        if (!tentar()) {
            setTimeout(tentar, 250);
        }
    }

    window.CGT_IMPORTACAO = { abrir };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', montarBotaoTopbar);
    } else {
        montarBotaoTopbar();
    }
})();
