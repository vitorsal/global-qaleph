# -*- coding: utf-8 -*-
"""
adaptadores.py — coleções lógicas dos coletores → tabelas relacionais.

Os coletores falam a interface de "coleção de documentos" (stream/get/set,
documentos como dict). Cada adaptador aqui traduz uma dessas coleções para a
sua tabela: na leitura monta o dict com os nomes de campo que o coletor
espera; na gravação leva cada campo conhecido para a coluna equivalente.
Campos sem coluna são descartados de propósito (não há mais armazenamento
genérico em JSONB).
"""

from __future__ import annotations

import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import TYPE_CHECKING, Any

from sqlalchemy import text


if TYPE_CHECKING:
    from collections.abc import Callable, Iterator

    from sqlalchemy.orm import Session


Linha = tuple[str, dict[str, Any]]


def _iso(v: Any) -> Any:
    return v.isoformat() if isinstance(v, date | datetime) else v


def _plano(v: Any) -> Any:
    """Valor de coluna → valor JSON-amigável para o dict do coletor."""
    if isinstance(v, Decimal):
        return float(v)
    if isinstance(v, uuid.UUID):
        return str(v)
    return _iso(v)


def _converter(col, valor: Any) -> Any:
    from app.routers.colecoes_relacionais import _converter_para_coluna

    return _converter_para_coluna(col, valor)


class Adaptador:
    """Interface mínima: ler (todas as linhas da rede), obter, gravar."""

    somente_leitura = False

    def ler(self, s: Session, rede: str) -> Iterator[Linha]:
        raise NotImplementedError

    def obter(self, s: Session, rede: str, doc_id: str) -> dict | None:
        for i, d in self.ler(s, rede):
            if i == doc_id:
                return d
        return None

    def gravar(self, s: Session, rede: str, doc_id: str, dados: dict) -> None:
        raise RuntimeError("Coleção somente leitura para coletores.")


class AdaptadorORM(Adaptador):
    """
    Adaptador genérico sobre um model SQLAlchemy.

    - chave: coluna que identifica o documento (o `doc.id` do coletor);
    - campos: {campo_do_coletor: coluna}; usado na leitura e na gravação;
    - extras_leitura: campos calculados só na leitura ({campo: fn(linha)});
    - por_rede: filtra por rede_id (False para tabelas globais);
    - criar: se `set` em documento inexistente cria a linha.
    """

    def __init__(
        self,
        modelo,
        chave: str,
        campos: dict[str, str],
        *,
        extras_leitura: dict[str, Callable[[Any], Any]] | None = None,
        por_rede: bool = True,
        criar: bool = False,
        somente_leitura: bool = False,
        filtro: Callable[[Any], Any] | None = None,
    ):
        self.modelo = modelo
        self.chave = chave
        self.campos = campos
        self.extras_leitura = extras_leitura or {}
        self.por_rede = por_rede
        self.criar = criar
        self.somente_leitura = somente_leitura
        self.filtro = filtro

    def _query(self, s: Session, rede: str):
        q = s.query(self.modelo)
        if self.por_rede:
            q = q.filter(self.modelo.rede_id == rede)
        if self.filtro is not None:
            q = q.filter(self.filtro(self.modelo))
        return q

    def _id(self, linha) -> str:
        v = getattr(linha, self.chave, None)
        return str(v if v not in (None, "") else getattr(linha, "id", ""))

    def _dict(self, linha) -> dict[str, Any]:
        d = {campo: _plano(getattr(linha, coluna)) for campo, coluna in self.campos.items()}
        for campo, fn in self.extras_leitura.items():
            d[campo] = fn(linha)
        return d

    def ler(self, s: Session, rede: str) -> Iterator[Linha]:
        for linha in self._query(s, rede).all():
            yield self._id(linha), self._dict(linha)

    def _buscar(self, s: Session, rede: str, doc_id: str):
        col = getattr(self.modelo, self.chave)
        linha = self._query(s, rede).filter(col == doc_id).first()
        if linha is None and self.chave != "id" and hasattr(self.modelo, "id"):
            try:
                linha = self._query(s, rede).filter(self.modelo.id == uuid.UUID(doc_id)).first()
            except (ValueError, AttributeError):
                linha = None
        return linha

    def obter(self, s: Session, rede: str, doc_id: str) -> dict | None:
        linha = self._buscar(s, rede, doc_id)
        return self._dict(linha) if linha is not None else None

    def gravar(self, s: Session, rede: str, doc_id: str, dados: dict) -> None:
        if self.somente_leitura:
            raise RuntimeError(f"{self.modelo.__tablename__} é somente leitura para coletores.")
        linha = self._buscar(s, rede, doc_id)
        if linha is None:
            if not self.criar:
                return
            linha = self.modelo()
            if self.por_rede:
                linha.rede_id = rede
            setattr(linha, self.chave, doc_id)
            s.add(linha)
        colunas = {c.name: c for c in self.modelo.__table__.columns}
        for campo, valor in dados.items():
            coluna = self.campos.get(campo)
            if not coluna or coluna not in colunas or coluna == self.chave:
                continue
            setattr(linha, coluna, _converter(colunas[coluna], valor))


