# Preparar o sistema para outras redes

Resposta à pergunta: como suportar mais de uma rede, e o que muda se a
intenção for vender para outras.

## O ponto de partida

Há uma ironia aqui: o sistema original **era** multi-rede. `/gaia`, `/riuds` e
`/uniclima` compartilhavam o mesmo código, e `rede-context.js` resolvia a rede
pela URL. Na migração para `/teste` isso foi removido a pedido — "só CAPES
Global" — e as coleções ficaram planas (`cgt_beneficiarios`).

Então a pergunta não é "como fazer multi-rede", é **"qual o jeito certo de
fazer, agora que sabemos que vai ser produto"**. O jeito antigo (campo `rede`
dentro do documento) não serve para vender.

## As três formas, e por que só uma serve

**1. Campo `rede` no documento** — `cgt_beneficiarios/{id}` com `rede: 'gaia'`.
É o que o sistema antigo fazia. Simples de implementar e **inadequado para
vender**: o isolamento depende de toda query lembrar do filtro e de toda regra
checar o campo. Um `where` esquecido vaza dado de um cliente para outro. Além
disso, "me manda todos os meus dados" e "apague tudo meu" viram varredura de 34
coleções.

**2. Um projeto Firebase por cliente** — isolamento máximo, e o custo
operacional multiplica: 34 coleções × N deploys, N conjuntos de regras, N
service accounts. Só compensa se cada cliente for grande e exigir isolamento
contratual forte.

**3. Subcoleção por rede** — `redes/{redeId}/beneficiarios/{id}`. **É a que eu
recomendo.**

## Por que a subcoleção

O isolamento vira **estrutural, não disciplinar**. A regra do Firestore casa no
caminho:

```
match /redes/{rede}/{colecao}/{doc} {
  allow read: if rede in usuarioRedes();
  allow write: if rede in usuarioRedes() && ehAdminDaRede(rede);
}
```

Não há como ler dado de outra rede: o caminho não existe para quem não tem
acesso. Compare com o campo `rede`, onde a regra precisa checar o conteúdo de
cada documento e uma query mal escrita ainda assim tenta puxar tudo.

O resto vem junto:

- **Exportar um cliente** é ler uma subárvore. **Apagar** é deletar uma
  subárvore — LGPD e fim de contrato resolvidos.
- **Custo por cliente** é mensurável.
- **Backup por cliente** é possível.
- Se um dia precisar agregar entre redes (visão sua, de fornecedor), o
  `collectionGroup('beneficiarios')` resolve.

O preço: consulta entre redes exige `collectionGroup` e índice próprio. Para o
uso real — cada rede olha a si mesma — isso não aparece.

## O momento é agora

O banco tem **10 documentos reais**. Migrar hoje é mover 10 registros; com o
programa em execução serão milhares, espalhados por 34 coleções, com o
frontend, os coletores e as regras dependendo do caminho antigo.

A janela está aberta e vai fechar sozinha.

## O que muda, concretamente

| onde | mudança | tamanho |
|---|---|---|
| `_lib/contexto.py` | `CGT_LAYOUT=por_rede` | 1 variável — **já está pronto** |
| `DAF/public/redes/assets/db.js` | prefixar o caminho com `redes/{rede}/` | ~10 linhas |
| resolver a rede na URL | `/redes/{rede}/painel/` ou subdomínio | ~20 linhas, era o `rede-context.js` |
| `firestore.rules` | um `match` por caminho em vez do regex de prefixo | ~15 linhas |
| `seed-cgt.js` | usar o mesmo resolvedor | ~10 linhas |
| coletores | nada | **já são multi-rede** |
| migração dos dados | script que copia `cgt_x/*` → `redes/gaia/x/*` | ~40 linhas |

Os coletores já nasceram prontos porque nenhum deles escreve o nome da coleção:
todos passam por `col()`. Foi decisão consciente ao escrevê-los hoje.

## Registro de redes

`redes/{redeId}` deixa de ser um documento vazio e passa a carregar o que hoje
está espalhado ou hardcoded:

```jsonc
redes/gaia = {
  nome: "Rede GAIA",
  sigla: "GAIA",
  ies_coordenadora: "UFG",
  ies_participantes: ["UFG", "UFRRJ", "UNIFESP", "UNISC", "IF Goiano", "URCA"],
  cor_primaria: "#2E7D32",
  logo_url: "...",
  vigencia: { inicio: "2026-04", fim: "2029-12" },
  ativa: true,

  // para o dia em que for produto
  plano: "completo",
  modulos: ["painel", "bolsas", "producao", "..."],
  contrato: { inicio, fim, responsavel },
  dominio: "gaia.suaplataforma.com.br"
}
```

O `modulos` é o que permite vender em faixas: uma rede pequena contrata só
painel e bolsas; a sidebar e as regras leem daí.

## Vender é mais que multi-tenancy

O modelo de dados é a parte fácil, e é a que estou resolvendo aqui. O que
separa "roda para várias redes" de "é um produto":

**Onboarding.** Hoje uma rede nova exige alguém rodando script. Precisa virar
um formulário que cria `redes/{id}`, semeia as 34 coleções e convida o primeiro
admin.

**Identidade e papéis por rede.** `usuarios/{uid}.redes[]` com o papel em cada
uma — a mesma pessoa pode ser CG numa rede e nada em outra. O
`capes_global_vinculos[]` que já existe em produção é quase isso; vale
aproveitar em vez de inventar outro.

**Aquele detalhe que está pendente:** `/teste` é **público sem login**. Como
produto isso não existe — o gate por perfil que foi removido no porte precisa
voltar, e agora por rede.

**Suporte e migração de schema.** Com N clientes, mudar o schema deixa de ser
rodar um script: precisa de versionamento e migração que rode por rede sem
derrubar quem está usando.

**O que joga a favor:** o domínio é o mesmo para todo mundo. O Edital 13/2025,
os anexos, as 7 dimensões, as portarias de bolsa — toda rede CAPES-Global
enfrenta exatamente as mesmas obrigações. As 34 coleções e os 608 campos que
modelamos valem para qualquer uma delas sem adaptação. É o melhor argumento de
produto que vocês têm: o trabalho de interpretar o edital já está feito.

## Ordem sugerida

1. **Migrar para `redes/{rede}/` agora**, com o banco quase vazio
2. Registro de redes com config e `modulos`
3. Voltar o gate de acesso, por rede
4. Onboarding automatizado
5. Só então pensar em cobrança, domínio próprio e planos

Os passos 1 a 3 são semanas. O 4 e o 5 são decisão de negócio, não de código.
