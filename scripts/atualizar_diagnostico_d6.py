# -*- coding: utf-8 -*-
"""
atualizar_diagnostico_d6.py — Recalcula a nota da Dimensão 6 (Produção)
no Diagnóstico das IES da Rede GAIA com base nas publicações Scopus (2017 a 2024).

Fórmula:
  Taxa Veículo Int = Total em Veículo Internacional / Total de Artigos
  Taxa Coautoria Int = Total com Coautoria Internacional / Total de Artigos
  Nota D6 = min(100, round((Taxa Veículo Int * 40) + ((Taxa Coautoria Int / 0.50) * 60)))

Base: 2017 a 2024 (linha de base da proposta / histórico consolidado)
Atual: 2026 adiante (acompanhamento do edital durante a vigência; inicia igual à base com Delta = 0)
"""

from __future__ import annotations

import json

from sqlalchemy import text

from app.core.database import SessionLocal


def recalcular_d6(rede_id: str = "gaia"):
    session = SessionLocal()
    try:
        # 1. Obter dados agregados de producao_cientifica por IES entre 2017 e 2024
        query_prod = text("""
            SELECT
                dados->>'ies' as ies,
                COUNT(*) as total,
                COUNT(*) FILTER (WHERE (dados->>'coautoria_internacional')::boolean = true) as coautoria_int,
                COUNT(*) FILTER (WHERE (dados->>'veiculo_internacional')::boolean = true) as veiculo_int
            FROM colecoes_documentos
            WHERE rede_id = :r
              AND colecao = 'producao_cientifica'
              AND (dados->>'ano')::int BETWEEN 2017 AND 2024
            GROUP BY dados->>'ies'
            ORDER BY total DESC;
        """)
        linhas = session.execute(query_prod, {"r": rede_id}).fetchall()
        if not linhas:
            print(f"Nenhuma produção encontrada para a rede {rede_id} entre 2017 e 2024.")
            return

        print(f"\n{'=' * 75}")
        print(f"Recálculo da Dimensão 6 (Produção) — Rede: {rede_id.upper()}")
        print("Período Base: 2017 a 2024 | Período Atual: Acompanhamento 2026+")
        print(f"{'=' * 75}\n")

        notas_d6: dict[str, dict] = {}
        for r in linhas:
            ies = r.ies
            total = r.total
            coaut_int = r.coautoria_int
            veic_int = r.veiculo_int
            taxa_veic = veic_int / total if total > 0 else 0.0
            taxa_coaut = coaut_int / total if total > 0 else 0.0

            score_veic = taxa_veic * 40.0
            score_coaut = (taxa_coaut / 0.50) * 60.0
            total_score = score_veic + score_coaut
            nota_final = min(100, round(total_score))

            notas_d6[ies] = {
                "total": total,
                "coaut_int": coaut_int,
                "veic_int": veic_int,
                "taxa_veic": taxa_veic,
                "taxa_coaut": taxa_coaut,
                "score_veic": score_veic,
                "score_coaut": score_coaut,
                "total_score": total_score,
                "nota": nota_final,
            }

            print(
                f"  {ies:10} | Total: {total:5} | "
                f"Veíc Int: {veic_int:5} ({taxa_veic * 100:5.1f}% -> {score_veic:4.1f} pts) | "
                f"Coaut Int: {coaut_int:4} ({taxa_coaut * 100:5.1f}% -> {score_coaut:4.1f} pts) | "
                f"Soma: {total_score:5.1f} -> NOTA: {nota_final:3}"
            )

        # 2. Atualizar colecao 'diagnostico'
        query_diag = text("""
            SELECT doc_id, dados
            FROM colecoes_documentos
            WHERE rede_id = :r AND colecao = 'diagnostico'
        """)
        diags = session.execute(query_diag, {"r": rede_id}).fetchall()
        print(f"\nAtualizando {len(diags)} documentos na coleção 'diagnostico'...")

        for row in diags:
            doc_id = row.doc_id
            dados = dict(row.dados)
            sigla = dados.get("sigla") or doc_id
            if sigla not in notas_d6:
                continue

            nova_nota = notas_d6[sigla]["nota"]
            base = list(dados.get("base", []))
            atual = list(dados.get("atual", []))

            # Garantir tamanho 7
            while len(base) < 7:
                base.append(0)
            while len(atual) < 7:
                atual.append(0)

            nota_antiga_base = base[5]
            nota_antiga_atual = atual[5]

            base[5] = nova_nota
            # Atual inicia igual à base para o acompanhamento do edital a partir de 2026 (Delta = 0)
            atual[5] = nova_nota

            dados["base"] = base
            dados["atual"] = atual

            session.execute(
                text("""
                    UPDATE colecoes_documentos
                    SET dados = CAST(:dados AS jsonb), atualizado_em = NOW()
                    WHERE rede_id = :r AND colecao = 'diagnostico' AND doc_id = :id
                """),
                {"dados": json.dumps(dados), "r": rede_id, "id": doc_id},
            )
            print(
                f"  -> {sigla:10}: Base [{nota_antiga_base} -> {nova_nota}] | "
                f"Atual [{nota_antiga_atual} -> {nova_nota}] (Delta: 0)"
            )

        # 3. Atualizar colecao 'dimensoes_baseline'
        query_base = text("""
            SELECT doc_id, dados
            FROM colecoes_documentos
            WHERE rede_id = :r AND colecao = 'dimensoes_baseline'
        """)
        baselines = session.execute(query_base, {"r": rede_id}).fetchall()
        print(f"\nAtualizando {len(baselines)} documentos na coleção 'dimensoes_baseline'...")

        for row in baselines:
            doc_id = row.doc_id
            dados = dict(row.dados)
            sigla = dados.get("ies") or doc_id
            if sigla not in notas_d6:
                continue

            nova_nota = notas_d6[sigla]["nota"]
            vals = list(dados.get("vals", []))
            while len(vals) < 7:
                vals.append(0)

            nota_antiga_val = vals[5]
            vals[5] = nova_nota
            dados["vals"] = vals

            session.execute(
                text("""
                    UPDATE colecoes_documentos
                    SET dados = CAST(:dados AS jsonb), atualizado_em = NOW()
                    WHERE rede_id = :r AND colecao = 'dimensoes_baseline' AND doc_id = :id
                """),
                {"dados": json.dumps(dados), "r": rede_id, "id": doc_id},
            )
            print(f"  -> {sigla:10}: Baseline Radar [{nota_antiga_val} -> {nova_nota}]")

        session.commit()
        print("\n[OK] Diagnóstico e Baseline atualizados com sucesso no PostgreSQL.")

    except Exception as e:
        session.rollback()
        print(f"\n[ERRO] Falha ao atualizar: {e}")
        raise
    finally:
        session.close()


if __name__ == "__main__":
    recalcular_d6("gaia")
