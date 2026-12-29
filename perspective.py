import sys,json,pathlib
sys.path.insert(0,'lib')
from demoparser2 import DemoParser
from doors import clip, demo_path
spec=clip()
p=DemoParser(str(demo_path(spec['demo'])))
start,end=spec['start'],spec['end']
me=int(spec['steamId'])
mask='CCSPlayerPawn.m_bSpottedByMask'
df=p.parse_ticks([mask,'team_num','is_alive','crosshair_code','player_color','inventory','has_defuser','active_weapon_name'],ticks=list(range(start,end+1)))
own=df[df.steamid.astype(str)==str(me)].sort_values('tick')
side=int(own.team_num.iloc[0])
allies=set(df[df.team_num==side].steamid.astype(str))
visible={}
for t,g in df[(df.team_num!=side)&df.is_alive].groupby('tick'):
 ids=[str(pid) for pid,by in zip(g.steamid,g[mask]) if any(str(i) in allies for i in by)]
 if ids:visible[int(t)]=ids
shots=p.parse_event('fire_bullets')
shots=shots[(shots.user_steamid.astype(str)==str(me))&shots.tick.between(start,end)].sort_values('tick')
assert len(own)==end-start+1
print(own.inventory.iloc[0],len(visible),len(shots))
vm=p.parse_ticks(['CCSPlayerPawn.m_flViewmodelFOV','CCSPlayerPawn.m_flViewmodelOffsetX','CCSPlayerPawn.m_flViewmodelOffsetY','CCSPlayerPawn.m_flViewmodelOffsetZ'],ticks=[start],players=[me]).iloc[0]
viewmodel=[float(vm['CCSPlayerPawn.m_flViewmodelFOV']),float(vm['CCSPlayerPawn.m_flViewmodelOffsetX']),float(vm['CCSPlayerPawn.m_flViewmodelOffsetY']),float(vm['CCSPlayerPawn.m_flViewmodelOffsetZ'])]
inventory=list(own.inventory.iloc[0] or [])
json.dump(dict(id=str(me),start=start,end=end,round=spec['round'],aliases=spec.get('aliases',{}),visible=visible,colors=dict(zip(df.steamid.astype(str),df.player_color)),crosshair=own.crosshair_code.iloc[0],viewmodel=viewmodel,shots=shots[['tick','origin_x','origin_y','origin_z']].values.tolist(),inventory=inventory,kit=bool(own.has_defuser.iloc[0]),weapon=str(own.active_weapon_name.iloc[0]),reserve=spec.get('reserve'),team=side),open('omar/web/local/perspective.json','w'))
