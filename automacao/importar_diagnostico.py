# -*- coding: utf-8 -*-
"""
importar_diagnostico.py — carga do diagnostico por IES a partir de planilha.

Le um CSV/XLSX com UMA LINHA POR IES e grava em redes/{rede}/diagnostico. O id
do documento vem da sigla (mesma regra do callable salvarDiagnostico) — se as
duas divergissem, importar criaria documento paralelo em vez de atualizar, e a
tela mostraria a IES duas vezes.

O QUE ESTE IMPORTADOR NAO FAZ: sobrescrever o que uma pessoa digitou. O
callable marca em `campos_manuais[]` cada campo que passou pelo formulario;
aqui esses campos sao pulados. Sem isso a planilha desfaria toda madrugada o
trabalho do dia anterior — que e exatamente o motivo de o padrao CAMPOS_GERIDOS
existir em _lib/coletor.py.

MODO PADRAO E DRY-RUN. Nada e gravado sem --forcar. Uma planilha de
diagnostico nasce de copiar e colar entre seis IES; ver antes de gravar nao e
paranoia, e o unico jeito de pegar a coluna trocada.

Cabecalhos: use o nome do campo do SCHEMA.md. Subcampo vai com ponto:

    sigla | municipio | uf | porte_ppgs | infraestrutura.pei | base.1 ... base.7
    presenca_internacional.docentes | termo_adesao.assinado | nao_possui.curriculo

Listas (periodos_apurados, pdi.eixos_alinhados, apoio_fap.itens_cooperacao)
aceitam varios valores separados por ';' OU '|' — num CSV salvo pelo Excel
brasileiro o separador de coluna ja e ';', entao ali use '|'. Booleano aceita
sim/nao, true/false, 1/0, x. Numero aceita virgula decimal.

Os PPGs vem em arquivo separado (--ppgs), UMA LINHA POR PPG, com a coluna
`sigla` ligando cada programa a sua IES — nao cabem numa celula.

Uso:
    python importar_diagnostico.py --arquivo docs/diagnostico.xlsx
    python importar_diagnostico.py --arquivo docs/diagnostico.xlsx --forcar
    python importar_diagnostico.py --arquivo d.csv --ppgs ppgs.csv --forcar
    python importar_diagnostico.py --arquivo d.csv --forcar --sobrescrever-manuais

Credenciais e rede: automacao/.env (CHAVE_JSON, CGT_REDE) — ver _lib/contexto.py
"""

import csv
import io
import os
import re
import sys
import unicodedata

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _lib.coletor import Coletor  # noqa: E402
from _lib import contexto  # noqa: E402

# Raiz do repositorio — e' contra ela que `--arquivo` e `--ppgs` relativos sao
# resolvidos (ver `ler_tabela`).
#
# UM nivel, nao dois: no repo da UFG este script morava em
# automacao/capes-global/, e dois niveis davam a raiz de la. Aqui a arvore foi
# achatada para automacao/, e dois niveis cairiam em Documents/ — o diretorio
# PAI do repositorio, que abriga varios outros. O erro seria silencioso do pior
# jeito: um arquivo homonimo um nivel acima seria lido sem aviso, e o
# diagnostico do cliente entraria a partir da planilha errada.
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))

UFS = ('AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS',
       'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC',
       'SP', 'SE', 'TO')

PAPEL_IES = ('coordenadora', 'associada')

TIPOS_CONTRAPARTIDA = ('temas_internacionais_atividades_letivas',
                       'paginas_ppgs_outros_idiomas',
                       'treinamento_capacitacao',
                       'acolhimento_visitantes',
                       'compartilhamento_capacitacao_linguistica',
                       'outra')

