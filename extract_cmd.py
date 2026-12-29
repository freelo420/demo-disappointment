exec(open('hud_data.py').read().split('fields=')[0])
from doors import clip
spec=clip()
start,end=spec['start'],spec['end']
d=p.parse_ticks(['usercmd_input_history','usercmd_viewangle_x','usercmd_viewangle_y','pitch','yaw','usercmd_forward_move','usercmd_left_move','X','Y','Z','duck_amount','active_weapon_ammo'],ticks=list(range(start-30,end+28)),players=[int(spec['steamId'])]).sort_values('tick')
d.to_pickle('commands.pkl')
import numpy as np
from pathlib import Path
def stamp(h):return h['player_tick_count']+h['player_tick_fraction']
rows=list(d.itertuples())
samples=[]
for r,n in zip(rows,rows[1:]):
 a,b=r.usercmd_input_history,n.usercmd_input_history
 if not a or not b or n.tick!=r.tick+1:continue
 span=stamp(b[0])-stamp(a[0])
 if not .4<span<1.6:continue
 for h in a:
  u=(stamp(h)-stamp(a[0]))/span
  if 0<=u<1:samples.append([round(r.tick-1+u,5),h['x'],h['y'],round(stamp(h)-h['render_tick_count']-h['render_tick_fraction'],5)])
assert all(a[0]<b[0] for a,b in zip(samples,samples[1:]))
print(len(samples))
Path('omar/web/local/commands.json').write_text(json.dumps(dict(id=str(rows[0].steamid),start=start,end=end,angles=samples,moves=[[r.tick,r.usercmd_forward_move,r.usercmd_left_move] for r in rows if np.isfinite(r.usercmd_forward_move+r.usercmd_left_move)]),allow_nan=False))
