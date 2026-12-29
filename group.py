import numpy as np,json
a=np.fromfile('scene.bin','i2').reshape(-1,3,5)
c=np.floor(a[:,:,:3].mean(1)/1600).astype(int)
keys=(c[:,0]+40)*100+c[:,1]+40
u,n=np.unique(keys,return_counts=True)
a[keys.argsort()].tofile('public/map.bin')
json.dump(n.tolist(),open('public/groups.json','w'))
d=json.load(open('public/demo.json'))
for t in [0,240,405,500]: print(d['players'][d['pov']][t])
