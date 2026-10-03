# -*- coding: utf-8 -*-
"""Padroniza as logos das IFES: apara margens, encaixa em caixa 2:1 e grava
PNG transparente de 480x240 (2x de 240x120) em public/assets/img/ies/."""
import os
from PIL import Image
from playwright.sync_api import sync_playwright

AQUI = os.path.dirname(os.path.abspath(__file__))
DESTINO = r'C:\Users\edima\OneDrive\Documentos\global-qaleph\public\assets\img\ies'
os.makedirs(DESTINO, exist_ok=True)
CAIXA = (480, 240)
MAX = (440, 200)

FONTES = {
    'ufg': r'C:\Users\edima\OneDrive\Documentos\global-qaleph\public\assets\img\UFG_preto_1.svg',
    'if-goiano': os.path.join(AQUI, 'ifgoiano-institucional.png'),
    'urca': os.path.join(AQUI, 'urca-footer.png'),
    'ufrrj': os.path.join(AQUI, 'ufrrj-2025.png'),
    'unifesp': os.path.join(AQUI, 'unifesp-quadrado.png'),
    'unisc': os.path.join(AQUI, 'unisc-comung.png'),
}


def rasterizar_svg(caminho, largura=1400):
    saida = os.path.join(AQUI, 'ufg-render.png')
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': largura + 40, 'height': 900})
        url = 'file:///' + caminho.replace(os.sep, '/')
        pg.set_content('<html><body style="margin:0;background:transparent"><img id="i" src="' + url + '" style="width:' + str(largura) + 'px;display:block"></body></html>')
        pg.wait_for_timeout(600)
        pg.locator('#i').screenshot(path=saida, omit_background=True)
        b.close()
    return saida


def aparar(im):
    im = im.convert('RGBA')
    px = im.load()
    w, h = im.size
    # Fundo branco vira transparente (logos salvas em JPG/PNG com fundo branco).
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a and r > 243 and g > 243 and b > 243:
                px[x, y] = (255, 255, 255, 0)
    caixa = im.getbbox()
    return im.crop(caixa) if caixa else im


def encaixar(im):
    im.thumbnail(MAX, Image.LANCZOS)
    tela = Image.new('RGBA', CAIXA, (0, 0, 0, 0))
    tela.paste(im, ((CAIXA[0] - im.size[0]) // 2, (CAIXA[1] - im.size[1]) // 2), im)
    return tela


for slug, fonte in FONTES.items():
    if fonte.lower().endswith('.svg'):
        fonte = rasterizar_svg(fonte)
    im = aparar(Image.open(fonte))
    saida = os.path.join(DESTINO, slug + '.png')
    encaixar(im).save(saida, 'PNG', optimize=True)
    print(slug, 'aparada', im.size, '->', saida, os.path.getsize(saida) // 1024, 'KB')
