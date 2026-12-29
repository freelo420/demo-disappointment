import {readFileSync as read,writeFileSync as write,cpSync as copy} from 'node:fs'
const main=read('src/public/main.js','utf8').replace('serve(callTool);','window.localReplay={gameFromFiles,addDemo,seeAs};')
write('src/public/local.js','import {gameFromFiles,addDemo,seeAs} from "./site.js";\n'+main)
const r=await Bun.build({entrypoints:['local','worker','parts','studio','sw','unpacker'].map(x=>'src/public/'+x+'.js'),outdir:'local',naming:'[name].[ext]'})
if(!r.success) throw r.logs
write('local/index.html',read('src/public/index.html','utf8').replace('/main.js','/local.js'))
copy('src/public/studio.html','local/studio.html')
copy('src/fonts','local/fonts',{recursive:true})
write('local/style.css','base shell films home match coach steam viewer replay duel sound public'.split(' ').map(x=>read('src/styles/'+x+'.css','utf8')).join('\n'))

copy('src/crosshair.js','local/crosshair.js')
