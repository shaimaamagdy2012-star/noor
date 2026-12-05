# -*- coding: utf-8 -*-
"""يبني data/cities.json — دول ومحافظات/مدن لإعداد مواقيت الصلاة.

الإحداثيات تقريبية لمراكز المدن (تكفي لدقة دقيقة أو دقيقتين في المواقيت).
المناطق الزمنية بصيغة IANA لضبط التوقيت الصيفي تلقائيًا.
"""
import json
import os

COUNTRIES = [
    {
        "id": "eg", "name": "مصر", "method": "egypt",
        "cities": [
            ["القاهرة", 30.0444, 31.2357, "Africa/Cairo"],
            ["الجيزة", 30.0131, 31.2089, "Africa/Cairo"],
            ["الإسكندرية", 31.2001, 29.9187, "Africa/Cairo"],
            ["القليوبية — بنها", 30.4667, 31.1833, "Africa/Cairo"],
            ["الشرقية — الزقازيق", 30.5877, 31.5020, "Africa/Cairo"],
            ["الدقهلية — المنصورة", 31.0409, 31.3785, "Africa/Cairo"],
            ["الغربية — طنطا", 30.7865, 31.0004, "Africa/Cairo"],
            ["المنوفية — شبين الكوم", 30.5556, 31.0090, "Africa/Cairo"],
            ["البحيرة — دمنهور", 31.0341, 30.4682, "Africa/Cairo"],
            ["كفر الشيخ", 31.1107, 30.9388, "Africa/Cairo"],
            ["دمياط", 31.4165, 31.8133, "Africa/Cairo"],
            ["بورسعيد", 31.2653, 32.3019, "Africa/Cairo"],
            ["الإسماعيلية", 30.5965, 32.2715, "Africa/Cairo"],
            ["السويس", 29.9668, 32.5498, "Africa/Cairo"],
            ["شمال سيناء — العريش", 31.1316, 33.7984, "Africa/Cairo"],
            ["جنوب سيناء — الطور", 28.2410, 33.6225, "Africa/Cairo"],
            ["الفيوم", 29.3084, 30.8428, "Africa/Cairo"],
            ["بني سويف", 29.0661, 31.0994, "Africa/Cairo"],
            ["المنيا", 28.0871, 30.7618, "Africa/Cairo"],
            ["أسيوط", 27.1809, 31.1837, "Africa/Cairo"],
            ["سوهاج", 26.5591, 31.6957, "Africa/Cairo"],
            ["قنا", 26.1551, 32.7160, "Africa/Cairo"],
            ["الأقصر", 25.6872, 32.6396, "Africa/Cairo"],
            ["أسوان", 24.0889, 32.8998, "Africa/Cairo"],
            ["البحر الأحمر — الغردقة", 27.2579, 33.8116, "Africa/Cairo"],
            ["الوادي الجديد — الخارجة", 25.4515, 30.5464, "Africa/Cairo"],
            ["مطروح — مرسى مطروح", 31.3543, 27.2373, "Africa/Cairo"],
        ],
    },
    {
        "id": "sa", "name": "السعودية", "method": "umm",
        "cities": [
            ["مكة المكرمة", 21.4225, 39.8262, "Asia/Riyadh"],
            ["المدينة المنورة", 24.4686, 39.6142, "Asia/Riyadh"],
            ["الرياض", 24.7136, 46.6753, "Asia/Riyadh"],
            ["جدة", 21.4858, 39.1925, "Asia/Riyadh"],
            ["الدمام", 26.4207, 50.0888, "Asia/Riyadh"],
            ["الخبر", 26.2794, 50.2083, "Asia/Riyadh"],
            ["الطائف", 21.2703, 40.4158, "Asia/Riyadh"],
            ["أبها", 18.2164, 42.5053, "Asia/Riyadh"],
            ["خميس مشيط", 18.3000, 42.7333, "Asia/Riyadh"],
            ["تبوك", 28.3835, 36.5662, "Asia/Riyadh"],
            ["بريدة", 26.3260, 43.9750, "Asia/Riyadh"],
            ["حائل", 27.5114, 41.7208, "Asia/Riyadh"],
            ["نجران", 17.4917, 44.1322, "Asia/Riyadh"],
            ["جيزان", 16.8892, 42.5511, "Asia/Riyadh"],
            ["الباحة", 20.0129, 41.4677, "Asia/Riyadh"],
            ["سكاكا", 29.9697, 40.2064, "Asia/Riyadh"],
            ["عرعر", 30.9753, 41.0381, "Asia/Riyadh"],
            ["ينبع", 24.0895, 38.0618, "Asia/Riyadh"],
        ],
    },
    {
        "id": "ae", "name": "الإمارات", "method": "dubai",
        "cities": [
            ["أبوظبي", 24.4539, 54.3773, "Asia/Dubai"],
            ["دبي", 25.2048, 55.2708, "Asia/Dubai"],
            ["الشارقة", 25.3463, 55.4209, "Asia/Dubai"],
            ["عجمان", 25.4052, 55.5136, "Asia/Dubai"],
            ["أم القيوين", 25.5647, 55.5552, "Asia/Dubai"],
            ["رأس الخيمة", 25.7895, 55.9432, "Asia/Dubai"],
            ["الفجيرة", 25.1288, 56.3265, "Asia/Dubai"],
            ["العين", 24.2075, 55.7447, "Asia/Dubai"],
        ],
    },
    {
        "id": "kw", "name": "الكويت", "method": "kuwait",
        "cities": [
            ["مدينة الكويت", 29.3759, 47.9774, "Asia/Kuwait"],
            ["حولي", 29.3328, 48.0286, "Asia/Kuwait"],
            ["الفروانية", 29.2775, 47.9587, "Asia/Kuwait"],
            ["الأحمدي", 29.0769, 48.0838, "Asia/Kuwait"],
            ["الجهراء", 29.3375, 47.6581, "Asia/Kuwait"],
        ],
    },
    {
        "id": "qa", "name": "قطر", "method": "qatar",
        "cities": [
            ["الدوحة", 25.2854, 51.5310, "Asia/Qatar"],
            ["الريان", 25.2470, 51.4240, "Asia/Qatar"],
            ["الوكرة", 25.1659, 51.5976, "Asia/Qatar"],
            ["الخور", 25.6839, 51.5058, "Asia/Qatar"],
            ["أم صلال", 25.4167, 51.4000, "Asia/Qatar"],
        ],
    },
    {
        "id": "bh", "name": "البحرين", "method": "umm",
        "cities": [
            ["المنامة", 26.2285, 50.5860, "Asia/Bahrain"],
            ["الرفاع", 26.1300, 50.5550, "Asia/Bahrain"],
            ["المحرق", 26.2572, 50.6119, "Asia/Bahrain"],
            ["مدينة حمد", 26.1153, 50.5069, "Asia/Bahrain"],
            ["مدينة عيسى", 26.1736, 50.5478, "Asia/Bahrain"],
        ],
    },
    {
        "id": "om", "name": "عمان", "method": "umm",
        "cities": [
            ["مسقط", 23.5880, 58.3829, "Asia/Muscat"],
            ["صلالة", 17.0151, 54.0924, "Asia/Muscat"],
            ["صحار", 24.3419, 56.7094, "Asia/Muscat"],
            ["نزوى", 22.9333, 57.5333, "Asia/Muscat"],
            ["صور", 22.5667, 59.5289, "Asia/Muscat"],
            ["البريمي", 24.2500, 55.7833, "Asia/Muscat"],
        ],
    },
    {
        "id": "jo", "name": "الأردن", "method": "mwl",
        "cities": [
            ["عمّان", 31.9539, 35.9106, "Asia/Amman"],
            ["الزرقاء", 32.0728, 36.0880, "Asia/Amman"],
            ["إربد", 32.5556, 35.8500, "Asia/Amman"],
            ["العقبة", 29.5321, 35.0063, "Asia/Amman"],
            ["مادبا", 31.7159, 35.7938, "Asia/Amman"],
            ["السلط", 32.0392, 35.7272, "Asia/Amman"],
            ["معان", 30.1962, 35.7341, "Asia/Amman"],
        ],
    },
    {
        "id": "ps", "name": "فلسطين", "method": "mwl",
        "cities": [
            ["القدس", 31.7683, 35.2137, "Asia/Jerusalem"],
            ["غزة", 31.5017, 34.4668, "Asia/Gaza"],
            ["رام الله", 31.9038, 35.2034, "Asia/Hebron"],
            ["نابلس", 32.2211, 35.2544, "Asia/Hebron"],
            ["الخليل", 31.5326, 35.0998, "Asia/Hebron"],
            ["جنين", 32.4615, 35.3008, "Asia/Hebron"],
            ["بيت لحم", 31.7054, 35.2024, "Asia/Hebron"],
            ["أريحا", 31.8568, 35.4613, "Asia/Hebron"],
        ],
    },
    {
        "id": "sy", "name": "سوريا", "method": "mwl",
        "cities": [
            ["دمشق", 33.5138, 36.2765, "Asia/Damascus"],
            ["حلب", 36.2021, 37.1343, "Asia/Damascus"],
            ["حمص", 34.7324, 36.7137, "Asia/Damascus"],
            ["حماة", 35.1318, 36.7578, "Asia/Damascus"],
            ["اللاذقية", 35.5317, 35.7901, "Asia/Damascus"],
            ["طرطوس", 34.8890, 35.8866, "Asia/Damascus"],
            ["دير الزور", 35.3359, 40.1408, "Asia/Damascus"],
            ["الرقة", 35.9594, 38.9981, "Asia/Damascus"],
        ],
    },
    {
        "id": "lb", "name": "لبنان", "method": "mwl",
        "cities": [
            ["بيروت", 33.8938, 35.5018, "Asia/Beirut"],
            ["طرابلس", 34.4367, 35.8497, "Asia/Beirut"],
            ["صيدا", 33.5571, 35.3729, "Asia/Beirut"],
            ["صور", 33.2705, 35.2038, "Asia/Beirut"],
            ["زحلة", 33.8463, 35.9019, "Asia/Beirut"],
        ],
    },
    {
        "id": "iq", "name": "العراق", "method": "mwl",
        "cities": [
            ["بغداد", 33.3152, 44.3661, "Asia/Baghdad"],
            ["البصرة", 30.5081, 47.7835, "Asia/Baghdad"],
            ["الموصل", 36.3350, 43.1189, "Asia/Baghdad"],
            ["أربيل", 36.1911, 44.0092, "Asia/Baghdad"],
            ["النجف", 32.0000, 44.3333, "Asia/Baghdad"],
            ["كربلاء", 32.6160, 44.0249, "Asia/Baghdad"],
            ["السليمانية", 35.5556, 45.4333, "Asia/Baghdad"],
            ["كركوك", 35.4681, 44.3922, "Asia/Baghdad"],
        ],
    },
    {
        "id": "ye", "name": "اليمن", "method": "umm",
        "cities": [
            ["صنعاء", 15.3694, 44.1910, "Asia/Aden"],
            ["عدن", 12.7855, 45.0187, "Asia/Aden"],
            ["تعز", 13.5795, 44.0209, "Asia/Aden"],
            ["الحديدة", 14.7978, 42.9545, "Asia/Aden"],
            ["المكلا", 14.5410, 49.1242, "Asia/Aden"],
            ["إب", 13.9667, 44.1833, "Asia/Aden"],
        ],
    },
    {
        "id": "sd", "name": "السودان", "method": "egypt",
        "cities": [
            ["الخرطوم", 15.5007, 32.5599, "Africa/Khartoum"],
            ["أم درمان", 15.6445, 32.4777, "Africa/Khartoum"],
            ["بورتسودان", 19.6158, 37.2164, "Africa/Khartoum"],
            ["كسلا", 15.4500, 36.4000, "Africa/Khartoum"],
            ["نيالا", 12.0500, 24.8833, "Africa/Khartoum"],
            ["الأبيض", 13.1833, 32.6667, "Africa/Khartoum"],
        ],
    },
    {
        "id": "ly", "name": "ليبيا", "method": "mwl",
        "cities": [
            ["طرابلس", 32.8872, 13.1913, "Africa/Tripoli"],
            ["بنغازي", 32.1167, 20.0667, "Africa/Tripoli"],
            ["مصراتة", 32.3754, 15.0925, "Africa/Tripoli"],
            ["سبها", 27.0377, 14.4283, "Africa/Tripoli"],
            ["الزاوية", 32.7571, 12.7276, "Africa/Tripoli"],
        ],
    },
    {
        "id": "tn", "name": "تونس", "method": "mwl",
        "cities": [
            ["تونس", 36.8065, 10.1815, "Africa/Tunis"],
            ["صفاقس", 34.7406, 10.7603, "Africa/Tunis"],
            ["سوسة", 35.8256, 10.6084, "Africa/Tunis"],
            ["القيروان", 35.6781, 10.0964, "Africa/Tunis"],
            ["بنزرت", 37.2744, 9.8739, "Africa/Tunis"],
        ],
    },
    {
        "id": "dz", "name": "الجزائر", "method": "mwl",
        "cities": [
            ["الجزائر", 36.7538, 3.0588, "Africa/Algiers"],
            ["وهران", 35.6971, -0.6308, "Africa/Algiers"],
            ["قسنطينة", 36.3650, 6.6147, "Africa/Algiers"],
            ["عنابة", 36.9000, 7.7667, "Africa/Algiers"],
            ["سطيف", 36.1911, 5.4137, "Africa/Algiers"],
            ["تلمسان", 34.8783, -1.3150, "Africa/Algiers"],
        ],
    },
    {
        "id": "ma", "name": "المغرب", "method": "mwl",
        "cities": [
            ["الرباط", 34.0209, -6.8416, "Africa/Casablanca"],
            ["الدار البيضاء", 33.5731, -7.5898, "Africa/Casablanca"],
            ["مراكش", 31.6295, -7.9811, "Africa/Casablanca"],
            ["فاس", 34.0181, -5.0078, "Africa/Casablanca"],
            ["طنجة", 35.7595, -5.8340, "Africa/Casablanca"],
            ["أكادير", 30.4278, -9.5981, "Africa/Casablanca"],
            ["مكناس", 33.8935, -5.5473, "Africa/Casablanca"],
        ],
    },
    {
        "id": "mr", "name": "موريتانيا", "method": "mwl",
        "cities": [
            ["نواكشوط", 18.0735, -15.9582, "Africa/Nouakchott"],
            ["نواذيبو", 20.9425, -17.0362, "Africa/Nouakchott"],
        ],
    },
    {
        "id": "so", "name": "الصومال", "method": "mwl",
        "cities": [
            ["مقديشو", 2.0469, 45.3182, "Africa/Mogadishu"],
            ["هرجيسا", 9.5600, 44.0650, "Africa/Mogadishu"],
            ["بوساسو", 11.2842, 49.1816, "Africa/Mogadishu"],
        ],
    },
    {
        "id": "dj", "name": "جيبوتي", "method": "mwl",
        "cities": [["جيبوتي", 11.5721, 43.1456, "Africa/Djibouti"]],
    },
    {
        "id": "tr", "name": "تركيا", "method": "turkey",
        "cities": [
            ["إستانبول", 41.0082, 28.9784, "Europe/Istanbul"],
            ["أنقرة", 39.9334, 32.8597, "Europe/Istanbul"],
            ["إزمير", 38.4237, 27.1428, "Europe/Istanbul"],
            ["بورصة", 40.1885, 29.0610, "Europe/Istanbul"],
            ["قونية", 37.8746, 32.4932, "Europe/Istanbul"],
            ["أنطاليا", 36.8969, 30.7133, "Europe/Istanbul"],
            ["أضنة", 37.0000, 35.3213, "Europe/Istanbul"],
            ["غازي عنتاب", 37.0662, 37.3833, "Europe/Istanbul"],
            ["طرابزون", 41.0027, 39.7168, "Europe/Istanbul"],
        ],
    },
    {
        "id": "pk", "name": "باكستان", "method": "karachi",
        "cities": [
            ["كراتشي", 24.8607, 67.0011, "Asia/Karachi"],
            ["لاهور", 31.5204, 74.3587, "Asia/Karachi"],
            ["إسلام آباد", 33.6844, 73.0479, "Asia/Karachi"],
            ["راولبندي", 33.5651, 73.0169, "Asia/Karachi"],
            ["بيشاور", 34.0151, 71.5249, "Asia/Karachi"],
            ["كويتا", 30.1798, 66.9750, "Asia/Karachi"],
            ["ملتان", 30.1575, 71.5249, "Asia/Karachi"],
            ["فيصل آباد", 31.4187, 73.0791, "Asia/Karachi"],
        ],
    },
    {
        "id": "in", "name": "الهند", "method": "karachi",
        "cities": [
            ["دلهي", 28.6139, 77.2090, "Asia/Kolkata"],
            ["مومباي", 19.0760, 72.8777, "Asia/Kolkata"],
            ["حيدر آباد", 17.3850, 78.4867, "Asia/Kolkata"],
            ["بنغالورو", 12.9716, 77.5946, "Asia/Kolkata"],
            ["تشيناي", 13.0827, 80.2707, "Asia/Kolkata"],
            ["كلكتا", 22.5726, 88.3639, "Asia/Kolkata"],
            ["لكناو", 26.8467, 80.9462, "Asia/Kolkata"],
            ["سريناغار", 34.0837, 74.7973, "Asia/Kolkata"],
        ],
    },
    {
        "id": "bd", "name": "بنغلاديش", "method": "karachi",
        "cities": [
            ["دكا", 23.8103, 90.4125, "Asia/Dhaka"],
            ["شيتاغونغ", 22.3569, 91.7832, "Asia/Dhaka"],
            ["سيلهت", 24.8949, 91.8687, "Asia/Dhaka"],
        ],
    },
    {
        "id": "id", "name": "إندونيسيا", "method": "singapore",
        "cities": [
            ["جاكرتا", -6.2088, 106.8456, "Asia/Jakarta"],
            ["سورابايا", -7.2575, 112.7521, "Asia/Jakarta"],
            ["باندونغ", -6.9175, 107.6191, "Asia/Jakarta"],
            ["ميدان", 3.5952, 98.6722, "Asia/Jakarta"],
            ["يوجياكارتا", -7.7956, 110.3695, "Asia/Jakarta"],
            ["ماكاسار", -5.1477, 119.4327, "Asia/Makassar"],
        ],
    },
    {
        "id": "my", "name": "ماليزيا", "method": "singapore",
        "cities": [
            ["كوالالمبور", 3.1390, 101.6869, "Asia/Kuala_Lumpur"],
            ["بينانغ", 5.4141, 100.3288, "Asia/Kuala_Lumpur"],
            ["جوهور باهرو", 1.4927, 103.7414, "Asia/Kuala_Lumpur"],
            ["إيبوه", 4.5975, 101.0901, "Asia/Kuala_Lumpur"],
        ],
    },
    {
        "id": "ng", "name": "نيجيريا", "method": "mwl",
        "cities": [
            ["لاغوس", 6.5244, 3.3792, "Africa/Lagos"],
            ["أبوجا", 9.0765, 7.3986, "Africa/Lagos"],
            ["كانو", 12.0022, 8.5920, "Africa/Lagos"],
            ["إبادان", 7.3775, 3.9470, "Africa/Lagos"],
        ],
    },
    {
        "id": "gb", "name": "بريطانيا", "method": "mwl",
        "cities": [
            ["لندن", 51.5074, -0.1278, "Europe/London"],
            ["برمنغهام", 52.4862, -1.8904, "Europe/London"],
            ["مانشستر", 53.4808, -2.2426, "Europe/London"],
            ["غلاسكو", 55.8642, -4.2518, "Europe/London"],
        ],
    },
    {
        "id": "fr", "name": "فرنسا", "method": "mwl",
        "cities": [
            ["باريس", 48.8566, 2.3522, "Europe/Paris"],
            ["مرسيليا", 43.2965, 5.3698, "Europe/Paris"],
            ["ليون", 45.7640, 4.8357, "Europe/Paris"],
        ],
    },
    {
        "id": "de", "name": "ألمانيا", "method": "mwl",
        "cities": [
            ["برلين", 52.5200, 13.4050, "Europe/Berlin"],
            ["ميونخ", 48.1351, 11.5820, "Europe/Berlin"],
            ["فرانكفورت", 50.1109, 8.6821, "Europe/Berlin"],
            ["هامبورغ", 53.5511, 9.9937, "Europe/Berlin"],
        ],
    },
    {
        "id": "ca", "name": "كندا", "method": "isna",
        "cities": [
            ["تورونتو", 43.6532, -79.3832, "America/Toronto"],
            ["مونتريال", 45.5017, -73.5673, "America/Toronto"],
            ["فانكوفر", 49.2827, -123.1207, "America/Vancouver"],
            ["كالغاري", 51.0447, -114.0719, "America/Edmonton"],
        ],
    },
    {
        "id": "us", "name": "أمريكا", "method": "isna",
        "cities": [
            ["نيويورك", 40.7128, -74.0060, "America/New_York"],
            ["شيكاغو", 41.8781, -87.6298, "America/Chicago"],
            ["لوس أنجلوس", 34.0522, -118.2437, "America/Los_Angeles"],
            ["هيوستن", 29.7604, -95.3698, "America/Chicago"],
            ["ديترويت", 42.3314, -83.0458, "America/Detroit"],
            ["واشنطن", 38.9072, -77.0369, "America/New_York"],
        ],
    },
    {
        "id": "au", "name": "أستراليا", "method": "mwl",
        "cities": [
            ["سيدني", -33.8688, 151.2093, "Australia/Sydney"],
            ["ملبورن", -37.8136, 144.9631, "Australia/Melbourne"],
            ["بريزبن", -27.4698, 153.0251, "Australia/Brisbane"],
            ["بيرث", -31.9505, 115.8605, "Australia/Perth"],
        ],
    },
]


def main():
    out = {"countries": []}
    total = 0
    for country in COUNTRIES:
        cities = []
        for idx, (name, lat, lng, tz) in enumerate(country["cities"]):
            cities.append(
                {
                    "id": f"{country['id']}-{idx + 1}",
                    "name": name,
                    "lat": lat,
                    "lng": lng,
                    "tz": tz,
                }
            )
        total += len(cities)
        out["countries"].append(
            {
                "id": country["id"],
                "name": country["name"],
                "method": country.get("method", "mwl"),
                "cities": cities,
            }
        )

    os.makedirs("data", exist_ok=True)
    with open("data/cities.json", "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))

    print("countries:", len(out["countries"]), "| cities:", total)
    print("bytes:", os.path.getsize("data/cities.json"))


if __name__ == "__main__":
    main()
