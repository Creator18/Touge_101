"""Dev server for the racing project: serves files with caching off and exposes
/__mtime (latest modification time of any project file) so the page can live-reload.

    python tools/serve.py [port]          this PC only (http://localhost:5173)
    python tools/serve.py [port] --lan    also other devices on the same network (prints the URL)"""
import http.server
import os
import socket
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # (the repo: this lives in tools/)
WATCH = ('.html', '.js', '.css')


def latest_mtime():
    latest = 0.0
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if not d.startswith('.')]
        for f in filenames:
            if f.endswith(WATCH):
                latest = max(latest, os.path.getmtime(os.path.join(dirpath, f)))
    return latest


class Handler(http.server.SimpleHTTPRequestHandler):
    # Windows can map .js to text/plain from the registry, which browsers refuse for modules.
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      '.js': 'text/javascript', '.mjs': 'text/javascript', '.glb': 'model/gltf-binary', '.wav': 'audio/wav'}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_GET(self):
        if self.path == '/__mtime':
            body = str(latest_mtime()).encode()
            self.send_response(200)
            self.send_header('Content-Type', 'text/plain')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def do_POST(self):
        # /__log: the drive log (src/dev/drivelog.js) appends its rows to logs/drive-<date>.jsonl
        if self.path != '/__log':
            self.send_error(404)
            return
        body = self.rfile.read(min(int(self.headers.get('Content-Length') or 0), 4 << 20))
        os.makedirs(os.path.join(ROOT, 'logs'), exist_ok=True)
        with open(os.path.join(ROOT, 'logs', time.strftime('drive-%Y-%m-%d.jsonl')), 'ab') as f:
            f.write(body)
        self.send_response(204)
        self.end_headers()

    def log_message(self, *args):
        pass


def lan_address():
    # The address other devices reach this PC at (no packets are sent).
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(('10.255.255.255', 1))
            return s.getsockname()[0]
        except OSError:
            return '127.0.0.1'


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    port = int(args[0]) if args else 5173
    lan = '--lan' in sys.argv
    if lan:
        print(f'Racing game on your network: http://{lan_address()}:{port}/  (this PC: http://localhost:{port}/)', flush=True)
    http.server.ThreadingHTTPServer(('0.0.0.0' if lan else '127.0.0.1', port), Handler).serve_forever()
