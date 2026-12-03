# -*- coding: utf-8 -*-
"""
url_segura.py — busca de URLs informadas por usuários sem alcançar a rede interna (SSRF).

Os coletores visitam links cadastrados por membros das redes (ex.: o `link` de uma ação de
comunicação). Sem checagem, `http://app:8000/...`, `http://10.0.0.5:8080/` ou
`http://169.254.169.254/` fariam o worker acessar serviços internos, e o resultado voltaria
ao usuário (situação do link, título e resumo copiados da página). Tarefa 61.

Regras, aplicadas à URL inicial e a cada salto de redirect:
- só `http`/`https`, nas portas 80/443 (ou sem porta explícita);
- o host precisa resolver só para IPs globais: loopback, privados (RFC 1918), link-local,
  CGNAT, reservados, multicast e não especificados são recusados, inclusive IPv4 mapeado
  em IPv6.

Limite conhecido: a resolução da checagem e a da conexão são separadas, então um DNS que
troque de resposta entre as duas (rebinding) ainda passaria.
"""

import ipaddress
import socket
from urllib.parse import urljoin, urlsplit


PORTAS_PERMITIDAS = {80, 443}
MAX_REDIRECTS = 5


class UrlBloqueada(ValueError):
    """URL fora da política (esquema, porta ou destino não público)."""


def _ip_publico(ip: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    if isinstance(ip, ipaddress.IPv6Address) and ip.ipv4_mapped is not None:
        ip = ip.ipv4_mapped
    return ip.is_global and not ip.is_multicast


def validar_url_publica(url: str) -> None:
    """Levanta `UrlBloqueada` se a URL não puder ser buscada pelo worker."""
    try:
        partes = urlsplit(url)
        porta = partes.port
    except ValueError as exc:
        raise UrlBloqueada("url invalida") from exc
    if partes.scheme not in ("http", "https"):
        raise UrlBloqueada("esquema nao permitido")
    host = partes.hostname
    if not host:
        raise UrlBloqueada("url sem host")
    if porta is not None and porta not in PORTAS_PERMITIDAS:
        raise UrlBloqueada("porta nao permitida")
    try:
        infos = socket.getaddrinfo(host, porta or (443 if partes.scheme == "https" else 80))
    except (socket.gaierror, UnicodeError) as exc:
        raise UrlBloqueada("host nao resolvido") from exc
    ips = {ipaddress.ip_address(str(info[4][0]).split("%", 1)[0]) for info in infos}
    if not ips or not all(_ip_publico(ip) for ip in ips):
        raise UrlBloqueada("destino nao publico")


def requisitar(sessao, metodo: str, url: str, **kwargs):
    """`sessao.request` seguindo redirects manualmente e validando cada destino.

    Aceita os mesmos kwargs de `requests` (exceto `allow_redirects`). Devolve a resposta
    final; as intermediárias são fechadas. Levanta `UrlBloqueada` se algum salto for
    recusado ou se houver mais de `MAX_REDIRECTS` redirects.
    """
    kwargs.pop("allow_redirects", None)
    atual = url
    for _ in range(MAX_REDIRECTS + 1):
        validar_url_publica(atual)
        resp = sessao.request(metodo, atual, allow_redirects=False, **kwargs)
        destino = resp.headers.get("Location") if resp.is_redirect else None
        if not destino:
            return resp
        resp.close()
        atual = urljoin(atual, destino)
        if resp.status_code == 303 and metodo.upper() != "HEAD":
            metodo = "GET"
    raise UrlBloqueada("redirects demais")
