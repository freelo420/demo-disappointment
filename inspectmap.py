import json,struct,glob
for f in glob.glob('world/maps/*.glb'):
 h=open(f,'rb');h.seek(12);size=struct.unpack('<I',h.read(4))[0];h.read(4);j=json.loads(h.read(size));print(f,h.seek(0,2),len(j['meshes']),len(j['nodes']),len(j.get('materials',[])),str(j['nodes'][:2])[:400],str(j['meshes'][0])[:450],str(j.get('materials',[])[:2])[:200]);print(str(j['accessors'][:2])[:500])
