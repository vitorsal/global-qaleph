(() => {
    'use strict';

    const { esc, REDE } = window.CGT;

    const FUNCAO_LABEL = {
        comite_gestor_prpg: 'Comitê Gestor — Pró-Reitor(a)',
        comite_gestor_ri: 'Comitê Gestor — Responsável RI',
        comite_administrativo: 'Comitê Administrativo',
        coord_tema: 'Coordenador(a) de Tema',
        representante_programa: 'Representante de Programa',
        responsavel_plano_acao: 'Responsável pelo Plano de Ação',
        beneficiario: 'Beneficiário(a)',
        comite_gestor: 'Comitê Gestor',
        plataforma: 'Administrador do Sistema',
    };

    const conteudo = () => document.getElementById('md-conteudo');

    function pintar(html) {
        const el = conteudo();
        if (el) el.innerHTML = html;
    }

    function rotuloFuncao(m) {
        const k = m.funcao_rede || m.papel || '';
        return FUNCAO_LABEL[k] || (window.CGT.papelLabel ? window.CGT.papelLabel(k) : k) || 'Membro da Rede';
    }

    function headersAuth() {
        return {
            'Content-Type': 'application/json',
        };
    }

    function integrarTituloNoCabecalho() {
        const navbarLeft = document.querySelector('.top-navbar .navbar-left');
        if (!navbarLeft || document.getElementById('md-titulo')) return;
        const sep = document.createElement('span');
        sep.className = 'nav-sep';
        sep.setAttribute('aria-hidden', 'true');
        const h1 = document.createElement('h1');
        h1.className = 'cg-topbar-title';
        h1.id = 'md-titulo';
        h1.textContent = 'Meus dados na rede';
        navbarLeft.appendChild(sep);
        navbarLeft.appendChild(h1);
    }

    function renderFormularioA4(m) {
        integrarTituloNoCabecalho();
        const ehPpg = (m.funcao_rede === 'representante_programa' || m.papel === 'representante_programa');
        const perfilOk = Boolean(m.perfil_completo || (m.nome && m.nome.trim().toLowerCase() !== (m.email || '').trim().toLowerCase()));

        pintar(''
            + '<header class="a4-doc-header">'
              + '<div class="a4-doc-title-group">'
                + '<p class="a4-doc-subtitle">Complete suas informações para ativar seu perfil da rede.</p>'
              + '</div>'
            + '</header>'
            + (!perfilOk
                ? '<div class="cgt-aviso" style="margin-bottom: var(--space-md);">'
                    + '<i class="fi fi-rr-info" aria-hidden="true"></i> '
                    + '<span>Seu convite está pendente de confirmação de dados. Preencha os campos abaixo e salve para concluir seu cadastro.</span>'
                  + '</div>'
                : '')
            + '<dl class="md-ficha" style="margin-bottom: var(--space-lg);">'
              + '<div><dt>E-mail institucional</dt><dd>' + esc(m.email || '—') + '</dd></div>'
              + '<div><dt>IES de origem</dt><dd>' + esc(m.ies_origem || m.ies || '—') + '</dd></div>'
              + '<div><dt>Função na Rede</dt><dd>' + esc(rotuloFuncao(m)) + '</dd></div>'
              + (m.tema_id ? '<div><dt>Tema estratégico</dt><dd>' + esc(m.tema_id) + '</dd></div>' : '')
            + '</dl>'
            + '<form class="fc-form mb-form" id="md-form-dados">'
              + '<div class="mb-linha">'
                + '<label>Nome completo<span class="mb-req">*</span>'
                  + '<input type="text" name="nome" required minlength="2"'
                    + ' value="' + esc(perfilOk ? (m.nome || '') : '') + '"'
                    + ' placeholder="Seu nome completo">'
                + '</label>'
                + '<label>Cargo na IES<span class="mb-req">*</span>'
                  + '<input type="text" name="cargo" required minlength="2"'
                    + ' value="' + esc(m.cargo || '') + '"'
                    + ' placeholder="Ex.: Pró-Reitor de Pós-Graduação, Professor Titular, Diretor de RI">'
                + '</label>'
              + '</div>'
              + '<div class="mb-linha">'
                + '<label>PPG vinculado' + (ehPpg ? '<span class="mb-req">*</span>' : '')
                  + '<select name="ppg" id="md-select-ppg"' + (ehPpg ? ' required' : '') + '>'
                    + '<option value="">Selecione o PPG…</option>'
                    + (m.ppg ? '<option value="' + esc(m.ppg) + '" selected>' + esc(m.ppg) + '</option>' : '')
                  + '</select>'
                + '</label>'
                + '<label>ORCID'
                  + '<input type="text" name="orcid"'
                    + ' value="' + esc(m.orcid || '') + '"'
                    + ' placeholder="0000-0000-0000-0000">'
                + '</label>'
              + '</div>'
              + '<div class="mb-linha">'
                + '<label>Currículo Lattes (URL)'
                  + '<input type="url" name="lattes"'
                    + ' value="' + esc(m.lattes || '') + '"'
                    + ' placeholder="https://lattes.cnpq.br/...">'
                + '</label>'
              + '</div>'
              + '<footer class="a4-doc-footer mb-acoes">'
                + '<button type="submit" class="mb-btn mb-btn-primario" id="md-btn-salvar">'
                  + '<i class="fi fi-rr-disk" aria-hidden="true"></i> Salvar meus dados'
                + '</button>'
                + '<span class="mb-status" id="md-status" role="status" aria-live="polite"></span>'
              + '</footer>'
            + '</form>');

        const form = document.getElementById('md-form-dados');
        const status = document.getElementById('md-status');
        const btnSalvar = document.getElementById('md-btn-salvar');
        const selPpg = document.getElementById('md-select-ppg');

        if (selPpg && REDE) {
            fetch('/api/rede/' + encodeURIComponent(REDE) + '/tema_ppgs', { headers: headersAuth() })
                .then(r => (r.ok ? r.json() : []))
                .then(ppgs => {
                    const lista = Array.isArray(ppgs) ? ppgs : [];
                    const iesMembro = String(m.ies || '').trim().toUpperCase();
                    const filtrados = iesMembro
                        ? lista.filter(p => !p.ies || String(p.ies).trim().toUpperCase() === iesMembro)
                        : lista;
                    const base = filtrados.length ? filtrados : lista;
                    const vistos = new Set();
                    const unicos = [];
                    base.forEach(p => {
                        const val = p.nome_ppg || p.codigo_ppg || '';
                        const k = val + '|' + (p.ies || '');
                        if (val && !vistos.has(k)) {
                            vistos.add(k);
                            unicos.push({ val, p });
                        }
                    });
                    const atual = String(m.ppg || '').trim();
                    let html = '<option value="">Selecione o PPG…</option>';
                    if (atual && !unicos.some(x => x.val === atual || x.p.codigo_ppg === atual)) {
                        html += '<option value="' + esc(atual) + '" selected>' + esc(atual) + '</option>';
                    }
                    html += unicos.map(({ val, p }) => {
                        const rotBase = p.nome_ppg && p.codigo_ppg && p.nome_ppg !== p.codigo_ppg
                            ? `${p.nome_ppg} (${p.codigo_ppg})`
                            : val;
                        const extras = [p.ies, p.nota ? `Nota ${p.nota}` : ''].filter(Boolean).join(' · ');
                        const rot = extras ? `${rotBase} — ${extras}` : rotBase;
                        const sel = (val === atual || p.codigo_ppg === atual) ? ' selected' : '';
                        return '<option value="' + esc(val) + '"' + sel + '>' + esc(rot) + '</option>';
                    }).join('');
                    selPpg.innerHTML = html;
                })
                .catch(() => {});
        }

        if (form) {
            form.addEventListener('submit', async (ev) => {
                ev.preventDefault();
                status.textContent = 'Salvando…';
                status.className = 'mb-status';
                if (btnSalvar) btnSalvar.disabled = true;

                const payload = {
                    nome: form.elements.nome.value.trim(),
                    cargo: form.elements.cargo.value.trim(),
                    ppg: form.elements.ppg.value.trim() || null,
                    lattes: form.elements.lattes.value.trim() || null,
                    orcid: form.elements.orcid.value.trim() || null,
                };

                try {
                    const res = await fetch('/api/membros/' + encodeURIComponent(REDE) + '/meus-dados', {
                        method: 'PUT',
                        headers: headersAuth(),
                        body: JSON.stringify(payload),
                    });
                    const body = await res.json().catch(() => ({}));
                    if (!res.ok) {
                        status.textContent = body.detail || 'Não foi possível salvar seus dados.';
                        status.className = 'mb-status mb-erro';
                    } else {
                        status.textContent = 'Dados salvos com sucesso.';
                        status.className = 'mb-status mb-ok';
                    }
                } catch (_) {
                    status.textContent = 'Erro de conexão ao salvar.';
                    status.className = 'mb-status mb-erro';
                } finally {
                    if (btnSalvar) btnSalvar.disabled = false;
                }
            });
        }
    }

    async function iniciar() {
        if (!REDE) {
            pintar('<div class="a4-state-box"><i class="fi fi-rr-interrogation" aria-hidden="true"></i>'
                + '<p><strong>Endereço sem rede.</strong> Utilize o link recebido no convite.</p></div>');
            return;
        }

        try {
            const res = await fetch('/api/membros/' + encodeURIComponent(REDE) + '/meus-dados', {
                headers: headersAuth(),
                credentials: 'same-origin',
            });
            if (res.status === 401) {
                pintar('<div class="a4-state-box"><i class="fi fi-rr-lock" aria-hidden="true"></i>'
                    + '<p>Faça login acima com o e-mail institucional convidado para completar seus dados.</p></div>');
                return;
            }
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                pintar('<div class="a4-state-box"><i class="fi fi-rr-user" aria-hidden="true"></i>'
                    + '<p><strong>Vínculo não encontrado.</strong> ' + esc(data.detail || 'Confirme com o Comitê Administrativo qual e-mail foi cadastrado.') + '</p></div>');
                return;
            }
            renderFormularioA4(data);
        } catch (_) {
            pintar('<div class="a4-state-box"><i class="fi fi-rr-cross-circle" aria-hidden="true"></i>'
                + '<p>Não foi possível carregar seus dados no momento.</p></div>');
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
