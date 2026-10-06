# -*- coding: utf-8 -*-
"""
montar.py: junta os arquivos mapeados (um por dominio da proposta) no arquivo
unico que a pagina de carga le, `gaia-proposta.json`.

O que faz, nesta ordem:
  1. le todos os `mapeado/*.json` (envelope: gerado_de, colecoes[], duvidas[]);
  2. junta os documentos por colecao;
  3. da id deterministico a quem veio sem (prefixo `prop-` + chave natural),
     para que rodar a carga duas vezes atualize em vez de duplicar;
  4. renumera `ordem` em `convenios` (obrigatoria: sem ela o documento some
     da lista, ver SCHEMA.md) de 1 a N, por tema, IES e ordem original;
  5. valida: JSON, travessao em texto, siglas e nomes de tema canonicos,
     tipos basicos, ids repetidos;
  6. grava `gaia-proposta.json` com a chave natural de cada colecao, que a
     pagina usa para casar com o que ja existe na rede.

Uso:
    python montar.py <pasta_dos_mapeados> [saida.json]
"""
import glob
import hashlib
import json
import os
import re
import sys
import unicodedata
from datetime import datetime, timezone

SIGLAS = {'UFG', 'IF Goiano', 'URCA', 'UFRRJ', 'UNIFESP', 'UNISC'}
TEMAS = {
    'Biodiversidade e Sustentabilidade': 1,
    'Saúde Única': 2,
    'Equidade, Diversidade e Redução das Desigualdades': 3,
    'Ciência e Inovação para o Desenvolvimento Sustentável': 4,
}
ORDEM_IES = ['UFG', 'IF Goiano', 'URCA', 'UFRRJ', 'UNIFESP', 'UNISC']

# Chave natural por colecao: e por ela que a pagina casa o documento do
# arquivo com um que ja exista na rede. Vazia = o id e a propria chave
# (documento unico ou id calculado, como chaveOrcamento).
CHAVES = {
    'plano_acao': ['nome'],
    'temas': ['nome'],
    'diagnostico': ['sigla'],
    'governanca_ies': ['ies', 'ano'],
    'plano_acao_pei': ['ies'],
    # Chave por (IES, tipo), e nao por descricao: a UNISC ofereceu o MESMO
    # texto como contrapartida de "treinamento e capacitacao" (p. 216) e de
    # "acolhimento de visitantes" (p. 217). Sao duas contrapartidas de tipos
    # diferentes, e por descricao elas colidiriam num documento so.
    'contrapartidas': ['ies', 'tipo'],
    'faps': ['ies', 'fap'],
    'documentos': ['ies', 'arquivo', 'tipo'],
    'convenios': ['ies', 'tema', 'instituicao'],
    'setor_nao_academico': ['ies', 'tema', 'nome_organizacao'],
    'orcamento': [],
    # `duracao_meses` entrou na chave em 10/2026: o ajuste de 2027 tem, no
    # mesmo tema, modalidade e destino, cotas de 4, 6, 7 e 9 meses. Sem a
    # duracao elas colidiriam num documento so' (atualizar.py).
    'bolsas_cotas': ['ano', 'modalidade', 'destino', 'duracao_meses', 'alocacao_instancia', 'tema', 'ies'],
    'riscos': ['titulo', 'descricao'],
    'governanca': [],
    'diagnostico_swot': [],
    'painel': [],
    'publico': [],
}
DOCUMENTO_UNICO = {'governanca', 'diagnostico_swot', 'painel', 'publico'}
# `governanca` e lida pela tela como "o primeiro documento da colecao"
# (tabela.js, renderTexto): se ja houver um, a carga grava NELE, seja qual for o id.
ID_FLEXIVEL = {'governanca'}
ID_FIXO = {'governanca': 'rede', 'diagnostico_swot': 'rede', 'painel': 'config', 'publico': 'resumo'}
SOMENTE_ADMIN = {'temas'}


def id_da_chave(v):
    """Mesma regra de form-cadastro.js (idDaChave) e de diagnostico.ts (idDaSigla)."""
    s = unicodedata.normalize('NFD', str(v or ''))
    s = ''.join(ch for ch in s if unicodedata.category(ch) != 'Mn')
    s = re.sub(r'[^A-Z0-9]+', '-', s.upper().strip()).strip('-')
    return s[:60]
