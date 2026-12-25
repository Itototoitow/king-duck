#!/usr/bin/env python3
"""Fabrique site/web/compte.js : le même code de comptes que le launcher (src/compte.js), emballé pour le navigateur.
À relancer après chaque changement de src/compte.js."""
import os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
s = open(os.path.join(R, 'src/compte.js'), encoding='utf8').read()
open(os.path.join(R, 'site/web/compte.js'), 'w', encoding='utf8').write(
    '/* Fichier fabriqué par outils/fabriquer_web.py à partir de src/compte.js. Ne pas modifier ici. */\n'
    '(window.KD_MODULES ??= {}).compte = function (require, module) {\n' + s + '\n};\n')
