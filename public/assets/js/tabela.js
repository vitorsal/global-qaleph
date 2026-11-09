/**
 * tabela.js — Tabela de coleção, uma vez só.
 *
 * As telas novas (as 7 dimensões, orçamento, instrumentos, configurações)
 * mostram a mesma coisa com dados diferentes: cabeçalho, linhas, busca, e
 * export. Escrever isso quatro vezes seria escrever o mesmo bug quatro vezes.
 *
 *     CGT_TABELA.render(host, {
 *       colecao: 'convenios',
 *       titulo:  'Convênios internacionais',
 *       docs:    [...],
 *       colunas: [{ campo: 'titulo', label: 'Convênio', tipo: 'texto' }],
 *       detalhe: 'convenios',        // módulo com a visão completa, opcional
 *       // O que seria um registro ali, em portugues de quem usa a tela.
 *       // NAO a lista de campos do schema: 'documento', 'cita_capes' e
 *       // 'campos_valores' sao vocabulario de quem escreveu o banco.
 *       vazioDica: 'um convênio por parceiro, com o país e o objeto',
 *       vazioSilencioso: true,       // a tela já avisou no alto, opcional
 *     });
 *
 * Tipos de coluna: texto (padrão), numero, data, badge, sim_nao, lista, link.
 * Todo valor passa por CGT.esc() antes de virar HTML — quem escreve na coleção
 * é um conjunto diferente de quem lê.
 *
 * Cadastro: passando `sessao`, cada bloco ganha um botão discreto "Cadastrar",
 * ao lado de CSV/XLSX e com a mesma classe. `cadastroAberto: true` faz o
 * painel já nascer aberto — é o que a tela pede quando ela acabou de gravar e
 * está redesenhando o bloco (ver adiante). Os campos saem de CGT_CAMPOS —
 * derivado da planilha de schema, só com o que é digitado à mão. O botão só
 * aparece quando a coleção tem campos digitáveis E quem está olhando pode
 * gravar nela; `aoSalvar` recarrega a tela.
 */