# ── Lista branca ──────────────────────────────────────────────────────────
# Espelha CAMPOS_DIAGNOSTICO de src/diagnostico.ts, que por sua vez espelha o
# SCHEMA.md. Coluna fora daqui e ignorada com aviso (ou aborta, com --estrito).
#
#   caminho do campo -> (tipo, dominio)
CAMPOS = {
    'sigla':                        ('texto', None),
    'papel':                        ('texto', PAPEL_IES),
    'nome_completo':                ('texto', None),
    'cnpj':                         ('cnpj', None),
    'municipio':                    ('texto', None),
    'uf':                           ('uf', None),
    'endereco_sede':                ('texto', None),
    'natureza_juridica':            ('texto', ('direito_publico', 'direito_privado')),
    'status':                       ('texto', ('enviado', 'pendente')),
    'data_envio':                   ('data', None),
    'ordem':                        ('numero', None),
    'porte_ppgs':                   ('inteiro', None),
    'outras_iniciativas':           ('texto', None),
    'periodos_apurados':            ('lista', None),
    'base':                         ('vetor7', None),
    'atual':                        ('vetor7', None),

    'dirigente_maximo.nome':        ('texto', None),
    'dirigente_maximo.cargo':       ('texto', None),
    'dirigente_maximo.email':       ('email', None),

    'infraestrutura.unidade_ri':               ('booleano', None),
    'infraestrutura.pei':                      ('booleano', None),
    'infraestrutura.capacitacao_linguistica':  ('booleano', None),
    'infraestrutura.parcerias_consolidadas':   ('booleano', None),

    'governanca_institucional.equipe_ri':        ('inteiro', None),
    'governanca_institucional.estrutura_fisica': ('texto', None),
    'governanca_institucional.recursos':         ('texto', None),

    'cotutela_dupla_titulacao.ppgs_cotutela':               ('inteiro', None),
    'cotutela_dupla_titulacao.beneficiados_cotutela':       ('inteiro', None),
    'cotutela_dupla_titulacao.ppgs_dupla_titulacao':        ('inteiro', None),
    'cotutela_dupla_titulacao.beneficiados_dupla_titulacao': ('inteiro', None),

    'projetos_cooperacao_internacional.quantidade': ('inteiro', None),
    'projetos_cooperacao_internacional.descricao':  ('texto', None),

    'presenca_internacional.docentes':       ('inteiro', None),
    'presenca_internacional.pesquisadores':  ('inteiro', None),
    'presenca_internacional.pos_graduandos': ('inteiro', None),
    'presenca_internacional.tecnicos':       ('inteiro', None),

    'curriculo_lingua_estrangeira.media_disciplinas':  ('numero', None),
    'curriculo_lingua_estrangeira.media_discentes':    ('numero', None),
    'curriculo_lingua_estrangeira.periodo_referencia': ('texto', None),

    'integracao_sociedade_civil.colaboracao':                      ('texto', None),
    'integracao_sociedade_civil.impacto_relevancia_institucional': ('texto', None),
    'integracao_sociedade_civil.iniciativas_estrategicas':         ('texto', None),

    'termo_adesao.assinado':   ('booleano', None),
    'termo_adesao.data':       ('data', None),
    'termo_adesao.arquivo':    ('texto', None),
    'termo_adesao.signatario': ('texto', None),

    'anuencia_proposta.situacao':    ('texto', ('pendente', 'de_acordo', 'recusada')),
    'anuencia_proposta.data':        ('data', None),
    'anuencia_proposta.responsavel': ('texto', None),

    'instrumento_repasse.tipo':                  ('texto', ('ted_simec', 'transfere_gov', 'auxpe')),
    'instrumento_repasse.natureza_juridica':     ('texto', ('federal', 'estadual', 'privada')),
    'instrumento_repasse.termo_adesao_data':     ('data', None),
    'instrumento_repasse.termo_adesao_arquivo':  ('texto', None),
    'instrumento_repasse.plano_trabalho_status': ('texto', None),

    'apoio_fap.fap':              ('texto', None),
    'apoio_fap.itens_cooperacao': ('lista', None),
    'apoio_fap.possui_carta':     ('booleano', None),

    'pdi.vigencia_inicio':  ('data', None),
    'pdi.vigencia_fim':     ('data', None),
    'pdi.link_ou_arquivo':  ('texto', None),
    'pdi.eixos_alinhados':  ('lista', None),
}

for _secao in ('parcerias_internacionais', 'cotutela_dupla_titulacao',
               'projetos_cooperacao', 'producao_intelectual', 'sociedade_civil',
               'curriculo', 'mobilidade_por_continente', 'presenca_internacional',
               'outras_iniciativas', 'recursos_infraestrutura'):
    CAMPOS['nao_possui.' + _secao] = ('booleano', None)

