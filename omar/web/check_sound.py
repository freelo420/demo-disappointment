from pathlib import Path
import numpy as np,subprocess,sys
root=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(root/'lib'))
from demoparser2 import DemoParser
demo=next((Path.home()/'Downloads').glob('YOUR_DEMO.dem'))
d=DemoParser(str(demo))
fire=d.parse_event('weapon_fire')
ticks=fire[(fire.user_steamid.astype(str)=='STEAM_ID') & fire.tick.between(73330,73852)].tick.to_numpy()
src=sys.argv[1] if len(sys.argv)>1 else str(root/'donk-Cache-PlayerPOV.mp4')
pcm=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',src,'-vn','-ar','48000','-ac','2','-f','f32le','-']),'f4').reshape(-1,2)
print('duration',len(pcm)/48000,'peak',abs(pcm).max(),'RMS channels',np.sqrt(np.mean(pcm**2,axis=0)),'stereo difference',np.std(pcm[:,0]-pcm[:,1]))
assert np.isfinite(pcm).all() and len(ticks)>0 and np.std(pcm[:,0]-pcm[:,1])>.0001
print('Donk fire events',len(ticks))
for t in ticks[np.r_[True,np.diff(ticks)>12]]:
 i=round((t-73330)*750)
 def rms(x):return round(float(20*np.log10(1.e-8+np.sqrt(np.mean(x*x)))),2)
 print('tick',t,'seconds',round(i/48000,3),'dB before',rms(pcm[i-2400:i]),'after',rms(pcm[i:i+2400]))
