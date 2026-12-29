import sys,json,pathlib
sys.path.insert(0,'lib')
from demoparser2 import DemoParser
p=DemoParser(str(next((pathlib.Path.home()/'Downloads').glob('1-3371*.dem'))))
assert p.parse_header()['map_name']=='de_cache'
k=p.parse_event('player_death').query('tick>6000').sort_values('tick')
options=[]
for name,g in k.groupby('attacker_name'):
 t=g.tick.tolist()
 for a,b in zip(t,t[2:]):
  if b-a<430: options.append((b-a,a,b,name))
print(sorted(options)[:8])
_,a,b,name=min(options)
start=a-240
end=b+22
keys=['X','Y','Z','pitch','yaw','health','team_num','duck_amount','active_weapon_name','is_alive']
d=p.parse_ticks(keys,ticks=list(range(start,end+1)))
print(d.tick.min(),d.tick.max(),d.shape)
events=k.query('@start<=tick<=@end')[['tick','attacker_name','user_name','weapon']]
print(events)
players={}
for n,g in d.groupby('name'):
 g=g.drop_duplicates('tick').set_index('tick').sort_index().reindex(range(start,end+1)).ffill().bfill()
 players[n]=json.loads(g[keys].to_json(orient='values',double_precision=4))
json.dump(dict(players=players,pov=name,start=start,end=end,kills=events.values.tolist()),open('public/demo.json','w'))
