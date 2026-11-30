#!/usr/bin/env bash
set -euo pipefail

project_dir="$(cd "$(dirname "$0")/.." && pwd)"
server="${1:-jeongyu6@lingolab.priv.utsc.utoronto.ca}"
remote_dir="$(ssh "$server" 'mktemp -d /tmp/lingolab-ui.XXXXXXXX')"
if [[ ! "$remote_dir" =~ ^/tmp/lingolab-ui\.[a-zA-Z0-9]+$ ]]; then
  echo 'Unexpected remote staging path' >&2
  exit 1
fi
scp "$project_dir/deploy/patch-live-ui.py" "$project_dir/deploy/live-ui.css" \
  "$project_dir/my-app/public/font-loader.js" "$server:$remote_dir/"
ssh -t "$server" "sudo python3 '$remote_dir/patch-live-ui.py' && curl --noproxy '*' -fsSI http://127.0.0.1/ -H 'Host: lingolab.utsc.utoronto.ca'"
curl -fsSI --max-time 15 https://lingolab.utsc.utoronto.ca/
