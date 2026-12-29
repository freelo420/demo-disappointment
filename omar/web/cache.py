from hud_fonts import load_fonts
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,time,os,subprocess,base64,wave,json
sys.stdout.reconfigure(encoding="utf-8");os.chdir(Path(__file__).parent)
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT))
from doors import clip, demo_path, export_stem
spec=clip()
game=Path(r'CS2_GAME')
demo=demo_path(spec['demo'])
start,end,rid,steam,map_name=spec['start'],spec['end'],spec['round'],spec['steamId'],spec['map']
remote='--remote-clock' in sys.argv
predict=remote or '--predict' in sys.argv
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless='--open' not in sys.argv,args=[] if '--open' in sys.argv else ['--mute-audio'])
 p=b.new_page(viewport=dict(width=1280,height=720),device_scale_factor=1.5 if '--render' in sys.argv else 1)
 p.on('console',lambda m: print(m.text,flush=True) if m.text.startswith(('Shot positions','Doors')) else None)
 p.on('pageerror',lambda e: print('error',str(e)[:250],flush=True))
 p.on('console',lambda m: print(m.type,m.text[:900],flush=True) if m.type in ('warning','error') and '404' not in m.text else None)
 p.goto('http://127.0.0.1:8139/')
 p.wait_for_timeout(900)
 print('loading archives',flush=True)
 p.evaluate("""()=>{window.archives=[];window.pick=document.createElement('input');pick.type='file';pick.multiple=true;pick.hidden=true;document.body.append(pick)}""")
 for folder,pattern in [('csgo','pak01*.vpk'),('core','pak01*.vpk'),('csgo/maps',f'{map_name}.vpk'),(f'csgo/maps/prefabs/{map_name}','*.vpk')]:
  files=list((game/folder).glob(pattern))
  if not files:continue
  p.locator('input[type=file]').last.set_input_files(files)
  p.evaluate("""folder=>{for(let f of pick.files){Object.defineProperty(f,'webkitRelativePath',{value:'game/'+folder+'/'+f.name});archives.push(f)}}""",folder)
 p.evaluate("()=>localReplay.gameFromFiles(archives)")
 p.locator('input[type=file]').last.set_input_files(demo)
 print('reading demo',flush=True)
 p.evaluate("""async([id,round,start])=>{let m=await localReplay.addDemo(pick.files[0],()=>{});await localReplay.seeAs(m.id,id);location.hash='#/match/'+m.id+'/round/'+round+'/'+start+'/'+id}""",[steam,rid,start])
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
 print('doors',p.evaluate(Path('doors.js').read_text(encoding='utf8')),flush=True)
 print('door state',p.evaluate('t=>{omarcs.seek(t);return window.cacheDoors?.()}',end-25),flush=True)
 if predict:
  p.evaluate("value=>window.remoteClock=value",remote)
  print(p.evaluate(Path('prediction.js').read_text(encoding='utf8')),flush=True)
 assert p.locator('.povboard .slot').count()==0
 session=b.contexts[0].new_cdp_session(p)
 session.send('DOM.enable');session.send('CSS.enable')
 root=session.send('DOM.getDocument')['root']['nodeId']
 for tick in [start+237,end-25]:
  p.evaluate('t=>omarcs.seek(t)',tick)
  p.evaluate('document.querySelector(".viewer").classList.add("resting")')
  p.wait_for_timeout(2600)
  print('door after wait',tick,p.evaluate('()=>window.cacheDoors?.()'),flush=True)
  for selector in ['#hp b','#mag b','.cash','.clock time','.feed li b']:
   node=session.send('DOM.querySelector',{'nodeId':root,'selector':selector})['nodeId']
   if not node:continue
   fonts=session.send('CSS.getPlatformFontsForNode',{'nodeId':node})['fonts']
   print(selector,fonts,flush=True)
   assert fonts and all(f['isCustomFont'] for f in fonts)
   assert p.locator(selector).first.evaluate("e=>getComputedStyle(e).fontFamily.startsWith('Stratum2')")
  p.screenshot(path=f'prediction-{tick}.jpg' if predict else f'github-{tick}.jpg',quality=94)
 if '--render' in sys.argv:
  fps=60
  frames=round((end-start)*fps/64)
  sound=p.evaluate('''async ([from,duration])=>{
   const {renderAudio}=await import('/pov-audio.js')
   return renderAudio(from,duration)
  }''',[start,frames/fps])
  print('Audio events',sound['events'],'peak',sound['peak'],flush=True)
  with wave.open('cache-mix.wav','wb') as wav:
   wav.setparams((2,2,48000,0,'NONE','NONE'))
   wav.writeframes(base64.b64decode(sound['pcm']))
  stem=export_stem(spec)
  out='../../'+stem+('-PlayerClock.mp4' if remote else '-Prediction.mp4' if predict else '-PlayerPOV.mp4')
  enc=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','image2pipe','-framerate',str(fps),'-i','-','-i','cache-mix.wav','-c:a','aac','-b:a','224k','-pix_fmt','yuv420p','-c:v','libx264','-preset','veryfast','-crf','16','-movflags','+faststart',out],stdin=subprocess.PIPE)
  for i in range(frames):
   p.evaluate('t=>{omarcs.seek(t);return new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))}',start+i*64/fps)
   enc.stdin.write(p.screenshot(type='jpeg',quality=95))
   if i%50==0:print('frame',i,flush=True)
  enc.stdin.close()
  assert enc.wait()==0
 if '--open' in sys.argv:
  p.evaluate('t=>{omarcs.seek(t);omarcs.state.playing=true}',start)
  p.mouse.click(100,400)
  p.wait_for_event('close',timeout=0)
 b.close()
