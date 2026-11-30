#!/usr/bin/env python3
"""Dựng lại Super Cihui theo HSK 3.0 bản 2026 (11.000 từ: 300/200/500/1000/1600/1800/5600).
Nguồn: data/hsk26/hsk2026.json (đại cương 2026), web2021.json.gz (dữ liệu bản 2021 đang dùng),
match.json (ghép từ 2026 với mục từ 2021). Mục 2021 không còn trong đại cương 2026 được giữ lại ở tab "Mở rộng" (hx).
Chạy: cd cihui/tools && python3 build26.py"""
import json,gzip,re,glob,collections
from pypinyin import pinyin,Style
SRC='/home/claude/src'; OUT='../data'; D='data/hsk26/'
new=json.load(open(D+'hsk2026.json')); match=json.load(open(D+'match.json'))
web=json.load(gzip.open(D+'web2021.json.gz','rt',encoding='utf8'))
hv={}
for f in glob.glob('../../hanzi/data/k*.js'):
    t=open(f,encoding='utf-8').read(); t=t[t.index(',[')+1:t.rindex(')')]
    for r in json.loads(t): hv[r['k']]=(r['hv'],r['m'])
comp=collections.defaultdict(list)
for e in json.load(open(SRC+'/complete.json')): comp[e['simplified']].append(e)
TONE=str.maketrans('āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüńňḿ','aaaaeeeeiiiioooouuuuvvvvvnnm')
def plain(s): return s.lower().translate(TONE)
H=re.compile(r'[㐀-鿿]')
def split_syl(w,py):
    n=sum(1 for c in w if H.match(c))
    for e in comp.get(w,[]):
        for f in e['forms']:
            s=f['transcriptions']['pinyin'].replace('’',"'").split()
            if len(s)==n and plain(''.join(s)).replace("'",'')==plain(py).replace("'",'').replace(' ','').replace('·','').replace('-',''): return s
    p=[x[0] for x in pinyin(w,style=Style.TONE,heteronym=False)]
    if len(p)==n and plain(''.join(p))==plain(py).replace("'",'').replace(' ','').replace('-',''): return p
    p2=[x[0] for x in pinyin(re.sub(r'[^㐀-鿿]','',w),style=Style.TONE,heteronym=False)]
    s=py.replace("'",' ').replace('’',' ').replace('-',' ').split()
    if len(s)==n: return s                      # pinyin của đại cương đã tách âm tiết sẵn
    return None
def dp_syl(w,py):
    cs=[c for c in w if H.match(c)]
    s=re.sub(r"[\s'’\-·]",'',py).lower()
    def go(i,pos):
        if i==len(cs): return [] if pos==len(s) else None
        c=cs[i]
        cand=[x[0] for x in pinyin(c,style=Style.TONE,heteronym=True)]+(['r'] if c=='儿' else [])+(['er','ér','ěr'] if c=='儿' else [])
        for x in sorted(set(cand),key=len,reverse=True):
            xl=x.lower()
            if s.startswith(xl,pos):
                r=go(i+1,pos+len(xl))
                if r is not None: return [x]+r
        return None
    return go(0,0)
def ruby(w,py):
    s=split_syl(w,py) or dp_syl(w,py)
    if s:
        out=[];i=0
        for c in w:
            if H.match(c): out.append(f'{c}[{s[i]}]'); i+=1
            else: out.append(c)
        return ''.join(out),True
    return (f'{w}[{py}]' if H.search(w) else w),False
BAD=re.compile(r'^(surname|variant of|old variant|erhua variant|abbr\. for|also pr\.|\(loanword\))',re.I)
def gloss(w):
    best=''
    for e in comp.get(w,[]):
        for f in e['forms']:
            m=[x for x in f['meanings'] if x and not BAD.match(x)]
            if m: return '; '.join(m[:3])
            if not best and f['meanings']: best=f['meanings'][0]
    return best
VI={}
for f in glob.glob('data/vi-h*.txt'):
    for ln in open(f,encoding='utf-8'):
        p=ln.rstrip('\n').split('|',2)
        if len(p)==3: VI[(p[0],p[1])]=p[2]
EX={}
for f in glob.glob('data/ex-h*.txt'):
    for ln in open(f,encoding='utf-8'):
        p=ln.rstrip('\n').split('|',3)
        if len(p)==4: EX[(p[0],p[1])]=(p[2],p[3])
def sruby(t):
    out=[]
    for seg in re.findall(r'[㐀-鿿]+|[^㐀-鿿]+',t):
        if H.match(seg[0]):
            for c,p in zip(seg,pinyin(seg,style=Style.TONE)): out.append(f'{c}[{p[0]}]')
        else: out.append(seg)
    return ''.join(out)
