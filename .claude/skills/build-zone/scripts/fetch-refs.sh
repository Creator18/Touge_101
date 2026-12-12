#!/usr/bin/env bash
# Fetch reference photos from Wikimedia Commons (free licences) into a folder.
#   scripts/fetch-refs.sh "fishing port Japan" harbour [count] [outdir]
# Saves <name>-<n>.jpg (about 960 px wide) plus <name>.txt listing each file's Commons title and URL
# (keep it: it's the attribution). Then Read each jpg to look at it.
set -euo pipefail
q="$1"; name="$2"; n="${3:-6}"; out="${4:-${TMPDIR:-/tmp}/zone-refs}"
mkdir -p "$out"
export PYTHONIOENCODING=utf-8
curl -s -G "https://commons.wikimedia.org/w/api.php" -A "zone-refs/1.0" \
  --data-urlencode "action=query" --data-urlencode "generator=search" \
  --data-urlencode "gsrsearch=$q filetype:bitmap" --data-urlencode "gsrnamespace=6" \
  --data-urlencode "gsrlimit=$n" --data-urlencode "prop=imageinfo" --data-urlencode "iiprop=url" \
  --data-urlencode "iiurlwidth=960" --data-urlencode "format=json" \
| python -c "import json,sys; d=json.load(sys.stdin); [print(p['title']+'\t'+p['imageinfo'][0].get('thumburl') or p['imageinfo'][0]['url']) for p in d.get('query',{}).get('pages',{}).values()]" \
> "$out/$name.txt"
k=0
while IFS=$'\t' read -r title url; do
  k=$((k+1))
  curl -s -L -A "zone-refs/1.0" -o "$out/$name-$k.jpg" "${url%%\?*}"
  sleep 1 # (be polite to Commons)
done < "$out/$name.txt"
echo "saved $k images to $out ($name-*.jpg, titles in $name.txt)"
