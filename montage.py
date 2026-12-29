from sync import original,base,subprocess
import sys
pred='donk-Cache-Prediction.mp4'
def make(test=False):
 filters=[]
 for i,(name,col) in enumerate([('CS2 recording   /   TrueView off','e9edf4'),('Browser   /   Baseline','aac7fc'),('Browser   /   Prediction','55e7c2')]):
  filters.extend([f'[{i}:v]setpts=PTS-STARTPTS,setsar=1,split=2[a{i}][b{i}]',
    f'[a{i}]scale=768:432:flags=lanczos[full{i}]',
    f'[b{i}]crop=iw/3:ih/4,scale=768:324:flags=lanczos,setsar=1[zoom{i}]',
    f"[full{i}][zoom{i}]vstack=inputs=2:shortest=1,pad=iw:ih+64:0:64:color=0x10151d,drawtext=fontfile='C\\:/Windows/Fonts/arialbd.ttf':text='{name}':fontsize=27:x=24:y=18:fontcolor=0x{col},drawbox=x=0:y=493:w=iw:h=3:c=0x{col}:t=fill,drawbox=x=0:y=0:w=3:h=ih:c=0x10151d:t=fill[c{i}]"])
 filters.append('[c0][c1][c2]hstack=inputs=3:shortest=1[v]')
 args=['ffmpeg','-hide_banner','-loglevel','error','-y','-ss',str(677.7+(4 if test else 0)),'-i',original]
 for path in [base,pred]:args+=['-ss','4' if test else '0','-i',path]
 args+=['-filter_complex',';'.join(filters),'-map','[v]']
 if test:args+=['-frames:v','1','layout.jpg']
 else:args+=['-map','2:a','-c:a','copy','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','-frames:v','490','donk-comparison.mp4']
 subprocess.run(args,check=True)
if __name__=='__main__':make('--test' in sys.argv)

