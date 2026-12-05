import json, re, os

raw = json.load(open('tools/quran-raw.json', encoding='utf-8'))
surahs = raw['data']['surahs']

NAMES = """الفاتحة|البقرة|آل عمران|النساء|المائدة|الأنعام|الأعراف|الأنفال|التوبة|يونس|
هود|يوسف|الرعد|إبراهيم|الحجر|النحل|الإسراء|الكهف|مريم|طه|الأنبياء|الحج|المؤمنون|النور|
الفرقان|الشعراء|النمل|القصص|العنكبوت|الروم|لقمان|السجدة|الأحزاب|سبأ|فاطر|يس|الصافات|ص|
الزمر|غافر|فصلت|الشورى|الزخرف|الدخان|الجاثية|الأحقاف|محمد|الفتح|الحجرات|ق|الذاريات|الطور|
النجم|القمر|الرحمن|الواقعة|الحديد|المجادلة|الحشر|الممتحنة|الصف|الجمعة|المنافقون|التغابن|
الطلاق|التحريم|الملك|القلم|الحاقة|المعارج|نوح|الجن|المزمل|المدثر|القيامة|الإنسان|المرسلات|
النبأ|النازعات|عبس|التكوير|الانفطار|المطففين|الانشقاق|البروج|الطارق|الأعلى|الغاشية|الفجر|
البلد|الشمس|الليل|الضحى|الشرح|التين|العلق|القدر|البينة|الزلزلة|العاديات|القارعة|التكاثر|
العصر|الهمزة|الفيل|قريش|الماعون|الكوثر|الكافرون|النصر|المسد|الإخلاص|الفلق|الناس""".replace('\n', '').split('|')
assert len(NAMES) == 114, len(NAMES)

# use Fatiha's first ayah as the canonical basmala (identical string in the source)
B = surahs[0]['ayahs'][0]['text'].replace('\ufeff', '').strip()

out = []
removed = 0
for su in surahs:
    n = su['number']
    ayahs = []
    for i, a in enumerate(su['ayahs']):
        t = a['text'].replace('\ufeff', '').strip()
        if i == 0 and n not in (1, 9) and t.startswith('ب'):
            # first ayah starts with the basmala (two surahs have a slight shadda variant)
            idx = t.find(B.split()[-1])
            if 0 < idx < 50:
                removed += 1
                t = t[idx + len(B.split()[-1]):].strip()
        ayahs.append(t)
    out.append({
        'n': n,
        'name': NAMES[n - 1],
        'en': su['englishName'],
        'type': 'مكية' if su['revelationType'] == 'Meccan' else 'مدنية',
        'ayahs': ayahs,
    })

# sanity checks
assert len(out) == 114
assert sum(len(s['ayahs']) for s in out) == 6236
assert removed == 112, removed
for s in out:
    assert all(s['ayahs']), s['n']
    assert not s['ayahs'][0].startswith('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ') or s['n'] == 1, s['n']

data = {'surahs': out}
with open('data/quran.json', 'w', encoding='utf-8') as f:
    json.dump(data, f, ensure_ascii=False, separators=(',', ':'))

print('ok | surahs:', len(out), '| ayahs:', sum(len(s['ayahs']) for s in out))
print('bytes:', os.path.getsize('data/quran.json'))
print('1:', out[0]['name'], '|', out[0]['ayahs'][0])
print('2:', out[1]['name'], '|', out[1]['ayahs'][0][:60])
print('9:', out[8]['name'], '|', out[8]['ayahs'][0][:60])
