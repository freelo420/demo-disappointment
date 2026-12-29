from hud_fonts import load_fonts
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,time,os,subprocess,base64,wave
sys.stdout.reconfigure(encoding="utf-8");os.chdir(Path(__file__).parent)
game=Path(r'CS2_GAME')
demo=next((Path.home()/'Downloads').glob('YOUR_DEMO.dem'))
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless='--open' not in sys.argv,args=[] if '--open' in sys.argv else ['--mute-audio'])
 p=b.new_page(viewport=dict(width=1280,height=720),device_scale_factor=1.5 if '--render' in sys.argv else 1)
 p.on('pageerror',lambda e: print('error',str(e)[:250],flush=True))
 p.on('console',lambda m: print(m.type,m.text[:900],flush=True) if m.type in ('warning','error') and '404' not in m.text else None)
 p.goto('http://127.0.0.1:8139/')
 p.wait_for_timeout(900)
 print('loading archives',flush=True)
 p.evaluate("""()=>{window.archives=[];window.pick=document.createElement('input');pick.type='file';pick.multiple=true;pick.hidden=true;document.body.append(pick)}""")
 for folder,pattern in [('csgo','pak01*.vpk'),('core','pak01*.vpk'),('csgo/maps','de_cache.vpk'),('csgo/maps/prefabs/de_cache','*.vpk')]:
  files=list((game/folder).glob(pattern))
  if not files:continue
  p.locator('input[type=file]').last.set_input_files(files)
  p.evaluate("""folder=>{for(let f of pick.files){Object.defineProperty(f,'webkitRelativePath',{value:'game/'+folder+'/'+f.name});archives.push(f)}}""",folder)
 p.evaluate("()=>localReplay.gameFromFiles(archives)")
 p.locator('input[type=file]').last.set_input_files(demo)
 print('reading demo',flush=True)
 p.evaluate("""async()=>{let m=await localReplay.addDemo(pick.files[0],()=>{});let id='STEAM_ID';await localReplay.seeAs(m.id,id);location.hash='#/match/'+m.id+'/round/12/73330/'+id}""")
 print('match ready',p.url,flush=True)
 for i in range(90):
  p.wait_for_timeout(1500)
  if 'could not start' in p.locator('body').inner_text():raise RuntimeError(p.locator('body').inner_text()[-300:])
  if i%4==0:print(p.locator('body').inner_text()[-250:],flush=True)
  if p.evaluate('!!window.omarcs?.state.playing'):break
 else:
  p.screenshot(path='failed.png')
  raise Exception('viewer not ready')
 p.evaluate('omarcs.state.playing=false')
 print(p.evaluate('()=>[omarcs.state.round.from,omarcs.state.round.to,omarcs.state.chosen]'),flush=True)
 load_fonts(p)
 p.evaluate(Path('pov.js').read_text(encoding='utf8'))
 assert p.locator('.povboard .slot').count()==0
 session=b.contexts[0].new_cdp_session(p)
 session.send('DOM.enable');session.send('CSS.enable')
 root=session.send('DOM.getDocument')['root']['nodeId']
 for tick in [73567,73827]:
  p.evaluate('t=>omarcs.seek(t)',tick)
  p.evaluate('document.querySelector(".viewer").classList.add("resting")')
  p.wait_for_timeout(2600)
  for selector in ['#hp b','#mag b','.cash','.clock time','.feed li b']:
   node=session.send('DOM.querySelector',{'nodeId':root,'selector':selector})['nodeId']
   if not node:continue
   fonts=session.send('CSS.getPlatformFontsForNode',{'nodeId':node})['fonts']
   print(selector,fonts,flush=True)
   assert fonts and all(f['isCustomFont'] for f in fonts)
   assert p.locator(selector).first.evaluate("e=>getComputedStyle(e).fontFamily.startsWith('Stratum2')")
  p.screenshot(path=f'github-{tick}.jpg',quality=94)
 if '--render' in sys.argv:
  fps=60
  frames=490
  sound=p.evaluate('''async duration=>{
   const {renderAudio}=await import('/pov-audio.js')
   return renderAudio(73330,duration)
  }''',frames/fps)
  print('Audio events',sound['events'],'peak',sound['peak'],flush=True)
  with wave.open('cache-mix.wav','wb') as wav:
   wav.setparams((2,2,48000,0,'NONE','NONE'))
   wav.writeframes(base64.b64decode(sound['pcm']))
  enc=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','image2pipe','-framerate',str(fps),'-i','-','-i','cache-mix.wav','-c:a','aac','-b:a','224k','-pix_fmt','yuv420p','-c:v','libx264','-preset','veryfast','-crf','16','-movflags','+faststart','../../donk-Cache-Stereo.mp4'],stdin=subprocess.PIPE)
  for i in range(frames):
   p.evaluate('t=>{omarcs.seek(t);return new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))}',73330+i*64/fps)
   enc.stdin.write(p.screenshot(type='jpeg',quality=95))
   if i%50==0:print('frame',i,flush=True)
  enc.stdin.close()
  assert enc.wait()==0
 if '--open' in sys.argv:
  p.evaluate('()=>{omarcs.seek(73330);omarcs.state.playing=true}')
  p.mouse.click(100,400)
  p.wait_for_event('close',timeout=0)
 b.close()