OBSERVACAO = {
    'temas': 'A regra do Firestore so deixa o admin do portal gravar aqui; a carga tenta e o relatorio diz se passou.',
    'painel': 'Merge: so acrescenta rede_nome; a vigencia definida pelo Comite Administrativo fica como esta.',
    'diagnostico': 'Merge por sigla: a IES coordenadora ja existe (criada com a rede) e e atualizada, nao substituida.',
    'convenios': 'Parcerias estrategicas da proposta. `ordem` renumerada de 1 a N.',
    'publico': 'A vitrine da abertura em /gaia, de leitura PUBLICA. Exige a regra `match /publico` '
               'publicada no Firestore; antes dela, a gravacao e recusada.',
}


def slug(s, n=60):
    s = unicodedata.normalize('NFD', str(s or '')).encode('ascii', 'ignore').decode()
    s = re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
    return s[:n]


def id_deterministico(colecao, dados):
    campos = CHAVES.get(colecao) or []
    partes = [str(dados.get(c, '')) for c in campos]
    base = '|'.join(partes) if any(partes) else json.dumps(dados, sort_keys=True, ensure_ascii=False)
    h = hashlib.sha1(base.encode('utf-8')).hexdigest()[:8]
    legivel = slug('-'.join(p for p in partes if p), 48) or colecao
    return f'prop-{legivel}-{h}'


RUBRICAS = ['missoes_trabalho', 'acoes_institucionais', 'manutencao_projetos', 'bolsas']
# Cor de cada instituicao, por posicao em `diagnostico.ordem`. A MESMA paleta
# de `public/redes/painel/painel-visuais.js`: a abertura publica e o painel
# tem de pintar a UFG da mesma cor, senao a legenda de um nao vale no outro.
PALETA = ['#2E7D32', '#5DCAA5', '#F0997B', '#85B7EB', '#EF9F27', '#AFA9EC',
          '#5E35B1', '#00ACC1', '#F4511E', '#43A047']


_SITES = None


def site_da_ies(sigla):
    """O portal oficial, do catalogo /assets/dados/instituicoes.json (campo `site`)."""
    global _SITES
    if _SITES is None:
        _SITES = catalogo('instituicoes.json', 'instituicoes', 'sigla', 'site')
    return _SITES.get(str(sigla or '').strip().upper()) or None


def logo_da_ies(sigla):
    """`/assets/img/ies/<slug>.png` se existir no repositorio, senao None."""
    s = slug(sigla, 40)
    if not s:
        return None
    caminho = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'assets', 'img', 'ies', s + '.png')
    return f'/assets/img/ies/{s}.png' if os.path.isfile(caminho) else None


# Palavras que ficam em minuscula no meio de um nome proprio em portugues.
MINUSCULAS_NOME = {'a', 'ao', 'aos', 'as', 'com', 'da', 'das', 'de', 'do', 'dos', 'e', 'em',
                   'na', 'nas', 'no', 'nos', 'o', 'os', 'ou', 'para', 'pela', 'pelas', 'pelo',
                   'pelos', 'por', 'sem', 'sob', 'sobre'}
# Grafias que a extracao do PDF trouxe sem acento.
ACENTOS_NOME = {'Saude': 'Saúde'}


def nome_de_programa(nome):
    """O nome do PPG como a abertura publica mostra: o Anexo I traz metade dos
    54 em MAIUSCULAS (como a Sucupira) e metade em caixa de titulo, e a lista
    de um tema alternava as duas. Nome todo em maiusculas vira caixa de
    titulo (particulas em minuscula; sigla entre parenteses fica como esta);
    nome que ja vem em caixa mista fica como esta. Corrige tambem os acentos
    que a extracao perdeu ("Saude Coletiva"). So' a vitrine publica usa esta
    grafia: o diagnostico e o plano de acao guardam o nome como veio."""
    s = re.sub(r'\s+', ' ', str(nome or '')).strip()
    letras = [c for c in s if c.isalpha()]
    if letras and all(c.isupper() for c in letras):
        saida = []
        for i, palavra in enumerate(s.split(' ')):
            if palavra.startswith('('):
                saida.append(palavra)
                continue
            minuscula = palavra.lower()
            if i > 0 and minuscula in MINUSCULAS_NOME:
                saida.append(minuscula)
            else:
                saida.append('-'.join(p[:1].upper() + p[1:] for p in minuscula.split('-')))
        s = ' '.join(saida)
    for errado, certo in ACENTOS_NOME.items():
        s = re.sub(r'\b' + errado + r'\b', certo, s)
    return s


