# キャラ別装備アイコンのシート画像（3×3・マゼンタ背景）を96x96に切り出す作業用スクリプト（SRC のパスは作業時に書き換える）
import numpy as np, pickle
from PIL import Image
from scipy import ndimage as ndi
A='/mnt/user-data/attachments/31418a13-3116-538f-a41a-c3e7861122d7/'
SRC={'ruby':'78c99185-image.jpg','silia':'88a6f44a-image.jpg','chloe':'a6fe0339-image.jpg','dain':'fadf9aa3-image.jpg','rio':'10fc0ef0-image.jpg'}
M=np.array([255,0,255],float)
def rgba(path):
    a=np.asarray(Image.open(path).convert('RGB'),float)
    d=np.sqrt(((a-M)**2).sum(2)); alpha=np.clip((d-70)/(150-70),0,1)
    af=np.maximum(alpha,1e-3)[...,None]; col=np.clip((a-(1-af)*M)/af,0,255)
    return np.dstack([col,alpha*255]).astype(np.uint8)
def split(img):
    H,W=img.shape[:2]; mask=img[...,3]>40
    for it in (7,5,4,3,2,1,0):
        lab,n=ndi.label(ndi.binary_dilation(mask,iterations=it) if it else mask)
        sz=np.array(ndi.sum(mask,lab,range(1,n+1)))
        if (sz>1500).sum()>=9 and np.sort(sz)[::-1][8]>0.6*np.median(np.sort(sz)[::-1][:9]): break
    print('dil',it,n)
    sizes=ndi.sum(mask,lab,range(1,n+1)); order=np.argsort(sizes)[::-1]
    big=[order[i]+1 for i in range(9)]
    # 小さい成分は最も近い大きい成分へ
    cents={b:ndi.center_of_mass(mask,lab,b) for b in big}
    owner=np.zeros(lab.max()+1,int)
    for l in range(1,n+1):
        if l in big: owner[l]=l
        else:
            c=ndi.center_of_mass(mask,lab,l); owner[l]=min(big,key=lambda b:(cents[b][0]-c[0])**2+(cents[b][1]-c[1])**2)
    ownmap=owner[lab]
    # 並び: 行(y)→列(x)
    cs=sorted(big,key=lambda b:cents[b][0]); rows=[sorted(cs[i*3:(i+1)*3],key=lambda b:cents[b][1]) for i in range(3)]
    res=[]
    for row in rows:
        for b in row:
            m=(ownmap==b)&(lab>0)
            sub=img.copy(); sub[...,3]=np.where(m,img[...,3],0)
            ys,xs=np.where(sub[...,3]>20)
            res.append(Image.fromarray(sub,'RGBA').crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1)))
    return res
def to96(img,fit=90,size=96):
    w,h=img.size; s=fit/max(w,h); nw,nh=max(1,round(w*s)),max(1,round(h*s))
    im=img.resize((nw,nh),Image.LANCZOS); c=Image.new('RGBA',(size,size),(0,0,0,0)); c.alpha_composite(im,((size-nw)//2,(size-nh)//2)); return c
if __name__=='__main__':
    out={}
    for cid,f in SRC.items():
        out[cid]=[to96(x) for x in split(rgba(A+f))]
    S=192; sheet=Image.new('RGBA',(S*9,S*5),(40,40,60,255))
    for i,(cid,l) in enumerate(out.items()):
        for j,im in enumerate(l): sheet.alpha_composite(im.resize((S,S),Image.NEAREST),(j*S,i*S))
    sheet.convert('RGB').save('contact_weapons.png')
    pickle.dump({k:[(i.size,i.tobytes()) for i in v] for k,v in out.items()},open('w.pkl','wb'))
