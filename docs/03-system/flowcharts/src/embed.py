"""Helps build.sh draw the flowcharts (D-142).

extract DOM DRAWIO  writes the draw.io file that engine.js left in the page.
fonts SVG FONTS     embeds Readex Pro in an exported chart, drops draw.io's
                    import of Google Fonts, and prints the chart's height.
"""
import base64
import re
import sys


def extract(dom_path, drawio_path):
    dom = open(dom_path, encoding='utf-8').read()
    found = re.search(r'data-xml="([^"]+)"', dom)
    if not found:
        error = re.search(r'data-error="([^"]+)"', dom)
        sys.exit(f'{dom_path}: the page wrote no chart; ' + (error.group(1) if error else 'open page.html in Chrome to see the error'))
    open(drawio_path, 'w', encoding='utf-8').write(base64.b64decode(found.group(1)).decode('utf-8'))


def fonts(svg_path, font_dir):
    svg = open(svg_path, encoding='utf-8').read()
    svg = re.sub(r'@import url\([^)]*fonts\.googleapis[^)]*\);?', '', svg)
    faces = ''
    for weight, name in ((400, 'ReadexPro-400Regular.woff'), (600, 'ReadexPro-600SemiBold.woff')):
        data = base64.b64encode(open(f'{font_dir}/{name}', 'rb').read()).decode()
        faces += ("@font-face{font-family:'Readex Pro';font-style:normal;"
                  f"font-weight:{weight};src:url(data:font/woff;base64,{data}) format('woff');}}")
    svg, count = re.subn(r'(<svg\b[^>]*>)', lambda m: m.group(1) + f'<defs><style type="text/css">{faces}</style></defs>', svg, count=1)
    if count != 1:
        sys.exit(f'{svg_path}: no svg element')
    open(svg_path, 'w', encoding='utf-8').write(svg)
    height = re.search(r'<svg\b[^>]*\bheight="([\d.]+)(?:px)?"', svg)
    print(round(float(height.group(1))) if height else 2000)


if __name__ == '__main__':
    {'extract': extract, 'fonts': fonts}[sys.argv[1]](*sys.argv[2:])
