# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.24 (ARQ-032):
Unificação do cache-busting (?v=<hash>) de todos os assets em public/.
"""

from __future__ import annotations

import re
import sys
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from unificar_cache_busting import calcular_hash_build, unificar_cache_busting  # noqa: E402


class TestOnda324CacheBusting(unittest.TestCase):
    def test_cache_busting_unificado_check(self):
        self.assertEqual(unificar_cache_busting(check=True), 0)

    def test_versao_unica_para_todos_assets_html(self):
        build_hash = calcular_hash_build()
        versoes = set()
        padrao = re.compile(r"/assets/(?:js|css)/[^\"'\s?]+\?v=([A-Za-z0-9_.-]+)")
        for html in (ROOT / "public").rglob("*.html"):
            for m in padrao.finditer(html.read_text(encoding="utf-8")):
                versoes.add(m.group(1))
        self.assertEqual(versoes, {build_hash})


if __name__ == "__main__":
    unittest.main()
