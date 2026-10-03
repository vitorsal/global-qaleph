# -*- coding: utf-8 -*-
"""
servir.py: sobe um servidor local para a pagina de carga da proposta.

Por que um script e nao `python -m http.server`: no Windows o modulo
`mimetypes` le o registro, e em algumas maquinas `.js` vem como text/plain.
Um ES module servido como text/plain e recusado pelo navegador, e a pagina
abre em branco sem dizer por que. Aqui o tipo e fixado antes de servir.

A raiz servida e a raiz do REPOSITORIO, porque a pagina importa a configuracao
publica do Firebase de /public/assets/js/firebase-config.js, a mesma que o
site usa. Nada aqui e publicado: `automacao/` fica fora do Hosting.

O endereco e `localhost`, e NAO `127.0.0.1`. Sao o mesmo computador e dois
dominios diferentes para o Firebase Auth: a lista de dominios autorizados do
projeto ja vem com `localhost`, e nao com `127.0.0.1`. Pelo endereco numerico o
login morre em `auth/unauthorized-domain` antes de abrir a janela do Google.

Uso (na raiz do repositorio ou em qualquer pasta):
    python automacao/carga-proposta/servir.py
Abre http://localhost:8787/automacao/carga-proposta/ no navegador.
"""
import functools
import http.server
import mimetypes
import os
import webbrowser

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORTA = 8787

mimetypes.add_type('text/javascript', '.js')
mimetypes.add_type('application/json', '.json')
mimetypes.add_type('text/html; charset=utf-8', '.html')


class SemCache(http.server.SimpleHTTPRequestHandler):
    """O JSON da carga muda entre uma rodada e outra; cache aqui so atrapalha."""

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, fmt, *args):
        # Silencia o log de cada arquivo; o que importa aparece na pagina.
        pass


if __name__ == '__main__':
    handler = functools.partial(SemCache, directory=RAIZ)
    # Escuta no endereco numerico (e para onde `localhost` resolve) e anuncia o
    # nome: quem abre pelo numero nao consegue entrar com o Google.
    servidor = http.server.ThreadingHTTPServer(('127.0.0.1', PORTA), handler)
    url = f'http://localhost:{PORTA}/automacao/carga-proposta/'
    print(f'Servindo {RAIZ}')
    print(f'Abra: {url}')
    print('Ctrl+C para parar.')
    try:
        webbrowser.open(url)
    except Exception:
        pass
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        pass
