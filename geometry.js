import * as T from './three.module.js'
const $=id=>document.getElementById(id)
const [d,counts,buf]=await Promise.all(['demo.json','groups.json','map.bin'].map(async url=>{let r=await fetch(url);return url.endsWith('bin')?r.arrayBuffer():r.json()}))
const scene=new T.Scene(),camera=new T.PerspectiveCamera(73.74,16/9,1,7000),r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
r.setSize(1280,720,false);$('view').prepend(r.domElement);scene.background=new T.Color(0xbfd3df)
camera.up.set(0,0,1)
const mat=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`
attribute vec3 tint; varying vec3 v,c;
void main(){v=position;c=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);}
`,fragmentShader:`
varying vec3 v,c;
void main(){
vec3 n=normalize(cross(dFdx(v),dFdy(v)));
float l=.68+.28*dot(n,normalize(vec3(.4,.55,1.)))+.17*n.z;
vec3 f=v/64.;vec3 grid=abs(fract(f-.5)-.5)/max(fwidth(f),vec3(.00001));
vec3 lines=(1.-smoothstep(vec3(0.),vec3(1.),grid))*(1.-abs(n));
float g=max(lines.x,max(lines.y,lines.z));
float fog=smoothstep(100.,3000.,length(v-cameraPosition));
gl_FragColor=vec4(mix(c*(l-.065*g),vec3(.75,.83,.88),fog*.9),1.);
}`})
let off=0
for(let count of counts){
 const geo=new T.BufferGeometry(),a=new Int16Array(buf,off,count*15),b=new Uint8Array(buf,off,count*30),xyz=new Float32Array(count*9),colors=new Uint8Array(count*9)
 for(let i=0,k=0;i<a.length;i+=5)for(let j=0;j<3;j++,k++){xyz[k]=a[i+j]/4;colors[k]=b[2*i+6+j]}
 geo.setAttribute('position',new T.BufferAttribute(xyz,3));geo.setAttribute('tint',new T.BufferAttribute(colors,3,true));geo.computeBoundingSphere();scene.add(new T.Mesh(geo,mat));off+=30*count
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
function loop(now){if(playing){t=(t+Math.min(100,now-last)*.064*Number($('speed').value))%len;draw(t)}last=now;requestAnimationFrame(loop)}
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
