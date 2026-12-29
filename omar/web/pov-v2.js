async () => {
 const data=await (await fetch('/input.json')).json()
 const {viewer,state}=omarcs
 window.cachePOV=true
 viewer.names=false
 const style=document.createElement('style')
 style.textContent=`
 .viewer .bar,.viewer .team,.viewer .watching,.viewer .back,.replay::after,.hud-score,.cross svg{display:none!important}
 .viewer .cross{width:5px;height:4px;z-index:3;border:1px solid #111;background:white;border-radius:100%}
 .replay .minimap{border-radius:50%;width:17.45vw;height:23.3vh;top:2.2vh;left:1.65vw;border:2px solid #e6f4ffce;background:#312f31ba;filter:brightness(1.15)}
 .replay .feed{top:6.95vh;right:.72vw;gap:.31vh;transform:scaleX(1.18);transform-origin:top right}
 .replay .feed li{height:2.85vh;font:700 1.42vh Arial;padding:0 1.2vh;gap:.66vh;border-radius:.32vh;background:#10131bc9}
 .replay .feed .icon{height:1.42vh}
 .replay .feed .mine{box-shadow:inset 0 0 0 1.6px #b22734;background:#120d14cc}
 #personal{position:absolute;inset:0;pointer-events:none;color:#b8dfff;text-shadow:0 1px 3px #000b;font:bold 2vh Arial;z-index:5;--blue:#b8dfff}
 #personal *{box-sizing:border-box}
 #personal .place{position:absolute;top:27.9%;left:1.65%;width:17.45%;text-align:center;font-size:1.74vh;transform:scaleX(1.2)}
 #personal .cash,#personal .number,#personal .reserve,#personal .clock{font-family:Archivo,Arial,sans-serif;font-weight:840;font-variant-numeric:tabular-nums}
 #personal .cash{position:absolute;bottom:2.1%;left:2.6%;font-size:3.26vh;letter-spacing:.04em;transform:scaleX(1.16);transform-origin:left}
 #personal .stripe{position:absolute;bottom:4.7%;width:30%;left:35%;height:1px;background:linear-gradient(90deg,transparent,#aacde69c 15%,#aacde69c 85%,transparent)}
 #personal .number{position:absolute;bottom:2.56%;height:4.15vh;width:4.35%;text-align:center;font-size:3.63vh;line-height:3.6vh;letter-spacing:.045em}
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
 .povboard .slot{height:5vh;width:3.78vw;background:linear-gradient(130deg,#364350,#101219);border:.34vh solid var(--edge);text-align:center;color:#fff;line-height:4.3vh;font-size:2.35vh;position:relative}
 .povboard .slot.dead{visibility:hidden}
 .povboard .slot i{position:absolute;bottom:-.96vh;height:.42vh;left:-.3vh;background:#f6fbff;box-shadow:0 1px 1px #000}
 .povboard .clock{width:5.85vw;display:grid;grid-template-columns:1fr 1fr;text-align:center;gap:1px;color:#e1eeff}
 .clock time{grid-column:span 2;background:#101419c9;font-size:2.21vh;height:3.1vh}
 .clock b{font-size:2.17vh;line-height:3.1vh;background:#0b141f91}
 .clock small{font-size:1.3vh;padding:.3vh}
 .clock b:nth-child(3),.clock small:last-child{color:#ffe8a9}
 #personal .keys{position:absolute;top:78.05%;left:41.35%;display:grid;grid-template-columns:6.65vh repeat(3,4.7vh);grid-template-rows:repeat(2,4.7vh);gap:.65vh;color:white}
 .keys span,.mouse{display:grid;place-items:center;background:#090e13ad;border:1px solid #ffffff99;border-radius:.4vh;font-size:1.7vh}
 .keys span:nth-child(-n+2){font-size:1.13vh;grid-column:1}
 .keys span:first-child{grid-row:1}.keys span:nth-child(2){grid-row:2}.keys span:nth-child(4){grid-column:2}.keys span:nth-child(5){grid-column:3}.keys span:nth-child(6){grid-column:4}.keys span:nth-child(3){grid-column:3;grid-row:1}
 .keys span:nth-child(n+4){grid-row:2}
 .keys .on,.mouse .on{background:#75de8bde;color:#102619;text-shadow:none}
 #personal .mouse{position:absolute;top:78.45%;left:55.18%;width:3.55%;height:9.1%;border-radius:50%/35%;overflow:hidden;display:flex;align-items:start}
 .mouse i{height:39%;width:50%;border-bottom:1px solid #fffa}
 .mouse i:first-child{border-right:1px solid #fffa}
 #personal .cards{position:absolute;bottom:6%;left:50%;display:flex;justify-content:center;transform:translateX(-50%)}
 #personal .cards img{width:2.1vw;height:4.5vh;border:1px solid #def;border-radius:3px;background:#95caff77;box-shadow:0 0 10px #86caff;filter:none;padding:.55vh;margin:0 -.65vw}
 `
 document.head.append(style)
 const hud=document.createElement('div')
 hud.id='personal'
 const icon=(name,group='ui')=>'/api/icon/'+group+'/'+name+'.svg'
 hud.innerHTML=`<div class="place"></div><div class="cash"></div><div class="stripe"></div>
 <div class="guard"><svg viewBox="0 0 32 28"><path d="M2 5Q16 2 30 5V17Q29 23 16 27Q3 23 2 17Z" fill="#16253577" stroke="currentColor" stroke-width="1.6"/><path d="M8 7Q8 0 16 0Q24 0 24 7H21Q16 4 11 7Z" fill="currentColor"/></svg><b></b></div>
 <div id="hp" class="number"><b></b></div><div id="mag" class="number"><b></b></div><div class="reserve">3</div>
 <div class="cards"></div><div class="badge"><img src="${icon('ct_logo_1c')}"></div>
 <img class="kit" src="${icon('defuser','equipment')}"><div class="grenades"><img src="${icon('flashbang','equipment')}"><img src="${icon('hegrenade','equipment')}"></div>
 <div class="povboard"></div><div class="keys">${['SHIFT','CTRL','W','A','S','D'].map(k=>'<span>'+k+'</span>').join('')}</div><div class="mouse"><i></i><i></i></div>`
 document.querySelector('.viewer').append(hud)
 const el=s=>hud.querySelector(s)
 const keys=[...hud.querySelectorAll('.keys span,.mouse i')]
 const colors=['#c544a1','#ee963f','#23b2a1','#eed54c','#81b7ea']
 const {round,chosen}=state
 const colorByName={'PLAYER':0,'Magnojezzz':1,Monmolludy:2,olaffko:3,'do-':4,immortaIsoul:0,'FPS-':1,wbeko:2,wilgi:3,Vej:4}
 const seats=[]
 const board=el('.povboard')
 for(const side of [3,2]){
  if(side===2)board.insertAdjacentHTML('beforeend','<div class="clock"><time></time><b></b><b></b><small></small><small></small></div>')
  const order=side===3?[0,1,2,3,4]:[2,3,4,0,1]
  const rank=i=>order.indexOf(colorByName[round.match.players[i].name])
  const ids=round.sides.map((s,i)=>s===side?i:-1).filter(i=>i>=0).sort((a,b)=>rank(a)-rank(b))
  ids.forEach((seat,index)=>{
   const node=document.createElement('div')
   node.className='slot'
   node.style.setProperty('--edge',colors[colorByName[round.match.players[seat].name]??index])
   node.textContent=seat===chosen?'D':round.match.players[seat].name.replace(/[^a-z0-9]/gi,'').slice(0,2).toUpperCase()
   node.append(document.createElement('i'))
   board.append(node);seats.push({node,seat,side})
  })
 }
 const put=(sel,value)=>{let item=el(sel);if(item.textContent!==String(value))item.textContent=value}
 const counts=el('.clock').querySelectorAll('small')
 const points=el('.clock').querySelectorAll('b')
 const kills=round.about.kills.filter(k=>k.attacker===round.steamId(chosen))
 let cards=-1
 function update(){
  const {tick}=state
  const person=round.player(chosen,tick)
  const sample=data[Math.floor(tick)-73330]
  if(!person||!sample)return
  put('.place',person.place);put('.cash','$'+person.money);put('.guard b',person.armor);put('#hp b',person.health);put('#mag b',sample[8])
  el('#hp').style.setProperty('--barWidth',person.health+'%')
  el('#hp').style.color=person.health<60?'#ff6464':''
  el('#mag').style.color=sample[8]<10?'white':''
  keys.forEach((k,i)=>k.classList.toggle('on',!!sample[i]))
  put('.clock time',document.querySelector('.score-clock time').textContent)
  const alive={2:0,3:0}
  for(const {node,seat,side} of seats){
   const info=round.player(seat,tick)
   node.classList.toggle('dead',!info?.alive)
   if(info?.alive)alive[side]++
   node.lastChild.style.width=(side===3?info?.health||0:0)+'%'
  }
  for(const [i,team] of ['ct','t'].entries()){
   const score=document.querySelector('.score-side.'+team+' b').textContent
   if(points[i].textContent!==score)points[i].textContent=score
   const tally='♟ '+alive[3-i]
   if(counts[i].textContent!==tally)counts[i].textContent=tally
  }
  const n=kills.filter(k=>k.tick<=tick).length
  if(n!==cards){
   cards=n;el('.cards').innerHTML=Array.from({length:n},(_,i)=>`<img style="transform:rotate(${(i-(n-1)/2)*13}deg)" src="${icon('kill')}">`).join('')
  }
  for(const name of document.querySelectorAll('.feed b'))if(name.textContent==='PLAYER')name.textContent='donk'
 }
 const prev=viewer.onFrame
 viewer.onFrame=now=>{prev(now);if(state.tick>=73852&&state.playing)omarcs.seek(73330);update()}
 update()
}
