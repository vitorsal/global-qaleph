(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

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
          exclusivo: Boolean(cad.exclusivo || (bloco.cadastro && bloco.cadastro.exclusivo) || colecao === 'convenios' || colecao === 'projetos_cooperacao' || colecao === 'redes_internacionais' || colecao === 'visibilidade_internacional' || colecao === 'bancas_internacionais' || colecao === 'plano_acao_pei' || colecao === 'governanca_ies' || colecao === 'governanca' || colecao === 'riscos' || colecao === 'comunicacao' || colecao === 'comunicacao_ppgs' || colecao === 'presencas_internacionais' || colecao === 'temas' || colecao === 'projetos' || colecao === 'planos' || (colecao === 'curriculo_internacional' && (variante === 'disciplina' || variante === 'curso' || variante === 'evento' || variante === 'acolhimento')) || colecao === 'diagnostico_mobilidade' || colecao === 'editais_internos' || colecao === 'afastamentos' || colecao === 'producao_cientifica' || colecao === 'setor_nao_academico' || colecao === 'producoes_impacto_sociedade' || colecao === 'producoes_impacto'),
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
      riscos: tr('Risco Institucional'),
      comunicacao: tr('Ação de Comunicação e Divulgação'),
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
      exclusivo: colecao === 'convenios' || colecao === 'projetos_cooperacao' || colecao === 'redes_internacionais' || colecao === 'visibilidade_internacional' || colecao === 'bancas_internacionais' || colecao === 'plano_acao_pei' || colecao === 'governanca_ies' || colecao === 'governanca' || colecao === 'riscos' || colecao === 'comunicacao' || colecao === 'comunicacao_ppgs' || colecao === 'presencas_internacionais' || colecao === 'temas' || colecao === 'projetos' || colecao === 'planos' || (colecao === 'curriculo_internacional' && (variante === 'disciplina' || variante === 'curso' || variante === 'evento' || variante === 'acolhimento')) || colecao === 'diagnostico_mobilidade' || colecao === 'editais_internos' || colecao === 'afastamentos' || colecao === 'producao_cientifica' || colecao === 'setor_nao_academico' || colecao === 'producoes_impacto_sociedade' || colecao === 'producoes_impacto',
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


  // Orçamento da rede: rateio por exercício e rubrica (orcamento-painel.js).
  async function iniciarOrcamento(host, rede, params, retorno) {
    const editar = (params.get('modo') || '').toLowerCase() === 'edicao';
    const titulo = editar ? tr('Editar orçamento') : tr('Cadastrar orçamento');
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
        if (c.nome === 'tema_nome' || c.nome === 'tema') {
          if (temaCtx) {
            meta.fixos = Object.assign({}, meta.fixos, { tema_nome: temaCtx, tema: temaCtx });
            return;
          }
          c.opcoes = temasPl.map(t => ({
            valor: t.nome,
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

    if (colecao === 'bolsas') {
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
    if (idResolvido) {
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
        ${podeEditar ? `<a class="mb-btn mb-btn-primario" href="${esc(editUrl)}">${esc(tr('Editar'))}</a>` : ''}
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
            // Duração por modalidade, país por fluxo e ano 2026-2030 (afastamento-a4.js).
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
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
