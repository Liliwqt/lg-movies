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
CHROMIUM = ROOT / 'chromium'
CHROMIUM_APP = 'com.local.lgmovies.chromium'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--ares-package', default='ares-package', help='Path to the LG webOS packager.')
    build = parser.add_mutually_exclusive_group()
    build.add_argument('--in-app-preview', action='store_true', help='Build a separate app that opens VidSrc as a full page.')
    build.add_argument('--chromium-preview', action='store_true', help='Build a preview that runs Movies in Chromium Browser.')
    args = parser.parse_args()
    page = (SOURCE / 'index.html').read_text(encoding='utf-8')
    appinfo = json.loads((SOURCE / 'appinfo.json').read_text(encoding='utf-8'))
    if args.in_app_preview:
        page = page.replace('<html lang="en">', '<html lang="en" data-player-preview>')
        appinfo['id'] += '.preview'
        appinfo['title'] = 'Movies Preview'
        appinfo['requiredACG'] = []
    if args.chromium_preview:
        page = page.replace('<html lang="en">', '<html lang="en" data-chromium-preview>')
        page = page.replace("frame-src 'none'", 'frame-src https://www.imdb.com')
        appinfo['id'] = CHROMIUM_APP
        appinfo['title'] = 'Movies Chromium Preview'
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
        stage = Path(temporary) / 'app'
        stage.mkdir()
        package = [str(stage)]
        if args.chromium_preview:
            service = Path(temporary) / 'service'
            service.mkdir()
            service_id = CHROMIUM_APP + '.catalog'
            (service / 'services.json').write_text(json.dumps({
                'id': service_id,
                'services': [{'name': service_id, 'description': 'Movies catalog'}],
            }), encoding='utf-8')
            (service / 'package.json').write_text(json.dumps({
                'name': service_id, 'version': appinfo['version'], 'main': 'catalog-service.js',
            }), encoding='utf-8')
            shutil.copy2(CHROMIUM / 'catalog-service.js', service / 'catalog-service.js')
            (service / 'movies.html').write_text(page, encoding='utf-8')
            package.append(str(service))
            shutil.copy2(CHROMIUM / 'launcher.html', stage / 'index.html')
        else:
            (stage / 'index.html').write_text(page, encoding='utf-8')
        (stage / 'appinfo.json').write_text(json.dumps(appinfo, indent=2) + '\n', encoding='utf-8')
        for name in ('icon.png', 'largeIcon.png'):
            shutil.copy2(SOURCE / name, stage / name)
        subprocess.run([args.ares_package, *package, '-o', str(output)], check=True)


if __name__ == '__main__':
    main()
