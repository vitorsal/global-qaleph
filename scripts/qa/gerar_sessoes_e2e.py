#!/usr/bin/env python3
"""
gerar_sessoes_e2e.py — Gera as sessões autenticadas usadas nos testes E2E (E2E_SESSOES).

Faz login administrativo (`/api/auth/login-admin`) e, para cada papel, troca o perfil com
`/api/auth/dev-simular-papel`, gravando um JSON no formato que `tests/e2e/fumaca_telas_novas.spec.ts`
espera:

    { "<papel>": { "cgt_session": "...", "cgt_csrf": "...", "usuario": {...} }, ... }

O mesmo cookie serve para o ZAP autenticado e o Lighthouse das telas internas (`--cookie`).

Requisitos: stack de pé em BASE_URL (padrão http://localhost:80), ambiente que não seja de
produção (simulação de papel ativa) e ADMIN_USER/ADMIN_PASSWORD no ambiente ou no `.env`.
Usa só a biblioteca padrão: roda direto no WSL com `python3`.

Uso:
    python3 scripts/qa/gerar_sessoes_e2e.py                      # todos os papéis, rede gaia
    python3 scripts/qa/gerar_sessoes_e2e.py --rede demo --papeis comite_gestor beneficiario
    python3 scripts/qa/gerar_sessoes_e2e.py --cookie comite_gestor   # imprime o header Cookie

    E2E_SESSOES=.auth/sessoes_e2e.json npx playwright test -c config/playwright.config.ts --project=chromium

O arquivo contém tokens de sessão válidos (JWT_EXPIRATION_HOURS, 168 h por padrão): fica em
`.auth/`, ignorado pelo git, com permissão 600. Gere de novo quando expirar ou ao trocar de rede.
"""

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path


RAIZ = Path(__file__).resolve().parent.parent.parent
SAIDA_PADRAO = RAIZ / ".auth" / "sessoes_e2e.json"

# Mesma lista de app/schemas/membros.py (PAPEIS_VALIDOS).
PAPEIS = [
    "comite_administrativo",
    "comite_gestor",
    "coord_tema",
    "representante_programa",
    "responsavel_plano_acao",
    "beneficiario",
]


def ler_env_arquivo(caminho: Path) -> dict[str, str]:
    """Lê pares CHAVE=valor de um .env simples (sem expansão de variáveis)."""
    valores: dict[str, str] = {}
    if not caminho.exists():
        return valores
    for linha in caminho.read_text(encoding="utf-8").splitlines():
        linha = linha.strip()
        if not linha or linha.startswith("#") or "=" not in linha:
            continue
        chave, valor = linha.split("=", 1)
        valores[chave.strip()] = valor.strip().strip('"').strip("'")
    return valores


def config(chave: str, env_arquivo: dict[str, str], padrao: str = "") -> str:
    return os.environ.get(chave) or env_arquivo.get(chave) or padrao


def requisitar(
    base: str, metodo: str, caminho: str, corpo: dict | None = None, sessao: str | None = None
) -> dict:
    """Faz a requisição e devolve o JSON; encerra o script com a mensagem do backend se falhar."""
    dados = json.dumps(corpo).encode("utf-8") if corpo is not None else None
    req = urllib.request.Request(f"{base}{caminho}", data=dados, method=metodo)
    req.add_header("Accept", "application/json")
    if dados is not None:
        req.add_header("Content-Type", "application/json")
    if sessao:
        req.add_header("Cookie", f"cgt_session={sessao}")
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        try:
            detalhe = json.loads(exc.read().decode("utf-8")).get("detail")
        except (ValueError, AttributeError):
            detalhe = exc.reason
        sys.exit(f"Erro {exc.code} em {metodo} {caminho}: {detalhe}")
    except urllib.error.URLError as exc:
        sys.exit(f"Não foi possível acessar {base} ({exc.reason}). A stack está de pé?")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--rede", default=os.environ.get("E2E_REDE", "gaia"))
    parser.add_argument("--papeis", nargs="+", default=PAPEIS, choices=PAPEIS, metavar="PAPEL")
    parser.add_argument("--saida", type=Path, default=SAIDA_PADRAO)
    parser.add_argument(
        "--cookie",
        metavar="PAPEL",
        help="Não gera nada: imprime o header Cookie do papel a partir do arquivo já gerado "
        "(para ZAP e Lighthouse --extra-headers).",
    )
    args = parser.parse_args()

    if args.cookie:
        if not args.saida.exists():
            sys.exit(f"{args.saida} não existe: rode o script sem --cookie primeiro.")
        sessoes = json.loads(args.saida.read_text(encoding="utf-8"))
        s = sessoes.get(args.cookie) or sys.exit(f"Papel '{args.cookie}' ausente em {args.saida}.")
        partes = [f"cgt_session={s['cgt_session']}"]
        if s.get("cgt_csrf"):
            partes.append(f"cgt_csrf={s['cgt_csrf']}")
        print("; ".join(partes))
        return

    env_arquivo = ler_env_arquivo(RAIZ / ".env")
    base = config("BASE_URL", env_arquivo, "http://localhost:80").rstrip("/")
    usuario = config("ADMIN_USER", env_arquivo)
    senha = config("ADMIN_PASSWORD", env_arquivo)
    if not usuario or not senha:
        sys.exit("Defina ADMIN_USER e ADMIN_PASSWORD (ambiente ou .env).")

    login = requisitar(
        base,
        "POST",
        "/api/auth/login-admin",
        {"usuario": usuario, "senha": senha, "rede": args.rede},
    )
    token_admin = login["token"]
    print(f"Login administrativo ok em {base} (rede {args.rede}).")

    sessoes: dict[str, dict] = {}
    for papel in args.papeis:
        resp = requisitar(
            base,
            "POST",
            "/api/auth/dev-simular-papel",
            {"papel": papel, "rede": args.rede},
            sessao=token_admin,
        )
        csrf = requisitar(base, "GET", "/api/auth/csrf-token").get("csrf_token")
        sessoes[papel] = {
            "cgt_session": resp["token"],
            "cgt_csrf": csrf,
            "usuario": resp["usuario"],
        }
        print(f"  {papel}: ok")

    args.saida.parent.mkdir(parents=True, exist_ok=True)
    args.saida.write_text(json.dumps(sessoes, ensure_ascii=False, indent=2), encoding="utf-8")
    args.saida.chmod(0o600)

    try:
        caminho = args.saida.resolve().relative_to(RAIZ)
    except ValueError:
        caminho = args.saida
    print(f"\n{len(sessoes)} sessões gravadas em {caminho}. Para usar:")
    print(
        f"  E2E_SESSOES={caminho} E2E_REDE={args.rede} npx playwright test -c config/playwright.config.ts --project=chromium"
    )


if __name__ == "__main__":
    main()
