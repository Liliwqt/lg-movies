#!/usr/bin/env python3
"""Package a single-page app for older webOS file origins."""
import argparse
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / 'app'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--ares-package', default='ares-package', help='Path to the LG webOS packager.')
    parser.add_argument('--in-app-preview', action='store_true', help='Build a separate app that opens VidSrc as a full page.')
    args = parser.parse_args()
    page = (SOURCE / 'index.html').read_text(encoding='utf-8')
    appinfo = json.loads((SOURCE / 'appinfo.json').read_text(encoding='utf-8'))
    if args.in_app_preview:
        page = page.replace('<html lang="en">', '<html lang="en" data-player-preview>')
        appinfo['id'] += '.preview'
        appinfo['title'] = 'Movies Preview'
        appinfo['requiredACG'] = []
    css = (SOURCE / 'styles.css').read_text(encoding='utf-8')
    catalog = (SOURCE / 'catalog.js').read_text(encoding='utf-8').replace('<', '\\u003c')
    script = (SOURCE / 'app.js').read_text(encoding='utf-8')
    if '</script' in script.lower() or '</style' in css.lower():
        raise SystemExit('A bundled source contains a closing HTML tag.')
    page = page.replace('<link rel="stylesheet" href="styles.css">', '<style>\n' + css + '</style>')
    for source in ('catalog.js', 'app.js'):
        page = page.replace(f'  <script defer src="{source}"></script>\n', '')
    page = page.replace('</body>', f'<script>\n{catalog}\n</script>\n<script>\n{script}\n</script>\n</body>')
    output = ROOT / 'dist'
    output.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='lg-movies-package-') as temporary:
        stage = Path(temporary)
        (stage / 'index.html').write_text(page, encoding='utf-8')
        (stage / 'appinfo.json').write_text(json.dumps(appinfo, indent=2) + '\n', encoding='utf-8')
        for name in ('icon.png', 'largeIcon.png'):
            shutil.copy2(SOURCE / name, stage / name)
        subprocess.run([args.ares_package, str(stage), '-o', str(output)], check=True)


if __name__ == '__main__':
    main()
