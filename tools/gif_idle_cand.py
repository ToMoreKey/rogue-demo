from PIL import Image
import numpy as np
dirs={'ruby':'rubygif','stella':'stella_gif','silia':'silia_gif','chloe':'chloe_gif','dain':'dain_gif','rio':'rio_gif'}
for k in ['t3','t4','t5','sailor','blazer','nurse','swim','towel','paleo','yukata']:
    dirs[k+'_ruby']='g_ruby_'+k; dirs[k+'_stella']='gs_'+k; dirs[k+'_silia']='gi_'+k; dirs[k+'_chloe']='gc_'+k
for k in ['t3','t4','t5','swim','gakuran','jinbei']:
    dirs[k+'_dain']='gd_'+k; dirs[k+'_rio']='gr_'+k
def ld(d,i):
    a=np.array(Image.open(f'/tmp/{d}/f{i:02d}.png').convert('RGBA')).astype(float); a[...,:3]*=a[...,3:]/255; return a
def cands(d,th=6.0):
    f0=ld(d,0); out=[0]
    for i in list(range(1,7))+list(range(22,30)):
        if np.abs(ld(d,i)-f0).mean()<th: out.append(i)
    return out
if __name__=='__main__':
    for k,d in dirs.items(): print(k.ljust(14),cands(d))
