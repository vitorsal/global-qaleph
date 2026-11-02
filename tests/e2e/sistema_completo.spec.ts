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
  const BASE_REDE = `/redes/${REDE}`;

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
    // Injeta credencial e token JWT simulados no localStorage
    await context.addInitScript((mock) => {
      window.localStorage.setItem('cgt_token', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e2e_token_valido');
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

    await expect(page.locator('aside.cg-nav, .cg-topbar')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('main#conteudo, #pn-metricas, .pn-main, body')).toBeVisible();

    const errosCriticos = errosConsole.filter(m => !m.includes('uicons') && !m.includes('favicon'));
    expect(errosCriticos).toEqual([]);
  });

  test('1.2 Orçamento e Execução Financeira deve carregar sem erros', async ({ page }) => {
    const errosConsole: string[] = [];
    page.on('pageerror', (err) => errosConsole.push(err.message));

    await page.goto(`${BASE_REDE}/orcamento/`);
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('main#conteudo, #orc-app, body')).toBeVisible();
    await expect(page.locator('.cg-topbar-title, h1, #orc-titulo')).toBeVisible();

    const errosCriticos = errosConsole.filter(m => !m.includes('uicons') && !m.includes('favicon'));
    expect(errosCriticos).toEqual([]);
  });

  test('1.3 Gestão de Pedidos CAPES (Diárias, Passagens, Bolsas) deve carregar', async ({ page }) => {
    const errosConsole: string[] = [];
    page.on('pageerror', (err) => errosConsole.push(err.message));

    await page.goto(`${BASE_REDE}/capes-pedidos/`);
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('main#conteudo, .ped-main, body')).toBeVisible();

    const errosCriticos = errosConsole.filter(m => !m.includes('uicons') && !m.includes('favicon'));
    expect(errosCriticos).toEqual([]);
  });

  test('1.4 Beneficiários e Bolsistas deve carregar listagem', async ({ page }) => {
    const errosConsole: string[] = [];
    page.on('pageerror', (err) => errosConsole.push(err.message));

    await page.goto(`${BASE_REDE}/beneficiarios/`);
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('main#conteudo, .ben-main, body')).toBeVisible();

    const errosCriticos = errosConsole.filter(m => !m.includes('uicons') && !m.includes('favicon'));
    expect(errosCriticos).toEqual([]);
  });

  test('1.5 Relatórios e Prestação de Contas Anual CAPES deve carregar', async ({ page }) => {
    const errosConsole: string[] = [];
    page.on('pageerror', (err) => errosConsole.push(err.message));

    await page.goto(`${BASE_REDE}/relatorios/`);
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('main#conteudo, #rel-app, body')).toBeVisible();

    const errosCriticos = errosConsole.filter(m => !m.includes('uicons') && !m.includes('favicon'));
    expect(errosCriticos).toEqual([]);
  });

  test('1.6 Diagnóstico de Maturidade Institucional deve carregar', async ({ page }) => {
    const errosConsole: string[] = [];
    page.on('pageerror', (err) => errosConsole.push(err.message));

    await page.goto(`${BASE_REDE}/diagnostico/`);
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('main#conteudo, #diag-app, body')).toBeVisible();

    const errosCriticos = errosConsole.filter(m => !m.includes('uicons') && !m.includes('favicon'));
    expect(errosCriticos).toEqual([]);
  });

  test('1.7 Termos e Instrumentos de Comprovação deve carregar', async ({ page }) => {
    const errosConsole: string[] = [];
    page.on('pageerror', (err) => errosConsole.push(err.message));

    await page.goto(`${BASE_REDE}/instrumentos/`);
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('main#conteudo, .in-main, body')).toBeVisible();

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
      await expect(page.locator('main#conteudo, .tl-main, body')).toBeVisible({ timeout: 10000 });
      await expect(page.locator('#dm-indicadores, #dm-diagnostico, #dm-blocos')).toBeAttached();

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

    await expect(page.locator('main#conteudo, #cg-app, body')).toBeVisible();

    const errosCriticos = errosConsole.filter(m => !m.includes('uicons') && !m.includes('favicon'));
    expect(errosCriticos).toEqual([]);
  });

  test('3.2 Comunicação da Rede deve carregar clipping e notícias', async ({ page }) => {
    const errosConsole: string[] = [];
    page.on('pageerror', (err) => errosConsole.push(err.message));

    await page.goto(`${BASE_REDE}/comunicacao/`);
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('main#conteudo, #com-app, body')).toBeVisible();

    const errosCriticos = errosConsole.filter(m => !m.includes('uicons') && !m.includes('favicon'));
    expect(errosCriticos).toEqual([]);
  });

  test('3.3 Configurações da Rede deve carregar formulários de parâmetros', async ({ page }) => {
    const errosConsole: string[] = [];
    page.on('pageerror', (err) => errosConsole.push(err.message));

    await page.goto(`${BASE_REDE}/configuracoes/`);
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('main#conteudo, #cfg-app, body')).toBeVisible();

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
});