(function () {
  'use strict';

  const { esc } = window.CGT;

  const LIMITE_INICIAL = 10;

  // Uma tela chega a ter cinco blocos, e dois deles podem ser da mesma colecao
  // (`curriculo_internacional` aparece tres vezes na Dimensao 3). O contador da
  // ao painel de cada bloco um id proprio, sem o qual `aria-controls` apontaria
  // todos para o primeiro.
  let seq = 0;
  const ESTADO_COLAPSO_BLOCO = {};

  /* ---------- Formatação de valor ---------- */

  function fmtData(v) {
    if (!v) return '—';
    if (v && typeof v.toDate === 'function') v = v.toDate().toISOString().slice(0, 10);
    const m = String(v).match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);
    if (!m) return String(v);
    return m[3] ? `${m[3]}/${m[2]}/${m[1]}` : `${m[2]}/${m[1]}`;
  }

  function fmtNumero(v) {
    if (v === null || v === undefined || v === '') return '—';
    const n = Number(v);
    return isFinite(n) ? n.toLocaleString('pt-br') : String(v);
  }

  /** Rótulo legível de um enum em snake_case. */
  /* ---------- Diagnostico e acompanhamento, pela data ---------- */

  /**
   * O ultimo ano que conta como diagnostico.
   *
   * O Anexo III pede o passivo "dos ultimos 8 anos (2017 a 2024)"; a Rede
   * estendeu ate' 2025. De 2026 em diante e' acompanhamento — o que ela faz
   * durante o programa.
   *
   * NAO ha formulario separado para o diagnostico, e e' o ponto do desenho:
   * cadastra-se a parceria, a cotutela, a mobilidade com a DATA REAL delas, e
   * a data classifica. Uma parceria assinada em 2019 entra pela mesma tela e
   * conta no historico. Assim as contagens que o edital pede sao APURADAS, e
   * nao declaradas — que e' a diferenca entre um numero que se confere e um
   * que se acredita.
   */
  const ANO_CORTE = 2025;

  /**
   * O ano de um valor de data: 'AAAA-MM-DD', 'AAAA-MM', 'AAAA' ou o ano cru.
   *
   * A expressao exige a FORMA inteira, e nao os quatro primeiros digitos. Com
   * `/^(\d{4})/` solto, `999999` virava o ano 9999 e caia no acompanhamento —
   * qualquer numero comprido no campo errado viraria uma data plausivel, e o
   * registro mudava de lado da contagem sem ninguem ver.
   *
   * `toDate` cobre o Timestamp do Firestore. As colecoes daqui guardam data
   * como texto, mas uma que guarde objeto cairia inteira em "sem data" — e
   * "sem data" e' o balde que existe para o caso raro, nao para uma colecao.
   */
  function anoDe(v) {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v === 'object' && typeof v.toDate === 'function') {
      const d = v.toDate();
      return d && isFinite(d.getTime()) ? d.getFullYear() : null;
    }
    const t = String(v).trim();
    // Intervalos de anos: '2017-2024', '2017–2024', '2017/2024'
    const mIntervalo = /^(\d{4})\s*[-–/]\s*(\d{4})$/.exec(t);
    if (mIntervalo) {
      const fim = Number(mIntervalo[2]);
      if (isFinite(fim) && fim >= 1900 && fim <= 2200) return fim;
      const ini = Number(mIntervalo[1]);
      if (isFinite(ini) && ini >= 1900 && ini <= 2200) return ini;
    }
    // Caso de 8 dígitos concatenados: '20172024'
    const mConcat = /^(\d{4})(\d{4})$/.exec(t);
    if (mConcat) {
      const fim = Number(mConcat[2]);
      if (isFinite(fim) && fim >= 1900 && fim <= 2200) return fim;
    }
    const m = /^(\d{4})(?:$|-\d{2}(?:$|-\d{2}))/.exec(t);
    const n = m ? Number(m[1]) : Number(t);
    return (isFinite(n) && n >= 1900 && n <= 2200) ? n : null;
  }

  /**
   * Separa os documentos pela data que o bloco declarou em `campoData`.
   *
   * Sem `campoData`, nao ha separacao: a colecao nao e' das que o Anexo III
   * conta por periodo, e inventar um corte nela seria dividir o que ninguem
   * pediu para dividir.
   *
   * Documento SEM data cai em `sem` — nao no acompanhamento. Chutar o lado de
   * um registro sem data e' escolher por ele, e o numero sai errado sem que
   * ninguem veja; separado, ele aparece e alguem completa.
   */
  function porPeriodo(docs, campoData) {
    const saida = { diagnostico: [], acompanhamento: [], sem: [] };
    if (!campoData) return saida;
    for (const d of (docs || [])) {
      const ano = anoDe(d && d[campoData]);
      if (ano === null) saida.sem.push(d);
      else if (ano <= ANO_CORTE) saida.diagnostico.push(d);
      else saida.acompanhamento.push(d);
    }
    return saida;
  }

  /**
   * As derivacoes que um bloco pode pedir, por nome.
   *
   * `regiaoDoPais` tira a regiao — e o balde BRICS — do pais ja' informado.
   * Devolver `{}` quando nao se reconhece o pais e' de proposito: melhor
   * gravar sem regiao, e alguem ver o vazio, do que gravar uma regiao chutada
   * que ninguem confere.
   */
  const DERIVACOES = {
    regiaoDoPais: async (dados) => {
      if (!window.CGT_LISTAS || !window.CGT_LISTAS.regiaoDoPais) return {};
      const reg = await window.CGT_LISTAS.regiaoDoPais(dados.pais);
      return reg ? { regiao: reg } : {};
    },
    convenioCooperacao: async (dados) => {
      const saida = {};
      const paisNome = String((dados && dados.pais) || '').trim();

      // 1. Inferir região, brics, regiao_geografica e iso3 a partir do país
      if (paisNome) {
        let paisObj = null;
        if (window.CGT_LISTAS && typeof window.CGT_LISTAS.paises === 'function') {
          try {
            const listaPaises = await window.CGT_LISTAS.paises();
            const cp = String(paisNome).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
            paisObj = (listaPaises || []).find(p => {
              const np = String(p.nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
              const ne = String(p.nome_en || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
              const iso = String(p.iso3 || '').toUpperCase();
              return np === cp || ne === cp || iso === paisNome.toUpperCase();
            });
          } catch (_) {}
        }
        if (paisObj) {
          saida.regiao = paisObj.regiao || '';
          saida.regiao_geografica = String(paisObj.regiao || '').toUpperCase();
          saida.brics = !!paisObj.brics;
          saida.pais_iso3 = paisObj.iso3 || '';
          saida.pais = paisObj.nome || paisNome;
        } else if (window.CGT_LISTAS && typeof window.CGT_LISTAS.regiaoDoPais === 'function') {
          const reg = await window.CGT_LISTAS.regiaoDoPais(paisNome);
          if (reg) {
            saida.regiao = reg;
            saida.regiao_geografica = String(reg).toUpperCase();
            saida.brics = (reg === 'brics');
          }
        }
      }

      // 2. Inferir status e status_vigencia a partir da data de fim
      const hojeIso = new Date().toISOString().slice(0, 10);
      const fimRaw = String((dados && (dados.fim || dados.data_fim)) || '').trim();
      let fimIso = '';
      if (fimRaw) {
        const mIso = /^(\d{4})-(\d{2})-(\d{2})/.exec(fimRaw);
        const mBr = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(fimRaw);
        const mAno = /^(\d{4})/.exec(fimRaw);
        if (mIso) fimIso = `${mIso[1]}-${mIso[2]}-${mIso[3]}`;
        else if (mBr) fimIso = `${mBr[3]}-${mBr[2]}-${mBr[1]}`;
        else if (mAno) fimIso = `${mAno[1]}-12-31`;
      }

      if (fimIso && fimIso < hojeIso) {
        saida.status = 'encerrado';
        saida.status_vigencia = 'encerrado';
        saida.vigente = false;
      } else {
        saida.status = 'ativo';
        saida.status_vigencia = 'vigente';
        saida.vigente = true;
      }

      // 3. Compatibilidade e espelhamento de campos
      if (dados && dados.instituicao_id) {
        saida.ies = dados.instituicao_id;
      }
      if (dados && dados.nome_parceiro) {
        saida.instituicao = dados.nome_parceiro;
        saida.titulo = dados.nome_parceiro + (dados.tipo_parceria ? ' — ' + dados.tipo_parceria : '');
      }
      if (dados && dados.tema_id) {
        saida.tema = dados.tema_id;
      }
      if (dados && dados.beneficiados_cotutela != null) {
        saida.beneficiarios_cotutela = Number(dados.beneficiados_cotutela) || 0;
      }
      if (dados && dados.beneficiarios_mobilidade != null) {
        saida.beneficiarios = Number(dados.beneficiarios_mobilidade) || 0;
      }

      return saida;
    },
  };

  function rotulo(v) {
    return String(v).replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase());
  }

  /**
   * Objeto e array viram texto curto. A tabela é panorama: quem precisa do
   * conteúdo inteiro abre o módulo de detalhe ou baixa a planilha.
   */
  function achatar(v) {
    if (v === null || v === undefined) return '';
    if (Array.isArray(v)) return v.map(achatar).filter(Boolean).join(', ');
    if (typeof v === 'object') {
      if (typeof v.toDate === 'function') return v.toDate().toISOString().slice(0, 10);
      const chaves = Object.keys(v);
      if (!chaves.length) return '';
      return chaves.slice(0, 3).map(k => `${k}: ${achatar(v[k])}`).join('; ')
           + (chaves.length > 3 ? '…' : '');
    }
    return String(v);
  }

  const ALIASES = {
    parceiro: ['nome_parceiro', 'nome_entidade', 'nome_organizacao', 'instituicao', 'instituicao_id'],
    instituicao: ['nome_parceiro', 'nome_entidade', 'nome_organizacao', 'instituicao_id', 'ies'],
    nome_parceiro: ['nome_organizacao', 'nome_entidade', 'instituicao', 'parceiro'],
    nome_organizacao: ['nome_entidade', 'nome_parceiro', 'parceiro', 'instituicao'],
    nome_entidade: ['nome_organizacao', 'nome_parceiro', 'parceiro', 'instituicao'],
    objeto: ['descricao', 'justificativa', 'tipo_parceria', 'tipo_entidade'],
    descricao: ['objeto', 'justificativa', 'tipo_parceria'],
    tipo: ['tipo_parceria', 'tipo_entidade', 'tipo_parceiro'],
    tipo_parceria: ['tipo', 'tipo_entidade'],
    tipo_parceiro: ['tipo_entidade', 'tipo_parceria', 'tipo'],
    tipo_entidade: ['tipo_parceiro', 'tipo_parceria', 'tipo'],
    resultado: ['justificativa', 'descricao', 'impactos_obtidos_esperados', 'resultados_obtidos_esperados'],
    justificativa: ['resultado', 'descricao', 'objeto'],
    titulo: ['references', 'descricao', 'nome', 'titulo_producao'],
    references: ['titulo', 'descricao'],
    periodico: ['fonte', 'veiculo'],
    veiculo: ['fonte', 'periodico'],
    fonte: ['periodico', 'veiculo'],
    data: ['ano', 'data_inicio', 'data_publicacao'],
    inicio: ['data_inicio'],
    fim: ['data_fim'],
    data_inicio: ['inicio'],
    data_fim: ['fim'],
    instituicao_id: ['ies'],
    ies: ['instituicao_id'],
  };

  function dataFimComparavel(v) {
    if (!v) return '';
    if (typeof v === 'object') {
      if (typeof v.toDate === 'function') {
        const d = v.toDate();
        return d && isFinite(d.getTime()) ? d.toISOString().slice(0, 10) : '';
      }
      const sec = v.seconds ?? v._seconds;
      if (typeof sec === 'number') {
        return new Date(sec * 1000).toISOString().slice(0, 10);
      }
    }
    const s = String(v).trim();
    let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    m = /^(\d{4})-(\d{2})$/.exec(s);
    if (m) return `${m[1]}-${m[2]}-31`;
    m = /^(\d{4})$/.exec(s);
    if (m) return `${m[1]}-12-31`;
    m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
    if (m) return `${m[3]}-${m[2]}-${m[1]}`;
    m = /^(\d{2})\/(\d{4})$/.exec(s);
    if (m) return `${m[2]}-${m[1]}-31`;
    return '';
  }

  function ehVigente(doc, campoFim) {
    if (!doc) return false;
    if (doc.vigente === false) return false;
    const st = String(doc.status || '').trim().toLowerCase();
    if (['encerrado', 'vencido', 'cancelada', 'cancelado', 'suspenso', 'suspensa'].includes(st)) {
      return false;
    }
    if (doc.vigente === true) return true;
    const rawFim = valorBruto(doc, campoFim || 'fim');
    const fimIso = dataFimComparavel(rawFim);
    if (!fimIso) {
      return st !== 'em_negociacao';
    }
    const hojeIso = new Date().toISOString().slice(0, 10);
    return fimIso >= hojeIso;
  }

  function valorBruto(doc, campo) {
    if (!doc) return undefined;
    let v;
    if (campo.indexOf('.') < 0) {
      v = doc[campo];
    } else {
      v = campo.split('.').reduce((a, k) => (a === null || a === undefined ? a : a[k]), doc);
    }
    if (v !== undefined && v !== null && v !== '') return v;

    const aliases = ALIASES[campo];
    if (aliases) {
      for (let i = 0; i < aliases.length; i++) {
        const alt = doc[aliases[i]];
        if (alt !== undefined && alt !== null && alt !== '') return alt;
      }
    }
    return v;
  }

  /**
   * O endereço que pode virar `href`, ou vazio.
   *
   * Só http(s). Quem escreve nestas coleções é membro da rede, e não a
   * plataforma: um `javascript:` gravado num campo de link viraria código
   * rodando na origem da tela para quem clicasse em "abrir". A mesma trava já
   * existia em `urlSegura()` na tela de Comunicação, que desenha os links dela
   * à mão; aqui ela desce para a tabela, que é por onde TODAS as outras telas
   * mostram link vindo do banco.
   */
  const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  function urlSegura(v) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      v = v.id || v.arquivo_id || v.arquivo || v.url || v.caminho || '';
    }
    const s = String(v == null ? '' : v).trim();
    if (!s) return '';
    if (RE_UUID.test(s)) return '/api/files/' + s;
    if (/^\/(api\/files|uploads)\//i.test(s)) return s;
    return /^https?:\/\//i.test(s) ? s : '';
  }

  function celulaHTML(doc, col) {
    const v = valorBruto(doc, col.campo);
    const attrCampo = ' data-campo="' + esc(col.campo) + '"';
    switch (col.tipo) {
        case 'ano': {
            if (v === null || v === undefined || v === '') return '<td' + attrCampo + '>—</td>';
            const s = String(v).trim();
            const mInt = /^(\d{4})\s*[-–/]\s*(\d{4})$/.exec(s);
            if (mInt) return '<td' + attrCampo + ' class="tb-num">' + esc(mInt[1] + '–' + mInt[2]) + '</td>';
            const mConcat = /^(\d{4})(\d{4})$/.exec(s);
            if (mConcat) return '<td' + attrCampo + ' class="tb-num">' + esc(mConcat[1] + '–' + mConcat[2]) + '</td>';
            const mDate = /^(\d{4})(?:-\d{2})/.exec(s);
            if (mDate) return '<td' + attrCampo + ' class="tb-num">' + esc(mDate[1]) + '</td>';
            return '<td' + attrCampo + ' class="tb-num">' + esc(s.replace(/\D/g, '') || s) + '</td>';
        }
        case 'numero': {
            if (col.campo === 'ano' || col.campo === 'ano_referencia' || col.campo === 'exercicio') {
                if (v === null || v === undefined || v === '') return '<td' + attrCampo + '>—</td>';
                const s = String(v).trim();
                const mInt = /^(\d{4})\s*[-–/]\s*(\d{4})$/.exec(s);
                if (mInt) return '<td' + attrCampo + ' class="tb-num">' + esc(mInt[1] + '–' + mInt[2]) + '</td>';
                const mConcat = /^(\d{4})(\d{4})$/.exec(s);
                if (mConcat) return '<td' + attrCampo + ' class="tb-num">' + esc(mConcat[1] + '–' + mConcat[2]) + '</td>';
                const mDate = /^(\d{4})(?:-\d{2})/.exec(s);
                if (mDate) return '<td' + attrCampo + ' class="tb-num">' + esc(mDate[1]) + '</td>';
                return '<td' + attrCampo + ' class="tb-num">' + esc(s.replace(/\D/g, '') || s) + '</td>';
            }
            return '<td' + attrCampo + ' class="tb-num">' + esc(fmtNumero(v)) + '</td>';
        }
        case 'data':
            return '<td' + attrCampo + ' class="tb-data">' + esc(fmtData(v)) + '</td>';
        case 'sim_nao': {
            let val = v;
            if ((val === null || val === undefined || val === '') && col.campo === 'coautoria') {
                if (doc.coautoria_internacional != null) val = doc.coautoria_internacional;
                else if (doc.references && /coautoria/i.test(doc.references)) val = true;
            }
            const positivo = val === true || val === 'sim' || val === 'true' || val === 'internacional'
                || (val && typeof val === 'object' && Object.keys(val).length > 0);
            if (val === null || val === undefined || val === '') return '<td' + attrCampo + '>—</td>';
            return '<td' + attrCampo + '>' + (positivo
                ? '<span class="tb-badge tb-ok">sim</span>'
                : '<span class="tb-badge tb-neutro">não</span>') + '</td>';
        }
        case 'badge':
            if (v === null || v === undefined || v === '') return '<td' + attrCampo + '>—</td>';
            return '<td' + attrCampo + ' class="tb-badge-cell"><span class="tb-badge tb-' + esc(String(v).replace(/[^a-z0-9_-]/gi, '')) + '">'
                 + esc(rotulo(v)) + '</span></td>';
        case 'link': {
            if (!v || (Array.isArray(v) && !v.length)) return '<td' + attrCampo + '>—</td>';
            if (Array.isArray(v)) {
                const links = v.map((item, idx) => {
                    const u = urlSegura(item);
                    const rot = v.length > 1 ? 'abrir ' + (idx + 1) : 'abrir';
                    return u
                        ? '<a class="tb-link" href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(rot) + '</a>'
                        : esc(String(item).trim());
                }).filter(Boolean);
                return '<td' + attrCampo + '>' + (links.length ? links.join(' · ') : '—') + '</td>';
            }
            // O que não passa por `urlSegura` não some: aparece como texto,
            // escapado. Sumir esconderia de quem cadastrou que o endereço está
            // errado, e o campo continuaria vazio na auditoria seguinte.
            const url = urlSegura(v);
            if (!url) return '<td' + attrCampo + '>' + esc(String(v).trim()) + '</td>';
            return '<td' + attrCampo + '><a class="tb-link" href="' + esc(url) + '" target="_blank" rel="noopener">abrir</a></td>';
        }
        default: {
            if (col.campo === 'recursos' && Array.isArray(v)) {
                const MAPA_RECURSOS = {
                    centro_apoio: 'Apoio a estrangeiros',
                    coil: 'COIL',
                    plataformas: 'Plataformas de intercâmbio',
                    repositorios: 'Repositórios internacionais',
                    prog_mobilidade: 'Programas de mobilidade',
                    delegacoes: 'Apoio a delegações',
                    imersao: 'Imersão cultural',
                    boas_vindas: 'Boas-vindas/instrucionais',
                };
                const s = v.map(k => MAPA_RECURSOS[k] || rotulo(k)).join(', ');
                return '<td' + attrCampo + '>' + (s ? esc(s) : '—') + '</td>';
            }
            const s = achatar(v);
            return '<td' + attrCampo + '>' + (s ? esc(s) : '—') + '</td>';
        }
    }
  }

  /* ---------- Render ---------- */

  /**
   * O recorte do bloco.
   *
   * Quando a taxonomia está carregada, quem decide é ela: `registro` ausente é
   * inferido pelo formato do documento, e um evento importado sem o campo
   * continua aparecendo na Dimensão 4 em vez de sumir de todas as sete. Sem a
   * taxonomia (Orçamento, Instrumentos, Configurações também usam esta tabela)
   * a comparação é a literal de sempre.
   */
  function aplicarFiltro(docs, filtro) {
    if (!filtro) return docs;
    if (window.CGT_BLOCO_CASA) {
      return docs.filter(d => window.CGT_BLOCO_CASA(d, filtro));
    }
    return docs.filter(d => String(valorBruto(d, filtro.campo) || '') === filtro.valor);
  }

  function busca(docs, termo, colunas) {
    if (!termo) return docs;
    const t = termo.toLowerCase();
    return docs.filter(d => colunas.some(c =>
        achatar(valorBruto(d, c.campo)).toLowerCase().indexOf(t) >= 0));
  }

  /* ---------- Cadastro manual ---------- */

  /**
   * Descreve o botao de cadastro deste bloco, ou null quando nao cabe um.
   *
   * Tres coisas precisam ser verdade ao mesmo tempo: a colecao tem campos
   * digitaveis no catalogo (o que exclui `membros`, `projetos` e o que so' vem
   * de API), a pessoa pode gravar nela, e — quando a tabela filtra por um
   * campo — o registro novo nasce com aquele filtro fixado, senao ele some da
   * lista onde acabou de ser criado.
   */
  function cadastroDoBloco(cfg, sessao) {
    if (!window.CGT_FORM || !window.CGT_CAMPOS_DE || !cfg.colecao) return null;
    // A tela pode dizer que ali nao se cadastra, mesmo podendo. E' o caso de
    // `beneficiarios` em Configuracoes: a pessoa entra no sistema pela tela de
    // Pedidos, cadastrada por quem coordena o tema ou o projeto que a banca.
    // Dois caminhos de entrada para a mesma pessoa produziriam duas fichas.
    if (cfg.semCadastro) return null;

    // `curriculo_internacional` guarda ies, disciplina, curso e evento na mesma
    // colecao, com campos diferentes por variante — e' o `registro` do filtro
    // que diz qual delas esta sendo criada.
    const variante = cfg.filtro && cfg.filtro.campo === 'registro'
      ? cfg.filtro.valor : null;
    // Sem catalogo, o bloco pode se declarar inteiro.
    //
    // `cadastro-campos.js` e' GERADO da planilha de schema, entao colecao nova
    // nasce fora dele — e nascia sem formulario nenhum, porque este `return`
    // desistia antes de olhar o que o bloco pediu. Era o que faltava para
    // `cotutelas` e `projetos_cooperacao` existirem: as duas sao do Anexo III e
    // nao da planilha, que descreve o que ja' havia.
    //
    // `titulo` cai para o do bloco quando nao ha catalogo: quem poe o verbo e'
    // quem chama ("Cadastrar" + o substantivo), e sem catalogo o substantivo
    // so' pode vir da taxonomia.
    const catalogo = window.CGT_CAMPOS_DE(cfg.colecao, variante)
      || (cfg.cadastro && cfg.cadastro.campos
          ? { titulo: cfg.cadastro.titulo || cfg.titulo || cfg.colecao, campos: [] }
          : null);
    if (!catalogo) return null;

    const escopo = window.CGT.escopoDeEscrita(cfg.colecao, sessao);
    if (!escopo) return null;

    const fixos = Object.assign({}, escopo);
    if (cfg.filtro) fixos[cfg.filtro.campo] = cfg.filtro.valor;

    // `ordem` e' chave de exibicao, nao dado: ninguem deveria digitar em que
    // posicao da lista o registro entra. E nao e' opcional — `convenios`,
    // `riscos`, `dimensoes` e `dimensoes_baseline` sao lidas com
    // orderBy('ordem'), e o Firestore descarta em silencio o documento que nao
    // tenha o campo ordenado. Sem isto o registro seria gravado com sucesso e
    // sumiria da tela onde acabou de ser criado.
    if (catalogo.campos.some(c => c.nome === 'ordem')) {
      const maior = (cfg.docs || []).reduce(
        (m, d) => Math.max(m, Number(d.ordem) || 0), 0);
      fixos.ordem = maior + 1;
    }

    // Campo decidido pelo vinculo ou pelo filtro nao se digita: ou a pessoa
    // repetiria o que a tela ja sabe, ou escreveria outra coisa e a regra
    // negaria a gravacao sem ela entender por que.
    const campos = catalogo.campos.filter(c => !(c.nome in fixos));

    // ── O bloco pode dizer o que se pede, e o que so' fica disponivel ──
    //
    // Sem `cfg.cadastro`, a frente do formulario e' o catalogo inteiro: tudo o
    // que a planilha marcou `frente`, mais tudo o que a tabela mostra. Numa
    // colecao como `convenios` isso da' DEZOITO campos a' vista para cadastrar
    // um convenio, e o formulario deixa de ser formulario e vira parede.
    //
    // Com ele, o bloco declara os poucos que a tela cobra, na ordem em que se
    // pergunta. O resto NAO some: desce para "Outros campos" e perde a
    // obrigatoriedade. "Nao cobrar" e "nao existir" sao coisas diferentes —
    // `tema`, por exemplo, e' a chave de escopo do convenio, e um convenio sem
    // ele fica invisivel para quem coordena aquele tema.
    //
    // `ajustes` reescreve rotulo, tipo e opcoes de um campo, e tambem CRIA o
    // que o catalogo nao tem: a planilha exclui `object[]` de proposito, e e'
    // essa a forma de que a lista de instituicoes precisa.
    const cad = cfg.cadastro;

    // `ajustes` SEM `campos`: o bloco corrige um campo e nao redesenha o resto.
    //
    // Nasceu do tipo de evento no campus, a que faltava "reuniao das redes" —
    // o Anexo II a nomeia junto com seminario e congresso. Acrescentar um valor
    // ao enum nao e' motivo para declarar os dezessete campos daquele
    // formulario, e o catalogo nao pode ser editado a mao: e' gerado da
    // planilha de schema.
    if (cad && cad.ajustes && !cad.campos) {
      return {
        campos: campos.map(c => Object.assign({}, c, cad.ajustes[c.nome] || {})),
        fixos: fixos,
        titulo: catalogo.titulo,
        principais: (cfg.colunas || []).map(c => c.campo),
      };
    }

    if (cad && cad.campos) {
      const porNome = {};
      campos.forEach(c => { porNome[c.nome] = c; });
      const ajustes = cad.ajustes || {};
      const exigidos = new Set(cad.obrigatorios || []);
      // Campo ja' decidido pelo vinculo sai da lista: pedir de novo o que
      // `fixos` carimba e' pedir o que a tela sabe, e a resposta seria ignorada.
      const pedidos = cad.campos.filter(n => !(n in fixos));

      const frente = pedidos.map(nome => Object.assign(
        { nome: nome, label: rotulo(nome) },
        porNome[nome] || {},
        ajustes[nome] || {},
        { obrigatorio: exigidos.has(nome) }));

      // Sem `frente` e sem `obrigatorio`, para `separar()` os deixar na gaveta.
      // O primeiro e' o que os trazia de volta a' tona: a marca vem da planilha,
      // que descreve o campo e nao sabe em que tela ele esta' sendo pedido.
      const naFrente = new Set(pedidos);
      const resto = (cad.exclusivo || cad.semResto)
        ? []
        : campos.filter(c => !naFrente.has(c.nome)).map(
            c => Object.assign({}, c, ajustes[c.nome] || {},
              { obrigatorio: false, frente: false }));

      // GAVETA DECLARADA, para colecao que nao tem catalogo.
      //
      // A gaveta acima se monta do que sobra do catalogo gerado — e colecao
      // nova nao tem catalogo, entao ela nascia vazia e TUDO ia para a frente.
      // O formulario de governanca pede dezesseis campos; treze deles sao
      // comprovante, contagem e ressalva, e por' os dezesseis a' vista repete
      // exatamente a queixa que enxugou a tela de movimentacoes.
      //
      // `cadastro.gaveta` e' a mesma lista de `cadastro.campos`, do outro lado
      // da dobra. Nunca obrigatorio: o que a tela esconde ela nao pode exigir.
      const naGaveta = (cad.exclusivo || cad.semResto)
        ? []
        : (cad.gaveta || []).filter(n => !(n in fixos) && !naFrente.has(n));
      const guardados = naGaveta.map(nome => Object.assign(
        { nome: nome, label: rotulo(nome) },
        porNome[nome] || {},
        ajustes[nome] || {},
        { obrigatorio: false, frente: false }));

      // O guarda de "nao sobrou o que perguntar" mora aqui embaixo, e nao
      // antes do bloco: colecao NOVA nao tem catalogo, entao `campos` nasce
      // vazio e o guarda antigo matava o cadastro justo no caso que este
      // caminho existe para atender. Foi o que aconteceu com `cotutelas` e
      // `projetos_cooperacao`: o bloco declarava nove campos e a tela nao
      // mostrava botao nenhum.
      if (!frente.length) return null;

      return {
        campos: frente.concat(resto).concat(guardados),
        fixos: fixos,
        // O bloco pode dizer COMO SE CHAMA o que ele cadastra, e o catálogo
        // fica de reserva. O catálogo nomeia a coleção pelo que ela guarda no
        // conjunto do sistema — `comunicacao_ppgs` é "página de PPG", porque é
        // o inventário de páginas traduzidas do Item 12.1.12.b —, e um bloco
        // que pede nome, IES e endereço está cadastrando o PROGRAMA. "Cadastrar
        // página de PPG" manda procurar uma página onde se digita um programa.
        titulo: cad.titulo || catalogo.titulo,
        principais: (cad.exclusivo || cad.semResto) ? frente.map(c => c.nome) : pedidos,
        exclusivo: !!(cad.exclusivo || cad.semResto),
      };
    }

    if (!campos.length) return null;

    return {
      campos: campos,
      fixos: fixos,
      // So' o substantivo. Quem poe o verbo e' quem chama — na tabela e'
      // "Cadastrar", no bloco de texto e' "Editar" ou "Preencher".
      titulo: catalogo.titulo,
      principais: (cfg.colunas || []).map(c => c.campo),
    };
  }

  function render(host, cfg) {
    if (!host) return;
    const colunas = cfg.colunas || [];
    const todos = aplicarFiltro(cfg.docs || [], cfg.filtro);

    const isColapsavel = !!cfg.colapsavel;
    const chaveColapso = (cfg.colecao || '') + '_' + (host.id || '');
    const colapsadoSalvo = chaveColapso ? ESTADO_COLAPSO_BLOCO[chaveColapso] : undefined;
    const colapsadoInicial = colapsadoSalvo !== undefined
        ? colapsadoSalvo
        : (cfg.colapsadoPadrao !== undefined ? !!cfg.colapsadoPadrao : false);

    // `periodo` nasce vazio: sem escolha, a lista mostra tudo. Abrir filtrada
    // esconderia registro de quem nem sabe que ha' filtro.
    const estado = { termo: '', pagina: 1, porPagina: LIMITE_INICIAL, acumulado: false,
                     cadastroAberto: false, periodo: '',
                     anoInicio: '', ies: '', pais: '', vigente: false,
                     colapsado: isColapsavel ? colapsadoInicial : false };

    if (isColapsavel) {
        host.classList.add('tb-bloco-colapsavel');
        host.classList.toggle('tb-bloco-colapsado', estado.colapsado);
    }

    function alternarColapso() {
        if (!isColapsavel) return;
        estado.colapsado = !estado.colapsado;
        if (chaveColapso) ESTADO_COLAPSO_BLOCO[chaveColapso] = estado.colapsado;
        host.classList.toggle('tb-bloco-colapsado', estado.colapsado);
        const tit = cabHost.querySelector('[data-tb-colapsar]');
        if (tit) {
            tit.setAttribute('aria-expanded', estado.colapsado ? 'false' : 'true');
            tit.setAttribute('title', estado.colapsado ? 'Clique para expandir a tabela' : 'Clique para recolher a tabela');
        }
    }
    const cadastro = cadastroDoBloco(cfg, cfg.sessao);
    if (cadastro) {
        cadastro.colecao = cfg.colecao;
    }
    const idPainel = 'tb-cad-' + (cfg.colecao || 'x') + '-' + (++seq);
    const fb = cfg.filtrosBarra || null;

    // O painel de cadastro fica FORA do que `desenhar()` reescreve. Buscar na
    // tabela redesenha a lista, e o formulario dentro dela seria apagado com o
    // que a pessoa ja tivesse digitado.
    // Quando `cfg.abrirModal` estiver configurado, o formulário abre exclusivamente
    // em Modal e o painel inline é omitido do DOM.
    host.innerHTML = '<div class="tb-cabecalho"></div>'
      + (cfg.abrirModal ? '' : '<div class="tb-cadastro" id="' + idPainel + '" hidden></div>')
      + '<div class="tb-corpo"></div>';
    const cabHost = host.querySelector('.tb-cabecalho');
    const corpo = host.querySelector('.tb-corpo');
    const painel = host.querySelector('.tb-cadastro');

    function aplicarFiltrosBarra(lista) {
        if (!fb) return lista;
        return lista.filter(d => {
            if (fb.anoInicio && estado.anoInicio) {
                const ano = anoDe(valorBruto(d, fb.anoInicio));
                if (String(ano || '') !== String(estado.anoInicio)) return false;
            }
            if (fb.ies && estado.ies) {
                const valIes = String(valorBruto(d, fb.ies) || '').trim();
                if (valIes !== estado.ies) return false;
            }
            if (fb.pais && estado.pais) {
                const valPais = String(valorBruto(d, fb.pais) || '').trim();
                if (valPais !== estado.pais) return false;
            }
            if (fb.vigente && estado.vigente) {
                if (!ehVigente(d, fb.vigente)) return false;
            }
            return true;
        });
    }

    function opcoesUnicas(campo, comoAno) {
        const set = new Set();
        todos.forEach(d => {
            if (comoAno) {
                const a = anoDe(valorBruto(d, campo));
                if (a !== null) set.add(String(a));
            } else {
                const v = String(valorBruto(d, campo) || '').trim();
                if (v) set.add(v);
            }
        });
        const arr = Array.from(set);
        return comoAno
            ? arr.sort((a, b) => Number(b) - Number(a))
            : arr.sort((a, b) => a.localeCompare(b, 'pt-BR'));
    }

    function desenhar() {
        // A separacao por periodo vem ANTES da busca: quem filtrou "ate' 2025"
        // e depois digitou na busca espera procurar dentro do que escolheu.
        const fatias = porPeriodo(todos, cfg.campoData);
        const doPeriodo = !cfg.campoData || !estado.periodo ? todos
            : (estado.periodo === 'sem' ? fatias.sem : fatias[estado.periodo]);
        const dosFiltros = aplicarFiltrosBarra(doPeriodo);
        const visiveis = busca(dosFiltros, estado.termo, colunas);

        const total = visiveis.length;
        const totalPaginas = Math.max(1, Math.ceil(total / estado.porPagina));
        if (estado.pagina > totalPaginas) estado.pagina = totalPaginas;
        if (estado.pagina < 1) estado.pagina = 1;

        const inicioIdx = estado.acumulado ? 0 : (estado.pagina - 1) * estado.porPagina;
        const fimIdx = Math.min(estado.acumulado ? (estado.pagina * estado.porPagina) : (inicioIdx + estado.porPagina), total);
        const mostrados = visiveis.slice(inicioIdx, fimIdx);
        const numInicio = total === 0 ? 0 : (inicioIdx + 1);
        const numFim = fimIdx;

        // A contagem so' se parte quando ha' o que partir. Numa rede que ainda
        // nao cadastrou nada, ou que so' tem registro de um lado, "12 registros
        // - 0 no diagnostico" e' aritmetica na cara de quem nao perguntou.
        const parte = !!cfg.campoData
            && [fatias.diagnostico, fatias.acompanhamento, fatias.sem]
                 .filter(f => f.length).length > 1;
        const temFiltroExtra = !!(estado.termo || estado.anoInicio || estado.ies || estado.pais || estado.vigente || estado.periodo);
        const temFiltroExterno = typeof cfg.totalOriginal === 'number' && cfg.totalOriginal !== todos.length;
        const baseContagem = temFiltroExterno
            ? todos.length + ' de ' + cfg.totalOriginal + ' registro(s)'
            : parte
                ? todos.length + ' registro(s) · ' + fatias.diagnostico.length
                  + ' até ' + ANO_CORTE + ' · ' + fatias.acompanhamento.length
                  + ' de ' + (ANO_CORTE + 1)
                  + (fatias.sem.length ? ' · ' + fatias.sem.length + ' sem data' : '')
                : todos.length + ' registro(s)';
        const contagem = temFiltroExtra && total !== todos.length
            ? total + ' de ' + baseContagem
            : baseContagem;

        // Os botoes so' aparecem com a contagem partida, pelo mesmo motivo.
        const filtros = parte
            ? [['', 'Todos'],
               ['diagnostico', 'Até ' + ANO_CORTE],
               ['acompanhamento', 'De ' + (ANO_CORTE + 1)]]
              .concat(fatias.sem.length ? [['sem', 'Sem data']] : [])
              .map(([v, r]) => '<button type="button" class="tb-btn'
                  + (estado.periodo === v ? ' tb-btn-ativo' : '')
                  + '" data-periodo="' + v + '">' + esc(r) + '</button>').join('')
            : '';

        const classeBtnAcao = 'tb-btn';
        const exportHTML = todos.length
            ? '<details class="tb-export-menu">'
                + '<summary class="' + classeBtnAcao + ' tb-export-btn" title="Exportar dados">'
                  + '<i class="fi fi-rr-download" aria-hidden="true"></i> <span>Exportar</span> '
                  + '<i class="fi fi-rr-angle-small-down tb-export-seta" aria-hidden="true"></i>'
                + '</summary>'
                + '<div class="tb-export-lista" role="menu">'
                  + '<button type="button" class="tb-export-item" data-exp="xlsx" role="menuitem">'
                    + '<i class="fi fi-rr-file-spreadsheet" aria-hidden="true"></i> Excel (.xlsx)'
                  + '</button>'
                  + '<button type="button" class="tb-export-item" data-exp="csv" role="menuitem">'
                    + '<i class="fi fi-rr-file-csv" aria-hidden="true"></i> CSV (.csv)'
                  + '</button>'
                + '</div>'
              + '</details>'
            : '';

        const cadastroHTML = cadastro
            ? '<button type="button" class="' + classeBtnAcao + ' tb-btn-cadastrar tb-btn-cadastro" data-cadastro'
              + (cfg.abrirModal ? ' aria-haspopup="dialog"' : ' aria-expanded="' + (estado.cadastroAberto ? 'true' : 'false') + '" aria-controls="' + idPainel + '"')
              + ' title="Cadastrar novo registro"><i class="fi fi-rr-plus" aria-hidden="true"></i> <span>Cadastrar</span></button>'
            : '';

        const detalheHTML = cfg.detalhe
            ? '<a class="tb-btn tb-btn-link" href="' + esc(cfg.detalhe) + '">Ver completo</a>'
            : '';

        let barraPesquisaFiltrosHTML = '';
        if (fb) {
            const anosOpcoes = fb.anoInicio ? opcoesUnicas(fb.anoInicio, true) : [];
            const iesOpcoes  = fb.ies ? opcoesUnicas(fb.ies, false) : [];
            const paisOpcoes = fb.pais ? opcoesUnicas(fb.pais, false) : [];

            barraPesquisaFiltrosHTML = ''
                + '<div class="tb-barra-linha">'
                  + '<input type="search" class="tb-busca" placeholder="Buscar registros…" '
                    + 'value="' + esc(estado.termo) + '" aria-label="Buscar registros em ' + esc(cfg.titulo || '') + '">'
                  + (fb.anoInicio
                      ? '<select class="tb-filtro-select" data-filtro="anoInicio" aria-label="Filtrar por ano de início">'
                          + '<option value="">Ano de início</option>'
                          + anosOpcoes.map(a => '<option value="' + esc(a) + '"'
                              + (String(estado.anoInicio) === String(a) ? ' selected' : '') + '>' + esc(a) + '</option>').join('')
                        + '</select>'
                      : '')
                  + (fb.ies
                      ? '<select class="tb-filtro-select" data-filtro="ies" aria-label="Filtrar por IES">'
                          + '<option value="">Todas as IES</option>'
                          + iesOpcoes.map(sigla => '<option value="' + esc(sigla) + '"'
                              + (estado.ies === sigla ? ' selected' : '') + '>' + esc(sigla) + '</option>').join('')
                        + '</select>'
                      : '')
                  + (fb.pais
                      ? '<select class="tb-filtro-select" data-filtro="pais" aria-label="Filtrar por país">'
                          + '<option value="">Todos os países</option>'
                          + paisOpcoes.map(p => '<option value="' + esc(p) + '"'
                              + (estado.pais === p ? ' selected' : '') + '>' + esc(p) + '</option>').join('')
                        + '</select>'
                      : '')
                  + (fb.vigente
                      ? '<label class="tb-filtro-vigente" title="Mostrar apenas registros vigentes">'
                          + '<input type="checkbox" data-filtro="vigente"' + (estado.vigente ? ' checked' : '') + '>'
                          + '<span>Vigente</span>'
                        + '</label>'
                      : '')
                + '</div>';
        }

        const colapsadoAtual = isColapsavel && estado.colapsado;
        if (isColapsavel) {
            host.classList.toggle('tb-bloco-colapsado', colapsadoAtual);
        }

        const chevronHTML = isColapsavel
            ? '<span class="tb-chevron-colapso" aria-hidden="true"><i class="fi fi-rr-angle-small-down"></i></span>'
            : '';

        const cabecalho = ''
            + '<div class="tb-cab">'
              + '<div class="tb-cab-tit' + (isColapsavel ? ' tb-cab-tit-colapsavel' : '') + '"'
                + (isColapsavel ? ' data-tb-colapsar role="button" tabindex="0" aria-expanded="' + (colapsadoAtual ? 'false' : 'true') + '" title="' + (colapsadoAtual ? 'Clique para expandir a tabela' : 'Clique para recolher a tabela') + '"' : '')
                + '>'
                + chevronHTML
                + '<h3>' + esc(cfg.titulo || cfg.colecao) + '</h3>'
                + '<span class="tb-contagem">' + esc(contagem) + '</span>'
              + '</div>'
              + '<div class="tb-cab-acoes">'
                + filtros
                + (!fb && (cfg.sempreBusca || todos.length > estado.porPagina || estado.termo)
                    ? '<input type="search" class="tb-busca" placeholder="Buscar registros…" '
                      + 'value="' + esc(estado.termo) + '" aria-label="Buscar registros em ' + esc(cfg.titulo || '') + '">'
                    : '')
                + exportHTML
                + cadastroHTML
                + detalheHTML
              + '</div>'
            + '</div>'
            + barraPesquisaFiltrosHTML;

        cabHost.innerHTML = cabecalho;

        if (!todos.length) {
            if (typeof cfg.totalOriginal === 'number' && cfg.totalOriginal > 0) {
                corpo.innerHTML = '<p class="tb-nada">Nenhum registro encontrado para os filtros selecionados no painel.</p>';
                return;
            }
            // Pelo `CGT.vazio`, e não por marcação própria: é ele que sabe se
            // a lista veio vazia porque não há registro, porque a coleção não
            // é do papel de quem entrou, ou porque a leitura falhou — e as
            // três diziam a mesma frase enquanto cada tela escrevia a sua.
            //
            // A dica de o que é um registro vai para todo mundo, e não só
            // para quem pode gravar: ela diz o que FALTA ali, não promete um
            // botão, e quem não cadastra é justamente quem precisa saber o
            // que cobrar.
            //
            // `vazioSilencioso` cala esta linha, e só ela. Quem pede isso é a
            // tela que já disse, uma vez e no alto, que não há nada cadastrado
            // ainda — repetir bloco a bloco é o que se quis evitar. O cabeçalho
            // fica, com a contagem em zero e o botão de cadastrar.
            //
            // O motivo que NÃO é ausência de dado continua passando: coleção
            // fora do papel, negada pela regra ou que falhou ao ler não se cala
            // por decisão de layout.
            if (cfg.vazioSilencioso && !window.CGT.motivoDe(cfg.colecao)) {
                corpo.innerHTML = '';
                return;
            }
            // Com o formulario aberto logo acima, "Nada cadastrado ainda" e'
            // a terceira coisa dizendo o mesmo na mesma secao — a contagem em
            // zero no cabecalho ja' disse, e o formulario aberto e' a resposta.
            // Quem esta' cadastrando nao precisa ser informado de que ainda
            // nao cadastrou.
            //
            // So' o vazio NORMAL cala: colecao negada pela regra ou que falhou
            // ao ler continua falando, formulario aberto ou nao.
            if (estado.cadastroAberto && !window.CGT.motivoDe(cfg.colecao)) {
                corpo.innerHTML = '';
                return;
            }
            window.CGT.vazio(corpo, cfg.colecao, cfg.vazioDica);
            return;
        }

        const paginacaoHTML = total > estado.porPagina
            ? '<div class="tb-paginacao" role="navigation" aria-label="Paginação da tabela">'
                + '<div class="tb-pag-resumo">Mostrando <strong>' + numInicio + '–' + numFim + '</strong> de <strong>' + total + '</strong> registros</div>'
                + '<div class="tb-pag-botoes">'
                  + '<button type="button" class="tb-btn tb-btn-pag" data-pag="ant"'
                    + (estado.pagina <= 1 ? ' disabled' : '') + ' aria-label="Página anterior">'
                    + '<i class="fi fi-rr-arrow-left" aria-hidden="true"></i> Anterior</button>'
                  + '<span class="tb-pag-info">Página <strong>' + estado.pagina + '</strong> de <strong>' + totalPaginas + '</strong></span>'
                  + '<button type="button" class="tb-btn tb-btn-pag" data-pag="prox"'
                    + (estado.pagina >= totalPaginas ? ' disabled' : '') + ' aria-label="Próxima página">'
                    + 'Próxima <i class="fi fi-rr-arrow-right" aria-hidden="true"></i></button>'
                  + '<button type="button" class="tb-btn tb-btn-pag tb-pag-mais" data-pag="mais10"'
                    + (fimIdx >= total ? ' disabled' : '') + ' title="Expandir lista e mostrar mais 10 registros">'
                    + '<i class="fi fi-rr-plus" aria-hidden="true"></i> Expandir +10</button>'
                + '</div>'
              + '</div>'
            : '';

        const temAcao = !!cadastro || !!cfg.menuContexto;
        corpo.innerHTML = ''
            + '<div class="tb-wrap"><table class="tb-tabela">'
              + '<thead><tr>' + colunas.map(c =>
                    '<th data-campo="' + esc(c.campo) + '"' + ((c.tipo === 'numero' || c.tipo === 'ano') ? ' class="tb-num"' : (c.tipo === 'data' ? ' class="tb-data"' : '')) + '>'
                    + esc(c.label || c.campo) + '</th>').join('')
              + (temAcao ? '<th class="tb-col-acao" aria-label="Ações"></th>' : '')
              + '</tr></thead>'
              + '<tbody>' + mostrados.map(d =>
                    '<tr data-id="' + esc(d.id || '') + '">'
                    + colunas.map(c => celulaHTML(d, c)).join('')
                    + (temAcao && d.id
                        ? '<td class="tb-col-acao">'
                          + (cfg.menuContexto
                              ? '<div class="tb-dropdown-wrap">'
                                + '<button type="button" class="tb-dropdown-btn" data-tb-dropdown-trigger aria-haspopup="true" aria-expanded="false" title="Opções" aria-label="Ações para este registro">'
                                  + '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="3" r="1.6"/><circle cx="8" cy="8" r="1.6"/><circle cx="8" cy="13" r="1.6"/></svg>'
                                + '</button>'
                                + '<div class="tb-dropdown-menu" role="menu" hidden>'
                                  + '<button type="button" class="tb-dropdown-item" role="menuitem" data-acao-detalhe="' + esc(d.id) + '">'
                                    + '<i class="fi fi-rr-eye" aria-hidden="true"></i> Visualizar detalhes'
                                  + '</button>'
                                  + '<button type="button" class="tb-dropdown-item" role="menuitem" data-editar="' + esc(d.id) + '">'
                                    + '<i class="fi fi-rr-pencil" aria-hidden="true"></i> Editar'
                                  + '</button>'
                                  + '<button type="button" class="tb-dropdown-item tb-dropdown-item-danger" role="menuitem" data-acao-excluir="' + esc(d.id) + '">'
                                    + '<i class="fi fi-rr-trash" aria-hidden="true"></i> Excluir'
                                  + '</button>'
                                + '</div>'
                              + '</div>'
                              : '<button type="button" class="tb-btn-editar" data-editar="' + esc(d.id) + '"'
                                + ' title="Editar este registro" aria-label="Editar registro">'
                                + '<i class="fi fi-rr-pencil" aria-hidden="true"></i>'
                                + '</button>')
                          + '</td>'
                        : (temAcao ? '<td class="tb-col-acao"></td>' : ''))
                    + '</tr>').join('')
              + '</tbody>'
            + '</table></div>'
            + paginacaoHTML
            + (!visiveis.length
                ? '<p class="tb-nada">'
                  + (estado.termo
                      ? 'Nenhum registro encontrado para "' + esc(estado.termo) + '".'
                      : 'Nenhum registro encontrado para os filtros selecionados.')
                  + '</p>'
                : '');
    }

    function linhasExport() {
        const linhas = [colunas.map(c => c.label || c.campo)];
        const fatias = porPeriodo(todos, cfg.campoData);
        const doPeriodo = !cfg.campoData || !estado.periodo ? todos
            : (estado.periodo === 'sem' ? fatias.sem : fatias[estado.periodo]);
        const dosFiltros = aplicarFiltrosBarra(doPeriodo);
        busca(dosFiltros, estado.termo, colunas).forEach(d => {
            linhas.push(colunas.map(c => {
                const v = valorBruto(d, c.campo);
                return c.tipo === 'numero' && isFinite(Number(v)) ? Number(v) : achatar(v);
            }));
        });
        return linhas;
    }

    /** Abre ou fecha o formulario, montando-o so' na primeira vez. */
    function alternarCadastro(botao) {
        if (!painel) return;
        estado.cadastroAberto = !estado.cadastroAberto;
        botao.setAttribute('aria-expanded', estado.cadastroAberto ? 'true' : 'false');
        painel.hidden = !estado.cadastroAberto;
        // O corpo se redesenha porque ele MUDA com o painel: com o formulario
        // aberto, a linha "Nada cadastrado ainda" cala. `desenhar()` reescreve
        // cabecalho e corpo, e nao o painel — que mora fora dos dois, de
        // proposito, para a busca nao apagar o que ja' foi digitado.
        desenhar();
        if (!estado.cadastroAberto) {
            painel.innerHTML = '';
            return;
        }
        painel.innerHTML = '';
        window.CGT_FORM.render(painel, {
            colecao: cfg.colecao,
            titulo: 'Cadastrar ' + cadastro.titulo,
            campos: cadastro.campos,
            principais: cadastro.principais,
            fixos: cadastro.fixos,
            // O bloco pede a derivacao pelo NOME, e nao passa funcao: a
            // taxonomia e' dado, e uma funcao dentro dela nao sobreviveria a
            // ser lida por outro processo — o teste que compara a taxonomia do
            // frontend com a do servidor a avalia num sandbox.
            derivar: DERIVACOES[cfg.derivar] || null,
            aberto: true,
            ajuda: cfg.cadastroAjuda,
            aoSalvar: () => {
                painel.hidden = true;
                painel.innerHTML = '';
                estado.cadastroAberto = false;
                botao.setAttribute('aria-expanded', 'false');
                if (cfg.aoSalvar) cfg.aoSalvar();
            },
            aoCancelar: () => {
                painel.hidden = true;
                painel.innerHTML = '';
                estado.cadastroAberto = false;
                botao.setAttribute('aria-expanded', 'false');
                desenhar();
            },
            gravar: cfg.gravar,
        });
        const primeiro = painel.querySelector('input, select, textarea');
        if (primeiro) primeiro.focus({ preventScroll: true });
        if (painel.scrollIntoView) {
            painel.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
    }

    /** Abre o formulário preenchido para edição de um documento existente. */
    function abrirEdicao(doc) {
        if (!cadastro || !doc || !painel) return;
        estado.cadastroAberto = true;
        const botao = host.querySelector('[data-cadastro]');
        if (botao) botao.setAttribute('aria-expanded', 'true');
        painel.hidden = false;
        painel.innerHTML = '';
        desenhar();

        window.CGT_FORM.render(painel, {
            colecao: cfg.colecao,
            id: doc.id,
            valores: doc,
            titulo: 'Editar ' + cadastro.titulo,
            campos: cadastro.campos,
            principais: cadastro.principais,
            fixos: cadastro.fixos,
            derivar: DERIVACOES[cfg.derivar] || null,
            aberto: true,
            ajuda: cfg.cadastroAjuda,
            aoSalvar: () => {
                painel.hidden = true;
                painel.innerHTML = '';
                estado.cadastroAberto = false;
                const b = host.querySelector('[data-cadastro]');
                if (b) b.setAttribute('aria-expanded', 'false');
                if (cfg.aoSalvar) cfg.aoSalvar();
            },
            aoCancelar: () => {
                painel.hidden = true;
                painel.innerHTML = '';
                estado.cadastroAberto = false;
                const b = host.querySelector('[data-cadastro]');
                if (b) b.setAttribute('aria-expanded', 'false');
                desenhar();
            },
            gravar: cfg.gravar,
        });

        const primeiro = painel.querySelector('input, select, textarea');
        if (primeiro) primeiro.focus({ preventScroll: true });
        if (painel.scrollIntoView) {
            painel.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
    }

    function fecharTodosDropdowns() {
        host.querySelectorAll('.tb-dropdown-menu:not([hidden])').forEach(m => {
            m.hidden = true;
            const tr = m.closest('.tb-dropdown-wrap') && m.closest('.tb-dropdown-wrap').querySelector('[data-tb-dropdown-trigger]');
            if (tr) tr.setAttribute('aria-expanded', 'false');
        });
    }

    host.addEventListener('click', ev => {
        const triggerDropdown = ev.target.closest('[data-tb-dropdown-trigger]');
        if (triggerDropdown) {
            ev.stopPropagation();
            const wrap = triggerDropdown.closest('.tb-dropdown-wrap');
            const menu = wrap && wrap.querySelector('.tb-dropdown-menu');
            if (!menu) return;
            const abrindo = menu.hidden;
            fecharTodosDropdowns();
            if (abrindo) {
                menu.hidden = false;
                triggerDropdown.setAttribute('aria-expanded', 'true');
                const rect = triggerDropdown.getBoundingClientRect();
                const menuH = 130;
                const sobraBaixo = window.innerHeight - rect.bottom;
                menu.style.position = 'fixed';
                if (sobraBaixo < menuH && rect.top > menuH) {
                    menu.style.top = 'auto';
                    menu.style.bottom = (window.innerHeight - rect.top + 4) + 'px';
                } else {
                    menu.style.bottom = 'auto';
                    menu.style.top = (rect.bottom + 4) + 'px';
                }
                menu.style.right = (window.innerWidth - rect.right) + 'px';
                menu.style.left = 'auto';
                menu.style.zIndex = '9999';
            }
            return;
        }

        const titColapso = ev.target.closest('[data-tb-colapsar]');
        if (titColapso) {
            if (ev.target.closest('button, input, select, a, details')) return;
            alternarColapso();
            return;
        }

        const btnDetalhe = ev.target.closest('[data-acao-detalhe]');
        if (btnDetalhe) {
            fecharTodosDropdowns();
            const id = btnDetalhe.dataset.acaoDetalhe;
            const doc = todos.find(d => String(d.id) === String(id))
                     || mostrados.find(d => String(d.id) === String(id));
            if (doc && typeof cfg.visualizarDetalhes === 'function') {
                cfg.visualizarDetalhes(doc);
            }
            return;
        }

        const btnExcluir = ev.target.closest('[data-acao-excluir]');
        if (btnExcluir) {
            fecharTodosDropdowns();
            const id = btnExcluir.dataset.acaoExcluir;
            const doc = todos.find(d => String(d.id) === String(id))
                     || mostrados.find(d => String(d.id) === String(id));
            if (doc && typeof cfg.excluirRegistro === 'function') {
                cfg.excluirRegistro(doc);
            }
            return;
        }

        const btnEdit = ev.target.closest('[data-editar]');
        if (btnEdit) {
            fecharTodosDropdowns();
            const id = btnEdit.dataset.editar;
            const doc = todos.find(d => String(d.id) === String(id))
                     || mostrados.find(d => String(d.id) === String(id));
            if (doc) {
                if (typeof cfg.abrirModal === 'function') {
                    cfg.abrirModal(doc, cadastro);
                } else {
                    abrirEdicao(doc);
                }
            }
            return;
        }

        const btnCad = ev.target.closest('[data-cadastro]');
        if (btnCad) {
            if (typeof cfg.abrirModal === 'function') {
                cfg.abrirModal(null, cadastro);
            } else {
                alternarCadastro(btnCad);
            }
            return;
        }

        const btnAnt = ev.target.closest('[data-pag="ant"]');
        if (btnAnt && !btnAnt.disabled) {
            if (estado.pagina > 1) {
                estado.pagina--;
                estado.acumulado = false;
                desenhar();
                if (corpo && corpo.scrollIntoView) {
                    corpo.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                }
            }
            return;
        }

        const btnProx = ev.target.closest('[data-pag="prox"]');
        if (btnProx && !btnProx.disabled) {
            estado.pagina++;
            estado.acumulado = false;
            desenhar();
            if (corpo && corpo.scrollIntoView) {
                corpo.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            }
            return;
        }

        const btnMais10 = ev.target.closest('[data-pag="mais10"], .tb-mais');
        if (btnMais10 && !btnMais10.disabled) {
            estado.pagina++;
            estado.acumulado = true;
            desenhar();
            return;
        }

        const per = ev.target.closest('[data-periodo]');
        if (per) {
            estado.periodo = per.dataset.periodo;
            estado.pagina = 1;
            estado.acumulado = false;
            desenhar();
            return;
        }

        const exp = ev.target.closest('[data-exp]');
        if (exp) {
            const menu = exp.closest('details.tb-export-menu');
            if (menu) menu.open = false;
            const nome = (cfg.colecao || 'dados') + (exp.dataset.exp === 'csv' ? '.csv' : '.xlsx');
            if (exp.dataset.exp === 'csv') window.CGT_XLSX.baixarCsv(nome, linhasExport());
            else window.CGT_XLSX.baixar(nome, [{ nome: cfg.colecao || 'dados', linhas: linhasExport() }]);
            return;
        }
    });

    host.addEventListener('change', ev => {
        const elFiltro = ev.target.closest('[data-filtro]');
        if (!elFiltro) return;
        const chave = elFiltro.dataset.filtro;
        if (elFiltro.type === 'checkbox') {
            estado[chave] = !!elFiltro.checked;
        } else {
            estado[chave] = elFiltro.value || '';
        }
        estado.pagina = 1;
        estado.acumulado = false;
        desenhar();
    });

    host.addEventListener('input', ev => {
        if (!ev.target.classList.contains('tb-busca')) return;
        if (isColapsavel && estado.colapsado && ev.target.value.trim()) {
            estado.colapsado = false;
            if (chaveColapso) ESTADO_COLAPSO_BLOCO[chaveColapso] = false;
            host.classList.remove('tb-bloco-colapsado');
        }
        estado.termo = ev.target.value;
        estado.pagina = 1;
        estado.acumulado = false;
        const foco = ev.target.selectionStart;
        desenhar();
        const nova = host.querySelector('.tb-busca');
        if (nova) { nova.focus(); nova.setSelectionRange(foco, foco); }
    });

    host.addEventListener('keydown', ev => {
        if (ev.key === 'Enter' || ev.key === ' ') {
            const titColapso = ev.target.closest('[data-tb-colapsar]');
            if (titColapso && (ev.target === titColapso || ev.target.closest('.tb-chevron-colapso'))) {
                ev.preventDefault();
                alternarColapso();
            }
        }
    });

    desenhar();

    // O bloco pode nascer com o formulário ABERTO, e quem pede isso é a tela
    // que acabou de gravar: `aoSalvar` relê a coleção e manda desenhar de
    // novo, e o painel — que vive dentro do que se redesenha — fechava a cada
    // registro. Quem cadastra os trinta e um PPGs de uma IES pagava um clique
    // por programa só para voltar ao mesmo lugar.
    //
    // Pelo mesmo caminho do botão, e não por um atalho: assim o `aria-expanded`
    // do cabeçalho, o foco no primeiro campo e a rolagem são os de sempre.
    if (cfg.cadastroAberto && cadastro) {
      const botao = host.querySelector('[data-cadastro]');
      if (botao) alternarCadastro(botao);
    }

    if (!host._dropdownListenersLigados) {
      host._dropdownListenersLigados = true;
      document.addEventListener('click', ev => {
        if (!ev.target.closest('.tb-dropdown-wrap')) fecharTodosDropdowns();
      });
      window.addEventListener('scroll', fecharTodosDropdowns, { passive: true });
      window.addEventListener('resize', fecharTodosDropdowns, { passive: true });
      document.addEventListener('keydown', ev => {
        if (ev.key === 'Escape') fecharTodosDropdowns();
      });
    }
  }

  /** Bloco de texto longo — para `governanca`, que é narrativa, não tabela. */
  function renderTexto(host, cfg) {
    if (!host) return;
    const doc = (cfg.docs || [])[0] || {};
    // Mesma decisão da tabela: quando a tela já avisou no alto que a dimensão
    // inteira está por preencher, os sete "Não preenchido" deste bloco são a
    // repetição que se quis tirar. Sobra o cabeçalho, com o botão que preenche.
    const silenciar = cfg.vazioSilencioso && !doc.id
        && !window.CGT.motivoDe(cfg.colecao);
    const blocos = silenciar ? '' : (cfg.campos || []).map(c => {
        const v = achatar(valorBruto(doc, c.campo));
        // "Não preenchido", e só. Vinha com o endereço do campo no banco
        // (`governanca.responsabilidades_comite_gestor`) em monoespaçada — sete
        // deles seguidos na tela de Governança, que é a que mais tem campos de
        // texto. Isso não se lê como "falta preencher": se lê como texto que
        // ficou por configurar. Quem vai preencher usa o botão do cabeçalho
        // deste mesmo bloco, e não o nome do campo.
        return '<div class="tb-texto-item">'
             + '<h4>' + esc(c.label) + '</h4>'
             + (v ? '<p>' + esc(v) + '</p>'
                  : '<p class="tb-texto-vazio">Não preenchido</p>')
             + '</div>';
    }).join('');

    // Aqui o botao edita, e nao cria: a governanca da rede e' um documento so'.
    // Um segundo nao daria erro — daria duas versoes da mesma narrativa, e a
    // tela mostra sempre a primeira.
    const cadastro = cadastroDoBloco(cfg, cfg.sessao);
    const idPainel = 'tb-cad-' + (cfg.colecao || 'x') + '-' + (++seq);
    const rotulo = doc.id ? 'Editar' : 'Preencher';

    host.innerHTML = '<div class="tb-cab"><div class="tb-cab-tit">'
        + '<h3>' + esc(cfg.titulo || cfg.colecao) + '</h3></div>'
        + (cadastro
            ? '<div class="tb-cab-acoes">'
              + '<button type="button" class="tb-btn tb-btn-cadastro" data-cadastro'
              + ' aria-expanded="false" aria-controls="' + idPainel + '">'
              + '<i class="fi fi-rr-edit" aria-hidden="true"></i>' + rotulo + '</button>'
              + '</div>'
            : '')
        + '</div>'
        + '<div class="tb-cadastro" id="' + idPainel + '" hidden></div>'
        + '<div class="tb-texto">' + blocos + '</div>';

    if (!cadastro) return;
    const painel = host.querySelector('.tb-cadastro');
    host.addEventListener('click', ev => {
        const botao = ev.target.closest('[data-cadastro]');
        if (!botao) return;
        const abrindo = botao.getAttribute('aria-expanded') !== 'true';
        botao.setAttribute('aria-expanded', abrindo ? 'true' : 'false');
        painel.hidden = !abrindo;
        if (!abrindo || painel.firstChild) return;
        window.CGT_FORM.render(painel, {
            colecao: cfg.colecao,
            id: doc.id || undefined,
            titulo: rotulo + ' ' + cadastro.titulo,
            campos: cadastro.campos,
            fixos: cadastro.fixos,
            valores: doc,
            aberto: true,
            aoSalvar: cfg.aoSalvar,
            gravar: cfg.gravar,
        });
        const primeiro = painel.querySelector('input, select, textarea');
        if (primeiro) primeiro.focus();
    });
  }

  window.CGT_TABELA = { render, renderTexto, achatar, fmtData, fmtNumero, rotulo,
                        valorBruto, urlSegura, cadastroDoBloco, DERIVACOES };
})();
