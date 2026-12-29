from hud_fonts import load_fonts
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 p=b.new_page(viewport=dict(width=1280,height=720))
 p.goto('http://127.0.0.1:8139/ammo.json')
 p.set_content('<link rel="stylesheet" href="/style.css"><div class="viewer replay"><div class="score-clock"><time>1:32</time></div><div class="score-side ct"><b>10</b></div><div class="score-side t"><b>1</b></div></div>')
 p.evaluate("""()=>{window.omarcs={state:{chosen:0,tick:73567,round:{number:12,steamId:()=> 'STEAM_ID',ticks:{at:()=>({origin:[0,0,0],duck:0})},sides:[3,3,3,3,3,2,2,2,2,2],player:()=>({alive:true,health:100,armor:91,money:1000,place:'Catwalk'}),match:{players:Array(10).fill({name:'x'})},about:{kills:[]}}},viewer:{camera:{aspect:4/3,position:{x:0,y:0,z:0}},eye(){this.camera.position={x:0,y:64*.0254,z:0}}}}}""")
 load_fonts(p)
 p.evaluate(Path('pov.js').read_text(encoding='utf8'))
 assert not p.locator('#personal .keys').is_visible()
 assert p.locator('.weapons section').count()==3
 assert p.evaluate('''()=>povData.shots.every(([tick,x,y,z])=>{
   const v=omarcs.viewer
   v.tick=tick;v.eye(0)
   const pos=v.camera.position
   return Math.hypot(pos.x-y*.0254,pos.y-z*.0254,pos.z-x*.0254)<1e-5
 })''')
 p.keyboard.press('k')
 assert p.locator('#personal .keys').is_visible()
 for el in ['.povboard','.povboard .clock','.keys span','.badge','.mouse','#hp','#mag']:
  print(el,p.locator('#personal '+el).evaluate_all('els=>els.map(x=>[x.getBoundingClientRect().x,x.getBoundingClientRect().y,x.offsetWidth,x.offsetHeight].map(Math.round))'))
 b.close()
