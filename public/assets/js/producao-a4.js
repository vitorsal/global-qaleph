/* producao-a4.js — Produção intelectual em colaboração internacional na folha A4.
 *
 * O formulário continua sendo montado pelo form-cadastro (definição em
 * dimensoes-taxonomia.js, envio para /api/producoes/{rede}). Aqui a folha vira
 * quatro famílias (a4-familias.css):
 *   vínculo e classificação · identificação da produção (com busca por DOI) ·
 *   evidência de internacionalização (Critério D6) · crédito CAPES, detalhamento e PDF.
 */
(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const SUBTIPOS_POR_TIPO = {
    BIBLIOGRAFICA: ['artigo', 'capitulo', 'livro', 'anais', 'outro'],
    TECNICA: ['patente', 'software', 'produto_tecnologico', 'relatorio_tecnico', 'outro'],
    ARTISTICO_CULTURAL: ['curadoria', 'exposicao', 'obra_artistica', 'apresentacao_artistica', 'outro'],
    TRABALHO_DE_CONCLUSAO: ['dissertacao', 'tese', 'outro'],
  };

  const OPCIONAIS = [
    'ppg_id',
    'subtipo',
    'doi',
    'issn_isbn',
    'pais_veiculo',
    'paises_coautores',
    'texto_credito_capes',
    'is_destaque_impacto',
    'registrado_lattes_inpi',
    'agencias_fomentadoras',
    'descricao',
    'resultados_obtidos_esperados',
    'impactos_obtidos_esperados',
    'arquivo_id',
  ];

  let paisesLista = null;
  let paisIndex = null;
  let formAtual = null;

  function campoDe(form, nome) {
    return form.querySelector('.fc-grade [data-campo="' + nome + '"]');
  }

  function semAcento(v) {
    return String(v == null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  }

  function dica(pai, texto, classe) {
    const sm = document.createElement('small');
    sm.className = 'a4f-dica' + (classe ? ' ' + classe : '');
    sm.textContent = texto;
    pai.appendChild(sm);
    return sm;
  }

  // "Letras e Linguística (52001016004P2) — UFG · Nota 6" → { ies: 'UFG', nota: '6' }
  function lerPpg(sel) {
    const o = sel && sel.selectedOptions && sel.selectedOptions[0];
    if (!o || !o.value) return null;
    const m = String(o.textContent || '').match(/—\s*([^·—]+?)\s*(?:·\s*Nota\s*(\S+))?\s*$/i);
    return m ? { ies: m[1].trim(), nota: m[2] || '' } : null;
  }

  function construirIndicePaises(lista) {
    const regioes = {
      AFRICA: tr('África'),
      AMERICA_NORTE: tr('América do Norte'),
      AMERICA_LATINA_CARIBE: tr('América Latina e Caribe'),
      AMERICA_SUL: tr('América Latina e Caribe'),
      ASIA: tr('Ásia'),
      EUROPA: tr('Europa'),
      OCEANIA: tr('Oceania'),
    };
    const idx = new Map();
    (lista || []).forEach((p) => {
      if (!p || !p.iso2) return;
      const item = {
        iso2: String(p.iso2).toUpperCase(),
        iso3: String(p.iso3 || '').toUpperCase(),
        nome: p.nome || p.iso2,
        regiao: regioes[String(p.regiao || '').toUpperCase()] || '',
        brics: !!p.brics,
      };
      idx.set(item.iso2.toLowerCase(), item);
      if (item.iso3) idx.set(item.iso3.toLowerCase(), item);
      if (p.nome) idx.set(semAcento(p.nome), item);
      if (p.nome_en) idx.set(semAcento(p.nome_en), item);
    });
    return idx;
  }

  function resolverPais(raw) {
    const txt = String(raw || '').trim();
    if (!txt) return null;
    if (paisIndex) {
      const achado = paisIndex.get(semAcento(txt));
      if (achado) return achado;
    }
    if (/^[A-Za-z]{2}$/.test(txt)) {
      const cod = txt.toUpperCase();
      let nome = cod;
      try {
        const lang = (window.CGT_I18N && window.CGT_I18N.idioma && window.CGT_I18N.idioma()) || 'pt-BR';
        nome = new Intl.DisplayNames([lang], { type: 'region' }).of(cod) || cod;
      } catch (_) {}
      return { iso2: cod, iso3: '', nome, regiao: '', brics: false };
    }
    return null;
  }

  function resolverPaisesLista(val) {
    const tokens = Array.isArray(val)
      ? val.map((x) => String(x || '').trim()).filter(Boolean)
      : String(val || '').split(/[,;]+/).map((x) => x.trim()).filter(Boolean);
    const codigos = [];
    const nomes = [];
    const naoReconhecidos = [];
    let apenasBrasil = false;
    let teveBrasil = false;
    tokens.forEach((t) => {
      const p = resolverPais(t);
      if (!p) {
        naoReconhecidos.push(t);
        return;
      }
      if (p.iso2 === 'BR') {
        teveBrasil = true;
        return;
      }
      if (!codigos.includes(p.iso2)) {
        codigos.push(p.iso2);
        nomes.push(p.nome + ' (' + p.iso2 + ')');
      }
    });
    apenasBrasil = teveBrasil && codigos.length === 0;
    return { codigos, nomes, naoReconhecidos, apenasBrasil };
  }

  function temEvidenciaD6(dados) {
    if (!dados) return false;
    const veic = dados.is_veiculo_internacional === true || dados.is_veiculo_internacional === 'sim' || dados.is_veiculo_internacional === 'true';
    if (veic) return true;
    if (String(dados.coautores_estrangeiros || '').trim()) return true;
    const lista = resolverPaisesLista(dados.paises_coautores);
    return lista.codigos.length > 0;
  }

  function derivar(dados) {
    const out = {};
    const veic = Boolean(dados && (dados.is_veiculo_internacional === true || dados.is_veiculo_internacional === 'sim'));
    const cred = Boolean(dados && (dados.possui_credito_capes === true || dados.possui_credito_capes === 'sim'));
    out.is_veiculo_internacional = veic;
    out.possui_credito_capes = cred;
    out.is_destaque_impacto = Boolean(dados && (dados.is_destaque_impacto === true || dados.is_destaque_impacto === 'sim'));
    out.registrado_lattes_inpi = Boolean(dados && (dados.registrado_lattes_inpi === true || dados.registrado_lattes_inpi === 'sim'));

    if (!dados || !String(dados.ppg_id || '').trim()) out.ppg_id = null;
    if (!dados || !String(dados.subtipo || '').trim()) out.subtipo = null;
    if (dados && dados.ano !== undefined && dados.ano !== null && dados.ano !== '') {
      const n = parseInt(dados.ano, 10);
      out.ano = Number.isFinite(n) ? n : null;
    }

    if (!veic) {
      out.pais_veiculo = null;
    } else {
      const pVeic = resolverPais(dados && dados.pais_veiculo);
      out.pais_veiculo = pVeic ? pVeic.iso2 : (String((dados && dados.pais_veiculo) || '').trim() || null);
    }

    const resLista = resolverPaisesLista(dados && dados.paises_coautores);
    out.paises_coautores = resLista.codigos.length ? resLista.codigos : null;

    if (!cred || !String((dados && dados.texto_credito_capes) || '').trim()) {
      out.texto_credito_capes = null;
    }
    return out;
  }

  function extrairDoi(raw) {
    const m = /(10\.\d{4,9}\/[^\s"<>]+)/i.exec(String(raw || '').trim());
    return m ? m[1].replace(/[.,;)]+$/, '') : '';
  }

  function ajustar(host, opts) {
    const form = host && host.querySelector('form');
    const grade = form && form.querySelector('.fc-grade');
    if (!form || !grade || form.classList.contains('producao-a4')) return;
    opts = opts || {};
    formAtual = form;
    form.classList.add('producao-a4', 'a4-familias');

    const h1 = document.createElement('h1');
    h1.className = 'a4f-titulo';
    h1.textContent = tr('Produção intelectual');
    form.insertBefore(h1, form.firstChild);
    form.querySelectorAll('.fc-campo-ajuda').forEach((el) => el.remove());

    const fam = () => { const d = document.createElement('div'); d.className = 'a4f-familia'; return d; };
    const par = (classe) => { const d = document.createElement('div'); d.className = 'a4f-par ' + classe; return d; };
    const mover = (destino, nome) => { const l = campoDe(form, nome); if (l) destino.appendChild(l); return l; };
    const controle = (l) => l && l.querySelector('select, input:not([type="hidden"]):not(.fc-data-picker), textarea');
    const segmentar = (l) => {
      const sel = l && l.querySelector('select');
      if (sel && window.CGT_FORM && window.CGT_FORM.segmentado) window.CGT_FORM.segmentado(sel);
      return sel;
    };
    const definirValor = (sel, val) => {
      if (!sel || sel.value) return;
      sel.value = val;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    };

    // ── Família 1: Vínculo e classificação ──────────────────────────────────
    const f1 = fam();
    const p1a = par('a4f-par--vinculo');
    const selIes = controle(mover(p1a, 'instituicao_id'));
    const lPpg = mover(p1a, 'ppg_id');
    f1.appendChild(p1a);
    const selPpg = controle(lPpg);
    const dicaPpg = lPpg ? dica(lPpg, '') : null;

    const lTema = mover(f1, 'tema_id');
    const selTema = controle(lTema);
    if (lTema) lTema.classList.add('a4f-campo-medio');

    const selFase = segmentar(mover(f1, 'fase_projeto'));
    const p1b = par('a4f-par--tipo');
    const selTipoManual = controle(mover(p1b, 'tipo_manual'));
    const lSubtipo = mover(p1b, 'subtipo');
    const selSubtipo = controle(lSubtipo);
    f1.appendChild(p1b);
    const opcoesSubtipo = selSubtipo
      ? Array.from(selSubtipo.options).map((o) => ({ value: o.value, text: o.textContent }))
      : [];

    const selCategoria = segmentar(mover(f1, 'categoria'));

    // ── Família 2: Identificação da produção ────────────────────────────────
    const f2 = fam();
    const lDoi = mover(f2, 'doi');
    const inpDoi = controle(lDoi);
    const acaoDoi = document.createElement('button');
    acaoDoi.type = 'button';
    acaoDoi.className = 'a4f-link a4f-dica';
    acaoDoi.textContent = tr('Buscar metadados pelo DOI');
    acaoDoi.hidden = true;
    if (lDoi) lDoi.appendChild(acaoDoi);
    const dicaDoi = lDoi ? dica(lDoi, '') : null;

    const inpTitulo = controle(mover(f2, 'titulo'));
    const p2 = par('a4f-par--prod-veiculo');
    const inpVeiculo = controle(mover(p2, 'veiculo'));
    const inpAno = controle(mover(p2, 'ano'));
    const inpIssn = controle(mover(p2, 'issn_isbn'));
    f2.appendChild(p2);

    // ── Família 3: Evidência de internacionalização (Critério D6) ───────────
    const f3 = fam();
    const lVeicInt = mover(f3, 'is_veiculo_internacional');
    const selVeicInt = segmentar(lVeicInt);

    const subPaisVeic = document.createElement('div');
    subPaisVeic.className = 'a4f-sub';
    const lPaisVeic = mover(subPaisVeic, 'pais_veiculo');
    if (lPaisVeic) lPaisVeic.classList.add('a4f-campo-medio');
    const inpPaisVeic = controle(lPaisVeic);
    const dicaPaisVeic = lPaisVeic ? dica(lPaisVeic, '') : null;
    f3.appendChild(subPaisVeic);

    const lPaisesCoaut = mover(f3, 'paises_coautores');
    const inpPaisesCoaut = controle(lPaisesCoaut);
    const dicaPaisesCoaut = lPaisesCoaut ? dica(lPaisesCoaut, '') : null;

    const lCoautores = mover(f3, 'coautores_estrangeiros');
    const inpCoautores = controle(lCoautores);

    const erroD6 = document.createElement('span');
    erroD6.className = 'a4f-erro';
    erroD6.setAttribute('role', 'alert');
    erroD6.hidden = true;
    f3.appendChild(erroD6);

    // ── Família 4: Crédito CAPES, detalhamento (Manual 6.2.5) e comprovante ──
    const f4 = fam();
    const lCredito = mover(f4, 'possui_credito_capes');
    const selCredito = segmentar(lCredito);
    const subCredito = document.createElement('div');
    subCredito.className = 'a4f-sub';
    mover(subCredito, 'texto_credito_capes');
    f4.appendChild(subCredito);

    const p4a = par('a4f-par--vinculo');
    const selDestaque = segmentar(mover(p4a, 'is_destaque_impacto'));
    const selLattes = segmentar(mover(p4a, 'registrado_lattes_inpi'));
    f4.appendChild(p4a);

    const lAgencias = mover(f4, 'agencias_fomentadoras');
    if (lAgencias) lAgencias.classList.add('a4f-campo-medio');
    mover(f4, 'descricao');
    mover(f4, 'resultados_obtidos_esperados');
    mover(f4, 'impactos_obtidos_esperados');
    mover(f4, 'arquivo_id');

    Array.from(grade.children).forEach((resto) => {
      if (!resto.classList.contains('fc-secao-titulo')) f4.appendChild(resto);
    });
    grade.querySelectorAll('.fc-secao-titulo').forEach((t) => t.remove());
    [f1, f2, f3, f4].forEach((f) => grade.appendChild(f));

    OPCIONAIS.forEach((n) => {
      const l = campoDe(form, n);
      if (l) l.classList.add('a4f-opcional');
    });

    // Datalist de países para pais_veiculo
    let dlPaises = document.getElementById('a4f-prod-paises');
    if (!dlPaises) {
      dlPaises = document.createElement('datalist');
      dlPaises.id = 'a4f-prod-paises';
      document.body.appendChild(dlPaises);
    }
    if (inpPaisVeic) inpPaisVeic.setAttribute('list', 'a4f-prod-paises');

    if (window.CGT_LISTAS && typeof window.CGT_LISTAS.paises === 'function') {
      Promise.resolve(window.CGT_LISTAS.paises()).then((lista) => {
        paisesLista = Array.isArray(lista) ? lista : [];
        paisIndex = construirIndicePaises(paisesLista);
        if (!dlPaises.childElementCount && paisesLista.length) {
          dlPaises.innerHTML = paisesLista
            .filter((p) => p && p.nome && p.iso2 !== 'BR')
            .map((p) => '<option value="' + p.nome.replace(/"/g, '&quot;') + '">')
            .join('');
        }
        atualizar();
      }).catch(() => {});
    }

    // Defaults em cadastro novo (sem bloquear crédito CAPES: apenas marca Sim)
    if (!opts.id) {
      definirValor(selFase, 'EXECUCAO_VIGENCIA');
      definirValor(selCategoria, 'CIENTIFICA');
      definirValor(selTipoManual, 'BIBLIOGRAFICA');
      definirValor(selCredito, 'sim');
      definirValor(selDestaque, 'nao');
      definirValor(selLattes, 'nao');
    }

    let ultimoTipoManual = null;
    function filtrarSubtipos() {
      if (!selSubtipo || !opcoesSubtipo.length) return;
      const tm = String((selTipoManual && selTipoManual.value) || '').trim().toUpperCase();
      if (tm === ultimoTipoManual) return;
      ultimoTipoManual = tm;
      const permitidos = SUBTIPOS_POR_TIPO[tm] || null;
      const atual = selSubtipo.value;
      const filtradas = permitidos
        ? opcoesSubtipo.filter((o) => !o.value || permitidos.includes(o.value))
        : opcoesSubtipo;
      selSubtipo.innerHTML = '';
      filtradas.forEach((o) => {
        const opt = document.createElement('option');
        opt.value = o.value;
        opt.textContent = o.text;
        selSubtipo.appendChild(opt);
      });
      if (atual && (!permitidos || permitidos.includes(atual))) {
        selSubtipo.value = atual;
      } else {
        selSubtipo.value = '';
      }
    }

    function aplicarPlaceholdersSubtipo() {
      const sub = String((selSubtipo && selSubtipo.value) || '').trim().toLowerCase();
      const ehReg = sub === 'patente' || sub === 'software' || sub === 'produto_tecnologico';
      if (inpVeiculo) {
        inpVeiculo.placeholder = ehReg
          ? tr('Órgão depositário / registro (ex.: INPI, USPTO)')
          : tr('Nome do periódico, editora, evento ou órgão');
      }
      if (inpIssn) {
        inpIssn.placeholder = ehReg
          ? tr('Ex.: BR 10 2026 000000-0 ou nº do registro')
          : tr('Ex.: 0000-0000 ou ISBN');
      }
    }

    // Busca automática no OpenAlex / Crossref por DOI
    let ultimoDoiBuscado = '';
    let buscandoDoi = false;
    async function buscarPorDoi(forcar) {
      const doi = extrairDoi(inpDoi && inpDoi.value);
      if (!doi || buscandoDoi) return;
      if (!forcar && doi === ultimoDoiBuscado) return;
      ultimoDoiBuscado = doi;
      buscandoDoi = true;
      if (dicaDoi) {
        dicaDoi.textContent = tr('Buscando metadados pelo DOI…');
        dicaDoi.hidden = false;
      }
      try {
        let titulo = '';
        let veiculo = '';
        let ano = '';
        let issn = '';
        let paisVeic = '';
        let paisesCoaut = [];
        let coautoresNomes = [];

        const rOa = await fetch('https://api.openalex.org/works/doi:' + encodeURIComponent(doi));
        if (rOa.ok) {
          const w = await rOa.json();
          titulo = w.title || w.display_name || '';
          const loc = w.primary_location || {};
          const src = loc.source || {};
          veiculo = src.display_name || (w.host_venue && w.host_venue.display_name) || src.host_organization_name || '';
          ano = w.publication_year ? String(w.publication_year) : '';
          issn = src.issn_l || (Array.isArray(src.issn) && src.issn[0]) || '';
          if (src.country_code) paisVeic = String(src.country_code).toUpperCase();
          else if (src.id) {
            try {
              const rSrc = await fetch('https://api.openalex.org/sources/' + encodeURIComponent(String(src.id).split('/').pop()));
              if (rSrc.ok) {
                const js = await rSrc.json();
                if (js && js.country_code) paisVeic = String(js.country_code).toUpperCase();
              }
            } catch (_) {}
          }
          const codSet = new Set();
          (w.authorships || []).forEach((a) => {
            const insts = a.institutions || [];
            const paisesAutor = new Set();
            insts.forEach((inst) => {
              if (inst && inst.country_code) {
                const cc = String(inst.country_code).toUpperCase();
                paisesAutor.add(cc);
                if (cc !== 'BR') codSet.add(cc);
              }
            });
            (a.countries || []).forEach((c) => {
              const cc = String(c || '').toUpperCase();
              if (cc) {
                paisesAutor.add(cc);
                if (cc !== 'BR') codSet.add(cc);
              }
            });
            const ehEstrangeiro = Array.from(paisesAutor).some((cc) => cc !== 'BR');
            const nomeAutor = a.author && a.author.display_name;
            if (ehEstrangeiro && nomeAutor) {
              const instNome = (insts[0] && insts[0].display_name) ? ' (' + insts[0].display_name + ')' : '';
              coautoresNomes.push(nomeAutor + instNome);
            }
          });
          paisesCoaut = Array.from(codSet);
        } else {
          const rCr = await fetch('https://api.crossref.org/works/' + encodeURIComponent(doi));
          if (rCr.ok) {
            const cr = await rCr.json();
            const msg = (cr && cr.message) || {};
            if (Array.isArray(msg.title) && msg.title[0]) {
              titulo = String(msg.title[0]).replace(/<[^>]+>/g, '').trim();
            }
            if (Array.isArray(msg['container-title']) && msg['container-title'][0]) {
              veiculo = String(msg['container-title'][0]).trim();
            }
            const parts = msg.issued && msg.issued['date-parts'] && msg.issued['date-parts'][0];
            if (Array.isArray(parts) && parts[0]) ano = String(parts[0]);
            if (Array.isArray(msg.ISSN) && msg.ISSN[0]) issn = String(msg.ISSN[0]);
          }
        }

        if (titulo && inpTitulo && (!inpTitulo.value.trim() || inpTitulo.value.startsWith('Artigo Científico Internacional ('))) {
          inpTitulo.value = titulo;
        }
        if (veiculo && inpVeiculo && (!inpVeiculo.value.trim() || inpVeiculo.value.includes('Periódico Internacional Indexado'))) {
          inpVeiculo.value = veiculo;
        }
        if (ano && inpAno && !inpAno.value.trim()) {
          inpAno.value = ano;
        }
        if (issn && inpIssn && !inpIssn.value.trim()) {
          inpIssn.value = issn;
        }
        if (paisVeic && selVeicInt && !selVeicInt.value) {
          selVeicInt.value = paisVeic !== 'BR' ? 'sim' : 'nao';
          selVeicInt.dispatchEvent(new Event('change', { bubbles: true }));
        }
        if (paisVeic && paisVeic !== 'BR' && inpPaisVeic && !inpPaisVeic.value.trim()) {
          const pInfo = resolverPais(paisVeic);
          inpPaisVeic.value = pInfo ? pInfo.nome : paisVeic;
        }
        if (paisesCoaut.length && inpPaisesCoaut && !inpPaisesCoaut.value.trim()) {
          inpPaisesCoaut.value = paisesCoaut.join(', ');
        }
        if (coautoresNomes.length && inpCoautores && !inpCoautores.value.trim()) {
          inpCoautores.value = coautoresNomes.slice(0, 8).join('; ');
        }

        if (dicaDoi) {
          dicaDoi.textContent = titulo ? tr('Metadados preenchidos pelo DOI.') : tr('DOI não localizado no OpenAlex ou Crossref.');
          dicaDoi.hidden = false;
        }
      } catch (_) {
        if (dicaDoi) {
          dicaDoi.textContent = tr('Não foi possível consultar o DOI agora.');
          dicaDoi.hidden = false;
        }
      } finally {
        buscandoDoi = false;
        atualizar();
      }
    }

    if (inpDoi) {
      inpDoi.addEventListener('change', () => { buscarPorDoi(false); });
    }
    acaoDoi.addEventListener('click', () => { buscarPorDoi(true); });

    const rodape = form.querySelector('.mb-acoes');
    const resumo = document.createElement('span');
    resumo.className = 'a4f-resumo';
    if (rodape) rodape.insertBefore(resumo, rodape.firstChild);
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.textContent = opts.id ? tr('Salvar alterações') : tr('Cadastrar produção');

    function atualizar() {
      filtrarSubtipos();
      aplicarPlaceholdersSubtipo();

      if (selFase && selFase.value === 'EXECUCAO_VIGENCIA' && selCredito && !selCredito.value) {
        definirValor(selCredito, 'sim');
      }

      if (acaoDoi) {
        acaoDoi.hidden = !extrairDoi(inpDoi && inpDoi.value);
      }

      if (dicaPpg) {
        const p = lerPpg(selPpg);
        dicaPpg.textContent = p ? [p.ies, p.nota ? tr('nota %{nota}', { nota: p.nota }) : ''].filter(Boolean).join(' · ') : '';
        dicaPpg.hidden = !dicaPpg.textContent;
      }

      const ehVeicInt = selVeicInt && selVeicInt.value === 'sim';
      subPaisVeic.hidden = !ehVeicInt;
      if (lPaisVeic) lPaisVeic.style.display = ehVeicInt ? '' : 'none';

      if (dicaPaisVeic) {
        const p = ehVeicInt ? resolverPais(inpPaisVeic && inpPaisVeic.value) : null;
        if (p) {
          dicaPaisVeic.textContent = [p.nome + ' (' + p.iso2 + ')', p.regiao, p.brics ? 'BRICS' : ''].filter(Boolean).join(' · ');
          dicaPaisVeic.hidden = false;
        } else {
          dicaPaisVeic.textContent = '';
          dicaPaisVeic.hidden = true;
        }
      }

      const listaCoaut = resolverPaisesLista(inpPaisesCoaut && inpPaisesCoaut.value);
      if (dicaPaisesCoaut) {
        if (listaCoaut.nomes.length) {
          dicaPaisesCoaut.textContent = tr('Países reconhecidos: %{paises}', { paises: listaCoaut.nomes.join(', ') })
            + (listaCoaut.naoReconhecidos.length
              ? ' · ' + tr('não reconhecido: %{itens}', { itens: listaCoaut.naoReconhecidos.join(', ') })
              : '');
          dicaPaisesCoaut.hidden = false;
        } else if (listaCoaut.apenasBrasil) {
          dicaPaisesCoaut.textContent = tr('Brasil (BR) não conta como coautoria internacional.');
          dicaPaisesCoaut.hidden = false;
        } else {
          dicaPaisesCoaut.textContent = '';
          dicaPaisesCoaut.hidden = true;
        }
      }

      const temCoautTexto = Boolean(inpCoautores && inpCoautores.value.trim());
      const temEvidencia = ehVeicInt || listaCoaut.codigos.length > 0 || temCoautTexto;
      if (lCoautores) {
        lCoautores.classList.toggle('a4f-opcional', ehVeicInt || listaCoaut.codigos.length > 0);
      }
      const mostrarErroD6 = Boolean(selVeicInt && selVeicInt.value === 'nao' && !temEvidencia);
      erroD6.hidden = !mostrarErroD6;
      erroD6.textContent = mostrarErroD6
        ? tr('Sem veículo internacional, informe os coautores estrangeiros ou ao menos um país estrangeiro.')
        : '';

      const temCred = selCredito && selCredito.value === 'sim';
      subCredito.hidden = !temCred;

      const faltam = [];
      const checar = (el, rotulo) => {
        if (!el || !String(el.value || '').trim()) faltam.push(rotulo);
      };
      checar(selIes, tr('IES'));
      checar(selTema, tr('tema estratégico'));
      checar(selFase, tr('fase'));
      checar(selTipoManual, tr('tipo oficial'));
      checar(selCategoria, tr('categoria'));
      checar(inpTitulo, tr('título'));
      checar(inpVeiculo, tr('veículo'));
      const anoNum = inpAno && String(inpAno.value || '').trim();
      if (!anoNum) faltam.push(tr('ano'));
      else if (Number(anoNum) < 2017 || Number(anoNum) > 2031) faltam.push(tr('ano entre 2017 e 2031'));
      checar(selVeicInt, tr('veículo internacional'));
      if (selVeicInt && selVeicInt.value && !temEvidencia) {
        faltam.push(tr('coautoria estrangeira (Critério D6)'));
      }

      resumo.textContent = faltam.length ? tr('Faltam: %{itens}.', { itens: faltam.join(', ') }) : '';
      resumo.classList.toggle('a4f-resumo--falta', faltam.length > 0);
    }

    form.addEventListener('change', atualizar);
    form.addEventListener('input', atualizar);
    [selIes, selPpg, selTema].forEach((sel) => {
      if (sel && sel.tagName === 'SELECT') {
        new MutationObserver(() => setTimeout(atualizar, 0)).observe(sel, { childList: true });
      }
    });
    atualizar();
  }

  window.CGT_PRODUCAO_A4 = { ajustar, derivar, temEvidenciaD6 };
})();
