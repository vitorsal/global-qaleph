"""onda2_29_sincronizar_ppg_rede

Onda 2.9 — **F-25** (Alta): `ppg_rede` é a base da equidade ponderada
(Edital 12.1.11; Anexo II 3.2.1) e o destino de 13 FKs compostas criadas em
`36a2d1b2c3e4`, mas foi semeada **uma única vez** a partir de `tema_ppg` e
nunca mais sincronizada. Todo PPG cadastrado depois do seed fica fora do
catálogo — e, com as FKs em vigor, passa a ser rejeitado na escrita.

A sincronização vai para um trigger `AFTER INSERT OR UPDATE ON tema_ppg`, e não
para o hook de aplicação `on_ppg_write`, porque `tema_ppg` também é escrita por
coletores e por migrations: no banco, nenhum caminho de escrita escapa.

O backfill imediato repete o `DISTINCT ON` do seed original, de modo que PPGs
cadastrados desde então entrem no catálogo nesta janela.

Revision ID: t1o2p3q4r5s6
Revises: s0n1o2p3q4r5
Create Date: 2026-11-25 12:20:00.000000
"""

from collections.abc import Sequence

from alembic import op


revision: str = "t1o2p3q4r5s6"
down_revision: str | Sequence[str] | None = "s0n1o2p3q4r5"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        """
        CREATE OR REPLACE FUNCTION fn_sincronizar_ppg_rede()
        RETURNS TRIGGER
        LANGUAGE plpgsql
        AS $$
        BEGIN
            IF NEW.codigo_ppg IS NULL OR btrim(NEW.codigo_ppg) = '' THEN
                RETURN NEW;
            END IF;

            INSERT INTO ppg_rede (rede_id, codigo_ppg, ies, nome_ppg, nota_capes)
            VALUES (NEW.rede_id, btrim(NEW.codigo_ppg), NEW.ies, NEW.nome_ppg, NEW.nota)
            ON CONFLICT (rede_id, codigo_ppg) DO UPDATE
            SET ies = COALESCE(EXCLUDED.ies, ppg_rede.ies),
                nome_ppg = COALESCE(EXCLUDED.nome_ppg, ppg_rede.nome_ppg),
                nota_capes = COALESCE(EXCLUDED.nota_capes, ppg_rede.nota_capes);

            RETURN NEW;
        END;
        $$;

        COMMENT ON FUNCTION fn_sincronizar_ppg_rede() IS
            'F-25: mantém ppg_rede (equidade ponderada e 13 FKs compostas) em sincronia com '
            'tema_ppg. COALESCE preserva o que já estava no catálogo quando tema_ppg traz nulo.';

        DROP TRIGGER IF EXISTS trg_sincronizar_ppg_rede ON tema_ppg;
        CREATE TRIGGER trg_sincronizar_ppg_rede
            AFTER INSERT OR UPDATE OF rede_id, codigo_ppg, ies, nome_ppg, nota ON tema_ppg
            FOR EACH ROW EXECUTE FUNCTION fn_sincronizar_ppg_rede();
        """
    )

    # Backfill: PPGs cadastrados depois do seed de `36a2d1b2c3e4`.
    op.execute(
        """
        INSERT INTO ppg_rede (rede_id, codigo_ppg, ies, nome_ppg, nota_capes)
        SELECT DISTINCT ON (rede_id, btrim(codigo_ppg))
            rede_id, btrim(codigo_ppg), ies, nome_ppg, nota
        FROM tema_ppg
        WHERE codigo_ppg IS NOT NULL AND btrim(codigo_ppg) <> ''
        ORDER BY rede_id, btrim(codigo_ppg), atualizado_em DESC NULLS LAST
        ON CONFLICT (rede_id, codigo_ppg) DO UPDATE
        SET ies = COALESCE(EXCLUDED.ies, ppg_rede.ies),
            nome_ppg = COALESCE(EXCLUDED.nome_ppg, ppg_rede.nome_ppg),
            nota_capes = COALESCE(EXCLUDED.nota_capes, ppg_rede.nota_capes);
        """
    )


def downgrade() -> None:
    op.execute(
        """
        DROP TRIGGER IF EXISTS trg_sincronizar_ppg_rede ON tema_ppg;
        DROP FUNCTION IF EXISTS fn_sincronizar_ppg_rede();
        """
    )
