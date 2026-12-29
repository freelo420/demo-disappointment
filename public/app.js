import * as T from './three.module.js'
const $=id=>document.getElementById(id)
const [d,counts,buf,illum,tiles,sky]=await Promise.all(['demo.json','layout','surfaces.bin','illumination','layers','sky'].map(async url=>{
 const res=await fetch(url)
 if(!res.ok){$('hud').textContent='Start the textured viewer using Open Cache Replay.bat';throw Error(url)}
 return ['demo.json','layout'].includes(url)?res.json():res.arrayBuffer()
}))
const scene=new T.Scene(),camera=new T.PerspectiveCamera(73.74,16/9,1,7000),r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
r.setSize(1920,1080,false);$('view').prepend(r.domElement);scene.background=new T.Color(0xc3ddec)
camera.up.set(0,0,1)
const lm=new T.DataTexture(new Uint8Array(illum),4096,4096)
lm.minFilter=lm.magFilter=T.LinearFilter;lm.needsUpdate=true
const atlas=new T.DataArrayTexture(new Uint8Array(tiles),512,512,tiles.byteLength/1048576)
atlas.wrapS=atlas.wrapT=T.RepeatWrapping
atlas.generateMipmaps=true;atlas.minFilter=T.LinearMipmapLinearFilter;atlas.magFilter=T.LinearFilter
atlas.anisotropy=Math.min(8,r.capabilities.getMaxAnisotropy());atlas.needsUpdate=true
const skyMap=new T.DataTexture(new Uint8Array(sky),1024,6144)
skyMap.minFilter=skyMap.magFilter=T.LinearFilter;skyMap.needsUpdate=true
scene.add(new T.Mesh(new T.SphereGeometry(5400,32,16),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{env:{value:skyMap}},
 vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
 fragmentShader:`varying vec3 dir;uniform sampler2D env;
 void main(){
 vec3 d=normalize(vec3(dir.x,dir.y,dir.z)),a=abs(d);
 vec2 p;float f;
 if(a.x>=a.y&&a.x>=a.z){p=vec2(d.x>0.?-d.z:d.z,-d.y)/a.x;f=d.x>0.?0.:1.;}
 else if(a.y>a.z){p=vec2(d.x,d.y>0.?d.z:-d.z)/a.y;f=d.y>0.?2.:3.;}
 else{p=vec2(d.z>0.?d.x:-d.x,-d.y)/a.z;f=d.z>0.?4.:5.;}
 p=clamp(p*.5+.5,.0005,.9995);p.y=(p.y+f)/6.;
 vec3 rgb=texture2D(env,p).rgb;
 gl_FragColor=vec4(pow(rgb*3.6,vec3(.4545)),1.);
 }`
})))
let offset=0
for(const [count,a,b,c,decal] of counts){
 const geo=new T.BufferGeometry(),stream=new T.InterleavedBuffer(new Float32Array(buf,offset,count*12),12)
 for(const [name,n,start] of [['position',3,0],['baseUV',2,3],['lightUV',2,5],['tint',3,7],['blend',2,10]])geo.setAttribute(name,new T.InterleavedBufferAttribute(stream,n,start))
 const mat=new T.ShaderMaterial({side:T.DoubleSide,polygonOffset:!!decal,polygonOffsetFactor:-2,polygonOffsetUnits:-2,transparent:!!decal,depthWrite:!decal,uniforms:{overlay:{value:decal},tiles:{value:atlas},baked:{value:lm},layers:{value:new T.Vector3(a,b,c)}},
 vertexShader:`
 attribute vec2 baseUV,lightUV,blend;
 attribute vec3 tint;
 varying vec3 v,col;
 varying vec2 uv0,uv1,mixers;
 void main(){
 v=position;col=tint;uv0=baseUV;uv1=lightUV;mixers=blend;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
 }`,
 fragmentShader:`
 uniform highp sampler2DArray tiles;
 uniform sampler2D baked;
 uniform vec3 layers;uniform float overlay;
 varying vec3 v,col;
 varying vec2 uv0,uv1,mixers;
 void main(){
 vec3 n=normalize(cross(dFdx(v),dFdy(v)));
 vec4 sample0=texture(tiles,vec3(uv0,layers.x));vec3 base=sample0.rgb;
 vec3 second=texture(tiles,vec3(uv0,layers.y)).rgb;
 vec3 third=texture(tiles,vec3(uv0,layers.z)).rgb;
 base=mix(base,second,smoothstep(.15,.98,mixers.x)*.75);
 base=mix(base,third,smoothstep(.25,1.,mixers.y)*.65);
 vec4 l=texture2D(baked,uv1);
 float sun=max(0.,dot(n,normalize(vec3(.31,-.636,.707))));
 vec3 energy=l.rgb*1.75+vec3(1.,.905,.745)*sun*l.a*1.5+.075;
 if(uv1.x<0.)energy=vec3(.53+.16*n.z+.55*sun);
 vec3 color=base*col*sqrt(energy)*1.04;
 color=pow(color/(1.+.22*color),vec3(1.09));
 float fog=smoothstep(350.,3400.,length(v-cameraPosition));
 gl_FragColor=vec4(mix(color,vec3(.78,.86,.92),fog*.69),overlay>.5?sample0.a:1.);
 }`})
 geo.computeBoundingSphere();scene.add(new T.Mesh(geo,mat));offset+=count*48
}
scene.add(new T.HemisphereLight(0xffffff,0xacc5da,2))
const actors={}
for(let name in d.players){
 if(name===d.pov)continue
 let group=actors[name]=new T.Group();scene.add(group)
 const color=d.players[name][0][6]===d.players[d.pov][0][6]?0x48cbf8:0xff6937
 for(let [x,y,z,w,h,l] of [[0,0,64,12,12,13],[0,0,44,15,22,27],[0,6,16,10,9,32],[0,-6,16,10,9,32],[8,11,49,22,7,8],[8,-11,49,22,7,8],[22,-6,53,30,4,5]]){
 let m=new T.Mesh(new T.BoxGeometry(w,h,l),new T.MeshStandardMaterial({color:x===22?0x202730:color}));m.position.set(x,y,z);group.add(m)}
}
const len=d.end-d.start,rad=Math.PI/180
$('seek').max=len
let t=0,playing=!location.search.includes('still'),last=performance.now()
function draw(t){
 let i=Math.floor(t),u=t-i
 for(let [name,frames] of Object.entries(d.players)){
 let a=frames[i],b=frames[i+1]||a
 const mix=k=>a[k]+(b[k]-a[k])*u
 let yaw=(a[4]+((b[4]-a[4]+540)%360-180)*u)*rad,p=mix(3)*rad
 if(name===d.pov){
 camera.position.set(mix(0),mix(1),mix(2)+64-18*mix(7))
 camera.lookAt(camera.position.clone().add(new T.Vector3(Math.cos(yaw),Math.sin(yaw),-Math.tan(p))))
 $('hud').textContent=name+'    /    '+a[5]+' HP    /    '+a[8]
 }else{
 let g=actors[name];g.visible=!!a[9];g.position.set(mix(0),mix(1),mix(2));g.rotation.z=yaw;g.scale.z=1-.26*mix(7)
 }}
 $('feed').replaceChildren()
 for(let [tick,k,v,w] of d.kills)if(tick<=d.start+i&&tick>d.start+i-240){let el=document.createElement('div');el.textContent=k+'  ·  '+w.toUpperCase()+'  ›  '+v;$('feed').append(el)}
 $('time').textContent=(t/64).toFixed(2)+' / '+(len/64).toFixed(2)+' s';$('seek').value=t
 r.render(scene,camera)
}
function loop(now){if(playing){t=(t+Math.max(0,Math.min(100,now-last))*.064*Number($('speed').value))%len;draw(t)}last=now;requestAnimationFrame(loop)}
$('play').onclick=()=>{playing=!playing;$('play').textContent=playing?'Pause':'Play'}
$('seek').oninput=e=>{playing=false;$('play').textContent='Play';draw(t=+e.target.value)}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('view').requestFullscreen()
onkeydown=e=>{if(e.code==='Space'){e.preventDefault();$('play').click()}}
draw(0);window.draw=draw;requestAnimationFrame(loop)
let xray=false
$('xr').onclick=()=>{
 xray=!xray
 for(const g of Object.values(actors))for(const m of g.children){
 m.material.depthTest=!xray
 m.renderOrder=xray?4:0
 }
 $('xr').textContent=xray?'X-ray on':'X-ray off'
 draw(t)
}
