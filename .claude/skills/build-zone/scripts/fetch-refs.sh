#!/usr/bin/env bash
# Fetch reference photos from Wikimedia Commons (free licences) into a folder.
#   scripts/fetch-refs.sh "fishing port Japan" harbour [count] [outdir]
#   scripts/fetch-refs.sh "Category:Oshinkoshin Falls" oshin 8     every file in a Commons category: steadier
#                                                                 than searching, and all one real place
# At most 50 a time: Commons describes no more files than that in one answer.
# Run one at a time (Commons turns away parallel requests).
# Saves <name>-<n>.jpg (about 960 px wide) plus <name>.txt listing each file's Commons title and URL
# (keep it: it's the attribution). Then Read each jpg to look at it.
set -euo pipefail
q="$1"; name="$2"; n="${3:-6}"; out="${4:-${TMPDIR:-/tmp}/zone-refs}"
mkdir -p "$out"
PY="$(command -v python3 || command -v python)" # (Macs have only python3)
export PYTHONIOENCODING=utf-8
# (Commons' search is often "too busy": try again a few times, and say so if it never answers.)
case "$q" in
  Category:*) find=(-d generator=categorymembers -d gcmtype=file -d "gcmlimit=$n" --data-urlencode "gcmtitle=$q") ;;
  *) find=(-d generator=search -d gsrnamespace=6 -d "gsrlimit=$n" --data-urlencode "gsrsearch=$q filetype:bitmap") ;;
esac
for try in 1 2 3 4 5; do
  curl -s -m 30 -G "https://commons.wikimedia.org/w/api.php" -A "zone-refs/1.0" \
    --data-urlencode "action=query" "${find[@]}" --data-urlencode "prop=imageinfo" --data-urlencode "iiprop=url" \
    --data-urlencode "iiurlwidth=960" --data-urlencode "format=json" > "$out/$name.json" || true
  if ! grep -q '"error"' "$out/$name.json" && [ -s "$out/$name.json" ]; then break; fi
  [ "$try" = 5 ] && { echo "$name: Commons search gave no answer: $(head -c 160 "$out/$name.json")" >&2; rm -f "$out/$name.json"; exit 1; }
  sleep $((try * 3))
done
"$PY" -c "import json,sys; d=json.load(sys.stdin); [print(p['title']+'\t'+(p['imageinfo'][0].get('thumburl') or p['imageinfo'][0]['url'])) for p in d.get('query',{}).get('pages',{}).values() if p.get('imageinfo')]" \
  < "$out/$name.json" > "$out/$name.txt"
rm -f "$out/$name.json"
k=0
while IFS=$'\t' read -r title url; do
  k=$((k+1))
  f="$out/$name-$k.jpg"
  # (Commons answers with an error page when asked too fast: wait longer and ask again, then leave that one out.)
  for try in 1 2 3; do
    curl -s -L -m 60 -A "zone-refs/1.0" -o "$f" "${url%%\?*}" || true
    file -b "$f" | grep -qi 'image' && break
    rm -f "$f"; sleep $((try * 15))
  done
  sleep 3 # (be polite to Commons)
done < "$out/$name.txt"
echo "saved $(ls "$out" | grep -c "^$name-[0-9]*\.jpg$" || true) of $k images to $out ($name-*.jpg, titles in $name.txt)"
