import numpy as np,pandas as pd, subprocess
from scipy import signal
original=r'CS2_GAME\csgo\a9ef6c90-6403-4ba4-ab56-7d5fe51d8359\donk demo.mp4'
base='donk-Cache-PlayerPOV.mp4'
def snd(f,start,dur):
 a=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-ss',str(start),'-i',f,'-t',str(dur),'-ac','1','-ar','12000','-f','f32le','-']),np.float32)
 return signal.sosfilt(signal.butter(4,2000,fs=12000,btype='high',output='sos'),a)
if __name__=='__main__':
 a,b=snd(original,676,12),snd(base,0,8.16)
 for n in [1,24,120]:
  def envelope(x):return x if n==1 else np.sqrt(np.mean(x[:len(x)//n*n].reshape(-1,n)**2,axis=1))
  c=signal.correlate(envelope(a),envelope(b),'valid')
  print(n,676+np.argmax(c)*n/12000)
 d=pd.read_pickle('commands.pkl')
 print(d[d.active_weapon_ammo.diff()!=0].tick.tolist())
 for h in [a,b]:
  z=np.std(h[:len(h)//120*120].reshape(-1,120),axis=1)
  print(signal.find_peaks(z,distance=8,prominence=z.max()*.22)[0]/100)
 print(pd.Series([i['player_tick_count']-r.tick for r in d.itertuples() for i in r.usercmd_input_history]).value_counts().head())
