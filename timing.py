from sync import *
d=pd.read_pickle('commands.pkl')
q=pd.read_csv(base+'.csv')
t=73330+q.frame*64/60
for key,sign,scale in [('yaw',1,480),('pitch',-1,360)]:
 delta=(np.interp(t+.5,d.tick,d[key])-np.interp(t-.5,d.tick,d[key]))*sign*scale*np.pi/180
 err=q.x if key=='yaw' else q.y
 sel=abs(delta)>4
 print(key,pd.DataFrame(dict(t=t,delta=delta,err=err,lead=err/delta))[sel].round(2).head(12))
 print(np.median((err/delta)[sel]))
