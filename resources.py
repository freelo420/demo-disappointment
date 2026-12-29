from pathlib import Path
import struct,sys,os
sys.path.insert(0,'lib')
import texture2ddecoder as tex,lz4.block
import numpy as np
from PIL import Image
CS=Path(os.environ.get('CS2_CONTENT',r'CS2_GAME\csgo'))
def unpack(s,d,i):return struct.unpack_from('<'+s,d,i)
class VPK:
 def __init__(self,file):
  self.path=file
  with file.open('rb') as f:
   sig,ver,n=unpack('III',f.read(28),0)
   assert sig==0x55aa1234 and ver==2
   data=f.read(n)
  self.base=n+28
  self.entries={}
  i=0
  def string():
   nonlocal i
   end=data.index(b'\0',i)
   v=data[i:end].decode()
   i=end+1
   return v
  while ext:=string():
   while folder:=string():
    while name:=string():
     pre,a,o,l=unpack('HHII',data,i+4)
     if ext in ('vtex_c','vmat_c','vmdl_c'):self.entries[folder+'/'+name+'.'+ext]=(a,o,l)
     i+=18+pre
 def read(self,name):
  a,o,l=self.entries[name]
  if a==32767:file=self.path;o+=self.base
  else:file=self.path.with_name(self.path.name.replace('_dir.',f'_{a:03}.'))
  with file.open('rb') as f:
   f.seek(o)
   return f.read(l)
def info(d):
 start,_,_,offset,count=unpack('IHHII',d,0)
 for i in range(8+offset,8+offset+count*12,12):
  name,rel,size=unpack('4sII',d,i)
  if name==b'DATA':break
 a=i+4+rel
 w,h,depth,fmt,n=unpack('HHHBB',d,a+20)
 off,k=unpack('II',d,a+32)
 sizes=None
 for i in range(a+32+off,a+32+off+12*k,12):
  kind,rel,l=unpack('III',d,i)
  if kind==4:
   t=i+4+rel
   flag,rel,nm=unpack('III',d,t)
   sizes=unpack('I'*nm,d,t+4+rel)
 return start,w,h,fmt,n,sizes
if __name__=='__main__':
 print(dir(tex))
 for path in [CS/'maps/de_cache.vpk',CS/'pak01_dir.vpk']:
  v=VPK(path)
  for key in v.entries:
   if key.endswith(('irradiance.vtex_c','direct_light_shadows.vtex_c','painted_concrete_001_color_psd_741d561b.vtex_c')):
    d=v.read(key);print(key,len(d),info(d))
def decode(d,limit):
 start,w,h,fmt,n,sizes=info(d)
 block=8 if fmt in (1,27) else 16
 raw=[max(1,((w>>i)+3)//4)*max(1,((h>>i)+3)//4)*block for i in range(n)]
 if fmt==4:raw=[max(1,w>>i)*max(1,h>>i)*4 for i in range(n)]
 sizes=sizes or raw
 i=0
 while i<n-1 and max(w,h)>>i>limit:i+=1
 offset=start+sum(sizes[i+1:])
 part=d[offset:offset+sizes[i]]
 if len(part)<raw[i]:part=lz4.block.decompress(part,uncompressed_size=raw[i])
 w=max(w>>i,1);h=max(h>>i,1)
 if fmt==4:return Image.frombytes('RGBA',(w,h),part)
 decoder={1:tex.decode_bc1,2:tex.decode_bc3,19:tex.decode_bc6,20:tex.decode_bc7,27:tex.decode_bc4}[fmt]
 return Image.frombytes('RGBA',(w,h),decoder(part,w,h),'raw','BGRA')
def build():
 import json
 bindings=json.load(open('bindings.json'))
 pak=VPK(CS/'pak01_dir.vpk')
 level=VPK(CS/'maps/de_cache.vpk')
 light=decode(level.read('maps/de_cache/lightmaps/irradiance.vtex_c'),4096)
 shadow=decode(level.read('maps/de_cache/lightmaps/direct_light_shadows.vtex_c'),4096)
 print('Light',light.getextrema(),shadow.getextrema(),flush=True)
 light.putalpha(shadow.getchannel('R'))
 layers=[Image.new('RGBA',(512,512),(150,149,140,255)).tobytes()]
 slots={}
 layout=[]
 for name,num,paths,_ in bindings:
  indices=[]
  for key in paths:
   if key not in slots:
    try:
     image=decode(pak.read(key),512)
     slots[key]=len(layers)
     layers.append(image.resize((512,512)).tobytes())
    except Exception as e:
     print(key,e,flush=True)
     slots[key]=0
   indices.append(slots[key])
  indices=indices or [0]
  layout.append([num]+(indices+[indices[0]]*2)[:3]+[int("mesh_overlay" in name)])
 print(len(layers),'layers ready',flush=True)
 skydata=pak.read('materials/de_cache/sky/de_cache_sky_001_exr_c98347d7.vtex_c')
 start,w,h,fmt,n,sizes=info(skydata)
 faces=lz4.block.decompress(skydata[-sizes[0]:],uncompressed_size=w*h*6)
 sky=Image.frombytes('RGBA',(w,h*6),tex.decode_bc6(faces,w,h*6),'raw','BGRA')
 return {'/sky':sky.tobytes(),'/layout' :json.dumps(layout).encode(),'/illumination':light.tobytes(),'/layers':b''.join(layers)}
