async () => {
 const {viewer,state}=omarcs, {angles,moves,id}=await (await fetch('/commands.json')).json()
 const round=state.round, seat=state.chosen
 if(round.steamId(seat)!==id || round.number!==povData.round) throw Error('Prediction track mismatch')
 const rad=Math.PI/180, wrap=x=>((x+540)%360)-180
 const input=new Map(moves.map(([t,f,l])=>[t,[f,l]]))
 const track=round.detail.players[id].punch
 const impulses=povData.shots.map(([t],i)=>{
   const j=track.findIndex(([at])=>at===t)
   const prev=track[j-1], cur=track[j]
   // A reset can omit the first base angle. Approximate the opening AK impulse.
   if(!cur || !i || t-povData.shots[i-1][0]>32)return [t,-1,-.43]
   const decay=prev?Math.exp(-4.5*(t-prev[0])/64):0
   const impulse=k=>cur[1][k]-(prev?.[1][k]??0)*decay
   return [t,Math.max(-1.6,Math.min(-.8,impulse(3)*.056)),impulse(4)*.045]
 })
 function sample(t){
   let lo=0,hi=angles.length
   while(lo<hi){const m=(lo+hi)>>1;if(angles[m][0]<=t)lo=m+1;else hi=m}
   const a=angles[lo-1],b=angles[lo]
   if(!a||!b||b[0]-a[0]>1)return null
   const u=(t-a[0])/(b[0]-a[0])
   return [a[1]+u*(b[1]-a[1]),a[2]+u*wrap(b[2]-a[2]),a[3]+u*(b[3]-a[3])]
 }
 // In player-time playback, draw remote actors at the corresponding render time.
 const pose=viewer.pose.bind(viewer)
 viewer.pose=(player,centre,...rest)=>{
   const t=viewer.tick
   const gap=player===seat && state.round===round && t>=povData.start && t<=povData.end && sample(t)?.[2]
   if(!window.remoteClock || !(gap>0 && gap<8))return pose(player,centre,...rest)
   return pose(player,centre,other=>other===seat?t:t-gap)
 }
 const eye=viewer.eye.bind(viewer)
 viewer.eye=(player,fov,kick=[])=>{
   eye(player,fov,kick)
   const t=viewer.tick
   if(player!==seat||state.round!==round||t<povData.start||t>povData.end)return
   const aim=sample(t+.33), now=round.ticks.at(seat,t)
   if(!aim||!now?.health)return
   let [pitch,yaw]=aim
   for(const [at,x,y] of impulses){
     const age=t-at+1.95
     if(age<0||age>7)continue
     const weight=Math.min(1,age*2)*(1-age/7)
     pitch+=weight*x;yaw+=weight*y
   }
   const [down=0,left=0,roll=0]=kick
   viewer.camera.rotation.set(-(pitch+down)*rad,(yaw+left)*rad+Math.PI,-roll*rad,'YXZ')
   // Short planar prediction from measured velocity and local movement intent.
   // Keep server height, shot-origin anchors and all other players unchanged.
   const last=round.ticks.at(seat,t-1),cmd=input.get(Math.ceil(t))
   if(!last||!cmd)return
   const [f,l]=cmd,a=aim[1]*rad,c=Math.cos(a),s=Math.sin(a)
   const vx=now.origin[0]-last.origin[0],vy=now.origin[1]-last.origin[1]
   if(Math.hypot(vx,vy)>4.5||Math.abs(now.origin[2]-last.origin[2])>.5)return
   const dt=.33,accel=.26*dt/Math.max(1,Math.hypot(f,l))
   viewer.camera.position.x+=.0254*dt*(vy+accel*(s*f+c*l))
   viewer.camera.position.z+=.0254*dt*(vx+accel*(c*f-s*l))
 }
 return ['Input samples',angles.length,'Shot impulses',impulses.length]
}
