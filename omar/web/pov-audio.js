import {SoundBank,mixSegments} from './src/cs2/sound.js'
import {eyeOf} from './src/stage.js'

// Mix at demo speed, independently of the browser's rendering throughput.
export async function renderAudio(start,seconds){
 const {round,chosen}=window.omarcs.state
 const bank=await new SoundBank().open()
 const tickAt=t=>start+t*64
 const listener=t=>{
  const player=round.ticks.at(chosen,tickAt(t))
  return {at:eyeOf(player),yaw:player.yaw,pitch:player.pitch}
 }
 const audio=await mixSegments(bank,[{round,start:0,seconds,tickAt,viewpoint:chosen,listener,gain:1}],{sampleRate:48000})
 const pcm=new Int16Array(audio.length*2)
 let peak=0
 for(let c=0;c<2;c++){
  const channel=audio.getChannelData(c)
  for(let i=0;i<channel.length;i++){
   peak=Math.max(peak,Math.abs(channel[i]))
   pcm[2*i+c]=Math.round(32767*Math.min(1,Math.max(-1,channel[i])))
  }
 }
 if(!Number.isFinite(peak)||peak<0.005)throw Error('Missing game sound')
 const bytes=new Uint8Array(pcm.buffer)
 let raw=''
 for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384))
 return {pcm:btoa(raw),peak,events:bank.soundsOf(round).filter(s=>s.tick>=start&&s.tick<tickAt(seconds)).length}
}
