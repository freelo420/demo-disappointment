import http.server,webbrowser,os,pathlib,urllib.request,sys
os.chdir(pathlib.Path(__file__).parent)
url='http://127.0.0.1:8138/'
if '--server' not in sys.argv:
 try:
  with urllib.request.urlopen(url,timeout=2) as r:
   if b'Cache / Replay Lab' in r.read(2048):
    webbrowser.open(url)
    raise SystemExit
 except OSError:pass
from resources import build
class Viewer(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory='public',**kwargs)
 def do_GET(self):
  if self.headers.get('Host') not in ('127.0.0.1:8138','localhost:8138'):return self.send_error(403)
  if self.path not in assets:return super().do_GET()
  data=assets[self.path]
  self.send_response(200)
  self.send_header('Cache-Control','no-store')
  self.send_header('Cross-Origin-Resource-Policy','same-origin')
  self.send_header('Content-Type','application/octet-stream')
  self.send_header('Content-Length',str(len(data)))
  self.end_headers()
  self.wfile.write(data)
with http.server.ThreadingHTTPServer(('127.0.0.1',8138),Viewer) as server:
 assets=build()
 if '--server' not in sys.argv:webbrowser.open(url)
 server.serve_forever()
