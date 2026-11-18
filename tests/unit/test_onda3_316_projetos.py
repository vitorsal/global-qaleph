# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.16 (GC-004):
Atualização da coleção `projetos` em CGT_CAMPOS com os 15 campos do Anexo X + vigência/AUXPE/arquivo.
"""

from __future__ import annotations

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


class TestOnda316Projetos(unittest.TestCase):
    def setUp(self):
        campos_txt = (ROOT / "public" / "assets" / "js" / "cadastro-campos.js").read_text(
            encoding="utf-8"
        )
        prefix = "window.CGT_CAMPOS = "
        idx = campos_txt.index(prefix) + len(prefix)
        data, _ = json.JSONDecoder().raw_decode(campos_txt, idx)
        self.campos = {c["nome"]: c for c in data["projetos"]["variantes"][""]}

    def test_15_campos_anexo_x_adicionados(self):
        esperados = (
            "coordenador_cpf",
            "coordenador_beneficiario_id",
            "data_titulacao_doutorado",
            "regime_vinculo",
            "ppg_vinculado",
            "declaracao_nacionalidade",
            "declaracao_militar",
            "declaracao_eleitoral",
            "declaracao_sem_impedimento_saida",
            "declaracao_sem_restricao_cadin",
            "declaracao_adimplente_capes",
            "vigencia_inicio",
            "vigencia_fim",
            "numero_auxpe",
            "arquivo_id",
        )
        for nome in esperados:
            self.assertIn(nome, self.campos)
        self.assertTrue(self.campos["coordenador_cpf"].get("obrigatorio"))
        self.assertEqual(self.campos["arquivo_id"]["tipo"], "arquivo")


if __name__ == "__main__":
    unittest.main()
