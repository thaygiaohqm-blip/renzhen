"""Dựng dữ liệu cho Super Fanyi từ tools/src/*.md.
Chạy: pip install pypinyin jieba && python3 fanyi/tools/build.py
Sinh data/index.js, data/b01.js … b50.js, data/a0.js, data/a1.js; pinyin sửa tay ở tools/pinyin_fix.txt."""
import re, os, json
from pinyin_vi import ruby, HAN, HERE
OUT = os.path.join(HERE, '..', 'data')
rd = lambda n: open(os.path.join(HERE, 'src', n + '.md'), encoding='utf-8').read()
def md(t):
    """chữ thường -> html nhẹ, giữ 字[pīn] để trình duyệt dựng ruby"""
    t = t.strip().replace('\\|', '\u0001').replace('\\*', '\u0002').replace('\\', '')
    t = t.replace('&', '&amp;').replace('<br>', '\n').replace('<', '&lt;').replace('>', '&gt;').replace('\n', '<br>')
    t = ruby(t.replace('[', '［').replace(']', '］'))
    t = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t); t = re.sub(r'\*(.+?)\*', r'<i>\1</i>', t)
    return t.replace('\u0001', '|').replace('\u0002', '*')
def rows(b):
    r = [[c.strip() for c in re.split(r'(?<!\\)\|', l.strip()[1:-1])] for l in b.strip().split('\n')]
    return [x for i, x in enumerate(r) if i != 1]
def blocks(t):
    """văn xuôi, tiêu đề, bảng, danh sách"""
    out = []
    for b in re.split(r'\n\s*\n', t.strip()):
        b = b.strip()
        if not b: continue
        if b.startswith('|'): r = rows(b); out.append({'t': 'table', 'h': [md(c) for c in r[0]], 'r': [[md(c) for c in x] for x in r[1:]]})
        elif b.startswith('#'): n = len(b) - len(b.lstrip('#')); out.append({'t': 'h%d' % n, 'x': md(b[n:])})
        elif re.match(r'\d+\. ', b):
            it = [md(re.sub(r'\s+', ' ', x)) for x in re.split(r'(?:^|\n)\d+\.\s+', b) if x.strip()]
            if out and out[-1]['t'] == 'ol': out[-1]['x'] += it
            else: out.append({'t': 'ol', 'x': it})
        elif re.match(r'- ', b): out.append({'t': 'ul', 'x': [md(x) for x in re.split(r'(?:^|\n)-\s+', b) if x.strip()]})
        else: out.append({'t': 'p', 'x': md(re.sub(r'\n', ' ', b))})
    return out
def zh_share(t):
    h = len(HAN.findall(t)); return h / max(1, h + len(re.findall(r'[A-Za-zÀ-ỹ]+', t)))
def lesson(n):
    t = rd('b%02d' % n); head, *S = re.split(r'^## .*$', t, flags=re.M); assert len(S) == 6, n
    hb = [b.strip() for b in re.split(r'\n\s*\n', head.strip())]
    L = {'n': n, 'zh': ruby(re.sub(r'^# Bài \d+\. ', '', hb[0])), 'vi': hb[1].strip('*'), 'intro': [], 'goal': ''}
    for b in hb[2:]:
        if b.startswith('!['): continue
        if b.startswith('**Học xong bài này'): L['goal'] = md(b.split(':**', 1)[1]); continue
        L['intro'].append(md(b))
    L['cap'] = md(CAP[n])
    L['words'] = [[r[0], r[1], r[2], md(r[3])] for r in rows(S[0])[1:]]
    c = rows(S[1])[1:]
    L['cast'] = [[md(r[k].replace('**', '')) for r in c if r[k]] for k in (0, 1)]
    st = []
    for b in re.split(r'\n\s*\n', S[2].strip()):
        b = b.strip().replace('\n', ' ')
        m = re.match(r'^\*\*(.+?):\*\*\s*(.*)$', b)
        if m:
            who, tx = m[1], m[2]; m2 = re.match(r'^(.+?)\s*\((.+?)\)\s*(?:[,，]?\s*(.*))?$', who)
            nm, role, act = (m2[1], m2[2], m2[3] or '') if m2 else (who, '', '')
            o = {'k': 'l', 'w': nm, 'r': md(role), 'a': md(act), 'x': md(tx)}
            if zh_share(tx) > .5: o['z'] = 1
            if nm == 'Vi': o['v'] = 1
            st.append(o)
        elif re.match(r'^\*\(Dịch tham khảo:', b):
            x = re.sub(r'^\*\(Dịch tham khảo:\s*|\)\*$', '', b); assert st[-1]['k'] == 'l', (n, b)
            st[-1]['f'] = md(x)
            if zh_share(x) > .5: st[-1]['fz'] = 1
        else: st.append({'k': 'c', 'x': md(re.sub(r'^\*|\*$', '', b))})
    # lời Vi dịch câu ngay trước (khác ngôn ngữ với câu đó) -> có thể che để tự luyện
    prev = None
    for o in st:
        if o['k'] != 'l': continue
        if o.get('v') and 'f' not in o and prev and prev.get('z') != o.get('z') : o['d'] = 1
        prev = o
    L['stage'] = st
    L['notes'] = blocks(S[3])
    L['drill'] = [[md(r[0]), md(r[1])] for r in rows(S[4])[1:]]
    a, b = re.split(r'^### .*$', S[5], flags=re.M)
    L['task'], L['key'] = blocks(a), blocks(b)
    return L
def dump(name, call, obj):
    open(os.path.join(OUT, name + '.js'), 'w', encoding='utf-8').write(call % json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + '\n')
exec(open(os.path.join(HERE, 'captions.py'), encoding='utf-8').read())
if __name__ == '__main__':
    a0 = rd('a0'); parts, cur = [], None
    for l in a0.split('\n'):
        m = re.match(r'^### (Phần .+?) \((.+)\)', l)
        if m: cur = {'t': m[1], 'zh': m[2], 'l': []}; parts.append(cur)
        m = re.match(r'^\|\s*(\d+)\s*\|\s*(.+?)\s*\|\s*(.+?)\s*\|$', l)
        if m and cur:
            z, v = re.split(r' – ', m[2], maxsplit=1); cur['l'].append([int(m[1]), z, v, m[3]])
    assert [x[0] for p in parts for x in p['l']] == list(range(1, 51))
    tot = [0, 0]
    for n in range(1, 51):
        L = lesson(n); dump('b%02d' % n, 'FY.add(%d,%%s);' % n, L)
        tot[0] += len(L['words']); tot[1] += sum(o['k'] == 'l' for o in L['stage'])
    pre = a0.split('## 50 chủ đề')[0]; pre = pre[pre.index('## Lời mở đầu'):]
    dump('a0', "FY.add('a0',%s);", {'b': blocks(pre)})
    a1 = rd('a1'); t = re.match(r'# (.+)', a1)[1]; dump('a1', "FY.add('a1',%s);", {'h': t, 'b': blocks(a1.split('\n', 1)[1])})
    dump('index', 'FY.index(%s);', {'parts': parts, 'words': tot[0], 'lines': tot[1]})
    print('50 bài,', tot)
