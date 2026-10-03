# Bases raster do mapa da abertura

Imagens de domínio público, reprojetadas para a mesma projeção do mapa
(Mercator, centro [-52, -15], escala 750, viewBox 700 x 580) em 2x, por
`automacao/previa-painel/reprojetar.py`. Nenhuma exige atribuição; a origem
fica registrada aqui por honestidade.

| arquivo | origem | licença |
|---|---|---|
| `base-satelite.jpg` | NASA Blue Marble Next Generation, dezembro de 2004, com topografia e batimetria (`world.topo.bathy.200412.3x5400x2700.jpg`, eoimages.gsfc.nasa.gov) | domínio público (NASA) |
| `base-natural.jpg` | Natural Earth I, 1:50m, relevo sombreado com água (`NE1_50M_SR_W`) | domínio público |
| `base-suave.jpg` | Natural Earth II, 1:50m, relevo sombreado com água (`NE2_50M_SR_W`) | domínio público |
| `base-cinza.jpg` | Natural Earth Gray Earth, 1:50m, relevo sombreado com fundo oceânico (`GRAY_50M_SR_OB`) | domínio público |

`bra.topo.json` é a topologia dos estados (ver `mapa-brasil.js`).
