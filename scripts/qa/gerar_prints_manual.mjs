#!/usr/bin/env node
/**
 * gerar_prints_manual.mjs — Gera screenshots atualizados das telas principais
 * do Qaleph Global em `docs/manual/assets/` usando Playwright e `.auth/sessoes_e2e.json`.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../..');

function parseArgs(argv) {
  const args = {
    rede: process.env.E2E_REDE || 'gaia',
    baseUrl: process.env.BASE_URL || 'http://localhost:80',
    sessoes: process.env.E2E_SESSOES || path.join(ROOT_DIR, '.auth', 'sessoes_e2e.json'),
    saida: path.join(ROOT_DIR, 'docs', 'manual', 'assets'),
    fullPage: false,
    telas: [],
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--rede' && argv[i + 1]) {
      args.rede = argv[++i];
    } else if (arg === '--base-url' && argv[i + 1]) {
      args.baseUrl = argv[++i];
    } else if (arg === '--sessoes' && argv[i + 1]) {
      args.sessoes = path.resolve(argv[++i]);
    } else if (arg === '--saida' && argv[i + 1]) {
      args.saida = path.resolve(argv[++i]);
    } else if (arg === '--full-page') {
      args.fullPage = true;
    } else if (arg === '--telas') {
      while (argv[i + 1] && !argv[i + 1].startsWith('--')) {
        args.telas.push(argv[++i]);
      }
    }
  }
  return args;
}

const TELAS = [
  { id: 'painel', arquivo: 'painel.png', papel: 'comite_gestor', rota: (r) => `/${r}/painel/` },
  { id: 'estrutura', arquivo: 'estrutura.png', papel: 'comite_gestor', rota: (r) => `/${r}/estrutura/` },
  { id: 'plano-acao', arquivo: 'plano-acao.png', papel: 'comite_gestor', rota: (r) => `/${r}/plano-acao/` },
  { id: 'orcamento', arquivo: 'orcamento.png', papel: 'comite_gestor', rota: (r) => `/${r}/orcamento/` },
  { id: 'dimensao-governanca', arquivo: 'dimensao-governanca.png', papel: 'comite_gestor', rota: (r) => `/${r}/dimensoes/governanca/` },
  { id: 'dimensao-cooperacao', arquivo: 'dimensao-cooperacao.png', papel: 'comite_gestor', rota: (r) => `/${r}/dimensoes/cooperacao/` },
  { id: 'dimensao-curriculo', arquivo: 'dimensao-curriculo.png', papel: 'comite_gestor', rota: (r) => `/${r}/dimensoes/curriculo/` },
  { id: 'dimensao-casa', arquivo: 'dimensao-casa.png', papel: 'comite_gestor', rota: (r) => `/${r}/dimensoes/casa/` },
  { id: 'dimensao-mobilidade', arquivo: 'dimensao-mobilidade.png', papel: 'comite_gestor', rota: (r) => `/${r}/dimensoes/mobilidade/` },
  { id: 'dimensao-producao', arquivo: 'dimensao-producao.png', papel: 'comite_gestor', rota: (r) => `/${r}/dimensoes/producao/` },
  { id: 'dimensao-nao-academico', arquivo: 'dimensao-nao-academico.png', papel: 'comite_gestor', rota: (r) => `/${r}/dimensoes/nao-academico/` },
  { id: 'diagnostico', arquivo: 'diagnostico.png', papel: 'comite_gestor', rota: (r) => `/${r}/diagnostico/` },
  { id: 'beneficiarios', arquivo: 'beneficiarios.png', papel: 'comite_gestor', rota: (r) => `/${r}/beneficiarios/` },
  { id: 'relatorios', arquivo: 'relatorios.png', papel: 'comite_gestor', rota: (r) => `/${r}/relatorios/` },
  { id: 'meus-dados', arquivo: 'meus-dados.png', papel: 'comite_gestor', rota: (r) => `/${r}/meus-dados/` },
  { id: 'minhas-bolsas', arquivo: 'minhas-bolsas.png', papel: 'beneficiario', rota: (r) => `/${r}/minhas-bolsas/` },
];

async function criarContextoAutenticado(browser, sessao, baseUrl) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    ignoreHTTPSErrors: true,
    deviceScaleFactor: 1,
  });

  const url = new URL(baseUrl);
  const cookies = [
    { name: 'cgt_session', value: sessao.cgt_session, domain: url.hostname, path: '/' },
  ];
  if (sessao.cgt_csrf) {
    cookies.push({ name: 'cgt_csrf', value: sessao.cgt_csrf, domain: url.hostname, path: '/' });
  }
  await context.addCookies(cookies);
  await context.addInitScript((usuario) => {
    window.localStorage.setItem('cgt_sessao_ativa', '1');
    if (usuario) {
      window.localStorage.setItem('cgt_usuario', JSON.stringify(usuario));
    }
    window.localStorage.setItem('cgt_cookies_aceitos', '1');
  }, sessao.usuario ?? null);

  return context;
}

async function capturarTela(context, baseUrl, rede, tela, destinoDir, fullPage) {
  const page = await context.newPage();
  const url = `${baseUrl.replace(/\/$/, '')}${tela.rota(rede)}`;
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
    await page
      .waitForFunction(() => document.querySelectorAll('.fi-rr-spinner').length === 0, null, {
        timeout: 8000,
      })
      .catch(() => {});
    await page.waitForTimeout(600);

    // Oculta banner de cookies se estiver aberto para manter os prints limpos.
    await page.evaluate(() => {
      const cookies = document.getElementById('cgt-aviso-cookies');
      if (cookies) cookies.style.display = 'none';
    });

    const destino = path.join(destinoDir, tela.arquivo);
    await page.screenshot({ path: destino, fullPage });
    console.log(`[ok] ${tela.id} -> ${path.relative(ROOT_DIR, destino)}`);
    return true;
  } catch (err) {
    console.error(`[erro] ${tela.id} (${url}): ${err.message}`);
    return false;
  } finally {
    await page.close();
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (!fs.existsSync(args.sessoes)) {
    console.error(
      `[ERRO] Arquivo de sessões não encontrado: ${args.sessoes}\n` +
        'Execute: python3 scripts/qa/gerar_sessoes_e2e.py',
    );
    process.exit(1);
  }

  const sessoes = JSON.parse(fs.readFileSync(args.sessoes, 'utf-8'));
  const selecionadas = args.telas.length
    ? TELAS.filter((t) => args.telas.includes(t.id))
    : TELAS;

  if (!selecionadas.length) {
    console.error(`[ERRO] Nenhuma tela correspondente a: ${args.telas.join(', ')}`);
    process.exit(1);
  }

  fs.mkdirSync(args.saida, { recursive: true });

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const contextos = new Map();
  let falhas = 0;

  try {
    for (const tela of selecionadas) {
      const sessao = sessoes[tela.papel];
      if (!sessao || !sessao.cgt_session) {
        console.warn(`[aviso] Sessão '${tela.papel}' ausente; pulando ${tela.id}.`);
        falhas += 1;
        continue;
      }
      if (!contextos.has(tela.papel)) {
        contextos.set(
          tela.papel,
          await criarContextoAutenticado(browser, sessao, args.baseUrl),
        );
      }
      const ok = await capturarTela(
        contextos.get(tela.papel),
        args.baseUrl,
        args.rede,
        tela,
        args.saida,
        args.fullPage,
      );
      if (!ok) falhas += 1;
    }
  } finally {
    for (const ctx of contextos.values()) {
      await ctx.close();
    }
    await browser.close();
  }

  if (falhas > 0) {
    console.error(`[aviso] Concluído com ${falhas} falha(s).`);
    process.exit(1);
  }
  console.log(`[ok] ${selecionadas.length} screenshot(s) salvos em ${path.relative(ROOT_DIR, args.saida)}/`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