def resumo_publico(por_colecao):
    """
    O documento `publico/resumo`: o que a rede mostra a quem ainda nao entrou.

    E' a vitrine da abertura em /{rede}. As subcolecoes da rede exigem vinculo
    para serem lidas, e a abertura e' publica por decisao do cliente (a mesma
    coisa que a pagina pos-ufg.com/gaia ja publica). Entao o que ela precisa
    vai pre-agregado num documento so', numa colecao com leitura publica
    (`firestore.rules`, match /publico). Nada aqui e' dado pessoal: sao os
    totais da proposta aprovada, as instituicoes e os PPGs com nota.

    Um documento so' porque a pagina e' publica e anonima: cada leitura e'
    cobrada, e uma pagina de abertura que fizesse 150 leituras por visita
    custaria mais que o resto do sistema.
    """
    orc = [d['dados'] for d in por_colecao.get('orcamento', [])]
    diag = [d['dados'] for d in por_colecao.get('diagnostico', [])]
    temas = [d['dados'] for d in por_colecao.get('plano_acao', [])]
    painel = [d['dados'] for d in por_colecao.get('painel', [])]
    cfg = painel[0] if painel else {}

    anos = sorted({int(x['exercicio']) for x in orc if x.get('exercicio')})

    def soma(f):
        return round(sum(float(x.get('aprovado') or 0) for x in orc if f(x)), 2)

    def linha(rubrica, f):
        valores = [soma(lambda x, a=a: f(x) and int(x.get('exercicio') or 0) == a) for a in anos]
        return {'rubrica': rubrica, 'valores': valores, 'total': round(sum(valores), 2)}

    # Instituicoes, na ordem do diagnostico, com cor, UF e PPGs por nota.
    diag.sort(key=lambda d: (float(d.get('ordem') or 99), str(d.get('sigla') or '')))
    ies = []
    ppgs = []
    for i, d in enumerate(diag):
        notas = {}
        for p in d.get('ppgs') or []:
            n = p.get('nota')
            if n in (None, ''):
                n = p.get('conceito_quadrienal')
            if n in (None, ''):
                continue
            notas[str(n)] = notas.get(str(n), 0) + 1
            ppgs.append({'ppg': nome_de_programa(p.get('ppg') or p.get('nome')), 'ies': d.get('sigla'),
                         'nota': str(n), 'temas': p.get('temas') or []})
        ies.append({
            'sigla': d.get('sigla'), 'nome': d.get('nome_completo'), 'papel': d.get('papel'),
            'uf': d.get('uf'), 'municipio': d.get('municipio'), 'ordem': i + 1,
            'ppgs': len(d.get('ppgs') or []), 'notas': notas, 'cor': PALETA[i % len(PALETA)],
            # A logo da instituicao, se o repositorio a tiver em
            # public/assets/img/ies/<sigla>.png: a legenda do mapa a mostra.
            'logo': logo_da_ies(d.get('sigla')),
            'site': site_da_ies(d.get('sigla')),
        })

    # Comite Gestor: as linhas de escopo `ies`, por instituicao e rubrica.
    comite = []
    for inst in ies:
        s = inst['sigla']
        rubricas = [linha(r, lambda x, r=r, s=s: x.get('escopo') == 'ies' and x.get('ies') == s
                          and x.get('rubrica') == r) for r in RUBRICAS]
        rubricas = [r for r in rubricas if r['total'] > 0]
        tot = linha('Total', lambda x, s=s: x.get('escopo') == 'ies' and x.get('ies') == s)
        if tot['total'] > 0:
            comite.append({'ies': s, 'papel': inst['papel'], 'rubricas': rubricas + [tot]})

    # Temas: as linhas de escopo `tema`, com o que o plano de acao diz deles.
    temas.sort(key=lambda t: float(t.get('numero') or 99))
    saida_temas = []
    for t in temas:
        nome = t.get('nome')
        rubricas = [linha(r, lambda x, r=r, n=nome: x.get('escopo') == 'tema' and x.get('nome') == n
                          and x.get('rubrica') == r) for r in RUBRICAS]
        rubricas = [r for r in rubricas if r['total'] > 0]
        tot = linha('Total', lambda x, n=nome: x.get('escopo') == 'tema' and x.get('nome') == n)
        saida_temas.append({
            'tema': nome, 'numero': t.get('numero'), 'coordenador': t.get('coordenador'),
            'ies_participantes': t.get('ies_participantes') or [],
            'ods': t.get('ods') or [], 'politicas': t.get('politicas') or [],
            'acoes': len(t.get('planos') or []), 'indicadores': len(t.get('indicadores') or []),
            'rubricas': rubricas + [tot],
        })

    por_rubrica = [{'rubrica': r, 'total': soma(lambda x, r=r: x.get('rubrica') == r)} for r in RUBRICAS]
    total_geral = soma(lambda x: True)
    return {
        'versao': 2,
        'fonte': 'proposta aprovada, marco/2026 (carga-proposta)',
        'hero_logos': cfg.get('hero_logos') or [],
        'cor_primaria': PALETA[0],
        'anos': anos,
        'ies': ies,
        'ppgs': ppgs,
        'comite': {'instituicoes': comite,
                   'total': soma(lambda x: x.get('escopo') == 'ies')},
        'temas': saida_temas,
        'resumo': {'rubricas': [r for r in por_rubrica if r['total'] > 0],
                   'total_temas': soma(lambda x: x.get('escopo') == 'tema'),
                   'total': total_geral},
        'analises': analises_publicas(por_colecao, saida_temas, ppgs, por_rubrica, total_geral),
    }


