from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import os,pathlib
os.chdir(pathlib.Path(__file__).parent/'local')
class Local(SimpleHTTPRequestHandler):
 def end_headers(self):
  self.send_header('Cross-Origin-Opener-Policy','same-origin')
  self.send_header('Cross-Origin-Embedder-Policy','require-corp')
  self.send_header('Content-Security-Policy',"default-src 'self' blob: data:; script-src 'self' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' blob: data:")
  super().end_headers()
 def log_message(self,*a):pass
Local.extensions_map['.wasm']='application/wasm'
ThreadingHTTPServer(('127.0.0.1',8139),Local).serve_forever()
