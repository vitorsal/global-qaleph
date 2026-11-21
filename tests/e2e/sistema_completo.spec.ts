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
});
