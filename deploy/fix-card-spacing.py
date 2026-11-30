#!/usr/bin/env python3
"""Fit existing IPA cards to the viewport without rebuilding the app."""
from datetime import datetime, timezone
from hashlib import sha256
from pathlib import Path
import argparse
import os
import re
import shutil

PATCH = '''
/* lingolab-card-spacing:start */
html.ipa-screen-scrolling .consonant-map-table > caption {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.ipa-page > .ipa-screen {
  box-sizing: border-box;
  height: 100vh;
  height: 100dvh;
  min-height: 0;
  padding-block: clamp(8px, 1.2dvh, 16px);
  scroll-snap-align: start;
  scroll-snap-stop: always;
}
html.ipa-screen-scrolling {
  scroll-snap-type: y mandatory;
  scroll-padding-block: 0;
}
.ipa-screen-scrolling .ipa-page { gap: 0; }
html.ipa-screen-scrolling .ipa-page > .ipa-screen > section {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  max-height: 100%;
  overflow: auto;
  padding: clamp(12px, 1.8dvh, 24px);
  gap: clamp(8px, 1.2dvh, 16px);
}
html.ipa-screen-scrolling .ipa-page > .ipa-screen .ipa-table-wrap {
  flex: 1 0 auto;
  display: flex;
}
html.ipa-screen-scrolling .ipa-page > .ipa-screen .ipa-table {
  flex: 1;
  height: 100%;
}
html.ipa-screen-scrolling .ipa-page > .ipa-screen .vowel-listening-section .vowel-chart {
  display: flex;
  flex-direction: column;
  flex: 1 0 240px;
}
html.ipa-screen-scrolling .ipa-page > .ipa-screen .vowel-listening-section .vowel-diagram {
  flex: 1 1 0;
  height: 0;
  min-height: 200px;
  max-height: none;
  width: 100%;
}
html.ipa-screen-scrolling .ipa-page > .ipa-screen > .practice-space-workspace {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  align-items: stretch;
  overflow: hidden;
}
html.ipa-screen-scrolling .practice-space-workspace > .practice-activity-roomy {
  min-height: 0;
  max-height: 100%;
  overflow: auto;
}
/* Carry the available height through every wrapper of Activity 2. */
html.ipa-screen-scrolling .practice-activity-roomy:has(> .consonant-levels) {
  display: flex;
  flex-direction: column;
}
html.ipa-screen-scrolling .practice-activity-roomy > .consonant-levels {
  flex: 1 0 auto;
  display: flex;
  flex-direction: column;
  min-height: 100%;
}
html.ipa-screen-scrolling .consonant-levels > .practice-level-picker,
html.ipa-screen-scrolling .consonant-levels > p {
  flex-shrink: 0;
}
html.ipa-screen-scrolling .consonant-levels > div:not([hidden], .practice-level-picker) {
  flex: 1 0 auto;
  display: flex;
  flex-direction: column;
}
html.ipa-screen-scrolling .consonant-levels .consonant-map-activity {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: min-content;
  gap: clamp(8px, 1.2dvh, 16px);
}
html.ipa-screen-scrolling .consonant-map-activity > * { flex-shrink: 0; }
html.ipa-screen-scrolling .consonant-map-activity > .consonant-map-table-wrap {
  flex: 1 0 auto;
  display: flex;
}
html.ipa-screen-scrolling .consonant-map-table-wrap > .consonant-map-table {
  flex: 1;
  height: 100%;
}
html.ipa-screen-scrolling .consonant-map-activity .consonant-map-target {
  min-height: 44px;
  font-size: clamp(1rem, 1.8dvh, 1.5rem);
}
html.ipa-screen-scrolling .consonant-map-activity .consonant-map-bank {
  gap: clamp(4px, 0.6vw, 10px);
}
html.ipa-screen-scrolling .consonant-map-activity .consonant-map-bank .vowel-bank-symbol {
  min-width: 44px;
  min-height: 44px;
  font-size: clamp(1rem, 1.8dvh, 1.5rem);
}
html.ipa-screen-scrolling .consonant-map-activity .consonant-map-actions {
  margin-top: auto;
}
/* Activities 6–8 share this listening layout. Fill their remaining height. */
html.ipa-screen-scrolling .practice-activity-roomy:has(> .listening-word-practice) {
  display: flex;
  flex-direction: column;
}
html.ipa-screen-scrolling .practice-activity-roomy > .listening-word-practice {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  flex: 1 0 auto;
  min-height: 100%;
  gap: clamp(12px, 1.6dvh, 24px);
}
html.ipa-screen-scrolling .listening-word-practice > * { flex-shrink: 0; }
html.ipa-screen-scrolling .listening-word-practice > .listening-question-body {
  flex: 1 0 auto;
  min-height: 260px;
  align-items: stretch;
}
html.ipa-screen-scrolling .listening-word-practice .listening-word-prompt {
  gap: clamp(14px, 2.5dvh, 32px);
}
html.ipa-screen-scrolling .listening-word-practice .listening-word-prompt > strong {
  font-size: clamp(2rem, 4.5dvh, 4rem);
}
html.ipa-screen-scrolling .listening-word-practice .listening-answer-panel {
  grid-template-rows: auto auto auto;
  align-content: center;
  gap: clamp(12px, 2dvh, 24px);
}
html.ipa-screen-scrolling .listening-word-practice .sound-symbol-choices {
  flex: none;
  grid-auto-rows: auto;
  align-content: start;
  row-gap: 8px;
  column-gap: clamp(6px, 1dvh, 12px);
}
html.ipa-screen-scrolling .ipa-screen .practice-activity-roomy .listening-word-practice .sound-symbol-choices .sound-choice {
  min-height: clamp(56px, 7dvh, 88px);
  font-size: clamp(1.25rem, 2.5dvh, 2rem);
}
html.ipa-screen-scrolling .listening-word-practice .listening-word-answer input {
  min-height: clamp(44px, 6dvh, 64px);
}
html.ipa-screen-scrolling .listening-word-practice .listening-question-footer {
  margin-top: auto;
}
html.ipa-screen-scrolling .ipa-page > .ipa-screen .vowel-listening-section .vowel-chart-note {
  position: static;
  margin: 4px 0 0;
}
@media (prefers-reduced-motion: reduce) {
  html.ipa-screen-scrolling { scroll-behavior: auto; }
}
/* lingolab-card-spacing:end */
'''


