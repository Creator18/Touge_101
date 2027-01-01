#!/bin/zsh
# A hidden browser for batch.mjs (no graphics chip: nothing is drawn). Its files go in the folder given.
#   zsh browser.sh <folder>        close it with: pkill -f "remote-debugging-port=9333"
mkdir -p "$1"; pgrep -f "remote-debugging-port=9333" >/dev/null && { echo running; exit; }
nohup "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" --headless=new --remote-debugging-port=9333 --user-data-dir="$1/prof" --mute-audio --use-angle=swiftshader --enable-unsafe-swiftshader --no-first-run about:blank >"$1/browser.log" 2>&1 &
for i in {1..30}; do curl -s -m 2 http://127.0.0.1:9333/json >/dev/null && break; sleep 1; done; echo up
