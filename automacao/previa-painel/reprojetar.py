# -*- coding: utf-8 -*-
"""Reprojeta rasters equirretangulares (Natural Earth, Blue Marble) para a
MESMA projecao do mapa da abertura (Mercator, centro [-52,-15], escala 750,
viewBox 700x580), em 2x (1400x1160), e grava JPEG para o repositorio.

Uso: python reprojetar.py <entrada.(tif|png|jpg)> <saida.jpg> [qualidade]
"""
import math
import sys

import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None

L, A = 700, 580
CENTRO = (-52.0, -15.0)
ESCALA = 750.0
FATOR = 2  # 2x para tela de alta densidade


def main():
    entrada, saida = sys.argv[1], sys.argv[2]
    qualidade = int(sys.argv[3]) if len(sys.argv) > 3 else 86
    im = Image.open(entrada).convert('RGB')
    W, H = im.size
    print('fonte', entrada, W, 'x', H)
    src = np.asarray(im)

    w, h = L * FATOR, A * FATOR
    rad = math.pi / 180.0
    y0 = math.log(math.tan(math.pi / 4 + CENTRO[1] * rad / 2))
    # Coordenada do viewBox (unidades) de cada pixel de saida
    xs = (np.arange(w) + 0.5) / FATOR
    ys = (np.arange(h) + 0.5) / FATOR
    lon = CENTRO[0] + (xs - L / 2) / (ESCALA * rad)
    # y = A/2 - escala*(ln(tan(pi/4+lat/2)) - y0)  =>  lat = 2*atan(exp((A/2 - y)/escala + y0)) - pi/2
    lat = (2 * np.arctan(np.exp((A / 2 - ys) / ESCALA + y0)) - math.pi / 2) / rad
    col = np.clip(((lon + 180.0) / 360.0 * W).astype(np.int64), 0, W - 1)
    row = np.clip(((90.0 - lat) / 180.0 * H).astype(np.int64), 0, H - 1)
    out = src[row[:, None], col[None, :]]
    Image.fromarray(out).save(saida, 'JPEG', quality=qualidade, optimize=True, progressive=True)
    import os
    print('saida', saida, w, 'x', h, os.path.getsize(saida) // 1024, 'KB',
          '| lon', round(float(lon[0]), 1), 'a', round(float(lon[-1]), 1), '| lat', round(float(lat[0]), 1), 'a', round(float(lat[-1]), 1))


if __name__ == '__main__':
    main()
