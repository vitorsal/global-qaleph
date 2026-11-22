(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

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
    if (colecao === 'governanca') {
      return Object.assign({}, doc, {
        responsabilidades_comite_gestor: doc.responsabilidades_comite_gestor || doc.organograma_deliberativo || '',
        distribuicao_equitativa: doc.distribuicao_equitativa || doc.politica_distribuicao_recursos || '',
        estrategias: doc.estrategias || doc.diretrizes_inclusao_assimetrias || '',
        estrategias_comunicacao_divulgacao: doc.estrategias_comunicacao_divulgacao || doc.plano_comunicacao_difusao || '',
        gestao_riscos_estrategia: doc.gestao_riscos_estrategia || doc.gestao_riscos_mitigacao || '',
      });
    }
    if (colecao === 'governanca') {
      return Object.assign({}, doc, {
        responsabilidades_comite_gestor: doc.responsabilidades_comite_gestor || '',
        responsabilidades_comite_administrativo: doc.responsabilidades_comite_administrativo || '',
        responsabilidades_coordenadores_tema: doc.responsabilidades_coordenadores_tema || '',
        estrategias: doc.estrategias || '',
        controle_monitoramento: doc.controle_monitoramento || '',
        gestao_riscos_estrategia: doc.gestao_riscos_estrategia || '',
        estrategias_comunicacao_divulgacao: doc.estrategias_comunicacao_divulgacao || '',
        justificativa_composicao_rede: doc.justificativa_composicao_rede || '',
        distribuicao_equitativa: doc.distribuicao_equitativa || '',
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
        tema: doc.tema || doc.tema_nome || '',
        ies: doc.ies || doc.instituicao_id || '',
        tipo: doc.tipo || '',
        reduz_assimetrias: doc.reduz_assimetrias,
        data_inicio: doc.data_inicio || '',
        data_fim: doc.data_fim || '',
        prazo: doc.prazo || '',
        status: doc.status || '',
        responsavel: doc.responsavel || '',
        orcamento: doc.orcamento,
        progresso: doc.progresso,
        descricao: doc.descricao || '',
        justificativa_nao_execucao: doc.justificativa_nao_execucao || '',
        ods: arr(doc.ods).map(String),
        politicas: arr(doc.politicas).map(String),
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
      const arr = (v) => Array.isArray(v) ? v : (v == null || v === '' ? [] : [v]);
      return Object.assign({}, doc, {
        nome: doc.nome || doc.titulo || '',
        tema: doc.tema || '',
        plano_id: doc.plano_id || '',
        ies: doc.ies || doc.instituicao_id || '',
        data_inicio: doc.data_inicio || '',
        data_fim: doc.data_fim || '',
        descricao: doc.descricao || '',
        ppgs: arr(doc.ppgs),
        metas: Array.isArray(doc.metas) ? doc.metas : [],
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
      return Object.assign({}, doc, {
        identificador: doc.identificador || '',
        nome: doc.nome || '',
        categoria: doc.categoria != null ? String(doc.categoria).toLowerCase() : '',
        pais: doc.pais || '',
        ies: doc.ies || doc.instituicao_id || '',
        natureza_vinculo: doc.natureza_vinculo != null ? String(doc.natureza_vinculo).toLowerCase() : '',
        ppg: doc.ppg || '',
        instituicao_origem: doc.instituicao_origem || '',
        qtd_representada: doc.qtd_representada != null && doc.qtd_representada !== '' ? doc.qtd_representada : 1,
        inicio: doc.inicio || '',
        fim: doc.fim || '',
        observacao: doc.observacao || '',
      });
    }
    if (colecao === 'curriculo_internacional' && (variante || doc.registro) === 'acolhimento') {
      return Object.assign({}, doc, {
        titulo: doc.titulo || doc.nome || '',
        tipo: doc.tipo != null ? String(doc.tipo).toUpperCase() : '',
        ies: doc.ies || doc.instituicao_id || '',
        data_inicio: doc.data_inicio || '',
        data_fim: doc.data_fim || '',
        atendidos: doc.atendidos != null && doc.atendidos !== '' ? doc.atendidos : '',
        periodicidade: doc.periodicidade != null ? String(doc.periodicidade).toLowerCase() : '',
        equipe_responsavel: doc.equipe_responsavel || '',
        paises_representados: doc.paises_representados != null ? doc.paises_representados : '',
        descricao: doc.descricao || '',
      });
    }
    if (colecao === 'curriculo_internacional' && (variante || doc.registro) === 'evento') {
      const normModalidade = (v) => {
        if (!v) return '';
        const s = String(v).toLowerCase().trim();
        if (s.includes('presenc')) return 'presencial';
        if (s.includes('hibrid') || s.includes('híbrid')) return 'hibrido';
        if (s.includes('virt') || s.includes('coil') || s.includes('remot') || s.includes('online')) return 'virtual';
        return s;
      };
      const normBool = (v) => {
        if (v === true || v === 'true' || v === 'sim' || v === 'Sim' || v === 1 || v === '1') return 'sim';
        if (v === false || v === 'false' || v === 'nao' || v === 'não' || v === 'Não' || v === 0 || v === '0') return 'nao';
        return v || '';
      };
      return Object.assign({}, doc, {
        titulo: doc.titulo || doc.nome || '',
        tipo: doc.tipo != null ? String(doc.tipo).toLowerCase() : '',
        modalidade: normModalidade(doc.modalidade),
        ies: doc.ies || doc.instituicao_id || '',
        data_inicio: doc.data_inicio || '',
        data_fim: doc.data_fim || '',
        publico_estimado: doc.publico_estimado != null && doc.publico_estimado !== '' ? doc.publico_estimado : '',
        publico_internacional: doc.publico_internacional != null && doc.publico_internacional !== '' ? doc.publico_internacional : '',
        idiomas: doc.idiomas != null ? doc.idiomas : '',
        transmissao_online: normBool(doc.transmissao_online),
        parceiros: doc.parceiros != null ? doc.parceiros : '',
        local: doc.local || '',
        descricao: doc.descricao || '',
        paises_representados: doc.paises_representados != null ? doc.paises_representados : '',
        tema_vinculado: doc.tema_vinculado || doc.tema || '',
        seminario_anual_rede: normBool(doc.seminario_anual_rede),
        is_seminario_anual_rede: doc.is_seminario_anual_rede === true || doc.is_seminario_anual_rede === 'sim',
      });
    }
    if (colecao === 'curriculo_internacional' && (variante || doc.registro) === 'curso') {
      const normIdioma = (v) => {
        if (!v) return '';
        const s = String(v).toLowerCase().trim();
        if (s.includes('ingl')) return 'ingles';
        if (s.includes('espan')) return 'espanhol';
        if (s.includes('franc')) return 'frances';
        if (s.includes('alem')) return 'alemao';
        if (s.includes('ital')) return 'italiano';
        if (s.includes('portugu') || s === 'ple') return 'portugues';
        if (s.includes('libras')) return 'libras';
        return s;
      };
      const normStatus = (v) => {
        if (!v) return '';
        const s = String(v).toLowerCase().trim();
        if (s.includes('andamento') || s === 'ativo') return 'em_andamento';
        if (s.includes('conclu')) return 'concluido';
        if (s.includes('planej')) return 'planejado';
        return s;
      };
      const normBool = (v) => {
        if (v === true || v === 'true' || v === 'sim' || v === 'Sim' || v === 1 || v === '1') return 'sim';
        if (v === false || v === 'false' || v === 'nao' || v === 'não' || v === 'Não' || v === 0 || v === '0') return 'nao';
        return v || '';
      };
      return Object.assign({}, doc, {
        nome: doc.nome || doc.titulo || '',
        tipo: doc.tipo != null ? String(doc.tipo).toLowerCase() : '',
        idioma: normIdioma(doc.idioma),
        ies: doc.ies || doc.instituicao_id || '',
        parceiro: doc.parceiro || '',
        publico_alvo: doc.publico_alvo != null ? doc.publico_alvo : '',
        periodo: doc.periodo || '',
        status: normStatus(doc.status),
        vagas: doc.vagas != null && doc.vagas !== '' ? doc.vagas : '',
        inscritos: doc.inscritos != null && doc.inscritos !== '' ? doc.inscritos : (doc.discentes_matriculados != null && doc.discentes_matriculados !== '' ? doc.discentes_matriculados : ''),
        carga_horaria: doc.carga_horaria != null && doc.carga_horaria !== '' ? doc.carga_horaria : '',
        certificacao: normBool(doc.certificacao),
        compartilhado_rede: normBool(doc.compartilhado_rede),
        descricao: doc.descricao || doc.ementa_resumo || '',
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
      const pubAlvoBruto = doc.publico_alvo || '';
      return Object.assign({}, doc, {
        numero: doc.numero || '',
        titulo: doc.titulo || '',
        ies_emissora: doc.ies_emissora || doc.ies || doc.instituicao_id || '',
        tipo_fluxo: doc.tipo_fluxo != null ? String(doc.tipo_fluxo).toUpperCase() : '',
        publico_alvo: mapaModalidadeEdital[pubAlvoBruto] || pubAlvoBruto,
        vagas: doc.vagas != null && doc.vagas !== '' ? doc.vagas : '',
        data_publicacao: doc.data_publicacao || '',
        data_resultado: doc.data_resultado || '',
        link: doc.link || '',
      });
    }
    if (colecao === 'afastamentos') {
      return Object.assign({}, doc, {
        beneficiario: doc.beneficiario || '',
        ies: doc.ies || doc.instituicao_id || '',
        vinculo_tipo: doc.vinculo_tipo || '',
        modalidade: doc.modalidade || '',
        destino: doc.destino || '',
        autorizacao_capes: doc.autorizacao_capes || '',
        data_inicio: doc.data_inicio || '',
        data_fim: doc.data_fim || '',
        motivo: doc.motivo || '',
        data_solicitacao: doc.data_solicitacao || '',
      });
    }
    if (colecao === 'producao_cientifica') {
      const mapaTipoProducao = {
        artigo: 'Artigo em periódico indexado',
        capitulo: 'Capítulo de livro',
        livro: 'Livro publicado',
        trabalho_evento: 'Trabalho completo em anais de evento',
        patente: 'Patente / Registro de propriedade intelectual',
        software: 'Software / Produto tecnológico',
        tecnica: 'Software / Produto tecnológico',
        outro: 'Outro',
      };
      const tipoBruto = String(doc.tipo || doc.tipo_producao || '').trim();
      const tipoNorm = mapaTipoProducao[tipoBruto.toLowerCase()] || tipoBruto || 'Artigo em periódico indexado';
      const temaVal = doc.tema_rede != null && doc.tema_rede !== ''
        ? String(doc.tema_rede)
        : (doc.tema_id != null && doc.tema_id !== '' ? String(doc.tema_id) : (doc.tema != null && doc.tema !== '' ? String(doc.tema) : ''));
      const destaqueVal = doc.destaque_impacto_sociedade != null && doc.destaque_impacto_sociedade !== ''
        ? String(doc.destaque_impacto_sociedade)
        : (doc.is_destaque_impacto === true ? 'Sim' : (doc.is_destaque_impacto === false ? 'Não' : ''));
      return Object.assign({}, doc, {
        ies: doc.ies || doc.instituicao_id || '',
        tema_rede: temaVal,
        tipo: tipoNorm,
        titulo: doc.titulo || '',
        ano: doc.ano != null && doc.ano !== '' ? String(doc.ano) : '',
        veiculo: doc.veiculo || doc.fonte || doc.periodico || '',
        issn_isbn: doc.issn_isbn || doc.issn || doc.isbn || '',
        doi: doc.doi || doc.url || '',
        coautores_estrangeiros: doc.coautores_estrangeiros || doc.coautores_internacionais || doc.autores_internacionais || doc.coautores || '',
        destaque_impacto_sociedade: destaqueVal,
        fomentadoras: doc.fomentadoras || doc.agencias_fomentadoras || '',
      });
    }
    if (colecao === 'setor_nao_academico') {
      return Object.assign({}, doc, {
        instituicao_id: doc.instituicao_id || doc.ies || '',
        tema_id: doc.tema_id || doc.tema || '',
        nome_entidade: doc.nome_entidade || doc.nome_parceiro || doc.nome_organizacao || '',
        tipo_entidade: doc.tipo_entidade != null ? String(doc.tipo_entidade).toUpperCase() : (doc.tipo_parceiro != null ? String(doc.tipo_parceiro).toUpperCase() : ''),
        data_inicio: doc.data_inicio || doc.inicio || '',
        data_fim: doc.data_fim || doc.fim || '',
        justificativa: doc.justificativa || doc.descricao || doc.objeto || '',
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
          fixos: Object.assign({}, cad.fixos || {}, (bloco.cadastro && bloco.cadastro.fixos) || {}, colecao === 'producao_cientifica' ? { coautoria_internacional: true } : {}),
          exclusivo: Boolean(cad.exclusivo || (bloco.cadastro && bloco.cadastro.exclusivo) || colecao === 'convenios' || colecao === 'projetos_cooperacao' || colecao === 'redes_internacionais' || colecao === 'visibilidade_internacional' || colecao === 'bancas_internacionais' || colecao === 'plano_acao_pei' || colecao === 'governanca_ies' || colecao === 'governanca' || colecao === 'riscos' || colecao === 'comunicacao' || colecao === 'comunicacao_ppgs' || colecao === 'presencas_internacionais' || colecao === 'temas' || colecao === 'projetos' || colecao === 'planos' || (colecao === 'curriculo_internacional' && (variante === 'disciplina' || variante === 'curso' || variante === 'evento' || variante === 'acolhimento')) || colecao === 'diagnostico_mobilidade' || colecao === 'editais_internos' || colecao === 'afastamentos' || colecao === 'producao_cientifica' || colecao === 'setor_nao_academico'),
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
      convenios: 'Acordo / Convênio',
      projetos_cooperacao: 'Projeto de Cooperação Internacional',
      redes_internacionais: 'Rede ou Consórcio Internacional',
      visibilidade_internacional: 'Evento no Exterior / Marco de Visibilidade',
      bancas_internacionais: 'Banca com Participação Internacional',
      plano_acao_pei: 'Plano Estratégico de Internacionalização (PEI / PDI)',
      governanca_ies: 'Infraestrutura Institucional da IES',
      governanca: 'Plano de Governança da Rede',
      mobilidade: 'Mobilidade Acadêmica',
      diagnostico_mobilidade: 'Linha de Base de Mobilidade (2017–2024)',
      editais_internos: 'Chamada Interna de Mobilidade',
      afastamentos: 'Afastamento / Concessão',
      curriculo: 'Ação Curricular Internacional',
      curriculo_internacional: variante === 'disciplina' ? 'Disciplina em Língua Estrangeira' : (variante === 'curso' ? 'Curso / Atividade Formativa' : (variante === 'evento' ? 'Evento' : variante === 'acolhimento' ? 'Ação de Acolhimento' : 'Ação Curricular Internacional')),
      producao: 'Produção Intelectual',
      producao_cientifica: 'Produção Intelectual em Colaboração Internacional',
      setor_nao_academico: 'Parceria / Acordo Intersetorial',
      beneficiarios: 'Beneficiário',
      riscos: 'Risco Institucional',
      comunicacao: 'Ação de Comunicação e Divulgação',
      comunicacao_ppgs: 'Página do Programa de Pós-Graduação em Língua Estrangeira',
      presencas_internacionais: 'Estrangeiro Presente',
      temas: 'Tema Estratégico',
      projetos: 'Projeto',
      planos: 'Ação do Plano',
      plano_acao: 'Meta do Plano de Ação',
      relatorios: 'Relatório / Instrumento',
      pedidos: 'Solicitação de Custeio (Missões e Manutenção)',
      bolsas: 'Indicação de Bolsa (Brasil / Exterior)',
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
      fixos: Object.assign({}, (bloco && bloco.filtro) ? { [bloco.filtro.campo]: bloco.filtro.valor } : (colecao === 'curriculo_internacional' && variante ? { registro: variante } : {}), colecao === 'producao_cientifica' ? { coautoria_internacional: true } : {}),
      exclusivo: colecao === 'convenios' || colecao === 'projetos_cooperacao' || colecao === 'redes_internacionais' || colecao === 'visibilidade_internacional' || colecao === 'bancas_internacionais' || colecao === 'plano_acao_pei' || colecao === 'governanca_ies' || colecao === 'governanca' || colecao === 'riscos' || colecao === 'comunicacao' || colecao === 'comunicacao_ppgs' || colecao === 'presencas_internacionais' || colecao === 'temas' || colecao === 'projetos' || colecao === 'planos' || (colecao === 'curriculo_internacional' && (variante === 'disciplina' || variante === 'curso' || variante === 'evento' || variante === 'acolhimento')) || colecao === 'diagnostico_mobilidade' || colecao === 'editais_internos' || colecao === 'afastamentos' || colecao === 'producao_cientifica' || colecao === 'setor_nao_academico',
      derivar: derivarPadrao,
      ajuda: bloco && bloco.cadastroAjuda,
      gravar: bloco && bloco.gravar,
    };
  }

  async function carregarRegistro(rede, colecao, id, variante) {
    const token = localStorage.getItem('cgt_token');
    const resolver = window.CGT_FORM && typeof window.CGT_FORM.resolverEndpointRelacional === 'function'
      ? window.CGT_FORM.resolverEndpointRelacional
      : null;
    const cfgResolver = variante ? { variante: variante, fixos: { registro: variante } } : null;
    const base = resolver
      ? resolver(colecao, rede, null, cfgResolver)
      : ('/api/' + encodeURIComponent(rede) + '/' + encodeURIComponent(colecao));
    const url = colecao === 'governanca' ? base : (base + '/' + encodeURIComponent(id));
    const res = await fetch(url, {
      method: 'GET',
      headers: token ? { 'Authorization': 'Bearer ' + token } : {}
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || err.error || ('Não foi possível carregar o registro (HTTP ' + res.status + ').'));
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

  function formatarDataHoje() {
    try {
      return new Date().toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    } catch (_) {
      return new Date().toISOString().slice(0, 10);
    }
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
        + '  <span>Voltar</span>'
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
        + esc(opcoes.entidadeTexto || 'Documento')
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
        + '  <span>Imprimir / Salvar PDF</span>'
        + '</button>';

      const btnImprimir = wrapRight.querySelector('#a4-btn-imprimir');
      if (btnImprimir) {
        btnImprimir.addEventListener('click', () => {
          window.print();
        });
      }
    }
  }


  // Orçamento da rede: rateio por exercício e rubrica (orcamento-painel.js).
  async function iniciarOrcamento(host, rede, params, retorno) {
    const editar = (params.get('modo') || '').toLowerCase() === 'edicao';
    const titulo = editar ? 'Editar orçamento' : 'Cadastrar orçamento';
    const voltar = () => navegarDeVolta(retorno, rede, null);
    montarBarraNoCabecalho({ dimensaoTexto: '', entidadeTexto: titulo, aoVoltar: voltar });
    document.title = titulo + ' · CAPES Global';
    const carregar = (c) => window.CGT.carregar(c).catch(() => []);
    const [orcamento, temas, termos, redeCfg] = await Promise.all([
      carregar('orcamento'), carregar('temas'), carregar('termos'),
      (window.CGT.configRede ? window.CGT.configRede({ estrito: false }).catch(() => null) : Promise.resolve(null)),
    ]);
    if (!host) return;
    host.innerHTML = '';
    window.CGT_ORC_PAINEL.montar(host, {
      modo: editar ? 'edicao' : 'novo',
      envIdx: params.get('env') || 0,
      linhaIdx: params.get('linha'),
      dados: { orcamento: orcamento || [], temas: temas || [], termos: termos || [] },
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
      entidadeTexto: 'Carregando…',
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
        entidadeTexto: 'Coleção não informada',
        aoVoltar: () => navegarDeVolta(retorno, rede, null)
      });
      if (host) {
        host.innerHTML = ''
          + '<div class="a4-state-box a4-state-error" role="alert">'
          + '  <i class="fi fi-rr-exclamation" aria-hidden="true"></i>'
          + '  <p>O parâmetro <code>colecao</code> não foi informado na URL.</p>'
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
        { nome: 'nome', label: 'Nome do tema', obrigatorio: true, frente: true, colSpan: 8, secao: 'Seção 1 — Dados do Tema' },
        { nome: 'coordenador', label: 'Coordenador', frente: true, colSpan: 4 },
        { nome: 'ies_participantes', label: 'IES participantes', tipo: 'checklist', listaVertical: true, filtroPlaceholder: 'Filtrar IES...', itens: [], frente: true, colSpan: 12, largo: true },
        { nome: 'objetivos', label: 'Objetivo do tema', tipo: 'area', rows: 3, largo: true, frente: true, colSpan: 12 },
        { nome: 'justificativa', label: 'Justificativa', tipo: 'area', rows: 3, largo: true, frente: true, colSpan: 12 },
        { nome: 'ods', label: 'ODS Vinculados', tipo: 'checklist', numerico: true, listaVertical: true, filtroPlaceholder: 'Filtrar ODS...', largo: true, frente: true, colSpan: 12,
          secao: 'Seção 2 — Alinhamento Estratégico', secaoHr: true,
          itens: listaOds.map(o => ({ valor: String(o.num), label: 'ODS ' + o.num + ' — ' + o.nome })) },
        { nome: 'politicas', label: 'Políticas Nacionais (Anexo IV)', tipo: 'checklist', listaVertical: true, filtroPlaceholder: 'Filtrar política nacional...', largo: true, frente: true, colSpan: 12,
          itens: listaPol.map(pp => ({ valor: pp.sigla, label: pp.nome ? pp.nome + ' (' + pp.sigla + ')' : pp.sigla })) },
      ];
      meta.principais = meta.campos.map(c => c.nome);
      meta.exclusivo = true;
    }

    const temaCtx = (params.get('tema') || '').trim();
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
        if (c.nome === 'tema') {
          if (temaCtx) {
            meta.fixos = Object.assign({}, meta.fixos, { tema: temaCtx });
            return;
          }
          c.opcoes = temasPl.map(t => ({
            valor: t.nome,
            label: (t.numero != null && t.numero !== '' ? 'Tema ' + t.numero + ': ' : '') + (t.nome || t.titulo || ''),
          }));
        } else if (!id && (c.nome === 'data_inicio' || c.nome === 'data_fim')) {
          c.colSpan = 6;
        } else if (c.nome === 'titulo' && temaCtx && idx > 0) {
          c.secao = 'Seção 1 — Dados da Ação';
        } else if (c.nome === 'ods') {
          c.itens = listaOdsPl.map(o => ({
            valor: String(o.num),
            label: 'ODS ' + o.num + ' — ' + o.nome,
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

    if (colecao === 'projetos') {
      let temasProj = [];
      let planosProj = [];
      try {
        if (window.CGT && typeof window.CGT.carregar === 'function') {
          temasProj = (await window.CGT.carregar('temas')) || [];
          planosProj = (await window.CGT.carregar('planos')) || [];
        }
      } catch (_) {}
      const planosFiltrados = temaCtx ? planosProj.filter(pl => pl.tema === temaCtx) : planosProj;
      const opcoesPlanos = planosFiltrados
        .slice().sort((a, b) => Number(a.numero || 0) - Number(b.numero || 0))
        .map(pl => ({ valor: pl.id, label: (pl.numero ? pl.numero + '. ' : '') + (pl.titulo || pl.id) + (temaCtx ? '' : ' (' + (pl.tema || '') + ')') }));
      const campos = [];
      if (!temaCtx) {
        campos.push({ nome: 'tema', label: 'Tema Estratégico', tipo: 'select', obrigatorio: true, frente: true, colSpan: 12,
          secao: 'Seção 1 — Dados do Projeto', placeholder: 'Selecione o tema…',
          opcoes: temasProj.map(t => ({
            valor: t.nome,
            label: (t.numero != null && t.numero !== '' ? 'Tema ' + t.numero + ': ' : '') + (t.nome || t.titulo || ''),
          })) });
      } else {
        meta.fixos = Object.assign({}, meta.fixos, { tema: temaCtx });
      }
      campos.push({ nome: 'nome', label: 'Nome do projeto', obrigatorio: true, frente: true, colSpan: 12, largo: true,
        secao: temaCtx ? 'Seção 1 — Dados do Projeto' : undefined });
      if (opcoesPlanos.length) {
        campos.push({ nome: 'plano_id', label: 'Ação Vinculada', tipo: 'select', frente: true, colSpan: 12, largo: true,
          opcoes: opcoesPlanos, dica: 'Qual ação este projeto executa' });
      }
      campos.push(
        { nome: 'ies', label: 'IES Executora', tipo: 'select', placeholder: 'Selecione a IES…', frente: true, colSpan: 4 },
        { nome: 'data_inicio', label: 'Início', tipo: 'data', frente: true, colSpan: 4 },
        { nome: 'data_fim', label: 'Término Previsto', tipo: 'data', frente: true, colSpan: 4 },
        { nome: 'descricao', label: 'Descrição', tipo: 'area', rows: 3, largo: true, frente: true, colSpan: 12 },
        { nome: 'ppgs', label: 'PPGs Vinculados', tipo: 'lista', frente: true, colSpan: 12, largo: true,
          placeholder: 'Separe por vírgula', dica: 'Programas de pós-graduação participantes' },
        { nome: 'metas', label: 'Metas Quantitativas', tipo: 'linhas', layoutCartao: true, itemTitulo: 'Meta',
          secao: 'Seção 2 — Metas Quantitativas', secaoHr: true,
          largo: true, frente: true, colSpan: 12,
          rotuloMais: 'Adicionar Meta',
          colunas: [
            { nome: 'nome', label: 'Indicador', peso: 1, identifica: true, linha1: true, placeholder: 'Nome do indicador ou meta' },
            { nome: 'unidade', label: 'Unidade', peso: 1, minWidth: '90px' },
            { nome: 'meta_2ano', label: 'Meta 2º Ano', tipo: 'numero', peso: 1, minWidth: '90px' },
            { nome: 'meta_5ano', label: 'Meta 5º Ano', tipo: 'numero', peso: 1, minWidth: '90px' },
          ] }
      );
      meta.campos = campos;
      meta.principais = campos.map(c => c.nome);
      meta.exclusivo = true;
    }

    const acaoLabel = modo === 'visualizar'
      ? 'Visualizar '
      : (id ? 'Editar ' : (colecao === 'afastamentos' ? 'Registrar ' : 'Cadastrar '));
    const tituloLimpo = String(meta.tituloBase || colecao)
      .replace(/^(novo|nova|cadastrar|registrar|editar)\s+/i, '');
    const tituloDocumento = acaoLabel + tituloLimpo;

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
            + '  <p>O módulo de Solicitação de Custeio não foi carregado.</p>'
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
              + '  <p>' + esc(err && err.message ? err.message : 'Erro ao carregar pedido.') + '</p>'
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

    if (colecao === 'bolsas') {
      if (!window.CGT_BOLSA || typeof window.CGT_BOLSA.abrir !== 'function') {
        if (host) {
          host.innerHTML = ''
            + '<div class="a4-state-box a4-state-error" role="alert">'
            + '  <i class="fi fi-rr-exclamation" aria-hidden="true"></i>'
            + '  <p>O módulo de Indicação de Bolsa não foi carregado.</p>'
            + '</div>';
        }
        return;
      }
      await window.CGT_BOLSA.abrir({
        host: host,
        sessao: sessao,
        rede: rede,
        aoSalvar: () => navegarDeVolta(retorno, rede, meta.dimensao),
        aoCancelar: () => navegarDeVolta(retorno, rede, meta.dimensao),
      });
      return;
    }

    if (!meta.campos || !meta.campos.length) {
      if (host) {
        host.innerHTML = ''
          + '<div class="a4-state-box a4-state-error" role="alert">'
          + '  <i class="fi fi-rr-exclamation" aria-hidden="true"></i>'
          + '  <p>Nenhum metadado de formulário encontrado para a coleção <code>' + esc(colecao) + '</code>.</p>'
          + '</div>';
      }
      return;
    }

    let idResolvido = id;
    let valores = colecao === 'producao_cientifica' ? { ano: '', tipo: 'Artigo em periódico indexado' } : undefined;
    if (idResolvido) {
      try {
        const docBruto = await carregarRegistro(rede, colecao, idResolvido, variante);
        valores = normalizarValoresColecao(colecao, docBruto, variante);
      } catch (err) {
        if (host) {
          host.innerHTML = ''
            + '<div class="a4-state-box a4-state-error" role="alert">'
            + '  <i class="fi fi-rr-exclamation" aria-hidden="true"></i>'
            + '  <p>' + esc(err && err.message ? err.message : 'Erro ao carregar os dados do registro.') + '</p>'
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

    if (colecao === 'projetos' && !idResolvido) {
      valores = {
        metas: [
          { nome: 'Bolsas SWE / Doutorado Sanduíche', unidade: 'bolsas', meta_2ano: 0, meta_5ano: 0 },
          { nome: 'Publicações Internacionais', unidade: 'artigos', meta_2ano: 0, meta_5ano: 0 },
          { nome: 'Missões Técnicas', unidade: 'missões', meta_2ano: 0, meta_5ano: 0 },
          { nome: 'Patentes', unidade: 'patentes', meta_2ano: 0, meta_5ano: 0 },
        ],
      };
    }

    // Opções de tema_id/tema_rede: o próprio form-cadastro.js preenche via
    // obterTemasDaRede() quando o campo chega sem opções (usa o nome do tema,
    // que é a chave real; temas do GAIA não têm "numero" nem "id" confiáveis,
    // e o bloco antigo aqui gravava "undefined" como valor do select).

    if (!idResolvido && colecao === 'presencas_internacionais') {
      if (!valores || valores.qtd_representada == null || valores.qtd_representada === '') {
        valores = Object.assign({}, valores || {}, { qtd_representada: 1 });
      }
    }

    if (!idResolvido && colecao === 'curriculo_internacional' && variante === 'curso' && sessao) {
      const iesSessao = sessao.ies || sessao.instituicao_id || sessao.instituicao || '';
      if (iesSessao && (!valores || !valores.ies)) {
        valores = Object.assign({}, valores || {}, { ies: iesSessao });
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
      planejado: 'Planejado',
      em_planejamento: 'Em planejamento',
      em_andamento: 'Em andamento',
      em_execucao: 'Em execução',
      concluido: 'Concluído',
      cancelado: 'Cancelado'
    };
    const TIPO_MAP = {
      pesquisa: 'Pesquisa',
      projeto_pesquisa: 'Projeto de Pesquisa',
      ensino: 'Ensino',
      extensao: 'Extensão',
      missao_tecnica: 'Missão Técnica',
      workshop: 'Workshop / Evento',
      processo_seletivo: 'Processo Seletivo',
      publicacao: 'Publicação',
      edital_interno: 'Edital Interno',
      outro: 'Outro'
    };

    const ehPlano = colecao === 'planos';
    const tituloDoc = ehPlano
      ? ((d.numero != null ? d.numero + '. ' : '') + (d.titulo || 'Ação do Plano de Ação'))
      : (d.nome || d.titulo || 'Projeto de Pesquisa');
    const temaTexto = d.tema || '';
    const statusTexto = STATUS_MAP[d.status] || d.status || (ehPlano ? 'Em planejamento' : '—');
    const tipoTexto = TIPO_MAP[d.tipo] || d.tipo || '—';

    let listaOds = [];
    let listaPol = [];
    if (ehPlano && window.CGT_LISTAS) {
      try {
        listaOds = (await window.CGT_LISTAS.ods()) || [];
        listaPol = (await window.CGT_LISTAS.politicas()) || [];
      } catch (_) {}
    }
    const odsMap = Object.fromEntries(listaOds.map(o => [String(o.num), `ODS ${o.num} — ${o.nome}`]));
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
        <div class="a4-section-header">Seção 1 — Dados da Ação</div>
        <div class="a4-view-grid">
          ${campoKV('IES Responsável', d.ies || '—')}
          ${campoKV('Tipo de Ação', tipoTexto)}
          ${campoKV('Redução de Assimetrias', d.reduz_assimetrias ? 'Sim' : 'Não')}
          ${campoKV('Início', fmtData(d.data_inicio))}
          ${campoKV('Término Previsto', fmtData(d.data_fim))}
          ${campoKV('Prazo', fmtData(d.prazo))}
          ${campoKV('Situação', statusTexto)}
          ${campoKV('Responsável', d.responsavel || '—')}
          ${campoKV('Orçamento Previsto', fmtMoeda(d.orcamento))}
          ${campoKV('Progresso', progressoStr)}
        </div>
        <div class="a4-view-text-block">
          <span class="a4-view-label">Descrição da Ação</span>
          <p class="a4-view-paragraph">${d.descricao ? esc(d.descricao) : 'Nenhuma descrição cadastrada.'}</p>
        </div>
        ${d.justificativa_nao_execucao ? `
        <div class="a4-view-text-block a4-view-text-block--warn">
          <span class="a4-view-label">Justificativa de Não Execução</span>
          <p class="a4-view-paragraph">${esc(d.justificativa_nao_execucao)}</p>
        </div>` : ''}`;

      const odsArr = Array.isArray(d.ods) ? d.ods : [];
      const polArr = Array.isArray(d.politicas) ? d.politicas : [];
      sec2Html = `
        <hr class="fc-secao-hr">
        <div class="a4-section-header">Seção 2 — Alinhamento Estratégico</div>
        <div class="a4-view-text-block">
          <span class="a4-view-label">ODS Vinculados (${odsArr.length})</span>
          ${odsArr.length
            ? `<ul class="a4-view-list">${odsArr.map(v => `<li>${esc(odsMap[String(v)] || ('ODS ' + v))}</li>`).join('')}</ul>`
            : '<p class="a4-view-empty">Nenhum ODS vinculado.</p>'}
        </div>
        <div class="a4-view-text-block">
          <span class="a4-view-label">Políticas Nacionais (Anexo IV) (${polArr.length})</span>
          ${polArr.length
            ? `<ul class="a4-view-list">${polArr.map(v => `<li>${esc(polMap[String(v)] || v)}</li>`).join('')}</ul>`
            : '<p class="a4-view-empty">Nenhuma política nacional vinculada.</p>'}
        </div>`;

      const indArr = (Array.isArray(d.indicadores) && d.indicadores.length) ? d.indicadores
        : (Array.isArray(d.indicadores_metas) ? d.indicadores_metas : []).map(i => ({
            nome: i.titulo || i.nome, natureza: /quali/i.test(String(i.tipo || '')) ? 'qualitativo' : 'quantitativo',
            unidade: i.unidade, situacao_atual: i.situacao_atual, meta_2_ano: i.meta_2_ano, meta_5_ano: i.meta_final,
          }));
      sec3Html = `
        <hr class="fc-secao-hr">
        <div class="a4-section-header">Seção 3 — Indicadores &amp; Metas (${indArr.length})</div>
        ${indArr.length ? `
          <div class="a4-view-table-wrap">
            <table class="a4-view-table">
              <thead>
                <tr>
                  <th>Indicador</th>
                  <th>Natureza</th>
                  <th>Unidade</th>
                  <th>Situação Atual</th>
                  <th>Meta 2º Ano</th>
                  <th>Meta Final</th>
                </tr>
              </thead>
              <tbody>
                ${indArr.map(ind => `
                  <tr>
                    <td>${esc(ind.nome || ind.indicador || '—')}</td>
                    <td>${esc(ind.natureza === 'qualitativo' ? 'Qualitativo' : 'Quantitativo')}</td>
                    <td>${esc(ind.unidade || '—')}</td>
                    <td>${esc(ind.situacao_atual != null && ind.situacao_atual !== '' ? ind.situacao_atual : '—')}</td>
                    <td>${esc([ind.meta_2_ano, ind.meta_2ano, ind.meta_intermediaria].find(v => v != null && v !== '') ?? '—')}</td>
                    <td>${esc([ind.meta_5_ano, ind.meta_5ano, ind.meta_final].find(v => v != null && v !== '') ?? '—')}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>` : '<p class="a4-view-empty">Nenhum indicador cadastrado.</p>'}`;
    } else {
      const metasArr = Array.isArray(d.metas) ? d.metas : [];
      sec1Html = `
        <div class="a4-section-header">Seção 1 — Dados do Projeto</div>
        <div class="a4-view-grid">
          ${campoKV('IES Executora', d.ies || '—')}
          ${campoKV('Coordenador', d.coordenador || '—')}
          ${campoKV('Início', fmtData(d.inicio || d.data_inicio))}
          ${campoKV('Término Previsto', fmtData(d.fim || d.data_fim))}
          ${campoKV('Situação', statusTexto)}
          ${campoKV('PPGs Vinculados', d.ppg || d.ppgs || '—')}
        </div>
        <div class="a4-view-text-block">
          <span class="a4-view-label">Descrição</span>
          <p class="a4-view-paragraph">${d.descricao ? esc(d.descricao) : 'Nenhuma descrição cadastrada.'}</p>
        </div>`;

      sec2Html = `
        <hr class="fc-secao-hr">
        <div class="a4-section-header">Seção 2 — Metas Quantitativas (${metasArr.length})</div>
        ${metasArr.length ? `
          <div class="a4-view-table-wrap">
            <table class="a4-view-table">
              <thead>
                <tr>
                  <th>Indicador</th>
                  <th>Unidade</th>
                  <th>Meta 2º Ano</th>
                  <th>Meta 5º Ano</th>
                </tr>
              </thead>
              <tbody>
                ${metasArr.map(m => `
                  <tr>
                    <td>${esc(m.nome || '—')}</td>
                    <td>${esc(m.unidade || '—')}</td>
                    <td>${esc(m.meta_2ano != null ? m.meta_2ano : (m.valor != null ? m.valor : '—'))}</td>
                    <td>${esc(m.meta_5ano != null ? m.meta_5ano : (m.meta != null ? m.meta : '—'))}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>` : '<p class="a4-view-empty">Nenhuma meta cadastrada.</p>'}`;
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
          <span class="a4-doc-badge">${ehPlano ? 'Ação do Plano de Ação' : 'Projeto de Pesquisa'}</span>
          <h1 class="a4-doc-title">${esc(tituloDoc)}</h1>
          ${temaTexto ? `<p class="a4-doc-subtitle">Tema Estratégico: ${esc(temaTexto)}</p>` : ''}
        </div>
        <div class="a4-doc-meta">
          <div class="a4-doc-meta-row">
            <span class="a4-doc-meta-label">Situação</span>
            <span class="a4-doc-meta-val">${esc(statusTexto)}</span>
          </div>
          <div class="a4-doc-meta-row">
            <span class="a4-doc-meta-label">IES</span>
            <span class="a4-doc-meta-val">${esc(d.ies || '—')}</span>
          </div>
          ${ehPlano ? `
          <div class="a4-doc-meta-row">
            <span class="a4-doc-meta-label">Progresso</span>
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
        <button type="button" class="mb-btn mb-btn-secundario" id="a4-view-voltar">Voltar</button>
        ${podeEditar ? `<a class="mb-btn mb-btn-primario" href="${esc(editUrl)}">Editar</a>` : ''}
      </div>
    `;

    document.getElementById('a4-view-voltar')?.addEventListener('click', () => {
      navegarDeVolta(retorno, rede, dimensao);
    });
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
          : (colecao === 'convenios' && window.CGT_CONVENIOS_A4)
            // Região/BRICS (convenioCooperacao) + início, cotutela e PPG (convenios-a4.js).
            ? async (d) => Object.assign({}, meta.derivar ? (await meta.derivar(d)) || {} : {}, window.CGT_CONVENIOS_A4.derivar(d))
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

    // Acordo de cooperação: famílias, início por data ou ano, cotutela e PPG (convenios-a4.js).
    if (colecao === 'convenios' && window.CGT_CONVENIOS_A4) {
      window.CGT_CONVENIOS_A4.ajustar(host, { id: idResolvido || '', valores: valores || null });
    }

    // Ação de comunicação: famílias, idioma e CAPES segmentados, link ou PDF (comunicacao-a4.js).
    if (colecao === 'comunicacao' && window.CGT_COMUNICACAO_A4) {
      window.CGT_COMUNICACAO_A4.ajustar(host, {
        id: idResolvido || '',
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
