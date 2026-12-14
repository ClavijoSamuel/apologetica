# Uso: python3 scripts/modelos/preparar-cabeza.py cabeza-original.json public/modelos/cabeza.json
# Recorta la cabeza escaneada a cabeza y cuello, la coloca en su sitio y la cuantiza a 16 bits.
import json,base64,numpy as np,sys,gzip
src,dst=sys.argv[1],sys.argv[2]
d=json.load(open(src))
pos=np.frombuffer(base64.b64decode(d['pos']),np.float32).reshape(-1,3)
nor=np.frombuffer(base64.b64decode(d['nor']),np.float32).reshape(-1,3)
uv=np.frombuffer(base64.b64decode(d['uv']),np.float32).reshape(-1,2)
idx=np.frombuffer(base64.b64decode(d['idx']),np.uint16 if d['idx_tipo']==5123 else np.uint32).reshape(-1,3)
CORTE=0.42
mn,mx=pos.min(0),pos.max(0); alto=mx[1]-mn[1]; corte=mn[1]+alto*CORTE
keep=(pos[idx][:,:,1]>corte).all(1); idx=idx[keep]
k=0.255/(mx[1]-corte); cx=(mx[0]+mn[0])/2; cz=(mx[2]+mn[2])/2
p=pos.copy(); p[:,0]-=cx; p[:,1]-=mx[1]; p[:,2]-=cz; p*=k; p[:,1]+=0.118
used=np.unique(idx); remap=np.full(len(pos),-1,np.int64); remap[used]=np.arange(len(used))
p=p[used]; n=nor[used]; u=uv[used]; i=remap[idx].astype(np.uint16)
pmn,pmx=p.min(0),p.max(0)
q=np.round((p-pmn)/(pmx-pmn)*65535).astype(np.uint16)
nq=np.round(np.clip(n,-1,1)*127).astype(np.int8)
umn,umx=u.min(0),u.max(0)
uq=np.round((u-umn)/(umx-umn)*65535).astype(np.uint16)
b=lambda a: base64.b64encode(a.tobytes()).decode()
out={'fuente':d['fuente']+'. Recortada a cabeza y cuello y cuantizada (16 bits) para que pese menos.',
 'formato':2,'pos':b(q),'posMin':pmn.tolist(),'posMax':pmx.tolist(),'nor':b(nq),'uv':b(uq),'uvMin':umn.tolist(),'uvMax':umx.tolist(),'idx':b(i)}
s=json.dumps(out,separators=(',',':'))
open(dst,'w').write(s)
print(len(pos),'->',len(p),'verts;',len(idx),'tris; bytes',len(s),'gz',len(gzip.compress(s.encode(),9)))