# Rotulos de apresentacao dos valores de lista fechada que os graficos da
# abertura mostram. Sao os mesmos das telas (convenios.js, cadastro-campos.js);
# vao no documento publico para a abertura nao carregar catalogo nenhum.
ROTULO = {
    'regiao': {
        'africa': 'África', 'america_norte': 'América do Norte',
        'america_latina_caribe': 'América Latina e Caribe', 'asia': 'Ásia',
        'europa': 'Europa', 'oceania': 'Oceania', 'brics': 'BRICS',
    },
    'tipo_convenio': {
        'cotutela': 'Cotutela', 'mobilidade_docente': 'Mobilidade docente',
        'mobilidade_discente': 'Mobilidade discente', 'acordo_cooperacao': 'Acordo de cooperação',
        'convenio_estagio': 'Convênio de estágio', 'projeto_conjunto': 'Projeto conjunto', 'outro': 'Outro',
    },
    'modalidade': {
        'doutorado_sanduiche': 'Doutorado sanduíche', 'prof_visitante_brasil': 'Professor visitante no Brasil',
        'prof_visitante_senior': 'Professor visitante sênior', 'prof_visitante_junior': 'Professor visitante júnior',
        'pos_doutorado': 'Pós-doutorado', 'jovem_talento': 'Jovem talento', 'capacitacao': 'Capacitação',
    },
    'destino': {'exterior': 'No exterior', 'brasil': 'No Brasil'},
    'tipo_parceiro': {
        'empresa': 'Empresas', 'governo': 'Governo', 'orgao_publico': 'Órgãos públicos',
        'sociedade_civil': 'Sociedade civil', 'polo_desenvolvimento': 'Polos de desenvolvimento',
        'instituicao_cultural': 'Instituições culturais', 'organismo_internacional': 'Organismos internacionais',
    },
    'contrapartida': {
        'temas_internacionais_letivas': 'Temas internacionais em disciplinas',
        'paginas_ppg_outros_idiomas': 'Páginas dos PPGs em outros idiomas',
        'treinamento_capacitacao': 'Treinamento e capacitação',
        'acolhimento_visitantes': 'Acolhimento de visitantes',
        'compartilhamento_capacitacao_linguistica': 'Capacitação linguística compartilhada',
    },
    'rubrica': {
        'missoes_trabalho': 'Missões de trabalho', 'acoes_institucionais': 'Ações institucionais',
        'manutencao_projetos': 'Manutenção de projetos', 'bolsas': 'Bolsas',
    },
}