# ─────────────────────────────────────────────────────────────────────────
# Adaptadores específicos (formato do dict difere muito da tabela)
# ─────────────────────────────────────────────────────────────────────────


class AdaptadorSQL(Adaptador):
    """Leitura por SQL fixo; `montar(row)` devolve (id, dict)."""

    somente_leitura = True

    def __init__(self, sql: str, montar: Callable[[Any], Linha]):
        self.sql = sql
        self.montar = montar

    def ler(self, s: Session, rede: str) -> Iterator[Linha]:
        for row in s.execute(text(self.sql), {"r": rede}).fetchall():
            yield self.montar(row)


class AdaptadorProducao(AdaptadorSQL):
    """producoes_intelectuais no formato do export de produção (coletores D6)."""

    somente_leitura = False

    def __init__(self):
        super().__init__(
            "SELECT id, instituicao_id, tema_id, titulo, ano, doi, veiculo, issn_isbn, subtipo, "
            "is_veiculo_internacional, paises_coautores, coautores_estrangeiros, "
            "possui_credito_capes FROM producoes_intelectuais WHERE rede_id = :r ORDER BY id",
            self._montar,
        )

    @staticmethod
    def _montar(r) -> Linha:
        paises = list(r[10] or [])
        coaut = bool(paises) or bool((r[11] or "").strip())
        return str(r[0]), {
            "ies": r[1],
            "tema": r[2],
            "titulo": r[3],
            "ano": str(r[4]) if r[4] else None,
            "doi": r[5],
            "veiculo": r[6],
            "fonte": r[6],
            "periodico": r[6],
            "issn": r[7],
            "tipo": (r[8] or "artigo").lower(),
            "status": "validado",
            "veiculo_internacional": bool(r[9]),
            "paises_coautores": paises,
            "coautoria": "internacional" if coaut else "nacional",
            "coautoria_internacional": coaut,
            "cita_capes": bool(r[12]),
        }

    def gravar(self, s: Session, rede: str, doc_id: str, dados: dict) -> None:
        gravar_producao(s, rede, doc_id, dados)


def gravar_producao(s: Session, rede: str, doc_id: str, dados: dict) -> None:
    """Mapeia campos de enriquecimento (OpenAlex/Crossref) para colunas da produção."""
    try:
        pid = uuid.UUID(str(doc_id))
    except ValueError:
        return
    sets: dict[str, Any] = {}
    if dados.get("titulo"):
        sets["titulo"] = str(dados["titulo"])[:1000]
    if dados.get("doi"):
        sets["doi"] = str(dados["doi"])
    veic = dados.get("veiculo") or dados.get("fonte") or dados.get("periodico")
    if veic:
        sets["veiculo"] = str(veic)
    if dados.get("issn"):
        sets["issn_isbn"] = str(dados["issn"])
    ano = str(dados.get("ano") or "")[:4]
    if ano.isdigit():
        sets["ano"] = int(ano)
    if dados.get("tipo"):
        sets["subtipo"] = str(dados["tipo"])
    if isinstance(dados.get("paises_coautores"), list):
        sets["paises_coautores"] = [str(x) for x in dados["paises_coautores"] if x]
    if not sets:
        return
    atribs = ", ".join(f"{k} = :{k}" for k in sets)
    s.execute(
        text(
            f"UPDATE producoes_intelectuais SET {atribs}, atualizado_em = NOW() "  # noqa: S608
            "WHERE rede_id = :r AND id = :id"
        ),
        {**sets, "r": rede, "id": pid},
    )


