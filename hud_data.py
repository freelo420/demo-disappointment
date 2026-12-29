import sys,json,pathlib
sys.path.insert(0,'lib')
from demoparser2 import DemoParser
from doors import clip, demo_path
spec=clip()
p=DemoParser(str(demo_path(spec['demo'])))
fields=['is_walking','duck','FORWARD','LEFT','BACK','RIGHT','FIRE','RIGHTCLICK','active_weapon_ammo']
fields[1]='DUCK'
q=p.parse_ticks(fields,ticks=list(range(spec['start'],spec['end']+1)),players=[int(spec['steamId'])]).sort_values('tick')
assert len(q)==spec['end']-spec['start']+1
q[fields].to_json('omar/web/local/input.json',orient='values')
print(q[fields].sum())
