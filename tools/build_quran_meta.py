# -*- coding: utf-8 -*-
"""يبني data/quran-meta.json — فهرس الصفحات والأجزاء وأحزاب المصحف.

المصدر: tools/quran-raw.json (بيانات المصحف المدني: ٦٠٤ صفحات و٣٠ جزءًا).
يُستخدم وقت العرض لبناء وضع صفحات المصحف والتنقل بين الصفحات والأجزاء.
"""
import json
import os

RAW = "tools/quran-raw.json"
OUT = "data/quran-meta.json"

JUZ_NAMES = [
    "الم", "سيقول", "تلك الرسل", "لن تنالوا", "والمحصنات", "لا يحب الله",
    "وإذا سمعوا", "ولو أننا", "قال الملأ", "واعلموا", "يعتذرون", "وما من دابة",
    "وما أبرئ", "ربما", "سبحان الذي", "قال ألم", "اقترب", "قد أفلح",
    "وقال الذين", "أمن خلق", "اتل ما أوحي", "ومن يقنت", "وما لي", "فمن أظلم",
    "إليه يرد", "حم", "قال فما خطبكم", "قد سمع", "تبارك", "عم",
]


def main():
    with open(RAW, encoding="utf-8") as f:
        raw = json.load(f)
    surahs = raw["data"]["surahs"]

    pages = {}
    juzs = {}
    hizbs = {}
    for su in surahs:
        for a in su["ayahs"]:
            p, j, hq = a["page"], a["juz"], a["hizbQuarter"]
            hizb_num = (hq - 1) // 4 + 1
            pages.setdefault(
                p, {"p": p, "j": j, "h": hq, "s": su["number"], "a": a["numberInSurah"]}
            )
            juzs.setdefault(
                j, {"j": j, "s": su["number"], "a": a["numberInSurah"], "p": p, "name": ""}
            )
            hizbs.setdefault(
                hizb_num, {"h": hizb_num, "j": j, "s": su["number"], "a": a["numberInSurah"], "p": p}
            )

    for i, name in enumerate(JUZ_NAMES, 1):
        juzs[i]["name"] = name

    meta = {
        "pages": [pages[k] for k in sorted(pages)],
        "juzs": [juzs[k] for k in sorted(juzs)],
        "hizbs": [hizbs[k] for k in sorted(hizbs)],
        "surahNames": [su["name"].replace("\ufeff", "").strip() for su in surahs],
        "surahStart": {
            str(su["number"]): {"p": su["ayahs"][0]["page"], "j": su["ayahs"][0]["juz"]}
            for su in surahs
        },
        "ayahPages": {str(su["number"]): [a["page"] for a in su["ayahs"]] for su in surahs},
        "ayahJuz": {str(su["number"]): [a["juz"] for a in su["ayahs"]] for su in surahs},
    }

    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, separators=(",", ":"))
    print("ok", len(meta["pages"]), len(meta["juzs"]), len(meta["hizbs"]), len(meta["surahNames"]), os.path.getsize(OUT))


if __name__ == "__main__":
    main()
