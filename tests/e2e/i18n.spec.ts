import { test, expect } from '@playwright/test';

test.describe('I18N — Cobertura completa PT-BR, EN e ES', () => {
  const REDE = 'demo';
  const BASE_REDE = `/${REDE}`;

  const sessaoMock = {
    uid: 'user-e2e-i18n',
    nome: 'Dra. Coordenadora Geral',
    email: 'coordenacao.e2e@ufg.br',
    papel: 'comite_gestor',
    rede: 'demo',
    ies: 'UFG',
    ativo: true,
  };

  test.beforeEach(async ({ page, context }) => {
    await context.addInitScript((mock) => {
      window.localStorage.setItem('cgt_sessao_ativa', '1');
      window.localStorage.setItem('cgt_usuario', JSON.stringify(mock));
    }, sessaoMock);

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

  for (const lang of ['en', 'es'] as const) {
    test(`Páginas institucionais (${lang}) traduzem título, conteúdo e aviso jurídico atualizado`, async ({ page }) => {
      const erros: string[] = [];
      page.on('pageerror', (e) => erros.push(e.message));

      const docs = [
        {
          url: `/privacidade?lang=${lang}`,
          h1: lang === 'en' ? 'Privacy Policy' : 'Política de Privacidad',
        },
        {
          url: `/termos?lang=${lang}`,
          h1: lang === 'en' ? 'Terms of Service' : 'Términos de Servicio',
        },
        {
          url: `/acessibilidade?lang=${lang}`,
          h1: lang === 'en' ? 'Accessibility' : 'Accesibilidad',
        },
      ];

      for (const d of docs) {
        await page.goto(d.url, { waitUntil: 'domcontentloaded' });
        expect(await page.evaluate(() => document.documentElement.lang)).toBe(lang);
        await expect(page.locator('h1.doc-titulo')).toHaveText(d.h1);
        const aviso = page.locator('#qg-aviso-traducao');
        await expect(aviso).toBeVisible();
        const avisoTxt = (await aviso.textContent()) || '';
        expect(avisoTxt).not.toContain('desatualizada');
        expect(avisoTxt).not.toContain('out of date');
        expect(avisoTxt).not.toContain('desactualizada');
      }

      expect(erros).toEqual([]);
    });

    test(`Telas internas e A4 (${lang}) renderizam sem erros e com interface traduzida`, async ({ page }) => {
      const erros: string[] = [];
      page.on('pageerror', (e) => erros.push(e.message));

      // Painel + Sidebar
      await page.goto(`${BASE_REDE}/painel/?lang=${lang}`, { waitUntil: 'domcontentloaded' });
      expect(await page.evaluate(() => document.documentElement.lang)).toBe(lang);
      await expect(page.locator('aside.cg-nav')).toBeVisible({ timeout: 10000 });
      const dicCarregado = await page.evaluate((l) => Boolean(window.CGT_DIC && window.CGT_DIC[l]), lang);
      expect(dicCarregado).toBe(true);

      const expectedTitle = lang === 'en' ? 'Monitoring Dashboard' : 'Panel de Seguimiento';
      await expect(page.locator('#pn-titulo')).toHaveText(expectedTitle);

      // Estrutura (abas HTML com data-t)
      await page.goto(`${BASE_REDE}/estrutura/?lang=${lang}`, { waitUntil: 'domcontentloaded' });
      const tab0Txt = ((await page.locator('#cf-tab-btn-0').textContent()) || '').trim();
      expect(tab0Txt).toBe(lang === 'en' ? 'Institutions and themes' : 'Instituciones y temas');

      // Orçamento (título e abas HTML)
      await page.goto(`${BASE_REDE}/orcamento/?lang=${lang}`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#or-titulo')).toHaveText(lang === 'en' ? 'Budget and execution' : 'Presupuesto y ejecución');

      // Plano de ação
      await page.goto(`${BASE_REDE}/plano-acao/?lang=${lang}`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#pa-titulo')).toHaveText(lang === 'en' ? 'Action Plan' : 'Plan de Acción');

      // Relatórios
      await page.goto(`${BASE_REDE}/relatorios/?lang=${lang}`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#rl-titulo')).toHaveText(lang === 'en' ? 'Reports' : 'Informes');

      // Dimensão Governança
      await page.goto(`${BASE_REDE}/dimensoes/governanca/?lang=${lang}`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#dm-titulo')).toHaveText(
        lang === 'en' ? 'Governance and institutional commitment' : 'Gobernanza y compromiso institucional',
      );

      // Cadastro A4 (Plano de Governança)
      await page.goto(`${BASE_REDE}/cadastro?colecao=governanca&lang=${lang}`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#a4-page .a4f-titulo')).toBeVisible({ timeout: 10000 });
      await expect(page.locator('#a4-page .a4f-titulo')).toHaveText(
        lang === 'en' ? 'Network Governance Plan' : 'Plan de Gobernanza de la Red',
      );

      // Comitê Gestor (pública com seletor — controller atualiza #cgp-titulo com o nome da rede)
      await page.goto(`${BASE_REDE}/comite-gestor/?lang=${lang}`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#cgp-titulo')).toHaveText(
        lang === 'en'
          ? 'Nomination for the Committee of Rede Global de Testes CAPES'
          : 'Designación para el Comité de la Rede Global de Testes CAPES',
      );

      const errosCriticos = erros.filter((m) => !m.includes('uicons') && !m.includes('favicon'));
      expect(errosCriticos).toEqual([]);
    });
  }

  test('Troca interativa de idioma via seletor .qg-idioma-btn persiste no localStorage', async ({ page }) => {
    await page.goto('/?lang=pt-BR', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.qg-idioma-btn').first()).toBeVisible({ timeout: 10000 });
    await page.locator('.qg-idioma-btn').first().click();
    await page.locator('.qg-idioma-item[data-lang="en"]').first().click();
    await page.waitForLoadState('domcontentloaded');
    expect(await page.evaluate(() => document.documentElement.lang)).toBe('en');
    expect(await page.evaluate(() => localStorage.getItem('cgt-idioma'))).toBe('en');
  });
});
