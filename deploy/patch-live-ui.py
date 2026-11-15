#!/usr/bin/env python3
"""Patch the existing deployed stylesheet, preserving server-side changes."""
import argparse
from datetime import datetime, timezone
import hashlib
import os
from pathlib import Path
import re
import shutil


def patch(webroot, patch_dir):
    index = webroot / 'index.html'
    html = index.read_text()
    links = list(re.finditer(r'<link\b[^>]*>', html, re.I))
    styles = []
    for link in links:
        tag = link.group()
        href = re.search(r'\bhref=[\"\']([^\"\']+)', tag, re.I)
        if href and re.search(r'\brel=[\"\']stylesheet[\"\']', tag, re.I):
            if href[1].startswith('/assets/') and href[1].endswith('.css'):
                styles.append((tag, href[1]))
    if len(styles) != 1:
        raise RuntimeError('Expected exactly one local application stylesheet; no changes made.')
    tag, href = styles[0]
    css_path = (webroot / href.lstrip('/')).resolve()
    if not css_path.is_relative_to((webroot / 'assets').resolve()):
        raise RuntimeError('Stylesheet must be inside the website assets directory.')
    css = css_path.read_text()
    # Remove only the Google Fonts import, retaining the existing application CSS.
    css = re.sub(r'@import\s+(?:url\(\s*)?[\"\']https://fonts\.googleapis\.com/[^\"\']+[\"\']\s*\)?\s*;', '', css)
    start, end = '/* lingolab-live-ui:start */', '/* lingolab-live-ui:end */'
    css = re.sub(re.escape(start) + r'.*?' + re.escape(end), '', css, flags=re.S).rstrip()
    css += '\n' + start + '\n' + (patch_dir / 'live-ui.css').read_text() + '\n' + end + '\n'
    loader = (patch_dir / 'font-loader.js').read_bytes()
    css_name = 'live-ui-' + hashlib.sha256(css.encode()).hexdigest()[:12] + '.css'
    js_name = 'font-loader-' + hashlib.sha256(loader).hexdigest()[:12] + '.js'
    html = html.replace(tag, tag.replace(href, '/assets/' + css_name))
    html = re.sub(r'<link\b[^>]*\bhref=[\"\']https://fonts\.googleapis\.com/[^>]+>\s*', '', html, flags=re.I)
    html = re.sub(r'<script\b[^>]*\bsrc=[\"\'](?:/assets/font-loader-[^\"\']+\.js|/font-loader\.js)[\"\'][^>]*>\s*</script>\s*', '', html, flags=re.I)
    html = html.replace('</head>', f'  <script defer src="/assets/{js_name}"></script>\n  </head>')
    # Trim only the listening vowel SVG's empty viewBox margin in the live app.
    app_updates = []
    for asset in re.findall(r'<script\b[^>]*\bsrc=[\"\'](/assets/[^\"\']+\.js)', html):
        app_path = (webroot / asset.lstrip('/')).resolve()
        if not app_path.is_relative_to((webroot / 'assets').resolve()) or not app_path.is_file():
            continue
        app = app_path.read_text()
        # Restore the matching quote, including files corrupted by the old patch.
        updated = re.sub(
            r'(viewBox:)(["`])(?:0 0 980 680|0 20 980 550)(?:["`]|\x02)',
            lambda match: match[1] + match[2] + '0 20 980 550' + match[2],
            app,
        )
        if '\x02' in updated:
            raise RuntimeError('Invalid character remains in app JavaScript; no changes made.')
        if updated != app:
            name = 'vowel-layout-' + hashlib.sha256(updated.encode()).hexdigest()[:12] + '.js'
            app_updates.append((name, updated.encode()))
            html = html.replace(asset, '/assets/' + name)
    # Validate every app asset before changing any live files.
    for asset in re.findall(r'(?:src|href)=[\"\'](/assets/[^\"\']+)', html):
        if asset not in ['/assets/' + name for name in [css_name, js_name] + [item[0] for item in app_updates]] and not (webroot / asset.lstrip('/')).is_file():
            raise RuntimeError(f'Missing current asset: {asset}; no changes made.')
    backup = webroot.with_name(webroot.name + '-before-ui-patch-' + datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%S') + '-' + str(os.getpid()))
    shutil.copytree(webroot, backup)
    for name, data in [(css_name, css.encode()), (js_name, loader)] + app_updates:
        path = webroot / 'assets' / name
        path.write_bytes(data)
        path.chmod(0o644)
    temporary = webroot / '.index-ui-next.html'
    temporary.write_text(html)
    temporary.chmod(0o644)
    temporary.replace(index)
    print(f'Patched existing site. Backup: {backup}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--webroot', type=Path, default=Path('/var/www/lingolab'))
    args = parser.parse_args()
    patch(args.webroot.resolve(), Path(__file__).resolve().parent)
