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

  function normalizarValoresColecao(colecao, doc) {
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
      return Object.assign({}, doc, {
        ies: doc.ies || doc.instituicao_id || '',
        ano: doc.ano != null && doc.ano !== '' ? doc.ano : '',
        pei_publicado: doc.pei_publicado != null ? String(doc.pei_publicado).toLowerCase() : '',
        unidade_ri: doc.unidade_ri != null ? String(doc.unidade_ri).toLowerCase() : '',
        centro_linguistico: doc.centro_linguistico != null ? String(doc.centro_linguistico).toLowerCase() : '',
        recursos: Array.isArray(doc.recursos) ? doc.recursos : (doc.recursos ? [doc.recursos] : []),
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
      return Object.assign({}, doc, {
        titulo: doc.titulo || doc.descricao || '',
        categoria: doc.categoria || '',
        probabilidade: doc.probabilidade != null ? String(doc.probabilidade).toLowerCase() : '',
        impacto: doc.impacto != null ? String(doc.impacto).toLowerCase() : '',
        responsavel: doc.responsavel || '',
        status: doc.status != null ? String(doc.status).toLowerCase() : '',
        mitigacao: doc.mitigacao || '',
      });
    }
    if (colecao === 'comunicacao') {
      return Object.assign({}, doc, {
        titulo: doc.titulo || '',
        tipo: doc.tipo != null ? String(doc.tipo).toLowerCase() : '',
        canal: doc.canal || '',
        ies: doc.ies || doc.instituicao_id || '',
        data: doc.data || '',
        idioma: doc.idioma != null ? String(doc.idioma).toLowerCase() : '',
        link: doc.link || '',
        cita_capes: doc.cita_capes,
        autor: doc.autor || '',
        destaque: doc.destaque,
        resumo: doc.resumo || '',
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
      return Object.assign({}, doc, {
        ppg: doc.ppg || '',
        ies: doc.ies || doc.instituicao_id || '',
        nota: doc.nota != null && doc.nota !== '' ? String(doc.nota) : '',
        idiomas: idiomasArr,
        idioma_outro: idiomaOutro,
        link: doc.link || '',
        traducao_verificada_em: doc.traducao_verificada_em || '',
        situacao_pagina: doc.situacao_pagina || '',
        observacoes: doc.observacoes || '',
      });
    }
    if (colecao === 'planos') {
      const arr = (v) => Array.isArray(v) ? v : (v == null || v === '' ? [] : [v]);
      return Object.assign({}, doc, {
        titulo: doc.titulo || '',
        tema: doc.tema || '',
        ies: doc.ies || doc.instituicao_id || '',
        tipo: doc.tipo || '',
        data_inicio: doc.data_inicio || '',
        data_fim: doc.data_fim || '',
        descricao: doc.descricao || '',
        justificativa_nao_execucao: doc.justificativa_nao_execucao || '',
        ods: arr(doc.ods).map(String),
        politicas: arr(doc.politicas),
        indicadores: Array.isArray(doc.indicadores) ? doc.indicadores : [],
        status: doc.status === 'em_execucao' ? 'em_andamento' : (doc.status === 'em_planejamento' ? 'planejado' : (doc.status || '')),
        responsavel: doc.responsavel || '',
        prazo: doc.prazo || '',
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
    if (colecao === 'curriculo_internacional' && doc.registro === 'acolhimento') {
      return Object.assign({}, doc, {
        titulo: doc.titulo || doc.nome || '',
        tipo: doc.tipo != null ? String(doc.tipo).toLowerCase() : '',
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
    if (colecao === 'curriculo_internacional' && doc.registro === 'evento') {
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
      });
    }
    if (colecao === 'curriculo_internacional' && doc.registro === 'curso') {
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
    if (colecao === 'curriculo_internacional' && (doc.registro === 'disciplina' || !doc.registro)) {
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
      const normModalidade = (v) => {
        if (!v) return '';
        const s = String(v).toLowerCase().trim();
        const ehCurso = doc.registro === 'curso';
        if (s.includes('presenc')) return 'presencial';
        if (s.includes('hibrid') || s.includes('híbrid')) return ehCurso ? 'hibrido' : 'hibrida';
        if (s.includes('remot') || s.includes('ead') || s.includes('online') || s.includes('virtual')) return ehCurso ? 'remoto' : 'remota';
        return s;
      };
      const normPublicoAlvo = (v) => {
        const arr = Array.isArray(v)
          ? v
          : (typeof v === 'string' ? v.split(/[,;/]+/) : []);
        return arr.map(x => String(x || '').trim()).filter(Boolean);
      };
      return Object.assign({}, doc, {
        nome: doc.nome || doc.disciplina || '',
        ppg: doc.ppg || '',
        ies: doc.ies || doc.instituicao_id || '',
        docente_responsavel: doc.docente_responsavel || doc.docente || '',
        vinculo_docente: doc.vinculo_docente || '',
        modalidade: normModalidade(doc.modalidade),
        idioma: normIdioma(doc.idioma),
        publico_alvo: normPublicoAlvo(doc.publico_alvo),
        periodo: doc.periodo || '',
        carga_horaria: doc.carga_horaria != null && doc.carga_horaria !== '' ? doc.carga_horaria : '',
        discentes_matriculados: doc.discentes_matriculados != null && doc.discentes_matriculados !== '' ? doc.discentes_matriculados : '',
        ementa_resumo: doc.ementa_resumo || doc.ementa || '',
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
      return Object.assign({}, doc, {
        ies: doc.ies || doc.instituicao_id || '',
        tema_id: doc.tema_id != null && doc.tema_id !== '' ? String(doc.tema_id) : (doc.tema != null && doc.tema !== '' ? String(doc.tema) : ''),
        tipo: doc.tipo || doc.tipo_producao || 'artigo',
        titulo: doc.titulo || '',
        ano: doc.ano != null && doc.ano !== '' ? String(doc.ano) : '',
        fonte: doc.fonte || doc.veiculo || '',
        issn_isbn: doc.issn_isbn || doc.issn || doc.isbn || '',
        doi: doc.doi || doc.url || '',
        coautores_internacionais: doc.coautores_internacionais || doc.autores_internacionais || doc.coautores || '',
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
          exclusivo: Boolean(cad.exclusivo || (bloco.cadastro && bloco.cadastro.exclusivo) || colecao === 'convenios' || colecao === 'plano_acao_pei' || colecao === 'governanca_ies' || colecao === 'governanca' || colecao === 'riscos' || colecao === 'comunicacao' || colecao === 'comunicacao_ppgs' || colecao === 'presencas_internacionais' || colecao === 'temas' || colecao === 'projetos' || colecao === 'planos' || (colecao === 'curriculo_internacional' && (variante === 'disciplina' || variante === 'curso' || variante === 'evento' || variante === 'acolhimento')) || colecao === 'diagnostico_mobilidade' || colecao === 'editais_internos' || colecao === 'afastamentos' || colecao === 'producao_cientifica' || colecao === 'setor_nao_academico'),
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
      exclusivo: colecao === 'convenios' || colecao === 'plano_acao_pei' || colecao === 'governanca_ies' || colecao === 'governanca' || colecao === 'riscos' || colecao === 'comunicacao' || colecao === 'comunicacao_ppgs' || colecao === 'presencas_internacionais' || colecao === 'temas' || colecao === 'projetos' || colecao === 'planos' || (colecao === 'curriculo_internacional' && (variante === 'disciplina' || variante === 'curso' || variante === 'evento' || variante === 'acolhimento')) || colecao === 'diagnostico_mobilidade' || colecao === 'editais_internos' || colecao === 'afastamentos' || colecao === 'producao_cientifica' || colecao === 'setor_nao_academico',
      derivar: derivarPadrao,
      ajuda: bloco && bloco.cadastroAjuda,
      gravar: bloco && bloco.gravar,
    };
  }

  async function carregarRegistro(rede, colecao, id) {
    const token = localStorage.getItem('cgt_token');
    const url = '/api/' + encodeURIComponent(rede) + '/' + encodeURIComponent(colecao) + '/' + encodeURIComponent(id);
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
        { nome: 'nome', label: 'Nome do tema', obrigatorio: true, frente: true, span: 6, colSpan: 8 },
        { nome: 'coordenador', label: 'Coordenador', frente: true, span: 6, colSpan: 4 },
        { nome: 'ies_participantes', label: 'IES participantes', tipo: 'lista', frente: true, span: 6, colSpan: 12, largo: true },
        { nome: 'objetivos', label: 'Objetivo do tema', tipo: 'area', largo: true, frente: true, span: 6, colSpan: 12 },
        { nome: 'justificativa', label: 'Justificativa', tipo: 'area', largo: true, frente: true, span: 6, colSpan: 12 },
        { nome: 'ods', label: 'ODS', tipo: 'chips', numerico: true, largo: true, frente: true, colSpan: 12,
          chipClasse: 'pa-chip--ods', dica: 'clique para incluir ou retirar',
          opcoes: listaOds.map(o => ({ valor: String(o.num), label: 'ODS ' + o.num, titulo: o.num + ' — ' + o.nome })) },
        { nome: 'politicas', label: 'Políticas públicas (Anexo IV)', tipo: 'chips', largo: true, frente: true, colSpan: 12,
          chipClasse: 'pa-chip--politica', dica: 'clique para incluir ou retirar',
          opcoes: listaPol.map(pp => ({ valor: pp.sigla, label: pp.sigla, titulo: pp.nome })) },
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
      const TIPOS_PL = [['pesquisa', 'Pesquisa'], ['projeto_pesquisa', 'Projeto de pesquisa'], ['ensino', 'Ensino'], ['extensao', 'Extensão'], ['missao_tecnica', 'Missão técnica'], ['workshop', 'Workshop'], ['processo_seletivo', 'Processo seletivo'], ['publicacao', 'Publicação'], ['edital_interno', 'Edital interno'], ['outro', 'Outro']];
      const camposPl = [];
      if (!temaCtx) {
        camposPl.push({ nome: 'tema', label: 'Tema Estratégico', tipo: 'select', obrigatorio: true, frente: true, span: 6, colSpan: 12,
          placeholder: 'Selecione o tema…',
          opcoes: temasPl.map(t => ({ valor: t.nome, label: 'Tema ' + (t.numero == null ? '—' : t.numero) + ': ' + t.nome })) });
      } else {
        meta.fixos = Object.assign({}, meta.fixos, { tema: temaCtx });
      }
      camposPl.push(
        { nome: 'titulo', label: 'Título da Ação', obrigatorio: true, largo: true, frente: true, span: 6, colSpan: 12 },
        { nome: 'ies', label: 'IES Responsável', tipo: 'select', placeholder: 'Selecione a IES…', frente: true, span: 2, colSpan: 4,
          dica: 'quem executa — coordenadora e associadas cadastram no mesmo tema' },
        { nome: 'tipo', label: 'Tipo de Ação', tipo: 'select', frente: true, span: 2, colSpan: 4,
          opcoes: TIPOS_PL.map(([valor, label]) => ({ valor, label })) },
        { nome: 'reduz_assimetrias', label: 'Redução de Assimetrias Regionais', tipo: 'booleano', frente: true, span: 2, colSpan: 4 },
        { nome: 'data_inicio', label: 'Início', tipo: 'data', frente: true, span: 3, colSpan: 6 },
        { nome: 'data_fim', label: 'Término Previsto', tipo: 'data', frente: true, span: 3, colSpan: 6 },
        { nome: 'descricao', label: 'Descrição da Ação', tipo: 'area', largo: true, frente: true, span: 6, colSpan: 12 },
        { nome: 'justificativa_nao_execucao', label: 'Justificativa de Não Execução', tipo: 'area', largo: true, frente: true, span: 6, colSpan: 12,
          dica: 'Campo para monitoramento — preencher apenas se a meta não for cumprida' },
        { nome: 'ods', label: 'ODS Vinculados', tipo: 'chips', numerico: true, largo: true, frente: true, colSpan: 12,
          chipClasse: 'pa-chip--ods',
          opcoes: listaOdsPl.map(o => ({ valor: String(o.num), label: 'ODS ' + o.num, titulo: o.num + ' — ' + o.nome })) },
        { nome: 'politicas', label: 'Políticas Nacionais (Anexo IV)', tipo: 'chips', largo: true, frente: true, colSpan: 12,
          chipClasse: 'pa-chip--politica',
          opcoes: listaPolPl.map(pp => ({ valor: pp.sigla, label: pp.sigla, titulo: pp.nome })) },
        { nome: 'indicadores', label: 'Indicadores & Metas', tipo: 'linhas', largo: true, frente: true, colSpan: 12,
          rotuloMais: 'Adicionar Indicador',
          dica: 'é aqui que a regra dos 80% se mede — no quantitativo use números, no qualitativo escreva a meta',
          colunas: [
            { nome: 'nome', label: 'Indicador', peso: 2, identifica: true },
            { nome: 'natureza', label: 'Natureza', tipo: 'select', peso: 1, padrao: 'quantitativo',
              opcoes: [{ valor: 'quantitativo', label: 'Quantitativo' }, { valor: 'qualitativo', label: 'Qualitativo' }] },
            { nome: 'unidade', label: 'Unidade', peso: 0.8 },
            { nome: 'situacao_atual', label: 'Situação Atual', peso: 1 },
            { nome: 'meta_intermediaria', label: 'Meta 2º Ano', peso: 1 },
            { nome: 'meta_final', label: 'Meta 5º Ano', peso: 1 },
          ] }
      );
      if (id) {
        const STATUS_PL = [['planejado', 'Planejado'], ['em_andamento', 'Em andamento'], ['concluido', 'Concluído'], ['cancelado', 'Cancelado']];
        const idxDesc = camposPl.findIndex(c => c.nome === 'descricao');
        const extras = [
          { nome: 'status', label: 'Situação', tipo: 'select', frente: true, span: 2, colSpan: 4,
            opcoes: STATUS_PL.map(([valor, label]) => ({ valor, label })) },
          { nome: 'responsavel', label: 'Responsável', frente: true, span: 2, colSpan: 4 },
          { nome: 'prazo', label: 'Prazo', tipo: 'data', frente: true, span: 2, colSpan: 4,
            dica: 'data-limite — é dela que sai o atraso' },
          { nome: 'orcamento', label: 'Orçamento Previsto', tipo: 'moeda', frente: true, span: 2, colSpan: 6 },
          { nome: 'progresso', label: 'Progresso (%)', tipo: 'numero', frente: true, span: 2, colSpan: 6 },
        ];
        camposPl.splice(idxDesc >= 0 ? idxDesc : camposPl.length, 0, ...extras);
      }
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
        campos.push({ nome: 'tema', label: 'Tema Estratégico', tipo: 'select', obrigatorio: true, frente: true, span: 6, colSpan: 12,
          placeholder: 'Selecione o tema…',
          opcoes: temasProj.map(t => ({ valor: t.nome, label: 'Tema ' + (t.numero == null ? '—' : t.numero) + ': ' + t.nome })) });
      } else {
        meta.fixos = Object.assign({}, meta.fixos, { tema: temaCtx });
      }
      campos.push({ nome: 'nome', label: 'Nome do projeto', obrigatorio: true, frente: true, span: 6, colSpan: 12, largo: true });
      if (opcoesPlanos.length) {
        campos.push({ nome: 'plano_id', label: 'Ação Vinculada', tipo: 'select', frente: true, span: 6, colSpan: 12, largo: true,
          opcoes: opcoesPlanos, dica: 'qual ação este projeto executa' });
      }
      campos.push(
        { nome: 'ies', label: 'IES Executora', tipo: 'select', placeholder: 'Selecione a IES…', frente: true, span: 2, colSpan: 4 },
        { nome: 'data_inicio', label: 'Início', tipo: 'data', frente: true, span: 2, colSpan: 4 },
        { nome: 'data_fim', label: 'Término Previsto', tipo: 'data', frente: true, span: 2, colSpan: 4 },
        { nome: 'descricao', label: 'Descrição', tipo: 'area', largo: true, frente: true, span: 6, colSpan: 12 },
        { nome: 'ppgs', label: 'PPGs Vinculados', tipo: 'lista', frente: true, span: 6, colSpan: 12,
          dica: 'programas de pós-graduação participantes' },
        { nome: 'metas', label: 'Metas Quantitativas', tipo: 'linhas', largo: true, frente: true, colSpan: 12,
          rotuloMais: 'Adicionar Meta',
          colunas: [
            { nome: 'nome', label: 'Indicador', peso: 2, identifica: true },
            { nome: 'unidade', label: 'Unidade', peso: 0.8 },
            { nome: 'meta_2ano', label: 'Meta 2º Ano', tipo: 'numero', peso: 1 },
            { nome: 'meta_5ano', label: 'Meta 5º Ano', tipo: 'numero', peso: 1 },
          ] }
      );
      meta.campos = campos;
      meta.principais = campos.map(c => c.nome);
      meta.exclusivo = true;
    }

    const acaoLabel = id ? 'Editar ' : (colecao === 'afastamentos' ? 'Registrar ' : 'Cadastrar ');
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
    let valores = colecao === 'producao_cientifica' ? { ano: '', tipo: 'artigo' } : undefined;
    if (idResolvido) {
      try {
        const docBruto = await carregarRegistro(rede, colecao, idResolvido);
        valores = normalizarValoresColecao(colecao, docBruto);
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
    } else if (colecao === 'governanca' && window.CGT && typeof window.CGT.carregar === 'function') {
      try {
        const listaGov = await window.CGT.carregar('governanca');
        const docGov = Array.isArray(listaGov) && listaGov.length ? listaGov[0] : null;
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

    if (colecao === 'producao_cientifica' && window.CGT && typeof window.CGT.carregar === 'function') {
      try {
        const temasLista = await window.CGT.carregar('temas');
        if (Array.isArray(temasLista) && temasLista.length) {
          const opcoesTemas = temasLista.slice().sort((a, b) => Number(a.numero || 0) - Number(b.numero || 0)).map(t => ({
            valor: String(t.numero || t.id),
            label: (t.numero ? 'Tema ' + t.numero + ': ' : '') + (t.nome || t.titulo || t.id)
          }));
          meta.campos = meta.campos.map(c => c.nome === 'tema_id' ? Object.assign({}, c, { opcoes: opcoesTemas }) : c);
        }
      } catch (_) {}
    }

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
      derivar: meta.derivar,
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
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
