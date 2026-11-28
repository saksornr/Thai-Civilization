"""Serve the buildless atlas locally or in the managed preview."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("--host", default="127.0.0.1")
parser.add_argument("--port", type=int, default=5173)
parser.add_argument("--strictPort", action="store_true")
options = parser.parse_args()
handler = partial(SimpleHTTPRequestHandler, directory=Path(__file__).resolve().parents[1])
with ThreadingHTTPServer((options.host, options.port), handler) as server:
    server.serve_forever()
