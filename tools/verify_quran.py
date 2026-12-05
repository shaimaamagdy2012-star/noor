# -*- coding: utf-8 -*-
"""تدقيق شامل لنص المصحف في data/quran.json.

- يتحقق من عدد السور والآيات في كل سورة مقابل العدّ المعتمد (٦٢٣٦ آية).
- يطابق كل آية مع المصدر الخام tools/quran-raw.json بعد إزالة البسملة.
- يفحص الفراغات، محارف الاستبدال، وعلامات الترميز.
- يطبع بصمة SHA-256 للملف للرجوع إليها.
"""
import hashlib
import json
import re
import sys

COUNTS = [
    7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110,
    98, 135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83,
    182, 88, 75, 85, 54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96,
    29, 22, 24, 13, 14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31,
    50, 40, 46, 42, 29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19,
    5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6,
]
assert len(COUNTS) == 114
assert sum(COUNTS) == 6236, sum(COUNTS)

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

errors = []
warnings = []


def check(condition, message):
    if not condition:
        errors.append(message)


with open('data/quran.json', encoding='utf-8') as f:
    data = json.load(f)

surahs = data.get('surahs')
check(isinstance(surahs, list) and len(surahs) == 114, 'عدد السور ليس ١١٤')
if not surahs or len(surahs) != 114:
    print('فشل: بنية الملف غير صحيحة')
    sys.exit(1)

with open('tools/quran-raw.json', encoding='utf-8') as f:
    raw = json.load(f)['data']['surahs']

check(len(raw) == 114, 'عدد السور في المصدر الخام ليس ١١٤')
basmala = raw[0]['ayahs'][0]['text'].replace('\ufeff', '').strip()
check(basmala.startswith('بِسْمِ'), 'البسملة المرجعية غير صحيحة')

total = 0
removed_basmala = 0
for index, surah in enumerate(surahs):
    n = index + 1
    check(surah.get('n') == n, f'ترقيم السورة {n} غير صحيح')
    check(surah.get('name') == NAMES[index], f'اسم السورة {n} غير مطابق')
    check(surah.get('type') in ('مكية', 'مدنية'), f'نوع السورة {n} غير صحيح')

    ayahs = surah.get('ayahs')
    check(isinstance(ayahs, list), f'آيات السورة {n} ليست قائمة')
    if not isinstance(ayahs, list):
        continue
    check(len(ayahs) == COUNTS[index], f'السورة {n}: {len(ayahs)} آية بدل {COUNTS[index]}')
    total += len(ayahs)

    check(len(raw[index]['ayahs']) == COUNTS[index], f'المصدر الخام للسورة {n} غير مطابق')

    for i, text in enumerate(ayahs):
        where = f'{n}:{i + 1}'
        check(isinstance(text, str) and text.strip() == text, f'الآية {where}: فراغات زائدة أو نص فارغ')
        check('\ufffd' not in text, f'الآية {where}: محرف استبدال')
        check('\x00' not in text, f'الآية {where}: محرف تحكم')
        check(not re.search(r'[A-Za-z]', text), f'الآية {where}: حروف لاتينية')

        raw_text = raw[index]['ayahs'][i]['text'].replace('\ufeff', '').strip()
        expected = raw_text
        if i == 0:
            if n == 1:
                expected = basmala
            elif n == 9:
                check(
                    not raw_text.startswith(basmala),
                    'السورة ٩: يوجد بسملة في المصدر الخام',
                )
            else:
                # المصدر الخام فيه بسملة بشدّة على الباء في السورتين ٩٥ و٩٧
                shadda_basmala = basmala[0] + '\u0651' + basmala[1:]
                prefix = None
                for candidate in (basmala, shadda_basmala):
                    if raw_text.startswith(candidate + ' '):
                        prefix = candidate + ' '
                        break
                check(
                    prefix is not None,
                    f'السورة {n}: البسملة غير ملتصقة بأول آية في المصدر الخام',
                )
                if prefix:
                    expected = raw_text[len(prefix):].strip()
                removed_basmala += 1
        check(text == expected, f'الآية {where}: لا تطابق المصدر الخام')

    check(len(set(ayahs)) > 1 or len(ayahs) == 1, f'السورة {n}: تكرار غير طبيعي لكل الآيات')

check(total == 6236, f'إجمالي الآيات {total} بدل ٦٢٣٦')
check(removed_basmala == 112, f'عدد البسملات المزالة {removed_basmala} بدل ١١٢')
check(surahs[0]['ayahs'][0] == basmala, 'آية الفاتحة الأولى ليست البسملة')
check(not surahs[8]['ayahs'][0].startswith('بِسْمِ'), 'سورة التوبة تبدأ ببسملة')
check(surahs[1]['ayahs'][0] == 'الٓمٓ', 'أول آية في البقرة غير متوقعة')
check(len(surahs[111]['ayahs']) == 4, 'سورة الإخلاص ليست أربع آيات')


def bare(text):
    """يزيل التشكيل والعلامات ويوحّد الألف الوصل للمقارنة المبسّطة."""
    text = text.replace('\u0671', '\u0627')
    return re.sub(r'[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]', '', text)


check(bare(surahs[111]['ayahs'][0]) == 'قل هو الله أحد', 'أول آية في الإخلاص غير متوقعة')
check(bare(surahs[111]['ayahs'][3]) == 'ولم يكن له كفوا أحد', 'آخر آية في الإخلاص غير متوقعة')

with open('data/quran.json', 'rb') as f:
    digest = hashlib.sha256(f.read()).hexdigest()

print('السور:', len(surahs))
print('الآيات:', total)
print('البسملات المزالة من أول السور:', removed_basmala)
print('بصمة SHA-256:', digest)
print('الفاتحة:', surahs[0]['ayahs'][0])
print('الإخلاص:', ' '.join(surahs[111]['ayahs']))

if errors:
    print('\nفشل التدقيق:')
    for err in errors[:30]:
        print(' -', err)
    if len(errors) > 30:
        print(f' ... و{len(errors) - 30} خطأ آخر')
    sys.exit(1)

print('\nالنتيجة: النص سليم ومطابق للمصدر الخام ✓')
