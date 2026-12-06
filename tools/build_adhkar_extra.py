# -*- coding: utf-8 -*-
"""يضيف أذكار الاستيقاظ والنوم وما بعد الصلاة إلى data/adhkar.json.

المصدر: حصن المسلم (hisnmuslim.com) — التصنيفات ١ (الاستيقاظ) و٢٨ (النوم)
و٢٥ (الأذكار بعد السلام من الصلاة). يُحفظ الرد الخام في
tools/adhkar-extra-raw.json لإعادة البناء دون إنترنت.
"""
import json
import os
import re
import urllib.request

RAW_FILE = "tools/adhkar-extra-raw.json"
OUT_FILE = "data/adhkar.json"
CATEGORIES = {1: "waking", 25: "afterPrayer", 28: "sleep"}
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36"

TITLES = {
    1: "الحمد لله الذي أحيانا",
    2: "لا إله إلا الله وحده لا شريك له",
    3: "الحمد لله الذي عافاني في جسدي",
    4: "إن في خلق السماوات والأرض",
    99: "المعوذات عند النوم",
    100: "آية الكرسي عند النوم",
    101: "آمن الرسول",
    102: "باسمك ربي وضعت جنبي",
    103: "اللهم إنك خلقت نفسي",
    104: "اللهم قني عذابك",
    105: "باسمك اللهم أموت وأحيا",
    106: "سبحان الله والحمد لله والله أكبر",
    107: "اللهم رب السماوات السبع",
    108: "الحمد لله الذي أطعمنا وسقانا",
    109: "اللهم عالم الغيب والشهادة",
    110: "قراءة سورة السجدة والملك",
    111: "اللهم أسلمت نفسي إليك",
    66: "أستغفر الله، اللهم أنت السلام",
    67: "لا إله إلا الله وحده لا شريك له (ثلاثًا)",
    68: "لا إله إلا الله... لا حول ولا قوة إلا بالله",
    69: "سبحان الله والحمد لله والله أكبر",
    70: "المعوذات بعد الصلاة",
    71: "آية الكرسي بعد الصلاة",
    72: "لا إله إلا الله... يحيي ويميت",
    73: "اللهم إني أسألك علمًا نافعًا",
}

REFS = {
    1: "متفق عليه", 2: "متفق عليه", 3: "رواه مسلم", 4: "سورة آل عمران ١٩٠–٢٠٠",
    99: "متفق عليه", 100: "رواه البخاري", 101: "متفق عليه", 102: "متفق عليه",
    103: "رواه مسلم", 104: "رواه أبو داود والترمذي", 105: "رواه البخاري",
    106: "متفق عليه", 107: "رواه مسلم", 108: "رواه مسلم",
    109: "رواه أبو داود والترمذي", 110: "رواه الترمذي", 111: "متفق عليه",
    66: "رواه مسلم", 67: "متفق عليه", 68: "رواه مسلم", 69: "رواه مسلم",
    70: "رواه أبو داود", 71: "رواه النسائي", 72: "رواه الترمذي", 73: "رواه الترمذي",
}

# أعداد التكرار المعتمدة في السنة (تتجاوز القيمة القادمة من المصدر)
REPEAT_OVERRIDES = {
    67: 3,    # لا إله إلا الله وحده لا شريك له — بعد الصلاة
    69: 100,  # سبحان الله والحمد لله والله أكبر — بعد الصلاة
    106: 100, # سبحان الله والحمد لله والله أكبر — عند النوم
}

# نصوص قرآنية تُعرض من نص المصحف العثماني بدل نص حصن المسلم
QURAN_OVERRIDES = {
    4: {"intro": "كان النبي ﷺ يقرأ بها عند استيقاظه", "quranRange": [{"s": 3, "from": 190, "to": 200}]},
    99: {
        "intro": "يجمع كفّيه ثم ينفث فيهما ويقرأ المعوذات، ثم يمسح بهما ما استطاع من جسده",
        "surahs": [112, 113, 114],
    },
    100: {"quran": [{"s": 2, "a": 255}]},
    101: {"quranRange": [{"s": 2, "from": 285, "to": 286}]},
    70: {"intro": "تُقرأ بعد كل صلاة", "surahs": [112, 113, 114]},
    71: {"intro": "تُقرأ عقب كل صلاة", "quran": [{"s": 2, "a": 255}]},
}


def fetch_category(cat_id):
    url = f"https://hisnmuslim.com/api/ar/{cat_id}.json"
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    raw = urllib.request.urlopen(req, timeout=30).read()
    data = json.loads(raw.decode("utf-8-sig"))
    title = list(data)[0]
    return {"title": title, "items": data[title]}


def load_raw():
    if os.path.exists(RAW_FILE):
        with open(RAW_FILE, encoding="utf-8") as f:
            return json.load(f)
    raw = {}
    for cat_id in CATEGORIES:
        raw[str(cat_id)] = fetch_category(cat_id)
    with open(RAW_FILE, "w", encoding="utf-8") as f:
        json.dump(raw, f, ensure_ascii=False, indent=1)
    return raw


def clean(text):
    text = text.replace("\ufeff", "").replace("\r", "").strip()
    # إزالة أقواس التخريج المكررة التي تبقى بعد حذف المرجع، مثل: )).
    text = re.sub(r"\){2,}\s*[\.،]?\s*$", "", text)
    text = re.sub(r"^[\s\(\)\[\]\{\}﴿﴾]+", "", text)
    text = re.sub(r"[\s\(\)\[\]\{\}﴿﴾]+$", "", text)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\s*\*\s*", " ۞ ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def build_category(raw, cat_id):
    plain = raw[str(cat_id)]
    items = []
    for source in plain["items"]:
        sid = int(source["ID"])
        entry = {
            "id": CATEGORIES[cat_id][0] + str(sid),
            "title": TITLES.get(sid, f"ذكر {sid}"),
            "repeat": REPEAT_OVERRIDES.get(sid, max(1, int(source.get("REPEAT") or 1))),
            "ref": REFS.get(sid, "حصن المسلم"),
        }
        override = QURAN_OVERRIDES.get(sid)
        if override:
            entry.update(override)
        else:
            entry["text"] = clean(source.get("ARABIC_TEXT", ""))
        items.append(entry)
    return items


def main():
    with open(OUT_FILE, encoding="utf-8") as f:
        data = json.load(f)

    raw = load_raw()
    data["waking"] = build_category(raw, 1)
    data["sleep"] = build_category(raw, 28)
    data["afterPrayer"] = build_category(raw, 25)
    data["categories"] = [
        {"id": "morning", "name": "الصباح"},
        {"id": "evening", "name": "المساء"},
        {"id": "waking", "name": "الاستيقاظ"},
        {"id": "sleep", "name": "النوم"},
        {"id": "afterPrayer", "name": "بعد الصلاة"},
    ]

    # تحقق سريع
    seen = set()
    for key in ("morning", "evening", "waking", "sleep", "afterPrayer"):
        assert data.get(key), key
        for item in data[key]:
            assert item["id"] not in seen, item["id"]
            seen.add(item["id"])
            assert item["repeat"] >= 1
            assert item.get("text") or item.get("quran") or item.get("quranRange") or item.get("surahs"), item["id"]

    with open(OUT_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))

    print(
        "ok | morning:", len(data["morning"]),
        "| evening:", len(data["evening"]),
        "| waking:", len(data["waking"]),
        "| sleep:", len(data["sleep"]),
        "| afterPrayer:", len(data["afterPrayer"]),
    )
    print("bytes:", os.path.getsize(OUT_FILE))


if __name__ == "__main__":
    main()
