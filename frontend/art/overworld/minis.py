import sys, os
from PIL import Image
from collections import Counter
def lum(c): return 0.3*c[0]+0.59*c[1]+0.11*c[2]
def components(im):
    W,H=im.size; px=im.load(); seen=set(); comps=[]
    for y in range(H):
        for x in range(W):
            if px[x,y][3]>128 and (x,y) not in seen:
                st=[(x,y)]; seen.add((x,y)); c=[]
                while st:
                    a,b=st.pop(); c.append((a,b))
                    for dx,dy in ((1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1)):
                        n=(a+dx,b+dy)
                        if 0<=n[0]<W and 0<=n[1]<H and n not in seen and px[n][3]>128: seen.add(n); st.append(n)
                comps.append(c)
    return comps
def mini(src_path, dst, f=None, tall=24, wide=28):
    im=Image.open(src_path).convert('RGBA'); px=im.load()
    comps=components(im); big=max(len(c) for c in comps)
    for c in comps:
        if len(c) < max(12, big*0.02):
            for p in c: px[p]=(0,0,0,0)
    # drop the ground shadow: semi-transparent or grey rows at the bottom
    for y in range(im.height):
        for x in range(im.width):
            if px[x,y][3]<200: px[x,y]=(0,0,0,0)
    bb=im.getbbox(); im=im.crop(bb); W,H=im.size; px=im.load()
    if f is None: f=max(2.0, H/tall, W/wide)
    import math
    ow,oh=math.ceil(W/f),math.ceil(H/f)
    out=Image.new('RGBA',(ow+2,oh+2),(0,0,0,0)); o=out.load()
    for by in range(oh):
        for bx in range(ow):
            ys=range(int(by*f),min(H,max(int(by*f)+1,int((by+1)*f)))); xs=range(int(bx*f),min(W,max(int(bx*f)+1,int((bx+1)*f))))
            cols=[px[x,y][:3] for y in ys for x in xs if px[x,y][3]>128]
            if not cols or len(cols) < (len(ys)*len(xs))/2: continue
            cnt=Counter(cols); mean=sum(lum(c) for c in cols)/len(cols)
            # details (eyes, mouths, highlights) win over flat fill when they are a real part of the block
            def score(c, n):
                d=abs(lum(c)-mean)/255
                return n*(1+4*d) if n>=2 else n
            c=max(cnt.items(), key=lambda kv: score(*kv))[0]
            o[bx+1,by+1]=c+(255,)
    # eyes: a bright catch-light wrapped in dark pixels; stamped back in so faces stay faces
    src=Image.open(src_path).convert('RGBA').crop(bb); sp=src.load(); eyes=[]
    for y in range(1,H-1):
        for x in range(1,W-1):
            if sp[x,y][3]<200 or lum(sp[x,y])<235: continue
            ring=[sp[x+dx,y+dy] for dx in (-1,0,1) for dy in (-1,0,1) if dx or dy]
            darks=[c for c in ring if c[3]>200 and lum(c)<60]
            if len(darks)>=3 and not any(abs(x-ex)<5 and abs(y-ey)<5 for ex,ey,_ in eyes): eyes.append((x,y,min(darks,key=lum)))
    for x,y,dark in eyes:
        ex,ey=int((x+1)/f)+1,int((y+1)/f)+1
        for (qx,qy) in ((ex,ey),(ex,ey+1)):
            if 0<=qx<out.width and 0<=qy<out.height and o[qx,qy][3]: o[qx,qy]=dark[:3]+(255,)
    # a darker rim, so the silhouette reads on any ground
    rim=Image.new('RGBA',out.size,(0,0,0,0)); r=rim.load()
    for y in range(out.height):
        for x in range(out.width):
            if o[x,y][3]: continue
            ns=[o[x+dx,y+dy] for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)) if 0<=x+dx<out.width and 0<=y+dy<out.height and o[x+dx,y+dy][3]]
            if ns: c=Counter([n[:3] for n in ns]).most_common(1)[0][0]; r[x,y]=(int(c[0]*.35)+10,int(c[1]*.35)+8,int(c[2]*.35)+20,255)
    rim.alpha_composite(out); rim.save(dst)
if __name__=='__main__':
    for a in sys.argv[1:]: s,d=a.split('='); mini(s,d)
