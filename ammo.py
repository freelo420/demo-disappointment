from sync import *
a=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-ss','677','-i',original,'-t','9.5','-vf','crop=76:42:1714:1350,format=gray','-f','rawvideo','-']),np.uint8).reshape(-1,42,76)
v=np.mean(abs(np.diff((a>185).astype(float),axis=0)),axis=(1,2))
peaks=signal.find_peaks(v,distance=4,height=.05)[0]+1
print(peaks, v[peaks-1].round(2))
s=pd.read_pickle('commands.pkl')
shots=s[s.active_weapon_ammo.diff()==-1].tick.to_numpy()
print(shots)
for shift in range(38,48):print(shift, np.round(sum(v[np.rint((shots-73330)*60/64).astype(int)+shift-1]),3))