def _linha_diagnostico(r) -> Linha:
    return r[0], {
        "sigla": r[0],
        "nome": r[1] or r[0],
        "papel": r[2],
        "base": list(r[3] or []),
        "atual": list(r[4] or []),
        "ordem": r[5],
    }


def _linha_orcamento(r) -> Linha:
    return r[0], {
        "exercicio": r[1],
        "fonte": r[2],
        "fonte_nome": r[3],
        "nivel": r[4],
        "rubrica": r[5],
        "tema": r[6],
        "ies": r[7],
        "aprovado": _plano(r[8]),
        "executado": _plano(r[9]),
        "solicitado": _plano(r[10]),
    }


class AdaptadorPainel(Adaptador):
    somente_leitura = True

    def ler(self, s: Session, rede: str) -> Iterator[Linha]:
        row = s.execute(
            text(
                "SELECT nome, periodo_inicio, periodo_fim FROM redes WHERE id = :r"
            ),
            {"r": rede},
        ).fetchone()
        if row:
            ordem = [
                r[0]
                for r in s.execute(
                    text("SELECT ies FROM diagnostico_ies WHERE rede_id = :r ORDER BY ies"),
                    {"r": rede},
                ).fetchall()
            ]
            yield (
                "config",
                {
                    "rede_nome": row[0],
                    "periodo_inicio": _iso(row[1]),
                    "periodo_fim": _iso(row[2]),
                    "ordemInst": ordem,
                },
            )


class AdaptadorCurriculo(Adaptador):
    """Disciplinas, cursos, eventos e acolhimento num só fluxo, marcados por `registro`."""

    somente_leitura = True

    def ler(self, s: Session, rede: str) -> Iterator[Linha]:
        p = {"r": rede}
        for r in s.execute(
            text(
                "SELECT id, instituicao_id, ppg_id, nome, idioma, matriculados, ano_letivo, semestre "
                "FROM disciplinas_ioc WHERE rede_id = :r"
            ),
            p,
        ).fetchall():
            yield (
                str(r[0]),
                {
                    "registro": "disciplina",
                    "ies": r[1],
                    "ppg": r[2],
                    "nome": r[3],
                    "idioma": r[4],
                    "discentes_matriculados": r[5] or 0,
                    "periodo": f"{r[6]}/{r[7]}" if r[6] and r[7] else (str(r[6]) if r[6] else ""),
                },
            )
        for r in s.execute(
            text(
                "SELECT id, instituicao_id, nome, tipo, data_inicio FROM iniciativas_ioc "
                "WHERE rede_id = :r"
            ),
            p,
        ).fetchall():
            yield (
                str(r[0]),
                {
                    "registro": "curso",
                    "ies": r[1],
                    "nome": r[2],
                    "tipo": r[3],
                    "data_inicio": _iso(r[4]),
                    "status": "ativo",
                },
            )
        for r in s.execute(
            text(
                "SELECT id, instituicao_id, titulo, tipo_evento, data_realizacao, publico_estimado, "
                "publico_internacional FROM eventos_iah WHERE rede_id = :r"
            ),
            p,
        ).fetchall():
            yield (
                str(r[0]),
                {
                    "registro": "evento",
                    "ies": r[1],
                    "titulo": r[2],
                    "tipo": r[3],
                    "data_inicio": _iso(r[4]),
                    "publico_estimado": r[5],
                    "publico_internacional": r[6],
                },
            )
        for r in s.execute(
            text("SELECT id, ies, titulo, tipo FROM acolhimento_iah WHERE rede_id = :r"), p
        ).fetchall():
            yield str(r[0]), {"registro": "acolhimento", "ies": r[1], "titulo": r[2], "tipo": r[3]}


