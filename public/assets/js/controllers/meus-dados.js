(() => {
    'use strict';

    const { esc, REDE } = window.CGT;

    const FUNCAO_LABEL = {
        comite_gestor_prpg: 'Comitê Gestor — Pró-Reitor(a)',
        comite_gestor_ri: 'Comitê Gestor — Responsável RI',
        comite_administrativo: 'Comitê Administrativo',
        coord_tema: 'Coordenador(a) de Tema',
        representante_ppg: 'Representante de PPG',
        comite_gestor: 'Comitê Gestor',
        coord_projeto: 'Coordenação de Projeto',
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
        const token = localStorage.getItem('cgt_token') || '';
        return {
            'Content-Type': 'application/json',
            'Authorization': token ? ('Bearer ' + token) : '',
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
        const ehPpg = (m.funcao_rede === 'representante_ppg' || m.papel === 'representante_ppg');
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
                  + '<input type="text" name="ppg"' + (ehPpg ? ' required' : '')
                    + ' value="' + esc(m.ppg || '') + '"'
                    + ' placeholder="Ex.: PPG em Ciências Ambientais">'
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

        const token = localStorage.getItem('cgt_token');
        if (!token) {
            pintar('<div class="a4-state-box"><i class="fi fi-rr-lock" aria-hidden="true"></i>'
                + '<p>Faça login acima com o e-mail institucional convidado para completar seus dados.</p></div>');
            return;
        }

        try {
            const res = await fetch('/api/membros/' + encodeURIComponent(REDE) + '/meus-dados', {
                headers: headersAuth(),
            });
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
