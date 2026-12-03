#!/usr/bin/env node
/**
 * Executa Lighthouse conectando diretamente ao Chromium do Playwright via CDP,
 * evitando o bug do `chrome-launcher` no WSL2 que cria diretórios `C:\Users\...`
 * na raiz do projeto.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import lighthouse from 'lighthouse';

function parseArgs(argv) {
  const opts = {
    url: 'http://localhost:80',
    outputPath: 'reports/lighthouse/lighthouse-report',
    extraHeaders: undefined,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith('--output-path=')) {
      opts.outputPath = arg.slice('--output-path='.length);
    } else if (arg === '--output-path' && argv[i + 1]) {
      opts.outputPath = argv[++i];
    } else if (arg.startsWith('--extra-headers=')) {
      opts.extraHeaders = JSON.parse(arg.slice('--extra-headers='.length));
    } else if (arg === '--extra-headers' && argv[i + 1]) {
      opts.extraHeaders = JSON.parse(argv[++i]);
    } else if (!arg.startsWith('--')) {
      opts.url = arg;
    }
  }
  return opts;
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function waitForPort(port, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      await new Promise((resolve, reject) => {
        const sock = net.connect(port, '127.0.0.1');
        sock.once('connect', () => {
          sock.destroy();
          resolve();
        });
        sock.once('error', reject);
      });
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 150));
    }
  }
  throw new Error(`Chromium não abriu porta CDP ${port} em ${timeoutMs}ms`);
}

async function main() {
  const { url, outputPath, extraHeaders } = parseArgs(process.argv.slice(2));
  const chromePath = process.env.CHROME_PATH || chromium.executablePath();
  const port = await getFreePort();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lighthouse-chrome-'));

  const outDir = path.dirname(outputPath);
  fs.mkdirSync(outDir, { recursive: true });

  const chrome = spawn(
    chromePath,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  try {
    await waitForPort(port);
    const flags = {
      port,
      output: ['html', 'json'],
      logLevel: 'error',
      ...(extraHeaders ? { extraHeaders } : {}),
    };
    const result = await lighthouse(url, flags);
    if (!result) {
      throw new Error('Lighthouse retornou resultado vazio.');
    }
    const [htmlReport, jsonReport] = result.report;
    fs.writeFileSync(`${outputPath}.report.html`, htmlReport, 'utf-8');
    fs.writeFileSync(`${outputPath}.report.json`, jsonReport, 'utf-8');
    console.log(`Lighthouse salvo em ${outputPath}.report.html e ${outputPath}.report.json`);
  } finally {
    chrome.kill('SIGTERM');
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