# Colunas de PPG (arquivo --ppgs). `sigla` liga a IES; o resto vira ppgs[].
CAMPOS_PPG = {
    'nome':                      ('texto', None),
    'ppg':                       ('texto', None),
    'nota':                      ('numero', None),
    'nota_quadrienal_2021_2024': ('numero', None),
    'conceito_quadrienal':       ('texto', None),
    'area':                      ('texto', None),
    'municipio':                 ('texto', None),
    'uf':                        ('uf', None),
    'idh_m':                     ('numero', None),
    'codigo_sucupira':           ('texto', None),
    'codigo_capes':              ('texto', None),
    'nivel':                     ('texto', ('mestrado', 'doutorado', 'profissional')),
    'modalidade':                ('texto', ('academico', 'profissional')),
    'situacao':                  ('texto', ('em_funcionamento', 'em_desativacao', 'desativado')),
    'em_rede':                   ('booleano', None),
    'instituicao_representante': ('texto', None),
    'representante_sucupira':    ('booleano', None),
    'temas':                     ('lista', None),
    'grupos_pesquisa':           ('lista', None),
    'programas_institucionais':  ('lista', None),
    'outros_programas_institucionais': ('lista', None),
}

# Cabecalhos que a planilha real costuma trazer -> campo canonico.
ALIASES = {
    'ies': 'sigla',
    'instituicao': 'sigla',
    'sigla_ies': 'sigla',
    'nome_da_ies': 'nome_completo',
    'razao_social': 'nome_completo',
    'cidade': 'municipio',
    'estado': 'uf',
    'reitor': 'dirigente_maximo.nome',
    'total_ppgs': 'porte_ppgs',
    'programa': 'ppg',
}

SEPARADORES_LISTA = re.compile(r'\s*[;|]\s*')


# ══════════════════════════════════════════════════════════════════════════
# Normalizacao
# ══════════════════════════════════════════════════════════════════════════

def sem_acento(s):
    return unicodedata.normalize('NFD', str(s or '')).encode('ascii', 'ignore').decode()


def sigla_canonica(bruta):
    """Caixa alta, sem acento, espacos colapsados. Igual a siglaCanonica() do TS."""
    return re.sub(r'\s+', ' ', sem_acento(bruta)).strip().upper()


def id_da_sigla(bruta):
    """
    Id do documento. Igual a idDaSigla() do TS — as duas TEM de bater, senao a
    importacao cria uma segunda 'IF GOIANO' ao lado da que o formulario criou.
    """
    return re.sub(r'^-+|-+$', '', re.sub(r'[^A-Z0-9]+', '-', sigla_canonica(bruta)))[:60]


def norm_cabecalho(c):
    """`Presenca Internacional . Docentes` -> `presenca_internacional.docentes`."""
    s = sem_acento(c).strip().lower()
    s = re.sub(r'\s*\.\s*', '.', s)
    s = re.sub(r'[^a-z0-9._]+', '_', s)
    return re.sub(r'_+', '_', s).strip('_.')


# ══════════════════════════════════════════════════════════════════════════
# Conversao de valor
# ══════════════════════════════════════════════════════════════════════════

class ValorInvalido(Exception):
    pass


VERDADEIRO = {'true', 'sim', 's', '1', 'x', 'v', 'verdadeiro'}
FALSO = {'false', 'nao', 'n', '0', 'f', 'falso'}


