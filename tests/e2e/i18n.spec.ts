import { test, expect } from '@playwright/test';

test.describe('I18N — Cobertura completa PT-BR, EN, ES, FR e ZH', () => {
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

  type Lang = 'en' | 'es' | 'fr' | 'zh';
  const T: Record<Lang, Record<string, string>> = {
    en: { priv: 'Privacy Policy', termos: 'Terms of Service', acess: 'Accessibility', painel: 'Monitoring Dashboard', inst: 'Institutions and themes', orc: 'Budget and execution', plano: 'Action Plan', rel: 'Reports', gov: 'Governance and institutional commitment', a4: 'Network Governance Plan', cg: 'Nomination for the Committee of Rede Global de Testes CAPES' },
    es: { priv: 'Política de Privacidad', termos: 'Términos de Servicio', acess: 'Accesibilidad', painel: 'Panel de Seguimiento', inst: 'Instituciones y temas', orc: 'Presupuesto y ejecución', plano: 'Plan de Acción', rel: 'Informes', gov: 'Gobernanza y compromiso institucional', a4: 'Plan de Gobernanza de la Red', cg: 'Designación para el Comité de la Rede Global de Testes CAPES' },
    fr: { priv: 'Politique de confidentialité', termos: 'Conditions d’utilisation', acess: 'Accessibilité', painel: 'Tableau de bord de suivi', inst: 'Établissements et thèmes', orc: 'Budget et exécution', plano: 'Plan d’action', rel: 'Rapports', gov: 'Gouvernance et engagement institutionnel', a4: 'Plan de gouvernance du réseau', cg: 'Désignation au Comité de Rede Global de Testes CAPES' },
    zh: { priv: '隐私政策', termos: '服务条款', acess: '无障碍', painel: '监测仪表板', inst: '机构与主题', orc: '预算与执行', plano: '行动计划', rel: '报告', gov: '治理与机构承诺', a4: '网络治理计划', cg: 'Rede Global de Testes CAPES委员会提名' },
  };

  for (const lang of ['en', 'es', 'fr', 'zh'] as const) {
    const t = T[lang];
    test(`Páginas institucionais (${lang}) traduzem título, conteúdo e aviso jurídico atualizado`, async ({ page }) => {
      const erros: string[] = [];
      page.on('pageerror', (e) => erros.push(e.message));

      const docs = [
        {
          url: `/privacidade?lang=${lang}`,
          h1: t.priv,
        },
        {
          url: `/termos?lang=${lang}`,
          h1: t.termos,
        },
        {
          url: `/acessibilidade?lang=${lang}`,
          h1: t.acess,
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
        expect(avisoTxt).not.toContain('pas à jour');
        expect(avisoTxt).not.toContain('已过时');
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

      const expectedTitle = t.painel;
      await expect(page.locator('#pn-titulo')).toHaveText(expectedTitle);

      // Estrutura (abas HTML com data-t)
      await page.goto(`${BASE_REDE}/estrutura/?lang=${lang}`, { waitUntil: 'domcontentloaded' });
      const tab0Txt = ((await page.locator('#cf-tab-btn-0').textContent()) || '').trim();
      expect(tab0Txt).toBe(t.inst);

      // Orçamento (título e abas HTML)
      await page.goto(`${BASE_REDE}/orcamento/?lang=${lang}`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#or-titulo')).toHaveText(t.orc);

      // Plano de ação
      await page.goto(`${BASE_REDE}/plano-acao/?lang=${lang}`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#pa-titulo')).toHaveText(t.plano);

      // Relatórios
      await page.goto(`${BASE_REDE}/relatorios/?lang=${lang}`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#rl-titulo')).toHaveText(t.rel);

      // Dimensão Governança
      await page.goto(`${BASE_REDE}/dimensoes/governanca/?lang=${lang}`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#dm-titulo')).toHaveText(t.gov);

      // Cadastro A4 (Plano de Governança)
      await page.goto(`${BASE_REDE}/cadastro?colecao=governanca&lang=${lang}`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#a4-page .a4f-titulo')).toBeVisible({ timeout: 10000 });
      await expect(page.locator('#a4-page .a4f-titulo')).toHaveText(t.a4);

      // Comitê Gestor (pública com seletor — controller atualiza #cgp-titulo com o nome da rede)
      await page.goto(`${BASE_REDE}/comite-gestor/?lang=${lang}`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#cgp-titulo')).toHaveText(t.cg);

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

  for (const alvo of ['fr', 'zh'] as const) {
    test(`Seletor oferece ${alvo} e persiste a escolha`, async ({ page }) => {
      await page.goto('/?lang=pt-BR', { waitUntil: 'domcontentloaded' });
      await page.locator('.qg-idioma-btn').first().click();
      await page.locator(`.qg-idioma-item[data-lang="${alvo}"]`).first().click();
      await page.waitForLoadState('domcontentloaded');
      expect(await page.evaluate(() => document.documentElement.lang)).toBe(alvo);
      expect(await page.evaluate(() => localStorage.getItem('cgt-idioma'))).toBe(alvo);
    });
  }
});
