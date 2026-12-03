import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import * as fs from 'fs';

/**
 * fumaca_telas_novas.spec.ts — Testes de fumaça das telas novas/alteradas (rodada de QA de testes.md).
 *
 * Diferente de sistema_completo.spec.ts, usa sessão REAL (cookie HttpOnly `cgt_session`) contra uma
 * rede existente. As sessões não ficam no repositório: gere-as fora da suíte (login-admin +
 * /api/auth/dev-simular-papel por papel) e aponte o JSON em E2E_SESSOES:
 *   { "<papel>": { "cgt_session": "...", "cgt_csrf": "...", "usuario": {...} }, ... }
 * Sem E2E_SESSOES a suíte é pulada.
 */

const REDE = process.env.E2E_REDE || 'gaia';
const ARQ_SESSOES = process.env.E2E_SESSOES || '';
const SESSOES: Record<string, { cgt_session: string; cgt_csrf?: string; usuario?: unknown }> =
  ARQ_SESSOES && fs.existsSync(ARQ_SESSOES) ? JSON.parse(fs.readFileSync(ARQ_SESSOES, 'utf-8')) : {};

test.skip(!Object.keys(SESSOES).length, 'E2E_SESSOES não definido: suíte de fumaça autenticada pulada.');

async function entrarComo(context: BrowserContext, papel: string, baseURL: string) {
  const s = SESSOES[papel];
  expect(s, `sessão do papel ${papel} ausente em E2E_SESSOES`).toBeTruthy();
  const url = new URL(baseURL);
  const cookies = [{ name: 'cgt_session', value: s.cgt_session, domain: url.hostname, path: '/' }];
  if (s.cgt_csrf) cookies.push({ name: 'cgt_csrf', value: s.cgt_csrf, domain: url.hostname, path: '/' });
  await context.addCookies(cookies);
  await context.addInitScript((usuario) => {
    window.localStorage.setItem('cgt_sessao_ativa', '1');
    if (usuario) window.localStorage.setItem('cgt_usuario', JSON.stringify(usuario));
  }, s.usuario ?? null);
}

function coletarErros(page: Page): string[] {
  const erros: string[] = [];
  page.on('pageerror', (err) => erros.push(err.message));
  return erros;
}

const semRuido = (erros: string[]) => erros.filter((m) => !m.includes('uicons') && !m.includes('favicon'));

