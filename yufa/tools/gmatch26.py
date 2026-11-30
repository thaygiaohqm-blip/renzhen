import json,re,collections
rows=json.load(open('data/hsk26/g26raw.json')); pats=json.load(open('data/hsk26/pats2021.json'))
def norm(s): return re.sub(r'\s+','',s or '')
AFF={'前缀','后缀','类前缀','类后缀'}
SJ={'句型','句类','特殊句型','特殊句式','复句','简单复句','多重复句'}
g=c=d='';out=[]
for r in rows:
    r0,r1,r2,r3=r['raw']
    if r0: g=norm(r0); c=''; d=''
    if r1: c=norm(r1); d=''
    if r2: d=norm(r2)
    gg=g
    if c in SJ: gg='句子的类型'
    if g=='语素' and c and c not in AFF: gg='词类'
    cc,dd=c,d
    if d in ('基本结构类型','其他结构类型') and g!='短语': gg,cc='短语','结构类型'
    if gg=='句子的类型' and re.search(r'(字句|存现句|比较句|兼语句|双宾语句|被动句|连动句|的”句|句子)\d?$',d) : cc='特殊句型'
    out.append({'lv':r['lv'],'p':r['p'],'g':gg,'c':cc,'d':dd,'t':norm(r3),'i':len(out)})
_s=[o['i'] for o in out if o['lv']==7 and o['g']=='句子的类型'][0]
for o in out:
    if o['lv']==7 and 483<=o['i']<_s:
        o['g'],o['c']='短语','固定短语'; o['d']='四字格' if o['i']<=497 else ''
def nz(s):
    s=s.replace('／','/').replace('（','(').replace('）',')').replace('…','').replace('.','').replace('，',',').replace('：',':').replace('；',';').replace('、',',')
    s=re.sub(r'\(\d+\)','',s); s=re.sub(r'[0-9]','',s)
    return s
def toks(s):
    s=nz(s)
    return {x for x in re.split(r'[,;:。\s]+',s) if x}
PT=[(p,toks(p['p']),nz(p['p'])) for p in pats]
def best(o):
    T=toks(o['t']); full=nz(o['t'])
    if not full:
        # chỉ có tên (d hoặc c)
        key=nz(o['d'] or o['c'])
        for p,pt,pf in PT:
            if nz(p['d'])==key or key in pt: return p,1.0,0,0
        return None,0,0,0
    bs=(None,0,0,0)
    for p,pt,pf in PT:
        if not pt: continue
        ov=len(T&pt); cov=ov/len(T); pc=ov/len(pt)
        if full and (full==pf): cov,pc=1.0,1.0
        elif len(full)>=4 and ((full in pf) or (len(pf)>=4 and pf in full and len(pf)>=len(full)*.6)): cov=max(cov,.8); pc=max(pc,.6)
        s=cov+.1*pc+(.15 if (p['c']==o['c'] and p['d']==o['d']) else 0)+(.05 if p['lv']==o['lv'] else 0)
        if s>bs[1]: bs=(p,s,cov,pc)
    return bs
if __name__=='__main__':
    res=[(o,)+tuple(best(o)) for o in out]
    ok=[r for r in res if r[1] is not None and r[3]>=.5]
    print(len(out),len(ok)); 
    un=[r for r in res if not(r[1] is not None and r[3]>=.5)]
    print(collections.Counter(r[0]['g'] for r in un)); print(collections.Counter(r[0]['lv'] for r in un))
    for r in un[:40]: print(r[0]['lv'],r[0]['g'],r[0]['c'],r[0]['d'],'|',r[0]['t'][:40])
    used={r[1]['id'] for r in ok}; print('2021 unused',len(pats)-len(used))
