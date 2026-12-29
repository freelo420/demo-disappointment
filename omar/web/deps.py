import pathlib as path,urllib.request as url,tarfile,io,hashlib,base64,re
P=path.Path
for name,ver in [('three','0.182.0'),('mediabunny','1.66.8'),('@mediabunny/aac-encoder','1.66.8')]:
 d=url.urlopen('https://registry.npmjs.org/'+name+'/-/'+name.split('/')[-1]+'-'+ver+'.tgz').read()
 assert base64.b64encode(hashlib.sha512(d).digest()).decode() in P('bun.lock').read_text()
 with tarfile.open(fileobj=io.BytesIO(d)) as t:
  for m in t:
   if not m.isfile():continue
   m.name=m.name.removeprefix('package/')
   t.extract(m,'node_modules/'+name,filter='data')
 print(name)