test.describe(`Fumaça autenticada — telas novas (rede ${REDE})`, () => {
  test('F1 /minhas-bolsas/ carrega, mostra concessão ou estado vazio e abre o modal de ocorrência', async ({ page, context, baseURL }) => {
    await entrarComo(context, 'beneficiario', baseURL!);
    const erros = coletarErros(page);

    await page.goto(`/${REDE}/minhas-bolsas/`);
    // O spinner inicial (#mb2-estado) precisa sair: ou some (dados carregados) ou vira mensagem.
    await expect(page.locator('#mb2-estado .fi-rr-spinner')).toHaveCount(0, { timeout: 15000 });
    await expect(page.locator('#mb2-concessao, #mb2-estado').first()).toBeVisible();
    await expect(page.locator('#mb2-concessao-conteudo')).not.toBeEmpty();

    await expect(page.locator('#mb2-btn-ocorrencia')).toBeVisible();
    await page.locator('#mb2-btn-ocorrencia').click();
    await expect(page.locator('#mb2-modal-ocorrencia')).toBeVisible();
    await expect(page.locator('#mb2-form-ocorrencia')).toBeVisible();

    expect(semRuido(erros), `erros JS: ${erros.join(' | ')}`).toHaveLength(0);
  });

  test('F2 /orcamento/ aba "Repasses & Execução" renderiza repasses, cartão e despesas', async ({ page, context, baseURL }) => {
    await entrarComo(context, 'comite_gestor', baseURL!);
    const erros = coletarErros(page);

    await page.goto(`/${REDE}/orcamento/`);
    const aba = page.locator('#orc-tab-btn-3');
    await expect(aba).toBeVisible({ timeout: 15000 });
    await aba.click();
    await expect(aba).toHaveAttribute('aria-selected', 'true');

    const painel = page.locator('#orc-tab-pane-3');
    await expect(painel).not.toHaveClass(/is-hidden/);
    for (const sec of ['#orc-repasses-secao', '#orc-cartao-secao', '#orc-despesas-secao']) {
      await expect(page.locator(sec), `${sec} visível`).toBeVisible();
    }
    for (const cont of ['#orc-repasses-conteudo', '#orc-cartao-conteudo', '#orc-despesas-conteudo']) {
      await expect(page.locator(cont), `${cont} renderizado`).not.toBeEmpty();
    }

    expect(semRuido(erros), `erros JS: ${erros.join(' | ')}`).toHaveLength(0);
  });

  test('F3 /beneficiarios/ filtro-ppg reduz a lista e "Limpar filtros" restaura lista e select', async ({ page, context, baseURL }) => {
    await entrarComo(context, 'comite_gestor', baseURL!);
    const erros = coletarErros(page);

    // A rede de teste pode não ter beneficiários: injeta só a listagem, o resto da tela é real.
    const itens = [
      { id: 'qa-e2e-1', nome: 'Ana Teste QA', email: 'ana.qa@exemplo.org', ies_origem: 'UFG', ppg: 'PPG em Física', vinculo: 'discente', ativo: true },
      { id: 'qa-e2e-2', nome: 'Bruno Teste QA', email: 'bruno.qa@exemplo.org', ies_origem: 'UFG', ppg: 'PPG em Química', vinculo: 'discente', ativo: true },
    ];
    await page.route(new RegExp(`/api/${REDE}/beneficiarios(\\?.*)?$`), (route) =>
      route.request().method() === 'GET'
        ? route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(itens) })
        : route.continue(),
    );

    await page.goto(`/${REDE}/beneficiarios/`);
    const linhas = page.locator('#bn-tabela-body tr');
    await expect(linhas).toHaveCount(2, { timeout: 15000 });

    const sel = page.locator('#filtro-ppg');
    await expect(sel.locator('option')).toHaveCount(3); // "Todos" + 2 PPGs
    const aplicar = async (valor: string) => {
      if (await sel.isVisible()) await sel.selectOption(valor);
      else await sel.evaluate((el, v) => { (el as HTMLSelectElement).value = v; el.dispatchEvent(new Event('change')); }, valor);
    };
    await aplicar('PPG em Física');
    await expect(linhas).toHaveCount(1);
    await expect(linhas.first()).toContainText('Ana Teste QA');

    const limpar = page.locator('#bn-limpar-filtros');
    if (await limpar.isVisible()) await limpar.click();
    else await limpar.evaluate((el) => (el as HTMLButtonElement).click());
    await expect(linhas).toHaveCount(2);
    await expect(sel, 'select de PPG volta para "Todos" após limpar').toHaveValue('');

    expect(semRuido(erros), `erros JS: ${erros.join(' | ')}`).toHaveLength(0);
  });

  test('F4 /estrutura/ aba "Governança e comitês" mostra paridade e composição regional', async ({ page, context, baseURL }) => {
    await entrarComo(context, 'comite_gestor', baseURL!);
    const erros = coletarErros(page);

    await page.goto(`/${REDE}/estrutura/`);
    const aba = page.locator('#cf-tab-btn-2');
    await expect(aba).toBeVisible({ timeout: 15000 });
    await aba.click();
    await expect(aba).toHaveAttribute('aria-selected', 'true');

    await expect(page.locator('#cf-paridade-comite')).toBeVisible();
    await expect(page.locator('#cf-composicao-regional')).toBeVisible();
    await expect(page.locator('#cf-paridade-conteudo')).not.toBeEmpty({ timeout: 10000 });
    await expect(page.locator('#cf-composicao-regional-conteudo')).not.toBeEmpty({ timeout: 10000 });

    expect(semRuido(erros), `erros JS: ${erros.join(' | ')}`).toHaveLength(0);
  });
});