PM={'名':'n','动':'v','形':'adj','副':'adv','量':'m','连':'conj','代':'pron','助':'aux','数':'num','介':'prep','后缀':'suffix','前缀':'prefix','叹':'intj','拟声':'phonetic','数量':'num,m','叹词':'intj'}
IC={'n':'n','v':'v','a':'adj','d':'adv','m':'num','q':'m','r':'pron','p':'prep','c':'conj','u':'aux','e':'intj','y':'aux','o':'intj','h':'prefix','k':'suffix'}
def posof(pos,w):
    out=[]
    for x in re.split(r'[、,，/ ]+',pos.replace('（','').replace('）','')):
        c=PM.get(x.strip())
        if c: out+= c.split(',')
    out=list(dict.fromkeys(out))
    if out: return ','.join(out)
    for e in comp.get(w,[]):
        for x in e.get('pos',[]):
            c=IC.get(x[0])
            if c: return c
    return 'exp'
def lvnum(s):
    s=re.sub(r'（.*','',s)
    return 7 if s.startswith('7') else int(s)
def mk_new(e):
    w,py=e['wc'],e['py']
    rb,ok=ruby(w,py)
    chars=[c for c in w if H.match(c)]
    hvs=[hv[c][0] for c in chars if c in hv and hv[c][0] not in('—','')]
    hvs=' '.join(hvs) if len(hvs)==len(chars) else ''
    ex=EX.get((w,py))
    return {'w':rb,'r':py,'rm':plain(py).replace(' ',' '),'p':posof(e['pos'],w),'hv':hvs,'vi':VI.get((w,py),''),'en':gloss(w),'alt':[],'c':'','cr':'','cv':'',
            'e':sruby(ex[0]) if ex else '','ev':ex[1] if ex else '','sid':f"N{e['n']:05d}"},ok
def fix(it):
    w=it['w']
    m=re.fullmatch(r'([^\[\]（）()]+)\[([^\]]+)\]',w)
    if m and len(re.findall(H,m.group(1)))>=2:
        rb,ok=ruby(m.group(1),it['r'])
        if ok: it['w']=rb; stat['reruby']+=1
    return it
by=collections.defaultdict(list); used=set(); stat=collections.Counter()
for e,i in match:
    lv=lvnum(e['lv'])
    if i is not None:
        it=dict(web[i]); used.add(i)
        for k in ('lv','topic','id'): it.pop(k,None)
        stat['reuse']+=1
        if not it['vi']: it['vi']=VI.get((e['wc'],e['py']),'')
        if not it['e'] and (e['wc'],e['py']) in EX:
            ex=EX[(e['wc'],e['py'])]; it['e']=sruby(ex[0]); it['ev']=ex[1]
        it['sid']=f"N{e['n']:05d}"
    else:
        it,ok=mk_new(e); stat['new']+=1; stat['noruby']+= (not ok)
    by[lv].append((e['n'],fix(it)))
size=30; tot=0
def write(lv,L,desc=''):
    topics=[]
    for i in range(0,len(L),size):
        ch=L[i:i+size]; k=i//size+1
        a=re.sub(r'[^a-z]','',ch[0]['rm'])[:1].upper() or '#'; b=re.sub(r'[^a-z]','',ch[-1]['rm'])[:1].upper() or '#'
        for j,it in enumerate(ch): it['id']=f'{lv}-t{k:03d}-{j+1:03d}'
        topics.append({'id':f't{k:03d}','ja':f'第{k}组','vi':f'Nhóm {k} ({a}–{b})','desc':desc,'items':ch})
    open(f'{OUT}/{lv}.js','w',encoding='utf-8').write('MD.register('+json.dumps({'level':lv,'topics':topics},ensure_ascii=False,separators=(',',':'))+');')
    return len(topics)
for lv in range(1,8):
    L=[it for n,it in sorted(by[lv],key=lambda x:x[0])]
    tot+=len(L); print(lv,len(L),write(f'h{lv}',L))
# tab "Mở rộng": mục từ 2021 không còn trong đại cương 2026
OLD={'h1':'HSK 1','h2':'HSK 2','h3':'HSK 3','h4':'HSK 4','h5':'HSK 5','h6':'HSK 6','h7':'HSK 7–9'}
X=[]
for i,it in enumerate(web):
    if i in used: continue
    it=dict(it); old=OLD[it['lv']]
    for k in ('lv','topic','id'): it.pop(k,None)
    it['old']=old; X.append(fix(it))
X.sort(key=lambda it:(plain(it['r']).replace(' ','').replace("'",''),it['w']))
print('hx',len(X),write('hx',X,'Từ ghép và cụm thường dùng, nằm ngoài đại cương 2026'))
print(dict(stat),'total',tot,'ex',sum(1 for _,it in sum(by.values(),[]) if it['e']),'vi',sum(1 for _,it in sum(by.values(),[]) if it['vi']))