def converter(caminho, bruto, tipo, dominio):
    """Devolve o valor no tipo do schema, ou None quando a celula esta vazia."""
    if bruto is None:
        return None
    if isinstance(bruto, bool):
        texto = 'true' if bruto else 'false'
    else:
        texto = str(bruto).strip()
    if texto == '' or texto == '-':
        return None

    if tipo == 'texto':
        if dominio:
            chave = sem_acento(texto).strip().lower().replace(' ', '_')
            if chave not in dominio:
                raise ValorInvalido(
                    f'{caminho}="{texto}" fora do dominio ({" | ".join(dominio)})')
            return chave
        return texto

    if tipo == 'uf':
        uf = sem_acento(texto).strip().upper()
        if uf not in UFS:
            raise ValorInvalido(f'{caminho}="{texto}" nao e UF valida')
        return uf

    if tipo in ('numero', 'inteiro'):
        limpo = texto.replace('.', '') if re.match(r'^\d{1,3}(\.\d{3})+(,\d+)?$', texto) else texto
        limpo = limpo.replace(',', '.')
        try:
            n = float(limpo)
        except ValueError:
            raise ValorInvalido(f'{caminho}="{texto}" nao e numero')
        # Piso zero, igual ao callable: nenhum campo do diagnostico e contagem
        # negativa, e um sinal de menos colado costuma ser erro de digitacao.
        if n < 0:
            raise ValorInvalido(f'{caminho}={n} negativo')
        if tipo == 'inteiro':
            if n != int(n):
                raise ValorInvalido(f'{caminho}={n} deveria ser inteiro')
            return int(n)
        return int(n) if n == int(n) else n

    if tipo == 'booleano':
        chave = sem_acento(texto).strip().lower()
        if chave in VERDADEIRO:
            return True
        if chave in FALSO:
            return False
        raise ValorInvalido(f'{caminho}="{texto}" nao e sim/nao')

    if tipo == 'data':
        s = texto[:10]
        if re.match(r'^\d{2}/\d{2}/\d{4}$', texto):          # 31/12/2026
            d, m, a = texto.split('/')
            s = f'{a}-{m}-{d}'
        if not re.match(r'^\d{4}-\d{2}-\d{2}$', s):
            raise ValorInvalido(f'{caminho}="{texto}" nao e data AAAA-MM-DD')
        return s

    if tipo == 'email':
        e = texto.strip().lower()
        if not re.match(r'^[^\s@]+@[^\s@]+\.[^\s@]+$', e):
            raise ValorInvalido(f'{caminho}="{texto}" nao e e-mail')
        return e

    if tipo == 'cnpj':
        d = re.sub(r'\D', '', texto)
        if len(d) != 14 or len(set(d)) == 1:
            raise ValorInvalido(f'{caminho}="{texto}" nao tem 14 digitos')
        return d

    if tipo == 'lista':
        return [x for x in SEPARADORES_LISTA.split(texto) if x]

    if tipo == 'vetor7':
        partes = [x for x in re.split(r'[;,|\s]+', texto) if x]
        if len(partes) != 7:
            raise ValorInvalido(f'{caminho} precisa de 7 valores (recebi {len(partes)})')
        vals = []
        for i, x in enumerate(partes):
            try:
                v = float(x.replace(',', '.'))
            except ValueError:
                raise ValorInvalido(f'{caminho}[{i}]="{x}" nao e numero')
            if not 0 <= v <= 100:
                raise ValorInvalido(f'{caminho}[{i}]={v} fora de 0-100')
            vals.append(int(v) if v == int(v) else v)
        return vals

    raise ValorInvalido(f'{caminho}: tipo {tipo} desconhecido')


def encaixar(destino, caminho, valor):
    """`presenca_internacional.docentes` -> destino['presenca_internacional']['docentes']."""
    partes = caminho.split('.')
    alvo = destino
    for parte in partes[:-1]:
        alvo = alvo.setdefault(parte, {})
    alvo[partes[-1]] = valor


# ══════════════════════════════════════════════════════════════════════════
# Leitura do arquivo
# ══════════════════════════════════════════════════════════════════════════

def ler_tabela(caminho, aba=None, separador=None):
    """Devolve (cabecalho, [dict por linha]). Aceita .csv/.tsv e .xlsx/.xlsm."""
    if not os.path.isabs(caminho):
        caminho = os.path.join(RAIZ, caminho)
    if not os.path.exists(caminho):
        raise SystemExit(f'[ERRO] nao encontrei {caminho}')

    ext = os.path.splitext(caminho)[1].lower()
    if ext in ('.xlsx', '.xlsm'):
        try:
            from openpyxl import load_workbook
        except ImportError:
            raise SystemExit('[ERRO] ler .xlsx exige openpyxl (pip install openpyxl). '
                             'Alternativa: salvar a planilha como CSV.')
        wb = load_workbook(caminho, data_only=True, read_only=True)
        if aba and aba not in wb.sheetnames:
            raise SystemExit(f'[ERRO] aba "{aba}" nao existe. Abas: {", ".join(wb.sheetnames)}')
        ws = wb[aba] if aba else wb[wb.sheetnames[0]]
        it = ws.iter_rows(values_only=True)
        cab = ['' if c is None else str(c).strip() for c in (next(it, ()) or ())]
        linhas = []
        for vals in it:
            if not any(v not in (None, '') for v in vals):
                continue
            linhas.append({cab[i]: (vals[i] if i < len(vals) else None)
                           for i in range(len(cab)) if cab[i]})
        wb.close()
        return [c for c in cab if c], linhas

    with io.open(caminho, encoding='utf-8-sig', newline='') as fh:
        amostra = fh.read(8192)
        fh.seek(0)
        sep = separador or ('\t' if ext == '.tsv'
                            else (';' if amostra.count(';') > amostra.count(',') else ','))
        leitor = csv.DictReader(fh, delimiter=sep)
        return list(leitor.fieldnames or []), list(leitor)


