# Bibliotecas de terceiros servidas localmente

Cópias exatas (conferidas byte a byte com o CDN de origem) para não carregar script de CDN
público. Com isso a CSP não precisa liberar `cdn.jsdelivr.net` nem `cdnjs.cloudflare.com`
no `script-src` (tarefa 66). Obtidas com `npm pack <pacote>@<versão>`, que confere a
integridade contra o registry.

| Arquivo | Pacote npm | Usado em |
|---|---|---|
| `msal-browser-2.38.3.min.js` | `@azure/msal-browser@2.38.3` (`lib/msal-browser.min.js`) | `core/gate.js` (login Microsoft) |
| `html2pdf-0.10.1.bundle.min.js` | `html2pdf.js@0.10.1` (`dist/html2pdf.bundle.min.js`) | `controllers/painel-inicio.js` |
| `d3-7.9.2.min.js` | `d3@7.9.2` (`dist/d3.min.js`) | `dimensoes/mapa-cooperacao.js` |
| `topojson-client-3.1.0.min.js` | `topojson-client@3.1.0` (`dist/topojson-client.min.js`) | `mapa-cooperacao.js`, `controllers/hero-widget.js` |
| `three-0.128.0.min.js` | `three@0.128.0` (`build/three.min.js`, r128) | `controllers/hero-widget.js` |

Para atualizar: baixar a nova versão com `npm pack`, trocar o arquivo (com a versão no nome),
ajustar a referência no script e rodar `python3 scripts/unificar_cache_busting.py`.
