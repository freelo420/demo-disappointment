async () => {
 const data=await (await fetch('/ammo.json')).json()
 const {viewer,state}=omarcs
 window.cachePOV=true
 viewer.names=false
 const style=document.createElement('style')
 style.textContent=`
 .viewer .bar,.viewer .team,.viewer .watching,.viewer .back,.replay::after,.score-clock small{display:none!important}
 .replay .minimap{border-radius:50%;width:24vh;top:4.7vh;left:2vh;border:2px solid #fff4}
 .feed{top:7vh;transform:scale(.88);transform-origin:top right}
 .feed .mine{box-shadow:inset 0 0 0 2px #c34a43;background:#111b}
 .hud-score{transform:translateX(-50%) scale(.82);transform-origin:top center}
 #personal{position:absolute;inset:0;pointer-events:none;color:#f4f9ff;text-shadow:0 1px 5px #000b;font:bold 2vh Arial;z-index:5}
 #personal .stats{position:absolute;bottom:2.5vh;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:3vh;background:linear-gradient(90deg,transparent,#1117,transparent);padding:.6vh 5vh}
 #personal strong{font:700 4.3vh Arial;min-width:8vh;text-align:center}
 #personal .badge{border:2px solid #dbedff;border-radius:50%;width:5.2vh;height:5.2vh;display:grid;place-items:center;color:#e3efff;background:#20293699}
 #personal .guard{font-size:2.1vh;color:#c3dff7}
 #personal .cash{position:absolute;bottom:3.3vh;left:3vh;font-size:3vh}
 #personal .place{position:absolute;top:1.6vh;left:2vh;width:24vh;text-align:center;color:#ddecc3}
 #personal .gun{position:absolute;bottom:6vh;right:3vh;text-align:right;font-size:1.8vh}
 #personal .gun img{display:block;width:12vh;height:4vh;object-fit:contain;filter:brightness(0) invert(1);margin-bottom:.4vh}
 `
 document.head.append(style)
 const hud=document.createElement('div')
 hud.id='personal'
 hud.innerHTML='<div class="place"></div><div class="cash"></div><div class="stats"><span class="guard"></span><strong id="hp"></strong><span class="badge">CT</span><strong id="mag"></strong></div><div class="gun"><img src="/api/icon/equipment/ak47.svg">AK-47</div>'
 document.querySelector('.viewer').append(hud)
 function update(){
 const {round,tick,chosen}=state
 const person=round.player(chosen,tick)
 if(!person)return
 const put=(sel,value)=>{let el=hud.querySelector(sel);if(el.textContent!==String(value))el.textContent=value}
 put('.place',person.place);put('.cash','$'+person.money);put('.guard','⬟ '+person.armor);put('#hp',person.health);put('#mag',data[Math.floor(tick)-73330]??'')
 for(const name of document.querySelectorAll('.feed b'))if(name.textContent==='PLAYER')name.textContent='donk'
 }
 const prev=viewer.onFrame
 viewer.onFrame=now=>{prev(now);if(state.tick>=73852&&state.playing)omarcs.seek(73330);update()}
 update()
}
