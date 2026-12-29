async () => {
 const data=await (await fetch('/input.json')).json()
 const {viewer,state}=omarcs
 const meta=window.povData=await (await fetch('/perspective.json')).json()
 if(state.round.steamId(state.chosen)!==meta.id)throw Error('Incorrect POV player')
 window.cachePOV=true
 // The browser parser currently reports viewmodel Y as 1; the demo stores 2.
 const viewmodel=meta.viewmodel??[68,2.5,2,-1.5]
 viewer.viewmodel={fov:viewmodel[0],x:viewmodel[1],y:viewmodel[2],z:viewmodel[3]}
 if(state.round.match.players[state.chosen].look)state.round.match.players[state.chosen].look.viewmodel=viewmodel
 const {fromCode}=await import('/crosshair.js')
 const aim=fromCode(meta.crosshair)
 if(!aim||aim.cl_crosshair_length!==0)throw Error('Expected the recorded dot crosshair')
 // Interpolate shot-origin corrections across a burst, easing to zero outside it.
 const offsets=meta.shots.map(([t,x,y,z])=>{
   const player=state.round.ticks.at(state.chosen,t)
   return [t,[y-player.origin[1],z-player.origin[2]-64+18*player.duck,x-player.origin[0]].map(n=>n*.0254)]
 })
 function adjust(t){
   const b=offsets.findIndex(([at])=>at>=t)
   const left=offsets[b<0?offsets.length-1:b-1],right=offsets[b]
   const smooth=u=>u*u*(3-2*u)
   if(left&&right&&right[0]-left[0]<=16){
     const u=smooth((t-left[0])/(right[0]-left[0]))
     return left[1].map((x,i)=>x+(right[1][i]-x)*u)
   }
   const near=!right||(left&&t-left[0]<right[0]-t)?left:right
   return near[1].map(x=>x*smooth(Math.max(0,1-Math.abs(t-near[0])/12)))
 }
 const eye=viewer.eye.bind(viewer)
 viewer.eye=(seat,...args)=>{
   eye(seat,...args)
   if(seat!==state.chosen||state.round.number!==meta.round)return
   const [x,y,z]=adjust(viewer.tick)
   viewer.camera.position.x+=x;viewer.camera.position.y+=y;viewer.camera.position.z+=z
 }
 console.log('Shot positions',offsets.length,'max delta',Math.max(...offsets.map(([,v])=>Math.hypot(...v)/.0254)))
 viewer.names=false
 // Preserve the vertical field of view of CS2 and stretch its 4:3 projection.
 const framePOV=()=>{
  if(viewer.camera.aspect!==4/3){
   viewer.camera.aspect=4/3
   viewer.camera.updateProjectionMatrix()
  }
  if(viewer.hands && viewer.hands.camera.aspect!==4/3)viewer.hands.resize(4/3)
 }
 framePOV()
 const style=document.createElement('style')
 style.textContent=`
 .viewer .bar,.viewer .team,.viewer .watching,.viewer .back,.replay::after,.hud-score,.cross svg{display:none!important}
 .viewer .cross{width:5px;height:4px;z-index:3;border:1px solid #111;background:white;border-radius:100%}
 .replay .minimap{border-radius:50%;width:17.45vw;height:23.3vh;top:2.2vh;left:1.65vw;border:2px solid #e6f4ffce;background:#312f31ba;filter:brightness(1.15)}
 .replay .feed{top:6.95vh;right:.72vw;gap:.31vh;transform:scaleX(1.18);transform-origin:top right}
 .replay .feed li{height:2.85vh;font:700 1.54vh Stratum2;padding:0 1.2vh;gap:.66vh;border-radius:.32vh;background:#10131bc9}
 .replay .feed .icon{height:1.42vh}
 .replay .feed .mine{box-shadow:inset 0 0 0 1.6px #b22734;background:#120d14cc}
 #personal{position:absolute;inset:0;pointer-events:none;color:#b8dfff;text-shadow:0 1px 3px #000b;font:700 2vh Stratum2;z-index:5;--blue:#b8dfff}
 #personal *{box-sizing:border-box}
 #personal .place{position:absolute;top:27.9%;left:1.65%;width:17.45%;text-align:center;font-size:1.93vh;transform:scaleX(1.2)}
 #personal .cash,#personal .number,#personal .reserve,#personal .clock{font-family:Stratum2,sans-serif;font-weight:900;font-variant-numeric:tabular-nums}
 #personal .cash{position:absolute;bottom:2.1%;left:2.6%;font-size:3.56vh;letter-spacing:.04em;transform:scaleX(1.16);transform-origin:left}
 #personal .stripe{position:absolute;bottom:4.7%;width:30%;left:35%;height:1px;background:linear-gradient(90deg,transparent,#aacde69c 15%,#aacde69c 85%,transparent)}
 #personal .number{position:absolute;bottom:2.56%;height:4.15vh;width:4.35%;text-align:center;font-size:3.93vh;line-height:3.6vh;letter-spacing:.045em}
 #personal .number b{display:block;transform:scaleX(1.2)}
 #personal .number:after{content:"";position:absolute;bottom:0;left:0;height:.47vh;width:var(--barWidth);background:currentColor;box-shadow:0 0 3px #000}
 #hp{left:29.25%;background:linear-gradient(transparent 88%,#15202c 88%)}
 #mag{left:66.35%;border-bottom:1px solid #aed2ec}
 #personal .reserve{position:absolute;left:72%;bottom:3.4%;font-size:2.55vh;transform:scaleX(1.14)}
 #personal .reserve:after{content:"";display:inline-block;width:.6vh;height:1.7vh;background:currentColor;border-radius:35% 35% 0 0;transform:rotate(-33deg);margin-left:.9vh}
 #personal .badge{position:absolute;left:47.8%;bottom:1.8%;width:4.4%;height:5.95%;background:#162632db;border:2px solid #cc45a6;border-radius:50%;display:grid;place-items:center;box-shadow:0 0 9px #0f141f95}
 #personal .badge img{width:80%;height:88%}
 #personal img{display:block;filter:brightness(0) invert(89%) sepia(16%) saturate(1150%) hue-rotate(174deg) drop-shadow(0 1px 2px #12203399)}
 #personal .guard{position:absolute;width:2.45%;height:3.98%;left:26.25%;bottom:2.25%;display:grid;place-items:center;font-size:1.55vh}
 .guard svg{position:absolute;width:100%;height:100%;inset:0}
 #personal .grenades{position:absolute;bottom:2.8%;right:1.85%;display:flex;align-items:end;gap:1.35vw}
 #personal .grenades img{height:3.1vh;width:1.85vw;object-fit:contain;transform:scaleX(1.22)}
 #personal .kit{position:absolute;bottom:3.2%;right:16.5%;width:2.6%;height:3.1%}
 #personal .povboard{position:absolute;top:.42%;left:50%;width:max-content;transform:translateX(-50%);display:flex;gap:.25vw;align-items:start}
 .povboard .clock{width:5.85vw;display:grid;grid-template-columns:1fr 1fr;text-align:center;gap:1px;color:#e1eeff}
 .clock time{grid-column:span 2;background:#101419c9;font-size:2.46vh;height:3.1vh}
 .clock b{font-size:2.38vh;line-height:3.1vh;background:#0b141f91}
 .povboard .clock small{font-size:1.52vh;line-height:1.8vh;background:#0b141f6b;display:flex;align-items:center;justify-content:center;gap:.45vh}
 .povboard .clock small:before{content:"";width:.85vh;height:1.2vh;background:currentColor;clip-path:polygon(25% 0,75% 0,84% 29%,70% 41%,100% 56%,100% 100%,0 100%,0 56%,30% 41%,16% 29%)}
 #personal b,.replay .feed b{font-family:Stratum2;font-weight:700}
 #personal .number b,#personal .clock b,.replay .feed b{font-weight:900}
 .replay .feed b{font-size:1.54vh}

 .clock b:nth-child(3),.clock small:last-child{color:#ffe8a9}
 #personal .keys{position:absolute;top:78.05%;left:41.35%;display:grid;grid-template-columns:6.65vh repeat(3,4.7vh);grid-template-rows:repeat(2,4.7vh);gap:.65vh;color:white}
 .keys span,.mouse{display:grid;place-items:center;background:#090e13ad;border:1px solid #ffffff99;border-radius:.4vh;font-size:1.7vh}
 .keys span:nth-child(-n+2){font-size:1.3vh;grid-column:1}
 .keys span:first-child{grid-row:1}.keys span:nth-child(2){grid-row:2}.keys span:nth-child(4){grid-column:2}.keys span:nth-child(5){grid-column:3}.keys span:nth-child(6){grid-column:4}.keys span:nth-child(3){grid-column:3;grid-row:1}
 .keys span:nth-child(n+4){grid-row:2}
 .keys .on,.mouse .on{background:#75de8bde;color:#102619;text-shadow:none}
 #personal .mouse{position:absolute;top:78.45%;left:55.18%;width:3.55%;height:9.1%;border-radius:50%/35%;overflow:hidden;display:flex;align-items:start}
 .mouse i{height:39%;width:50%;border-bottom:1px solid #fffa}
 .mouse i:first-child{border-right:1px solid #fffa}
 #personal .cards{position:absolute;bottom:6%;left:50%;display:flex;justify-content:center;transform:translateX(-50%)}
 #personal .cards img{width:2.1vw;height:4.5vh;border:1px solid #def;border-radius:3px;background:#95caff77;box-shadow:0 0 10px #86caff;filter:none;padding:.55vh;margin:0 -.65vw}
 `
 style.textContent+=`
 #personal:not(.show-input) .keys,#personal:not(.show-input) .mouse{display:none}
 #personal .weapons{position:absolute;bottom:10.5%;right:1.55%;width:13vw;text-align:right;font-size:1.55vh;color:#fff}
 #personal .weapons section{position:relative;display:flex;align-items:center;justify-content:end;gap:1vw;height:5.2vh;background:linear-gradient(90deg,transparent,#0b121740);padding-right:.2vw}
 #personal .weapons img{height:3.45vh;width:6.8vw;object-fit:contain;object-position:right;opacity:.82}
 #personal .weapons section:first-child img{height:4.15vh;width:8vw;opacity:1}
 #personal .weapons section:first-child{background:linear-gradient(90deg,transparent,#0b121780)}
 #personal .weapons span{display:block;margin-right:1.4vw;color:#f8fafc;line-height:1.6vh}
 .viewer .cross{width:${(aim.cl_crosshair_thickness+2)*100/aim.cl_crosshair_screen_height}vh;height:${(aim.cl_crosshair_thickness+2)*100/aim.cl_crosshair_screen_height}vh;transform:translate(-50%,-50%) scaleX(1.333);background:rgb(${aim.cl_crosshaircolor_r},${aim.cl_crosshaircolor_g},${aim.cl_crosshaircolor_b});border:${aim.cl_crosshair_drawoutline}px solid black}
 `
 document.head.append(style)
 const hud=document.createElement('div')
 hud.id='personal'
 const icon=(name,group='ui')=>'/api/icon/'+group+'/'+name+'.svg'
 hud.innerHTML=`<div class="place"></div><div class="cash"></div><div class="stripe"></div>
 <div class="guard"><svg viewBox="0 0 32 28"><path d="M2 5Q16 2 30 5V17Q29 23 16 27Q3 23 2 17Z" fill="#16253577" stroke="currentColor" stroke-width="1.6"/><path d="M8 7Q8 0 16 0Q24 0 24 7H21Q16 4 11 7Z" fill="currentColor"/></svg><b></b></div>
 <div id="hp" class="number"><b></b></div><div id="mag" class="number"><b></b></div><div class="reserve">${meta.reserve??''}</div>
 <div class="cards"></div><div class="badge"><img src="${icon(meta.team===2?'t_logo_1c':'ct_logo_1c')}"></div>
 ${meta.kit?`<img class="kit" src="${icon('defuser','equipment')}">`:''}<div class="grenades"></div>
 <div class="povboard"></div><div class="keys">${['SHIFT','CTRL','W','A','S','D'].map(k=>'<span>'+k+'</span>').join('')}</div><div class="mouse"><i></i><i></i></div>`
 const NAMED={'Desert Eagle':'deagle','Dual Berettas':'elite','Five-SeveN':'fiveseven','Glock-18':'glock','AK-47':'ak47',AUG:'aug',AWP:'awp',FAMAS:'famas',G3SG1:'g3sg1','Galil AR':'galilar',M249:'m249',M4A4:'m4a1','MAC-10':'mac10',P90:'p90','MP5-SD':'mp5sd','UMP-45':'ump45',XM1014:'xm1014','PP-Bizon':'bizon','MAG-7':'mag7',Negev:'negev','Sawed-Off':'sawedoff','Tec-9':'tec9','Zeus x27':'taser',P2000:'hkp2000',MP7:'mp7',MP9:'mp9',Nova:'nova',P250:'p250','SCAR-20':'scar20','SG 553':'sg556','SSG 08':'ssg08','M4A1-S':'m4a1_silencer','USP-S':'usp_silencer','CZ75-Auto':'cz75a','R8 Revolver':'revolver','High Explosive Grenade':'hegrenade',Flashbang:'flashbang','Smoke Grenade':'smokegrenade',Molotov:'molotov','Incendiary Grenade':'incgrenade','Decoy Grenade':'decoy','C4 Explosive':'c4',Karambit:'knife_karambit',Bayonet:'bayonet','M9 Bayonet':'knife_m9_bayonet',Butterfly:'knife_butterfly',Knife:'knife'}
 const held=meta.inventory||[]
 const grenades=held.filter(name=>/Grenade|Flashbang|Molotov/.test(name))
 const guns=held.filter(name=>!/Grenade|Flashbang|Molotov|C4/.test(name))
 const primary=guns.find(name=>!/Knife|Karambit|Bayonet|Daggers|Shadow|Ursus|Navaja|Stiletto|Talon|Classic|Paracord|Survival|Nomad|Skeleton|Kukri|Flip|Gut|Falchion|Bowie|Huntsman|Butterfly/.test(name) && !/Eagle|Berettas|Five-SeveN|Glock|Tec-9|P2000|P250|USP|CZ75|R8|Dual/.test(name)) || guns.find(name=>NAMED[name] && !/knife/.test(NAMED[name]))
 const pistol=guns.find(name=>/Eagle|Berettas|Five-SeveN|Glock|Tec-9|P2000|P250|USP|CZ75|R8|Dual/.test(name))
 const knife=guns.find(name=>/Knife|Karambit|Bayonet|Daggers/.test(name))
 hud.querySelector('.grenades').innerHTML=grenades.map(name=>`<img src="${icon(NAMED[name]||'hegrenade','equipment')}">`).join('')
 const slots=[[primary,1],[pistol,2],[knife,3]].filter(([name])=>name)
 hud.insertAdjacentHTML('beforeend',`<div class="weapons">${slots.map(([name,slot])=>`<section><img src="${icon(NAMED[name]||'knife','equipment')}">${slot}</section>${name===primary?`<span>${name}</span>`:''}`).join('')}</div>`)
 window.addEventListener('keydown',e=>{if(e.code==='KeyK'&&!e.repeat)hud.classList.toggle('show-input')})
 document.querySelector('.viewer').append(hud)
 const el=s=>hud.querySelector(s)
 const keys=[...hud.querySelectorAll('.keys span,.mouse i')]
 const {round,chosen}=state
 el('.povboard').innerHTML='<div class="clock"><time></time><b></b><b></b><small></small><small></small></div>'
 const put=(sel,value)=>{let item=el(sel);if(item.textContent!==String(value))item.textContent=value}
 const counts=el('.clock').querySelectorAll('small')
 const points=el('.clock').querySelectorAll('b')
 const kills=round.about.kills.filter(k=>k.attacker===round.steamId(chosen))
 let cards=-1
 function update(){
  const {tick}=state
  const person=round.player(chosen,tick)
  const sample=data[Math.floor(tick)-meta.start]
  if(!person||!sample)return
  put('.place',person.place);put('.cash','$'+person.money);put('.guard b',person.armor);put('#hp b',person.health);put('#mag b',sample[8])
  el('#hp').style.setProperty('--barWidth',person.health+'%')
  el('#hp').style.color=person.health<60?'#ff6464':''
  el('#mag').style.color=sample[8]<10?'white':''
  keys.forEach((k,i)=>k.classList.toggle('on',!!sample[i]))
  put('.clock time',document.querySelector('.score-clock time').textContent)
  const alive={2:0,3:0}
  round.sides.forEach((side,seat)=>{if((side===2||side===3)&&round.player(seat,tick)?.alive)alive[side]++})
  for(const [i,team] of ['ct','t'].entries()){
   const score=document.querySelector('.score-side.'+team+' b').textContent
   if(points[i].textContent!==score)points[i].textContent=score
   const tally=String(alive[3-i])
   if(counts[i].textContent!==tally)counts[i].textContent=tally
  }
  const n=kills.filter(k=>k.tick<=tick).length
  if(n!==cards){
   cards=n;el('.cards').innerHTML=Array.from({length:n},(_,i)=>`<img style="transform:rotate(${(i-(n-1)/2)*13}deg)" src="${icon('kill')}">`).join('')
  }
  for(const name of document.querySelectorAll('.feed b'))if(meta.aliases?.[name.textContent])name.textContent=meta.aliases[name.textContent]
 }
 const prev=viewer.onFrame
 viewer.onFrame=now=>{prev(now);framePOV();if(state.tick>=meta.end&&state.playing)omarcs.seek(meta.start);update()}
 update()
}
