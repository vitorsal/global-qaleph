# Logos das instituições da Rede

Padronizadas em caixa 2:1 (480 x 240, PNG transparente), com as margens
aparadas, por `automacao/previa-painel/padronizar-logos.py`. A legenda do
mapa da abertura as mostra em caixas iguais (120 x 60). Marcas das
instituições, usadas para identificá-las como membros da Rede.

| arquivo | origem |
|---|---|
| `ufg.png` | `../UFG_preto_1.svg` (a marca em preto que o hero já usa) |
| `if-goiano.png` | `ifgoiano.edu.br` (imagem institucional do portal) |
| `urca.png` | `urca.br` (marca com brasão e nome, do rodapé do portal) |
| `ufrrj.png` | `portal.ufrrj.br` (logomarca 2025, colorida) |
| `unifesp.png` | Wikimedia Commons, `Logo Unifesp quadrado.png` |
| `unisc.png` | COMUNG (`comung.org.br`), `Unisc.png` |

Convenção: `<slug da sigla>.png` (minúsculas, não alfanumérico vira `-`);
`montar.py` só preenche `ies[].logo` quando o arquivo existe.