def mapear_colunas(cabecalho, campos, c, estrito):
    """
    Cabecalho -> campo canonico. Devolve {coluna_original: caminho}.

    Coluna desconhecida e AVISO por padrao (uma planilha real traz coluna de
    controle, comentario, cor) e ERRO com --estrito.
    """
    mapa, ignoradas = {}, []
    for col in cabecalho:
        norm = norm_cabecalho(col)
        alvo = ALIASES.get(norm, norm)
        # base.1..base.7 / base_1..base_7 viram o vetor de 7 posicoes
        m = re.match(r'^(base|atual)[._](\d)$', alvo)
        if m and campos is CAMPOS:
            mapa[col] = f'{m.group(1)}#{m.group(2)}'
            continue
        if alvo in campos:
            mapa[col] = alvo
        else:
            ignoradas.append(col)
    if ignoradas:
        if estrito:
            c.erro(f'colunas fora da lista branca: {", ".join(ignoradas)}')
        else:
            c.aviso(f'{len(ignoradas)} coluna(s) ignorada(s): {", ".join(ignoradas[:12])}')
    return mapa


def converter_linha(linha, mapa, campos, c, rotulo):
    """Aplica a lista branca a uma linha. Devolve dict aninhado, ou None se invalida."""
    doc, vetores, problemas = {}, {}, []
    for col, alvo in mapa.items():
        bruto = linha.get(col)
        if '#' in alvo:                            # base#3
            campo, pos = alvo.split('#')
            try:
                v = converter(f'{campo}[{pos}]', bruto, 'numero', None)
            except ValorInvalido as e:
                problemas.append(str(e))
                continue
            if v is not None:
                if not 0 <= v <= 100:
                    problemas.append(f'{campo}[{pos}]={v} fora de 0-100')
                    continue
                vetores.setdefault(campo, {})[int(pos)] = v
            continue
        tipo, dominio = campos[alvo]
        try:
            v = converter(alvo, bruto, tipo, dominio)
        except ValorInvalido as e:
            problemas.append(str(e))
            continue
        if v is not None:
            encaixar(doc, alvo, v)

    for campo, pos in vetores.items():
        faltando = [i for i in range(1, 8) if i not in pos]
        if faltando:
            problemas.append(f'{campo}: faltam as posicoes {faltando}')
            continue
        doc[campo] = [pos[i] for i in range(1, 8)]

    if problemas:
        c.erro(f'{rotulo}: {" · ".join(problemas[:6])}')
        return None
    return doc


# ══════════════════════════════════════════════════════════════════════════

def carregar_ppgs(c, caminho, aba, separador):
    """Le o arquivo de PPGs e devolve {ID_DA_SIGLA: [ppg, ...]}."""
    cabecalho, linhas = ler_tabela(caminho, aba, separador)
    mapa = mapear_colunas(cabecalho, dict(CAMPOS_PPG, sigla=('texto', None)), c, False)
    if 'sigla' not in mapa.values():
        c.erro(f'{os.path.basename(caminho)}: falta a coluna `sigla` — '
               'sem ela nao da para saber de qual IES e o PPG.')
        return {}

    por_ies = {}
    for n, linha in enumerate(linhas, start=2):
        item = converter_linha(linha, mapa, dict(CAMPOS_PPG, sigla=('texto', None)),
                               c, f'ppgs linha {n}')
        if item is None:
            continue
        sigla = item.pop('sigla', None)
        if not sigla or not item:
            continue
        por_ies.setdefault(id_da_sigla(sigla), []).append(item)
    print(f'  PPGs: {sum(len(v) for v in por_ies.values())} em {len(por_ies)} IES')
    return por_ies


