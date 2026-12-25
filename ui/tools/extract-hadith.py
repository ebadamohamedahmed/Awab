"""يستخرج نص كل حديث من قاعدة بيانات الصحيحين (حزمة npm: hadith) بدل كتابته يدويًا.
الاستعمال: python3 tools/extract-hadith.py path/to/hadith.db  ->  src/hadith.js
القائمة في hadith-list.txt: الراوي|بداية المتن|نهايته، دون تشكيل ولا همزات."""
import json, re, sqlite3, sys
MAP = {**dict.fromkeys('أإآٱ', 'ا'), 'ى': 'ي', 'ؤ': 'و', 'ئ': 'ي'}
def index(s):
    """نص مبسّط مع موضع كل حرف في الأصل."""
    out, pos = [], []
    for i, c in enumerate(s):
        c = MAP.get(c, c)
        if re.match(r'[\u0621-\u064A]', c) and c not in 'ءـ': out.append(c); pos.append(i)
        elif not re.match(r'[\u064B-\u065F\u0670\u06D6-\u06EDء\u0640\u200f\u200e]', c) and out and out[-1] != ' ': out.append(' '); pos.append(i)
    return ''.join(out), pos
norm = lambda s: index(s)[0].strip()
db = sqlite3.connect(sys.argv[1])
rows = []
for col, num, pre, txt in db.execute('select c1,c4,c6,c7 from hadith_content where c1 in (1,2,10,30)'):
    txt = re.sub(r'<[^>]+>', ' ', txt or '')
    rows.append((int(col), str(num).strip(), norm(pre or ''), txt, *index(txt)))
NAME = {1: 'البخاري', 2: 'مسلم', 10: 'أبو داود', 30: 'الترمذي'}

def tidy(t):
    t = re.sub(r'[\u200e\u200f"«»]', '', t)
    t = re.sub(r'\u0649(?=[\u064B-\u0652])', '\u064a', t)      # الياء المتطرفة المشكولة: شَىْء ← شَيْء
    t = re.sub(r'\s+([.،:])', r'\1', re.sub(r'\s+', ' ', t))
    t = t.replace('النَّصِيحَةُ قُلْنَا لِمَنْ قَالَ ', 'النَّصِيحَةُ. قُلْنَا: لِمَنْ؟ قَالَ: ').replace('دَرَنِهِ. قَالُوا لاَ', 'دَرَنِهِ؟ قَالُوا: لاَ').replace('شَيْئًا. قَالَ فَذَلِكَ', 'شَيْئًا. قَالَ: فَذَلِكَ')
    return t.strip()
def extract(path, allowed):
    out, bad = [], []
    for line in open(path, encoding='utf8'):
        if not line.strip(): continue
        who, a, z, *key = line.strip().split('|'); drop = a.startswith('~'); a, z = norm(a.lstrip('~')), norm(z); hits = []
        key = key[0] if key else norm(who.split(' وأ')[0]).split(' ')[-1]
        for col, num, pre, txt, n, pos in rows:
            if col not in allowed: continue
            i = (' ' + n).find(' ' + a)
            if i < 0: continue
            j = n.find(z, i if a.endswith(z) else i + len(a) - 1)
            if j < 0: continue
            e = pos[j + len(z) - 1] + 1
            while e < len(txt) and re.match(r'[\u064B-\u065F\u0670ء]', txt[e]): e += 1
            t = tidy(txt[pos[i]:e])
            if drop: t = re.sub(r'^و[\u064B-\u0652]*', '', t)
            hits.append((key in (pre + ' ' + n[:i]), col, num, t))
        good = [h for h in hits if h[0]]
        if not good: bad.append((line.strip(), [(h[1], h[2], h[3][:90]) for h in hits[:3]])); continue
        cols = sorted({h[1] for h in good}); cols = [c for c in cols if c <= 2] or cols
        best = min((h for h in good if h[1] == cols[0]), key=lambda h: len(h[3]))
        no = re.match(r'\d+', best[2])[0]
        src = f'{NAME[cols[0]]} ({no})' + ''.join(' و' + NAME[c] for c in cols[1:])
        out.append({'t': best[3], **({'r': who} if who else {}), 's': src})
    for o in out if '-v' in sys.argv else []: print(o.get('r', ''), '|', o['s'], '|', o['t'])
    print(path, len(out), 'ok;', len(bad), 'missing', *bad, sep='\n  ' if bad else ' ')
    return out
h = extract('tools/hadith-list.txt', {1, 2}); z = extract('tools/zekr-list.txt', {1, 2, 10, 30})
open('src/hadith.js', 'w', encoding='utf8').write('// مولّد بـ tools/extract-hadith.py من نص كتب الحديث. لا تعدّله يدويًا.\nexport const HADITH = ' + json.dumps(h, ensure_ascii=False, indent=1) + ';\nexport const DUAS = ' + json.dumps(z, ensure_ascii=False, indent=1) + ';\n')
