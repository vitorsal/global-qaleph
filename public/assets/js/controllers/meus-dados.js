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

    const VINCULO_OPCOES = [
        ['docente', tr('Docente')],
        ['discente', tr('Discente')],
        ['tecnico', tr('Técnico')],
        ['pesquisador', tr('Pesquisador')],
        ['externo', tr('Externo')],
    ];

    const REGIME_VINCULO_OPCOES = [
        ['efetivo_permanente', tr('Efetivo / Permanente')],
        ['substituto', tr('Substituto')],
        ['visitante', tr('Visitante')],
        ['voluntario', tr('Voluntário')],
        ['temporario', tr('Temporário')],
        ['aposentado', tr('Aposentado')],
        ['discente', tr('Discente regularmente matriculado')],
        ['pos_doc', tr('Pós-doutorando')],
        ['sem_vinculo', tr('Sem vínculo institucional')],
    ];

    const SITUACAO_MIGRATORIA_OPCOES = [
        ['brasileiro_nato_naturalizado', tr('Brasileiro(a) nato ou naturalizado')],
        ['residencia_permanente_brasil', tr('Estrangeiro(a) com autorização de residência permanente no Brasil')],
        ['visto_temporario_compativel', tr('Estrangeiro(a) com visto temporário compatível com as atividades')],
        ['residente_exterior_sem_visto', tr('Residente no exterior (visto em solicitação / emissão)')],
        ['nao_aplicavel', tr('Não aplicável')],
    ];

    const RACA_COR_OPCOES = [
        ['branca', tr('Branca')],
        ['preta', tr('Preta')],
        ['parda', tr('Parda')],
        ['amarela', tr('Amarela')],
        ['indigena', tr('Indígena')],
        ['nao_declarado', tr('Prefiro não declarar')],
    ];

    const FAIXA_SOCIO_OPCOES = [
        ['A', tr('Faixa A')],
        ['B', tr('Faixa B')],
        ['C', tr('Faixa C')],
        ['D-E', tr('Faixa D-E')],
    ];

    const GENERO_OPCOES = [
        ['feminino', tr('Feminino')],
        ['masculino', tr('Masculino')],
        ['nao_binario', tr('Não binário')],
        ['outro', tr('Outro')],
        ['nao_informado', tr('Prefiro não informar')],
    ];

    const PCD_OPCOES = [
        ['nao_declarado', tr('Prefiro não declarar')],
        ['nao_possui', tr('Não possui')],
        ['fisica', tr('Física')],
        ['visual', tr('Visual')],
        ['auditiva', tr('Auditiva')],
        ['intelectual', tr('Intelectual')],
        ['multipla', tr('Múltipla')],
    ];

    const NIVEL_CURSO_OPCOES = [
        ['mestrado', tr('Mestrado')],
        ['doutorado', tr('Doutorado')],
    ];

    const CATEGORIA_ROTULOS = {
        pos_graduando: tr('Pós-graduando'),
        pos_doutorando: tr('Pós-doutorando'),
        docente_pesquisador: tr('Docente / Pesquisador'),
        pesquisador_visitante: tr('Pesquisador visitante'),
        tecnico_gestor: tr('Técnico / Gestor'),
    };

    const DOCS_PRE_POS_CHEGADA = [
        { tipo: 'comprovante_chegada', etapa: 'chegada', id: 'md-doc-chegada', rotulo: tr('Comprovante de chegada (PDF/Imagem)') },
        { tipo: 'apolice_seguro', etapa: 'chegada', id: 'md-doc-apolice', rotulo: tr('Apólice de seguro-saúde internacional (PDF/Imagem)') },
        { tipo: 'comprovante_matricula', etapa: 'chegada', id: 'md-doc-matricula', rotulo: tr('Comprovante de matrícula na IES de destino (PDF/Imagem)') },
        { tipo: 'comprovante_retorno', etapa: 'retorno', id: 'md-doc-retorno', rotulo: tr('Comprovante de retorno ao Brasil (PDF/Imagem)') },
    ];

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

    function formatarCep(valor) {
        const d = String(valor || '').replace(/\D/g, '').slice(0, 8);
        if (d.length > 5) return d.slice(0, 5) + '-' + d.slice(5);
        return d;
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

    function renderSelectOpcoes(opcoes, atual, vazioLabel) {
        let h = vazioLabel ? '<option value="">' + esc(vazioLabel) + '</option>' : '';
        h += opcoes.map(([v, l]) =>
            '<option value="' + esc(v) + '"' + (atual === v ? ' selected' : '') + '>' + esc(l) + '</option>'
        ).join('');
        return h;
    }

    function renderFormularioA4(m) {
        integrarTituloNoCabecalho();
        const ehPpg = (m.funcao_rede === 'representante_programa' || m.papel === 'representante_programa');
        const ehBeneficiario = Boolean(m.eh_beneficiario || m.papel === 'beneficiario' || m.beneficiario);
        const ben = m.beneficiario || {};
        const bolsas = Array.isArray(m.bolsas) ? m.bolsas : [];
        const pedidos = Array.isArray(m.pedidos) ? m.pedidos : [];
        const temBolsaOut = bolsas.some(b => String(b.tipo_fluxo || '').toUpperCase() === 'OUT');
        const temBolsaIn = bolsas.some(b => String(b.tipo_fluxo || '').toUpperCase() === 'IN');
        const bolsaPrincipal = bolsas[0] || {};
        const categoriaBruta = ben.categoria || bolsaPrincipal.categoria_beneficiario || '';
        const categoriaLabel = CATEGORIA_ROTULOS[categoriaBruta] || categoriaBruta || (ehBeneficiario ? tr('Beneficiário') : '');
        const nivelCursoAtual = ben.nivel_curso || bolsaPrincipal.nivel_curso || '';
        const ehPosGraduandoInicial = Boolean(
            String(categoriaBruta).toLowerCase() === 'pos_graduando'
            || String(ben.vinculo || '').toLowerCase() === 'discente'
            || String(ben.regime_vinculo || '').toLowerCase() === 'discente'
            || /sandu[ií]che|mestrado|doutorado/i.test(String(bolsaPrincipal.modalidade || ''))
        );
        const perfilOk = Boolean(
            m.perfil_completo
            || (m.nome && m.nome.trim().toLowerCase() !== (m.email || '').trim().toLowerCase()
                && (!ehBeneficiario || m.cadastro_completo))
        );

        const bolsasHtml = bolsas.length
            ? '<div class="cgt-aviso mb-md">'
                + '<i class="fi fi-rr-graduation-cap" aria-hidden="true"></i> '
                + '<span><strong>' + esc(tr('Indicação de bolsa vinculada:')) + '</strong> '
                + bolsas.map(b => esc([b.modalidade, b.tipo_fluxo, b.instituicao_id, b.status].filter(Boolean).join(' · '))).join(' | ')
                + '</span>'
              + '</div>'
            : '';

        const pedidosHtml = pedidos.length
            ? '<div class="cgt-aviso mb-md">'
                + '<i class="fi fi-rr-receipt" aria-hidden="true"></i> '
                + '<span><strong>' + esc(tr('Pedido(s) de custeio vinculado(s):')) + '</strong> '
                + pedidos.map(p => esc([p.rubrica, p.item, p.status].filter(Boolean).join(' · '))).join(' | ')
                + '</span>'
              + '</div>'
            : '';

        const cpfPlaceholder = ben.cpf_registrado
            ? (ben.cpf_mascarado || '***.***.***-**') + ' ' + tr('(preencha apenas para alterar)')
            : '000.000.000-00';

        const reqOut = temBolsaOut ? '<span class="mb-req">*</span>' : '';
        const reqIn = temBolsaIn ? '<span class="mb-req">*</span>' : '';

        const blocoBeneficiarioHtml = ehBeneficiario ? (''
            + '<hr class="fc-secao-hr">'
            + '<h2 class="md-subtitulo">' + esc(tr('Identificação e contato do beneficiário')) + '</h2>'
            + '<div class="mb-linha">'
              + '<label>' + esc(tr('CPF'))
                + '<input type="text" name="cpf" value="" placeholder="' + esc(cpfPlaceholder) + '">'
              + '</label>'
              + '<label>' + esc(tr('Passaporte (quando estrangeiro / sem CPF)'))
                + '<input type="text" name="passaporte" value="' + esc(ben.passaporte || '') + '" placeholder="' + esc(tr('Número do passaporte')) + '">'
              + '</label>'
            + '</div>'
            + '<div class="mb-linha">'
              + '<label>' + esc(tr('Data de nascimento')) + '<span class="mb-req">*</span>'
                + '<input type="date" name="data_nascimento" required value="' + esc(ben.data_nascimento || '') + '">'
              + '</label>'
              + '<label>' + esc(tr('Telefone para contato')) + '<span class="mb-req">*</span>'
                + '<input type="text" name="telefone" required value="' + esc(ben.telefone || '') + '" placeholder="+55 (00) 00000-0000">'
              + '</label>'
            + '</div>'
            + '<div class="mb-linha">'
              + '<label>' + esc(tr('Nacionalidade')) + '<span class="mb-req">*</span>'
                + '<input type="text" name="nacionalidade" required value="' + esc(ben.nacionalidade || '') + '" placeholder="' + esc(tr('Ex.: Brasileira')) + '">'
              + '</label>'
              + '<label>' + esc(tr('País de residência')) + '<span class="mb-req">*</span>'
                + '<input type="text" name="pais_residencia" id="md-pais-residencia" list="md-dl-paises" required value="' + esc(ben.pais_residencia || '') + '" placeholder="' + esc(tr('Ex.: Brasil')) + '">'
                + '<datalist id="md-dl-paises"></datalist>'
              + '</label>'
            + '</div>'

            + '<hr class="fc-secao-hr">'
            + '<h2 class="md-subtitulo">' + esc(tr('Vínculo acadêmico e situação funcional')) + '</h2>'
            + '<div class="mb-linha">'
              + '<label>' + esc(tr('Categoria'))
                + '<input type="text" name="categoria" id="md-categoria" value="' + esc(categoriaLabel) + '" readonly aria-readonly="true">'
              + '</label>'
              + '<label id="md-wrap-nivel-curso"' + (ehPosGraduandoInicial ? '' : ' hidden') + '>' + esc(tr('Nível do curso (Pós-graduando)'))
                + '<select name="nivel_curso" id="md-nivel-curso">'
                  + renderSelectOpcoes(NIVEL_CURSO_OPCOES, nivelCursoAtual, tr('Selecione…'))
                + '</select>'
              + '</label>'
            + '</div>'
            + '<div class="mb-linha">'
              + '<label>' + esc(tr('Vínculo na instituição'))
                + '<select name="vinculo" id="md-vinculo">'
                  + renderSelectOpcoes(VINCULO_OPCOES, ben.vinculo || '', tr('Selecione…'))
                + '</select>'
              + '</label>'
              + '<label>' + esc(tr('Regime de vínculo'))
                + '<select name="regime_vinculo" id="md-regime-vinculo">'
                  + renderSelectOpcoes(REGIME_VINCULO_OPCOES, ben.regime_vinculo || '', tr('Selecione…'))
                + '</select>'
              + '</label>'
            + '</div>'
            + '<div class="mb-linha">'
              + '<label>' + esc(tr('Data de titulação do doutorado (quando aplicável)'))
                + '<input type="date" name="data_titulacao_doutorado" value="' + esc(ben.data_titulacao_doutorado || '') + '">'
                + '<small class="md-dica">' + esc(tr('Exigida para comprovação de doutorado e corte de 10 anos entre Professor Visitante Júnior e Sênior.')) + '</small>'
              + '</label>'
              + '<label>' + esc(tr('Situação migratória / visto')) + reqIn
                + '<select name="situacao_migratoria">'
                  + renderSelectOpcoes(SITUACAO_MIGRATORIA_OPCOES, ben.situacao_migratoria || '', tr('Selecione…'))
                + '</select>'
              + '</label>'
            + '</div>'
            + '<div class="md-checks-col">'
              + '<label class="md-check-item">'
                + '<input type="checkbox" name="aposentado" id="md-aposentado"' + (ben.aposentado ? ' checked' : '') + '>'
                + '<span>' + esc(tr('Pesquisador(a) ou docente aposentado(a)')) + '</span>'
              + '</label>'
              + '<label class="md-check-item">'
                + '<input type="checkbox" name="servidor_publico" id="md-servidor-publico"' + (ben.servidor_publico ? ' checked' : '') + '>'
                + '<span>' + esc(tr('Servidor(a) ou empregado(a) público(a)')) + '</span>'
              + '</label>'
              + '<label class="md-check-item">'
                + '<input type="checkbox" name="afastamento_dou_publicado" id="md-afastamento-dou"' + (ben.afastamento_dou_publicado ? ' checked' : '') + '>'
                + '<span>' + esc(tr('Afastamento formal publicado em Diário Oficial (DOU/DOE/DOM) ou autorizado pelo dirigente máximo com ônus CAPES')) + '</span>'
              + '</label>'
            + '</div>'
            + '<div class="a4f-aviso" id="md-aviso-aposentado">'
              + tr('<strong>Regra de vínculo e aposentadoria (Edital 13/2025 e Manual AUXPE):</strong> profissional aposentado <strong>não pode</strong> receber bolsa nem coordenar projeto, mas <strong>pode</strong> realizar missão de trabalho internacional mediante vínculo formal com PPG da rede e comprovação de afastamento formal com ônus CAPES. Servidores públicos devem publicar afastamento no Diário Oficial; não servidores apresentam autorização do dirigente máximo.')
            + '</div>'

            + '<hr class="fc-secao-hr">'
            + '<h2 class="md-subtitulo">' + esc(tr('Endereços (Brasil, profissional e exterior)')) + '</h2>'
            + '<div class="mb-linha">'
              + '<label>' + esc(tr('CEP no Brasil')) + '<span class="mb-req">*</span>'
                + '<input type="text" name="cep_brasil" id="md-cep-brasil" required maxlength="9" value="' + esc(ben.cep_brasil || '') + '" placeholder="00000-000">'
              + '</label>'
              + '<label>' + esc(tr('UF no Brasil')) + '<span class="mb-req">*</span>'
                + '<select name="uf_brasil" id="md-uf-brasil" required>'
                  + '<option value="">' + esc(tr('Selecione a UF…')) + '</option>'
                  + (ben.uf_brasil ? '<option value="' + esc(ben.uf_brasil) + '" selected>' + esc(ben.uf_brasil) + '</option>' : '')
                + '</select>'
              + '</label>'
              + '<label>' + esc(tr('Cidade no Brasil')) + '<span class="mb-req">*</span>'
                + '<input type="text" name="cidade_brasil" id="md-cidade-brasil" list="md-dl-cidades" required value="' + esc(ben.cidade_brasil || '') + '" placeholder="' + esc(tr('Cidade')) + '">'
                + '<datalist id="md-dl-cidades"></datalist>'
              + '</label>'
            + '</div>'
            + '<div class="mb-linha">'
              + '<label>' + esc(tr('Endereço residencial / correspondência no Brasil (logradouro, nº, complemento)')) + '<span class="mb-req">*</span>'
                + '<input type="text" name="endereco_brasil" required value="' + esc(ben.endereco_brasil || '') + '" placeholder="' + esc(tr('Rua/Avenida, nº, bairro, complemento')) + '">'
                + '<small class="md-dica">' + esc(tr('Utilizado nos Termos de Outorga (Anexos XI/XII) e envio postal do Cartão Bolsista (Portaria 289/2018 Art. 64).')) + '</small>'
              + '</label>'
            + '</div>'
            + '<div class="mb-linha">'
              + '<label>' + esc(tr('Endereço profissional (IES / Departamento / PPG)')) + reqOut
                + '<input type="text" name="endereco_profissional" value="' + esc(ben.endereco_profissional || '') + '" placeholder="' + esc(tr('Unidade, campus, prédio, cidade/UF')) + '">'
              + '</label>'
            + '</div>'
            + '<div class="mb-linha">'
              + '<label>' + esc(tr('Instituição de vínculo no exterior (quando aplicável)')) + reqIn
                + '<input type="text" name="instituicao_exterior" value="' + esc(ben.instituicao_exterior || '') + '" placeholder="' + esc(tr('Universidade ou instituto no exterior')) + '">'
              + '</label>'
              + '<label>' + esc(tr('Endereço no exterior (residente no exterior / destino OUT)')) + reqIn
                + '<input type="text" name="endereco_exterior" value="' + esc(ben.endereco_exterior || '') + '" placeholder="' + esc(tr('Logradouro, cidade, país, código postal')) + '">'
              + '</label>'
            + '</div>'

            + '<hr class="fc-secao-hr">'
            + '<h2 class="md-subtitulo">' + esc(tr('Dados bancários para pagamentos no Brasil')) + '</h2>'
            + '<div class="a4f-aviso mb-md">'
              + tr('<strong>Portaria CAPES nº 289/2018, Art. 60 §5º:</strong> o SIAFI efetua créditos <strong>exclusivamente em conta corrente individual no Brasil em nome do próprio beneficiário</strong>. São vedadas conta poupança, conta conjunta, conta universitária ou de terceiros.')
            + '</div>'
            + '<div class="mb-linha">'
              + '<label>' + esc(tr('Tipo de conta'))
                + '<select name="tipo_conta_bancaria">'
                  + '<option value="">' + esc(tr('Selecione (quando informar conta)…')) + '</option>'
                  + '<option value="conta_corrente_individual"' + (ben.tipo_conta_bancaria === 'conta_corrente_individual' ? ' selected' : '') + '>' + esc(tr('Conta corrente individual no Brasil (titularidade própria)')) + '</option>'
                + '</select>'
              + '</label>'
              + '<label>' + esc(tr('Banco'))
                + '<input type="text" name="banco" value="' + esc(ben.banco || '') + '" placeholder="' + esc(tr('Ex.: Banco do Brasil (001)')) + '">'
              + '</label>'
              + '<label>' + esc(tr('Agência'))
                + '<input type="text" name="agencia" value="' + esc(ben.agencia || '') + '" placeholder="' + esc(tr('Ex.: 1234-5')) + '">'
              + '</label>'
              + '<label>' + esc(tr('Conta corrente'))
                + '<input type="text" name="conta" value="' + esc(ben.conta || '') + '" placeholder="' + esc(tr('Ex.: 12345-6')) + '">'
              + '</label>'
            + '</div>'

            + '<hr class="fc-secao-hr">'
            + '<h2 class="md-subtitulo">' + esc(tr('Procurador no Brasil e cartas de anuência')) + '</h2>'
            + '<div class="mb-linha">'
              + '<label>' + esc(tr('Nome completo do procurador no Brasil')) + reqOut
                + '<input type="text" name="procurador_nome" value="' + esc(ben.procurador_nome || '') + '" placeholder="' + esc(tr('Obrigatório para bolsas no exterior (Anexo XI Cláusula 6ª II)')) + '">'
              + '</label>'
              + '<label>' + esc(tr('CPF / Documento do procurador')) + reqOut
                + '<input type="text" name="procurador_documento" value="' + esc(ben.procurador_documento || '') + '" placeholder="000.000.000-00">'
              + '</label>'
            + '</div>'
            + '<div class="mb-linha">'
              + '<label>' + esc(tr('Procuração instituída no Brasil (PDF)'))
                + (ben.procuracao_arquivo_id
                    ? '<small class="md-atual-arq">' + esc(tr('Atual:')) + ' <a href="/api/files/' + esc(ben.procuracao_arquivo_id) + '" target="_blank" rel="noopener">' + esc(ben.procuracao_nome || 'documento.pdf') + '</a></small>'
                    : '')
                + '<input type="file" name="procuracao" id="md-procuracao" accept="application/pdf,image/*">'
              + '</label>'
            + '</div>'
            + '<div class="mb-linha">'
              + '<label>' + esc(tr('Carta de anuência do orientador no Brasil (PDF, opcional)'))
                + (ben.carta_anuencia_brasil_arquivo_id
                    ? '<small class="md-atual-arq">' + esc(tr('Atual:')) + ' <a href="/api/files/' + esc(ben.carta_anuencia_brasil_arquivo_id) + '" target="_blank" rel="noopener">' + esc(ben.carta_anuencia_brasil_nome || 'documento.pdf') + '</a></small>'
                    : '')
                + '<input type="file" name="carta_anuencia_brasil" id="md-carta-brasil" accept="application/pdf,image/*">'
              + '</label>'
              + '<label>' + esc(tr('Carta de anuência do orientador no exterior (PDF, opcional)'))
                + (ben.carta_anuencia_exterior_arquivo_id
                    ? '<small class="md-atual-arq">' + esc(tr('Atual:')) + ' <a href="/api/files/' + esc(ben.carta_anuencia_exterior_arquivo_id) + '" target="_blank" rel="noopener">' + esc(ben.carta_anuencia_exterior_nome || 'documento.pdf') + '</a></small>'
                    : '')
                + '<input type="file" name="carta_anuencia_exterior" id="md-carta-exterior" accept="application/pdf,image/*">'
              + '</label>'
            + '</div>'

            + '<hr class="fc-secao-hr">'
            + '<h2 class="md-subtitulo">' + esc(tr('Comprovações pré e pós-chegada / retorno')) + '</h2>'
            + '<div class="mb-linha">'
              + DOCS_PRE_POS_CHEGADA.slice(0, 2).map(d =>
                '<label>' + esc(d.rotulo)
                  + '<small class="md-atual-arq" id="' + esc(d.id) + '-atual" hidden></small>'
                  + '<input type="file" name="' + esc(d.tipo) + '" id="' + esc(d.id) + '" accept="application/pdf,image/*">'
                + '</label>'
              ).join('')
            + '</div>'
            + '<div class="mb-linha">'
              + DOCS_PRE_POS_CHEGADA.slice(2, 4).map(d =>
                '<label>' + esc(d.rotulo)
                  + '<small class="md-atual-arq" id="' + esc(d.id) + '-atual" hidden></small>'
                  + '<input type="file" name="' + esc(d.tipo) + '" id="' + esc(d.id) + '" accept="application/pdf,image/*">'
                + '</label>'
              ).join('')
            + '</div>'

            + '<details class="a4f-expansivel md-expansivel">'
              + '<summary>' + esc(tr('Informações de inclusão, diversidade e ações afirmativas (CAPES)')) + '</summary>'
              + '<div class="mb-linha mt-3">'
                + '<label>' + esc(tr('Beneficiário de política de ações afirmativas'))
                  + '<select name="beneficiario_acoes_afirmativas">'
                    + '<option value="">' + esc(tr('Prefiro não informar')) + '</option>'
                    + '<option value="sim"' + (ben.beneficiario_acoes_afirmativas === true ? ' selected' : '') + '>' + esc(tr('Sim')) + '</option>'
                    + '<option value="nao"' + (ben.beneficiario_acoes_afirmativas === false ? ' selected' : '') + '>' + esc(tr('Não')) + '</option>'
                  + '</select>'
                + '</label>'
                + '<label>' + esc(tr('Gênero'))
                  + '<select name="genero">'
                    + renderSelectOpcoes(GENERO_OPCOES, ben.genero || '', tr('Selecione…'))
                  + '</select>'
                + '</label>'
              + '</div>'
              + '<div class="mb-linha">'
                + '<label>' + esc(tr('Pessoa com deficiência (PcD)'))
                  + '<select name="pcd">'
                    + renderSelectOpcoes(PCD_OPCOES, ben.pcd || '', tr('Selecione…'))
                  + '</select>'
                + '</label>'
                + '<label>' + esc(tr('Raça / Cor'))
                  + '<select name="raca_cor">'
                    + renderSelectOpcoes(RACA_COR_OPCOES, ben.raca_cor || '', tr('Selecione…'))
                  + '</select>'
                + '</label>'
                + '<label>' + esc(tr('Faixa socioeconômica'))
                  + '<select name="faixa_socioeconomica">'
                    + renderSelectOpcoes(FAIXA_SOCIO_OPCOES, ben.faixa_socioeconomica || '', tr('Prefiro não informar'))
                  + '</select>'
                + '</label>'
              + '</div>'
            + '</details>'

            + '<div class="cgt-aviso mt-3" id="md-lgpd-info">'
              + '<i class="fi fi-rr-shield-check" aria-hidden="true"></i> '
              + '<div>'
                + '<p><strong>' + esc(tr('Base Legal de Tratamento (LGPD):')) + '</strong> '
                  + esc(tr('Execução de políticas públicas (Lei nº 13.709/2018, Art. 7º, III) e cumprimento de obrigação legal e regulatória (Art. 7º, II), conforme Portarias CAPES e Edital do programa.')) + '</p>'
                + '<p><strong>' + esc(tr('Finalidade do Tratamento:')) + '</strong> '
                  + esc(tr('Gestão cadastral e financeira de bolsas e missões de trabalho, acompanhamento de prazos e interstício, prestação de contas e transparência institucional junto à CAPES e às IES da Rede.'))
                  + (ben.versao_termo_lgpd ? ' (' + esc(tr('Termo %{v}', { v: ben.versao_termo_lgpd })) + ')' : '')
                + '</p>'
              + '</div>'
            + '</div>'

            + '<div class="md-declaracoes md-checks-col">'
              + '<label class="md-check-item">'
                + '<input type="checkbox" name="aceite_domicilio_eletronico" id="md-aceite-domicilio" required' + (ben.aceite_domicilio_eletronico ? ' checked' : '') + '>'
                + '<span>' + tr('<strong>Domicílio eletrônico oficial (Anexos XI e XII):</strong> declaro ciência e autorizo que meu e-mail institucional cadastrado (<strong>%{email}</strong>) seja utilizado como domicílio eletrônico oficial junto à CAPES e à Rede para comunicações, intimações e notificações administrativas.', { email: esc(m.email || '') }) + '<span class="mb-req">*</span></span>'
              + '</label>'
              + '<label class="md-check-item">'
                + '<input type="checkbox" name="declaracao_nao_acumulacao" id="md-nao-acumulacao"' + (ben.declaracao_nao_acumulacao ? ' checked' : '') + '>'
                + '<span>' + tr('<strong>Não acumulação (Anexos XI e XII):</strong> declaro que não recebo nem receberei, durante a vigência da bolsa, outra bolsa de agência pública federal do mesmo nível. Sem esta declaração a bolsa não pode ser concedida.') + '</span>'
              + '</label>'
              + '<label class="md-check-item">'
                + '<input type="checkbox" name="consentimento_lgpd" id="md-consentimento-lgpd" required' + (ben.data_consentimento ? ' checked' : '') + '>'
                + '<span>' + tr('<strong>Consentimento LGPD (Anexo XI Cláusula 6ª XIV / Lei nº 13.709/2018):</strong> autorizo o tratamento e o compartilhamento dos meus dados cadastrais, acadêmicos e financeiros pela Rede, pela CAPES e por instituições parceiras internacionais exclusivamente para gestão da bolsa/missão e prestação de contas.') + '<span class="mb-req">*</span></span>'
              + '</label>'
            + '</div>') : '';

        pintar(''
            + '<header class="a4-doc-header">'
              + '<div class="a4-doc-title-group">'
                + '<p class="a4-doc-subtitle">' + esc(tr('Complete suas informações para ativar seu perfil da rede.')) + '</p>'
              + '</div>'
            + '</header>'
            + bolsasHtml
            + pedidosHtml
            + (!perfilOk
                ? '<div class="cgt-aviso mb-md">'
                    + '<i class="fi fi-rr-info" aria-hidden="true"></i> '
                    + '<span>' + esc(tr('Seu cadastro está pendente de complementação. Preencha os campos obrigatórios abaixo e salve para concluir.')) + '</span>'
                  + '</div>'
                : '')
            + '<dl class="md-ficha mb-lg">'
              + '<div><dt>' + esc(tr('E-mail institucional')) + '</dt><dd>' + esc(m.email || '—') + '</dd></div>'
              + '<div><dt>' + esc(tr('IES de origem')) + '</dt><dd>' + esc(m.ies_origem || m.ies || '—') + '</dd></div>'
              + '<div><dt>' + esc(tr('Função na Rede')) + '</dt><dd>' + esc(rotuloFuncao(m)) + '</dd></div>'
              + ((m.tema_nome || m.tema_id) ? '<div><dt>' + esc(tr('Tema estratégico')) + '</dt><dd>' + esc(m.tema_nome || m.tema_id) + '</dd></div>' : '')
            + '</dl>'
            + '<form class="fc-form mb-form" id="md-form-dados">'
              + '<div class="mb-linha">'
                + '<label>' + esc(tr('Nome completo')) + '<span class="mb-req">*</span>'
                  + '<input type="text" name="nome" required minlength="2"'
                    + ' value="' + esc(perfilOk || (m.nome && m.nome.trim().toLowerCase() !== (m.email || '').trim().toLowerCase()) ? (m.nome || '') : '') + '"'
                    + ' placeholder="' + esc(tr('Seu nome completo')) + '">'
                + '</label>'
                + '<label>' + (ehBeneficiario ? esc(tr('Vínculo / Cargo na IES')) : esc(tr('Cargo na IES')) + '<span class="mb-req">*</span>')
                  + '<input type="text" name="cargo"' + (ehBeneficiario ? '' : ' required minlength="2"')
                    + ' value="' + esc(m.cargo || (ehBeneficiario ? tr('Bolsista / Beneficiário') : '')) + '"'
                    + ' placeholder="' + esc(tr('Ex.: Doutorando, Pós-Doutorando, Professor Visitante')) + '">'
                + '</label>'
              + '</div>'
              + '<div class="mb-linha">'
                + '<label>' + esc(tr('PPG vinculado')) + (ehPpg ? '<span class="mb-req">*</span>' : '')
                  + '<select name="ppg" id="md-select-ppg"' + (ehPpg ? ' required' : '') + '>'
                    + '<option value="">' + esc(tr('Selecione o PPG…')) + '</option>'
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
                + '<label>' + esc(tr('Currículo Lattes (URL)'))
                  + '<input type="url" name="lattes"'
                    + ' value="' + esc(m.lattes || '') + '"'
                    + ' placeholder="https://lattes.cnpq.br/...">'
                + '</label>'
              + '</div>'
              + blocoBeneficiarioHtml
              + '<footer class="a4-doc-footer mb-acoes">'
                + '<button type="submit" class="mb-btn mb-btn-primario" id="md-btn-salvar">'
                  + '<i class="fi fi-rr-disk" aria-hidden="true"></i> ' + esc(tr('Salvar meus dados'))
                + '</button>'
                + '<span class="mb-status" id="md-status" role="status" aria-live="polite"></span>'
              + '</footer>'
            + '</form>');

        const form = document.getElementById('md-form-dados');
        const status = document.getElementById('md-status');
        const btnSalvar = document.getElementById('md-btn-salvar');
        const selPpg = document.getElementById('md-select-ppg');
        const inpCep = document.getElementById('md-cep-brasil');
        const selUf = document.getElementById('md-uf-brasil');
        const dlCidades = document.getElementById('md-dl-cidades');
        const dlPaises = document.getElementById('md-dl-paises');

        if (inpCep) {
            inpCep.addEventListener('input', () => {
                inpCep.value = formatarCep(inpCep.value);
            });
        }

        const wrapNivel = document.getElementById('md-wrap-nivel-curso');
        const selVinc = document.getElementById('md-vinculo');
        const selRegime = document.getElementById('md-regime-vinculo');
        const atualizarNivelCursoVisivel = () => {
            if (!wrapNivel) return;
            const v = String(selVinc ? selVinc.value : '').toLowerCase();
            const r = String(selRegime ? selRegime.value : '').toLowerCase();
            const mostrar = ehPosGraduandoInicial || v === 'discente' || r === 'discente';
            wrapNivel.hidden = !mostrar;
        };
        if (selVinc) selVinc.addEventListener('change', atualizarNivelCursoVisivel);
        if (selRegime) selRegime.addEventListener('change', atualizarNivelCursoVisivel);

        let docsExistentesPorTipo = {};
        if (ehBeneficiario && REDE) {
            fetch('/api/' + encodeURIComponent(REDE) + '/documentos', { headers: headersAuth(), credentials: 'same-origin' })
                .then(r => (r.ok ? r.json() : []))
                .then(docs => {
                    const lista = Array.isArray(docs) ? docs : [];
                    const bolsaIds = new Set(bolsas.map(b => String(b.id)));
                    const filtrados = lista.filter(d => d && (
                        (d.bolsa_id && bolsaIds.has(String(d.bolsa_id)))
                        || (d.vinculo_id && (bolsaIds.has(String(d.vinculo_id)) || (ben.id && String(d.vinculo_id) === String(ben.id))))
                    ));
                    DOCS_PRE_POS_CHEGADA.forEach(cfg => {
                        const doc = filtrados.find(d => d.tipo === cfg.tipo);
                        if (!doc) return;
                        docsExistentesPorTipo[cfg.tipo] = doc;
                        const elAtual = document.getElementById(cfg.id + '-atual');
                        if (!elAtual) return;
                        if (doc.arquivo_id) {
                            elAtual.hidden = false;
                            elAtual.innerHTML = esc(tr('Atual:')) + ' <a href="/api/files/' + esc(doc.arquivo_id) + '" target="_blank" rel="noopener">' + esc(tr('Comprovante enviado')) + '</a>'
                                + (doc.status ? ' (' + esc(doc.status) + ')' : '');
                        } else if (doc.status) {
                            elAtual.hidden = false;
                            elAtual.textContent = tr('Situação: %{st}', { st: doc.status });
                        }
                    });
                })
                .catch(() => {});
        }

        if (window.CGT_LISTAS) {
            if (dlPaises && typeof window.CGT_LISTAS.paises === 'function') {
                window.CGT_LISTAS.paises().then(lista => {
                    dlPaises.innerHTML = (lista || []).map(p => {
                        const nome = typeof p === 'string' ? p : (p.nome || p.name || '');
                        return nome ? '<option value="' + esc(nome) + '">' : '';
                    }).join('');
                }).catch(() => {});
            }
            if (selUf && typeof window.CGT_LISTAS.estados === 'function') {
                window.CGT_LISTAS.estados().then(estados => {
                    const atualUf = String(ben.uf_brasil || '').trim().toUpperCase();
                    selUf.innerHTML = '<option value="">' + esc(tr('Selecione a UF…')) + '</option>'
                        + (estados || []).map(e =>
                            '<option value="' + esc(e.sigla) + '"' + (e.sigla === atualUf ? ' selected' : '') + '>'
                            + esc(e.sigla + ' — ' + e.nome) + '</option>'
                        ).join('');
                    if (atualUf && dlCidades && typeof window.CGT_LISTAS.municipios === 'function') {
                        window.CGT_LISTAS.municipios(atualUf).then(muns => {
                            dlCidades.innerHTML = (muns || []).map(x => '<option value="' + esc(x.nome) + '">').join('');
                        }).catch(() => {});
                    }
                }).catch(() => {});
                selUf.addEventListener('change', () => {
                    if (!dlCidades || typeof window.CGT_LISTAS.municipios !== 'function') return;
                    const uf = selUf.value;
                    if (!uf) { dlCidades.innerHTML = ''; return; }
                    window.CGT_LISTAS.municipios(uf).then(muns => {
                        dlCidades.innerHTML = (muns || []).map(x => '<option value="' + esc(x.nome) + '">').join('');
                    }).catch(() => {});
                });
            }
        }

        if (selPpg && REDE) {
            fetch('/api/rede/' + encodeURIComponent(REDE) + '/tema_ppgs', { headers: headersAuth() })
                .then(r => (r.ok ? r.json() : []))
                .then(ppgs => {
                    const lista = Array.isArray(ppgs) ? ppgs : [];
                    const iesMembro = String(m.ies_origem || m.ies || '').trim().toUpperCase();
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
                    let html = '<option value="">' + esc(tr('Selecione o PPG…')) + '</option>';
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
                    return el ? (String(el.value || '').trim() || null) : null;
                };
                const lerCheck = (n) => {
                    const el = form.elements[n];
                    return !!(el && el.checked);
                };
                const payload = {
                    nome: form.elements.nome.value.trim(),
                    cargo: form.elements.cargo.value.trim() || null,
                    ppg: form.elements.ppg.value.trim() || null,
                    lattes: form.elements.lattes.value.trim() || null,
                    orcid: form.elements.orcid.value.trim() || null,
                };
                if (ehBeneficiario) {
                    const subirArquivo = async (inputEl) => {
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
                            throw new Error(upBody.detail || tr('Falha ao enviar documento.'));
                        }
                        return upBody.id;
                    };

                    try {
                        const banco = lerOpt('banco');
                        const agencia = lerOpt('agencia');
                        const conta = lerOpt('conta');
                        const tipoConta = lerOpt('tipo_conta_bancaria');
                        if ((banco || agencia || conta) && tipoConta !== 'conta_corrente_individual') {
                            throw new Error(tr('Selecione a confirmação de conta corrente individual no Brasil (Portaria 289/2018 Art. 60 §5º).'));
                        }
                        if (!lerCheck('aceite_domicilio_eletronico')) {
                            throw new Error(tr('É obrigatório aceitar o e-mail institucional como domicílio eletrônico oficial junto à CAPES.'));
                        }
                        if (!lerCheck('consentimento_lgpd')) {
                            throw new Error(tr('É obrigatório autorizar o tratamento dos dados cadastrais (LGPD).'));
                        }

                        const [cartaBrId, cartaExtId, procuracaoId] = await Promise.all([
                            subirArquivo(document.getElementById('md-carta-brasil')),
                            subirArquivo(document.getElementById('md-carta-exterior')),
                            subirArquivo(document.getElementById('md-procuracao')),
                        ]);
                        const hojeIso = new Date().toISOString().slice(0, 10);
                        const token = localStorage.getItem('cgt_token');
                        const hdrsJson = Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {});
                        for (const cfg of DOCS_PRE_POS_CHEGADA) {
                            const arqId = await subirArquivo(document.getElementById(cfg.id));
                            if (!arqId) continue;
                            const existente = docsExistentesPorTipo[cfg.tipo];
                            if (existente && existente.id) {
                                const rDoc = await fetch(`/api/${encodeURIComponent(REDE)}/documentos/${encodeURIComponent(existente.id)}`, {
                                    method: 'PUT',
                                    headers: hdrsJson,
                                    credentials: 'same-origin',
                                    body: JSON.stringify({ arquivo_id: arqId, status: 'enviado', data_envio: hojeIso }),
                                });
                                if (!rDoc.ok) throw new Error(tr('Falha ao atualizar documento %{doc}.', { doc: cfg.tipo }));
                            } else {
                                const rDoc = await fetch(`/api/${encodeURIComponent(REDE)}/documentos`, {
                                    method: 'POST',
                                    headers: hdrsJson,
                                    credentials: 'same-origin',
                                    body: JSON.stringify({
                                        ies: m.ies_origem || m.ies || bolsaPrincipal.instituicao_id || null,
                                        escopo: 'bolsa',
                                        vinculo_id: bolsaPrincipal.id ? String(bolsaPrincipal.id) : (ben.id ? String(ben.id) : null),
                                        bolsa_id: bolsaPrincipal.id || null,
                                        tipo: cfg.tipo,
                                        etapa: cfg.etapa,
                                        obrigatorio_para: bolsaPrincipal.modalidade || 'beneficiario',
                                        status: 'enviado',
                                        data_envio: hojeIso,
                                        arquivo_id: arqId,
                                    }),
                                });
                                if (!rDoc.ok) throw new Error(tr('Falha ao registrar documento %{doc}.', { doc: cfg.tipo }));
                            }
                        }
                        const nivelSel = lerOpt('nivel_curso');
                        if (nivelSel && bolsaPrincipal && bolsaPrincipal.id && nivelSel !== bolsaPrincipal.nivel_curso) {
                            await fetch(`/api/mobilidade/${encodeURIComponent(REDE)}/bolsas/${encodeURIComponent(bolsaPrincipal.id)}`, {
                                method: 'PUT',
                                headers: hdrsJson,
                                credentials: 'same-origin',
                                body: JSON.stringify({ nivel_curso: nivelSel }),
                            }).catch(() => {});
                        }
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
                            cep_brasil: lerOpt('cep_brasil'),
                            cidade_brasil: lerOpt('cidade_brasil'),
                            uf_brasil: lerOpt('uf_brasil'),
                            endereco_exterior: lerOpt('endereco_exterior'),
                            endereco_profissional: lerOpt('endereco_profissional'),
                            data_titulacao_doutorado: lerOpt('data_titulacao_doutorado'),
                            vinculo: lerOpt('vinculo'),
                            regime_vinculo: lerOpt('regime_vinculo'),
                            aposentado: lerCheck('aposentado'),
                            situacao_migratoria: lerOpt('situacao_migratoria'),
                            servidor_publico: lerCheck('servidor_publico'),
                            afastamento_dou_publicado: lerCheck('afastamento_dou_publicado'),
                            procurador_nome: lerOpt('procurador_nome'),
                            procurador_documento: lerOpt('procurador_documento'),
                            ...(procuracaoId ? { procuracao_arquivo_id: procuracaoId } : {}),
                            banco,
                            agencia,
                            conta,
                            tipo_conta_bancaria: tipoConta,
                            beneficiario_acoes_afirmativas: afVal === 'sim' ? true : (afVal === 'nao' ? false : null),
                            ...(cartaBrId ? { carta_anuencia_brasil_arquivo_id: cartaBrId } : {}),
                            ...(cartaExtId ? { carta_anuencia_exterior_arquivo_id: cartaExtId } : {}),
                            genero: lerOpt('genero'),
                            pcd: lerOpt('pcd'),
                            raca_cor: lerOpt('raca_cor'),
                            faixa_socioeconomica: lerOpt('faixa_socioeconomica'),
                            aceite_domicilio_eletronico: lerCheck('aceite_domicilio_eletronico'),
                            declaracao_nao_acumulacao: lerCheck('declaracao_nao_acumulacao'),
                            consentimento_lgpd: lerCheck('consentimento_lgpd'),
                        });
                    } catch (errUp) {
                        status.textContent = errUp && errUp.message ? errUp.message : tr('Erro ao validar ou enviar arquivo.');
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
                        const detalhe = Array.isArray(body.detail)
                            ? body.detail.map(e => String(e.msg || '').replace(/^Value error,\s*/i, '')).join(' | ')
                            : body.detail;
                        status.textContent = detalhe || tr('Não foi possível salvar seus dados.');
                        status.className = 'mb-status mb-erro';
                    } else {
                        const completo = body.dados && body.dados.perfil_completo;
                        status.textContent = completo
                            ? tr('Dados salvos e ficha cadastral concluída.')
                            : tr('Dados salvos. Verifique se restou algum campo específico pendente para sua modalidade.');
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