class AdaptadorMobilidade(Adaptador):
    """Bolsas e missões no formato do antigo registro de mobilidade."""

    somente_leitura = True

    def ler(self, s: Session, rede: str) -> Iterator[Linha]:
        p = {"r": rede}
        for r in s.execute(
            text(
                "SELECT id, ano, beneficiario_id, modalidade, tipo_fluxo, duracao_dias, "
                "valor_total_concessao, categoria_beneficiario, instituicao_id FROM bolsas_mobilidade "
                "WHERE rede_id = :r"
            ),
            p,
        ).fetchall():
            yield (
                str(r[0]),
                {
                    "tipo": "bolsa",
                    "ano": r[1],
                    "beneficiario_id": r[2],
                    "modalidade": r[3],
                    "sentido": (r[4] or "").lower(),
                    "dias": r[5],
                    "valor_total": _plano(r[6]),
                    "vinculo": r[7],
                    "ies": r[8],
                },
            )
        for r in s.execute(
            text(
                "SELECT id, ano, membro_comite_id, tipo_missao, tipo_fluxo, duracao_dias, "
                "valor_total, categoria_membro, instituicao_id FROM missoes_trabalho WHERE rede_id = :r"
            ),
            p,
        ).fetchall():
            yield (
                str(r[0]),
                {
                    "tipo": "missao",
                    "ano": r[1],
                    "beneficiario_id": _plano(r[2]),
                    "tipo_missao": r[3],
                    "sentido": (r[4] or "").lower(),
                    "dias": r[5],
                    "valor_total": _plano(r[6]),
                    "vinculo": r[7],
                    "ies": r[8],
                },
            )


class AdaptadorCambio(Adaptador):
    """cambio_cotacoes; documento '<AAAA-MM-DD>_<MOEDA>'."""

    def ler(self, s: Session, rede: str) -> Iterator[Linha]:
        from app.models.plataforma import CambioCotacao

        for c in s.query(CambioCotacao).all():
            yield (
                f"{c.data.isoformat()}_{c.moeda}",
                {
                    "data": c.data.isoformat(),
                    "moeda": c.moeda,
                    "compra": _plano(c.compra),
                    "venda": _plano(c.venda),
                    "fonte": c.fonte,
                },
            )

    def gravar(self, s: Session, rede: str, doc_id: str, dados: dict) -> None:
        from app.models.plataforma import CambioCotacao

        dia, _, moeda = doc_id.partition("_")
        s.merge(
            CambioCotacao(
                data=date.fromisoformat(str(dados.get("data") or dia)[:10]),
                moeda=str(dados.get("moeda") or moeda),
                compra=dados.get("compra"),
                venda=dados.get("venda"),
                fonte=dados.get("fonte"),
            )
        )


class AdaptadorComparativo(Adaptador):
    """comparativo_producao_bases; o documento único traz `ies: {sigla: {...}}`."""

    def ler(self, s: Session, rede: str) -> Iterator[Linha]:
        return iter(())

    def gravar(self, s: Session, rede: str, doc_id: str, dados: dict) -> None:
        from app.models.plataforma import ComparativoProducaoBases

        for sigla, info in (dados.get("ies") or {}).items():
            sc = info.get("scopus") or {}
            oa = info.get("openalex") or {}
            s.merge(
                ComparativoProducaoBases(
                    rede_id=rede,
                    ies=sigla,
                    nome=info.get("nome"),
                    papel=info.get("papel"),
                    openalex_id=info.get("openalex_id"),
                    ror=info.get("ror"),
                    scopus_total=sc.get("total"),
                    scopus_coautoria_int=sc.get("coautoria_int"),
                    scopus_pct_coautoria=sc.get("pct_coautoria"),
                    scopus_nota_d6=sc.get("nota_d6"),
                    openalex_total=oa.get("total"),
                    openalex_coautoria_int=oa.get("coautoria_int"),
                    openalex_pct_coautoria=oa.get("pct_coautoria"),
                    openalex_nota_d6=oa.get("nota_d6"),
                    openalex_por_ano=oa.get("por_ano"),
                    periodo=dados.get("periodo"),
                    atualizado_em=datetime.now(),
                )
            )


