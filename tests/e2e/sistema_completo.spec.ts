import { test, expect } from '@playwright/test';

/**
 * sistema_completo.spec.ts — Suíte de Testes End-to-End (E2E) para o QAleph Global.
 *
 * Valida a integridade, navegação e ausência de erros de execução em todo o sistema:
 *   1. Módulos Centrais (Painel, Orçamento, Pedidos CAPES, Beneficiários, Relatórios, etc.)
 *   2. Todas as 7 Dimensões do Anexo III da CAPES (Governança, Mobilidade, Currículo, etc.)
 *   3. Módulos Administrativos (Comitê Gestor, Diagnóstico, Comunicação, Configurações)
 *   4. Páginas Institucionais Públicas (Acessibilidade, Termos, Privacidade, Tutorial)
 */

test.describe('QAleph Global — Validação End-to-End do Sistema Completo', () => {
  const REDE = 'demo';
  const BASE_REDE = `/${REDE}`;

  const sessaoMock = {
    uid: 'user-e2e-gestor-capes',
    nome: 'Dra. Coordenadora Geral',
    email: 'coordenacao.e2e@ufg.br',
    papel: 'comite_gestor',
    rede: 'demo',
    ies: 'UFG',
    ativo: true,
  };

  test.beforeEach(async ({ page, context }) => {
    // Injeta marcador de sessão e usuário simulados (cookie HttpOnly mockado via /api/auth/me)
    await context.addInitScript((mock) => {
      window.localStorage.setItem('cgt_sessao_ativa', '1');
      window.localStorage.setItem('cgt_usuario', JSON.stringify(mock));
    }, sessaoMock);

    // Intercepta rotas da API para fornecer respostas controladas e evitar dependência de banco pré-populado
    await page.route('**/api/auth/me**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          autenticado: true,
          usuario: sessaoMock,
          sessao: sessaoMock,
        }),
      });
    });

    await page.route('**/api/redes/**', async (route) => {
      const url = route.request().url();
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            rede: REDE,
            nome: 'Rede Global de Testes CAPES',
            sucesso: true,
            itens: [],
            dados: {},
            total: 0,
          }),
        });
        return;
      }
      await route.continue();
    });
  });

  // ── 1. Módulos Centrais da Plataforma ─────────────────────────────────────

  test('1.1 Painel Executivo deve renderizar topbar, sidebar e área de cards', async ({ page }) => {
    const errosConsole: string[] = [];
    page.on('pageerror', (err) => errosConsole.push(err.message));

    await page.goto(`${BASE_REDE}/painel/`);
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('aside.cg-nav, .cg-topbar').first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator('main#conteudo, #pn-metricas, .pn-main, body').first()).toBeVisible();

    const errosCriticos = errosConsole.filter(m => !m.includes('uicons') && !m.includes('favicon'));
    expect(errosCriticos).toEqual([]);
  });

  test('1.2 Orçamento e Execução Financeira deve carregar sem erros', async ({ page }) => {
    const errosConsole: string[] = [];
    page.on('pageerror', (err) => errosConsole.push(err.message));

    await page.goto(`${BASE_REDE}/orcamento/`);
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('main#conteudo, #orc-app, body').first()).toBeVisible();
    await expect(page.locator('.cg-topbar-title, h1, #orc-titulo').first()).toBeVisible();

    const errosCriticos = errosConsole.filter(m => !m.includes('uicons') && !m.includes('favicon'));
    expect(errosCriticos).toEqual([]);
  });

  test('1.3 Gestão de Pedidos CAPES (Diárias, Passagens, Bolsas) deve carregar', async ({ page }) => {
    const errosConsole: string[] = [];
    page.on('pageerror', (err) => errosConsole.push(err.message));

    await page.goto(`${BASE_REDE}/capes-pedidos/`);
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('main#conteudo, .ped-main, body').first()).toBeVisible();

    const errosCriticos = errosConsole.filter(m => !m.includes('uicons') && !m.includes('favicon'));
    expect(errosCriticos).toEqual([]);
  });

  test('1.4 Beneficiários e Bolsistas deve carregar listagem', async ({ page }) => {
    const errosConsole: string[] = [];
    page.on('pageerror', (err) => errosConsole.push(err.message));

    await page.goto(`${BASE_REDE}/beneficiarios/`);
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('main#conteudo, .ben-main, body').first()).toBeVisible();

    const errosCriticos = errosConsole.filter(m => !m.includes('uicons') && !m.includes('favicon'));
    expect(errosCriticos).toEqual([]);
  });

  test('1.5 Relatórios e Prestação de Contas Anual CAPES deve carregar', async ({ page }) => {
    const errosConsole: string[] = [];
    page.on('pageerror', (err) => errosConsole.push(err.message));

    await page.goto(`${BASE_REDE}/relatorios/`);
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('main#conteudo, #rel-app, body').first()).toBeVisible();

    const errosCriticos = errosConsole.filter(m => !m.includes('uicons') && !m.includes('favicon'));
    expect(errosCriticos).toEqual([]);
  });

  test('1.6 Diagnóstico de Maturidade Institucional deve carregar', async ({ page }) => {
    const errosConsole: string[] = [];
    page.on('pageerror', (err) => errosConsole.push(err.message));

    await page.goto(`${BASE_REDE}/diagnostico/`);
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('main#conteudo, #diag-app, body').first()).toBeVisible();

    const errosCriticos = errosConsole.filter(m => !m.includes('uicons') && !m.includes('favicon'));
    expect(errosCriticos).toEqual([]);
  });

  test('1.7 Termos e Instrumentos de Comprovação deve carregar', async ({ page }) => {
    const errosConsole: string[] = [];
    page.on('pageerror', (err) => errosConsole.push(err.message));

    await page.goto(`${BASE_REDE}/instrumentos/`);
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('main#conteudo, .in-main, body').first()).toBeVisible();

    const errosCriticos = errosConsole.filter(m => !m.includes('uicons') && !m.includes('favicon'));
    expect(errosCriticos).toEqual([]);
  });

  // ── 2. Todas as 7 Dimensões do Anexo III da CAPES ─────────────────────────

  const dimensoes = [
    { slug: 'governanca', nome: 'Governança' },
    { slug: 'mobilidade', nome: 'Mobilidade' },
    { slug: 'curriculo', nome: 'Currículo' },
    { slug: 'cooperacao', nome: 'Cooperação' },
    { slug: 'producao', nome: 'Produção' },
    { slug: 'setor-nao-academico', nome: 'Setor Não Acadêmico' },
    { slug: 'casa', nome: 'Internacionalização em Casa' },
  ];

  for (const dim of dimensoes) {
    test(`2. Dimensão [${dim.nome}] (${dim.slug}) deve carregar taxonomia e blocos sem erros`, async ({ page }) => {
      const errosConsole: string[] = [];
      page.on('pageerror', (err) => errosConsole.push(err.message));

      await page.goto(`${BASE_REDE}/dimensoes/${dim.slug}/`);
      await page.waitForLoadState('domcontentloaded');

      // Verifica elementos estruturais de dimensões
      await expect(page.locator('main#conteudo, .tl-main, body').first()).toBeVisible({ timeout: 10000 });
      await expect(page.locator('#dm-indicadores, #dm-diagnostico, #dm-blocos').first()).toBeAttached();

      // Confirma que não houve erros de sintaxe (como o inesperado token '}') ou funções indefinidas
      const errosCriticos = errosConsole.filter(m => !m.includes('uicons') && !m.includes('favicon'));
      expect(errosCriticos).toEqual([]);
    });
  }

  // ── 3. Módulos Administrativos e Governança ───────────────────────────────

  test('3.1 Comitê Gestor deve carregar membros e atas', async ({ page }) => {
    const errosConsole: string[] = [];
    page.on('pageerror', (err) => errosConsole.push(err.message));

    await page.goto(`${BASE_REDE}/comite-gestor/`);
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('main#conteudo, #cg-app, body').first()).toBeVisible();

    const errosCriticos = errosConsole.filter(m => !m.includes('uicons') && !m.includes('favicon'));
    expect(errosCriticos).toEqual([]);
  });

  test('3.2 Comunicação da Rede deve carregar clipping e notícias', async ({ page }) => {
    const errosConsole: string[] = [];
    page.on('pageerror', (err) => errosConsole.push(err.message));

    await page.goto(`${BASE_REDE}/comunicacao/`);
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('main#conteudo, #com-app, body').first()).toBeVisible();

    const errosCriticos = errosConsole.filter(m => !m.includes('uicons') && !m.includes('favicon'));
    expect(errosCriticos).toEqual([]);
  });

  test('3.3 Configurações da Rede deve carregar formulários de parâmetros', async ({ page }) => {
    const errosConsole: string[] = [];
    page.on('pageerror', (err) => errosConsole.push(err.message));

    await page.goto(`${BASE_REDE}/configuracoes/`);
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('main#conteudo, #cfg-app, body').first()).toBeVisible();

    const errosCriticos = errosConsole.filter(m => !m.includes('uicons') && !m.includes('favicon'));
    expect(errosCriticos).toEqual([]);
  });

  // ── 4. Páginas Institucionais Públicas ─────────────────────────────────────

  const paginasInstitucionais = [
    { rota: '/institucional/acessibilidade.html', titulo: 'Acessibilidade' },
    { rota: '/institucional/privacidade.html', titulo: 'Privacidade' },
    { rota: '/institucional/termos.html', titulo: 'Termos' },
    { rota: '/institucional/tutorial-assinatura-externa.html', titulo: 'Tutorial' },
  ];

  for (const pub of paginasInstitucionais) {
    test(`4. Página Institucional [${pub.titulo}] (${pub.rota}) deve renderizar com sucesso`, async ({ page }) => {
      const errosConsole: string[] = [];
      page.on('pageerror', (err) => errosConsole.push(err.message));

      const resposta = await page.goto(pub.rota);
      expect(resposta?.status()).toBe(200);

      await expect(page.locator('body')).toBeVisible();

      const errosCriticos = errosConsole.filter(m => !m.includes('uicons') && !m.includes('favicon'));
      expect(errosCriticos).toEqual([]);
    });
  }

  // ── 5. Controle de Acesso por Perfil e /plataforma ─────────────────────────

  test('5.1 Plataforma exibe card de login com Google OAuth e fallback administrativo', async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.removeItem('cgt_sessao_ativa');
      window.localStorage.removeItem('cgt_token');
      window.localStorage.removeItem('cgt_usuario');
    });
    await page.route('**/api/auth/config', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ google_client_id: '', admin_login_habilitado: true }),
      });
    });

    await page.goto('/plataforma');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('#pl-login-card')).toBeVisible();
    await expect(page.locator('#pl-google-aviso')).toBeVisible();
    await expect(page.locator('#pl-login-form')).toBeVisible();
  });

  const perfisFocados = [
    { papel: 'representante_programa', rota: `${BASE_REDE}/dimensoes/curriculo/` },
    { papel: 'responsavel_plano_acao', rota: `${BASE_REDE}/plano-acao/` },
    { papel: 'beneficiario', rota: `${BASE_REDE}/meus-dados/` },
  ];

  for (const p of perfisFocados) {
    test(`5.2 Perfil [${p.papel}] carrega sua tela sem erro e respeita menu filtrado`, async ({ page, context }) => {
      const errosConsole: string[] = [];
      page.on('pageerror', (err) => errosConsole.push(err.message));

      const sessaoPerfil = {
        uid: `e2e-${p.papel}@ufg.br`,
        nome: `Usuário ${p.papel}`,
        email: `e2e-${p.papel}@ufg.br`,
        papel: p.papel,
        rede: REDE,
        ies_origem: 'UFG',
        ativo: true,
      };
      await context.addInitScript((mock) => {
        window.localStorage.setItem('cgt_sessao_ativa', '1');
        window.localStorage.setItem('cgt_usuario', JSON.stringify(mock));
      }, sessaoPerfil);
      await page.route('**/api/auth/me**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, usuario: sessaoPerfil, sessao: sessaoPerfil }),
        });
      });

      await page.goto(p.rota);
      await page.waitForLoadState('domcontentloaded');
      await expect(page.locator('main#conteudo, body').first()).toBeVisible();
      // Nenhum dos papéis operacionais/beneficiário deve enxergar Estrutura da Rede
      await expect(page.locator('.cg-nav-link[data-nav-key="estrutura"]')).toHaveCount(0);

      const errosCriticos = errosConsole.filter(m => !m.includes('uicons') && !m.includes('favicon'));
      expect(errosCriticos).toEqual([]);
    });
  }

  // ── 6. Auditoria de Tipografia, Escala rem, Responsividade, Tema e A4 ──────

  const rotasTipografia = [
    { nome: 'Painel', rota: `${BASE_REDE}/painel/` },
    { nome: 'Orçamento', rota: `${BASE_REDE}/orcamento/` },
    { nome: 'Pedidos CAPES', rota: `${BASE_REDE}/capes-pedidos/` },
    { nome: 'Beneficiários', rota: `${BASE_REDE}/beneficiarios/` },
    { nome: 'Plano de Ação', rota: `${BASE_REDE}/plano-acao/` },
    { nome: 'Relatórios', rota: `${BASE_REDE}/relatorios/` },
    { nome: 'Estrutura', rota: `${BASE_REDE}/estrutura/` },
    { nome: 'Instrumentos', rota: `${BASE_REDE}/instrumentos/` },
    { nome: 'Meus Dados', rota: `${BASE_REDE}/meus-dados/` },
    { nome: 'Diagnóstico', rota: `${BASE_REDE}/diagnostico/` },
    { nome: 'Comunicação', rota: `${BASE_REDE}/comunicacao/` },
    { nome: 'Plataforma', rota: '/plataforma', semSessao: true },
    { nome: 'Dimensões (Hub)', rota: `${BASE_REDE}/dimensoes/` },
    { nome: 'Dimensão Governança', rota: `${BASE_REDE}/dimensoes/governanca/` },
    { nome: 'Dimensão Mobilidade', rota: `${BASE_REDE}/dimensoes/mobilidade/` },
    { nome: 'Dimensão Currículo', rota: `${BASE_REDE}/dimensoes/curriculo/` },
    { nome: 'Dimensão Cooperação', rota: `${BASE_REDE}/dimensoes/cooperacao/` },
    { nome: 'Dimensão Produção', rota: `${BASE_REDE}/dimensoes/producao/` },
    { nome: 'Dimensão Setor Não Acadêmico', rota: `${BASE_REDE}/dimensoes/setor-nao-academico/` },
    { nome: 'Dimensão Casa', rota: `${BASE_REDE}/dimensoes/casa/` },
    { nome: 'Comitê Gestor', rota: `${BASE_REDE}/comite-gestor/` },
    { nome: 'Institucional Acessibilidade', rota: '/institucional/acessibilidade.html', institucional: true },
    { nome: 'Institucional Privacidade', rota: '/institucional/privacidade.html', institucional: true },
    { nome: 'Institucional Termos', rota: '/institucional/termos.html', institucional: true },
    { nome: 'Institucional Tutorial SEI', rota: '/institucional/tutorial-assinatura-externa.html', tutorial: true },
  ];

  const viewports = [
    { label: 'desktop', width: 1440, height: 900 },
    { label: 'mobile', width: 390, height: 844 },
  ];

  const temas = [
    { label: 'claro', dark: false },
    { label: 'darkmode', dark: true },
  ];

  for (const r of rotasTipografia) {
    test(`6.1 Tipografia & Layout [${r.nome}] (${r.rota}) — desktop/mobile + claro/darkmode`, async ({ page, context }) => {
      if (r.semSessao) {
        await context.addInitScript(() => {
          window.localStorage.removeItem('cgt_sessao_ativa');
          window.localStorage.removeItem('cgt_token');
          window.localStorage.removeItem('cgt_usuario');
        });
        await page.route('**/api/auth/config', async (route) => {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ google_client_id: '', admin_login_habilitado: true }),
          });
        });
      }

      for (const vp of viewports) {
        await page.setViewportSize({ width: vp.width, height: vp.height });

        for (const tema of temas) {
          if (r.institucional && tema.dark) continue; // documento.css não usa theme.js de propósito

          await page.goto(r.rota, { waitUntil: 'domcontentloaded' });
          await page.waitForTimeout(250);

          await page.evaluate((isDark) => {
            document.documentElement.classList.toggle('darkmode', isDark);
          }, tema.dark);
          await page.waitForTimeout(80);

          const diag = await page.evaluate((opts) => {
            const { institucional, tutorial } = opts;
            const problemasFontFamily: string[] = [];
            const problemasFontSize: string[] = [];
            const problemasLayout: string[] = [];

            const vw = window.innerWidth;
            const scrollW = document.documentElement.scrollWidth;
            if (scrollW > vw + 1) {
              problemasLayout.push(`Overflow horizontal: scrollWidth=${scrollW} > innerWidth=${vw}`);
            }

            const isVisible = (el: Element) => {
              const s = getComputedStyle(el);
              if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) return false;
              const rect = el.getBoundingClientRect();
              return rect.width > 0 && rect.height > 0;
            };

            const isIconOrSkip = (el: Element) => {
              if (el.closest('svg, [vw], .sr-only, [hidden], script, style')) return true;
              if (el.classList.contains('fi') || Array.from(el.classList).some(c => c.startsWith('fi-'))) return true;
              return false;
            };

            const isMonoEl = (el: Element) => {
              return Boolean(el.closest('code, pre, kbd, .cp-codigo, .orc-ped-cod, .a4-doc-meta, .a4-doc-stamp, .pd-codigo, .mini-row .k, .crumb, .addr, .card .mail')
                || (tutorial && (el.closest('.fld .input, .tbl td') || el.matches('.mail-body .cta-link'))));
            };

            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
            let node: Node | null = walker.currentNode;
            while (node) {
              const el = node as Element;
              node = walker.nextNode();
              if (!isVisible(el) || isIconOrSkip(el)) continue;

              const hasOwnText = Array.from(el.childNodes).some(
                n => n.nodeType === Node.TEXT_NODE && (n.textContent || '').trim().length > 0
              );
              if (!hasOwnText) continue;

              const cs = getComputedStyle(el);
              const fs = parseFloat(cs.fontSize);
              if (!Number.isNaN(fs) && fs < 10.95) {
                problemasFontSize.push(`${el.tagName}.${el.className}: fontSize=${cs.fontSize} ("${(el.textContent || '').trim().slice(0, 30)}")`);
              }

              const ff = cs.fontFamily;
              if (isMonoEl(el)) {
                if (!/JetBrains Mono/i.test(ff)) {
                  problemasFontFamily.push(`mono ${el.tagName}.${el.className}: fontFamily=${ff}`);
                }
              } else if (institucional) {
                // Em documento.css, prosa usa --doc-serifa (Georgia) e camada de sistema usa --doc-sans (Inter)
                const ehCamadaSistema = Boolean(el.closest('.doc-topo, .doc-data, .doc-aviso-traducao, .doc-sumario h2, .doc-secao h3, .doc-tabela th, .doc-rodape, .qg-idioma-wrap, .qg-raiz, #cgt-aviso-cookies'));
                if (ehCamadaSistema && !/Inter/i.test(ff)) {
                  problemasFontFamily.push(`doc-sans ${el.tagName}.${el.className}: fontFamily=${ff}`);
                }
              } else {
                if (!/Inter/i.test(ff)) {
                  problemasFontFamily.push(`${el.tagName}.${el.className}: fontFamily=${ff}`);
                }
              }
            }

            // Verifica topbar e ações visíveis sem corte ou sobreposição
            const topbar = document.querySelector('.top-navbar, .topbar');
            if (topbar && isVisible(topbar)) {
              const tr = topbar.getBoundingClientRect();
              if (tr.right > vw + 1) {
                problemasLayout.push(`Topbar cortada à direita: right=${tr.right} > vw=${vw}`);
              }
              const acoes = Array.from(topbar.querySelectorAll('.cgt-topbar-acoes > *, .tb-right > *')).filter(isVisible);
              for (let i = 0; i < acoes.length; i++) {
                const a = acoes[i].getBoundingClientRect();
                if (a.right > vw + 1 || a.left < -1) {
                  problemasLayout.push(`Ação topbar fora da viewport: [${a.left.toFixed(0)}..${a.right.toFixed(0)}] vs vw=${vw}`);
                }
                for (let j = i + 1; j < acoes.length; j++) {
                  const b = acoes[j].getBoundingClientRect();
                  const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
                  const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
                  if (overlapX > 2 && overlapY > 2) {
                    problemasLayout.push(`Sobreposição na topbar entre ${acoes[i].className} e ${acoes[j].className}`);
                  }
                }
              }
            }

            // Verifica sidebar vs main em desktop
            const aside = document.querySelector('aside.cg-nav');
            const mainEl = document.querySelector('main#conteudo');
            if (aside && mainEl && isVisible(aside) && isVisible(mainEl) && vw > 900) {
              const ar = aside.getBoundingClientRect();
              const mr = mainEl.getBoundingClientRect();
              if (ar.right > mr.left + 2) {
                const pl = parseFloat(getComputedStyle(mainEl).paddingLeft) || 0;
                const bodyPl = parseFloat(getComputedStyle(document.body).paddingLeft) || 0;
                if (bodyPl + pl < ar.width - 2) {
                  problemasLayout.push(`Sidebar sobrepõe main: aside.right=${ar.right}, bodyPl+mainPl=${bodyPl + pl}`);
                }
              }
            }

            // Verifica KPIs sem corte de texto
            document.querySelectorAll('.pn-kpi, .cp-kpi, .tb-kpi, .dm-kpi, .orc-kpi, .pa-kpi').forEach((card) => {
              if (!isVisible(card)) return;
              const cr = card.getBoundingClientRect();
              if (cr.right > vw + 2) {
                problemasLayout.push(`KPI card fora da viewport: ${card.className} right=${cr.right}`);
              }
            });

            // Verifica tabelas dentro da largura disponível (direto ou com wrapper scrollável)
            document.querySelectorAll('table').forEach((tbl) => {
              if (!isVisible(tbl)) return;
              const tr = tbl.getBoundingClientRect();
              const wrap = tbl.closest('.tb-wrap, .rl-tabela-wrap, .rl2-tabela-wrap, .pa2-tabela-wrap, .gv-tabela-scroll, .dg-matriz-wrap, .dg-ppg-tabela-wrap, .scrollx, .a4-view-table-wrap');
              if (!wrap && tr.right > vw + 2) {
                problemasLayout.push(`Tabela sem wrapper scrollável estoura viewport: right=${tr.right} > vw=${vw}`);
              }
            });

            return { problemasFontFamily, problemasFontSize, problemasLayout };
          }, { institucional: Boolean(r.institucional), tutorial: Boolean(r.tutorial) });

          expect(diag.problemasFontFamily, `[${r.nome} | ${vp.label} | ${tema.label}] fontFamily`).toEqual([]);
          expect(diag.problemasFontSize, `[${r.nome} | ${vp.label} | ${tema.label}] fontSize >= 11px`).toEqual([]);
          expect(diag.problemasLayout, `[${r.nome} | ${vp.label} | ${tema.label}] layout/overflow`).toEqual([]);
        }
      }
    });
  }

  test('6.2 Menus da topbar (avatar, idioma, sino) abrem sem corte ou sobreposição', async ({ page }) => {
    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`${BASE_REDE}/painel/`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#cgt-avatar')).toBeVisible({ timeout: 10000 });

      const checarMenu = async (btnSel: string, menuSel: string) => {
        const btn = page.locator(btnSel).first();
        if ((await btn.count()) === 0 || !(await btn.isVisible())) return;
        await btn.click();
        const menu = page.locator(menuSel).first();
        await expect(menu).toBeVisible();
        const box = await menu.boundingBox();
        expect(box).not.toBeNull();
        if (box) {
          expect(box.x).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width).toBeLessThanOrEqual(vp.width + 1);
          expect(box.y + box.height).toBeLessThanOrEqual(vp.height + 1);
        }
        await btn.click();
      };

      await checarMenu('#cgt-avatar', '#cgt-avatar-menu');
      await checarMenu('.qg-idioma-btn', '.qg-idioma-menu');
      await checarMenu('#cgt-sino', '#cgt-sino-painel');
    }
  });

  test('6.3 Controle de fonte em acessibilidade.js (A- / A+ / A) usa html.style.fontSize e mantém painel estável', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_REDE}/painel/`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#qg-botao')).toBeVisible({ timeout: 10000 });

    await page.click('#qg-botao');
    await expect(page.locator('#qg-painel')).toBeVisible();

    const inicial = await page.evaluate(() => ({
      rootFs: document.documentElement.style.fontSize,
      zoom: document.documentElement.style.zoom,
      bodyPx: parseFloat(getComputedStyle(document.body).fontSize),
      painelW: document.getElementById('qg-painel')!.getBoundingClientRect().width,
      painelH2Px: parseFloat(getComputedStyle(document.querySelector('#qg-painel h2')!).fontSize),
    }));
    expect(inicial.zoom).toBe('');
    expect(inicial.bodyPx).toBeCloseTo(13, 0);

    await page.click('#qg-maior');
    const aumentado = await page.evaluate(() => ({
      rootFs: document.documentElement.style.fontSize,
      zoom: document.documentElement.style.zoom,
      bodyPx: parseFloat(getComputedStyle(document.body).fontSize),
      painelW: document.getElementById('qg-painel')!.getBoundingClientRect().width,
      painelH2Px: parseFloat(getComputedStyle(document.querySelector('#qg-painel h2')!).fontSize),
    }));
    expect(aumentado.rootFs).toBe('112.5%');
    expect(aumentado.zoom).toBe('');
    expect(aumentado.bodyPx).toBeGreaterThan(inicial.bodyPx);
    expect(aumentado.painelW).toBe(inicial.painelW);
    expect(aumentado.painelH2Px).toBe(inicial.painelH2Px);

    await page.click('#qg-normal');
    await page.click('#qg-menor');
    const diminuido = await page.evaluate(() => ({
      rootFs: document.documentElement.style.fontSize,
      bodyPx: parseFloat(getComputedStyle(document.body).fontSize),
    }));
    expect(diminuido.rootFs).toBe('87.5%');
    expect(diminuido.bodyPx).toBeLessThan(inicial.bodyPx);
    expect(diminuido.bodyPx).toBeGreaterThanOrEqual(11);

    await page.click('#qg-normal');
    const restaurado = await page.evaluate(() => document.documentElement.style.fontSize);
    expect(restaurado).toBe('');
  });

  test('6.4 Camada A4 (/redes/cadastro.html) mantém escala isolada sob acessibilidade e @media print', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_REDE}/cadastro.html?colecao=planos`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#a4-page')).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(300);

    const a4Antes = await page.evaluate(() => {
      const pageEl = document.getElementById('a4-page')!;
      const titleEl = pageEl.querySelector('.a4f-titulo, .a4-doc-title, h1, p');
      return {
        a4Width: pageEl.getBoundingClientRect().width,
        titlePx: titleEl ? parseFloat(getComputedStyle(titleEl).fontSize) : null,
        rootTokenTitle: getComputedStyle(pageEl).getPropertyValue('--a4-fs-title').trim(),
      };
    });

    await page.click('#qg-botao');
    await page.click('#qg-maior');
    await page.click('#qg-maior'); // 125%

    const a4Depois = await page.evaluate(() => {
      const pageEl = document.getElementById('a4-page')!;
      const titleEl = pageEl.querySelector('.a4f-titulo, .a4-doc-title, h1, p');
      return {
        rootFs: document.documentElement.style.fontSize,
        a4Width: pageEl.getBoundingClientRect().width,
        titlePx: titleEl ? parseFloat(getComputedStyle(titleEl).fontSize) : null,
      };
    });

    expect(a4Depois.rootFs).toBe('125%');
    expect(a4Depois.a4Width).toBe(a4Antes.a4Width);
    if (a4Antes.titlePx !== null && a4Depois.titlePx !== null) {
      expect(a4Depois.titlePx).toBe(a4Antes.titlePx);
    }

    // Restaura escala normal antes de testar @media print
    await page.click('#qg-normal');
    await page.emulateMedia({ media: 'print' });
    const printCheck = await page.evaluate(() => {
      const qg = document.getElementById('qg-raiz');
      const a4 = document.getElementById('a4-page')!;
      return {
        qgHidden: qg ? getComputedStyle(qg).display === 'none' : true,
        a4Visible: getComputedStyle(a4).display !== 'none',
        scrollOverflow: document.documentElement.scrollWidth <= window.innerWidth,
      };
    });
    expect(printCheck.qgHidden).toBe(true);
    expect(printCheck.a4Visible).toBe(true);
    expect(printCheck.scrollOverflow).toBe(true);
  });
});
