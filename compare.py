from sync import *
import sys
sys.path.insert(0,'lib')
import cv2 as cv
cv.setNumThreads(3)
def read(path,start):
 cap=cv.VideoCapture(path)
 cap.set(cv.CAP_PROP_POS_FRAMES,start)
 for i in range(490):
  ok,img=cap.read()
  if not ok:break
  yield cv.resize(cv.cvtColor(img,cv.COLOR_BGR2GRAY),(960,540),interpolation=cv.INTER_AREA)
 cap.release()
def measure(a,b):
 mask=np.zeros_like(a);mask[70:296,200:823]=255
 p=cv.goodFeaturesToTrack(a,350,.008,8,mask=mask)
 if p is None:return
 q,ok,err=cv.calcOpticalFlowPyrLK(a,b,p,None,winSize=(25,25),maxLevel=3)
 z,rev,_=cv.calcOpticalFlowPyrLK(b,a,q,None,winSize=(25,25),maxLevel=3)
 d=(q-p).reshape(-1,2)[((ok*rev).ravel()>0)&(np.linalg.norm((p-z).reshape(-1,2),axis=1)<1.2)]
 if len(d)<16:return
 good=d[np.linalg.norm(d-np.median(d,axis=0),axis=1)<4]
 if len(good)>=15:return [*np.median(good,axis=0),len(good)]
if __name__=='__main__':
 for path in sys.argv[1:]:
  rows=[]
  for i,(a,b) in enumerate(zip(read(original,677*60+42),read(path,0))):
   if i>=160:
    v=measure(a,b)
    if v:rows.append([i,*v])
  df=pd.DataFrame(rows,columns=['frame','x','y','n'])
  df.to_csv(path+'.csv',index=False)
  print(df.groupby(df.frame//40).median().round(2))