class AdaptadorColetores(Adaptador):
    """coletor_execucoes; um documento por coletor (e '_execucao' para o ciclo)."""

    def ler(self, s: Session, rede: str) -> Iterator[Linha]:
        from app.models.plataforma import ColetorExecucao

        for c in s.query(ColetorExecucao).filter(ColetorExecucao.rede_id == rede).all():
            yield (
                c.nome,
                {
                    "nome": c.nome,
                    "descricao": c.descricao,
                    "ultima_execucao": _iso(c.ultima_execucao),
                    "ok": c.ok,
                },
            )

    def gravar(self, s: Session, rede: str, doc_id: str, dados: dict) -> None:
        from app.models.plataforma import ColetorExecucao

        quando = dados.get("ultima_execucao") or dados.get("quando")
        falhas = dados.get("falhas") or []
        avisos = dados.get("avisos") or [
            f"{f.get('modulo')} [{f.get('rede')}]: {f.get('erro')}" for f in falhas
        ]
        ok = dados.get("ok")
        s.merge(
            ColetorExecucao(
                rede_id=rede or "__global__",
                nome=doc_id,
                descricao=dados.get("descricao"),
                ultima_execucao=datetime.fromisoformat(quando) if quando else datetime.now(),
                duracao_s=dados.get("duracao_s"),
                lidos=dados.get("lidos"),
                escritos=dados.get("escritos"),
                erros=dados.get("erros", len(falhas) if falhas else None),
                total=dados.get("total"),
                avisos=[str(a)[:1000] for a in avisos][:50],
                ok=ok if isinstance(ok, bool) else (not falhas),
            )
        )


class AdaptadorBaselineItem(Adaptador):
    """Mapeia a coleção lógica `dimensoes_baseline` sobre `dimensao_baseline_item` (DIM-02)."""

    SUBDIMENSAO_LEGADO = "BASELINE_LEGADO"
    ANO_BASELINE = 2024
    FONTE_PADRAO = "diagnostico.base"

    def __init__(self, modelo):
        self.modelo = modelo

    def _agrupar(self, itens) -> dict[str, dict[str, Any]]:
        por_ies: dict[str, list[int]] = {}
        for it in itens:
            if it.ies not in por_ies:
                por_ies[it.ies] = [0] * 7
            if 1 <= int(it.dimensao) <= 7 and it.valor is not None:
                por_ies[it.ies][int(it.dimensao) - 1] = int(round(float(it.valor)))
        return {
            ies: {
                "ies": ies,
                "label": ies,
                "vals": vals,
                "ordem": idx,
            }
            for idx, (ies, vals) in enumerate(sorted(por_ies.items()), start=1)
        }

    def ler(self, s: Session, rede: str) -> Iterator[Linha]:
        itens = (
            s.query(self.modelo)
            .filter(
                self.modelo.rede_id == rede,
                self.modelo.subdimensao_codigo == self.SUBDIMENSAO_LEGADO,
            )
            .order_by(self.modelo.ies, self.modelo.dimensao)
            .all()
        )
        yield from self._agrupar(itens).items()

    def obter(self, s: Session, rede: str, doc_id: str) -> dict | None:
        itens = (
            s.query(self.modelo)
            .filter(
                self.modelo.rede_id == rede,
                self.modelo.ies == doc_id,
                self.modelo.subdimensao_codigo == self.SUBDIMENSAO_LEGADO,
            )
            .order_by(self.modelo.dimensao)
            .all()
        )
        if not itens:
            return None
        return self._agrupar(itens).get(doc_id)

    def gravar(self, s: Session, rede: str, doc_id: str, dados: dict) -> None:
        vals = list(dados.get("vals") or [])
        if not vals:
            return
        ies = str(dados.get("ies") or doc_id)
        fonte = str(dados.get("fonte") or self.FONTE_PADRAO)[:64]
        existentes = {
            int(it.dimensao): it
            for it in s.query(self.modelo)
            .filter(
                self.modelo.rede_id == rede,
                self.modelo.ies == ies,
                self.modelo.subdimensao_codigo == self.SUBDIMENSAO_LEGADO,
            )
            .all()
        }
        for idx in range(7):
            dim = idx + 1
            if idx >= len(vals) or vals[idx] is None:
                continue
            valor = int(vals[idx])
            atual = existentes.get(dim)
            if atual:
                atual.valor = valor
                atual.fonte = fonte
            else:
                s.add(
                    self.modelo(
                        id=uuid.uuid4(),
                        rede_id=rede,
                        ies=ies,
                        dimensao=dim,
                        subdimensao_codigo=self.SUBDIMENSAO_LEGADO,
                        ano_referencia=self.ANO_BASELINE,
                        valor=valor,
                        fonte=fonte,
                    )
                )


