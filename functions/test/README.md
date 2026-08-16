# Testes das regras de seguranca — CAPES-Global

Suite de testes que valida `firestore.rules` e `storage.rules` contra a
matriz de responsabilidades do Apendice B (Onda 1, Entrega 1).

## Pre-requisitos

- Node 22 (vem com `node --test` builtin).
- Firebase CLI instalado (`npm i -g firebase-tools`).
- Java 11+ (necessario para os emuladores).
- Dependencias ja instaladas: `@firebase/rules-unit-testing`, `firebase`.

## Como rodar

A partir de `DAF/functions/capes-global/`:

```bash
npm run build
firebase emulators:exec --only firestore,storage,auth \
  --project demo-capes-global "node --test lib/test/"
```

Ou, equivalente via npm script:

```bash
npm run test:emulator
```

## O que e coberto

| Cenario | Descricao | Camada |
|--------:|-----------|--------|
| 1 | admin cria vinculo CG na RIUDS | Firestore |
| 2 | CA da UFG tenta adicionar coord_tema na GAIA | Firestore (bloqueio) |
| 3 | CA da UFG tenta criar coord_tema na RIUDS | Firestore (bloqueio) |
| 4 | CA da UFG tenta criar CG na GAIA | Firestore (bloqueio) |
| 5 | Coord. de Tema tenta criar coord_projeto | Firestore (bloqueio) |
| 7 | CG sem outro papel: write em outros / self / vinculos | Firestore (3 sub-casos) |
| 9 | CA da UFG le ata de outra rede (GAIA) | Storage (bloqueio) |
| 10 | CG da GAIA le ata da GAIA | Storage |
| 11 | admin sem vinculo le ata da GAIA | Storage (bloqueio) |
| 12 | Leitura de usuarios por autenticado / nao-autenticado | Firestore |

## O que NAO e coberto aqui

- **Cenario 6**: `coord_projeto` e Entrega 2.
- **Cenario 8**: subiria muito o custo de setup (depende de signed URL e
  hooks de upload) — coberto no plano de QA manual.
- **Callable `criarCoordTema`**: validado em `functions.test.ts` (suite
  separada com `firebase-functions-test`).
