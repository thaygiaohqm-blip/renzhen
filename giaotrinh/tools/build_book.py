"""Dựng giaotrinh/data/<id>.js từ tệp văn bản biên soạn (xem /tmp/book/work/txt/*.txt).
Định dạng: @B id|thứ tự|cấp|tên Hán|tên Việt|ghi chú ; @L số|Hán|Việt ; #T nhãn[|bối cảnh] ; người nói|Hán|Việt
Dùng: python3 build_book.py in.txt out.js"""
import json,re,sys,logging,jieba
jieba.setLogLevel(logging.ERROR)
from pypinyin import pinyin,Style
HAN=re.compile(r'[㐀-鿿]')
def ruby(t):
    out=[]
    for seg in jieba.lcut(t):
        if HAN.search(seg):
            ps=pinyin(seg,style=Style.TONE)
            for c,p in zip(seg,ps):
                out.append(f'{c}[{p[0]}]' if HAN.match(c) else c)
        else: out.append(seg)
    return ''.join(out)
def build(src):
    B=None;L=None;T=None
    for ln in open(src,encoding='utf8').read().splitlines():
        if not ln.strip():continue
        if ln.startswith('@B '):
            f=ln[3:].split('|');B={'id':f[0],'o':int(f[1]),'lv':f[2],'zh':f[3],'title':f[4],'note':f[5] if len(f)>5 else '','lessons':[]}
        elif ln.startswith('@L '):
            f=ln[3:].split('|');L={'n':int(f[0]),'zh':ruby(f[1]),'vi':f[2],'texts':[]};B['lessons'].append(L)
        elif ln.startswith('#T '):
            f=ln[3:].split('|');T={'h':f[0],'lines':[]}
            if len(f)>1:T['ctx']=f[1]
            L['texts'].append(T)
        else:
            f=ln.split('|')
            if len(f)<3:raise SystemExit('dòng lỗi: '+ln)
            d={'zh':ruby(f[1]),'vi':f[2]}
            if f[0] not in('','-'):d['sp']=f[0]
            else: T['para']=True
            T['lines'].append(d)
    return B
if __name__=='__main__':
    B=build(sys.argv[1])
    open(sys.argv[2],'w',encoding='utf8').write('GT.add('+json.dumps(B,ensure_ascii=False,separators=(',',':'))+');')
    print(B['id'],len(B['lessons']),'bài',sum(len(t['lines']) for l in B['lessons'] for t in l['texts']),'câu')
