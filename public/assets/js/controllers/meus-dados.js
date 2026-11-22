(() => {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

    const { esc, REDE } = window.CGT;

    const FUNCAO_LABEL = {
        comite_gestor_prpg: tr('Comitê Gestor — Pró-Reitor(a)'),
        comite_gestor_ri: tr('Comitê Gestor — Responsável RI'),
        comite_administrativo: tr('Comitê Administrativo'),
        coord_tema: tr('Coordenador(a) de Tema'),
        representante_programa: tr('Representante de Programa'),
        responsavel_plano_acao: tr('Responsável pelo Plano de Ação'),
        beneficiario: tr('Beneficiário(a)'),
        comite_gestor: tr('Comitê Gestor'),
        plataforma: tr('Administrador do Sistema'),
    };

    const conteudo = () => document.getElementById('md-conteudo');

    function pintar(html) {
        const el = conteudo();
        if (el) el.innerHTML = html;
    }

    function rotuloFuncao(m) {
        const k = m.funcao_rede || m.papel || '';
        return FUNCAO_LABEL[k] || (window.CGT.papelLabel ? window.CGT.papelLabel(k) : k) || tr('Membro da Rede');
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
        h1.textContent = tr('Meus dados na rede');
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
                + '<span><strong>' + tr('Indicação de bolsa vinculada:') + '</strong> '
                + bolsas.map(b => esc([b.modalidade, b.tipo_fluxo, b.instituicao_id, b.status].filter(Boolean).join(' · '))).join(' | ')
                + '</span>'
              + '</div>'
            : '';

        const cpfPlaceholder = ben.cpf_registrado
            ? (ben.cpf_mascarado || '***.***.***-**') + ' ' + tr('(preencha apenas para alterar)')
            : '000.000.000-00';

        const blocoBeneficiarioHtml = ehBeneficiario ? (''
            + '<hr class="fc-secao-hr">'
            + '<h2 style="font-size: var(--fs-h3); font-weight: 600; margin: 16px 0 12px;">' + tr('Dados complementares do bolsista / beneficiário') + '</h2>'
            + '<div class="mb-linha">'
              + '<label>' + tr('CPF')
                + '<input type="text" name="cpf" value="" placeholder="' + esc(cpfPlaceholder) + '">'
              + '</label>'
              + '<label>' + tr('Passaporte (quando estrangeiro / sem CPF)')
                + '<input type="text" name="passaporte" value="' + esc(ben.passaporte || '') + '" placeholder="' + esc(tr('Número do passaporte')) + '">'
              + '</label>'
            + '</div>'
            + '<div class="mb-linha">'
              + '<label>' + tr('Data de nascimento') + (ehBeneficiario ? '<span class="mb-req">*</span>' : '')
                + '<input type="date" name="data_nascimento"' + (ehBeneficiario ? ' required' : '')
                  + ' value="' + esc(ben.data_nascimento || '') + '">'
              + '</label>'
              + '<label>' + tr('Telefone para contato')
                + '<input type="text" name="telefone" value="' + esc(ben.telefone || '') + '" placeholder="+55 (00) 00000-0000">'
              + '</label>'
            + '</div>'
            + '<div class="mb-linha">'
              + '<label>' + tr('Nacionalidade')
                + '<input type="text" name="nacionalidade" value="' + esc(ben.nacionalidade || '') + '" placeholder="' + esc(tr('Ex.: Brasileira')) + '">'
              + '</label>'
              + '<label>' + tr('País de residência')
                + '<input type="text" name="pais_residencia" value="' + esc(ben.pais_residencia || '') + '" placeholder="' + esc(tr('Ex.: Brasil')) + '">'
              + '</label>'
            + '</div>'
            + '<div class="mb-linha">'
              + '<label>' + tr('Instituição de vínculo no exterior (quando aplicável)')
                + '<input type="text" name="instituicao_exterior" value="' + esc(ben.instituicao_exterior || '') + '" placeholder="' + esc(tr('Universidade ou instituto de origem/destino')) + '">'
              + '</label>'
              + '<label>' + tr('Endereço residencial / no Brasil')
                + '<input type="text" name="endereco_brasil" value="' + esc(ben.endereco_brasil || '') + '" placeholder="' + esc(tr('Logradouro, cidade, UF')) + '">'
              + '</label>'
            + '</div>'
            + '<div class="mb-linha">'
              + '<label>' + tr('Banco (opcional)')
                + '<input type="text" name="banco" value="' + esc(ben.banco || '') + '" placeholder="' + esc(tr('Ex.: Banco do Brasil (001)')) + '">'
              + '</label>'
              + '<label>' + tr('Agência (opcional)')
                + '<input type="text" name="agencia" value="' + esc(ben.agencia || '') + '" placeholder="' + esc(tr('Ex.: 1234-5')) + '">'
              + '</label>'
              + '<label>' + tr('Conta (opcional)')
                + '<input type="text" name="conta" value="' + esc(ben.conta || '') + '" placeholder="' + esc(tr('Ex.: 12345-6')) + '">'
              + '</label>'
            + '</div>'
            + '<div class="mb-linha">'
              + '<label>' + tr('Beneficiário de política de ações afirmativas (opcional)')
                + '<select name="beneficiario_acoes_afirmativas">'
                  + '<option value="">' + tr('Prefiro não informar') + '</option>'
                  + '<option value="sim"' + (ben.beneficiario_acoes_afirmativas === true ? ' selected' : '') + '>' + tr('Sim') + '</option>'
                  + '<option value="nao"' + (ben.beneficiario_acoes_afirmativas === false ? ' selected' : '') + '>' + tr('Não') + '</option>'
                + '</select>'
              + '</label>'
            + '</div>'
            + '<div class="mb-linha">'
              + '<label>' + tr('Carta de anuência do orientador no Brasil (PDF, opcional)')
                + (ben.carta_anuencia_brasil_arquivo_id
                    ? '<small style="display:block;margin:4px 0;font-weight:400;">' + tr('Atual:') + ' <a href="/api/files/' + esc(ben.carta_anuencia_brasil_arquivo_id) + '" target="_blank" rel="noopener">' + esc(ben.carta_anuencia_brasil_nome || 'documento.pdf') + '</a></small>'
                    : '')
                + '<input type="file" name="carta_anuencia_brasil" id="md-carta-brasil" accept="application/pdf,image/*">'
              + '</label>'
              + '<label>' + tr('Carta de anuência do orientador no exterior (PDF, opcional)')
                + (ben.carta_anuencia_exterior_arquivo_id
                    ? '<small style="display:block;margin:4px 0;font-weight:400;">' + tr('Atual:') + ' <a href="/api/files/' + esc(ben.carta_anuencia_exterior_arquivo_id) + '" target="_blank" rel="noopener">' + esc(ben.carta_anuencia_exterior_nome || 'documento.pdf') + '</a></small>'
                    : '')
                + '<input type="file" name="carta_anuencia_exterior" id="md-carta-exterior" accept="application/pdf,image/*">'
              + '</label>'
            + '</div>'
            + '<details class="a4f-expansivel" style="margin-top: 12px; border: 1px solid #e4e4e0; border-radius: 8px; padding: 10px 14px;">'
              + '<summary style="cursor: pointer; font-weight: 600; font-size: var(--fs-body);">' + tr('Informações opcionais de inclusão e diversidade (CAPES)') + '</summary>'
              + '<div class="mb-linha" style="margin-top: 12px;">'
                + '<label>' + tr('Gênero')
                  + '<select name="genero">'
                    + '<option value="">' + tr('Prefiro não informar') + '</option>'
                    + [['feminino', tr('Feminino')], ['masculino', tr('Masculino')], ['nao_binario', tr('Não binário')], ['outro', tr('Outro')]].map(([v, l]) =>
                        '<option value="' + v + '"' + (ben.genero === v ? ' selected' : '') + '>' + l + '</option>').join('')
                  + '</select>'
                + '</label>'
                + '<label>' + tr('Pessoa com deficiência (PcD)')
                  + '<select name="pcd">'
                    + '<option value="">' + tr('Prefiro não declarar') + '</option>'
                    + [['nao_possui', tr('Não possui')], ['fisica', tr('Física')], ['visual', tr('Visual')], ['auditiva', tr('Auditiva')], ['intelectual', tr('Intelectual')], ['multipla', tr('Múltipla')]].map(([v, l]) =>
                        '<option value="' + v + '"' + (ben.pcd === v ? ' selected' : '') + '>' + l + '</option>').join('')
                  + '</select>'
                + '</label>'
              + '</div>'
              + '<div class="mb-linha">'
                + '<label>' + tr('Raça / Cor')
                  + '<input type="text" name="raca_cor" value="' + esc(ben.raca_cor || '') + '" placeholder="' + esc(tr('Opcional')) + '">'
                + '</label>'
                + '<label>' + tr('Faixa socioeconômica')
                  + '<input type="text" name="faixa_socioeconomica" value="' + esc(ben.faixa_socioeconomica || '') + '" placeholder="' + esc(tr('Ex.: A, B, C, D-E (opcional)')) + '">'
                + '</label>'
              + '</div>'
            + '</details>') : '';

        pintar(''
            + '<header class="a4-doc-header">'
              + '<div class="a4-doc-title-group">'
                + '<p class="a4-doc-subtitle">' + tr('Complete suas informações para ativar seu perfil da rede.') + '</p>'
              + '</div>'
            + '</header>'
            + bolsasHtml
            + (!perfilOk
                ? '<div class="cgt-aviso" style="margin-bottom: var(--space-md);">'
                    + '<i class="fi fi-rr-info" aria-hidden="true"></i> '
                    + '<span>' + tr('Seu cadastro está pendente de complementação. Preencha os campos abaixo e salve para concluir.') + '</span>'
                  + '</div>'
                : '')
            + '<dl class="md-ficha" style="margin-bottom: var(--space-lg);">'
              + '<div><dt>' + tr('E-mail institucional') + '</dt><dd>' + esc(m.email || '—') + '</dd></div>'
              + '<div><dt>' + tr('IES de origem') + '</dt><dd>' + esc(m.ies_origem || m.ies || '—') + '</dd></div>'
              + '<div><dt>' + tr('Função na Rede') + '</dt><dd>' + esc(rotuloFuncao(m)) + '</dd></div>'
              + (m.tema_id ? '<div><dt>' + tr('Tema estratégico') + '</dt><dd>' + esc(m.tema_id) + '</dd></div>' : '')
            + '</dl>'
            + '<form class="fc-form mb-form" id="md-form-dados">'
              + '<div class="mb-linha">'
                + '<label>' + tr('Nome completo') + '<span class="mb-req">*</span>'
                  + '<input type="text" name="nome" required minlength="2"'
                    + ' value="' + esc(perfilOk || (m.nome && m.nome.trim().toLowerCase() !== (m.email || '').trim().toLowerCase()) ? (m.nome || '') : '') + '"'
                    + ' placeholder="' + esc(tr('Seu nome completo')) + '">'
                + '</label>'
                + '<label>' + (ehBeneficiario ? tr('Vínculo / Cargo na IES') : tr('Cargo na IES') + '<span class="mb-req">*</span>')
                  + '<input type="text" name="cargo"' + (ehBeneficiario ? '' : ' required minlength="2"')
                    + ' value="' + esc(m.cargo || (ehBeneficiario ? tr('Bolsista / Beneficiário') : '')) + '"'
                    + ' placeholder="' + esc(tr('Ex.: Doutorando, Pós-Doutorando, Professor Visitante')) + '">'
                + '</label>'
              + '</div>'
              + '<div class="mb-linha">'
                + '<label>' + tr('PPG vinculado') + (ehPpg ? '<span class="mb-req">*</span>' : '')
                  + '<select name="ppg" id="md-select-ppg"' + (ehPpg ? ' required' : '') + '>'
                    + '<option value="">' + tr('Selecione o PPG…') + '</option>'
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
                + '<label>' + tr('Currículo Lattes (URL)')
                  + '<input type="url" name="lattes"'
                    + ' value="' + esc(m.lattes || '') + '"'
                    + ' placeholder="https://lattes.cnpq.br/...">'
                + '</label>'
              + '</div>'
              + blocoBeneficiarioHtml
              + '<footer class="a4-doc-footer mb-acoes">'
                + '<button type="submit" class="mb-btn mb-btn-primario" id="md-btn-salvar">'
                  + '<i class="fi fi-rr-disk" aria-hidden="true"></i> ' + tr('Salvar meus dados')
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
                    let html = '<option value="">' + tr('Selecione o PPG…') + '</option>';
                    if (atual && !unicos.some(x => x.val === atual || x.p.codigo_ppg === atual)) {
                        html += '<option value="' + esc(atual) + '" selected>' + esc(atual) + '</option>';
                    }
                    html += unicos.map(({ val, p }) => {
                        const rotBase = p.nome_ppg && p.codigo_ppg && p.nome_ppg !== p.codigo_ppg
                            ? `${p.nome_ppg} (${p.codigo_ppg})`
                            : val;
                        const extras = [p.ies, p.nota ? tr('Nota %{nota}', { nota: p.nota }) : ''].filter(Boolean).join(' · ');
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
                status.textContent = tr('Salvando…');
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
                            throw new Error(tr('"%{nome}" excede o limite de 10 MB.', { nome: file.name }));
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
                            throw new Error(upBody.detail || tr('Falha ao enviar carta de anuência.'));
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
                        status.textContent = errUp && errUp.message ? errUp.message : tr('Erro ao enviar arquivo.');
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
                        status.textContent = body.detail || tr('Não foi possível salvar seus dados.');
                        status.className = 'mb-status mb-erro';
                    } else {
                        status.textContent = tr('Dados salvos com sucesso.');
                        status.className = 'mb-status mb-ok';
                    }
                } catch (_) {
                    status.textContent = tr('Erro de conexão ao salvar.');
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
                + '<p>' + tr('<strong>Endereço sem rede.</strong> Utilize o link recebido no convite.') + '</p></div>');
            return;
        }

        try {
            const res = await fetch('/api/membros/' + encodeURIComponent(REDE) + '/meus-dados', {
                headers: headersAuth(),
                credentials: 'same-origin',
            });
            if (res.status === 401) {
                pintar('<div class="a4-state-box"><i class="fi fi-rr-lock" aria-hidden="true"></i>'
                    + '<p>' + tr('Faça login acima com o e-mail institucional convidado para completar seus dados.') + '</p></div>');
                return;
            }
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                pintar('<div class="a4-state-box"><i class="fi fi-rr-user" aria-hidden="true"></i>'
                    + '<p>' + tr('<strong>Vínculo não encontrado.</strong> %{detalhe}', { detalhe: esc(data.detail || tr('Confirme com o Comitê Administrativo qual e-mail foi cadastrado.')) }) + '</p></div>');
                return;
            }
            renderFormularioA4(data);
        } catch (_) {
            pintar('<div class="a4-state-box"><i class="fi fi-rr-cross-circle" aria-hidden="true"></i>'
                + '<p>' + tr('Não foi possível carregar seus dados no momento.') + '</p></div>');
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