def catalogo(nome, chave, k, v):
    """Um catalogo de /assets/dados (ods.json, politicas.json) como dicionario."""
    base = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'assets', 'dados')
    try:
        j = json.load(open(os.path.join(base, nome), encoding='utf-8'))
    except Exception:
        return {}
    saida = {}
    for x in j.get(chave) or []:
        key = x.get(k)
        if isinstance(key, str):
            key = key.strip().upper()
        saida[key] = x.get(v)
    return saida


def grupo_bolsas(docs, chave, nome):
    """Cotas e valor por modalidade e por destino, de um recorte das bolsas."""
    mod, dest = {}, {}
    cotas, valor = 0.0, 0.0
    for b in docs:
        q = float(b.get('quantidade') or 0)
        v = float(b.get('valor_total') or 0)
        cotas += q
        valor += v
        m = mod.setdefault(b.get('modalidade') or 'outra', {'cotas': 0.0, 'valor': 0.0})
        m['cotas'] += q
        m['valor'] += v
        d = dest.setdefault(b.get('destino') or 'outro', 0.0)
        dest[b.get('destino') or 'outro'] = d + q
    return {
        'chave': chave, 'nome': nome, 'cotas': int(cotas), 'valor': round(valor, 2),
        'modalidades': sorted([{'chave': k, 'nome': ROTULO['modalidade'].get(k, k),
                                'cotas': int(m['cotas']), 'valor': round(m['valor'], 2)}
                               for k, m in mod.items()], key=lambda x: (-x['cotas'], x['nome'])),
        'destinos': sorted([{'chave': k, 'nome': ROTULO['destino'].get(k, k), 'cotas': int(q)}
                            for k, q in dest.items()], key=lambda x: -x['cotas']),
    }


def analises_publicas(por_colecao, temas_saida, ppgs, por_rubrica, total_geral):
    """
    Os tres paineis explicativos da abertura ("A Rede em numeros"), ja'
    contados aqui para a pagina publica nao ler colecao nenhuma:
      - ODS: em quantos dos temas cada objetivo aparece;
      - politicas publicas do Anexo IV: idem;
      - bolsas: cotas e valor por modalidade, com um recorte por tema e um
        pelo Comite Gestor, para o filtro da pagina.
    Tudo agregado, nada pessoal. Os nomes vem dos catalogos de /assets/dados.
    """
    def docs(c):
        return [d['dados'] for d in por_colecao.get(c, [])]
    planos = docs('plano_acao')
    bolsas = docs('bolsas_cotas')
    nomes_ods = catalogo('ods.json', 'ods', 'num', 'nome')
    nomes_pol = catalogo('politicas.json', 'politicas', 'sigla', 'nome')

    ods_cnt, pol_cnt = {}, {}
    for t in planos:
        for o in {int(x) for x in (t.get('ods') or []) if str(x).strip().isdigit()}:
            ods_cnt[o] = ods_cnt.get(o, 0) + 1
        for sg in {str(x).strip().upper() for x in (t.get('politicas') or []) if x}:
            pol_cnt[sg] = pol_cnt.get(sg, 0) + 1
    ods_itens = sorted([{'num': k, 'nome': nomes_ods.get(k) or f'ODS {k}', 'temas': n} for k, n in ods_cnt.items()],
                       key=lambda x: (-x['temas'], x['num']))
    pol_itens = sorted([{'sigla': k, 'nome': nomes_pol.get(k) or k, 'temas': n} for k, n in pol_cnt.items()],
                       key=lambda x: (-x['temas'], x['sigla']))
    ausentes = sorted(set(range(1, 18)) - set(ods_cnt))

    grupos = [grupo_bolsas(bolsas, 'rede', 'Toda a Rede'),
              grupo_bolsas([b for b in bolsas if b.get('alocacao_instancia') == 'comite_gestor'],
                           'comite_gestor', 'Comitê Gestor')]
    for t in temas_saida:
        nome = t['tema']
        grupos.append(grupo_bolsas([b for b in bolsas if b.get('alocacao_instancia') == 'tema' and b.get('tema') == nome],
                                   f"tema-{t.get('numero')}", nome))

    return {
        'ods': {'temas': len(planos), 'itens': ods_itens,
                'ausentes': [{'num': k, 'nome': nomes_ods.get(k) or f'ODS {k}'} for k in ausentes]},
        'politicas': {'temas': len(planos), 'total': len(pol_itens), 'itens': pol_itens},
        # `anos` das cotas a parte dos exercicios do orcamento: as bolsas
        # comecam em 2027 na plataforma da CAPES, e o custeio do Comite
        # Gestor em 2026; a abertura escreve o periodo certo em cada painel.
        'bolsas': {'grupos': grupos, 'anos': sorted({int(b['ano']) for b in bolsas if b.get('ano')})},
    }


