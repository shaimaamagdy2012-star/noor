/* ==========================================================================
   حساب مواقيت الصلاة فلكيًا — بدون إنترنت
   يعتمد على معادلات الشمس المعروفة (PrayTimes) مع توقيت المدينة.
   ========================================================================== */
(function (global) {
  'use strict';

  const DEG = Math.PI / 180;
  const sin = (d) => Math.sin(d * DEG);
  const cos = (d) => Math.cos(d * DEG);
  const tan = (d) => Math.tan(d * DEG);
  const asin = (x) => Math.asin(x) / DEG;
  const acos = (x) => Math.acos(x) / DEG;
  const atan2 = (y, x) => Math.atan2(y, x) / DEG;
  const fixAngle = (a) => ((a % 360) + 360) % 360;
  const fixHour = (a) => ((a % 24) + 24) % 24;

  const METHODS = {
    mwl: { name: 'رابطة العالم الإسلامي', fajr: 18, isha: 17 },
    egypt: { name: 'الهيئة المصرية العامة للمساحة', fajr: 19.5, isha: 17.5 },
    umm: { name: 'أم القرى — مكة المكرمة', fajr: 18.5, isha: 90, ishaMinutes: true },
    isna: { name: 'أمريكا الشمالية (ISNA)', fajr: 15, isha: 15 },
    karachi: { name: 'جامعة العلوم الإسلامية — كراتشي', fajr: 18, isha: 18 },
    dubai: { name: 'الإمارات العربية المتحدة', fajr: 18.2, isha: 18.2 },
    kuwait: { name: 'الكويت', fajr: 18, isha: 17.5 },
    qatar: { name: 'قطر', fajr: 18, isha: 18 },
    singapore: { name: 'سنغافورة', fajr: 20, isha: 18 },
    turkey: { name: 'تركيا (ديانت)', fajr: 18, isha: 17 },
  };

  const NAMES = {
    fajr: 'الفجر',
    sunrise: 'الشروق',
    dhuhr: 'الظهر',
    asr: 'العصر',
    maghrib: 'المغرب',
    isha: 'العشاء',
  };

  const ORDER = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

  function julian(y, m, d) {
    if (m <= 2) {
      y -= 1;
      m += 12;
    }
    const A = Math.floor(y / 100);
    const B = 2 - A + Math.floor(A / 4);
    return (
      Math.floor(365.25 * (y + 4716)) +
      Math.floor(30.6001 * (m + 1)) +
      d +
      B -
      1524.5
    );
  }

  function sunPosition(jd) {
    const D = jd - 2451545.0;
    const g = fixAngle(357.529 + 0.98560028 * D);
    const q = fixAngle(280.459 + 0.98564736 * D);
    const L = fixAngle(q + 1.915 * sin(g) + 0.02 * sin(2 * g));
    const e = 23.439 - 0.00000036 * D;
    const RA = fixHour(atan2(cos(e) * sin(L), cos(L)) / 15);
    const decl = asin(sin(e) * sin(L));
    return { decl, eqt: q / 15 - RA };
  }

  function midDay(jd) {
    return fixHour(12 - sunPosition(jd).eqt);
  }

  function sunAngleTime(jd, angle, direction, lat) {
    const decl = sunPosition(jd).decl;
    const noon = midDay(jd);
    const numerator = -sin(angle) - sin(decl) * sin(lat);
    const denominator = cos(decl) * cos(lat);
    const ratio = numerator / denominator;
    if (ratio > 1 || ratio < -1) return null;
    const T = acos(ratio) / 15;
    return noon + (direction === 'ccw' ? -T : T);
  }

  function asrTime(jd, factor, lat) {
    const decl = sunPosition(jd).decl;
    const angle = -atan2(1, factor + tan(Math.abs(lat - decl)));
    return sunAngleTime(jd, angle, 'cw', lat);
  }

  function computeUtcHours(y, m, d, lat, lng, method, asrFactor) {
    const jdBase = julian(y, m, d);
    const opts = METHODS[method] || METHODS.mwl;
    let t = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, maghrib: 18, isha: 19 };

    const jdOf = (localMeanHours) => jdBase + (localMeanHours - lng / 15) / 24;
    for (let i = 0; i < 3; i++) {
      const fajrSeed = t.fajr == null ? 5 : t.fajr;
      const sunriseSeed = t.sunrise == null ? 6 : t.sunrise;
      const dhuhrSeed = t.dhuhr == null ? 12 : t.dhuhr;
      const asrSeed = t.asr == null ? 13 : t.asr;
      const maghribSeed = t.maghrib == null ? 18 : t.maghrib;
      const ishaSeed = t.isha == null ? 19 : t.isha;
      t.fajr = sunAngleTime(jdOf(fajrSeed), opts.fajr, 'ccw', lat);
      t.sunrise = sunAngleTime(jdOf(sunriseSeed), 0.833, 'ccw', lat);
      t.dhuhr = midDay(jdOf(dhuhrSeed));
      t.asr = asrTime(jdOf(asrSeed), asrFactor, lat);
      t.maghrib = sunAngleTime(jdOf(maghribSeed), 0.833, 'cw', lat);
      if (opts.ishaMinutes) {
        t.isha = t.maghrib;
      } else {
        t.isha = sunAngleTime(jdOf(ishaSeed), opts.isha, 'cw', lat);
      }
    }

    // معالجة خطوط العرض العالية: إذا تعذّر بلوغ زاوية الفجر/العشاء
    if (t.fajr == null || t.sunrise == null || t.isha == null || t.maghrib == null) {
      t.sunrise = t.sunrise == null ? 6 : t.sunrise;
      t.maghrib = t.maghrib == null ? 18 : t.maghrib;
      const night = fixHour(t.sunrise + 24 - t.maghrib);
      if (t.fajr == null) t.fajr = t.sunrise - night * (opts.fajr / 60);
      if (t.isha == null) {
        t.isha = opts.ishaMinutes ? t.maghrib + opts.isha / 60 : t.maghrib + night * (opts.isha / 60);
      }
      if (opts.ishaMinutes) t.isha = t.maghrib + opts.isha / 60;
    }

    if (opts.ishaMinutes) t.isha = t.maghrib + opts.isha / 60;

    return t;
  }

  function localDateParts(date, timeZone) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const get = (type) => Number(parts.find((p) => p.type === type).value);
    return { year: get('year'), month: get('month'), day: get('day') };
  }

  function makeDate(y, m, d, hours, lng) {
    const ms = Date.UTC(y, m - 1, d, 0, 0, 0) + (hours - lng / 15) * 3600 * 1000;
    return new Date(ms);
  }

  function sameDate(a, b) {
    return a.year === b.year && a.month === b.month && a.day === b.day;
  }

  function compute(y, m, d, lat, lng, tz, options = {}) {
    const method = options.method || 'mwl';
    const asrFactor = options.asr === 'hanafi' ? 2 : 1;
    let yy = y;
    let mm = m;
    let dd = d;

    // ضبط اليوم إذا اختلف تاريخ الظهر المحلي عن التاريخ المطلوب (المناطق الطرفية)
    for (let attempt = 0; attempt < 3; attempt++) {
      const hours = computeUtcHours(yy, mm, dd, lat, lng, method, asrFactor);
      const times = {};
      for (const key of ORDER) {
        times[key] = makeDate(yy, mm, dd, hours[key], lng);
      }
      const dhuhrDate = localDateParts(times.dhuhr, tz);
      if (sameDate(dhuhrDate, { year: y, month: m, day: d })) {
        return decorate(times, tz, method);
      }
      const wanted = Date.UTC(y, m - 1, d);
      const actual = Date.UTC(dhuhrDate.year, dhuhrDate.month - 1, dhuhrDate.day);
      const diffDays = Math.round((wanted - actual) / 86400000);
      if (!diffDays) return decorate(times, tz, method);
      const shifted = new Date(Date.UTC(yy, mm - 1, dd + diffDays));
      yy = shifted.getUTCFullYear();
      mm = shifted.getUTCMonth() + 1;
      dd = shifted.getUTCDate();
    }

    const hours = computeUtcHours(y, m, d, lat, lng, method, asrFactor);
    const times = {};
    for (const key of ORDER) times[key] = makeDate(y, m, d, hours[key], lng);
    return decorate(times, tz, method);
  }

  function decorate(times, tz, method) {
    return Object.assign({}, times, {
      timeZone: tz,
      method,
      methodName: (METHODS[method] || METHODS.mwl).name,
    });
  }

  function todayInZone(timeZone, now = new Date()) {
    return localDateParts(now, timeZone);
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function timeParts(date, timeZone) {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const get = (type) => Number(parts.find((p) => p.type === type).value);
    return { hour: get('hour'), minute: get('minute') };
  }

  function formatTime(date, timeZone) {
    // تقريب للدقيقة الأقرب كما في التقاويم المعتمدة
    const { hour, minute } = timeParts(new Date(date.getTime() + 30000), timeZone);
    const h12 = hour % 12 === 0 ? 12 : hour % 12;
    const period = hour < 12 ? 'ص' : 'م';
    const digits = (n) => String(n).replace(/\d/g, (x) => '٠١٢٣٤٥٦٧٨٩'[+x]);
    return `${digits(h12)}:${digits(pad2(minute))} ${period}`;
  }

  function nextPrayer(times, now = new Date()) {
    let best = null;
    for (const key of ORDER) {
      if (key === 'sunrise') continue;
      const at = times[key];
      if (at && at.getTime() > now.getTime()) {
        if (!best || at < best.at) best = { key, name: NAMES[key], at };
      }
    }
    return best;
  }

  function currentPrayer(times, now = new Date()) {
    let current = null;
    for (const key of ORDER) {
      if (key === 'sunrise') continue;
      const at = times[key];
      if (at && at.getTime() <= now.getTime()) current = { key, name: NAMES[key], at };
    }
    return current;
  }

  function formatDuration(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const digits = (n) => String(n).replace(/\d/g, (x) => '٠١٢٣٤٥٦٧٨٩'[+x]);
    if (h > 0) return `${digits(h)} س ${digits(pad2(m))} د`;
    if (m > 0) return `${digits(m)} د ${digits(pad2(s))} ث`;
    return `${digits(s)} ث`;
  }

  global.PrayerTimes = {
    METHODS,
    NAMES,
    ORDER,
    compute,
    todayInZone,
    formatTime,
    formatDuration,
    nextPrayer,
    currentPrayer,
    timeParts,
  };
})(window);
