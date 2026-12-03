# -*- coding: utf-8 -*-
"""
html_tags.py — leitura de tags de HTML de terceiros sem regex.

Os coletores liam `<meta>`, JSON-LD, `<a>` e `<link hreflang>` com padrões como
`<meta[^>]+property=...[^>]+content=`, que têm trechos sobrepostos e ficam quadráticos numa
tag longa sem `>` (ReDoS, SonarCloud python:S8786, tarefa 63). Aqui o HTML passa uma vez
pelo `html.parser` da stdlib, que é linear no tamanho da entrada e tolera HTML malformado.
"""

from html.parser import HTMLParser


class _Coletor(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.metas: list[dict[str, str]] = []
        self.links: list[dict[str, str]] = []
        self.anchors: list[tuple[str, str]] = []
        self.jsonld: list[str] = []
        self._a_href: str | None = None
        self._a_texto: list[str] = []
        self._em_jsonld = False
        self._jsonld_buf: list[str] = []

    @staticmethod
    def _attrs(attrs: list[tuple[str, str | None]]) -> dict[str, str]:
        return {k.lower(): (v or "") for k, v in attrs}

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        a = self._attrs(attrs)
        if tag == "meta":
            self.metas.append(a)
        elif tag == "link":
            self.links.append(a)
        elif tag == "a" and a.get("href"):
            self._fechar_a()
            self._a_href = a["href"]
            self._a_texto = []
        elif tag == "script" and "application/ld+json" in a.get("type", "").lower():
            self._em_jsonld = True
            self._jsonld_buf = []

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        # <meta .../> e <link .../> não têm fechamento.
        if tag in ("meta", "link"):
            self.handle_starttag(tag, attrs)

    def handle_endtag(self, tag: str) -> None:
        if tag == "a":
            self._fechar_a()
        elif tag == "script" and self._em_jsonld:
            self.jsonld.append("".join(self._jsonld_buf))
            self._em_jsonld = False

    def handle_data(self, data: str) -> None:
        if self._em_jsonld:
            self._jsonld_buf.append(data)
        elif self._a_href is not None:
            self._a_texto.append(data)

    def _fechar_a(self) -> None:
        if self._a_href is not None:
            self.anchors.append((self._a_href, " ".join("".join(self._a_texto).split())))
        self._a_href = None
        self._a_texto = []

    def close(self) -> None:
        super().close()
        self._fechar_a()


def analisar(html: str | None) -> _Coletor:
    """Percorre o HTML uma vez e devolve metas, links, âncoras e blocos JSON-LD."""
    p = _Coletor()
    try:
        p.feed(html or "")
        p.close()
    except Exception:  # noqa: BLE001 — HTML de terceiro: fica com o que deu para ler
        pass
    return p


def meta(doc: _Coletor, nome: str) -> str:
    """Conteúdo de `<meta property=nome>` ou `<meta name=nome>` (o primeiro não vazio)."""
    alvo = nome.lower()
    for m in doc.metas:
        if (m.get("property", "").lower() == alvo or m.get("name", "").lower() == alvo) and m.get(
            "content", ""
        ).strip():
            return m["content"].strip()
    return ""
