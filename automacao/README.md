# Coletores CAPES Global

Scripts que buscam automaticamente o que dá para buscar, e gravam nas coleções
que alimentam o sistema em `/teste`. Um `.py` por tarefa, um orquestrador para
o agendador.

Base do que é automatizável: [`docs/capes-global-origem-dados.xlsx`](../../docs/capes-global-origem-dados.xlsx)
— dos 659 campos do schema, 100 são coletáveis. O resto é cadastro humano.

## Coletores

| script | frequência | o que faz | estado |
|---|---|---|---|
| `cambio_ptax.py` | diário | Cotação PTAX de 10 moedas (BCB Olinda) | **funcionando** |
| `producao_openalex.py` | diário | ~30 campos de publicação por DOI | **funcionando** |
| `producao_acesso_aberto.py` | diário | Acesso aberto: Unpaywall (artigo) + DOAJ (periódico) | **funcionando** |
| `beneficiarios_orcid.py` | semanal | Valida ORCID iD, traz afiliação e titulação | pronto, sem dado para testar |
| `comunicacao_link.py` | semanal | Título/veículo/data pelo Open Graph; checa link quebrado | pronto, sem dado |
| `instituicoes_ror.py` | semanal | Normaliza instituição parceira pelo ROR | pronto, sem dado |
| `ppgs_traducao.py` | semanal | Detecta versão em outro idioma via `hreflang` | pronto, depende de `ppgs_sucupira` |
| `ppgs_sucupira.py` | manual | Carga dos PPGs pelos dados abertos da CAPES | **precisa de URL no `.env`** |

Os três primeiros já rodaram contra as APIs reais e gravaram: 50 cotações e as
10 publicações enriquecidas.

### Ainda não escritos, e por quê

| tarefa | motivo |
|---|---|
| Lattes (titulação, patentes) | scraping frágil, sem API; vale medir a taxa de acerto numa amostra antes de investir |
| INPI / propriedade intelectual | não há API pública e a busca web tem captcha; depende de confirmar o formato dos dados abertos da RPI |
| DOU (extratos de AUXPE, afastamentos) | INLABS exige cadastro; confirmar se o termo de uso permite consulta recorrente |
| Regularidade RFB/PGFN/CADIN | CADIN não tem consulta pública. Os campos `adimplencia` prometem mais do que qualquer automação entrega |

## Como rodar

```bash
cd automacao/capes-global

python executar_diario.py --listar          # o que existe e quando roda
python executar_diario.py --dry-run         # ensaio, não grava
python executar_diario.py                   # diários (+ semanais na segunda)
python executar_diario.py --so producao_openalex.py
python executar_diario.py --incluir-manual  # inclui os que pedem configuração
```

Cada coletor roda sozinho e aceita as mesmas opções:

```bash
python producao_openalex.py --dry-run --limite 5
python producao_openalex.py --forcar        # reprocessa o que já foi coletado
python producao_openalex.py --rede gaia
```

### Agendador do Windows

```
schtasks /Create /TN "CAPES Global - coletores" /SC DAILY /ST 05:00 ^
  /TR "C:\Users\EPG-UFG\Documents\projeto-UFG\automacao\capes-global\executar_diario.bat"
```

O `.bat` grava log em `logs/AAAA-MM-DD.log`. O estado da última execução de
cada coletor vai para `cgt_coletores/{script}` — dá para montar um painel de
saúde em cima disso e perceber quando algo parou de rodar.

## Configuração

No `automacao/.env`:

```ini
CHAVE_JSON=...\automacao\.secrets\chave.json   # já existe
CGT_CONTATO_EMAIL=edimardantas@ufg.br          # identifica nas APIs públicas
CGT_REDE=gaia                                  # rede padrão
CGT_LAYOUT=plano                               # plano | por_rede  (ver abaixo)
CGT_URL_CURSOS_CAPES=                          # CSV de cursos da CAPES
```

## Duas regras que todo coletor segue

**Nunca sobrescreve dado humano.** Cada script declara `CAMPOS_GERIDOS` e só
escreve neles. Classificação, tema, status e validação ficam intactos mesmo se
a API trouxer algo parecido.

**Grava só o que mudou.** Compara com o documento atual antes de escrever —
economiza escrita no Firestore e mantém `coletado_em` significando alguma coisa.

Divergência entre o cadastro e a fonte externa vira campo de sinalização
(`orcid_divergencias`, `ror_candidatos`), nunca correção automática.

## Multi-rede

`_lib/contexto.py` é o único lugar que sabe onde os dados moram. Nenhum coletor
escreve `cgt_beneficiarios` — todos chamam `col('beneficiarios')`.

Isso permite trocar o layout mudando uma variável:

```ini
CGT_LAYOUT=plano      # cgt_beneficiarios              (hoje)
CGT_LAYOUT=por_rede   # redes/{rede}/beneficiarios     (multi-rede)
```

Todos aceitam `--rede`, e o orquestrador itera as redes ativas. Hoje é uma só,
mas a estrutura não precisa mudar quando forem cinco.

Ver [`MULTI-REDE.md`](MULTI-REDE.md) para a decisão de arquitetura completa.