def patch(root):
    index = root / 'index.html'
    html = index.read_text()
    matches = []
    for tag in re.findall(r'<link\b[^>]*>', html, flags=re.I):
        if not re.search(r'\brel=["\']stylesheet["\']', tag, flags=re.I):
            continue
        href = re.search(r'\bhref=["\'](/assets/[^"\']+\.css)["\']', tag, flags=re.I)
        if href:
            matches.append((tag, href[1]))
    if len(matches) != 1:
        raise RuntimeError('Expected one application stylesheet; no files changed.')
    tag, href = matches[0]
    original = (root / href.lstrip('/')).resolve()
    if not original.is_relative_to((root / 'assets').resolve()):
        raise RuntimeError('Stylesheet must be inside the assets directory.')
    css = original.read_text()
    if PATCH.strip() in css:
        print('Spacing fix is already installed.')
        return
    # Replace our previous patch instead of stacking contradictory sizing rules.
    css = re.sub(r'/\* lingolab-card-spacing:start \*/.*?/\* lingolab-card-spacing:end \*/', '', css, flags=re.S)
    css += '\n' + PATCH
    name = 'card-spacing-' + sha256(css.encode()).hexdigest()[:12] + '.css'
    updated = html.replace(tag, tag.replace(href, '/assets/' + name))
    backup = root.with_name(root.name + '-before-spacing-' + datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%S') + '-' + str(os.getpid()))
    shutil.copytree(root, backup)
    target = root / 'assets' / name
    target.write_text(css)
    target.chmod(0o644)
    temporary = root / '.index-spacing-next.html'
    temporary.write_text(updated)
    temporary.chmod(0o644)
    temporary.replace(index)
    print(f'Spacing fixed. Backup: {backup}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--webroot', type=Path, default=Path('/var/www/lingolab'))
    args = parser.parse_args()
    patch(args.webroot.resolve())
