
(function () {
  'use strict';

  const PREFIXO = 'cgt_';

  const LAYOUT = 'por_rede';

  const REDE = window.CGT_ROTAS.rede();

  let _db = null;
  let _initPromise = null;

  async function firestore() {
    if (_db) return _db;
    if (!_initPromise) {
      _initPromise = (async () => {
        const { db } = await import('/assets/js/firebase-config.js');
        _db = db;
        return _db;
      })();
    }
    return _initPromise;
  }

  const PAPEL_LABEL = {
    comite_administrativo: 'Comitê Administrativo',
    comite_gestor: 'Comitê Gestor',
    comite_gestor_prpg: 'Comitê Gestor PRPG',
    comite_gestor_ri: 'Comitê Gestor RI',
    coord_tema: 'Coordenação de Tema',
    coord_projeto: 'Coordenação de Projeto',
    representante_ppg: 'Representante de PPG',
    plataforma: 'Plataforma',
  };

  function papelLabel(id) {
    const k = String(id == null ? '' : id).trim();
    return PAPEL_LABEL[k] || k;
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

    if (FAIXA_RESTRITA.has(c)) return null;

    if (s.papel === 'coord_tema' && s.tema_id) {
      return [where('tema', '==', s.tema_id)];
    }

    if (s.papel === 'coord_projeto') {
      if (TEM_PROJETO.has(c) && s.projeto_id) {
        return [where('projeto_id', '==', s.projeto_id)];
      }
      if (s.tema_id) return [where('tema', '==', s.tema_id)];
    }

    console.warn(`[CGT] papel sem regra de escopo: ${s.papel} — ${c} nao carregada.`);
    return null;
  }

  function escopoDeEscrita(colecao, s) {
    const c = curto(colecao);
    if (!s) return null;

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

    if (s.papel === 'coord_projeto') {

      if (TEM_PROJETO.has(c) && s.projeto_id) {
        return s.tema_id
          ? { projeto_id: s.projeto_id, tema: s.tema_id }
          : { projeto_id: s.projeto_id };
      }
      if (s.tema_id) return { tema: s.tema_id };
    }

    return null;
  }

  function comMotivo(colecao, motivo) {
    MOTIVOS.set(colecao, motivo);
    return [];
  }

  async function carregar(colecao, opcoes) {
    const redeAlvo = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || REDE;
    if (!redeAlvo) return comMotivo(colecao, 'sem_rede');
    const c = curto(colecao);
    const token = localStorage.getItem('cgt_token');
    try {
      const res = await fetch(`/api/${encodeURIComponent(redeAlvo)}/${encodeURIComponent(c)}`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      });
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
        itens = data;
      } else if (data && Array.isArray(data.documentos)) {
        itens = data.documentos.map(d => ({ id: d.id, ...(d.dados || {}) }));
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
    const token = localStorage.getItem('cgt_token');
    try {
      const res = await fetch(`/api/${encodeURIComponent(redeAlvo)}/${encodeURIComponent(c)}/${encodeURIComponent(docId)}`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {},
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
    const token = localStorage.getItem('cgt_token');
    try {
      const res = await fetch(`/api/redes/${encodeURIComponent(redeAlvo)}`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {},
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
    const t = VAZIO_TEXTO[motivoDe(colecao)];
    if (t) {
      el.innerHTML =
        '<div class="cgt-vazio">' +
          '<i class="fi ' + t.icone + '" aria-hidden="true"></i>' +
          '<strong>' + esc(t.titulo) + '</strong>' +
          '<span>' + esc(t.corpo) + '</span>' +
        '</div>';
      return;
    }

    el.innerHTML =
      '<p class="cgt-sem-registro">' +
        '<i class="fi fi-rr-folder-open" aria-hidden="true"></i>' +
        '<span>Nenhum registro cadastrado</span>' +
      '</p>';
  }

  function carregando(el, texto) {
    if (!el) return;
    el.innerHTML = '<div class="cgt-carregando">' + esc(texto || 'Carregando…') + '</div>';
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

  window.CGT = {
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
    });
  }
})();
