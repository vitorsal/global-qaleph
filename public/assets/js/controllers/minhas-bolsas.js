(() => {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);
    const { esc, REDE, fmtMoeda } = window.CGT;

    const STATUS_LABEL = {
        rascunho: tr('Rascunho'),
        aguardando_beneficiario: tr('Aguardando seus dados'),
        planejada: tr('Planejada'),
        em_analise: tr('Em análise'),
        devolvido: tr('Devolvida para ajustes'),
        rejeitado: tr('Rejeitada'),
        concedida: tr('Concedida'),
        implementada: tr('Implementada'),
        em_andamento: tr('Em andamento'),
        em_curso: tr('Em curso'),
        em_intersticio: tr('Em interstício'),
        concluida: tr('Concluída'),
        finalizada: tr('Finalizada'),
        suspensa_licenca_parental: tr('Suspensa (licença parental)'),
        cancelada: tr('Cancelada'),
    };

    function headers() {
        return { 'Content-Type': 'application/json' };
    }

    function diasDesde(dataStr) {
        if (!dataStr) return null;
        const d = new Date(String(dataStr).slice(0, 10) + 'T00:00:00');
        if (isNaN(d.getTime())) return null;
        const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
        return Math.round((hoje - d) / 86400000);
    }

    function fmtData(iso) {
        if (!iso) return '—';
        const [a, m, d] = String(iso).slice(0, 10).split('-');
        return d && m && a ? `${d}/${m}/${a}` : iso;
    }

    function renderConcessao(bolsas) {
        const host = document.getElementById('mb2-concessao-conteudo');
        const sec = document.getElementById('mb2-concessao');
        if (!host || !sec) return;
        if (!bolsas.length) {
            sec.hidden = false;
            host.innerHTML = '<p class="tb-vazio">' + esc(tr('Nenhuma bolsa de mobilidade registrada em seu nome.')) + '</p>';
            return;
        }
        sec.hidden = false;
        host.innerHTML = '<div class="tb-wrap"><table class="tb-tabela"><thead><tr>'
            + '<th>' + esc(tr('Modalidade')) + '</th><th>' + esc(tr('Status')) + '</th>'
            + '<th>' + esc(tr('Vigência')) + '</th><th class="tb-num">' + esc(tr('Mensalidade')) + '</th>'
            + '<th class="tb-num">' + esc(tr('Valor total')) + '</th></tr></thead><tbody>'
            + bolsas.map(b => '<tr>'
                + '<td>' + esc(b.modalidade || '—') + ' <span class="tb-sub">(' + esc(b.tipo_fluxo === 'IN' ? tr('No Brasil') : tr('No Exterior')) + ')</span></td>'
                + '<td><span class="bn-bolsa-status">' + esc(STATUS_LABEL[b.status] || b.status || '—') + '</span></td>'
                + '<td>' + esc(fmtData(b.data_inicio)) + ' – ' + esc(fmtData(b.data_fim)) + '</td>'
                + '<td class="tb-num">' + esc(b.valor_mensalidade != null ? fmtMoeda(b.valor_mensalidade) : '—') + '</td>'
                + '<td class="tb-num">' + esc(b.valor_total_concessao != null ? fmtMoeda(b.valor_total_concessao) : '—') + '</td>'
                + '</tr>').join('')
            + '</tbody></table></div>';
    }

    function badgePrazo(rotulo, dias, limite) {
        if (dias === null) return '<div class="mb2-prazo-item"><span class="tb-lbl">' + esc(rotulo) + '</span><strong>—</strong></div>';
        const vencido = dias > limite;
        const cls = vencido ? 'expirada' : (limite - dias <= 5 ? 'atencao' : 'ativa');
        const txt = vencido
            ? tr('Prazo de %{limite} dias vencido', { limite: limite })
            : tr('%{n} de %{limite} dias', { n: dias, limite: limite });
        return '<div class="mb2-prazo-item"><span class="tb-lbl">' + esc(rotulo) + '</span>'
            + '<strong class="bn-bolsa-status ' + cls + '">' + esc(txt) + '</strong></div>';
    }

    function renderPrazos(bolsas) {
        const host = document.getElementById('mb2-prazos-conteudo');
        const sec = document.getElementById('mb2-prazos');
        if (!host || !sec) return;
        sec.hidden = false;
        if (!bolsas.length) {
            host.innerHTML = '<p class="tb-vazio">' + esc(tr('Nenhum prazo em acompanhamento.')) + '</p>';
            return;
        }
        host.innerHTML = bolsas.map(b => {
            const partes = ['<div class="mb2-prazo-bolsa"><h4>' + esc(b.modalidade || tr('Bolsa')) + '</h4>'];
            if (['implementada', 'em_andamento', 'em_curso'].includes(String(b.status))) {
                partes.push(badgePrazo(tr('Comprovante de chegada / seguro-saúde'), diasDesde(b.data_inicio), 30));
                const alvoRetorno = b.data_retorno_previsto || b.data_fim;
                partes.push(badgePrazo(tr('Comprovante de retorno ao Brasil'), diasDesde(alvoRetorno), 60));
            }
            if (b.status === 'em_intersticio' && b.intersticio_fim) {
                partes.push(badgePrazo(tr('Interstício (integralização)'), diasDesde(b.intersticio_inicio), 1));
                partes.push('<div class="mb2-prazo-item"><span class="tb-lbl">' + esc(tr('Fim do interstício')) + '</span><strong>' + esc(fmtData(b.intersticio_fim)) + '</strong></div>');
            }
            if (['concluida', 'finalizada', 'em_intersticio', 'em_andamento', 'em_curso', 'implementada'].includes(String(b.status))) {
                partes.push(badgePrazo(tr('Prestação de contas (encerramento)'), diasDesde(b.data_fim), 10));
            }
            partes.push('</div>');
            return partes.join('');
        }).join('');
    }

    function renderOcorrencias(lista) {
        const host = document.getElementById('mb2-ocorrencias-conteudo');
        if (!host) return;
        if (!lista.length) {
            host.innerHTML = '<p class="tb-vazio">' + esc(tr('Nenhuma ocorrência registrada.')) + '</p>';
            return;
        }
        host.innerHTML = '<div class="tb-wrap"><table class="tb-tabela"><thead><tr>'
            + '<th>' + esc(tr('Tipo')) + '</th><th>' + esc(tr('Data')) + '</th><th>' + esc(tr('Justificativa')) + '</th>'
            + '</tr></thead><tbody>'
            + lista.map(o => '<tr><td>' + esc(o.tipo || '—') + '</td>'
                + '<td>' + esc(fmtData(o.data_ocorrencia)) + '</td>'
                + '<td>' + esc(o.justificativa || '—') + '</td></tr>').join('')
            + '</tbody></table></div>';
    }

    function abrirModalOcorrencia(bolsas) {
        const dlg = document.getElementById('mb2-modal-ocorrencia');
        const sel = document.getElementById('mb2-select-bolsa');
        if (!dlg || !sel) return;
        sel.innerHTML = bolsas.map(b => '<option value="' + esc(b.id) + '">' + esc(b.modalidade || b.id) + '</option>').join('');
        if (typeof dlg.showModal === 'function') dlg.showModal();
        else dlg.setAttribute('open', '');
    }

    async function iniciar() {
        const estadoEl = document.getElementById('mb2-estado');
        if (!REDE) {
            if (estadoEl) estadoEl.innerHTML = '<p>' + esc(tr('Endereço sem rede. Utilize o link recebido no convite.')) + '</p>';
            return;
        }
        try {
            const [resDados, resOcorrencias] = await Promise.all([
                fetch('/api/membros/' + encodeURIComponent(REDE) + '/meus-dados', { headers: headers(), credentials: 'same-origin' }),
                fetch('/api/ocorrencias/' + encodeURIComponent(REDE), { headers: headers(), credentials: 'same-origin' }).catch(() => null),
            ]);
            if (resDados.status === 401) {
                if (estadoEl) estadoEl.innerHTML = '<p>' + esc(tr('Faça login para ver suas bolsas.')) + '</p>';
                return;
            }
            const dados = await resDados.json().catch(() => ({}));
            if (!resDados.ok) {
                if (estadoEl) estadoEl.innerHTML = '<p>' + esc(dados.detail || tr('Não foi possível carregar seus dados.')) + '</p>';
                return;
            }
            const bolsas = Array.isArray(dados.bolsas) ? dados.bolsas : [];
            const ocorrencias = resOcorrencias && resOcorrencias.ok ? await resOcorrencias.json().catch(() => []) : [];

            // remove (não só hidden): o display do .a4-state-box sobrepõe o atributo hidden.
            if (estadoEl) estadoEl.remove();
            renderConcessao(bolsas);
            renderPrazos(bolsas);
            renderOcorrencias(Array.isArray(ocorrencias) ? ocorrencias : []);
            const secAcoes = document.getElementById('mb2-acoes');
            if (secAcoes) secAcoes.hidden = false;

            const btn = document.getElementById('mb2-btn-ocorrencia');
            if (btn) btn.addEventListener('click', () => abrirModalOcorrencia(bolsas));

            document.querySelectorAll('[data-modal-fechar]').forEach(b => {
                b.addEventListener('click', () => {
                    const dlg = document.getElementById(b.getAttribute('data-modal-fechar'));
                    if (dlg) dlg.close();
                });
            });

            const form = document.getElementById('mb2-form-ocorrencia');
            if (form) {
                form.addEventListener('submit', async ev => {
                    ev.preventDefault();
                    const fd = new FormData(form);
                    const payload = {
                        tipo: fd.get('tipo'),
                        vinculo_tipo: 'bolsa',
                        vinculo_id: fd.get('vinculo_id'),
                        data_inicio: fd.get('data_inicio') || null,
                        data_termino: fd.get('data_termino') || null,
                        justificativa: fd.get('justificativa'),
                        data_ocorrencia: new Date().toISOString().slice(0, 10),
                    };
                    const res = await fetch('/api/ocorrencias/' + encodeURIComponent(REDE), {
                        method: 'POST',
                        headers: headers(),
                        credentials: 'same-origin',
                        body: JSON.stringify(payload),
                    });
                    if (res.ok) {
                        const dlg = document.getElementById('mb2-modal-ocorrencia');
                        if (dlg) dlg.close();
                        iniciar();
                    } else {
                        const erro = await res.json().catch(() => ({}));
                        window.alert(erro.detail || tr('Não foi possível registrar a ocorrência.'));
                    }
                });
            }
        } catch (_) {
            if (estadoEl) estadoEl.innerHTML = '<p>' + esc(tr('Não foi possível carregar seus dados no momento.')) + '</p>';
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
