/**
 * xlsx.js — Escritor mínimo de .xlsx, sem dependência externa.
 *
 * A tela de Relatórios precisa entregar planilha de verdade, e esta página
 * não carrega biblioteca de fora (a política de conteúdo bloqueia CDN e o
 * módulo é servido junto com o resto). Um .xlsx é um ZIP com cinco XMLs —
 * escrevê-lo à mão custa menos que a dependência.
 *
 * O ZIP sai com os arquivos ARMAZENADOS (compressão 0). Deflate exigiria
 * implementar o compressor; "stored" é válido pela especificação e o Excel
 * abre sem reclamar. Planilha de relatório tem dezenas de milhares de células
 * no pior caso — o arquivo fica maior, não fica quebrado.
 *
 *     CGT_XLSX.baixar('relatorio.xlsx', [
 *       { nome: 'Bolsas', linhas: [['coluna'], ['valor']] },
 *     ]);
 *
 * Números viram célula numérica; o resto vira texto embutido (inlineStr), que
 * dispensa a tabela de strings compartilhadas.
 */
(function () {
  'use strict';

  const enc = new TextEncoder();

  // ── CRC32 ────────────────────────────────────────────────────────────
  const TABELA = (function () {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) c = TABELA[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  // ── ZIP ──────────────────────────────────────────────────────────────
  function horaDos(d) {
    return ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xFFFF;
  }
  function dataDos(d) {
    return (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xFFFF;
  }

  function zipar(arquivos) {
    const agora = new Date();
    const hora = horaDos(agora);
    const data = dataDos(agora);
    const partes = [];
    const central = [];
    let offset = 0;

    for (const arq of arquivos) {
      const nome = enc.encode(arq.nome);
      const corpo = enc.encode(arq.conteudo);
      const crc = crc32(corpo);

      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);
      local.setUint16(6, 0x0800, true);   // nome em UTF-8
      local.setUint16(8, 0, true);        // armazenado
      local.setUint16(10, hora, true);
      local.setUint16(12, data, true);
      local.setUint32(14, crc, true);
      local.setUint32(18, corpo.length, true);
      local.setUint32(22, corpo.length, true);
      local.setUint16(26, nome.length, true);
      local.setUint16(28, 0, true);
      partes.push(new Uint8Array(local.buffer), nome, corpo);

      const cd = new DataView(new ArrayBuffer(46));
      cd.setUint32(0, 0x02014b50, true);
      cd.setUint16(4, 20, true);
      cd.setUint16(6, 20, true);
      cd.setUint16(8, 0x0800, true);
      cd.setUint16(10, 0, true);
      cd.setUint16(12, hora, true);
      cd.setUint16(14, data, true);
      cd.setUint32(16, crc, true);
      cd.setUint32(20, corpo.length, true);
      cd.setUint32(24, corpo.length, true);
      cd.setUint16(28, nome.length, true);
      cd.setUint32(42, offset, true);
      central.push(new Uint8Array(cd.buffer), nome);

      offset += 30 + nome.length + corpo.length;
    }

    const tamCentral = central.reduce((s, p) => s + p.length, 0);
    const fim = new DataView(new ArrayBuffer(22));
    fim.setUint32(0, 0x06054b50, true);
    fim.setUint16(8, arquivos.length, true);
    fim.setUint16(10, arquivos.length, true);
    fim.setUint32(12, tamCentral, true);
    fim.setUint32(16, offset, true);

    return new Blob([...partes, ...central, new Uint8Array(fim.buffer)],
                    { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  // ── XLSX ─────────────────────────────────────────────────────────────
  function xml(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      // Caractere de controle quebra o parser do Excel — o arquivo abre como
      // "conteudo ilegivel". Fora tabulacao e quebra de linha, some com eles.
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
  }

  function coluna(n) {
    let s = '';
    do { s = String.fromCharCode(65 + (n % 26)) + s; n = Math.floor(n / 26) - 1; } while (n >= 0);
    return s;
  }

  /** Nome de aba aceito pelo Excel: 31 chars e sem : \ / ? * [ ] */
  function nomeAba(nome, i) {
    const limpo = String(nome || ('Planilha' + (i + 1))).replace(/[:\\/?*[\]]/g, '-');
    return limpo.slice(0, 31) || ('Planilha' + (i + 1));
  }

  function folha(linhas) {
    const corpo = linhas.map((linha, r) => {
      const celulas = (linha || []).map((v, c) => {
        const ref = coluna(c) + (r + 1);
        if (v === null || v === undefined || v === '') return '';
        if (typeof v === 'number' && isFinite(v)) {
          return `<c r="${ref}"><v>${v}</v></c>`;
        }
        return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
      }).join('');
      return `<row r="${r + 1}">${celulas}</row>`;
    }).join('');
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
      + '<sheetData>' + corpo + '</sheetData></worksheet>';
  }

  function montar(abas) {
    const N = abas.length;
    const arquivos = [];

    arquivos.push({
      nome: '[Content_Types].xml',
      conteudo: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        + '<Default Extension="xml" ContentType="application/xml"/>'
        + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
        + abas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" `
            + 'ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')
        + '</Types>',
    });

    arquivos.push({
      nome: '_rels/.rels',
      conteudo: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
        + '</Relationships>',
    });

    arquivos.push({
      nome: 'xl/workbook.xml',
      conteudo: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
        + 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'
        + abas.map((a, i) => `<sheet name="${xml(nomeAba(a.nome, i))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')
        + '</sheets></workbook>',
    });

    arquivos.push({
      nome: 'xl/_rels/workbook.xml.rels',
      conteudo: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        + abas.map((_, i) => `<Relationship Id="rId${i + 1}" `
            + 'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" '
            + `Target="worksheets/sheet${i + 1}.xml"/>`).join('')
        + '</Relationships>',
    });

    for (let i = 0; i < N; i++) {
      arquivos.push({ nome: `xl/worksheets/sheet${i + 1}.xml`, conteudo: folha(abas[i].linhas || []) });
    }

    return zipar(arquivos);
  }

  function baixarBlob(blob, nome) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    // Revogar na hora cancela o download em alguns navegadores.
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  window.CGT_XLSX = {
    montar,
    baixar: function (nome, abas) { baixarBlob(montar(abas), nome); },
    baixarBlob,
    /** CSV com BOM e ';' — é o que o Excel em pt-BR abre sem assistente. */
    baixarCsv: function (nome, linhas) {
      const texto = linhas.map(l => (l || []).map(v => {
        const s = v === null || v === undefined ? '' : String(v);
        return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(';')).join('\r\n');
      baixarBlob(new Blob(['﻿' + texto], { type: 'text/csv;charset=utf-8' }), nome);
    },
  };
})();
