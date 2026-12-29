"""Sinh pinyin cho mọi chữ Hán trong sách: 字 -> 字[zì].
Thứ tự ưu tiên: FIX (sửa tay) > từ trong bảng từ vựng của sách > từ điển cụm từ của pypinyin."""
import re, glob, os
import jieba
from pypinyin import pinyin, Style, load_phrases_dict, load_single_dict
jieba.setLogLevel(60)
HERE = os.path.dirname(os.path.abspath(__file__))
HAN = re.compile(r'[㐀-鿿]')
RUN = re.compile(r'[㐀-鿿]+')

# Sửa tay: cụm chữ -> pinyin từng chữ (cách nhau dấu cách)
FIX = {}
p = os.path.join(HERE, 'pinyin_fix.txt')
if os.path.exists(p):
    for l in open(p, encoding='utf-8'):
        l = l.split('#')[0].strip()
        if l:
            w, py = l.split(None, 1); py = py.split()
            assert len(w) == len(py), l
            FIX[w] = py

INIT = 'b p m f d t n l g k h j q x zh ch sh r z c s y w'.split()
def split_syll(word, py):
    """Tách pinyin viết liền trong bảng từ vựng theo từng chữ, đối chiếu mọi âm có thể của chữ."""
    s = re.sub(r"[\s'’·\-/]", '', py).lower()
    chars = [c for c in word if HAN.match(c)]
    from pypinyin import pinyin as P
    opts = [sorted(set(P(c, style=Style.TONE, heteronym=True)[0] + P(c, style=Style.NORMAL, heteronym=True)[0]), key=lambda x: -len(x)) for c in chars]
    def rec(i, rest):
        if i == len(chars): return [] if not rest else None
        for o in opts[i]:
            if rest.startswith(o):
                r = rec(i + 1, rest[len(o):])
                if r is not None: return [o] + r
        return None
    return rec(0, s)

VOC, BAD = {}, []
for f in sorted(glob.glob(os.path.join(HERE, 'src', 'b*.md'))):
    t = open(f, encoding='utf-8').read().split('## 1.')[1].split('## 2.')[0]
    for l in t.split('\n'):
        c = [x.strip() for x in l.strip().strip('|').split('|')]
        if len(c) < 4 or c[0] in ('Từ',) or c[0].startswith('--'): continue
        ws, ps = re.split(r'\s*/\s*', c[0]), re.split(r'\s*/\s*', c[1])
        if len(ws) != len(ps): BAD.append((f[-6:-3], c[0], c[1])); continue
        for w, q in zip(ws, ps):
            w = re.sub(r'（.*?）|\(.*?\)', '', w); q = re.sub(r'（.*?）|\(.*?\)', '', q)
            hw = ''.join(HAN.findall(w))
            if len(hw) != len(re.sub(r'[\s，、…·]', '', w)) or len(hw) < 2: continue
            r = split_syll(hw, re.sub(r'[，,、…]', ' ', q))
            if r is None: BAD.append((f[-6:-3], w, q))
            else: VOC[hw] = r
D = {**VOC, **{w: p for w, p in FIX.items() if '-' not in p}}
load_phrases_dict({w: [[x] for x in py] for w, py in D.items()})
for w in D: 
    if len(w) > 1: jieba.add_word(w, 10 ** 6)
KEYS = sorted(FIX, key=len, reverse=True)
FRE = re.compile('|'.join(map(re.escape, KEYS))) if KEYS else None

T4, T123 = set('àèìòùǜ'), set('āēīōūǖáéíóúǘǎěǐǒǔǚ')
NUM = '零一二三四五六七八九'
def sandhi(s, out):
    """Biến điệu của 一 và 不, giống cách ghi trong bảng từ vựng của sách."""
    n = len(s)
    for i, c in enumerate(s):
        if c not in '一不': continue
        a, b = s[i - 1] if i else '', s[i + 1] if i + 1 < n else ''
        nx = out[i + 1] if b else ''
        four, other = bool(T4 & set(nx)), bool(T123 & set(nx))
        if c == '不':
            if a and a == b: out[i] = 'bu'                      # 是不是
            elif s[i - 1:i + 2] == '舍不得': out[i] = 'bu'
            else: out[i] = 'bú' if four else 'bù'
        else:
            if a and a == b and a not in NUM + '个阵根只串章项句': out[i] = 'yi'     # 看一看
            elif (not b or a and a in '第十百千万之统唯周期初零二三四五六七八九' and b not in '个' or b in '月号楼' + NUM or b == '日' and a == '月'
                  or b == '点' and s[i + 2:i + 3] and s[i + 2] in NUM or a == '二' or s[i:i + 2] == '一十'): out[i] = 'yī'
            elif four or b == '个': out[i] = 'yí'
            elif other: out[i] = 'yì'
            else: out[i] = 'yí' if b in '个' else 'yī'
    return out
def run_py(s):
    out = []
    for w in jieba.lcut(s, HMM=False):
        out += [x[0] for x in pinyin(w, style=Style.TONE, errors=lambda x: [c for c in x])] if w not in D else D[w]
    if FRE:
        for m in FRE.finditer(s): out[m.start():m.end()] = [o if q == '-' else q for o, q in zip(out[m.start():m.end()], FIX[m[0]])]
    assert len(out) == len(s), (s, out)
    for m in re.finditer('得', s):
        i = m.start()
        if out[i] == 'dé' and not re.search('得[乐罪到]|[不征难取获所]得', s[max(0, i - 1):i + 2]): out[i] = 'de'
    return sandhi(s, out)
def ruby(t):
    # các chữ Hán cách nhau dấu câu vẫn tách riêng; chữ Hán liền nhau tách từ bằng jieba
    return RUN.sub(lambda m: ''.join(c + '[' + p + ']' for c, p in zip(m[0], run_py(m[0]))), t)