def main():
    # O texto de --forcar vem do Coletor ("reprocessa o que ja foi coletado") e
    # aqui o sentido e outro. Como o parser nasce dentro do Coletor, a correcao
    # possivel e avisar antes de ele imprimir a ajuda.
    if any(a in ('-h', '--help') for a in sys.argv[1:]):
        print('\n  ATENCAO: neste importador --forcar significa GRAVAR. '
              'Sem ele, so dry-run.\n')

    c = Coletor(
        'importar_diagnostico',
        'Carga do diagnostico por IES a partir de planilha/CSV',
        extra_args=[
            ('--arquivo', {'required': True,
                           'help': 'planilha/CSV com uma linha por IES'}),
            ('--ppgs', {'help': 'planilha/CSV com uma linha por PPG (coluna `sigla` liga a IES)'}),
            ('--aba', {'help': 'aba do .xlsx (default: a primeira)'}),
            ('--separador', {'help': 'separador do CSV (default: detecta ; ou ,)'}),
            ('--sobrescrever-manuais', {'action': 'store_true',
                                        'help': 'grava por cima do que foi digitado no formulario'}),
            ('--estrito', {'action': 'store_true',
                           'help': 'aborta se houver coluna fora da lista branca'}),
        ])

    # Coletor grava por padrao e usa --forcar para "reprocessar". Aqui a
    # inversao e proposital: diagnostico e peca que vai para a CAPES, entao o
    # padrao e mostrar, e gravar exige o operador pedir.
    c.dry = not c.args.forcar
    if c.args.dry_run:
        c.dry = True

    cabecalho, linhas = ler_tabela(c.args.arquivo, c.args.aba, c.args.separador)
    if not linhas:
        c.erro('arquivo sem linhas de dados')
        return c.encerrar()

    mapa = mapear_colunas(cabecalho, CAMPOS, c, c.args.estrito)
    if c.args.estrito and c.erros:
        return c.encerrar()
    if 'sigla' not in mapa.values():
        c.erro('falta a coluna `sigla` — e ela que da o id do documento.')
        return c.encerrar()

    ppgs_por_ies = carregar_ppgs(c, c.args.ppgs, c.args.aba, c.args.separador) if c.args.ppgs else {}

    # `papel` nao se declara: deriva de quem a rede diz ser a coordenadora.
    # Duas IES se dizendo coordenadoras e um erro que so aparece na submissao.
    cfg = contexto.config_rede(c.rede)
    coordenadora = sigla_canonica(cfg.get('ies_coordenadora') or '')
    if coordenadora:
        print(f'  coordenadora da rede: {coordenadora}')
    else:
        c.aviso('a rede nao declara ies_coordenadora — `papel` so entra se vier na planilha')

    print(f'  {len(linhas)} linha(s) · {len(mapa)} coluna(s) mapeada(s) · '
          f'destino {contexto.caminho("diagnostico", c.rede)}')
    print(f'  modo: {"DRY-RUN (use --forcar para gravar)" if c.dry else "GRAVANDO"}\n')

    vistas = {}
    for n, linha in enumerate(linhas, start=2):
        doc = converter_linha(linha, mapa, CAMPOS, c, f'linha {n}')
        if doc is None:
            continue

        sigla = sigla_canonica(doc.pop('sigla', ''))
        did = id_da_sigla(sigla)
        if not did:
            c.erro(f'linha {n}: sigla vazia ou sem letra/numero')
            continue
        if did in vistas:
            c.erro(f'linha {n}: sigla {sigla} repetida (ja veio na linha {vistas[did]}) — '
                   'a segunda apagaria a primeira')
            continue
        vistas[did] = n
        c.lidos += 1

        doc['sigla'] = sigla
        if coordenadora:
            doc['papel'] = 'coordenadora' if sigla == coordenadora else 'associada'
        if did in ppgs_por_ies:
            doc['ppgs'] = ppgs_por_ies[did]

        ref = c.col('diagnostico').document(did)
        snap = ref.get()
        atual = (snap.to_dict() or {}) if snap.exists else {}

        # O contrato com o callable: campos_manuais[] sao intocaveis.
        manuais = set(atual.get('campos_manuais') or []) if not c.args.sobrescrever_manuais else set()
        geridos = [k for k in doc if k not in manuais]
        protegidos = sorted(set(doc) & manuais)

        escreveu = c.gravar(ref, doc, campos_geridos=geridos, atual=atual)
        marca = 'criar   ' if not snap.exists else ('atualizar' if escreveu else 'sem mudanca')
        print(f'  {marca:<11} {did:<16} {len(geridos):>2} campo(s)'
              f'{"  · protegidos: " + ", ".join(protegidos) if protegidos else ""}')

    sobraram = set(ppgs_por_ies) - set(vistas)
    if sobraram:
        c.aviso(f'PPGs de IES que nao estao na planilha principal: {", ".join(sorted(sobraram))}')

    if c.dry:
        print('\n  nada gravado. Confira acima e rode de novo com --forcar.')
    return c.encerrar()


if __name__ == '__main__':
    sys.exit(main())
