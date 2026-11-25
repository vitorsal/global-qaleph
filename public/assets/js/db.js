
(function () {
  'use strict';

  const PREFIXO = 'cgt_';

  const LAYOUT = 'por_rede';

  const REDE = window.CGT_ROTAS.rede();

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const PAPEL_LABEL = {
    comite_administrativo: 'Comitê Administrativo',
    comite_gestor: 'Comitê Gestor',
    comite_gestor_prpg: 'Comitê Gestor PRPG',
    comite_gestor_ri: 'Comitê Gestor RI',
    coord_tema: 'Coordenação de Tema',
    representante_programa: 'Representante de Programa',
    responsavel_plano_acao: 'Responsável pelo Plano de Ação',
    beneficiario: 'Beneficiário',
    plataforma: 'Administrador do Sistema',
  };

  function papelLabel(id) {
    const k = String(id == null ? '' : id).trim();
    return tr(PAPEL_LABEL[k] || k);
  }

  function curto(colecao) {
    return colecao.startsWith(PREFIXO) ? colecao.slice(PREFIXO.length) : colecao;
  }

  function caminho(colecao) {
    if (LAYOUT !== 'por_rede') return PREFIXO + curto(colecao);
    return `redes/${REDE || '?'}/${curto(colecao)}`;
  }

  function refColecao(db, fs, colecao) {
    const c = curto(colecao);
    return LAYOUT === 'por_rede'
      ? fs.collection(db, 'redes', REDE, c)
      : fs.collection(db, PREFIXO + c);
  }

  let _avisouSemRede = false;
  function semRede() {
    const r = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || REDE;
    if (LAYOUT === 'por_rede' && !r) {
      if (!_avisouSemRede) {
        _avisouSemRede = true;
        console.warn('[CGT] Nenhuma rede na URL. Use /{rede}/{modulo} — '
                   + 'ex.: /{rede}/painel');
      }
      return true;
    }
    return false;
  }

  const FAIXA_REDE = new Set([
    'redes', 'painel', 'governanca', 'temas', 'planos', 'riscos',
    'projetos', 'gestores',

    'cotutelas', 'projetos_cooperacao', 'governanca_ies',
  ]);

  const FAIXA_RESTRITA = new Set([
    'beneficiarios', 'membros', 'repasses', 'presencas_internacionais',

    'solicitacoes_comite_gestor',
  ]);

  const RESTRITA_SEM_IES = new Set(['solicitacoes_comite_gestor']);

  const ESCRITA_ADMINISTRATIVA = new Set([
    'painel', 'governanca', 'temas', 'planos', 'plano_acao_pei',
    'dimensoes', 'dimensoes_baseline', 'diagnostico', 'diagnostico_swot',
    'termos', 'reunioes', 'relatorios', 'documentos', 'riscos',
    'comunicacao', 'comunicacao_ppgs', 'contrapartidas', 'faps',
    'gestores', 'curriculo_internacional',
  ]);

  function veTudo(s) {
    return !!s && (s.plataforma
      || s.papel === 'comite_gestor'
      || (s.papel === 'comite_administrativo' && s.coordenadora === true));
  }

  const ESCOPO_KEY = 'cgt-escopo-leitura:' + (REDE || '');

  function podeEscolherEscopo(s) {
    return !!(s && s.papel === 'comite_administrativo'
      && s.coordenadora === true && s.ies_origem);
  }

  function escopoLeitura() {
    try {
      return sessionStorage.getItem(ESCOPO_KEY) === 'rede' ? 'rede' : 'ies';
    } catch (_) {
      return 'ies';
    }
  }

  function definirEscopoLeitura(valor) {
    const alvo = valor === 'rede' ? 'rede' : 'ies';
    try { sessionStorage.setItem(ESCOPO_KEY, alvo); } catch (_) {  }
    return alvo;
  }

  function soAPropriaIes(s) {
    return podeEscolherEscopo(s) && escopoLeitura() === 'ies';
  }

  const TEM_PROJETO = new Set([
    'bolsas', 'bolsas_cotas', 'mobilidade', 'despesas',
    'afastamentos', 'orcamento', 'producao_cientifica', 'editais_internos',
    'propriedade_intelectual',

    'pedidos',
  ]);

  const CAMPO_IES = { membros: 'ies_origem' };

  async function sessao() {
    if (!window.CGT_GATE) return null;
    try { return await window.CGT_GATE.pronta; } catch (_) { return null; }
  }

  const OPERACIONAL_IES = new Set([
    'curriculo_internacional',
    'producao_cientifica',
    'propriedade_intelectual',
    'mobilidade',
    'bolsas',
    'pedidos',
    'acolhimento_iah',
    'comunicacao_ppgs',
    'editais_internos',
    'documentos',
  ]);

  function filtrosDoEscopo(colecao, s, fs) {
    const c = curto(colecao);

    if (!s) return FAIXA_RESTRITA.has(c) ? null : [];

    if (veTudo(s) && !soAPropriaIes(s)) return [];

    if (FAIXA_REDE.has(c)) return [];

    const { where } = fs;

    if (s.papel === 'comite_administrativo' && s.ies_origem) {
      if (RESTRITA_SEM_IES.has(c)) return [];
      return [where(CAMPO_IES[c] || 'ies', '==', s.ies_origem)];
    }

    if (s.papel === 'representante_programa') {
      if (FAIXA_RESTRITA.has(c)) return null;
      if (s.ies_origem) return [where(CAMPO_IES[c] || 'ies', '==', s.ies_origem)];
      return [];
    }

    if (s.papel === 'responsavel_plano_acao') {
      if (FAIXA_RESTRITA.has(c) || c === 'pedidos') return null;
      return [];
    }

    if (s.papel === 'beneficiario') {
      if (c === 'pedidos' && s.email) return [where('criadoPor', '==', s.email)];
      return null;
    }

    if (FAIXA_RESTRITA.has(c)) return null;

    if (s.papel === 'coord_tema' && s.tema_id) {
      return [where('tema', '==', s.tema_id)];
    }

    console.warn(`[CGT] papel sem regra de escopo: ${s.papel} — ${c} nao carregada.`);
    return null;
  }

  function escopoDeEscrita(colecao, s) {
    const c = curto(colecao);
    if (!s) return null;

    if (s.papel === 'responsavel_plano_acao') {
      return c === 'planos' ? {} : null;
    }

    if (s.papel === 'beneficiario') {
      return c === 'pedidos' && s.email ? { criadoPor: s.email } : null;
    }

    if (s.papel === 'representante_programa') {
      if (!OPERACIONAL_IES.has(c)) return null;
      return s.ies_origem ? { ies: s.ies_origem } : {};
    }

    const CHAVE_DO_TEMA = { temas: 'nome', projetos: 'tema' };
    if (c in CHAVE_DO_TEMA) {
      if (veTudo(s)) return {};
      if (s.papel === 'coord_tema' && s.tema_id) {
        const fixo = {};
        fixo[CHAVE_DO_TEMA[c]] = s.tema_id;
        return fixo;
      }
      return null;
    }

    if (veTudo(s)) return {};

    if (s.papel === 'comite_administrativo' && s.ies_origem) {
      return { ies: s.ies_origem };
    }

    if (FAIXA_RESTRITA.has(c)) return null;

    if (ESCRITA_ADMINISTRATIVA.has(c)) {

      if (s.papel === 'coord_tema' && s.tema_id) {
        if (c === 'temas')  return { nome: s.tema_id };
        if (c === 'planos') return { tema: s.tema_id };
      }
      return null;
    }

    if (s.papel === 'coord_tema' && s.tema_id) return { tema: s.tema_id };

    return null;
  }

  function comMotivo(colecao, motivo) {
    MOTIVOS.set(colecao, motivo);
    return [];
  }

  function normalizarItemRelacional(c, d) {
    if (!d || typeof d !== 'object') return d;
    if (c === 'convenios') {
      return Object.assign({}, d, {
        ies: d.ies || d.instituicao_id || '',
        inicio: d.inicio || d.data_inicio || '',
        fim: d.fim || d.data_fim || '',
        regiao: d.regiao || (d.regiao_geografica ? String(d.regiao_geografica).toLowerCase() : ''),
        brics: typeof d.brics === 'boolean' ? d.brics : Boolean(d.is_brics),
      });
    }
    if (c === 'presencas_internacionais') {
      return Object.assign({}, d, {
        ies: d.ies || d.instituicao_id || '',
        pais: d.pais || d.pais_origem || '',
        inicio: d.inicio || d.data_inicio || '',
        fim: d.fim || d.data_fim || '',
        natureza_vinculo: d.natureza_vinculo || d.tipo_vinculo || '',
      });
    }
    if (c === 'comunicacao') {
      // A API devolve data_publicacao/titulo_acao/tipo_midia/instituicao_id/
      // url_comprovacao; a lista da Governança lê data/titulo/tipo/ies/link.
      return Object.assign({}, d, {
        data: d.data || d.data_publicacao || '',
        titulo: d.titulo || d.titulo_acao || '',
        tipo: d.tipo || d.tipo_midia || '',
        ies: d.ies || d.instituicao_id || '',
        link: d.link || d.url_comprovacao || '',
      });
    }
    if (c === 'producao_cientifica') {
      return Object.assign({}, d, {
        ies: d.ies || d.instituicao_id || '',
        tema_rede: d.tema_rede || d.tema_id || '',
      });
    }
    if (c === 'setor_nao_academico') {
      return Object.assign({}, d, {
        ies: d.ies || d.instituicao_id || '',
        nome: d.nome || d.nome_parceiro || '',
        tipo: d.tipo || d.tipo_entidade || '',
        inicio: d.inicio || d.data_inicio || '',
        fim: d.fim || d.data_fim || '',
      });
    }
    if (c === 'mobilidade') {
      return Object.assign({}, d, {
        ies: d.ies || d.instituicao_id || '',
        fluxo: d.fluxo || d.tipo_fluxo || '',
        inicio: d.inicio || d.data_inicio || '',
        fim: d.fim || d.data_fim || '',
        tema_rede: d.tema_rede || d.tema || d.tema_id || '',
      });
    }
    if (c === 'orcamento') {
      // A API relacional devolve `nivel` ('tema' | 'instituicao'); o Painel e
      // os visuais filtram por `escopo` ('tema' | 'ies'), herdado do modelo
      // antigo. Sem isto o orçamento aparecia zerado no Painel.
      const nivel = String(d.nivel || '').toLowerCase();
      const escopo = d.escopo || (nivel === 'instituicao' ? 'ies' : nivel) || '';
      return Object.assign({}, d, {
        escopo,
        ies: d.ies || d.instituicao_id || '',
        tema: d.tema || (escopo === 'tema' ? (d.tema_id || '') : ''),
        nome: d.nome || (escopo === 'tema'
          ? (d.tema || d.tema_id || '')
          : (d.ies || d.instituicao_id || '')),
      });
    }
    if (c === 'planos') {
      return Object.assign({}, d, {
        tema: d.tema || d.tema_nome || '',
      });
    }
    if (c === 'diagnostico') {
      return Object.assign({}, d, {
        id: d.id || d.sigla || d.ies || '',
        sigla: d.sigla || d.ies || d.id || '',
        ies: d.ies || d.sigla || d.id || '',
        nome_completo: d.nome_completo || d.nome || '',
        papel: d.papel || (d.is_coordenadora ? 'coordenadora' : 'associada'),
      });
    }
    if (c === 'beneficiarios') {
      const bolsas = Array.isArray(d.bolsas) ? d.bolsas : [];
      const pedidos = Array.isArray(d.pedidos) ? d.pedidos : [];
      const projetos = Array.isArray(d.projetos) ? d.projetos : (d.projeto ? [d.projeto] : []);
      return Object.assign({}, d, {
        orcid: d.orcid || d.orcid_id || '',
        lattes: d.lattes || d.lattes_id || '',
        bolsas,
        pedidos,
        projetos,
        projeto: d.projeto || projetos[0] || '',
        bolsa: d.bolsa || '',
        bolsa_status: d.bolsa_status || 'sem',
        cadastro_completo: Boolean(d.cadastro_completo),
      });
    }
    return d;
  }

  function montarQueryFiltros(opcoes) {
    const fg = (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.obter === 'function')
      ? window.CGT_FILTROS_GLOBAIS.obter()
      : {};
    const merged = Object.assign({}, fg, (opcoes && typeof opcoes === 'object') ? opcoes : {});
    const p = new URLSearchParams();
    if (merged.ies) p.set('ies', merged.ies);
    if (merged.tema_id) p.set('tema_id', merged.tema_id);
    if (merged.ano) p.set('ano', String(merged.ano));
    const qs = p.toString();
    return qs ? ('?' + qs) : '';
  }

  async function carregar(colecao, opcoes) {
    const redeAlvo = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || REDE;
    if (!redeAlvo) return comMotivo(colecao, 'sem_rede');
    const c = curto(colecao);
    const headers = {};
    const rEnc = encodeURIComponent(redeAlvo);
    const qs = montarQueryFiltros(opcoes);

    try {
      if (c === 'curriculo_internacional') {
        const [rDisc, rInic, rEvt, rAcolh] = await Promise.all([
          fetch(`/api/curriculo/${rEnc}/disciplinas${qs}`, { headers }).catch(() => null),
          fetch(`/api/curriculo/${rEnc}/iniciativas${qs}`, { headers }).catch(() => null),
          fetch(`/api/casa/${rEnc}/eventos${qs}`, { headers }).catch(() => null),
          fetch(`/api/casa/${rEnc}/acolhimento${qs}`, { headers }).catch(() => null),
        ]);
        const itens = [];
        if (rDisc && rDisc.ok) {
          const arr = await rDisc.json().catch(() => []);
          (Array.isArray(arr) ? arr : []).forEach(d => {
            itens.push(Object.assign({}, d, {
              registro: 'disciplina',
              ppg: d.ppg || d.ppg_id || '',
              ies: d.ies || d.instituicao_id || '',
              discentes_matriculados: d.discentes_matriculados ?? d.matriculados ?? 0,
              periodo: d.periodo || (d.ano_letivo && d.semestre ? `${d.ano_letivo}/${d.semestre}` : ''),
            }));
          });
        }
        if (rInic && rInic.ok) {
          const arr = await rInic.json().catch(() => []);
          (Array.isArray(arr) ? arr : []).forEach(d => {
            itens.push(Object.assign({}, d, {
              registro: 'curso',
              ies: d.ies || d.instituicao_id || '',
              discentes_matriculados: d.discentes_matriculados ?? d.discentes ?? 0,
              docentes_envolvidos: d.docentes_envolvidos ?? d.docentes ?? 0,
            }));
          });
        }
        if (rEvt && rEvt.ok) {
          const arr = await rEvt.json().catch(() => []);
          (Array.isArray(arr) ? arr : []).forEach(d => {
            itens.push(Object.assign({}, d, {
              registro: 'evento',
              ies: d.ies || d.instituicao_id || '',
              tipo: d.tipo || d.tipo_evento || '',
              data_inicio: d.data_inicio || d.data_realizacao || '',
            }));
          });
        }
        if (rAcolh && rAcolh.ok) {
          const j = await rAcolh.json().catch(() => []);
          const docs = Array.isArray(j) ? j : (Array.isArray(j && j.documentos) ? j.documentos.map(x => ({ id: x.id, ...(x.dados || {}) })) : []);
          docs.forEach(d => {
            if (!d) return;
            const extras = d.dados_extras || {};
            itens.push(Object.assign({}, extras, d, {
              registro: 'acolhimento',
              ies: d.ies || d.instituicao_id || '',
              instituicao_id: d.instituicao_id || d.ies || '',
              atendidos: d.atendidos ?? d.qtd_atendidos ?? extras.atendidos ?? '',
            }));
          });
        }
        MOTIVOS.set(colecao, null);
        return itens;
      }

      let endpoint = `/api/${rEnc}/${encodeURIComponent(c)}`;
      if (c === 'convenios') endpoint = `/api/cooperacao/${rEnc}/acordos${qs}`;
      else if (c === 'projetos_cooperacao' || c === 'projetos_cooperacao_academica') endpoint = `/api/cooperacao/${rEnc}/projetos-cooperacao${qs}`;
      else if (c === 'redes_internacionais') endpoint = `/api/cooperacao/${rEnc}/redes-internacionais${qs}`;
      else if (c === 'visibilidade_internacional') endpoint = `/api/cooperacao/${rEnc}/visibilidade-internacional${qs}`;
      else if (c === 'bancas_internacionais') endpoint = `/api/cooperacao/${rEnc}/bancas${qs}`;
      else if (c === 'compartilhamento_infraestrutura') endpoint = `/api/governanca/${rEnc}/compartilhamentos${qs}`;
      else if (c === 'cotutelas' || c === 'cotutelas_dupla_titulacao') endpoint = `/api/cooperacao/${rEnc}/cotutelas${qs}`;
      else if (c === 'producoes_destaque') endpoint = `/api/producoes/${rEnc}${qs ? qs + '&' : '?'}is_destaque_impacto=true`;
      else if (c === 'presencas_internacionais') endpoint = `/api/casa/${rEnc}/estrangeiros${qs}`;
      else if (c === 'eventos_iah') endpoint = `/api/casa/${rEnc}/eventos${qs}`;
      else if (c === 'producao_cientifica') endpoint = `/api/producoes/${rEnc}${qs}`;
      else if (c === 'comunicacao') endpoint = `/api/governanca/${rEnc}/comunicacao${qs}`;
      else if (c === 'marcos_governanca') endpoint = `/api/governanca/${rEnc}/marcos${qs}`;
      else if (c === 'plano_governanca_rede' || c === 'governanca') endpoint = `/api/governanca/${rEnc}/plano${qs}`;
      else if (c === 'governanca_ies') endpoint = `/api/diagnostico/${rEnc}/governanca${qs}`;
      else if (c === 'diagnostico') endpoint = `/api/diagnostico/${rEnc}${qs}`;
      else if (c === 'temas') endpoint = `/api/planejamento/${rEnc}/temas${qs}`;
      else if (c === 'tema_ppg') endpoint = `/api/rede/${rEnc}/tema_ppgs${qs}`;
      else if (c === 'projetos') endpoint = `/api/planejamento/${rEnc}/projetos${qs}`;
      else if (c === 'planos') endpoint = `/api/planejamento/${rEnc}/planos${qs}`;
      else if (c === 'plano_acao_pei') endpoint = `/api/planejamento/${rEnc}/pei${qs}`;
      else if (c === 'orcamento') endpoint = `/api/orcamento/${rEnc}${qs}`;
      else if (c === 'contrapartidas') endpoint = `/api/orcamento/${rEnc}/contrapartidas${qs}`;
      else if (c === 'faps') endpoint = `/api/orcamento/${rEnc}/faps${qs}`;
      else if (c === 'dimensoes') endpoint = `/api/indicadores/${rEnc}${qs}`;
      else if (c === 'dimensoes_baseline') endpoint = `/api/indicadores/${rEnc}/baselines${qs}`;
      else if (c === 'setor_nao_academico' || c === 'parceiros_nao_academicos') endpoint = `/api/impacto/${rEnc}/parceiros${qs}`;
      else if (c === 'producoes_impacto' || c === 'producoes_impacto_sociedade') endpoint = `/api/impacto/${rEnc}/producoes${qs}`;
      else if (c === 'diagnostico_mobilidade') endpoint = `/api/mobilidade/${rEnc}/diagnostico${qs}`;
      else if (c === 'bolsas' || c === 'mobilidade' || c === 'afastamentos') endpoint = `/api/mobilidade/${rEnc}/bolsas${qs}`;
      else if (c === 'missoes') endpoint = `/api/mobilidade/${rEnc}/missoes${qs}`;
      else if (c === 'relatorios') endpoint = `/api/relatorios/${rEnc}${qs}`;
      else if (c === 'membros') endpoint = `/api/membros/${rEnc}${qs}`;

      const res = await fetch(endpoint, { headers });
      if (res.status === 403 || res.status === 401) {
        return comMotivo(colecao, 'negado');
      }
      if (res.status === 404) {
        return comMotivo(colecao, 'nao_encontrado');
      }
      if (!res.ok) {
        return comMotivo(colecao, 'falhou');
      }
      const data = await res.json();
      let itens = [];
      if (Array.isArray(data)) {
        itens = data.map(d => normalizarItemRelacional(c, d));
      } else if (data && Array.isArray(data.documentos)) {
        itens = data.documentos.map(d => normalizarItemRelacional(c, { id: d.id, ...(d.dados || {}) }));
      } else if ((c === 'governanca' || c === 'plano_governanca_rede') && data && typeof data === 'object' && (data.id || data.rede_id)) {
        itens = [normalizarItemRelacional(c, data)];
      }
      MOTIVOS.set(colecao, null);
      return itens;
    } catch (e) {
      console.warn(`[CGT] falha ao ler ${c}:`, e);
      return comMotivo(colecao, 'falhou');
    }
  }

  async function carregarDoc(colecao, docId) {
    const redeAlvo = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || REDE;
    if (!redeAlvo) return null;
    const c = curto(colecao);
    const url = (c === 'painel' && docId === 'config')
      ? `/api/configuracoes/${encodeURIComponent(redeAlvo)}`
      : `/api/${encodeURIComponent(redeAlvo)}/${encodeURIComponent(c)}/${encodeURIComponent(docId)}`;
    try {
      const res = await fetch(url, {
        credentials: 'same-origin',
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (data && data.dados) {
        return { id: data.id || docId, ...data.dados };
      }
      return data;
    } catch (e) {
      console.warn(`[CGT] falha ao ler ${c}/${docId}:`, e);
      return null;
    }
  }

  async function configRede(opcoes) {
    const redeAlvo = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || REDE;
    if (!redeAlvo) return null;
    try {
      const res = await fetch(`/api/redes/${encodeURIComponent(redeAlvo)}`, {
        credentials: 'same-origin',
      });
      if (!res.ok) {
        if (opcoes && opcoes.estrito) throw new Error('Falha ao carregar rede: ' + res.status);
        return null;
      }
      return await res.json();
    } catch (e) {
      console.warn(`[CGT] falha ao ler redes/${redeAlvo}:`, e);
      if (opcoes && opcoes.estrito) throw e;
      return null;
    }
  }

  function esc(s) {
    if (s === null || s === undefined) return '';
    return String(s).replace(/[&<>"']/g, c => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  function cor(v, fallback) {
    const padrao = fallback || '#999';
    if (typeof v !== 'string') return padrao;
    const s = v.trim();
    if (/^#[0-9a-f]{3,8}$/i.test(s)) return s;
    if (/^rgba?\([\d\s.,%/]+\)$/i.test(s)) return s;
    if (/^[a-z]{3,20}$/i.test(s)) return s;
    return padrao;
  }

  const MOTIVOS = new Map();

  function motivoDe(colecao) {
    return MOTIVOS.get(colecao) || null;
  }

  const VAZIO_TEXTO = {
    sem_rede: {
      icone: 'fi-rr-interrogation',
      titulo: 'Endereço sem rede.',
      corpo: 'Este endereço não aponta para nenhuma rede. Abra o endereço da sua.',
    },
    sem_escopo: {
      icone: 'fi-rr-lock',
      titulo: 'Restrito ao seu papel.',
      corpo: 'Esta lista é do Comitê Administrativo e do Comitê Gestor — não que ela esteja vazia.',
    },
    negado: {
      icone: 'fi-rr-lock',
      titulo: 'Sem permissão para ler.',
      corpo: 'A regra do banco negou esta consulta. Se você deveria ver isto, fale com o Comitê Administrativo.',
    },
    falhou: {
      icone: 'fi-rr-info',
      titulo: 'Não foi possível carregar.',
      corpo: 'A leitura falhou — pode ser a conexão. Recarregue a página.',
    },
    nao_encontrado: {
      icone: 'fi-rr-search-alt',
      titulo: 'Coleção não encontrada.',
      corpo: 'A coleção solicitada não existe nesta rede. Verifique o endpoint configurado.',
    },
  };

  function vazio(el, colecao, oQue) {
    if (!el) return;
    const item = VAZIO_TEXTO[motivoDe(colecao)];
    if (item) {
      el.innerHTML =
        '<div class="cgt-vazio">' +
          '<i class="fi ' + item.icone + '" aria-hidden="true"></i>' +
          '<strong>' + esc(tr(item.titulo)) + '</strong>' +
          '<span>' + esc(tr(item.corpo)) + '</span>' +
        '</div>';
      return;
    }

    el.innerHTML =
      '<p class="cgt-sem-registro">' +
        '<i class="fi fi-rr-folder-open" aria-hidden="true"></i>' +
        '<span>' + esc(tr('Nenhum registro cadastrado')) + '</span>' +
      '</p>';
  }

  function carregando(el, texto) {
    if (!el) return;
    el.innerHTML = '<div class="cgt-carregando">' + esc(texto ? tr(texto) : tr('Carregando…')) + '</div>';
  }

  function moedaParaNumero(txt) {
    const limpo = String(txt || '').trim().replace(/[^\d,.]/g, '');
    if (!/\d/.test(limpo)) return null;

    const virgula = limpo.lastIndexOf(',');
    const ponto = limpo.lastIndexOf('.');
    const sep = Math.max(virgula, ponto);

    let inteiro = limpo;
    let decimal = '';
    if (sep >= 0) {
      const depois = limpo.slice(sep + 1);

      const milhar = depois.length === 3 && !(virgula >= 0 && ponto >= 0);
      if (!milhar) {
        inteiro = limpo.slice(0, sep);
        decimal = depois;
      }
    }
    if (decimal.length > 2) return null;
    inteiro = inteiro.replace(/[.,]/g, '');
    if (!inteiro && !decimal) return null;

    const n = Number((inteiro || '0') + (decimal ? '.' + decimal : ''));
    return isFinite(n) && n >= 0 ? n : null;
  }

  function numeroParaMoeda(n) {
    return Number(n || 0).toLocaleString('pt-BR',
      { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtMoeda(v) {
    return (Number(v) || 0).toLocaleString('pt-br', { style: 'currency', currency: 'BRL' });
  }

  function fmtData(iso) {
    if (!iso) return '—';
    if (typeof iso.toDate === 'function') iso = iso.toDate().toISOString().slice(0, 10);
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso).trim());
    if (m) return m[3] + '/' + m[2] + '/' + m[1];
    const d = new Date(iso);
    return isNaN(d) ? String(iso) : d.toLocaleDateString('pt-br');
  }

  // ── Metas do Plano de Ação ──────────────────────────────────────────────
  // As metas vivem dentro de cada ação, em `indicadores_metas` (importação:
  // titulo/tipo/situacao_atual/meta_2_ano/meta_final) ou em `indicadores`
  // (formulário: nome/natureza/situacao_atual|valor/meta_intermediaria/meta_final).
  // Quantitativos contam com meta numérica > 0; qualitativos, com meta escrita.
  function numMeta(v) {
    if (v === null || v === undefined || v === '') return null;
    const t = String(v).trim();
    const n = Number(t.indexOf(',') >= 0 ? t.replace(/\./g, '').replace(',', '.') : t);
    return Number.isFinite(n) ? n : null;
  }

  function indicadoresDaAcao(a) {
    const imp = Array.isArray(a && a.indicadores_metas) ? a.indicadores_metas : [];
    const form = Array.isArray(a && a.indicadores) ? a.indicadores : [];
    return imp.map(i => ({
      nome: i.titulo || i.nome || '',
      qualitativo: /quali/i.test(String(i.tipo || i.natureza || '')),
      atual: i.situacao_atual,
      meta2: i.meta_2_ano !== undefined ? i.meta_2_ano : i.meta_intermediaria,
      metaFinal: i.meta_final,
      cumprida2: i.cumprida_2_ano === true,
      cumpridaFinal: i.cumprida_final === true,
    })).concat(form.map(i => ({
      nome: i.nome || i.titulo || '',
      qualitativo: String(i.natureza || i.tipo || '').toLowerCase() === 'qualitativo',
      atual: (i.valor !== undefined && i.valor !== null && i.valor !== '') ? i.valor : i.situacao_atual,
      meta2: i.meta_intermediaria !== undefined ? i.meta_intermediaria : i.meta_2_ano,
      metaFinal: i.meta_final !== undefined ? i.meta_final : i.meta_5_ano,
      cumprida2: i.cumprida_2_ano === true,
      cumpridaFinal: i.cumprida_final === true,
    })));
  }

  // Meta atingida? Quantitativo: situação atual >= meta (meta > 0; meta 0 não conta).
  // Qualitativo: conta sempre que houver meta escrita, e só vale como cumprida quando
  // alguém marcar (`cumprida_2_ano` / `cumprida_final` = true no indicador).
  // Devolve null quando o indicador não entra na conta.
  function metaCumprida(i, final) {
    const meta = final ? i.metaFinal : i.meta2;
    if (i.qualitativo) {
      if (meta === null || meta === undefined || String(meta).trim() === '') return null;
      return final ? i.cumpridaFinal : i.cumprida2;
    }
    const m = numMeta(meta);
    if (m === null || m <= 0) return null;
    return (numMeta(i.atual) || 0) >= m;
  }

  function metasDoPlano(planos, marco) {
    const final = /5|final/.test(String(marco || ''));
    let estipuladas = 0;
    let cumpridas = 0;
    (planos || []).forEach(a => {
      if (!a || a.tipo === 'plano_estrategico') return;
      indicadoresDaAcao(a).forEach(i => {
        const ok = metaCumprida(i, final);
        if (ok === null) return;
        estipuladas++;
        if (ok) cumpridas++;
      });
    });
    return {
      metas_estipuladas: estipuladas,
      metas_cumpridas: cumpridas,
      percentual_global: estipuladas ? Math.round(cumpridas / estipuladas * 1000) / 10 : 0,
    };
  }

  window.CGT = {
    metasDoPlano,
    metaCumprida,
    indicadoresDaAcao,
    numMeta,
    PREFIXO,
    get REDE() { return (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || REDE; },
    LAYOUT,
    caminho,
    sessao,
    FAIXA_REDE,
    FAIXA_RESTRITA,
    veTudo,
    podeEscolherEscopo,
    escopoLeitura,
    definirEscopoLeitura,
    escopoDeEscrita,
    carregar,
    carregarDoc,
    configRede,
    esc,
    cor,
    vazio,
    moedaParaNumero,
    numeroParaMoeda,
    motivoDe,
    papelLabel,
    carregando,
    fmtMoeda,
    fmtData,
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('click', (ev) => {
      const clicado = ev.target && ev.target.closest
        ? ev.target.closest('details.tb-export-menu')
        : null;
      document.querySelectorAll('details.tb-export-menu[open]').forEach((m) => {
        if (m !== clicado) m.open = false;
      });

      const linkArq = ev.target && ev.target.closest
        ? ev.target.closest('a[href^="/api/files/"], a[href^="/uploads/"]')
        : null;
      if (!linkArq || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;

      ev.preventDefault();
      const url = linkArq.getAttribute('href');
      fetch(url, { credentials: 'same-origin' })
        .then((res) => {
          if (res.status === 401) throw new Error('Sessão não autenticada para abrir este documento.');
          if (!res.ok) throw new Error('Falha ao carregar arquivo (' + res.status + ').');
          return res.blob();
        })
        .then((blob) => {
          const objUrl = URL.createObjectURL(blob);
          const nomeDownload = linkArq.getAttribute('download');
          if (nomeDownload) {
            const tmp = document.createElement('a');
            tmp.href = objUrl;
            tmp.download = nomeDownload;
            document.body.appendChild(tmp);
            tmp.click();
            tmp.remove();
          } else {
            window.open(objUrl, '_blank', 'noopener');
          }
          setTimeout(() => URL.revokeObjectURL(objUrl), 60000);
        })
        .catch((err) => alert(err.message || 'Não foi possível abrir o arquivo.'));
    });
  }
})();
