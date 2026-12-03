
(function () {
  'use strict';

  const BASE = '/assets/dados/';
  const cache = {};
  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  async function buscar(arquivo) {
    if (cache[arquivo]) return cache[arquivo];
    cache[arquivo] = (async () => {
      try {
        const r = await fetch(BASE + arquivo, { cache: 'default' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return await r.json();
      } catch (e) {
        console.warn('[CGT] falha ao ler ' + arquivo + ':', e && e.message ? e.message : e);

        cache[arquivo] = null;
        return null;
      }
    })();
    return cache[arquivo];
  }

  async function instituicoes() {
    const j = await buscar('instituicoes.json');
    const lista = (j && j.instituicoes) || [];
    return lista.slice().sort((a, b) => String(a.sigla).localeCompare(String(b.sigla), 'pt-BR'));
  }

  async function porSigla() {
    const lista = await instituicoes();
    const mapa = {};
    lista.forEach(i => { mapa[String(i.sigla).trim().toUpperCase()] = i; });
    return mapa;
  }

  async function redes() {
    const j = await buscar('instituicoes.json');
    return (j && j.redes) || [];
  }

  async function estados() {
    const j = await buscar('estados.json');
    return (j && j.estados) || [];
  }

  async function municipios(uf) {
    const j = await buscar('municipios.json');
    const lista = (j && j.municipios) || [];
    if (!uf) return lista;
    const alvo = String(uf).trim().toUpperCase();
    return lista.filter(m => String(m.uf).toUpperCase() === alvo);
  }

  async function moedas() {
    const j = await buscar('moedas.json');
    return (j && j.moedas) || [];
  }

  async function paises() {
    const j = await buscar('paises.json');
    return (j && j.paises) || [];
  }

  async function ods() {
    const j = await buscar('ods.json');
    const lista = (j && j.ods) || [];
    return lista.slice().sort((a, b) => a.num - b.num).map((o) => Object.assign({}, o, { nome: tr(o.nome) }));
  }

  async function odsPorNumero() {
    const mapa = {};
    (await ods()).forEach((o) => { mapa[o.num] = o.nome; });
    return mapa;
  }

  async function politicas() {
    const j = await buscar('politicas.json');
    const lista = (j && j.politicas) || [];
    return lista.slice().sort((a, b) =>
      String(a.sigla).localeCompare(String(b.sigla), 'pt-BR')).map((p) => Object.assign({}, p, { nome: tr(p.nome) }));
  }

  async function politicaPorSigla() {
    const mapa = {};
    (await politicas()).forEach((p) => { mapa[String(p.sigla).trim().toUpperCase()] = p.nome; });
    return mapa;
  }

  let _mapaRegiao = null;
  let _bricsNomes = new Set();
  let _bricsIso = new Set();

  const CONTINENTES_VALIDOS = ['AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA'];

  async function regioes() {
    const j = await buscar('paises-regiao.json');
    return j || {};
  }

  function chaveNome(x) {
    return String(x || '')
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  async function carregarRegioes() {
    if (_mapaRegiao) return _mapaRegiao;
    const [lista, tabela] = await Promise.all([
      paises().catch(() => []),
      regioes().catch(() => ({})),
    ]);
    const porIso = {};
    Object.keys((tabela && tabela.regioes) || {}).forEach(reg => {
      (tabela.regioes[reg] || []).forEach(iso => { porIso[iso] = reg; });
    });

    // BRICS é classificação transversal: NÃO substitui o continente do país.
    _bricsIso = new Set((tabela && tabela.brics) || []);
    _bricsNomes = new Set();

    const mapa = new Map();
    (lista || []).forEach(p => {
      const reg = porIso[p.iso3] || (p.regiao ? String(p.regiao).toLowerCase() : null);
      const chaves = [p.nome, p.nome_en, p.iso3, p.iso2].filter(Boolean).map(chaveNome);
      if (p.nome && p.nome.indexOf('(') > -1) chaves.push(chaveNome(p.nome.split('(')[0]));
      chaves.forEach(k => {
        if (reg) mapa.set(k, reg);
        if (_bricsIso.has(p.iso3)) _bricsNomes.add(k);
      });
    });
    _mapaRegiao = mapa;
    return mapa;
  }

  async function regiaoDoPais(nome) {
    const mapa = await carregarRegioes();
    return mapa.get(chaveNome(nome)) || null;
  }

  // Funções puras (síncronas): exigem que carregarRegioes() já tenha sido aguardada
  // (feito por tabela.js/form-cadastro.js antes do envio e pela inicialização abaixo).

  /** Retorna exclusivamente um dos 6 continentes (nunca 'BRICS') ou null. */
  function derivarContinentePorPais(paisValor) {
    if (!_mapaRegiao) return null;
    const reg = _mapaRegiao.get(chaveNome(paisValor));
    if (!reg) return null;
    const c = String(reg).toUpperCase();
    return CONTINENTES_VALIDOS.indexOf(c) > -1 ? c : null;
  }

  /** true/false conforme a lista oficial do BRICS em paises-regiao.json. */
  function isPaisBrics(paisValor) {
    return _bricsNomes.has(chaveNome(paisValor));
  }

  const NOTA_BRICS = 'A linha BRICS usa a composição vigente do bloco '
    + '(11 países, após a ampliação de 2024-2025) em todo o período, '
    + 'inclusive no histórico anterior à entrada de cada país. A contagem BRICS é '
    + 'transversal: os países do BRICS também contam no seu continente.';

  // === BEGIN GENERATED ENUMS (GET /api/metadados/enums) ===
  // Gerado automaticamente por scripts/gerar_listas_enums.py — não editar manualmente.
  const ENUMS = {
    "FaseProjetoEnum": [
      {
        "nome": "DIAGNOSTICO_2017_2024",
        "valor": "DIAGNOSTICO_2017_2024"
      },
      {
        "nome": "EXECUCAO_VIGENCIA",
        "valor": "EXECUCAO_VIGENCIA"
      }
    ],
    "CategoriaProducaoEnum": [
      {
        "nome": "CIENTIFICA",
        "valor": "CIENTIFICA"
      },
      {
        "nome": "TECNOLOGICA",
        "valor": "TECNOLOGICA"
      },
      {
        "nome": "IMPACTO_SOCIEDADE",
        "valor": "IMPACTO_SOCIEDADE"
      },
      {
        "nome": "DIVULGACAO",
        "valor": "DIVULGACAO"
      }
    ],
    "TipoComiteEnum": [
      {
        "nome": "GESTOR",
        "valor": "GESTOR"
      },
      {
        "nome": "ADMINISTRATIVO",
        "valor": "ADMINISTRATIVO"
      }
    ],
    "PapelComiteEnum": [
      {
        "nome": "PRESIDENTE",
        "valor": "PRESIDENTE"
      },
      {
        "nome": "MEMBRO_PRO_REITORIA",
        "valor": "MEMBRO_PRO_REITORIA"
      },
      {
        "nome": "MEMBRO_RI",
        "valor": "MEMBRO_RI"
      },
      {
        "nome": "MEMBRO_EXTERNO",
        "valor": "MEMBRO_EXTERNO"
      },
      {
        "nome": "COORDENADOR_TEMA",
        "valor": "COORDENADOR_TEMA"
      },
      {
        "nome": "REPRESENTANTE_PROGRAMA",
        "valor": "REPRESENTANTE_PROGRAMA"
      },
      {
        "nome": "REPRESENTANTE_PPG",
        "valor": "REPRESENTANTE_PPG"
      }
    ],
    "TipoMarcoEnum": [
      {
        "nome": "ATA_INICIAL_60_DIAS",
        "valor": "ATA_INICIAL_60_DIAS"
      },
      {
        "nome": "RELATORIO_ANO_1",
        "valor": "RELATORIO_ANO_1"
      },
      {
        "nome": "AVALIACAO_INTERMEDIARIA_ANO_2",
        "valor": "AVALIACAO_INTERMEDIARIA_ANO_2"
      },
      {
        "nome": "RELATORIO_ANO_3",
        "valor": "RELATORIO_ANO_3"
      },
      {
        "nome": "AVALIACAO_FINAL_ANO_5",
        "valor": "AVALIACAO_FINAL_ANO_5"
      },
      {
        "nome": "INDICADORES_EVOLUCAO",
        "valor": "INDICADORES_EVOLUCAO"
      },
      {
        "nome": "PRESTACAO_CONTAS_ANUAL",
        "valor": "PRESTACAO_CONTAS_ANUAL"
      },
      {
        "nome": "PRESTACAO_CONTAS_FINAL",
        "valor": "PRESTACAO_CONTAS_FINAL"
      },
      {
        "nome": "RELATORIO_FINAL_PROJETO_30_DIAS",
        "valor": "RELATORIO_FINAL_PROJETO_30_DIAS"
      },
      {
        "nome": "RELATORIO_PARCIAL_PROJETO",
        "valor": "RELATORIO_PARCIAL_PROJETO"
      },
      {
        "nome": "DESISTENCIA_30_DIAS",
        "valor": "DESISTENCIA_30_DIAS"
      }
    ],
    "StatusEntregaEnum": [
      {
        "nome": "PENDENTE",
        "valor": "PENDENTE"
      },
      {
        "nome": "ENTREGUE",
        "valor": "ENTREGUE"
      },
      {
        "nome": "APROVADA_CAPES",
        "valor": "APROVADA_CAPES"
      },
      {
        "nome": "REJEITADA",
        "valor": "REJEITADA"
      }
    ],
    "TipoMidiaComunicacaoEnum": [
      {
        "nome": "SITE_INSTITUCIONAL",
        "valor": "SITE_INSTITUCIONAL"
      },
      {
        "nome": "REDE_SOCIAL",
        "valor": "REDE_SOCIAL"
      },
      {
        "nome": "IMPRENSA",
        "valor": "IMPRENSA"
      },
      {
        "nome": "EVENTO",
        "valor": "EVENTO"
      },
      {
        "nome": "OUTRO",
        "valor": "OUTRO"
      }
    ],
    "IdiomaComunicacaoEnum": [
      {
        "nome": "PORTUGUES",
        "valor": "PORTUGUES"
      },
      {
        "nome": "INGLES",
        "valor": "INGLES"
      },
      {
        "nome": "ESPANHOL",
        "valor": "ESPANHOL"
      },
      {
        "nome": "OUTRO",
        "valor": "OUTRO"
      }
    ],
    "TipoRelatorioPrestacaoEnum": [
      {
        "nome": "PRESTACAO_CONTAS_ANUAL",
        "valor": "PRESTACAO_CONTAS_ANUAL"
      },
      {
        "nome": "PRESTACAO_CONTAS_FINAL",
        "valor": "PRESTACAO_CONTAS_FINAL"
      },
      {
        "nome": "PRESTACAO_CONTAS_FINANCEIRA",
        "valor": "PRESTACAO_CONTAS_FINANCEIRA"
      },
      {
        "nome": "RELATORIO_ANUAL_MONITORAMENTO",
        "valor": "RELATORIO_ANUAL_MONITORAMENTO"
      },
      {
        "nome": "AVALIACAO_INTERMEDIARIA",
        "valor": "AVALIACAO_INTERMEDIARIA"
      },
      {
        "nome": "AVALIACAO_FINAL",
        "valor": "AVALIACAO_FINAL"
      },
      {
        "nome": "INDICADORES_EVOLUCAO",
        "valor": "INDICADORES_EVOLUCAO"
      }
    ],
    "StatusRelatorioEnum": [
      {
        "nome": "PENDENTE",
        "valor": "PENDENTE"
      },
      {
        "nome": "EM_PREENCHIMENTO",
        "valor": "EM_PREENCHIMENTO"
      },
      {
        "nome": "CONCLUIDO",
        "valor": "CONCLUIDO"
      },
      {
        "nome": "ENVIADO",
        "valor": "ENVIADO"
      },
      {
        "nome": "APROVADO",
        "valor": "APROVADO"
      }
    ],
    "FormatoExportacaoEnum": [
      {
        "nome": "JSON",
        "valor": "json"
      },
      {
        "nome": "CSV",
        "valor": "csv"
      },
      {
        "nome": "XLSX",
        "valor": "xlsx"
      },
      {
        "nome": "PDF",
        "valor": "pdf"
      }
    ],
    "RegiaoGeograficaEnum": [
      {
        "nome": "AFRICA",
        "valor": "AFRICA"
      },
      {
        "nome": "AMERICA_NORTE",
        "valor": "AMERICA_NORTE"
      },
      {
        "nome": "AMERICA_LATINA_CARIBE",
        "valor": "AMERICA_LATINA_CARIBE"
      },
      {
        "nome": "ASIA",
        "valor": "ASIA"
      },
      {
        "nome": "EUROPA",
        "valor": "EUROPA"
      },
      {
        "nome": "OCEANIA",
        "valor": "OCEANIA"
      }
    ],
    "TipoParceriaEnum": [
      {
        "nome": "ACADEMICA_CIENTIFICA",
        "valor": "ACADEMICA_CIENTIFICA"
      },
      {
        "nome": "MULTISSETORIAL_INOVACAO",
        "valor": "MULTISSETORIAL_INOVACAO"
      }
    ],
    "TipoTitulacaoEnum": [
      {
        "nome": "COTUTELA",
        "valor": "COTUTELA"
      },
      {
        "nome": "DUPLA_TITULACAO",
        "valor": "DUPLA_TITULACAO"
      }
    ],
    "TipoEntidadeNaoAcademicaEnum": [
      {
        "nome": "EMPRESA",
        "valor": "EMPRESA"
      },
      {
        "nome": "GOVERNO",
        "valor": "GOVERNO"
      },
      {
        "nome": "TERCEIRO_SETOR",
        "valor": "TERCEIRO_SETOR"
      },
      {
        "nome": "SOCIEDADE_CIVIL",
        "valor": "SOCIEDADE_CIVIL"
      },
      {
        "nome": "POLO_INOVACAO",
        "valor": "POLO_INOVACAO"
      },
      {
        "nome": "POLO_DESENVOLVIMENTO",
        "valor": "POLO_DESENVOLVIMENTO"
      },
      {
        "nome": "INSTITUICAO_CULTURAL",
        "valor": "INSTITUICAO_CULTURAL"
      }
    ],
    "RegiaoBrasilEnum": [
      {
        "nome": "NORTE",
        "valor": "NORTE"
      },
      {
        "nome": "NORDESTE",
        "valor": "NORDESTE"
      },
      {
        "nome": "CENTRO_OESTE",
        "valor": "CENTRO_OESTE"
      },
      {
        "nome": "SUDESTE",
        "valor": "SUDESTE"
      },
      {
        "nome": "SUL",
        "valor": "SUL"
      }
    ],
    "InstrumentoRepasseEnum": [
      {
        "nome": "DESCENTRALIZACAO_ORCAMENTARIA",
        "valor": "descentralizacao_orcamentaria"
      },
      {
        "nome": "TRANSFERENCIA_VOLUNTARIA",
        "valor": "transferencia_voluntaria"
      },
      {
        "nome": "AUXPE",
        "valor": "auxpe"
      },
      {
        "nome": "TED_SIMEC",
        "valor": "ted_simec"
      },
      {
        "nome": "CONVENIO_TRANSFERE_GOV",
        "valor": "convenio_transfere_gov"
      },
      {
        "nome": "OUTRO",
        "valor": "outro"
      }
    ],
    "ModalidadeBolsaEnum": [
      {
        "nome": "DOUTORADO_SANDUICHE_EXTERIOR",
        "valor": "DOUTORADO_SANDUICHE_EXTERIOR"
      },
      {
        "nome": "PROFESSOR_VISITANTE_SENIOR",
        "valor": "PROFESSOR_VISITANTE_SENIOR"
      },
      {
        "nome": "PROFESSOR_VISITANTE_JUNIOR",
        "valor": "PROFESSOR_VISITANTE_JUNIOR"
      },
      {
        "nome": "CAPACITACAO_CURTA_DURACAO",
        "valor": "CAPACITACAO_CURTA_DURACAO"
      },
      {
        "nome": "PROFESSOR_VISITANTE_BRASIL",
        "valor": "PROFESSOR_VISITANTE_BRASIL"
      },
      {
        "nome": "JOVEM_TALENTO_BRASIL",
        "valor": "JOVEM_TALENTO_BRASIL"
      },
      {
        "nome": "POS_DOUTORADO_BRASIL",
        "valor": "POS_DOUTORADO_BRASIL"
      },
      {
        "nome": "DOUTORADO_SANDUICHE_BRASIL",
        "valor": "DOUTORADO_SANDUICHE_BRASIL"
      }
    ],
    "TipoProducaoManualEnum": [
      {
        "nome": "ARTISTICO_CULTURAL",
        "valor": "ARTISTICO_CULTURAL"
      },
      {
        "nome": "BIBLIOGRAFICA",
        "valor": "BIBLIOGRAFICA"
      },
      {
        "nome": "TECNICA",
        "valor": "TECNICA"
      },
      {
        "nome": "TRABALHO_DE_CONCLUSAO",
        "valor": "TRABALHO_DE_CONCLUSAO"
      }
    ],
    "SubtipoProducaoEnum": [
      {
        "nome": "ARTIGO",
        "valor": "artigo"
      },
      {
        "nome": "CAPITULO",
        "valor": "capitulo"
      },
      {
        "nome": "LIVRO",
        "valor": "livro"
      },
      {
        "nome": "ANAIS",
        "valor": "anais"
      },
      {
        "nome": "PATENTE",
        "valor": "patente"
      },
      {
        "nome": "SOFTWARE",
        "valor": "software"
      },
      {
        "nome": "PRODUTO_TECNOLOGICO",
        "valor": "produto_tecnologico"
      },
      {
        "nome": "RELATORIO_TECNICO",
        "valor": "relatorio_tecnico"
      },
      {
        "nome": "CURADORIA",
        "valor": "curadoria"
      },
      {
        "nome": "EXPOSICAO",
        "valor": "exposicao"
      },
      {
        "nome": "OBRA_ARTISTICA",
        "valor": "obra_artistica"
      },
      {
        "nome": "APRESENTACAO_ARTISTICA",
        "valor": "apresentacao_artistica"
      },
      {
        "nome": "DISSERTACAO",
        "valor": "dissertacao"
      },
      {
        "nome": "TESE",
        "valor": "tese"
      },
      {
        "nome": "OUTRO",
        "valor": "outro"
      }
    ],
    "CodigoContrapartidaEnum": [
      {
        "nome": "I_ATIVIDADES_LETIVAS_INT",
        "valor": "I_ATIVIDADES_LETIVAS_INT"
      },
      {
        "nome": "II_PAGINAS_PPG_IDIOMAS",
        "valor": "II_PAGINAS_PPG_IDIOMAS"
      },
      {
        "nome": "III_TREINAMENTO_CAPACITACAO",
        "valor": "III_TREINAMENTO_CAPACITACAO"
      },
      {
        "nome": "IV_ACOLHIMENTO_VISITANTES",
        "valor": "IV_ACOLHIMENTO_VISITANTES"
      },
      {
        "nome": "V_COMPARTILHAMENTO_IDIOMAS",
        "valor": "V_COMPARTILHAMENTO_IDIOMAS"
      },
      {
        "nome": "VI_MANUTENCAO_INSTITUCIONAL",
        "valor": "VI_MANUTENCAO_INSTITUCIONAL"
      },
      {
        "nome": "VII_ASSINATURAS_ANUIDADES",
        "valor": "VII_ASSINATURAS_ANUIDADES"
      },
      {
        "nome": "VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS",
        "valor": "VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS"
      }
    ],
    "EixoAtuacaoD7Enum": [
      {
        "nome": "ENSINO",
        "valor": "ensino"
      },
      {
        "nome": "PESQUISA",
        "valor": "pesquisa"
      },
      {
        "nome": "EXTENSAO",
        "valor": "extensao"
      },
      {
        "nome": "INOVACAO",
        "valor": "inovacao"
      },
      {
        "nome": "LIDERANCA",
        "valor": "lideranca"
      },
      {
        "nome": "EMPREENDEDORISMO",
        "valor": "empreendedorismo"
      },
      {
        "nome": "ECONOMIA_CRIATIVA",
        "valor": "economia_criativa"
      },
      {
        "nome": "SUSTENTABILIDADE_ECONOMICA",
        "valor": "sustentabilidade_economica"
      },
      {
        "nome": "CONSCIENCIA_SOCIAL_AMBIENTAL",
        "valor": "consciencia_social_ambiental"
      }
    ],
    "ItemFomentoFapEnum": [
      {
        "nome": "MOBILIDADE_NACIONAL",
        "valor": "MOBILIDADE_NACIONAL"
      },
      {
        "nome": "SEMINARIOS_INTERNOS_REDE",
        "valor": "SEMINARIOS_INTERNOS_REDE"
      },
      {
        "nome": "BOLSAS_APOIO_ADMINISTRATIVO",
        "valor": "BOLSAS_APOIO_ADMINISTRATIVO"
      },
      {
        "nome": "OUTROS",
        "valor": "OUTROS"
      }
    ],
    "GrupoPaisPortaria132Enum": [
      {
        "nome": "A",
        "valor": "A"
      },
      {
        "nome": "B",
        "valor": "B"
      },
      {
        "nome": "C",
        "valor": "C"
      },
      {
        "nome": "D",
        "valor": "D"
      }
    ],
    "CategoriaBeneficiarioEnum": [
      {
        "nome": "POS_GRADUANDO",
        "valor": "pos_graduando"
      },
      {
        "nome": "DOCENTE",
        "valor": "docente"
      },
      {
        "nome": "PESQUISADOR",
        "valor": "pesquisador"
      },
      {
        "nome": "GESTOR",
        "valor": "gestor"
      },
      {
        "nome": "TECNICO",
        "valor": "tecnico"
      }
    ],
    "FormatoMobilidadeEnum": [
      {
        "nome": "PRESENCIAL",
        "valor": "presencial"
      },
      {
        "nome": "VIRTUAL",
        "valor": "virtual"
      },
      {
        "nome": "HIBRIDO",
        "valor": "hibrido"
      }
    ],
    "StatusBolsaEnum": [
      {
        "nome": "RASCUNHO",
        "valor": "rascunho"
      },
      {
        "nome": "AGUARDANDO_BENEFICIARIO",
        "valor": "aguardando_beneficiario"
      },
      {
        "nome": "PLANEJADA",
        "valor": "planejada"
      },
      {
        "nome": "EM_ANALISE",
        "valor": "em_analise"
      },
      {
        "nome": "DEVOLVIDO",
        "valor": "devolvido"
      },
      {
        "nome": "REJEITADO",
        "valor": "rejeitado"
      },
      {
        "nome": "CONCEDIDA",
        "valor": "concedida"
      },
      {
        "nome": "IMPLEMENTADA",
        "valor": "implementada"
      },
      {
        "nome": "EM_ANDAMENTO",
        "valor": "em_andamento"
      },
      {
        "nome": "SUSPENSA_LICENCA_PARENTAL",
        "valor": "suspensa_licenca_parental"
      },
      {
        "nome": "CONCLUIDA",
        "valor": "concluida"
      },
      {
        "nome": "CANCELADA",
        "valor": "cancelada"
      },
      {
        "nome": "DESISTENCIA",
        "valor": "desistencia"
      },
      {
        "nome": "EM_INTERSTICIO",
        "valor": "em_intersticio"
      },
      {
        "nome": "FINALIZADA",
        "valor": "finalizada"
      }
    ],
    "FonteRecursoEnum": [
      {
        "nome": "CAPES",
        "valor": "capes"
      },
      {
        "nome": "FAP",
        "valor": "fap"
      },
      {
        "nome": "CONTRAPARTIDA_IES",
        "valor": "contrapartida_ies"
      },
      {
        "nome": "INTERNACIONAL",
        "valor": "internacional"
      },
      {
        "nome": "OUTRA",
        "valor": "outra"
      }
    ],
    "TipoParticipacaoBancaEnum": [
      {
        "nome": "EXAMINADOR_EXTERNO",
        "valor": "examinador_externo"
      },
      {
        "nome": "COORIENTADOR_ESTRANGEIRO",
        "valor": "coorientador_estrangeiro"
      },
      {
        "nome": "PRESIDENTE_CONVIDADO",
        "valor": "presidente_convidado"
      }
    ],
    "NivelAbrangenciaEnum": [
      {
        "nome": "INSTITUCIONAL",
        "valor": "institucional"
      },
      {
        "nome": "PPG",
        "valor": "ppg"
      },
      {
        "nome": "REDE_TEMATICA",
        "valor": "rede_tematica"
      }
    ],
    "SituacaoPpgEnum": [
      {
        "nome": "EM_FUNCIONAMENTO",
        "valor": "em_funcionamento"
      },
      {
        "nome": "EM_DESATIVACAO",
        "valor": "em_desativacao"
      },
      {
        "nome": "DESATIVADO",
        "valor": "desativado"
      }
    ],
    "NaturezaPpgEnum": [
      {
        "nome": "ACADEMICO",
        "valor": "ACADEMICO"
      },
      {
        "nome": "PROFISSIONAL",
        "valor": "PROFISSIONAL"
      }
    ],
    "ParteTipoTermoEnum": [
      {
        "nome": "IES",
        "valor": "ies"
      },
      {
        "nome": "BENEFICIARIO",
        "valor": "beneficiario"
      },
      {
        "nome": "PROJETO",
        "valor": "projeto"
      },
      {
        "nome": "COMITE",
        "valor": "comite"
      },
      {
        "nome": "REDE",
        "valor": "rede"
      }
    ],
    "MeioPagamentoAuxpeEnum": [
      {
        "nome": "CARTAO_CREDITO",
        "valor": "CARTAO_CREDITO"
      },
      {
        "nome": "SAQUE_TAA_BB",
        "valor": "SAQUE_TAA_BB"
      },
      {
        "nome": "SAQUE_VISA_PLUS_EXTERIOR",
        "valor": "SAQUE_VISA_PLUS_EXTERIOR"
      },
      {
        "nome": "BOLETO_GRU_TAA",
        "valor": "BOLETO_GRU_TAA"
      },
      {
        "nome": "BOLETO_GRU_CAIXA",
        "valor": "BOLETO_GRU_CAIXA"
      },
      {
        "nome": "TED_TAA_BB",
        "valor": "TED_TAA_BB"
      }
    ],
    "RegimeVinculoTemaEnum": [
      {
        "nome": "EFETIVO_PERMANENTE",
        "valor": "efetivo_permanente"
      }
    ],
    "CategoriaMembroMissaoEnum": [
      {
        "nome": "DOCENTE",
        "valor": "docente"
      },
      {
        "nome": "PESQUISADOR",
        "valor": "pesquisador"
      },
      {
        "nome": "TECNICO",
        "valor": "tecnico"
      },
      {
        "nome": "GESTOR",
        "valor": "gestor"
      }
    ]
  };
  // === END GENERATED ENUMS ===

  let _enumsPromise = null;

  async function carregarEnums(force) {
    if (_enumsPromise && !force) return _enumsPromise;
    _enumsPromise = (async () => {
      try {
        const headers = { Accept: 'application/json' };
        const r = await fetch('/api/metadados/enums', {
          headers,
          credentials: 'include',
          cache: 'no-store',
        });
        if (!r.ok) return ENUMS;
        const dados = await r.json();
        if (dados && dados.enums && typeof dados.enums === 'object') {
          Object.keys(dados.enums).forEach((k) => {
            if (Array.isArray(dados.enums[k])) {
              ENUMS[k] = dados.enums[k];
            }
          });
          if (window.CGT_CAMPOS) {
            hidratarCamposComEnums(window.CGT_CAMPOS);
          }
        }
      } catch (_) {
        // Fallback silencioso para o snapshot gerado em ENUMS.
      }
      return ENUMS;
    })();
    return _enumsPromise;
  }

  function enumValores(nomeEnum) {
    const lista = ENUMS[nomeEnum];
    if (!Array.isArray(lista)) return [];
    return lista.map((item) => (typeof item === 'string' ? item : item.valor));
  }

  function enumOpcoes(nomeEnum, labelsCustom) {
    const lista = ENUMS[nomeEnum];
    if (!Array.isArray(lista)) return [];
    const mapa = labelsCustom && typeof labelsCustom === 'object' ? labelsCustom : null;
    return lista.map((item) => {
      const valor = typeof item === 'string' ? item : String(item.valor);
      if (mapa && Object.prototype.hasOwnProperty.call(mapa, valor)) {
        return { valor, label: mapa[valor] };
      }
      return valor;
    });
  }

  function hidratarCamposComEnums(camposObj) {
    if (!camposObj || typeof camposObj !== 'object') return;
    Object.keys(camposObj).forEach((colecao) => {
      const def = camposObj[colecao];
      if (!def || !def.variantes || typeof def.variantes !== 'object') return;
      Object.keys(def.variantes).forEach((variante) => {
        const listaCampos = def.variantes[variante];
        if (!Array.isArray(listaCampos)) return;
        listaCampos.forEach((campo) => {
          if (campo && campo.enum && Array.isArray(ENUMS[campo.enum])) {
            campo.opcoes = enumOpcoes(campo.enum, campo.enumLabels);
          }
          if (campo && Array.isArray(campo.colunas)) {
            campo.colunas.forEach((col) => {
              if (col && col.enum && Array.isArray(ENUMS[col.enum])) {
                col.opcoes = enumOpcoes(col.enum, col.enumLabels);
              }
            });
          }
        });
      });
    });
  }

  window.CGT_LISTAS = {
    instituicoes, porSigla, redes, estados, municipios, moedas, paises,
    ods, odsPorNumero, politicas, politicaPorSigla,
    regioes, regiaoDoPais, carregarRegioes, NOTA_BRICS,
    derivarContinentePorPais, isPaisBrics, CONTINENTES_VALIDOS,
    ENUMS, carregarEnums, enumValores, enumOpcoes, hidratarCamposComEnums,
  };

  // Hidrata CGT_CAMPOS (quando carregado antes de listas.js) e sincroniza em segundo plano após autenticação.
  if (window.CGT_CAMPOS) {
    hidratarCamposComEnums(window.CGT_CAMPOS);
  }
  if (window.CGT_GATE && window.CGT_GATE.pronta) {
    window.CGT_GATE.pronta.then((s) => { if (s) carregarEnums().catch(() => {}); });
  } else if (localStorage.getItem('cgt_sessao_ativa') === '1' || localStorage.getItem('cgt_token')) {
    carregarEnums().catch(() => {});
  }
  // Pré-carrega os índices para que as funções puras acima respondam de forma síncrona.
  carregarRegioes().catch(() => {});
})();
