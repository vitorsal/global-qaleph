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
        const ehBeneficiario = Boolean(m.eh_beneficiario || m.papel === 'beneficiario' || m.beneficiario);
        const ben = m.beneficiario || {};
        const bolsas = Array.isArray(m.bolsas) ? m.bolsas : [];
        const perfilOk = Boolean(m.perfil_completo || (m.nome && m.nome.trim().toLowerCase() !== (m.email || '').trim().toLowerCase() && (!ehBeneficiario || m.cadastro_completo)));

        const bolsasHtml = bolsas.length
            ? '<div class="cgt-aviso" style="margin-bottom: var(--space-md);">'
                + '<i class="fi fi-rr-graduation-cap" aria-hidden="true"></i> '
                + '<span><strong>Indicação de bolsa vinculada:</strong> '
                + bolsas.map(b => esc([b.modalidade, b.tipo_fluxo, b.instituicao_id, b.status].filter(Boolean).join(' · '))).join(' | ')
                + '</span>'
              + '</div>'
            : '';

        const cpfPlaceholder = ben.cpf_registrado
            ? (ben.cpf_mascarado || '***.***.***-**') + ' (preencha apenas para alterar)'
            : '000.000.000-00';

        const blocoBeneficiarioHtml = ehBeneficiario ? (''
            + '<hr class="fc-secao-hr">'
            + '<h2 style="font-size: var(--fs-h3); font-weight: 600; margin: 16px 0 12px;">Dados complementares do bolsista / beneficiário</h2>'
            + '<div class="mb-linha">'
              + '<label>CPF' + (ben.cpf_registrado ? '' : '')
                + '<input type="text" name="cpf" value="" placeholder="' + esc(cpfPlaceholder) + '">'
              + '</label>'
              + '<label>Passaporte (quando estrangeiro / sem CPF)'
                + '<input type="text" name="passaporte" value="' + esc(ben.passaporte || '') + '" placeholder="Número do passaporte">'
              + '</label>'
            + '</div>'
            + '<div class="mb-linha">'
              + '<label>Data de nascimento' + (ehBeneficiario ? '<span class="mb-req">*</span>' : '')
                + '<input type="date" name="data_nascimento"' + (ehBeneficiario ? ' required' : '')
                  + ' value="' + esc(ben.data_nascimento || '') + '">'
              + '</label>'
              + '<label>Telefone para contato'
                + '<input type="text" name="telefone" value="' + esc(ben.telefone || '') + '" placeholder="+55 (00) 00000-0000">'
              + '</label>'
            + '</div>'
            + '<div class="mb-linha">'
              + '<label>Nacionalidade'
                + '<input type="text" name="nacionalidade" value="' + esc(ben.nacionalidade || '') + '" placeholder="Ex.: Brasileira">'
              + '</label>'
              + '<label>País de residência'
                + '<input type="text" name="pais_residencia" value="' + esc(ben.pais_residencia || '') + '" placeholder="Ex.: Brasil">'
              + '</label>'
            + '</div>'
            + '<div class="mb-linha">'
              + '<label>Instituição de vínculo no exterior (quando aplicável)'
                + '<input type="text" name="instituicao_exterior" value="' + esc(ben.instituicao_exterior || '') + '" placeholder="Universidade ou instituto de origem/destino">'
              + '</label>'
              + '<label>Endereço residencial / no Brasil'
                + '<input type="text" name="endereco_brasil" value="' + esc(ben.endereco_brasil || '') + '" placeholder="Logradouro, cidade, UF">'
              + '</label>'
            + '</div>'
            + '<div class="mb-linha">'
              + '<label>Banco (opcional)'
                + '<input type="text" name="banco" value="' + esc(ben.banco || '') + '" placeholder="Ex.: Banco do Brasil (001)">'
              + '</label>'
              + '<label>Agência (opcional)'
                + '<input type="text" name="agencia" value="' + esc(ben.agencia || '') + '" placeholder="Ex.: 1234-5">'
              + '</label>'
              + '<label>Conta (opcional)'
                + '<input type="text" name="conta" value="' + esc(ben.conta || '') + '" placeholder="Ex.: 12345-6">'
              + '</label>'
            + '</div>'
            + '<div class="mb-linha">'
              + '<label>Beneficiário de política de ações afirmativas (opcional)'
                + '<select name="beneficiario_acoes_afirmativas">'
                  + '<option value="">Prefiro não informar</option>'
                  + '<option value="sim"' + (ben.beneficiario_acoes_afirmativas === true ? ' selected' : '') + '>Sim</option>'
                  + '<option value="nao"' + (ben.beneficiario_acoes_afirmativas === false ? ' selected' : '') + '>Não</option>'
                + '</select>'
              + '</label>'
            + '</div>'
            + '<div class="mb-linha">'
              + '<label>Carta de anuência do orientador no Brasil (PDF, opcional)'
                + (ben.carta_anuencia_brasil_arquivo_id
                    ? '<small style="display:block;margin:4px 0;font-weight:400;">Atual: <a href="/api/files/' + esc(ben.carta_anuencia_brasil_arquivo_id) + '" target="_blank" rel="noopener">' + esc(ben.carta_anuencia_brasil_nome || 'documento.pdf') + '</a></small>'
                    : '')
                + '<input type="file" name="carta_anuencia_brasil" id="md-carta-brasil" accept="application/pdf,image/*">'
              + '</label>'
              + '<label>Carta de anuência do orientador no exterior (PDF, opcional)'
                + (ben.carta_anuencia_exterior_arquivo_id
                    ? '<small style="display:block;margin:4px 0;font-weight:400;">Atual: <a href="/api/files/' + esc(ben.carta_anuencia_exterior_arquivo_id) + '" target="_blank" rel="noopener">' + esc(ben.carta_anuencia_exterior_nome || 'documento.pdf') + '</a></small>'
                    : '')
                + '<input type="file" name="carta_anuencia_exterior" id="md-carta-exterior" accept="application/pdf,image/*">'
              + '</label>'
            + '</div>'
            + '<details class="a4f-expansivel" style="margin-top: 12px; border: 1px solid #e4e4e0; border-radius: 8px; padding: 10px 14px;">'
              + '<summary style="cursor: pointer; font-weight: 600; font-size: var(--fs-body);">Informações opcionais de inclusão e diversidade (CAPES)</summary>'
              + '<div class="mb-linha" style="margin-top: 12px;">'
                + '<label>Gênero'
                  + '<select name="genero">'
                    + '<option value="">Prefiro não informar</option>'
                    + [['feminino', 'Feminino'], ['masculino', 'Masculino'], ['nao_binario', 'Não binário'], ['outro', 'Outro']].map(([v, l]) =>
                        '<option value="' + v + '"' + (ben.genero === v ? ' selected' : '') + '>' + l + '</option>').join('')
                  + '</select>'
                + '</label>'
                + '<label>Pessoa com deficiência (PcD)'
                  + '<select name="pcd">'
                    + '<option value="">Prefiro não declarar</option>'
                    + [['nao_possui', 'Não possui'], ['fisica', 'Física'], ['visual', 'Visual'], ['auditiva', 'Auditiva'], ['intelectual', 'Intelectual'], ['multipla', 'Múltipla']].map(([v, l]) =>
                        '<option value="' + v + '"' + (ben.pcd === v ? ' selected' : '') + '>' + l + '</option>').join('')
                  + '</select>'
                + '</label>'
              + '</div>'
              + '<div class="mb-linha">'
                + '<label>Raça / Cor'
                  + '<input type="text" name="raca_cor" value="' + esc(ben.raca_cor || '') + '" placeholder="Opcional">'
                + '</label>'
                + '<label>Faixa socioeconômica'
                  + '<input type="text" name="faixa_socioeconomica" value="' + esc(ben.faixa_socioeconomica || '') + '" placeholder="Ex.: A, B, C, D-E (opcional)">'
                + '</label>'
              + '</div>'
            + '</details>') : '';

        pintar(''
            + '<header class="a4-doc-header">'
              + '<div class="a4-doc-title-group">'
                + '<p class="a4-doc-subtitle">Complete suas informações para ativar seu perfil da rede.</p>'
              + '</div>'
            + '</header>'
            + bolsasHtml
            + (!perfilOk
                ? '<div class="cgt-aviso" style="margin-bottom: var(--space-md);">'
                    + '<i class="fi fi-rr-info" aria-hidden="true"></i> '
                    + '<span>Seu cadastro está pendente de complementação. Preencha os campos abaixo e salve para concluir.</span>'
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
                    + ' value="' + esc(perfilOk || (m.nome && m.nome.trim().toLowerCase() !== (m.email || '').trim().toLowerCase()) ? (m.nome || '') : '') + '"'
                    + ' placeholder="Seu nome completo">'
                + '</label>'
                + '<label>' + (ehBeneficiario ? 'Vínculo / Cargo na IES' : 'Cargo na IES<span class="mb-req">*</span>')
                  + '<input type="text" name="cargo"' + (ehBeneficiario ? '' : ' required minlength="2"')
                    + ' value="' + esc(m.cargo || (ehBeneficiario ? 'Bolsista / Beneficiário' : '')) + '"'
                    + ' placeholder="Ex.: Doutorando, Pós-Doutorando, Professor Visitante">'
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
              + blocoBeneficiarioHtml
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

                const lerOpt = (n) => {
                    const el = form.elements[n];
                    return el ? (el.value.trim() || null) : null;
                };
                const payload = {
                    nome: form.elements.nome.value.trim(),
                    cargo: form.elements.cargo.value.trim() || null,
                    ppg: form.elements.ppg.value.trim() || null,
                    lattes: form.elements.lattes.value.trim() || null,
                    orcid: form.elements.orcid.value.trim() || null,
                };
                if (ehBeneficiario) {
                    const subirCarta = async (inputEl) => {
                        if (!inputEl || !inputEl.files || !inputEl.files[0]) return null;
                        const file = inputEl.files[0];
                        if (file.size >= 10 * 1024 * 1024) {
                            throw new Error('"' + file.name + '" excede o limite de 10 MB.');
                        }
                        const fd = new FormData();
                        fd.append('file', file);
                        fd.append('rede', REDE);
                        fd.append('categoria', 'beneficiarios');
                        const token = localStorage.getItem('cgt_token');
                        const upRes = await fetch('/api/upload', {
                            method: 'POST',
                            headers: token ? { Authorization: 'Bearer ' + token } : {},
                            credentials: 'same-origin',
                            body: fd,
                        });
                        const upBody = await upRes.json().catch(() => ({}));
                        if (!upRes.ok || !upBody.id) {
                            throw new Error(upBody.detail || 'Falha ao enviar carta de anuência.');
                        }
                        return upBody.id;
                    };

                    try {
                        const cartaBrId = await subirCarta(document.getElementById('md-carta-brasil'));
                        const cartaExtId = await subirCarta(document.getElementById('md-carta-exterior'));
                        const afVal = lerOpt('beneficiario_acoes_afirmativas');
                        Object.assign(payload, {
                            cpf: lerOpt('cpf'),
                            passaporte: lerOpt('passaporte'),
                            data_nascimento: lerOpt('data_nascimento'),
                            telefone: lerOpt('telefone'),
                            nacionalidade: lerOpt('nacionalidade'),
                            pais_residencia: lerOpt('pais_residencia'),
                            instituicao_exterior: lerOpt('instituicao_exterior'),
                            endereco_brasil: lerOpt('endereco_brasil'),
                            banco: lerOpt('banco'),
                            agencia: lerOpt('agencia'),
                            conta: lerOpt('conta'),
                            beneficiario_acoes_afirmativas: afVal === 'sim' ? true : (afVal === 'nao' ? false : null),
                            ...(cartaBrId ? { carta_anuencia_brasil_arquivo_id: cartaBrId } : {}),
                            ...(cartaExtId ? { carta_anuencia_exterior_arquivo_id: cartaExtId } : {}),
                            genero: lerOpt('genero'),
                            pcd: lerOpt('pcd'),
                            raca_cor: lerOpt('raca_cor'),
                            faixa_socioeconomica: lerOpt('faixa_socioeconomica'),
                        });
                    } catch (errUp) {
                        status.textContent = errUp && errUp.message ? errUp.message : 'Erro ao enviar arquivo.';
                        status.className = 'mb-status mb-erro';
                        if (btnSalvar) btnSalvar.disabled = false;
                        return;
                    }
                }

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
