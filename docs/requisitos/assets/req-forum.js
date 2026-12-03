/**
 * req-forum.js — Fórum de revisão inline de Requisitos do Sistema
 * Vanilla JS, sem build step. Carregado EXCLUSIVAMENTE no mkdocs-requisitos.yml.
 *
 * Funcionalidades:
 *  - Destaque de trechos via TextQuoteSelector (W3C)
 *  - Drawer lateral com threads, mensagens, respostas, mudança de status
 *  - Botão flutuante ao selecionar texto
 *  - Botões discretos de comentário por seção (h2/h3/h4)
 *  - Página "discussoes/" — painel global de threads
 *  - Deep-link #thread-{id}
 *  - Notificações XSS-safe (textContent sempre)
 */

(function () {
  'use strict';

  /* ── Estado global ─────────────────────────────────────────── */
  let _threads = [];
  let _me = null;
  let _pageSlug = '';
  let _activeTab = 'abertas';
  let _pendingQuote = null;   // { quote_exact, quote_prefix, quote_suffix, section_anchor }
  let _drawerOpen = false;
  let _focusThreadId = null;

  /* ── Utilitários ───────────────────────────────────────────── */

  function escHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function tn(s) {
    // Cria text node safe
    return document.createTextNode(String(s || ''));
  }

  function el(tag, attrs, children) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'className') e.className = v;
      else if (k === 'dataset') Object.assign(e.dataset, v);
      else if (k === 'style') Object.assign(e.style, v);
      else e.setAttribute(k, v);
    }
    for (const c of (children || [])) {
      if (c == null) continue;
      if (typeof c === 'string') e.appendChild(tn(c));
      else e.appendChild(c);
    }
    return e;
  }

  function formatDate(iso) {
    if (!iso) return '';
    try {
      return new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      }).format(new Date(iso));
    } catch { return iso; }
  }

  function getPageSlug() {
    // /requisitos/02-perfis-acesso/ → "02-perfis-acesso"
    // /requisitos/ → "" (index)
    // /requisitos/discussoes/ → "discussoes"
    const path = window.location.pathname.replace(/^\/requisitos\/?/, '').replace(/\/$/, '');
    return path || 'index';
  }

  // Ícone de balão traçado, herdando a cor do texto. SVG inline porque a CSP
  // de /requisitos/ não libera a fonte de ícones usada no resto do sistema.
  const ICONE_BALAO =
    '<svg class="req-icon" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" ' +
    'fill="none" stroke="currentColor" stroke-width="1.4" ' +
    'stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M14 9.5a1.5 1.5 0 0 1-1.5 1.5H6l-3 2.5V11H3.5A1.5 1.5 0 0 1 2 9.5v-6A1.5 1.5 0 0 1 3.5 2h9A1.5 1.5 0 0 1 14 3.5z"/>' +
    '</svg>';

  function iconeBalao() {
    const span = el('span', { className: 'req-icon-wrap' });
    span.innerHTML = ICONE_BALAO;
    return span;
  }

  // Três níveis visuais, não sete cores: quem modera o documento (admin),
  // quem compõe os comitês (comite) e os demais participantes (membro).
  function profileBadgeClass(perfil) {
    if (!perfil) return 'membro';
    const p = perfil.toLowerCase();
    if (p.includes('administrativo') || p.includes('gestor')) return 'comite';
    if (p.includes('admin')) return 'admin';
    return 'membro';
  }

  function statusLabel(s) {
    return { aberta: 'Aberta', em_analise: 'Em análise', incorporada: 'Incorporada', recusada: 'Recusada' }[s] || s;
  }

  /* ── API ───────────────────────────────────────────────────── */

  async function apiFetch(url, opts) {
    const res = await fetch(url, { credentials: 'include', ...opts });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status}: ${txt.slice(0, 200)}`);
    }
    return res.json();
  }

  async function loadMe() {
    try {
      _me = await apiFetch('/api/requisitos/me');
    } catch (e) {
      console.warn('[req-forum] /me falhou:', e.message);
      _me = null;
    }
  }

  async function loadThreads(slugOverride) {
    const slug = slugOverride !== undefined ? slugOverride : _pageSlug;
    try {
      const qs = slug ? `?page_slug=${encodeURIComponent(slug)}` : '';
      _threads = await apiFetch(`/api/requisitos/threads${qs}`);
    } catch (e) {
      console.warn('[req-forum] threads falhou:', e.message);
      _threads = [];
    }
  }

  async function postThread(payload) {
    return apiFetch('/api/requisitos/threads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }

  async function postMensagem(threadId, corpo) {
    return apiFetch(`/api/requisitos/threads/${threadId}/mensagens`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ corpo }),
    });
  }

  async function patchMensagem(mensagemId, corpo) {
    return apiFetch(`/api/requisitos/mensagens/${mensagemId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ corpo }),
    });
  }

  async function patchStatus(threadId, status, nota) {
    return apiFetch(`/api/requisitos/threads/${threadId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, nota: nota || null }),
    });
  }

  /* ── TextQuoteSelector ─────────────────────────────────────── */

  /**
   * Localiza quote_exact no texto do container, usando prefix/suffix para desambiguar.
   * Retorna o Range ou null.
   */
  function findQuoteRange(container, quoteExact, prefix, suffix) {
    if (!quoteExact) return null;
    const text = container.textContent || '';
    let idx = -1;

    if (prefix || suffix) {
      // Tenta encontrar com contexto
      const ctx = (prefix || '') + quoteExact + (suffix || '');
      const ctxIdx = text.indexOf(ctx);
      if (ctxIdx !== -1) {
        idx = ctxIdx + (prefix || '').length;
      }
    }

    if (idx === -1) {
      idx = text.indexOf(quoteExact);
    }

    if (idx === -1) return null;

    // Percorre o DOM para encontrar o Range exato
    return findRangeByOffset(container, idx, idx + quoteExact.length);
  }

  function findRangeByOffset(root, start, end) {
    let charCount = 0;
    let startNode = null, startOffset = 0, endNode = null, endOffset = 0;

    function walk(node) {
      if (startNode && endNode) return;
      if (node.nodeType === Node.TEXT_NODE) {
        const len = node.textContent.length;
        if (!startNode && charCount + len > start) {
          startNode = node;
          startOffset = start - charCount;
        }
        if (!endNode && charCount + len >= end) {
          endNode = node;
          endOffset = end - charCount;
        }
        charCount += len;
      } else {
        for (const child of node.childNodes) {
          walk(child);
          if (startNode && endNode) return;
        }
      }
    }

    walk(root);
    if (!startNode || !endNode) return null;

    try {
      const range = document.createRange();
      range.setStart(startNode, startOffset);
      range.setEnd(endNode, endOffset);
      return range;
    } catch { return null; }
  }

  /* ── Destaques ─────────────────────────────────────────────── */

  function applyHighlights(container) {
    for (const thread of _threads) {
      if (!thread.quote_exact) continue;
      try {
        const range = findQuoteRange(
          container,
          thread.quote_exact,
          thread.quote_prefix,
          thread.quote_suffix
        );
        if (!range) {
          thread._stale = true;
          continue;
        }
        thread._stale = false;
        const mark = el('mark', {
          className: 'req-highlight',
          dataset: { threadId: thread.id, status: thread.status },
          title: `Ver discussão: ${thread.mensagens[0]?.corpo?.slice(0, 60) || ''}`,
        });
        try {
          range.surroundContents(mark);
        } catch {
          // Range cruza nós — extrai e envolve de outra forma
          const frag = range.extractContents();
          mark.appendChild(frag);
          range.insertNode(mark);
        }
        mark.addEventListener('click', () => openDrawerOnThread(thread.id));
      } catch (e) {
        console.warn('[req-forum] highlight falhou para thread', thread.id, e.message);
      }
    }
  }

  /* ── Botões de seção ───────────────────────────────────────── */

  function countThreadsForSection(anchor) {
    return _threads.filter(
      t => t.section_anchor === anchor && ['aberta', 'em_analise'].includes(t.status)
    ).length;
  }

  function insertSectionButtons(container) {
    const headings = container.querySelectorAll('h2[id], h3[id], h4[id]');
    for (const h of headings) {
      const anchor = h.id;
      const count = countThreadsForSection(anchor);
      // Sem contador quando não há discussão: o número "0" em cada heading
      // é ruído. O ícone sozinho já convida a comentar.
      const filhos = [iconeBalao()];
      if (count > 0) filhos.push(el('span', { className: 'req-count' }, [String(count)]));

      const btn = el('button', {
        className: 'req-section-btn' + (count > 0 ? ' has-threads' : ''),
        dataset: { anchor },
      }, filhos);

      const rotulo = count === 0
        ? 'Comentar esta seção'
        : (count === 1 ? '1 discussão nesta seção' : `${count} discussões nesta seção`);
      btn.setAttribute('aria-label', rotulo);
      btn.title = rotulo;
      btn.addEventListener('click', () => {
        _pendingQuote = null;
        openDrawerFilteredBySection(anchor);
      });
      h.appendChild(btn);
    }
  }

  /* ── Drawer ────────────────────────────────────────────────── */

  function buildDrawer() {
    if (document.getElementById('req-drawer')) return;

    // Overlay
    const overlay = el('div', { id: 'req-overlay' });
    overlay.addEventListener('click', closeDrawer);

    // Botão toggle
    const toggle = el('button', { id: 'req-drawer-toggle' }, [
      iconeBalao(),
      el('span', { className: 'req-toggle-label' }, ['Discussões']),
      el('span', { id: 'req-drawer-count' }, ['0']),
    ]);
    toggle.addEventListener('click', toggleDrawer);

    // Drawer
    const drawer = el('div', { id: 'req-drawer' });
    drawer.innerHTML = ''; // reset

    const header = el('div', { className: 'req-drawer-header' }, [
      el('h2', { className: 'req-drawer-title' }, ['Discussões']),
      el('button', { className: 'req-drawer-close', title: 'Fechar' }, ['✕']),
    ]);
    header.querySelector('.req-drawer-close').addEventListener('click', closeDrawer);

    const tabs = el('div', { className: 'req-tabs' });
    for (const [key, label] of [
      ['abertas', 'Abertas'],
      ['em_analise', 'Em análise'],
      ['resolvidas', 'Resolvidas'],
      ['todas', 'Todas'],
    ]) {
      const tab = el('button', { className: 'req-tab' + (key === _activeTab ? ' active' : ''), dataset: { tab: key } }, [label]);
      tab.addEventListener('click', () => setTab(key));
      tabs.appendChild(tab);
    }

    const body = el('div', { className: 'req-drawer-body', id: 'req-drawer-body' });

    drawer.appendChild(header);
    drawer.appendChild(tabs);
    drawer.appendChild(body);

    // Botão flutuante para comentar trecho
    const floatBtn = el('button', { id: 'req-comment-float' }, [
      iconeBalao(),
      el('span', {}, ['Comentar trecho']),
    ]);
    floatBtn.addEventListener('click', onFloatBtnClick);

    document.body.appendChild(overlay);
    document.body.appendChild(toggle);
    document.body.appendChild(drawer);
    document.body.appendChild(floatBtn);
  }

  function updateDrawerCount() {
    const countEl = document.getElementById('req-drawer-count');
    if (countEl) {
      const open = _threads.filter(t => t.status === 'aberta' || t.status === 'em_analise').length;
      countEl.textContent = String(open);
    }
  }

  function setTab(tab) {
    _activeTab = tab;
    document.querySelectorAll('.req-tab').forEach(t => {
      t.classList.toggle('active', t.dataset.tab === tab);
    });
    renderDrawerBody();
  }

  function toggleDrawer() {
    if (_drawerOpen) closeDrawer();
    else openDrawer();
  }

  function openDrawer() {
    _drawerOpen = true;
    document.getElementById('req-drawer')?.classList.add('open');
    document.getElementById('req-overlay')?.classList.add('visible');
    renderDrawerBody();
  }

  function closeDrawer() {
    _drawerOpen = false;
    document.getElementById('req-drawer')?.classList.remove('open');
    document.getElementById('req-overlay')?.classList.remove('visible');
    _pendingQuote = null;
    _focusThreadId = null;
  }

  function openDrawerOnThread(threadId) {
    _focusThreadId = threadId;
    _activeTab = 'todas';
    openDrawer();
    setTimeout(() => {
      const card = document.querySelector(`[data-thread-card-id="${threadId}"]`);
      if (card) {
        card.classList.add('highlighted');
        card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 100);
  }

  function openDrawerFilteredBySection(anchor) {
    openDrawer();
    // Renderizar body já feito pelo openDrawer; agora mostrar formulário se precisar
  }

  function getFilteredThreads() {
    if (_activeTab === 'todas') return _threads;
    if (_activeTab === 'resolvidas') return _threads.filter(t => t.status === 'incorporada' || t.status === 'recusada');
    return _threads.filter(t => t.status === _activeTab);
  }

  function renderDrawerBody() {
    const body = document.getElementById('req-drawer-body');
    if (!body) return;
    body.innerHTML = '';

    // Formulário de nova thread (se houver pendingQuote ou modo padrão)
    if (_pendingQuote !== null) {
      body.appendChild(buildNewThreadForm());
    }

    const filtered = getFilteredThreads();

    if (filtered.length === 0 && _pendingQuote === null) {
      body.appendChild(el('div', { className: 'req-empty' }, ['Nenhuma discussão nesta aba.']));
      return;
    }

    for (const thread of filtered) {
      const card = buildThreadCard(thread);
      body.appendChild(card);
    }

    if (_focusThreadId) {
      setTimeout(() => {
        const card = document.querySelector(`[data-thread-card-id="${_focusThreadId}"]`);
        if (card) {
          card.classList.add('highlighted');
          card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }, 50);
    }
  }

  function buildThreadCard(thread) {
    const card = el('div', { className: 'req-thread-card', dataset: { threadCardId: thread.id } });

    // Meta: status badge + autor + data
    const meta = el('div', { className: 'req-thread-meta' });
    const badge = el('span', { className: 'req-status-badge', dataset: { status: thread.status } });
    badge.textContent = statusLabel(thread.status);
    meta.appendChild(badge);

    const authorSpan = el('span', { style: { fontSize: '0.8rem', color: 'var(--req-text-muted)' } });
    authorSpan.textContent = thread.autor_email;
    meta.appendChild(authorSpan);

    const dateSpan = el('span', { style: { fontSize: '0.75rem', color: 'var(--req-text-muted)', marginLeft: 'auto' } });
    dateSpan.textContent = formatDate(thread.criado_em);
    meta.appendChild(dateSpan);
    card.appendChild(meta);

    // Trecho citado
    if (thread.quote_exact) {
      const q = el('blockquote', { className: 'req-thread-quote' + (thread._stale ? ' stale' : '') });
      q.textContent = thread.quote_exact;
      if (thread._stale) {
        const staleLabel = el('span', { className: 'req-thread-quote-stale-label' });
        staleLabel.textContent = '⚠ Trecho atualizado na versão atual';
        q.appendChild(staleLabel);
      }
      card.appendChild(q);
    }

    // Mensagens
    const msgContainer = el('div', { className: 'req-messages' });
    for (const msg of (thread.mensagens || [])) {
      msgContainer.appendChild(buildMessageEl(msg));
    }
    card.appendChild(msgContainer);

    // Formulário de resposta
    const replyForm = buildReplyForm(thread);
    card.appendChild(replyForm);

    return card;
  }

  function buildMessageEl(msg) {
    const wrapper = el('div', { className: 'req-message', dataset: { msgId: msg.id } });

    const header = el('div', { className: 'req-message-header' });

    const authorEl = el('span', { className: 'req-message-author' });
    authorEl.textContent = msg.autor_nome || msg.autor_email;
    header.appendChild(authorEl);

    if (msg.autor_ies) {
      const iesEl = el('span', { className: 'req-message-ies' });
      iesEl.textContent = `· ${msg.autor_ies}`;
      header.appendChild(iesEl);
    }

    if (msg.autor_perfil) {
      const profileBadge = el('span', { className: `req-profile-badge ${profileBadgeClass(msg.autor_perfil)}` });
      profileBadge.textContent = msg.autor_perfil;
      header.appendChild(profileBadge);
    }

    const dateEl = el('span', { className: 'req-message-date' });
    dateEl.textContent = formatDate(msg.criado_em);
    header.appendChild(dateEl);

    wrapper.appendChild(header);

    const body = el('div', { className: 'req-message-body' });
    body.textContent = msg.corpo;
    wrapper.appendChild(body);

    if (msg.editado_em) {
      const editedEl = el('div', { className: 'req-message-edited' });
      editedEl.textContent = `(editado em ${formatDate(msg.editado_em)})`;
      wrapper.appendChild(editedEl);
    }

    // Botão de editar (só o autor)
    if (_me && _me.email === msg.autor_email) {
      const editBtn = el('button', { className: 'req-btn req-btn-secondary', style: { marginTop: '6px', fontSize: '0.75rem', padding: '3px 8px' } });
      editBtn.textContent = 'Editar';
      editBtn.addEventListener('click', () => toggleEditMode(wrapper, msg));
      wrapper.appendChild(editBtn);
    }

    return wrapper;
  }

  function toggleEditMode(msgEl, msg) {
    const existing = msgEl.querySelector('.req-edit-form');
    if (existing) {
      existing.remove();
      return;
    }
    const form = el('div', { className: 'req-edit-form', style: { marginTop: '8px' } });
    const ta = el('textarea', { style: { width: '100%', minHeight: '60px', padding: '6px', fontFamily: 'inherit', fontSize: '0.84rem', boxSizing: 'border-box', borderRadius: '6px', border: '1px solid var(--req-border)', background: 'var(--req-bg)', color: 'var(--req-text)' } });
    ta.value = msg.corpo;
    const saveBtn = el('button', { className: 'req-btn req-btn-primary', style: { marginTop: '6px', marginRight: '6px' } });
    saveBtn.textContent = 'Salvar';
    const cancelBtn = el('button', { className: 'req-btn req-btn-secondary', style: { marginTop: '6px' } });
    cancelBtn.textContent = 'Cancelar';

    saveBtn.addEventListener('click', async () => {
      const val = ta.value.trim();
      if (!val) return;
      saveBtn.disabled = true;
      try {
        await patchMensagem(msg.id, val);
        msg.corpo = val;
        msg.editado_em = new Date().toISOString();
        // Re-render card
        await refreshAndRender();
      } catch (e) {
        console.error('[req-forum] editar mensagem falhou:', e.message);
        alert('Erro ao salvar a edição. Tente novamente.');
        saveBtn.disabled = false;
      }
    });

    cancelBtn.addEventListener('click', () => form.remove());

    form.appendChild(ta);
    form.appendChild(saveBtn);
    form.appendChild(cancelBtn);
    msgEl.appendChild(form);
  }

  function buildReplyForm(thread) {
    const form = el('div', { className: 'req-reply-form' });

    if (!_me) {
      const info = el('p', { style: { fontSize: '0.8rem', color: 'var(--req-text-muted)', margin: '0' } });
      info.textContent = 'Faça login para responder.';
      form.appendChild(info);
      return form;
    }

    const ta = el('textarea', { placeholder: 'Escreva uma resposta…' });
    const actions = el('div', { className: 'req-reply-form-actions' });

    const sendBtn = el('button', { className: 'req-btn req-btn-primary' });
    sendBtn.textContent = 'Responder';
    sendBtn.addEventListener('click', async () => {
      const val = ta.value.trim();
      if (!val) return;
      sendBtn.disabled = true;
      try {
        await postMensagem(thread.id, val);
        ta.value = '';
        await refreshAndRender();
      } catch (e) {
        console.error('[req-forum] responder falhou:', e.message);
        alert('Erro ao enviar resposta. Tente novamente.');
        sendBtn.disabled = false;
      }
    });

    actions.appendChild(sendBtn);

    // Mudar status (só admin/comitê)
    if (_me.pode_alterar_status) {
      const statusSel = el('select', { className: 'req-status-select' });
      for (const [val, label] of [
        ['aberta', 'Aberta'],
        ['em_analise', 'Em análise'],
        ['incorporada', 'Incorporada'],
        ['recusada', 'Recusada'],
      ]) {
        const opt = el('option', { value: val });
        opt.textContent = label;
        if (val === thread.status) opt.selected = true;
        statusSel.appendChild(opt);
      }

      const changeBtn = el('button', { className: 'req-btn req-btn-secondary' });
      changeBtn.textContent = 'Alterar status';
      changeBtn.addEventListener('click', async () => {
        const newStatus = statusSel.value;
        if (newStatus === thread.status) return;
        const nota = prompt('Nota ou justificativa (opcional):');
        if (nota === null) return; // cancelado
        changeBtn.disabled = true;
        try {
          await patchStatus(thread.id, newStatus, nota);
          await refreshAndRender();
        } catch (e) {
          console.error('[req-forum] status falhou:', e.message);
          alert('Erro ao alterar status.');
          changeBtn.disabled = false;
        }
      });

      actions.appendChild(statusSel);
      actions.appendChild(changeBtn);
    }

    form.appendChild(ta);
    form.appendChild(actions);
    return form;
  }

  function buildNewThreadForm() {
    const form = el('div', { className: 'req-new-thread-form' });
    const title = el('h4', {});
    title.textContent = _pendingQuote?.section_anchor
      ? `Nova discussão na seção #${_pendingQuote.section_anchor}`
      : 'Nova discussão';
    form.appendChild(title);

    if (_pendingQuote?.quote_exact) {
      const preview = el('div', { className: 'req-new-thread-quote-preview' });
      preview.textContent = `"${_pendingQuote.quote_exact}"`;
      form.appendChild(preview);
    }

    const ta = el('textarea', { placeholder: 'Descreva sua dúvida ou sugestão sobre este requisito…' });
    form.appendChild(ta);

    const actions = el('div', { className: 'req-reply-form-actions', style: { marginTop: '8px' } });

    const sendBtn = el('button', { className: 'req-btn req-btn-primary' });
    sendBtn.textContent = 'Abrir discussão';

    sendBtn.addEventListener('click', async () => {
      const val = ta.value.trim();
      if (!val) return;
      sendBtn.disabled = true;
      try {
        const payload = {
          page_slug: _pageSlug,
          section_anchor: _pendingQuote?.section_anchor || null,
          quote_exact: _pendingQuote?.quote_exact || null,
          quote_prefix: _pendingQuote?.quote_prefix || null,
          quote_suffix: _pendingQuote?.quote_suffix || null,
          doc_version: 'v1.0',
          corpo: val,
        };
        await postThread(payload);
        _pendingQuote = null;
        await refreshAndRender();
        // Reaplicar highlights
        const article = document.querySelector('article') || document.querySelector('.md-content__inner');
        if (article) {
          removeHighlights(article);
          applyHighlights(article);
          updateSectionButtons();
        }
      } catch (e) {
        console.error('[req-forum] criar thread falhou:', e.message);
        alert('Erro ao criar discussão. Tente novamente.');
        sendBtn.disabled = false;
      }
    });

    const cancelBtn = el('button', { className: 'req-btn req-btn-secondary' });
    cancelBtn.textContent = 'Cancelar';
    cancelBtn.addEventListener('click', () => {
      _pendingQuote = null;
      renderDrawerBody();
    });

    actions.appendChild(sendBtn);
    actions.appendChild(cancelBtn);
    form.appendChild(actions);
    return form;
  }

  function removeHighlights(container) {
    container.querySelectorAll('mark.req-highlight').forEach(mark => {
      const parent = mark.parentNode;
      while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
      parent.removeChild(mark);
    });
  }

  function updateSectionButtons() {
    document.querySelectorAll('.req-section-btn').forEach(btn => {
      const anchor = btn.dataset.anchor;
      const count = countThreadsForSection(anchor);
      const countEl = btn.querySelector('.req-count');
      if (countEl) countEl.textContent = String(count);
    });
  }

  async function refreshAndRender() {
    await loadThreads();
    updateDrawerCount();
    renderDrawerBody();
    updateSectionButtons();
  }

  /* ── Seleção de trecho ─────────────────────────────────────── */

  function captureSelection() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    const range = sel.getRangeAt(0);
    const quoteExact = sel.toString().trim();
    if (!quoteExact || quoteExact.length < 2) return null;

    // Verificar se a seleção está dentro do article
    const article = document.querySelector('article') || document.querySelector('.md-content__inner');
    if (!article || !article.contains(range.commonAncestorContainer)) return null;

    // Buscar heading pai mais próximo
    let sectionAnchor = null;
    let node = range.startContainer;
    while (node && node !== article) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        const tag = node.tagName.toLowerCase();
        if (['h2', 'h3', 'h4'].includes(tag) && node.id) {
          sectionAnchor = node.id;
          break;
        }
        // Buscar heading anterior no mesmo nível
        let prev = node.previousElementSibling;
        while (prev) {
          const pt = prev.tagName.toLowerCase();
          if (['h2', 'h3', 'h4'].includes(pt) && prev.id) {
            sectionAnchor = prev.id;
            break;
          }
          prev = prev.previousElementSibling;
        }
        if (sectionAnchor) break;
      }
      node = node.parentNode;
    }

    // Calcular prefix e suffix (32 chars do texto completo do artigo)
    const fullText = article.textContent || '';
    const idx = fullText.indexOf(quoteExact);
    let prefix = '', suffix = '';
    if (idx !== -1) {
      prefix = fullText.slice(Math.max(0, idx - 32), idx);
      suffix = fullText.slice(idx + quoteExact.length, idx + quoteExact.length + 32);
    }

    return { quote_exact: quoteExact, quote_prefix: prefix, quote_suffix: suffix, section_anchor: sectionAnchor };
  }

  function positionFloatBtn(btn) {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    btn.style.left = `${rect.left + window.scrollX + rect.width / 2 - btn.offsetWidth / 2}px`;
    btn.style.top = `${rect.top + window.scrollY - btn.offsetHeight - 8}px`;
  }

  function onSelectionChange() {
    const btn = document.getElementById('req-comment-float');
    if (!btn) return;
    const captured = captureSelection();
    if (captured) {
      btn.classList.add('visible');
      positionFloatBtn(btn);
    } else {
      btn.classList.remove('visible');
    }
  }

  function onFloatBtnClick() {
    const captured = captureSelection();
    const btn = document.getElementById('req-comment-float');
    if (btn) btn.classList.remove('visible');
    if (captured) {
      _pendingQuote = captured;
      _activeTab = 'todas';
      openDrawer();
    }
    window.getSelection()?.removeAllRanges();
  }

  /* ── Painel global de Discussões ───────────────────────────── */

  async function renderDiscussioesPanel() {
    const panel = document.getElementById('req-discussoes-panel');
    if (!panel) return;

    panel.innerHTML = '';
    panel.appendChild(el('p', { className: 'req-loading' }, ['Carregando discussões…']));

    await loadThreads('');  // sem filtro de slug
    panel.innerHTML = '';

    // Controles
    const controls = el('div', { className: 'req-panel-controls' });
    const searchInput = el('input', { type: 'text', placeholder: 'Buscar no texto das mensagens…' });
    const statusFilter = el('select', {});
    for (const [val, label] of [
      ['', 'Todos os status'],
      ['aberta', 'Abertas'],
      ['em_analise', 'Em análise'],
      ['incorporada', 'Incorporadas'],
      ['recusada', 'Recusadas'],
    ]) {
      const opt = el('option', { value: val });
      opt.textContent = label;
      statusFilter.appendChild(opt);
    }

    controls.appendChild(searchInput);
    controls.appendChild(statusFilter);
    panel.appendChild(controls);

    const tableWrapper = el('div', {});
    panel.appendChild(tableWrapper);

    function rerender() {
      const q = searchInput.value.trim().toLowerCase();
      const sf = statusFilter.value;
      const filtered = _threads.filter(t => {
        if (sf && t.status !== sf) return false;
        if (q) {
          const text = [
            t.page_slug, t.quote_exact,
            ...(t.mensagens || []).map(m => m.corpo),
          ].join(' ').toLowerCase();
          if (!text.includes(q)) return false;
        }
        return true;
      });

      tableWrapper.innerHTML = '';
      if (filtered.length === 0) {
        tableWrapper.appendChild(el('p', { className: 'req-empty' }, ['Nenhuma discussão encontrada.']));
        return;
      }

      const table = el('table', { className: 'req-panel-table' });
      const thead = el('thead', {}, [
        el('tr', {}, [
          el('th', {}, ['Página']),
          el('th', {}, ['Trecho']),
          el('th', {}, ['Status']),
          el('th', {}, ['Respostas']),
          el('th', {}, ['Última atividade']),
        ]),
      ]);
      table.appendChild(thead);

      const tbody = el('tbody', {});
      for (const t of filtered) {
        const link = el('a', { href: `/requisitos/${t.page_slug}/#thread-${t.id}` });
        link.textContent = t.page_slug;

        const badge = el('span', { className: 'req-status-badge', dataset: { status: t.status } });
        badge.textContent = statusLabel(t.status);

        const quoteEl = el('div', { className: 'req-panel-quote' });
        quoteEl.textContent = t.quote_exact ? `"${t.quote_exact}"` : '(comentário de seção)';

        const tr = el('tr', {}, [
          el('td', {}, [link]),
          el('td', {}, [quoteEl]),
          el('td', {}, [badge]),
          el('td', {}, [String((t.mensagens || []).length)]),
          el('td', {}, [formatDate(t.atualizado_em)]),
        ]);
        tbody.appendChild(tr);
      }
      table.appendChild(tbody);
      tableWrapper.appendChild(table);
    }

    searchInput.addEventListener('input', rerender);
    statusFilter.addEventListener('change', rerender);
    rerender();
  }

  /* ── Deep link ─────────────────────────────────────────────── */

  function handleDeepLink() {
    const hash = window.location.hash;
    if (!hash.startsWith('#thread-')) return;
    const threadId = hash.slice('#thread-'.length);
    if (!threadId) return;
    _focusThreadId = threadId;
    setTimeout(() => openDrawerOnThread(threadId), 400);
  }

  /* ── Init principal ────────────────────────────────────────── */

  async function init() {
    _pageSlug = getPageSlug();
    const isDiscussoes = _pageSlug === 'discussoes';

    // Carregar dados
    await Promise.all([loadMe(), loadThreads(isDiscussoes ? '' : undefined)]);

    if (isDiscussoes) {
      renderDiscussioesPanel();
      return;
    }

    // Localizar área de conteúdo
    const article = document.querySelector('article') || document.querySelector('.md-content__inner');
    if (!article) return;

    // Construir UI
    buildDrawer();
    updateDrawerCount();

    // Aplicar destaques
    applyHighlights(article);
    insertSectionButtons(article);

    // Eventos de seleção
    document.addEventListener('mouseup', onSelectionChange);
    document.addEventListener('touchend', onSelectionChange);
    document.addEventListener('selectionchange', () => {
      // Ocultar se seleção perdida
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) {
        const btn = document.getElementById('req-comment-float');
        if (btn) btn.classList.remove('visible');
      }
    });

    // Deep link
    handleDeepLink();
  }

  // Aguardar DOM pronto
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
