#!/usr/bin/env bash
set -euo pipefail

# Run from a Mac terminal so SSH can prompt for your password if necessary.
project_dir="$(cd "$(dirname "$0")/.." && pwd)"
server="${1:-jeongyu6@lingolab.priv.utsc.utoronto.ca}"
upload_dir="$(mktemp -d "${TMPDIR:-/tmp}/lingolab-upload.XXXXXXXX")"
trap 'rm -rf "$upload_dir"' EXIT

cd "$project_dir/my-app"
npm run build:lingolab

# Include checksums for every built file, not just the homepage.
node --input-type=module <<'NODE'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = `${dir}/${entry.name}`;
    return entry.isDirectory() ? files(path) : [path];
  });
}
const entries = files('dist').filter(path => !path.includes('/SHA256SUMS')).sort();
const sums = entries.map(path => `${createHash('sha256').update(readFileSync(path)).digest('hex')}  ${path.slice(5)}\n`);
writeFileSync('dist/SHA256SUMS', sums.join(''));
writeFileSync('dist/SHA256SUMS.supporting', sums.filter(line => !line.endsWith('  index.html\n')).join(''));
NODE

tar -czf "$upload_dir/site.tar.gz" -C dist .
remote_archive="lingolab-upload-$(date +%Y%m%d-%H%M%S)-$$.tar.gz"
scp "$upload_dir/site.tar.gz" "$server:$remote_archive"

ssh "$server" "bash -s -- '$remote_archive'" <<'REMOTE'
set -euo pipefail
archive="$HOME/$1"
stage="$(mktemp -d "$HOME/lingolab-stage.XXXXXXXX")"
trap 'rm -rf "$stage"; rm -f "$archive"' EXIT
tar -xzf "$archive" -C "$stage"
cd "$stage"
sha256sum -c SHA256SUMS

webroot=/var/www/lingolab
backup="${webroot}-backup-$(date +%Y%m%d-%H%M%S)-$$"
sudo cp -a "$webroot" "$backup"
echo "Backup saved at $backup"

# Copy every supporting file, including public files outside assets/.
# Keep older fingerprinted assets for open tabs and verify before switching HTML.
while IFS= read -r -d '' file; do
  relative="${file#"$stage/"}"
  case "$relative" in index.html|SHA256SUMS*) continue ;; esac
  sudo mkdir -p "$(dirname "$webroot/$relative")"
  sudo install -m 644 "$file" "$webroot/$relative"
done < <(find "$stage" -type f -print0)
cd "$webroot"
sha256sum -c "$stage/SHA256SUMS.supporting"
sudo install -m 644 "$stage/index.html" "$webroot/.index.html.next"
sudo mv "$webroot/.index.html.next" "$webroot/index.html"
sha256sum -c "$stage/SHA256SUMS"
echo "Published successfully. Reload https://lingolab.utsc.utoronto.ca/"
REMOTE