def _registro() -> dict[str, Adaptador]:
    from app.models.cooperacao import AcordoCooperacao
    from app.models.governanca import AcaoComunicacao
    from app.models.impacto import ParceiroNaoAcademico
    from app.models.indicadores import DimensaoBaselineItem, DimensaoIndicador
    from app.models.onda0_entidades import BeneficiarioRede, ComunicacaoPpg
    from app.models.plataforma import ConfigColetaIes, FilaReceitasDominio, ReceitaScraping

    ror = {
        "ror_id": "ror_id",
        "ror_nome": "ror_nome",
        "ror_pais": "ror_pais",
        "ror_score": "ror_score",
    }

    return {
        # ── Fontes de cálculo e enriquecimento por rede ──────────────────
        "diagnostico": AdaptadorSQL(
            "SELECT ies, nome_completo, papel, base, atual, "
            "ROW_NUMBER() OVER (ORDER BY ies) - 1 FROM diagnostico_ies WHERE rede_id = :r",
            _linha_diagnostico,
        ),
        "producao_cientifica": AdaptadorProducao(),
        "orcamento": AdaptadorSQL(
            "SELECT id, exercicio, fonte, fonte_nome, nivel, rubrica, tema, ies, aprovado, "
            "executado, solicitado FROM orcamento WHERE rede_id = :r ORDER BY id",
            _linha_orcamento,
        ),
        "painel": AdaptadorPainel(),
        "curriculo_internacional": AdaptadorCurriculo(),
        "mobilidade": AdaptadorMobilidade(),
        "plano_acao_pei": AdaptadorSQL(
            "SELECT id, ies, status FROM plano_acao_pei WHERE rede_id = :r",
            lambda r: (str(r[0]), {"ies": r[1], "status": r[2]}),
        ),
        "beneficiarios": AdaptadorORM(
            BeneficiarioRede,
            "id",
            {
                "nome": "nome",
                "ies": "ies",
                "orcid_id": "orcid_id",
                "orcid_valido": "orcid_valido",
                "orcid_nome": "orcid_nome",
                "orcid_afiliacao_atual": "orcid_afiliacao_atual",
                "orcid_divergencias": "orcid_divergencias",
                "data_titulacao_doutorado": "data_titulacao_doutorado",
            },
        ),
        "comunicacao": AdaptadorORM(
            AcaoComunicacao,
            "id",
            {
                "link": "url_comprovacao",
                "titulo": "titulo_acao",
                "canal_nome": "canal",
                "data": "data_publicacao",
                "resumo": "resumo",
                "link_ok": "link_ok",
                "link_status": "link_status",
                "link_verificado_em": "link_verificado_em",
                "link_situacao": "link_situacao",
                "link_falhas_consecutivas": "link_falhas_consecutivas",
                "link_origem_status": "link_origem_status",
                "link_marcado_manualmente_em": "link_marcado_manualmente_em",
            },
        ),
        "convenios": AdaptadorORM(
            AcordoCooperacao,
            "id",
            {
                "instituicao": "nome_parceiro",
                "pais": "pais",
                "status": "status",
                "natureza_parceiro": "tipo_parceria",
                "setor_parceiro": "tipo_parceria",
                **ror,
            },
        ),
        "setor_nao_academico": AdaptadorORM(
            ParceiroNaoAcademico,
            "id",
            {
                "nome_organizacao": "nome_entidade",
                "pais": "pais",
                "situacao": "status",
                "tipo_parceiro": "tipo_entidade",
                "setor_parceiro": "tipo_entidade",
                **ror,
            },
        ),
        "comunicacao_ppgs": AdaptadorORM(
            ComunicacaoPpg,
            "codigo_sucupira",
            {
                "codigo_sucupira": "codigo_sucupira",
                "ppg": "ppg",
                "ies": "ies",
                "area": "area",
                "nota": "nota",
                "nota_ciclo": "nota_ciclo",
                "uf": "uf",
                "municipio": "municipio",
                "link": "link",
                "link_original": "link_original",
                "link_original_ok": "link_original_ok",
                "link_original_candidatos": "link_original_candidatos",
                "dominio": "dominio",
                "traduzido": "traduzido",
                "idiomas": "idiomas",
                "traducao_confianca": "traducao_confianca",
                "traducao_verificada_em": "traducao_verificada_em",
            },
            criar=True,
        ),
        "config_coleta": AdaptadorORM(
            ConfigColetaIes, "ies", {"ies": "ies", "dominio": "dominio"}, somente_leitura=True
        ),
        "dimensoes": AdaptadorORM(
            DimensaoIndicador,
            "chave",
            {
                "dim": "dim",
                "nome": "nome",
                "unidade": "unidade",
                "tipo": "tipo",
                "valor": "valor",
                "meta": "meta",
                "fonte_auto": "fonte_auto",
                "periodo_referencia": "periodo_referencia",
                "ano_referencia": "ano_referencia",
                "fase_projeto": "fase_projeto",
                "atualizado_por": "atualizado_por",
                "observacao": "observacao",
                "formula": "formula",
                "limitacao": "limitacao",
                "calculado_em": "calculado_em",
                "valor_mudou_em": "valor_mudou_em",
            },
            criar=True,
            filtro=lambda m: (m.dim.isnot(None)) & (m.nome.isnot(None)),
        ),
        "dimensoes_baseline": AdaptadorBaselineItem(DimensaoBaselineItem),
        "cambio": AdaptadorCambio(),
        "coletores": AdaptadorColetores(),
        "diagnosticos_comparativos": AdaptadorComparativo(),
        # ── Coleções globais (db_collection) ─────────────────────────────
        "receitas_scraping": AdaptadorORM(
            ReceitaScraping,
            "dominio",
            {
                c: c
                for c in (
                    "dominio",
                    "estrategia",
                    "padroes_ppg",
                    "catalogo_url",
                    "catalogo_regex_link",
                    "deteccao",
                    "rotas_idioma",
                    "seletor_link_idioma",
                    "observacao",
                    "validada_em",
                    "ppgs_atendidos",
                    "ativa",
                )
            },
            por_rede=False,
            criar=True,
        ),
        "plataforma_fila_receitas": AdaptadorORM(
            FilaReceitasDominio,
            "dominio",
            {
                "dominio": "dominio",
                "ppgs_aguardando": "ppgs_aguardando",
                "rede": "rede_id",
                "detectado_em": "detectado_em",
                "status": "status",
            },
            por_rede=False,
            criar=True,
        ),
    }


_CACHE: dict[str, Adaptador] | None = None


def adaptador(colecao: str) -> Adaptador:
    global _CACHE
    if _CACHE is None:
        _CACHE = _registro()
    a = _CACHE.get(colecao)
    if a is None:
        raise RuntimeError(
            f"Coleção '{colecao}' não tem tabela relacional mapeada em adaptadores.py."
        )
    return a


__all__ = ["adaptador", "gravar_producao", "Adaptador"]
