"""Load Valve's public web fonts into this browser session, without installing fonts."""
import base64,urllib.request

def load_fonts(page):
 for weight,face in [(700,'Bold'),(900,'Black')]:
  url=f'https://cdn.fastly.steamstatic.com/apps/csgo/fonts/Stratum2Web{face}.woff2'
  with urllib.request.urlopen(url,timeout=20) as res:
   font=res.read()
  if not font.startswith(b'wOF2'):raise ValueError('Invalid font response for '+face)
  page.evaluate("""async ([weight,encoded])=>{
    const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
    const face=new FontFace('Stratum2',bytes,{weight:String(weight)});
    await face.load();document.fonts.add(face)
  }""",[weight,base64.b64encode(font).decode()])
 print('Loaded Stratum2 Bold and Black',flush=True)
