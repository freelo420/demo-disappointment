import os,subprocess,sys,time,urllib.request
from pathlib import Path
os.chdir(Path(__file__).parent)
def running():
 try:
  with urllib.request.urlopen('http://127.0.0.1:8139/', timeout=1) as page:
   return b'/local.js' in page.read(5000)
 except OSError:return False
server=None
try:
 if not running():
  server=subprocess.Popen([sys.executable,'serve.py'],creationflags=subprocess.CREATE_NO_WINDOW)
  for _ in range(50):
   if running():break
   time.sleep(.1)
 if not running():raise RuntimeError('Local viewer did not start on port 8139')
 subprocess.run([sys.executable,'cache.py','--render' if '--render' in sys.argv else '--open']+[x for x in sys.argv if x in ('--predict','--remote-clock')],check=True)
finally:
 if server:server.terminate()
