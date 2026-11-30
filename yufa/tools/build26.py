#!/usr/bin/env python3
"""Dựng lại Super Yufa theo Đại cương HSK 3.0 bản 2026 (phần 语法大纲).
Nguồn: data/hsk26/g26raw.json (bảng ngữ pháp trích từ PDF bằng pdfplumber), data/hsk26/pats2021.json (573 điểm bản 2021 đang dùng).
Mỗi dòng của bảng 2026 thành một điểm; nếu khớp với điểm 2021 thì dùng lại giải thích, ví dụ; dòng mới lấy giải thích ở data/vi-gram26.txt.
Điểm bản 2021 không còn trong đại cương 2026 được giữ ở cấp "Mở rộng" (lv 8).
Chạy: cd yufa/tools && python3 build26.py"""
import json,re,collections,logging
import jieba; jieba.setLogLevel(logging.ERROR)
from pypinyin import pinyin,Style
from gmatch26 import out,best,pats,toks,nz
H=re.compile(r'[㐀-鿿]')
def ruby(t):
    o=[]
    for seg in re.findall(r'[㐀-鿿]+|[^㐀-鿿]+',t):
        if H.match(seg[0]):
            for c,p in zip(seg,pinyin(seg,style=Style.TONE)): o.append(f'{c}[{p[0]}]')
        else: o.append(seg)
    return ''.join(o)
VIN={}
for ln in open('data/vi-gram26.txt',encoding='utf-8'):
    p=ln.rstrip('\n').split('|',1)
    if len(p)==2 and p[0].isdigit(): VIN[int(p[0])]=p[1]
used=set(); res=[]; stat=collections.Counter()
for i,o in enumerate(out):
    b=best(o); p=b[0]; cov=b[2]; pc=b[3]
    t=o['t'] or o['d'] or o['c'] or o['g']
    tk={re.sub(r'[0-9]','',x) for x in toks(o['t'])} if o['t'] else set()
    rec={'lv':o['lv'],'g':o['g'],'c':o['c'],'d':o['d'],'p':t,'vi':'','forms':[],'ex':[]}
    if p is not None and cov>=.6 and not (pc<.34 and i in VIN):
        used.add(p['id']); stat['reuse']+=1
        rec['vi']=p['vi']
        ex=p['ex']; fm=p['forms']
        ptk=toks(p['p'])
        simple=o['t'] and len(ptk)>len(toks(o['t'])) and all(len(x)<=4 for x in toks(o['t']))
        if simple:
            key=[x for x in toks(o['t']) if x]
            ex=[e for e in ex if any(k in e['plain'] for k in key)]
            fm=[f for f in fm if any(k in re.sub(r'\[[^\]]*\]','',f) for k in key)]
        rec['ex']=ex; rec['forms']=fm
    else:
        stat['new']+=1; rec['vi']=VIN.get(i,'')
    res.append((rec,o))
# điểm 2021 viết riêng cho từng từ nằm trong danh sách của 2026: gộp ví dụ vào dòng danh sách
res=[(r,o) for r,o in res]
for rec,o in res:
    T={re.sub(r'[0-9]','',x) for x in toks(o['t'])} if o['t'] else set()
    if len(T)<2: continue
    for p in pats:
        if p['id'] in used or p['g']!=o['g']: continue
        ptk={re.sub(r'[0-9]','',x) for x in toks(p['p'])}
        if ptk and ptk<=T:
            used.add(p['id']); stat['merged']+=1
            if len(rec['ex'])<8: rec['ex']=rec['ex']+p['ex'][:2]
            if len(rec['forms'])<12: rec['forms']=rec['forms']+p['forms'][:2]
res=[r for r,o in res]
# điểm 2021 không còn trong đại cương → cấp Mở rộng (lv 8)
for p in pats:
    if p['id'] in used: continue
    if p['g']=='语素':
        def fx(tk):
            tk=tk.replace('-','—')
            if len(tk)>1 and tk[0]=='一': return '—'+tk[1:]
            if len(tk)>1 and tk[-1]=='一': return tk[:-1]+'—'
            return tk
        p=dict(p); p['p']='、'.join(fx(x) for x in p['p'].split('、'))
    q={'lv':8,'g':p['g'],'c':p['c'],'d':p['d'],'p':p['p'],'vi':p['vi'],'forms':p['forms'],'ex':p['ex'],'old':f"HSK {p['lv']}" if p['lv']<7 else 'HSK 7–9'}
    res.append(q); stat['ext']+=1
for n,r in enumerate(res,1):
    r['n']=n; r['id']=f"h{r['lv']}-{n:03d}"
    r['pr']=ruby(r['p']); r['viR']=ruby(r['vi']) if r['vi'] else ''
    if not r.get('old'): r.pop('old',None)
meta=json.loads(open('data/hsk26/meta2021.json',encoding='utf-8').read())
GV={g['id']:g for g in meta['groups']}
newg=[('语素','Hình vị'),('词类','Từ loại'),('短语','Cụm từ'),('句子成分','Thành phần câu'),('句子的类型','Loại câu'),('动作的态','Thể của động tác'),('特殊表达法','Cách biểu đạt đặc biệt'),('固定格式','Cấu trúc cố định'),('语段（句群）','Đoạn câu (nhóm câu)')]
groups=[{'id':i,'vi':v,'zh':GV[i]['zh'] if i in GV else i} for i,v in newg]
for g in meta['groups']:
    if g['id'] not in {x[0] for x in newg}: groups.append(g)
cv=dict(meta['cv']); cv.update({'类前缀':'Tiền tố loại','类后缀':'Hậu tố loại','简单复句':'Câu phức đơn','多重复句':'Câu phức nhiều tầng','数的表达法':'Cách biểu đạt số','结构类型':'Loại cấu trúc'})
meta={'groups':groups,'cv':cv}
open('../data/gram.js','w',encoding='utf-8').write('window.YF='+json.dumps({'meta':meta,'pats':res},ensure_ascii=False,separators=(',',':'))+';')
c=collections.Counter(r['lv'] for r in res)
print(dict(stat),dict(sorted(c.items())),'vi',sum(1 for r in res if r['vi']),'ex',sum(1 for r in res if r['ex']))
