from pathlib import Path
from resources import CS,VPK
import subprocess,re,collections,json,numpy as np,struct
h=open('world/maps/de_cache.glb','rb')
h.seek(12)
size=struct.unpack('<I',h.read(4))[0]
h.read(4)
j=json.loads(h.read(size))
h.read(8)
data=h.read()
def read(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']]
 return np.frombuffer(data,{5123:'u2',5125:'u4',5126:'f4',5121:'u1'}[a['componentType']],count=a['count']*(3 if a['type']=='VEC3' else 1),offset=v.get('byteOffset',0)+a.get('byteOffset',0))
mats={}
for n in j['nodes']:
 for child in n.get('children',[]):mats[child]=np.array(n['matrix']).reshape(4,4)

def attr(k):
 a=j['accessors'][k];v=j['bufferViews'][a['bufferView']]
 return np.frombuffer(data,'u1' if a['componentType']==5121 else 'f4',count=a['count']*int(a['type'][-1]),offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],-1)
def material(s):
 s=re.sub(r'^n\d+_lr\d+_agg_(merge|prop)_','',s.split('.')[0])
 return re.sub(r'_\d+_fragment\d+$','',s)
world=subprocess.check_output(['tools/Source2Viewer-CLI.exe','-i',str(CS/'maps/de_cache.vpk'),'-e','vwnod_c','--all']).decode()
tints={}
for block in world.split('m_aggregateMeshes =')[1:]:
 model=re.search(r'm_renderableModel = resource:"([^"]+)',block)
 if not model:continue
 for idx,rgb in enumerate(re.findall(r'm_vTintColor = \[ (\d+, \d+, \d+) \]',block)):
  tints[Path(model[1]).stem+'_fragment'+str(idx)]=np.fromstring(rgb,sep=',')/255
print(len(tints),'fragment tints')
groups=collections.defaultdict(list)
for i,n in enumerate(j['nodes']):
 s=n['name'].lower()
 if 'mesh' not in n or re.search('sheet_glass|foliage|billboard|branch|leaf|leaves|decal|chainlink|chicken|skybox|ivy|wiremesh|clip_|tools_|grate|fence_mesh',s):continue
 mat=np.array(n.get('matrix',np.eye(4))).reshape(4,4)@mats.get(i,np.eye(4))
 for p in j['meshes'][n['mesh']]['primitives']:
  at=p['attributes']
  ids=read(p['indices']).reshape(-1,3)
  xyz=attr(at['POSITION'])[ids]@mat[:3,:3]+mat[3,:3]
  xyz=xyz[:,:,[2,0,1]]/.0254
  mask=((xyz.max(1)>[-850,30,1510])&(xyz.min(1)<[2200,3200,2850])).all(1)
  if not mask.any():continue
  ids=ids[mask].flatten()
  out=np.zeros((len(ids),12),'f4')
  out[:,:3]=xyz[mask].reshape(-1,3)
  if 'TEXCOORD_0' in at:out[:,3:5]=attr(at['TEXCOORD_0'])[ids]
  out[:,5:7]=-1
  for k in ['TEXCOORD_2','TEXCOORD_1']:
   if k in at:
    uv=attr(at[k])[ids]
    if uv.min()>=0 and uv.max()<=1 and (k=='TEXCOORD_2' or '_TEXCOORD_4' not in at):
     out[:,5:7]=uv;break
  out[:,7:10]=attr(at['COLOR_0'])[ids,:3]/255 if 'COLOR_0' in at else 1
  if '_TEXCOORD_4' in at:out[:,10:]=attr(at['_TEXCOORD_4'])[ids,:2]
  if s in tints:out[:,7:10]*=tints[s]
  groups[material(s)].append(out)
v=VPK(CS/'pak01_dir.vpk')
vm={Path(k).stem:k for k in v.entries if k.endswith('.vmat_c')}
def references(package,filters):
 text=subprocess.check_output(['tools/Source2Viewer-CLI.exe','-i',str(package),'-f',filters,'--all'],encoding='utf8',errors='replace')
 for block in re.split(r'(?m)^\[\d+/\d+\] ',text)[1:]:
  model=Path(block.splitlines()[0]).stem
  match=re.search(r'm_material = resource:"([^"]+).vmat"',block)
  if match and model in groups:vm[model]=match[1]+'.vmat_c'
references(CS/'maps/de_cache.vpk','*mesh_overlay*.vmdl_c')
models={Path(k).stem:k for k in v.entries if k.endswith('.vmdl_c')}
references(v.path,','.join(models[k] for k in groups if k not in vm and k in models))
paths=[vm[k] for k in groups if k in vm]
materials={}
for i in range(0,len(paths),100):
 text=subprocess.check_output(['tools/Source2Viewer-CLI.exe','-i',str(v.path),'-f',','.join(paths[i:i+100]),'--all'],encoding='utf8',errors='replace')
 for block in re.split(r'(?m)^\[\d+/\d+\] ',text)[1:]:
  name=Path(block.splitlines()[0]).stem
  cols=dict(re.findall(r'm_name = "g_tColor(\d*)"\s+m_pValue = resource:"([^"]+)"',block))
  rep=re.search(r'RepresentativeTexture = "([^"]+)"',block)
  if not cols and rep:cols['']=rep[1]
  materials[name]=[cols[k]+'_c' for k in sorted(cols) if cols[k]+'_c' in v.entries]
manifest=[]
with open('public/surfaces.bin','wb') as f:
 for name,parts in groups.items():
  a=np.concatenate(parts)
  a.tofile(f)
  manifest.append([name,len(a),materials.get(Path(vm.get(name,name)).stem,[]),int((a[:,5]>=0).sum())])
json.dump(manifest,open('bindings.json','w'))
print(len(groups),len(materials),sum(x[1] for x in manifest),sum(x[3] for x in manifest))
print([(n,l,len(t)) for n,l,t,_ in sorted(manifest,key=lambda x:-x[1])[:35]])