def andar(v, caminho, problemas, colecao):
    """Valida recursivamente: travessao, siglas, temas, tipos."""
    if isinstance(v, str):
        if '—' in v:
            problemas.append(f'travessao em {caminho}')
        ultimo = caminho.rsplit('.', 1)[-1]
        # `instituicao_dados.sigla` e' a sigla da instituicao ESTRANGEIRA
        # (UAM, KSU, ULISBOA): nao tem por que estar na lista das IES da Rede.
        # Sem esta ressalva a validacao reprovava 105 parcerias legitimas.
        # E `analises.politicas[].sigla` e' a sigla de uma POLITICA do Anexo IV
        # (PNPG, ENCTI), nao de uma IES.
        de_fora = '.instituicao_dados.' in caminho or '.instituicoes[' in caminho or '.analises.' in caminho
        if ultimo in ('ies', 'sigla', 'ies_origem', 'ies_beneficiaria') \
                and v and v not in SIGLAS and not de_fora:
            problemas.append(f'sigla fora do canonico em {caminho}: {v!r}')
        if ultimo == 'tema' and v and v not in TEMAS:
            problemas.append(f'tema fora do canonico em {caminho}: {v!r}')
        if colecao == 'plano_acao' and ultimo == 'nome' and caminho.count('.') == 1 and v not in TEMAS:
            problemas.append(f'plano_acao.nome fora do canonico: {v!r}')
    elif isinstance(v, dict):
        for k, x in v.items():
            andar(x, f'{caminho}.{k}', problemas, colecao)
    elif isinstance(v, list):
        for i, x in enumerate(v):
            andar(x, f'{caminho}[{i}]', problemas, colecao)


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    pasta = sys.argv[1]
    saida = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), 'gaia-proposta.json')

    por_colecao = {}
    so_ao_criar = {}
    duvidas = []
    origem = []
    # `_*.json` e' rascunho ou copia de seguranca deixada pelo trabalho de
    # extracao; entrar na montagem significaria carregar o tema duas vezes.
    arquivos = [a for a in sorted(glob.glob(os.path.join(pasta, '*.json')))
                if not os.path.basename(a).startswith('_')]
    for arq in arquivos:
        with open(arq, encoding='utf-8') as f:
            env = json.load(f)
        origem.append(os.path.basename(arq))
        for d in env.get('duvidas') or []:
            duvidas.append(f'[{os.path.basename(arq)}] {d}')
        for c in env.get('colecoes') or []:
            nome = c['colecao']
            if c.get('campos_so_ao_criar'):
                so_ao_criar.setdefault(nome, [])
                for campo in c['campos_so_ao_criar']:
                    if campo not in so_ao_criar[nome]:
                        so_ao_criar[nome].append(campo)
            lst = por_colecao.setdefault(nome, [])
            for d in c.get('docs') or []:
                lst.append({'id': d.get('id'), 'merge': bool(d.get('merge')), 'dados': d.get('dados') or {},
                            '_fonte': os.path.basename(arq), '_somente_admin': bool(c.get('somente_admin'))})

    # A vitrine publica sai do que ja' foi montado: nasce depois de tudo.
    por_colecao['publico'] = [{'id': 'resumo', 'merge': True, 'dados': resumo_publico(por_colecao),
                               '_fonte': 'montar.py', '_somente_admin': False}]

    problemas = []
    colecoes_saida = []
    total = 0
    for nome, docs in por_colecao.items():
        # ordem em convenios: por tema, IES e ordem original.
        if nome == 'convenios':
            docs.sort(key=lambda d: (
                TEMAS.get(d['dados'].get('tema'), 9),
                ORDEM_IES.index(d['dados']['ies']) if d['dados'].get('ies') in ORDEM_IES else 9,
                float(d['dados'].get('ordem') or 0),
            ))
            for i, d in enumerate(docs, start=1):
                d['dados']['ordem'] = i
        vistos = set()
        for d in docs:
            # Ids que o sistema calcula de um campo: a carga segue a mesma regra,
            # senao a IES entra duas vezes (uma do callable, outra da carga).
            if nome == 'diagnostico' and d['dados'].get('sigla'):
                d['id'] = id_da_chave(d['dados']['sigla'])
            elif nome == 'governanca_ies' and d['dados'].get('ies') and d['dados'].get('ano'):
                d['id'] = f"{id_da_chave(d['dados']['ies'])}-{int(d['dados']['ano'])}"
            elif nome in ID_FIXO and not d['id']:
                d['id'] = ID_FIXO[nome]
            if not d['id']:
                d['id'] = id_deterministico(nome, d['dados'])
            if d['id'] in vistos:
                problemas.append(f'id repetido em {nome}: {d["id"]}')
            vistos.add(d['id'])
            andar(d['dados'], nome, problemas, nome)
        colecoes_saida.append({
            'colecao': nome,
            'chave': CHAVES.get(nome, []),
            'documento_unico': nome in DOCUMENTO_UNICO,
            'id_flexivel': nome in ID_FLEXIVEL,
            'somente_admin': nome in SOMENTE_ADMIN or any(d['_somente_admin'] for d in docs),
            # Campos que o SISTEMA calcula: entram quando o documento nasce e
            # ficam de fora quando ele e' atualizado, senao uma segunda carga
            # zeraria a execucao real ja lancada.
            'campos_so_ao_criar': so_ao_criar.get(nome, []),
            'observacao': OBSERVACAO.get(nome, ''),
            'docs': [{'id': d['id'], 'merge': d['merge'], 'dados': d['dados']} for d in docs],
        })
        total += len(docs)

    # Ordem de carga sugerida pelo SCHEMA: plano_acao, diagnostico, orcamento, depois o resto.
    prioridade = ['diagnostico', 'plano_acao', 'temas', 'orcamento', 'bolsas_cotas', 'painel', 'governanca',
                  'diagnostico_swot', 'governanca_ies', 'plano_acao_pei', 'contrapartidas', 'faps', 'documentos',
                  'convenios', 'setor_nao_academico', 'riscos', 'publico']
    colecoes_saida.sort(key=lambda c: prioridade.index(c['colecao']) if c['colecao'] in prioridade else 99)

    pacote = {
        'rede': 'gaia',
        'versao': 'proposta_aprovada_2026-03',
        'gerado_em': datetime.now(timezone.utc).astimezone().isoformat(timespec='seconds'),
        'fontes': origem,
        'colecoes': colecoes_saida,
        'duvidas': duvidas,
    }
    with open(saida, 'w', encoding='utf-8') as f:
        json.dump(pacote, f, ensure_ascii=False, indent=1)

    print(f'{saida}: {len(colecoes_saida)} colecoes, {total} documentos')
    for c in colecoes_saida:
        print(f'  {c["colecao"]:22s} {len(c["docs"]):4d}')
    print(f'duvidas registradas: {len(duvidas)}')
    if problemas:
        print(f'PROBLEMAS ({len(problemas)}):')
        for p in problemas[:80]:
            print('  -', p)
        if len(problemas) > 80:
            print(f'  ... e mais {len(problemas) - 80}')
        sys.exit(1)
    print('validacao: ok')


if __name__ == '__main__':
    main()
