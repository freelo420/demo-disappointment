import numpy as np,json,struct,re,zlib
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
f=open('scene.bin','wb')
total=0
for i,n in enumerate(j['nodes']):
 s=n['name'].lower()
 if 'mesh' not in n or re.search('overlay|glass|foliage|billboard|branch|leaf|leaves|decal|chainlink|chicken|skybox|ivy|wiremesh|clip_|tools_|grate|fence_mesh',s):continue
 mat=np.array(n.get('matrix',np.eye(4))).reshape(4,4)@mats.get(i,np.eye(4))
 c=next((color for pattern,color in [('wood|pallet|crate',[168,132,94]),('brick|rust|red_', [173,103,78]),('metal|pipe|trim',[96,122,127]),('tile|plaster',[198,196,171]),('floor|asphalt|road',[118,122,122]),('barrel|container',[68,132,146]),('bark|bush',[96,109,73]) ] if re.search(pattern,s)),[159,162,154])
 c=np.array(c)+(zlib.crc32(s.split('_fragment')[0].encode())%29-14)
 for p in j['meshes'][n['mesh']]['primitives']:
  pos=read(p['attributes']['POSITION']).reshape(-1,3)
  idx=read(p['indices'])
  tri=(pos@mat[:3,:3]+mat[3,:3])[idx].reshape(-1,3,3)
  # Convert glTF to Source units, Z up.
  tri=tri[:,:,[2,0,1]]/.0254
  mask=((tri.max(1)>[-2800,-3200,1300])&(tri.min(1)<[3200,3600,2700])).all(1)
  tri=tri[mask]
  if not len(tri):continue
  out=np.empty((len(tri),3,8),dtype='i2')
  out[:,:,:3]=np.round(tri*4).clip(-32767,32767)
  out.view('u1')[:,:,6:9]=c
  out.view('u1')[:,:,:10].copy().tofile(f)
  total+=len(tri)
print(total)
