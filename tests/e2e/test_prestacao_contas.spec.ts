import { test, expect } from '@playwright/test';

/**
 * test_prestacao_contas.spec.ts — Suíte de Testes End-to-End (E2E) para Homologação QAleph.
 * 
 * Simula a jornada do usuário gestor:
 *   a) Autenticação no sistema e estabelecimento da sessão JWT.
 *   b) Navegação pelo menu lateral até a dimensão de "Governança".
 *   c) Navegação até o módulo de "Termos e Comprovação" (Instrumentos).
 *   d) Validação da integridade dos elementos principais da página e ausência de erros críticos de UI.
 */

test.describe('Jornada de Homologação: Governança e Termos de Comprovação', () => {
  const REDE = 'demo';
  const PAINEL_URL = `/redes/${REDE}/painel/`;
  const GOVERNANCA_URL = `/redes/${REDE}/dimensoes/governanca/`;
  const INSTRUMENTOS_URL = `/redes/${REDE}/instrumentos/`;

  test.beforeEach(async ({ page, context }) => {
    // ── a) Simulação de Sessão e Login Autorizado no Sistema ─────────────
    // Configura sessão ativa em localStorage para o Comitê Gestor / Administrativo
    await context.addInitScript(() => {
      const sessaoMock = {
        uid: 'user-e2e-gestor-capes',
        nome: 'Dra. Coordenadora Geral',
        email: 'gestora.e2e@ufg.br',
        papel: 'comite_gestor',
        rede: 'demo',
        ies: 'UFG',
        ativo: true,
      };

      // Injeta token JWT sintético e dados do usuário esperados pelo gate.js
      window.localStorage.setItem('cgt_token', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e2e_homologacao_token');
      window.localStorage.setItem('cgt_usuario', JSON.stringify(sessaoMock));
      
      // Mock da API /api/auth/me para validar a sessão imediatamente sem bloqueio
      const originalFetch = window.fetch;
      window.fetch = async function (...args) {
        const url = args[0] ? args[0].toString() : '';
        if (url.includes('/api/auth/me')) {
          return new Response(JSON.stringify({
            autenticado: true,
            usuario: sessaoMock,
            sessao: sessaoMock,
          }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return originalFetch.apply(this, args);
      };
    });
  });

  test('Deve realizar login, navegar para Governança e Termos de Comprovação com renderização íntegra', async ({ page }) => {
    // Coleta erros não tratados de console / JavaScript
    const errosConsole: string[] = [];
    page.on('pageerror', (exception) => {
      errosConsole.push(`[PageError] ${exception.message}`);
    });

    // ── 1. Acesso Inicial ao Painel da Rede ─────────────────────────────
    await page.goto(PAINEL_URL);
    await page.waitForLoadState('domcontentloaded');

    // Valida que o Topbar e a Sidebar principal foram desenhados pelo nav.js
    const sidebar = page.locator('aside.cg-nav');
    await expect(sidebar).toBeVisible({ timeout: 10000 });

    const topbarTitle = page.locator('.cg-topbar-title, #pn-titulo, h1');
    await expect(topbarTitle).toBeVisible();

    // ── 2. Navegação Lateral até "Governança" ────────────────────────────
    // Abre grupo de Avaliação caso esteja colapsado
    const grupoAvaliacao = page.locator('[data-grupo="avaliacao"] button.cg-nav-grupo');
    if (await grupoAvaliacao.isVisible()) {
      const expandido = await grupoAvaliacao.getAttribute('aria-expanded');
      if (expandido === 'false') {
        await grupoAvaliacao.click();
      }
    }

    const linkGovernanca = page.locator('a.cg-nav-link[data-nav-key="dimensoes/governanca"]');
    await expect(linkGovernanca).toBeVisible();
    await linkGovernanca.click();

    // Valida redirecionamento para tela de Governança
    await page.waitForURL((url) => url.pathname.includes('governanca'), { timeout: 10000 });
    await expect(page.locator('#dm-titulo, .cg-topbar-title, h1')).toContainText(/Governança/i);

    // Valida elementos estruturais da tela de Dimensão / Governança
    const containerConteudo = page.locator('main#conteudo, .tl-main');
    await expect(containerConteudo).toBeVisible();
    await expect(page.locator('#dm-indicadores, #dm-diagnostico, #dm-blocos')).toBeAttached();

    // ── 3. Navegação Lateral até "Termos e Comprovação" ──────────────────
    // Abre grupo de Prestação de Contas se necessário
    const grupoContas = page.locator('[data-grupo="contas"] button.cg-nav-grupo');
    if (await grupoContas.isVisible()) {
      const expandido = await grupoContas.getAttribute('aria-expanded');
      if (expandido === 'false') {
        await grupoContas.click();
      }
    }

    const linkInstrumentos = page.locator('a.cg-nav-link[data-nav-key="instrumentos"]');
    await expect(linkInstrumentos).toBeVisible();
    await linkInstrumentos.click();

    // Valida redirecionamento para Instrumentos / Termos
    await page.waitForURL((url) => url.pathname.includes('instrumentos'), { timeout: 10000 });
    await expect(page.locator('#in-titulo, .cg-topbar-title, h1')).toContainText(/Termos e comprovação/i);

    // Valida carregamento do container principal da tela de Instrumentos
    await expect(page.locator('main#conteudo, .in-main, body')).toBeVisible();

    // ── 4. Validação de Ausência de Erros Críticos de UI ─────────────────
    // Filtra eventuais warnings não críticos de terceiros (fontes/cdn)
    const errosCriticos = errosConsole.filter(
      (msg) => !msg.includes('uicons') && !msg.includes('favicon') && !msg.includes('flaticon')
    );
    expect(errosCriticos).toEqual([]);
  });
});

