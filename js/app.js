/* ==========================================================================
   نور — رفيقك الإسلامي
   تطبيق أوفلاين: المصحف، مواقيت الصلاة، الأذكار، القبلة، التسابيح
   ========================================================================== */
'use strict';

/* ------------------------------- أدوات عامة ------------------------------ */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const ar = (value) => String(value).replace(/\d/g, (d) => AR_DIGITS[+d]);
const pad3 = (n) => String(n).padStart(3, '0');
const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const toLatinDigits = (s) =>
  String(s).replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d))).replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const store = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem('noor:' + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem('noor:' + key, JSON.stringify(value));
    } catch (e) {
      /* التخزين قد يكون ممتلئًا أو محظورًا */
    }
  },
  del(key) {
    try {
      localStorage.removeItem('noor:' + key);
    } catch (e) {}
  },
};

/* -------------------------------- الحالة --------------------------------- */

const VIEWS = ['home', 'quran', 'prayer', 'adhkar', 'qibla', 'tasbih'];
const VIEW_TITLES = {
  home: 'الرئيسية',
  quran: 'المصحف',
  prayer: 'مواقيت الصلاة',
  adhkar: 'الأذكار',
  qibla: 'القبلة',
  tasbih: 'التسابيح',
};

const KAABA = { lat: 21.4225, lng: 39.8262, name: 'مكة المكرمة' };

const ADHAN_TRACKS = {
  makkah: 'audio/adhan-makkah.mp3',
  madinah: 'audio/adhan-madinah.mp3',
};

const ADHKAR_PERIODS = ['morning', 'evening', 'waking', 'sleep', 'afterPrayer'];
const ADHKAR_LABELS = {
  morning: 'الصباح',
  evening: 'المساء',
  waking: 'الاستيقاظ',
  sleep: 'النوم',
  afterPrayer: 'بعد الصلاة',
};
const ADHKAR_NOTES = {
  morning: 'ابدأ يومك بذكر الله واطمئن قلبك — عدّادك يُحفظ تلقائيًا ويعود لصفر مع يوم جديد.',
  evening: 'اختم يومك بذكر الله وحصن نفسك — عدّادك يُحفظ تلقائيًا ويعود لصفر مع يوم جديد.',
  waking: 'أذكار الاستيقاظ من النوم كما وردت في حصن المسلم — تُحفظ في نفس اليوم.',
  sleep: 'أذكار النوم وآية الكرسي والمعوذات — اجعلها آخر ما تختم به يومك.',
  afterPrayer: 'الأذكار بعد السلام من الصلاة — عدّادها مستقل عن بقية الأذكار.',
};

const CITIES = [
  ['مكة المكرمة', 21.4225, 39.8262], ['المدينة المنورة', 24.4686, 39.6142],
  ['القاهرة', 30.0444, 31.2357], ['الإسكندرية', 31.2001, 29.9187], ['الرياض', 24.7136, 46.6753],
  ['جدة', 21.4858, 39.1925], ['الدمام', 26.4207, 50.0888], ['دبي', 25.2048, 55.2708],
  ['أبوظبي', 24.4539, 54.3773], ['الدوحة', 25.2854, 51.5310], ['الكويت', 29.3759, 47.9774],
  ['المنامة', 26.2285, 50.5860], ['مسقط', 23.5880, 58.3829], ['عمّان', 31.9539, 35.9106],
  ['بيروت', 33.8938, 35.5018], ['دمشق', 33.5138, 36.2765], ['بغداد', 33.3152, 44.3661],
  ['الخرطوم', 15.5007, 32.5599], ['طرابلس', 32.8872, 13.1913], ['تونس', 36.8065, 10.1815],
  ['الجزائر', 36.7538, 3.0588], ['الرباط', 34.0209, -6.8416], ['الدار البيضاء', 33.5731, -7.5898],
  ['إستانبول', 41.0082, 28.9784], ['لندن', 51.5074, -0.1278], ['باريس', 48.8566, 2.3522],
  ['برلين', 52.5200, 13.4050], ['نيويورك', 40.7128, -74.0060], ['تورونتو', 43.6532, -79.3832],
  ['سيدني', -33.8688, 151.2093], ['جاكرتا', -6.2088, 106.8456], ['كوالالمبور', 3.1390, 101.6869],
  ['كراتشي', 24.8607, 67.0011], ['إسلام آباد', 33.6844, 73.0479], ['دلهي', 28.6139, 77.2090],
  ['لاغوس', 6.5244, 3.3792], ['نيروبي', -1.2921, 36.8219], ['جوهانسبرغ', -26.2041, 28.0473],
];

const DEFAULT_DHIKR = [
  { name: 'سُبْحَانَ اللَّهِ', target: 33, note: 'كَلِمَتَانِ خَفِيفَتَانِ عَلَى اللِّسَانِ، ثَقِيلَتَانِ فِي الْمِيزَانِ، حَبِيبَتَانِ إِلَى الرَّحْمَٰنِ.' },
  { name: 'الْحَمْدُ لِلَّهِ', target: 33, note: 'الْحَمْدُ لِلَّهِ تَمْلَأُ الْمِيزَانَ.' },
  { name: 'اللَّهُ أَكْبَرُ', target: 34, note: 'تَكْبِيرُ اللَّهِ وَتَعْظِيمُهُ، وَخَيْرُ مَا يُقَالُ عِنْدَ إِكْمَالِ الصَّلَوَاتِ.' },
  { name: 'لَا إِلَهَ إِلَّا اللَّهُ', target: 100, note: 'أَفْضَلُ الذِّكْرِ: لَا إِلَهَ إِلَّا اللَّهُ.' },
  { name: 'أَسْتَغْفِرُ اللَّهَ', target: 100, note: 'مَنْ لَزِمَ الِاسْتِغْفَارَ جَعَلَ اللَّهُ لَهُ مِنْ كُلِّ هَمٍّ فَرَجًا، وَمِنْ كُلِّ ضِيقٍ مَخْرَجًا.' },
  { name: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى مُحَمَّدٍ', target: 100, note: 'مَنْ صَلَّى عَلَيَّ صَلَاةً صَلَّى اللَّهُ عَلَيْهِ بِهَا عَشْرًا.' },
  { name: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', target: 100, note: 'مَنْ قَالَهَا فِي يَوْمٍ مِائَةَ مَرَّةٍ حُطَّتْ خَطَايَاهُ وَإِنْ كَانَتْ مِثْلَ زَبَدِ الْبَحْرِ.' },
  { name: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', target: 100, note: 'كَنْزٌ مِنْ كُنُوزِ الْجَنَّةِ.' },
];

const state = {
  quran: null,
  quranMeta: null,
  quranFlat: null,
  quranPromise: null,
  view: 'home',
  theme: store.get('theme', 'classic'),
  appFont: clamp(+store.get('appFont', 100) || 100, 90, 160),
  quranBold: store.get('quranBold', false) === true,
  filter: ['all', 'juz', 'pages'].includes(store.get('quranFilter')) ? store.get('quranFilter') : 'all',
  query: '',
  tasbih: null,
  bookmarks: (() => {
    const b = store.get('bookmarks', []);
    return Array.isArray(b) ? b.filter((x) => x && x.s && x.a) : [];
  })(),
  lastRead: (() => {
    const l = store.get('lastRead', null);
    return l && l.s && l.a ? l : null;
  })(),
  reader: {
    surah: 0,
    ayah: 1,
    page: 1,
    mushaf: store.get('readerMushaf', true) !== false,
    font: store.get('readerFont', 28),
    display: ['current', 'day', 'night'].includes(store.get('readerDisplay'))
      ? store.get('readerDisplay')
      : 'current',
    flow: store.get('readerFlow') === 'scroll' ? 'scroll' : 'page',
    baseSize: 0,
    baseLine: 2.0,
    flowBuilt: false,
    flowHeights: {},
    flowWinFrom: 0,
    flowWinTo: 0,
    controlsHidden: false,
    hudTimer: null,
    flipLock: false,
    observer: null,
  },
  audio: { surah: 0, ayah: 0, playing: false, started: false, failed: false },
  adhkar: {
    data: null,
    loaded: false,
    period: new Date().getHours() >= 4 && new Date().getHours() < 16 ? 'morning' : 'evening',
    date: '',
    counts: { morning: {}, evening: {}, waking: {}, sleep: {}, afterPrayer: {} },
  },
  prayer: {
    cities: null,
    citiesPromise: null,
    country: store.get('prayerCountry', ''),
    city: store.get('prayerCity', ''),
    method: store.get('prayerMethod', ''),
    asr: store.get('prayerAsr', 'shafi') === 'hanafi' ? 'hanafi' : 'shafi',
    adhan: store.get('adhanEnabled', false) === true,
    muezzin: store.get('adhanMuezzin', 'makkah') === 'madinah' ? 'madinah' : 'makkah',
    notify: store.get('adhanNotify', false) === true,
    times: null,
    tomorrow: null,
    dateKey: '',
    timer: null,
    lastTrigger: store.get('adhanLastTrigger', ''),
    audio: null,
    alertTimer: null,
    renderedKey: '',
  },
  daily: { verse: null, scheduled: false, open: false },
  homeVerse: null,
};

const els = {
  toast: null, sheet: null, sheetContent: null, reader: null, readerScroll: null, ayahs: null,
  ayahsPrev: null, ayahsNext: null, mushafStage: null, slotPrev: null, slotCurr: null, slotNext: null,
  flow: null, flowTrack: null,
  foldShadow: null, mushafHud: null, mushafHudText: null,
  readerName: null, readerMeta: null, readerHeading: null, basmala: null, player: null,
  playerAyah: null, playIcon: null, pauseIcon: null, compass: null, rose: null, arm: null, pin: null,
  qiblaStatus: null, qiblaBearing: null, qiblaDistance: null, qiblaHint: null,
  counter: null, counterNum: null, counterTarget: null, ringFill: null, dhikrTitle: null,
  dhikrNote: null, dhikrChips: null, tasbihStage: null, dhikrRoundNow: null, dhikrRoundDone: null,
  tasbihResetAll: null,
  adhkarList: null, adhkarProgress: null, adhkarNote: null,
  dailyBackdrop: null, dailyText: null, dailyRef: null, dailyEyebrow: null,
  prayerAlert: null, prayerAlertName: null, prayerAlertText: null,
};

/* ------------------------------- المظهر ---------------------------------- */

const THEMES = [
  { id: 'classic', name: 'الزمردي', desc: 'أخضر هادئ بلمسة ذهبية' },
  { id: 'night', name: 'الليلي', desc: 'أسود أزرق مريح للعين' },
  { id: 'light', name: 'النهاري الهادئ', desc: 'ورقي كريمي فاتح ناعم' },
  { id: 'glass', name: 'الزجاجي الأنيق', desc: 'تدرجات بنفسجية وزجاج شفاف' },
];

function applyTheme(name, { silent = false } = {}) {
  if (!THEMES.some((t) => t.id === name)) name = 'classic';
  state.theme = name;
  document.documentElement.dataset.theme = name;
  store.set('theme', name);
  const t = THEMES.find((x) => x.id === name);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    const colors = { classic: '#08281f', night: '#05080e', light: '#f4eee2', glass: '#0c0914' };
    meta.setAttribute('content', colors[name] || '#08281f');
  }
  const btn = $('#btn-theme');
  if (btn && t) {
    btn.setAttribute('aria-label', `المظهر: ${t.name}`);
    btn.title = `المظهر: ${t.name}`;
  }
  const readerLbl = $('#reader-theme-label');
  if (readerLbl && t) readerLbl.textContent = `المظهر: ${t.name}`;
  if (!silent && t) toast(`تم تفعيل المظهر ${t.name}`);
}

function openThemeSheet() {
  const current = state.theme;
  const html = THEMES.map(
    (t) => `<button class="theme-option ${t.id === current ? 'active' : ''}" data-theme-id="${t.id}">
        <span class="theme-swatch swatch-${t.id}" aria-hidden="true"></span>
        <span class="theme-text"><b>${t.name}</b><small>${t.desc}</small></span>
        <span class="theme-check">${t.id === current ? ICON_CHECK : ''}</span>
      </button>`
  ).join('');
  openSheet(
    `<h3 id="sheet-title">مظهر التطبيق</h3>
     <p class="sub">اختر المظهر الذي يريح عينك. يُحفظ اختيارك تلقائيًا على هذا الجهاز.</p>
     <div class="theme-list">${html}</div>`,
    (root) => {
      root.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-theme-id]');
        if (!btn) return;
        applyTheme(btn.dataset.themeId);
        closeSheet();
      });
    }
  );
}

/* ---------------------------- حجم خط التطبيق ----------------------------- */

function applyAppFont(scale, { silent = false } = {}) {
  scale = Math.round(clamp(+scale || 100, 90, 160));
  state.appFont = scale;
  // واجهة التطبيق تكبر حتى ١٢٥٪، وما فوق ذلك يخصّ نص القرآن وحده
  const uiScale = Math.min(scale, 125);
  document.documentElement.style.fontSize = uiScale + '%';
  document.documentElement.style.setProperty('--app-scale', String(uiScale / 100));
  store.set('appFont', scale);
  applyQuranSize();
  if (els.reader && els.reader.classList.contains('open')) {
    if (state.reader.flow === 'scroll' && els.reader.classList.contains('flow-mode')) {
      applyFlowFont();
      scrollFlowTo(state.reader.page || 1);
      requestAnimationFrame(() => scrollFlowTo(state.reader.page || 1));
    } else {
      fitMushafPages();
    }
  }
  const btn = $('#btn-font');
  if (btn) {
    btn.setAttribute('aria-label', `حجم الخط: ${ar(scale)}٪`);
    btn.title = `حجم الخط: ${ar(scale)}٪`;
  }
  if (!silent) toast(`حجم الخط: ${ar(scale)}٪`);
}

function applyQuranBold(on, { silent = true } = {}) {
  state.quranBold = !!on;
  store.set('quranBold', state.quranBold);
  document.documentElement.classList.toggle('quran-bold', state.quranBold);
  if (els.reader && els.reader.classList.contains('open') && state.reader.mushaf) {
    if (state.reader.flow === 'scroll' && els.reader.classList.contains('flow-mode')) {
      applyFlowFont();
      scrollFlowTo(state.reader.page || 1);
      requestAnimationFrame(() => scrollFlowTo(state.reader.page || 1));
    } else {
      fitMushafPages();
    }
  }
  if (!silent) toast(state.quranBold ? 'تم تفعيل الخط العريض' : 'تمت العودة للخط العادي');
}

function applyQuranSize() {
  if (!els.reader) return;
  const px = (state.reader.font * state.appFont) / 100;
  els.reader.style.setProperty('--quran-size', px.toFixed(1) + 'px');
}

function openFontSheet() {
  openSheet(
    `<h3 id="sheet-title">حجم الخط</h3>
     <p class="sub">اختر حجمًا مريحًا للقراءة. يُطبَّق على التطبيق والمصحف ويُحفظ تلقائيًا ليعود كما هو في كل مرة.</p>
     <div class="font-preview${state.quranBold ? ' bold' : ''}" id="font-preview">
       <span>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</span>
       <small>${ar(state.appFont)}٪</small>
     </div>
     <div class="font-controls">
       <button class="btn ghost small" data-font-step="-10" aria-label="تصغير الخط">أ−</button>
       <input id="app-font-range" type="range" min="90" max="160" step="5" value="${state.appFont}" aria-label="حجم خط التطبيق">
       <button class="btn ghost small" data-font-step="10" aria-label="تكبير الخط">أ+</button>
     </div>
     <div class="font-bold-row">
       <button class="btn ghost small${state.quranBold ? ' on' : ''}" id="sheet-bold-toggle" aria-pressed="${state.quranBold}">
         <b>ب</b> خط عريض${state.quranBold ? ' ✓' : ''}
       </button>
       <span class="tiny">اجعله سميكًا إذا كان الخط رفيعًا على شاشتك.</span>
     </div>
     <div class="sheet-actions">
       <button class="btn ghost" id="app-font-reset">إعادة الضبط (١٠٠٪)</button>
     </div>
     <p class="tiny font-hint">فوق ١٢٥٪ يكبّر نص المصحف فقط ويتيح التمرير داخل الصفحة. ويُحفظ اختيارك تلقائيًا.</p>`,
    (root) => {
      const range = root.querySelector('#app-font-range');
      const small = root.querySelector('#font-preview small');
      const preview = root.querySelector('#font-preview');
      const boldBtn = root.querySelector('#sheet-bold-toggle');
      const set = (value, silent) => {
        applyAppFont(value, { silent });
        range.value = state.appFont;
        small.textContent = `${ar(state.appFont)}٪`;
      };
      range.addEventListener('input', () => set(range.value, true));
      root.addEventListener('click', (e) => {
        const step = e.target.closest('[data-font-step]');
        if (step) {
          set(state.appFont + +step.dataset.fontStep, true);
          return;
        }
        if (e.target.closest('#sheet-bold-toggle')) {
          applyQuranBold(!state.quranBold);
          boldBtn.classList.toggle('on', state.quranBold);
          boldBtn.setAttribute('aria-pressed', String(state.quranBold));
          boldBtn.innerHTML = `<b>ب</b> خط عريض${state.quranBold ? ' ✓' : ''}`;
          preview.classList.toggle('bold', state.quranBold);
          return;
        }
        if (e.target.closest('#app-font-reset')) set(100, true);
      });
    }
  );
}

/* --------------------------- وضع قراءة المصحف ---------------------------- */

const READER_DISPLAYS = [
  { id: 'current', name: 'الوضع الحالي', desc: 'ألوان مظهر التطبيق المختار' },
  { id: 'day', name: 'النهاري', desc: 'ورق فاتح صافٍ وواضح' },
  { id: 'night', name: 'الليلي', desc: 'خلفية داكنة مريحة للعين' },
];

function applyReaderDisplay(id, { silent = false } = {}) {
  if (!READER_DISPLAYS.some((d) => d.id === id)) id = 'current';
  state.reader.display = id;
  if (els.reader) {
    els.reader.classList.toggle('display-day', id === 'day');
    els.reader.classList.toggle('display-night', id === 'night');
  }
  store.set('readerDisplay', id);
  $$('#reader-display-opts [data-reader-display]').forEach((b) => {
    b.classList.toggle('on', b.dataset.readerDisplay === id);
  });
  if (!silent) toast(`وضع القراءة: ${READER_DISPLAYS.find((d) => d.id === id).name}`);
}

/* ------------------------------- التوست ---------------------------------- */

let toastTimer = null;
function toast(message, duration = 2800) {
  if (!els.toast) return;
  els.toast.textContent = message;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), duration);
}

/* ------------------------------- النوافذ --------------------------------- */

function openSheet(html, onMount) {
  els.sheetContent.innerHTML = html;
  els.sheet.hidden = false;
  document.body.style.overflow = 'hidden';
  if (typeof onMount === 'function') onMount(els.sheetContent);
  requestAnimationFrame(() => {
    const focusable = els.sheetContent.querySelector('input, textarea, select, button');
    if (focusable && window.matchMedia('(min-width: 620px)').matches) focusable.focus();
  });
}

function closeSheet() {
  els.sheet.hidden = true;
  els.sheetContent.innerHTML = '';
  if (!els.reader.classList.contains('open')) document.body.style.overflow = '';
}

function openDialog({ title, message, confirmText = 'تأكيد', cancelText = 'إلغاء', danger = false, onConfirm }) {
  openSheet(
    `<h3>${escapeHtml(title)}</h3>
     <p class="sub">${escapeHtml(message)}</p>
     <div class="sheet-actions">
       <button class="btn ${danger ? 'danger' : 'gold'}" id="dlg-confirm">${escapeHtml(confirmText)}</button>
       <button class="btn ghost" id="dlg-cancel">${escapeHtml(cancelText)}</button>
     </div>`,
    (root) => {
      $('#dlg-confirm', root).addEventListener('click', () => {
        closeSheet();
        if (onConfirm) onConfirm();
      });
      $('#dlg-cancel', root).addEventListener('click', closeSheet);
    }
  );
}

/* ------------------------------- التواريخ -------------------------------- */

function setDates() {
  const hijriEl = $('#hijri-date');
  const gregEl = $('#greg-date');
  try {
    hijriEl.textContent = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
      day: 'numeric', month: 'long', year: 'numeric',
    }).format(new Date());
  } catch (e) {
    try {
      hijriEl.textContent = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
        day: 'numeric', month: 'long', year: 'numeric',
      }).format(new Date());
    } catch (e2) {
      hijriEl.textContent = '';
    }
  }
  try {
    gregEl.textContent = new Intl.DateTimeFormat('ar-EG', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    }).format(new Date());
  } catch (e) {
    gregEl.textContent = '';
  }
}

/* ------------------------------- التنقل ---------------------------------- */

function showView(name, { silent = false } = {}) {
  if (!VIEWS.includes(name)) name = 'home';
  state.view = name;
  $$('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + name));
  $$('.tab').forEach((t) => {
    const on = t.dataset.view === name;
    t.classList.toggle('active', on);
    if (on) t.setAttribute('aria-current', 'page');
    else t.removeAttribute('aria-current');
  });
  document.title = `${VIEW_TITLES[name]} — نور`;
  window.scrollTo(0, 0);
  if (name === 'qibla') qibla.show();
  else qibla.hide();
  if (name === 'prayer') prayerTick();
  if (!silent && location.hash !== '#' + name) location.hash = name;
}

function navigate(name) {
  if (location.hash !== '#' + name) location.hash = name;
  else showView(name, { silent: true });
}

function route() {
  const raw = decodeURIComponent(location.hash.replace(/^#/, ''));
  const m = raw.match(/^s(\d+)(?:\/(\d+))?$/);
  if (m) {
    showView('quran', { silent: true });
    openReader(clamp(+m[1], 1, 114), m[2] ? +m[2] : null);
    return;
  }
  const pm = raw.match(/^p(\d+)$/);
  if (pm) {
    showView('quran', { silent: true });
    openPage(clamp(+pm[1], 1, 604));
    return;
  }
  hideReader();
  if (VIEWS.includes(raw)) {
    showView(raw, { silent: true });
    if (raw === 'home') scheduleDailyMessage();
  } else {
    showView('home', { silent: true });
    scheduleDailyMessage();
  }
}

/* ------------------------------- المصحف ---------------------------------- */

function normalizeArabic(text) {
  return String(text)
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

function loadQuran() {
  if (state.quran) return Promise.resolve(state.quran);
  if (state.quranPromise) return state.quranPromise;
  state.quranPromise = Promise.all([
    fetch('data/quran.json').then((res) => {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }),
    fetch('data/quran-meta.json')
      .then((res) => (res.ok ? res.json() : null))
      .catch(() => null),
  ])
    .then(([data, meta]) => {
      state.quran = data;
      state.quranMeta = meta;
      buildQuranIndex();
      onQuranReady();
      return data;
    })
    .catch((err) => {
      state.quranPromise = null;
      showQuranError(err);
      throw err;
    });
  return state.quranPromise;
}

function buildQuranIndex() {
  if (!state.quran) return;
  const flat = [];
  state.quran.surahs.forEach((su, si) => {
    const pages = (state.quranMeta && state.quranMeta.ayahPages[String(si + 1)]) || [];
    const juzs = (state.quranMeta && state.quranMeta.ayahJuz[String(si + 1)]) || [];
    su.ayahs.forEach((text, ai) => {
      flat.push({
        s: si + 1,
        a: ai + 1,
        text,
        norm: normalizeArabic(text),
        p: pages[ai] || 1,
        j: juzs[ai] || 1,
      });
    });
  });
  state.quranFlat = flat;
  state.pageIndex = {};
  state.pageSurahs = {};
  state.surahPages = {};
  flat.forEach((item, idx) => {
    if (state.pageIndex[item.p] === undefined) state.pageIndex[item.p] = idx;
    const set = state.pageSurahs[item.p] || (state.pageSurahs[item.p] = []);
    if (!set.includes(item.s)) set.push(item.s);
    const surahSet = state.surahPages[item.s] || (state.surahPages[item.s] = new Set());
    surahSet.add(item.p);
  });
}

function onQuranReady() {
  renderSurahList();
  renderHomeVerse();
  renderAdhkar();
  renderHome();
  renderLastRead();
  renderBookmarks();
  updateQuranListChrome();
  scheduleDailyMessage();
}

function showQuranError(err) {
  const list = $('#surah-list');
  if (state.quran) return;
  list.innerHTML = `<div class="empty-state">
      <b>تعذّر تحميل المصحف</b>
      <p class="tiny">تأكد أن الملفات كاملة وأن التطبيق يعمل من خلال سيرفر (وليس بفتح الملف مباشرة).</p>
      <button class="btn gold small" id="quran-retry" style="margin-top:12px">إعادة المحاولة</button>
    </div>`;
  const retry = $('#quran-retry');
  if (retry) retry.addEventListener('click', () => {
    list.innerHTML = '<div class="skeleton-row"></div><div class="skeleton-row"></div><div class="skeleton-row"></div>';
    loadQuran().then(() => route()).catch(() => {});
  });
  console.warn('Quran load failed:', err);
}

function surahStartPage(sNum) {
  const start = state.quranMeta && state.quranMeta.surahStart && state.quranMeta.surahStart[String(sNum)];
  return start ? start.p : 1;
}

function surahTitle(sNum) {
  const names = state.quranMeta && state.quranMeta.surahNames;
  if (names && names[sNum - 1]) return names[sNum - 1];
  const su = state.quran && state.quran.surahs[sNum - 1];
  return su ? `سورة ${su.name}` : '';
}

function surahShort(sNum) {
  return surahTitle(sNum).replace(/^سُورَةُ\s+|^سورة\s+/, '');
}

function buildSurahRowsFragment(items) {
  const frag = document.createDocumentFragment();
  items.forEach((s) => {
    const startPage = surahStartPage(s.n);
    const title = surahTitle(s.n);
    const btn = document.createElement('button');
    btn.className = 'surah-row';
    btn.dataset.surah = s.n;
    btn.dataset.page = startPage;
    btn.setAttribute('aria-label', `${title}، آياتها ${ar(s.ayahs.length)}، صفحة ${ar(startPage)}`);
    btn.innerHTML = `
      <span class="surah-idx-num">${ar(s.n)}</span>
      <span class="surah-idx-body">
        <span class="surah-idx-name">${escapeHtml(title)}</span>
        <span class="surah-idx-meta">
          <span class="surah-idx-en">${escapeHtml(s.type)} • ${escapeHtml(s.en)}</span>
          <span class="surah-idx-ayahs"><span>آياتها</span><b>${ar(s.ayahs.length)}</b></span>
        </span>
      </span>
      <span class="surah-idx-page">${ar(startPage)}</span>`;
    frag.appendChild(btn);
  });
  return frag;
}

function syncFilterChips() {
  const wrap = $('#surah-filters');
  if (!wrap) return;
  $$('.chip', wrap).forEach((c) => {
    const on = c.dataset.filter === state.filter;
    c.classList.toggle('active', on);
    c.setAttribute('aria-selected', on ? 'true' : 'false');
  });
}

function updateQuranListChrome() {
  const count = $('#quran-count');
  const num = $('#idx-head-num');
  const title = $('#idx-head-title');
  const page = $('#idx-head-page');
  if (state.filter === 'juz') {
    if (count) count.textContent = '٣٠ جزءًا';
    if (num) num.textContent = 'الجزء';
    if (title) title.textContent = 'فهرس الأجزاء الثلاثين';
    if (page) page.textContent = 'يبدأ صفحة';
  } else if (state.filter === 'pages') {
    if (count) count.textContent = '٦٠٤ صفحة';
    if (num) num.textContent = 'الصفحة';
    if (title) title.textContent = 'فهرس الصفحات — السورة';
    if (page) page.textContent = 'الجزء';
  } else {
    if (count) count.textContent = '١١٤ سورة';
    if (num) num.textContent = 'رقمها';
    if (title) title.textContent = 'الفهرس — السورة والآيات';
    if (page) page.textContent = 'الصفحة';
  }
}

function renderSurahList() {
  const list = $('#surah-list');
  if (!list || !state.quran) return;
  updateQuranListChrome();
  if (state.filter === 'juz') return renderJuzList(list);
  if (state.filter === 'pages') return renderPageList(list);
  renderAllSurahs(list);
}

function emptyQuranList(list) {
  list.innerHTML = `<div class="empty-state"><b>لا توجد نتائج</b><span class="tiny">جرّب اسمًا آخر أو رقمًا مختلفًا.</span></div>`;
}

function renderAllSurahs(list) {
  const q = normalizeArabic(state.query).toLowerCase();
  const qNum = toLatinDigits(state.query).replace(/\D/g, '');
  const items = state.quran.surahs.filter((s) => {
    if (!q && !qNum) return true;
    if (qNum && String(s.n) === qNum) return true;
    if (q && normalizeArabic(s.name).includes(q)) return true;
    if (q && normalizeArabic(surahTitle(s.n)).includes(q)) return true;
    if (q && normalizeArabic(s.en).toLowerCase().includes(q)) return true;
    return false;
  });

  if (!items.length) return emptyQuranList(list);

  list.innerHTML = '';
  list.appendChild(buildSurahRowsFragment(items));
}

function buildIndexRowsFragment(rows) {
  const frag = document.createDocumentFragment();
  rows.forEach((row) => {
    const btn = document.createElement('button');
    btn.className = 'surah-row quran-idx-row';
    btn.dataset.page = row.page;
    btn.innerHTML = `
      <span class="surah-idx-num">${ar(row.num)}</span>
      <span class="surah-idx-body">
        <span class="surah-idx-name">${escapeHtml(row.title)}</span>
        <span class="surah-idx-en">${escapeHtml(row.sub)}</span>
      </span>
      <span class="surah-idx-page">${ar(row.side)}</span>`;
    frag.appendChild(btn);
  });
  return frag;
}

function renderJuzList(list) {
  if (!state.quranMeta) return emptyQuranList(list);
  const q = normalizeArabic(state.query).toLowerCase();
  const qNum = toLatinDigits(state.query).replace(/\D/g, '');
  const juzs = state.quranMeta.juzs.filter((j) => {
    if (!q && !qNum) return true;
    const suName = surahTitle(j.s);
    if (qNum && String(j.j) === qNum) return true;
    if (q && normalizeArabic(j.name || '').includes(q)) return true;
    if (q && normalizeArabic(suName).includes(q)) return true;
    return false;
  });

  if (!juzs.length) return emptyQuranList(list);

  list.innerHTML = '';
  list.appendChild(
    buildIndexRowsFragment(
      juzs.map((j) => ({
        num: j.j,
        title: juzLabelText(j.j),
        sub: `يبدأ من ${surahTitle(j.s)} — الآية ${ar(j.a || 1)}`,
        side: j.p,
        page: j.p,
      }))
    )
  );
}

function renderPageList(list) {
  if (!state.quranMeta || !state.pageSurahs) return emptyQuranList(list);
  const q = normalizeArabic(state.query).toLowerCase();
  const qNum = toLatinDigits(state.query).replace(/\D/g, '');

  // كل الصفحات الـ٦٠٤ بالترتيب: رقم الصفحة واسم السورة الموجودة فيها،
  // و«بداية السورة» تظهر عند أول صفحة من كل سورة.
  const rows = [];
  for (let p = 1; p <= 604; p++) {
    const meta = state.quranMeta.pages[p - 1];
    if (!meta) continue;
    const names = state.pageSurahs[p] || [meta.s];
    const starts = names.filter((n) => surahStartPage(n) === p);
    const title = names.map((n) => surahTitle(n)).join(' • ');
    if (qNum) {
      if (String(p) !== qNum && !names.some((n) => String(n) === qNum)) continue;
    } else if (q && !normalizeArabic(title).includes(q)) {
      continue;
    }
    rows.push({ p, title, starts, j: meta.j });
  }

  if (!rows.length) return emptyQuranList(list);

  const frag = document.createDocumentFragment();
  rows.forEach((row) => {
    const btn = document.createElement('button');
    btn.className = 'surah-row quran-idx-row pages-by-page';
    btn.dataset.page = row.p;
    btn.innerHTML = `
      <span class="surah-idx-num">${ar(row.p)}</span>
      <span class="surah-idx-body">
        <span class="surah-idx-name">${escapeHtml(row.title)}</span>
        <span class="surah-idx-meta">${
          row.starts.length
            ? `<span class="surah-idx-count">${
                row.starts.length > 1 ? 'بداية سور' : 'بداية السورة'
              }</span>`
            : ''
        }</span>
      </span>
      <span class="surah-idx-page">${ar(row.j)}</span>`;
    frag.appendChild(btn);
  });
  list.innerHTML = '';
  list.appendChild(frag);
}

function renderHomeVerse() {
  if (!state.quran) return;
  const refs = [
    [2, 152], [13, 28], [94, 5], [3, 139], [2, 186], [40, 60], [65, 3], [39, 53],
    [2, 45], [33, 41], [29, 45], [50, 16], [57, 4], [8, 46], [2, 286], [6, 17],
    [16, 97], [17, 82], [20, 114], [25, 74], [30, 21], [49, 13], [55, 13], [64, 11],
    [92, 5], [93, 5], [103, 3], [3, 159], [41, 34], [25, 63], [2, 216], [24, 35],
  ];
  const key = todayKey();
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const [s, a] = refs[h % refs.length];
  const surah = state.quran.surahs[s - 1];
  if (!surah) return;
  state.homeVerse = { s, a };
  $('#verse-text').textContent = surah.ayahs[a - 1];
  $('#verse-ref').textContent = `${surahTitle(s)} — الآية ${ar(a)}`;
  const openBtn = $('#verse-open');
  openBtn.onclick = () => openSurah(s, a);
}

function verseShareText(s, a) {
  if (!state.quran) return '';
  const surah = state.quran.surahs[s - 1];
  if (!surah) return '';
  return `${surah.ayahs[a - 1]}\n\n${surahTitle(s)} — الآية ${ar(a)}\n— من تطبيق نور`;
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch (e2) {
      return false;
    }
  }
}

async function shareVerse(s, a) {
  if (!state.quran) {
    toast('المصحف لم يُحمّل بعد');
    return;
  }
  const text = verseShareText(s, a);
  if (navigator.share) {
    try {
      await navigator.share({ title: 'رسالة قرآنية — نور', text });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  toast((await copyText(text)) ? 'تم نسخ الرسالة القرآنية' : 'تعذّر المشاركة على هذا الجهاز');
}

function renderHome() {
  const total = state.tasbih ? state.tasbih.total : 0;
  $('#home-total-tasbih').textContent = ar(total);
  $('#home-bookmarks-count').textContent = ar(state.bookmarks.length);

  const adhkarSub = $('#home-adhkar-sub');
  if (adhkarSub) {
    if (state.adhkar.data) {
      ensureAdhkarDate();
      const items = state.adhkar.data[state.adhkar.period] || [];
      const counts = state.adhkar.counts[state.adhkar.period] || {};
      const done = items.filter((it) => (counts[it.id] || 0) >= it.repeat).length;
      adhkarSub.textContent =
        done >= items.length && items.length
          ? 'أتممت أذكار اليوم ✓'
          : `أتممت ${ar(done)} من ${ar(items.length)}`;
    } else {
      adhkarSub.textContent = 'حصنك اليومي من الكتاب والسنة';
    }
  }

  if (state.quran && state.lastRead) {
    const su = state.quran.surahs[state.lastRead.s - 1];
    if (su) {
      $('#home-quran-sub').textContent = `متابعة من ${surahTitle(state.lastRead.s)}`;
      return;
    }
  }
  $('#home-quran-sub').textContent = '١١٤ سورة كاملة — تعمل بدون إنترنت';
}

function renderLastRead() {
  const card = $('#last-read-card');
  if (!card) return;
  if (!state.quran || !state.lastRead) {
    card.hidden = true;
    return;
  }
  const su = state.quran.surahs[state.lastRead.s - 1];
  if (!su) {
    card.hidden = true;
    return;
  }
  const p = state.lastRead.p || pageOfAyah(state.lastRead.s, state.lastRead.a);
  card.hidden = false;
  $('#last-read-title').textContent = `${surahTitle(state.lastRead.s)} — صفحة ${ar(p)} • آية ${ar(state.lastRead.a)}`;
  $('#last-read-open').onclick = () => {
    if (state.reader.mushaf && state.quranMeta) openPage(p, { s: state.lastRead.s, a: state.lastRead.a });
    else openSurah(state.lastRead.s, state.lastRead.a);
  };
}

function saveLastRead(s, a, p) {
  if (!s) return;
  const page = p || pageOfAyah(s, a);
  const prev = state.lastRead;
  if (prev && prev.s === s && prev.a === a && prev.p === page) return;
  state.lastRead = { s, a, p: page, ts: Date.now() };
  store.set('lastRead', state.lastRead);
  renderLastRead();
  renderHome();
}

function renderBookmarks() {
  const wrap = $('#bookmarks-wrap');
  const strip = $('#bookmarks-strip');
  if (!wrap || !strip) return;
  if (!state.quran || !state.bookmarks.length) {
    wrap.hidden = true;
    $('#home-bookmarks-count').textContent = ar(state.bookmarks.length);
    return;
  }
  wrap.hidden = false;
  strip.innerHTML = state.bookmarks
    .slice()
    .sort((a, b) => a.s - b.s || a.a - b.a)
    .map((b) => {
      const su = state.quran.surahs[b.s - 1];
      if (!su) return '';
      return `<span class="bookmark-chip" data-bs="${b.s}" data-ba="${b.a}">
        ${escapeHtml(surahTitle(b.s))} • ${ar(b.a)}
        <button data-remove="${b.s}:${b.a}" aria-label="حذف العلامة">×</button>
      </span>`;
    })
    .join('');
  $('#home-bookmarks-count').textContent = ar(state.bookmarks.length);
}

function toggleBookmark() {
  const s = state.reader.surah;
  const a = state.reader.ayah;
  if (!s) return;
  const idx = state.bookmarks.findIndex((b) => b.s === s && b.a === a);
  if (idx >= 0) {
    state.bookmarks.splice(idx, 1);
    toast('تمت إزالة العلامة');
  } else {
    state.bookmarks.push({ s, a, p: state.reader.page || pageOfAyah(s, a), ts: Date.now() });
    toast(`تم حفظ العلامة عند ${surahTitle(s)} — آية ${ar(a)}`);
  }
  store.set('bookmarks', state.bookmarks);
  renderBookmarks();
  updateBookmarkButtons();
  if (state.reader.mushaf) refreshPageRibbon();
}

function goToSavedBookmark() {
  if (!state.quran) return;
  if (!state.bookmarks.length) {
    if (state.lastRead) {
      const p = state.lastRead.p || pageOfAyah(state.lastRead.s, state.lastRead.a);
      openPage(p, { s: state.lastRead.s, a: state.lastRead.a });
      toast('تم الانتقال إلى آخر موضع قراءة');
    } else {
      toast('لا توجد علامة محفوظة بعد — اضغط «حفظ علامة»');
    }
    return;
  }
  if (state.bookmarks.length === 1) {
    const b = state.bookmarks[0];
    const p = b.p || pageOfAyah(b.s, b.a);
    if (state.reader.mushaf) openPage(p, { s: b.s, a: b.a });
    else openSurah(b.s, b.a);
    return;
  }
  const itemsHtml = state.bookmarks
    .slice()
    .sort((a, b) => (b.ts || 0) - (a.ts || 0))
    .map((b) => {
      const su = state.quran.surahs[b.s - 1];
      if (!su) return '';
      const p = b.p || pageOfAyah(b.s, b.a);
      return `<button class="qsearch-item" data-bm-s="${b.s}" data-bm-a="${b.a}" data-bm-p="${p}">
        <div class="qsearch-head">
          <span>${escapeHtml(surahTitle(b.s))} — الآية ${ar(b.a)}</span>
          <span>صفحة ${ar(p)}</span>
        </div>
        <div class="qsearch-text">${escapeHtml(su.ayahs[b.a - 1] || '')}</div>
      </button>`;
    })
    .join('');
  openSheet(
    `<h3 id="sheet-title">علامات القراءة المحفوظة</h3>
     <p class="sub">اختر العلامة للانتقال مباشرة إلى موضعها في المصحف.</p>
     <div class="qsearch-results">${itemsHtml}</div>`,
    (root) => {
      root.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-bm-s]');
        if (!btn) return;
        const s = +btn.dataset.bmS;
        const a = +btn.dataset.bmA;
        const p = +btn.dataset.bmP;
        closeSheet();
        if (state.reader.mushaf) openPage(p, { s, a });
        else openSurah(s, a);
      });
    }
  );
}

function refreshPageRibbon() {
  const pageEl = $('.mushaf-page', els.ayahs);
  if (!pageEl) return;
  const old = $('.page-ribbon', pageEl);
  if (old) old.remove();
  const bm = bookmarkInPage(state.reader.page);
  if (bm) pageEl.insertAdjacentHTML('afterbegin', ribbonHtml(bm));
}

function updateBookmarkButtons() {
  const exists = state.bookmarks.some((b) => b.s === state.reader.surah && b.a === state.reader.ayah);
  ['#reader-bookmark'].forEach((sel) => {
    const btn = $(sel);
    if (btn) {
      btn.classList.toggle('on', exists);
      btn.setAttribute('aria-label', exists ? 'إزالة العلامة' : 'حفظ علامة');
    }
  });
}

/* ------------------------------ قارئ المصحف ------------------------------ */

const JUZ_ORDINALS = [
  'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر',
  'الحادي عشر', 'الثاني عشر', 'الثالث عشر', 'الرابع عشر', 'الخامس عشر', 'السادس عشر', 'السابع عشر', 'الثامن عشر', 'التاسع عشر', 'العشرون',
  'الحادي والعشرون', 'الثاني والعشرون', 'الثالث والعشرون', 'الرابع والعشرون', 'الخامس والعشرون', 'السادس والعشرون', 'السابع والعشرون', 'الثامن والعشرون', 'التاسع والعشرون', 'الثلاثون',
];

const JALALAH_TOKENS = new Set([
  'الله', 'لله', 'بالله', 'تالله', 'فالله', 'فلله', 'والله', 'ولله', 'وتالله', 'ابالله', 'ءالله', 'اللهم',
]);

function normalizeToken(w) {
  return w
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا');
}

function formatQuranText(text) {
  return String(text)
    .split(/(\s+)/)
    .map((part) => {
      if (!part || /^\s+$/.test(part)) return part;
      const safe = escapeHtml(part);
      return JALALAH_TOKENS.has(normalizeToken(part))
        ? `<span class="jalalah">${safe}</span>`
        : safe;
    })
    .join('');
}

const AYAH_ROSETTE_SVG = `<svg viewBox="0 0 40 40" aria-hidden="true">
  <polygon points="20,2 24.5,8.5 32.5,7.5 31.5,15.5 38,20 31.5,24.5 32.5,32.5 24.5,31.5 20,38 15.5,31.5 7.5,32.5 8.5,24.5 2,20 8.5,15.5 7.5,7.5 15.5,8.5" fill="rgba(212,175,55,0.16)" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>
  <circle cx="20" cy="20" r="11.5" fill="var(--paper)" stroke="currentColor" stroke-width="1.15"/>
  <circle cx="20" cy="20" r="9.2" fill="rgba(212,175,55,0.08)" stroke="currentColor" stroke-width="0.55" stroke-dasharray="1.5 1.5"/>
</svg>`;

function ayahNumHtml(num) {
  return `<span class="ayah-num" title="اضغط للاستماع للآية">${AYAH_ROSETTE_SVG}<b>${ar(num)}</b></span>`;
}

function juzLabelText(j) {
  return `الجزء ${JUZ_ORDINALS[j - 1] || ar(j)}`;
}

function hizbLabelText(hq) {
  const q = clamp(+hq || 1, 1, 240);
  const hizb = Math.ceil(q / 4);
  const rem = (q - 1) % 4;
  const prefixes = ['', '¼ ', '½ ', '¾ '];
  return `${prefixes[rem]}الحزب ${ar(hizb)}`;
}

function showMushafHud(text) {
  if (!els.mushafHud || !els.mushafHudText) return;
  els.mushafHudText.textContent = text;
  els.mushafHud.classList.add('show');
  clearTimeout(state.reader.hudTimer);
  state.reader.hudTimer = setTimeout(() => {
    if (els.mushafHud) els.mushafHud.classList.remove('show');
  }, 1350);
}

function setReaderControlsHidden(hidden) {
  state.reader.controlsHidden = !!hidden;
  if (!els.reader) return;
  els.reader.classList.toggle('controls-hidden', state.reader.controlsHidden);
  if (state.reader.controlsHidden) {
    const tools = $('#reader-tools');
    if (tools) tools.hidden = true;
  }
  // إطار الصفحة والنص ثابتان: لا نعيد ضبط الخط عند إظهار/إخفاء الشريط
}

function pageOfAyah(s, a) {
  const pages = state.quranMeta && state.quranMeta.ayahPages[String(s)];
  return (pages && pages[a - 1]) || 1;
}

function indexOfAyah(s, a) {
  const flat = state.quranFlat;
  if (!flat) return -1;
  let lo = 0;
  let hi = flat.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const it = flat[mid];
    if (it.s === s && it.a === a) return mid;
    if (it.s < s || (it.s === s && it.a < a)) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}

function pageRange(p) {
  const flat = state.quranFlat || [];
  const start = state.pageIndex && state.pageIndex[p] !== undefined ? state.pageIndex[p] : 0;
  const end = state.pageIndex && state.pageIndex[p + 1] !== undefined ? state.pageIndex[p + 1] : flat.length;
  return { start, end };
}

function bookmarkInPage(p) {
  const { start, end } = pageRange(p);
  return state.bookmarks.find((b) => {
    const idx = indexOfAyah(b.s, b.a);
    return idx >= start && idx < end;
  }) || null;
}

function ribbonHtml(bookmark) {
  if (!bookmark || !state.quran) return '';
  const su = state.quran.surahs[bookmark.s - 1];
  if (!su) return '';
  return `<div class="page-ribbon"><span>علامة الحفظ</span><small>${escapeHtml(surahTitle(bookmark.s))} • ${ar(bookmark.a)}</small></div>`;
}

function openSurah(n, a) {
  const hash = `s${n}` + (a && a > 1 ? `/${a}` : '');
  if (location.hash === '#' + hash) {
    showView('quran', { silent: true });
    openReader(n, a);
  } else {
    location.hash = hash;
  }
}

function openPage(p, anchor, opts) {
  p = clamp(+p || 1, 1, 604);
  if (!state.quran || !state.quranMeta) {
    if (!state.reader.mushaf) setReaderMushaf(true);
    showView('quran', { silent: true });
    loadQuran()
      .then(() => openPage(p, anchor, opts))
      .catch(() => toast('تعذّر تحميل المصحف — أعد فتح التطبيق'));
    return;
  }
  state.reader.mushaf = true;
  store.set('readerMushaf', true);
  applyReaderMode();
  showReaderShell();
  if (state.reader.flow === 'scroll') {
    // نضبط حجم الصفحة أولًا ليكون خط التمرير المتصل بنفس حجم خط وضع الصفحات
    if (!state.reader.baseSize) {
      els.reader.classList.remove('flow-mode');
      renderMushafPage(p, anchor, { ...(opts || {}), silentHud: true });
    }
    enterFlow(p, anchor);
  } else {
    renderMushafPage(p, anchor, opts);
  }
  if (location.hash !== `#p${p}`) history.replaceState(null, '', `#p${p}`);
}

function showReaderShell() {
  els.reader.classList.add('open');
  els.reader.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  applyQuranSize();
  applyReaderDisplay(state.reader.display, { silent: true });
  setReaderControlsHidden(false);
}

function openReader(n, targetAyah) {
  n = clamp(+n || 1, 1, 114);

  if (!state.quran) {
    showView('quran', { silent: true });
    loadQuran()
      .then(() => openReader(n, targetAyah))
      .catch(() => toast('تعذّر تحميل المصحف — أعد فتح التطبيق'));
    return;
  }

  const su = state.quran.surahs[n - 1];
  if (!su) return;

  if (state.audio.surah && state.audio.surah !== n) stopAudio();

  state.reader.surah = n;
  state.reader.ayah = clamp(targetAyah || 1, 1, su.ayahs.length);
  showReaderShell();
  applyReaderMode();

  if (state.reader.mushaf && state.quranMeta) {
    const p = pageOfAyah(n, state.reader.ayah);
    if (state.reader.flow === 'scroll') {
      if (!state.reader.baseSize) {
        els.reader.classList.remove('flow-mode');
        renderMushafPage(p, { s: n, a: state.reader.ayah }, { silentHud: true });
      }
      enterFlow(p, { s: n, a: state.reader.ayah });
    } else {
      renderMushafPage(p, { s: n, a: state.reader.ayah });
    }
    if (location.hash !== `#p${p}`) history.replaceState(null, '', `#p${p}`);
  } else {
    renderSurahPage(n, state.reader.ayah);
  }
}

function applyReaderMode() {
  if (!els.reader) return;
  els.reader.classList.toggle('mushaf-mode', !!state.reader.mushaf);
  const bar = $('#mushaf-bar');
  if (bar) bar.hidden = true;
  const btn = $('#reader-mushaf');
  if (btn) {
    btn.classList.toggle('on', !!state.reader.mushaf);
    btn.setAttribute('aria-label', state.reader.mushaf ? 'التبديل لعرض السورة' : 'وضع صفحات المصحف');
  }
  const lbl = $('#reader-mushaf-label');
  if (lbl) lbl.textContent = state.reader.mushaf ? 'صفحات المصحف ✓' : 'عرض السورة متصلة';
  applyReaderFlowUI();
}

function applyReaderFlowUI() {
  if (!els.reader) return;
  const on = !!state.reader.mushaf && state.reader.flow === 'scroll';
  els.reader.classList.toggle('flow-mode', on);
  const btn = $('#reader-flow-btn');
  if (btn) {
    btn.hidden = !state.reader.mushaf;
    btn.classList.toggle('on', on);
    btn.setAttribute(
      'aria-label',
      on ? 'التبديل إلى تقليب الصفحات يمينًا ويسارًا' : 'التبديل إلى التمرير المتصل أعلى وأسفل'
    );
    btn.title = btn.getAttribute('aria-label');
  }
}

function setReaderFlow(mode, { silent = false } = {}) {
  mode = mode === 'scroll' ? 'scroll' : 'page';
  state.reader.flow = mode;
  store.set('readerFlow', mode);
  applyReaderFlowUI();
  if (!silent) {
    toast(mode === 'scroll' ? 'وضع التمرير: اسحب أعلى وأسفل' : 'وضع الصفحات: اسحب يمينًا ويسارًا');
  }
  if (!els.reader.classList.contains('open') || !state.reader.mushaf) return;
  if (mode === 'scroll') {
    enterFlow(state.reader.page);
  } else {
    els.reader.classList.remove('flow-mode');
    renderMushafPage(state.reader.page, { s: state.reader.surah, a: state.reader.ayah }, { silentHud: true });
  }
}

function setReaderMushaf(on) {
  state.reader.mushaf = !!on;
  store.set('readerMushaf', state.reader.mushaf);
  applyReaderMode();
  if (!els.reader.classList.contains('open')) return;
  if (state.reader.mushaf && state.quranMeta) {
    const p = pageOfAyah(state.reader.surah, state.reader.ayah);
    if (state.reader.flow === 'scroll') {
      if (!state.reader.baseSize) {
        els.reader.classList.remove('flow-mode');
        renderMushafPage(p, { s: state.reader.surah, a: state.reader.ayah }, { silentHud: true });
      }
      enterFlow(p, { s: state.reader.surah, a: state.reader.ayah });
    } else renderMushafPage(p, { s: state.reader.surah, a: state.reader.ayah });
    history.replaceState(null, '', `#p${p}`);
  } else {
    els.reader.classList.remove('flow-mode');
    setReaderControlsHidden(false);
    renderSurahPage(state.reader.surah, state.reader.ayah);
    const a = state.reader.ayah;
    history.replaceState(null, '', `#s${state.reader.surah}` + (a > 1 ? `/${a}` : ''));
  }
}

function renderSurahPage(n, targetAyah) {
  const su = state.quran.surahs[n - 1];
  if (!su) return;

  state.reader.page = pageOfAyah(n, state.reader.ayah);
  updateReaderHeader();
  $('#reader-heading').textContent = surahTitle(n);
  if (els.basmala) els.basmala.hidden = n === 1 || n === 9;

  const parts = [];
  su.ayahs.forEach((text, i) => {
    parts.push(
      `<span class="ayah" id="a-${i + 1}" data-s="${n}" data-a="${i + 1}">${formatQuranText(text)} ${ayahNumHtml(i + 1)}</span> `
    );
  });
  els.ayahs.innerHTML = parts.join('');
  els.readerScroll.scrollTop = 0;

  const prev = $('#prev-surah');
  const next = $('#next-surah');
  if (prev) prev.disabled = n <= 1;
  if (next) next.disabled = n >= 114;

  saveLastRead(n, state.reader.ayah, state.reader.page);
  updateBookmarkButtons();
  attachReaderObserver();

  requestAnimationFrame(() => {
    if (state.reader.ayah > 1) {
      const el = $('#a-' + state.reader.ayah);
      if (el) el.scrollIntoView({ block: 'start' });
    }
  });
}

function buildMushafPageHtml(p, { includeIds = true } = {}) {
  if (!state.quran || !state.quranMeta || !state.quranFlat) return '';
  if (p < 1 || p > 604) return '';
  const meta = state.quranMeta.pages[p - 1];
  if (!meta) return '';
  const { start, end } = pageRange(p);
  const items = state.quranFlat.slice(start, end);
  if (!items.length) return '';

  const parts = [
    `<div class="mushaf-page" data-page="${p}">`,
    ribbonHtml(bookmarkInPage(p)),
    `<i class="mushaf-corner tl" aria-hidden="true"></i><i class="mushaf-corner tr" aria-hidden="true"></i>`,
    `<i class="mushaf-corner bl" aria-hidden="true"></i><i class="mushaf-corner br" aria-hidden="true"></i>`,
    `<div class="mushaf-body">`,
  ];
  items.forEach((item) => {
    if (item.a === 1) {
      parts.push(
        `<div class="mushaf-surah-head"><span>${escapeHtml(surahTitle(item.s))}</span></div>`
      );
      if (item.s !== 1 && item.s !== 9) {
        parts.push(`<p class="mushaf-basmala">${formatQuranText(state.quran.surahs[0].ayahs[0])}</p>`);
      }
    }
    const idAttr = includeIds ? ` id="a-${item.s}-${item.a}"` : '';
    parts.push(
      `<span class="ayah"${idAttr} data-s="${item.s}" data-a="${item.a}">${formatQuranText(item.text)} ${ayahNumHtml(item.a)}</span> `
    );
  });
  parts.push('</div>', '</div>');
  return parts.join('');
}

function renderMushafPage(p, anchor, { silentHud = false } = {}) {
  if (!state.quran || !state.quranMeta || !state.quranFlat) return;
  p = clamp(+p || 1, 1, 604);
  const meta = state.quranMeta.pages[p - 1];
  if (!meta) return;
  const { start, end } = pageRange(p);
  const items = state.quranFlat.slice(start, end);
  if (!items.length) return;

  const prevPageNum = state.reader.page;
  const prevMeta = prevPageNum ? state.quranMeta.pages[prevPageNum - 1] : null;
  state.reader.page = p;

  let focus = anchor && anchor.s ? indexOfAyah(anchor.s, anchor.a) : -1;
  if (focus < start && focus >= 0) focus = start;
  if (focus < start || focus >= end) focus = start;
  const focusItem = state.quranFlat[focus];
  state.reader.surah = focusItem.s;
  state.reader.ayah = focusItem.a;

  updateReaderHeader();
  if (els.basmala) els.basmala.hidden = true;

  els.ayahs.innerHTML = buildMushafPageHtml(p, { includeIds: true });
  els.readerScroll.scrollTop = 0;

  // تجهيز الصفحتين المجاورتين مسبقًا لتقليب حقيقي سلس باللمس
  if (els.ayahsPrev) {
    els.ayahsPrev.innerHTML = p > 1 ? buildMushafPageHtml(p - 1, { includeIds: false }) : '';
  }
  if (els.ayahsNext) {
    els.ayahsNext.innerHTML = p < 604 ? buildMushafPageHtml(p + 1, { includeIds: false }) : '';
  }
  resetStageSlots();
  fitMushafPages();

  updateMushafBar(p, meta);
  saveLastRead(focusItem.s, focusItem.a, p);
  updateBookmarkButtons();
  attachReaderObserver();

  if (!silentHud && (!prevMeta || prevMeta.h !== meta.h || p !== prevPageNum)) {
    showMushafHud(hizbLabelText(meta.h));
  }

  requestAnimationFrame(() => {
    const el = anchor && anchor.s ? $(`#a-${focusItem.s}-${focusItem.a}`) : null;
    if (el) {
      if (focus > start) el.scrollIntoView({ block: 'center' });
      if (anchor.flash) {
        el.classList.add('flash');
        setTimeout(() => el.classList.remove('flash'), 2500);
      }
    }
  });
}

/* ملء صفحة المصحف بالكامل: أكبر حجم خط يدخل بالنص كله، مع هامش صغير فقط.
   إطار الصفحة يبقى ثابت المقاس دائمًا، والنص الزائد يُمرَّر داخل الصفحة. */
function fitMushafPage(pageEl) {
  const scroll = pageEl.closest('.reader-scroll, .mushaf-slot-scroll');
  const paper = pageEl.closest('.reader-paper');
  const body = pageEl.querySelector('.mushaf-body');
  if (!scroll || !paper || !body) return;
  const player = $('#player');
  const playerH = player && !player.hidden ? player.getBoundingClientRect().height : 0;
  const cs = getComputedStyle(paper);
  const frameH = Math.floor(
    scroll.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - playerH - 2
  );
  if (!(frameH > 120)) return;
  const margin = 5;
  // الشريط العلوي أصبح يظهر ويختفي فوق نص الصفحة، فلا نحجز مساحته.
  // هكذا يمتد النص من أعلى الشاشة إلى أسفلها دون أن يتغيّر حجم الصفحة عند ظهور الشريط.
  const availText = Math.max(60, frameH - margin * 2 - 4);

  // نقيس ارتفاع النص قبل تثبيت ارتفاع الصفحة
  pageEl.style.height = '';
  pageEl.style.minHeight = '';
  pageEl.style.paddingTop = '0px';
  pageEl.style.paddingBottom = '0px';
  const BASE_LINE = 2.0;
  pageEl.style.setProperty('--mushaf-line', String(BASE_LINE));
  const applySize = (size) => pageEl.style.setProperty('--quran-size', size.toFixed(1) + 'px');
  const heightAt = (size) => {
    applySize(size);
    void body.offsetHeight;
    return body.getBoundingClientRect().height;
  };
  // أكبر حجم خط يملأ المساحة المتاحة بلا تجاوز (حتى الصفحات القصيرة يكبر خطها لتملأ الصفحة)
  let lo = 8;
  let hi = 64;
  let fill = lo;
  if (heightAt(hi) <= availText) {
    fill = hi;
  } else {
    for (let i = 0; i < 9; i++) {
      const mid = (lo + hi) / 2;
      if (heightAt(mid) <= availText) {
        fill = mid;
        lo = mid;
      } else {
        hi = mid;
      }
    }
  }
  // مفتاح حجم الخط يكبّر/يصغّر النص فوق الملء التلقائي (حتى ١٦٠٪)، ويتيح التمرير داخل الصفحة عند الحاجة
  const zoom = clamp((state.appFont || 100) / 100, 0.9, 1.6);
  applySize(clamp(fill * zoom, 8, 76));
  // توزيع الفراغ المتبقي على تباعد الأسطر حتى تمتلئ الصفحة تمامًا من أعلى وأسفل
  let line = BASE_LINE;
  if (body.getBoundingClientRect().height < availText - 4) {
    let loLine = BASE_LINE;
    let hiLine = 3.0;
    for (let i = 0; i < 6; i++) {
      const mid = (loLine + hiLine) / 2;
      pageEl.style.setProperty('--mushaf-line', mid.toFixed(3));
      void body.offsetHeight;
      if (body.getBoundingClientRect().height <= availText) {
        line = mid;
        loLine = mid;
      } else {
        hiLine = mid;
      }
    }
  }
  pageEl.style.setProperty('--mushaf-line', line.toFixed(3));
  pageEl.style.paddingTop = margin + 'px';
  pageEl.style.paddingBottom = margin + 'px';
  pageEl.style.height = frameH + 'px';
  // رقم الآية داخل السطر قد يكون أطول من السطر نفسه، فنقلّل الخط نصف نقطة عند الحاجة
  // حتى لا يُقصّ آخر سطر بعد تثبيت إطار الصفحة.
  let finalSize = clamp(fill * zoom, 8, 76);
  let guard = 0;
  // عند تكبير المستخدم فوق ١٠٠٪ يُسمح بالتمرير داخل الصفحة، فلا نقلّل الخط.
  if (zoom <= 1.001) {
    while (body.scrollHeight > body.clientHeight && finalSize > 9 && guard++ < 40) {
      finalSize = Math.max(9, finalSize - 0.5);
      applySize(finalSize);
      void body.offsetHeight;
    }
  }
  if (+pageEl.dataset.page === state.reader.page) {
    state.reader.baseSize = finalSize / zoom;
    state.reader.baseLine = line;
  }
  pageEl.scrollTop = 0;
  body.scrollTop = 0;
}

function fitMushafPages() {
  if (!els.reader || !els.reader.classList.contains('open')) return;
  if (!state.reader.mushaf) return;
  if (els.reader.classList.contains('flow-mode')) return;
  $$('.mushaf-slot .mushaf-page', els.reader).forEach((el) => fitMushafPage(el));
}

/* ---------------- وضع التمرير المتصل: الصفحات أسفل بعضها ---------------- */

let flowScrollRaf = 0;
let flowSaveTimer = 0;

function applyFlowFont() {
  if (!els.flow) return;
  const zoom = clamp((state.appFont || 100) / 100, 0.9, 1.6);
  const base = Math.max(state.reader.baseSize || 0, 18);
  const px = clamp(base * zoom, 8, 76);
  els.flow.style.setProperty('--quran-size', px.toFixed(1) + 'px');
  // نفس تباعد الأسطر المستخدم في وضع تقليب الصفحات ليكون شكل الخط متطابقًا تمامًا
  const cur = $('#mushaf-slot-curr .mushaf-page');
  const line = cur ? (getComputedStyle(cur).getPropertyValue('--mushaf-line') || '').trim() : '';
  const saved = state.reader.baseLine ? String(state.reader.baseLine) : '';
  els.flow.style.setProperty('--mushaf-line', line || saved || '2.15');
  // تغيّر حجم الخط يعني تغيّر ارتفاع كل الصفحات، فنصفّر القياسات ونعيد رسم النافذة الحالية
  resetFlowHeights();
}

function flowEstimatedHeight() {
  const vh = els.flow && els.flow.clientHeight ? els.flow.clientHeight : window.innerHeight || 700;
  const zoom = clamp((state.appFont || 100) / 100, 0.9, 1.6);
  return Math.round(clamp(vh * 1.32 * zoom, 340, 2600));
}

/*
 * لا ننشئ محتوى الصفحات الـ٦٠٤ كلها مرة واحدة (كان يستهلك ذاكرة ضخمة ويُسقط الصفحة على iPhone).
 * ننشئ عناصر فارغة بارتفاع تقديري، ثم نرسم فقط الصفحات القريبة من موضع القراءة.
 */
function buildFlowPages() {
  if (state.reader.flowBuilt) return true;
  if (!els.flowTrack || !state.quran || !state.quranMeta || !state.quranFlat) return false;
  const h = flowEstimatedHeight();
  const parts = [];
  for (let p = 1; p <= 604; p++) {
    parts.push(
      `<div class="mushaf-page flow-page" data-page="${p}" data-rendered="0" style="height:${h}px"></div>`
    );
  }
  els.flowTrack.innerHTML = parts.join('');
  state.reader.flowBuilt = true;
  state.reader.flowHeights = {};
  state.reader.flowWinFrom = 0;
  state.reader.flowWinTo = 0;
  return true;
}

function flowPageEl(p) {
  if (!els.flowTrack) return null;
  return els.flowTrack.children[p - 1] || null;
}

function flowBarOffset() {
  // الشريط العلوي يمر فوق الصفحات، فنحجز فقط المنطقة الآمنة أعلى الشاشة (نتوء الهاتف) وهامشًا صغيرًا
  let safe = 0;
  try {
    safe = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-top')) || 0;
  } catch (e) {}
  return safe + 6;
}

function renderFlowPage(p) {
  const el = flowPageEl(p);
  if (!el || el.dataset.rendered === '1') return false;
  const html = buildMushafPageHtml(p, { includeIds: false });
  if (!html) return false;
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  const src = tmp.firstElementChild;
  if (!src) return false;
  el.style.height = '';
  el.innerHTML = src.innerHTML;
  el.dataset.rendered = '1';
  return true;
}

function clearFlowPage(p) {
  const el = flowPageEl(p);
  if (!el || el.dataset.rendered !== '1') return;
  const h = Math.round(el.getBoundingClientRect().height);
  if (h > 0) state.reader.flowHeights[p] = h;
  el.innerHTML = '';
  el.dataset.rendered = '0';
  el.style.height = (state.reader.flowHeights[p] || flowEstimatedHeight()) + 'px';
}

function resetFlowHeights() {
  if (!els.flowTrack) return;
  state.reader.flowHeights = {};
  state.reader.flowWinFrom = 0;
  state.reader.flowWinTo = 0;
  const h = flowEstimatedHeight();
  const kids = els.flowTrack.children;
  for (let i = 0; i < kids.length; i++) {
    kids[i].innerHTML = '';
    kids[i].dataset.rendered = '0';
    kids[i].style.height = h + 'px';
  }
}

function ensureFlowWindow(page) {
  if (!state.reader.flowBuilt || !els.flowTrack) return;
  page = clamp(+page || 1, 1, 604);
  const from = Math.max(1, page - 3);
  const to = Math.min(604, page + 4);
  const kids = els.flowTrack.children;
  const scrollTop = els.flow ? els.flow.scrollTop : 0;
  let delta = 0;

  for (let p = from; p <= to; p++) {
    const el = kids[p - 1];
    if (!el || el.dataset.rendered === '1') continue;
    const oldH = el.offsetHeight;
    const oldTop = el.offsetTop;
    if (!renderFlowPage(p)) continue;
    // إذا كانت الصفحة المرسومة أعلى الشاشة وتغيّر ارتفاعها الفعلي، نحافظ على موضع القراءة
    if (oldTop + oldH <= scrollTop) {
      delta += Math.round(el.getBoundingClientRect().height) - oldH;
    }
  }
  if (delta && els.flow) els.flow.scrollTop = scrollTop + delta;

  const prevFrom = state.reader.flowWinFrom;
  const prevTo = state.reader.flowWinTo;
  if (prevFrom) {
    for (let p = prevFrom; p <= prevTo; p++) {
      if (p >= from && p <= to) continue;
      clearFlowPage(p);
    }
  }
  state.reader.flowWinFrom = from;
  state.reader.flowWinTo = to;
}

function scrollFlowTo(p, { smooth = false } = {}) {
  const el = flowPageEl(p);
  if (!el || !els.flow) return;
  // نرسم نافذة الصفحات أولًا حتى يكون موضع الصفحة الهدف دقيقًا
  ensureFlowWindow(p);
  // offsetTop لا يتأثر بموضع التمرير الحالي، فهو أدق عند تبديل الأوضاع
  const top = Math.max(0, el.offsetTop - flowBarOffset());
  try {
    els.flow.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' });
  } catch (e) {
    els.flow.scrollTop = top;
  }
}

function flowPageAtScroll() {
  if (!els.flowTrack || !els.flowTrack.children.length) return state.reader.page || 1;
  const y = (els.flow ? els.flow.scrollTop : 0) + flowBarOffset() + 2;
  const kids = els.flowTrack.children;
  let lo = 0;
  let hi = kids.length - 1;
  let best = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (kids[mid].offsetTop <= y) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best + 1;
}

function flowAyahEl(s, a) {
  if (!els.flow) return null;
  return $(`.mushaf-flow .ayah[data-s="${s}"][data-a="${a}"]`);
}

function syncReaderToPage(p, { anchor = null } = {}) {
  if (!state.quranMeta) return;
  const meta = state.quranMeta.pages[p - 1];
  const { start } = pageRange(p);
  const item = state.quranFlat && state.quranFlat[start];
  state.reader.page = p;
  if (item) {
    state.reader.surah = item.s;
    state.reader.ayah = item.a;
  }
  updateMushafBar(p, meta);
  updateReaderHeader();
  if (item) saveLastRead(item.s, item.a, p);
  updateBookmarkButtons();
  if (anchor && anchor.s && anchor.a) {
    const anchorPage = pageOfAyah(anchor.s, anchor.a);
    if (anchorPage) ensureFlowWindow(anchorPage);
    const el = flowAyahEl(anchor.s, anchor.a);
    if (el) {
      el.scrollIntoView({ block: 'center' });
      if (anchor.flash) {
        el.classList.add('flash');
        setTimeout(() => el.classList.remove('flash'), 2200);
      }
    }
  }
}

function enterFlow(p, anchor) {
  if (!buildFlowPages()) return;
  els.reader.classList.add('flow-mode');
  applyFlowFont();
  const target = clamp(+p || state.reader.page || 1, 1, 604);
  syncReaderToPage(target);
  const anchorPage = anchor && anchor.s ? pageOfAyah(anchor.s, anchor.a) : 0;
  const goAnchor = anchorPage && anchorPage !== target;
  const targetPage = goAnchor ? anchorPage : target;
  // نضبط الموضع فورًا (ثم نعيده بعد استقرار التنسيق) حتى لا يبقى التمرير على صفحة قديمة
  scrollFlowTo(targetPage);
  if (goAnchor) syncReaderToPage(anchorPage, { anchor });
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      scrollFlowTo(targetPage);
      if (!goAnchor && anchor && anchor.s) syncReaderToPage(target, { anchor });
    });
  });
}

function onFlowScroll() {
  if (state.reader.flow !== 'scroll' || !els.reader.classList.contains('open')) return;
  let p = flowPageAtScroll();
  ensureFlowWindow(p);
  // تصحيح ارتفاعات الصفحات قد يحرّك الموضع قليلًا، فنعيد حساب الصفحة الظاهرة
  const after = flowPageAtScroll();
  if (after !== p) {
    p = after;
    ensureFlowWindow(p);
  }
  if (p === state.reader.page) return;
  state.reader.page = p;
  const meta = state.quranMeta && state.quranMeta.pages[p - 1];
  const { start } = pageRange(p);
  const item = state.quranFlat && state.quranFlat[start];
  if (item) {
    state.reader.surah = item.s;
    state.reader.ayah = item.a;
  }
  updateMushafBar(p, meta);
  updateReaderHeader();
  updateBookmarkButtons();
  if (item) {
    clearTimeout(flowSaveTimer);
    flowSaveTimer = setTimeout(() => saveLastRead(item.s, item.a, p), 700);
  }
  if (location.hash !== `#p${p}`) history.replaceState(null, '', `#p${p}`);
}

function setupFlowInteractions() {
  const flow = els.flow;
  if (!flow) return;
  flow.addEventListener(
    'scroll',
    () => {
      if (state.reader.flow !== 'scroll') return;
      if (flowScrollRaf) return;
      flowScrollRaf = requestAnimationFrame(() => {
        flowScrollRaf = 0;
        onFlowScroll();
      });
    },
    { passive: true }
  );

  // ضغط مطوّل على الآية لتشغيل التلاوة، ونقرة عادية لإظهار/إخفاء الشريط
  let pressTimer = null;
  let startX = 0;
  let startY = 0;
  let longFired = false;
  const cancelPress = () => {
    if (pressTimer) {
      clearTimeout(pressTimer);
      pressTimer = null;
    }
  };
  flow.addEventListener(
    'touchstart',
    (e) => {
      if (state.reader.flow !== 'scroll' || e.touches.length !== 1) return;
      const t = e.touches[0];
      startX = t.clientX;
      startY = t.clientY;
      longFired = false;
      const ayahEl = e.target.closest('.ayah');
      if (!ayahEl || e.target.closest('.ayah-num')) return;
      cancelPress();
      pressTimer = setTimeout(() => {
        pressTimer = null;
        longFired = true;
        if (navigator.vibrate) try { navigator.vibrate(14); } catch (err) {}
        playAyah(+ayahEl.dataset.s || state.reader.surah, +ayahEl.dataset.a || 1);
      }, 430);
    },
    { passive: true }
  );
  flow.addEventListener(
    'touchmove',
    (e) => {
      if (!pressTimer) return;
      const t = e.touches[0];
      if (Math.hypot(t.clientX - startX, t.clientY - startY) > 10) cancelPress();
    },
    { passive: true }
  );
  flow.addEventListener('touchend', () => {
    cancelPress();
    if (longFired) setTimeout(() => { longFired = false; }, 360);
  }, { passive: true });
  flow.addEventListener('touchcancel', () => {
    cancelPress();
    longFired = false;
  }, { passive: true });
  flow.addEventListener('click', (e) => {
    if (longFired) {
      e.stopPropagation();
      e.preventDefault();
      longFired = false;
    }
  }, true);
}

function resetStageSlots() {
  if (els.slotCurr) {
    els.slotCurr.style.transition = '';
    els.slotCurr.style.transform = 'translate3d(0, 0, 0)';
  }
  if (els.slotPrev) {
    els.slotPrev.style.transition = '';
    els.slotPrev.style.transform = 'translate3d(-100%, 0, 0)';
    els.slotPrev.style.visibility = 'hidden';
  }
  if (els.slotNext) {
    els.slotNext.style.transition = '';
    els.slotNext.style.transform = 'translate3d(100%, 0, 0)';
    els.slotNext.style.visibility = 'hidden';
  }
  if (els.foldShadow) {
    els.foldShadow.style.opacity = '0';
  }
}

function flipToPage(target, dir, { fromDrag = false } = {}) {
  target = clamp(+target || 1, 1, 604);
  if (target === state.reader.page || state.reader.flipLock) return;
  if (!state.reader.mushaf || !els.slotCurr) {
    openPage(target);
    return;
  }

  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    stopAudio();
    openPage(target);
    return;
  }

  state.reader.flipLock = true;
  stopAudio();

  // اتجاه التقليب المطلوب:
  // السحب من اليسار إلى اليمين (forward / dir = 1): تنزلق الصفحة الحالية لليمين (+w) وتدخل التالية من اليسار (-w -> 0)
  // السحب من اليمين إلى اليسار (prev / dir = -1): تنزلق الصفحة الحالية لليسار (-w) وتدخل السابقة من اليمين (+w -> 0)
  const forward = dir ? dir > 0 : target > state.reader.page;
  const underSlot = forward ? els.slotNext : els.slotPrev;
  const w = els.mushafStage ? els.mushafStage.clientWidth || window.innerWidth : window.innerWidth;
  const exitX = forward ? w : -w;

  if (underSlot) {
    underSlot.style.visibility = 'visible';
    if (!fromDrag) {
      underSlot.style.transition = 'none';
      underSlot.style.transform = `translate3d(${forward ? -w : w}px, 0, 0)`;
      void underSlot.offsetWidth;
    }
    underSlot.style.transition = 'transform 0.25s cubic-bezier(0.22, 0.85, 0.3, 1)';
    underSlot.style.transform = 'translate3d(0, 0, 0)';
  }
  if (els.foldShadow) els.foldShadow.style.opacity = '0.32';

  els.slotCurr.style.transition = 'transform 0.25s cubic-bezier(0.22, 0.85, 0.3, 1)';
  els.slotCurr.style.transform = `translate3d(${exitX}px, 0, 0)`;

  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    state.reader.flipLock = false;
    openPage(target);
  };
  els.slotCurr.addEventListener('transitionend', finish, { once: true });
  setTimeout(finish, 290);
}

function setupMushafSwipe() {
  const stage = els.mushafStage;
  if (!stage) return;

  let active = false;
  let pointerType = ''; // 'touch' | 'mouse'
  let lock = null; // 'x' | 'y' | null
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let startTime = 0;
  let width = 360;
  let didSwipe = false;
  let rafId = 0;
  let longPressTimer = null;
  let longPressFired = false;

  const clearLongPress = () => {
    if (longPressTimer) {
      clearTimeout(longPressTimer);
      longPressTimer = null;
    }
  };

  const beginDrag = (x, y, target, type) => {
    if (state.reader.flipLock || !state.reader.mushaf || state.reader.flow === 'scroll') return false;
    if (target.closest('.reader-bar, .mushaf-bottom-bar, .reader-tools, .player')) return false;

    active = true;
    pointerType = type;
    lock = null;
    didSwipe = false;
    longPressFired = false;
    startX = x;
    startY = y;
    lastX = x;
    startTime = Date.now();
    width = stage.clientWidth || window.innerWidth || 360;

    clearLongPress();
    if (type === 'touch') {
      const ayahEl = target.closest('.ayah');
      if (ayahEl && !target.closest('.ayah-num')) {
        longPressTimer = setTimeout(() => {
          if (!active || lock !== null) return;
          longPressFired = true;
          active = false;
          if (navigator.vibrate) try { navigator.vibrate(14); } catch (err) {}
          playAyah(+ayahEl.dataset.s || state.reader.surah, +ayahEl.dataset.a);
        }, 420);
      }
    }
    return true;
  };

  const moveDrag = (x, y, preventFn) => {
    if (!active) return;
    const dx = x - startX;
    const dy = y - startY;

    if (lock === null) {
      if (Math.hypot(dx, dy) < 8) return;
      clearLongPress();
      if (Math.abs(dx) > Math.abs(dy) * 1.15) {
        lock = 'x';
        didSwipe = true;
        els.slotCurr.style.transition = 'none';
        if (els.slotNext) els.slotNext.style.transition = 'none';
        if (els.slotPrev) els.slotPrev.style.transition = 'none';
      } else {
        lock = 'y';
        return;
      }
    }

    if (lock !== 'x') return;
    if (preventFn) preventFn();
    lastX = x;

    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      const curDx = lastX - startX;
      const p = state.reader.page;
      // السحب من اليسار إلى اليمين (curDx > 0) => الصفحة التالية (p + 1)
      // السحب من اليمين إلى اليسار (curDx < 0) => الصفحة السابقة (p - 1)
      const atEdge = (curDx > 0 && p >= 604) || (curDx < 0 && p <= 1);
      const effDx = atEdge ? curDx * 0.22 : clamp(curDx, -width, width);
      const progress = clamp(Math.abs(effDx) / width, 0, 1);

      els.slotCurr.style.transform = `translate3d(${effDx}px, 0, 0)`;

      if (!atEdge && curDx > 0 && els.slotNext) {
        els.slotNext.style.visibility = 'visible';
        els.slotNext.style.transform = `translate3d(${-width + effDx}px, 0, 0)`;
        if (els.slotPrev) els.slotPrev.style.visibility = 'hidden';
      } else if (!atEdge && curDx < 0 && els.slotPrev) {
        els.slotPrev.style.visibility = 'visible';
        els.slotPrev.style.transform = `translate3d(${width + effDx}px, 0, 0)`;
        if (els.slotNext) els.slotNext.style.visibility = 'hidden';
      } else {
        if (els.slotNext) els.slotNext.style.visibility = 'hidden';
        if (els.slotPrev) els.slotPrev.style.visibility = 'hidden';
      }
      if (els.foldShadow) els.foldShadow.style.opacity = String((progress * 0.38).toFixed(2));
    });
  };

  const finishDrag = () => {
    clearLongPress();
    if (!active) return;
    active = false;
    pointerType = '';
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (lock !== 'x') {
      lock = null;
      return;
    }
    lock = null;

    const dx = lastX - startX;
    const dt = Math.max(1, Date.now() - startTime);
    const vx = dx / dt;
    const p = state.reader.page;

    const goNext = dx > 0 && p < 604 && (Math.abs(dx) > width * 0.18 || (vx > 0.28 && Math.abs(dx) > 18));
    const goPrev = dx < 0 && p > 1 && (Math.abs(dx) > width * 0.18 || (vx < -0.28 && Math.abs(dx) > 18));

    // نمسح علامة السحب بعد لحظة حتى لا تُلغي أول نقرة تالية على الصفحة
    if (didSwipe || longPressFired) {
      setTimeout(() => {
        didSwipe = false;
        longPressFired = false;
      }, 320);
    }

    if (goNext) {
      flipToPage(p + 1, 1, { fromDrag: true });
    } else if (goPrev) {
      flipToPage(p - 1, -1, { fromDrag: true });
    } else {
      els.slotCurr.style.transition = 'transform 0.22s cubic-bezier(0.22, 0.8, 0.28, 1)';
      els.slotCurr.style.transform = 'translate3d(0, 0, 0)';
      if (dx > 0 && els.slotNext) {
        els.slotNext.style.transition = 'transform 0.22s cubic-bezier(0.22, 0.8, 0.28, 1)';
        els.slotNext.style.transform = `translate3d(${-width}px, 0, 0)`;
      } else if (dx < 0 && els.slotPrev) {
        els.slotPrev.style.transition = 'transform 0.22s cubic-bezier(0.22, 0.8, 0.28, 1)';
        els.slotPrev.style.transform = `translate3d(${width}px, 0, 0)`;
      }
      if (els.foldShadow) els.foldShadow.style.opacity = '0';
      setTimeout(() => {
        if (!active && !state.reader.flipLock) resetStageSlots();
      }, 240);
    }
  };

  stage.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) {
        active = false;
        clearLongPress();
        return;
      }
      const t = e.touches[0];
      beginDrag(t.clientX, t.clientY, e.target, 'touch');
    },
    { passive: true }
  );

  stage.addEventListener(
    'touchmove',
    (e) => {
      if (!active || pointerType !== 'touch' || e.touches.length !== 1) return;
      const t = e.touches[0];
      moveDrag(t.clientX, t.clientY, () => {
        if (e.cancelable) e.preventDefault();
      });
    },
    { passive: false }
  );

  stage.addEventListener('touchend', finishDrag, { passive: true });
  stage.addEventListener('touchcancel', finishDrag, { passive: true });

  // دعم السحب بالماوس على المتصفحات المكتبية دون تداخل مع اللمس
  stage.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    beginDrag(e.clientX, e.clientY, e.target, 'mouse');
  });
  window.addEventListener('mousemove', (e) => {
    if (!active || pointerType !== 'mouse') return;
    moveDrag(e.clientX, e.clientY, () => e.preventDefault());
  });
  window.addEventListener('mouseup', () => {
    if (active && pointerType === 'mouse') finishDrag();
  });

  // النقرة العادية: رقم الآية لتشغيل التلاوة، أو لمس الصفحة لإخفاء/إظهار شريط الأدوات
  stage.addEventListener('click', (e) => {
    if (didSwipe || longPressFired) {
      didSwipe = false;
      longPressFired = false;
      return;
    }
    if (e.target.closest('button, input, .reader-bar, .mushaf-bottom-bar, .reader-tools, .player')) return;

    const numBadge = e.target.closest('.ayah-num');
    if (numBadge) {
      const ayahSpan = numBadge.closest('.ayah');
      if (ayahSpan) {
        playAyah(+ayahSpan.dataset.s || state.reader.surah, +ayahSpan.dataset.a);
        return;
      }
    }

    if (els.player && !els.player.hidden) {
      const ayahSpan = e.target.closest('.ayah');
      if (ayahSpan) {
        playAyah(+ayahSpan.dataset.s || state.reader.surah, +ayahSpan.dataset.a);
        return;
      }
    }

    if (state.reader.mushaf) {
      setReaderControlsHidden(!state.reader.controlsHidden);
    } else {
      const ayahSpan = e.target.closest('.ayah');
      if (ayahSpan) playAyah(+ayahSpan.dataset.s || state.reader.surah, +ayahSpan.dataset.a);
    }
  });
}

function updateMushafBar(p, meta) {
  const pageText = $('#mushaf-page-text');
  const juzText = $('#mushaf-juz-text');
  if (pageText) pageText.textContent = `الصفحة ${ar(p)}`;
  if (juzText) juzText.textContent = `الجزء ${ar(meta ? meta.j : 1)}`;
  const prev = $('#reader-prev-page');
  const next = $('#reader-next-page');
  if (prev) prev.disabled = p <= 1;
  if (next) next.disabled = p >= 604;
}

function changePage(delta) {
  if (!state.reader.mushaf) return;
  const target = clamp(state.reader.page + delta, 1, 604);
  if (target === state.reader.page) return;
  if (state.reader.flow === 'scroll') {
    scrollFlowTo(target, { smooth: true });
    syncReaderToPage(target);
    updateMushafBar(target, state.quranMeta && state.quranMeta.pages[target - 1]);
    if (location.hash !== `#p${target}`) history.replaceState(null, '', `#p${target}`);
    return;
  }
  flipToPage(target, delta > 0 ? 1 : -1);
}

function openSurahIndexSheet() {
  if (!state.quran || !state.quranMeta) {
    loadQuran().then(openSurahIndexSheet).catch(() => toast('تعذّر تحميل الفهرس'));
    return;
  }
  openSheet(
    `<h3 id="sheet-title">فهرس السور</h3>
     <p class="sub">١١٤ سورة — اضغط على أي سورة للانتقال مباشرة إلى صفحتها في المصحف.</p>
     <div class="searchbar" style="margin-top:10px">
       <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
       <input type="search" id="sheet-surah-search" placeholder="ابحث باسم السورة أو رقمها…" autocomplete="off" inputmode="search">
     </div>
     <div class="surah-index-card sheet-surah-list">
       <div class="surah-index-head" aria-hidden="true">
         <span class="idx-col-num">رقمها</span>
         <span class="idx-col-title">الفهرس — السورة والآيات</span>
         <span class="idx-col-page">الصفحة</span>
       </div>
       <div class="surah-list" id="sheet-surah-rows"></div>
     </div>`,
    (root) => {
      const rowsEl = $('#sheet-surah-rows', root);
      const renderRows = (queryText = '') => {
        const q = normalizeArabic(queryText).toLowerCase();
        const qNum = toLatinDigits(queryText).replace(/\D/g, '');
        const items = state.quran.surahs.filter((s) => {
          if (!q && !qNum) return true;
          if (qNum && String(s.n) === qNum) return true;
          if (q && normalizeArabic(s.name).includes(q)) return true;
          if (q && normalizeArabic(surahTitle(s.n)).includes(q)) return true;
          if (q && normalizeArabic(s.en).toLowerCase().includes(q)) return true;
          return false;
        });
        rowsEl.innerHTML = '';
        if (!items.length) {
          rowsEl.innerHTML = `<div class="empty-state"><b>لا توجد نتائج</b></div>`;
          return;
        }
        rowsEl.appendChild(buildSurahRowsFragment(items));
      };
      renderRows('');

      $('#sheet-surah-search', root).addEventListener('input', (e) => renderRows(e.target.value));
      rowsEl.addEventListener('click', (e) => {
        const row = e.target.closest('.surah-row');
        if (!row) return;
        const sNum = +row.dataset.surah;
        const p = +row.dataset.page || surahStartPage(sNum);
        closeSheet();
        if (state.reader.mushaf) openPage(p, { s: sNum, a: 1 });
        else openSurah(sNum, 1);
      });
    }
  );
}

function openQuranIndex() {
  if (!state.quranMeta) {
    loadQuran().then(openQuranIndex).catch(() => toast('تعذّر تحميل الفهرس'));
    return;
  }
  const juz = state.quranMeta.juzs || [];
  const juzHtml = juz
    .map(
      (j) =>
        `<button class="index-item" data-page="${j.p}">
           <b>${juzLabelText(j.j)}</b>
           <span>${escapeHtml(j.name)} • صفحة ${ar(j.p)}</span>
         </button>`
    )
    .join('');

  const hizbs = state.quranMeta.hizbs || [];
  const hizbHtml = hizbs
    .map((h) => {
      const suName = surahTitle(h.s);
      return `<button class="index-item" data-page="${h.p}">
        <b>الحزب ${ar(h.h)}</b>
        <span class="surah-name-ar">${escapeHtml(suName)} (${ar(h.a)}) • صفحة ${ar(h.p)}</span>
      </button>`;
    })
    .join('');

  openSheet(
    `<h3 id="sheet-title">الأجزاء والأحزاب</h3>
     <p class="sub">انتقل مباشرة إلى أي جزء (٣٠ جزءًا) أو حزب (٦٠ حزبًا) في المصحف.</p>
     <div class="index-tabs" role="tablist">
       <button class="index-tab-btn active" data-itab="juzs" role="tab" aria-selected="true">الأجزاء (٣٠)</button>
       <button class="index-tab-btn" data-itab="hizbs" role="tab" aria-selected="false">الأحزاب (٦٠)</button>
     </div>
     <div id="itab-juzs" class="index-grid">${juzHtml}</div>
     <div id="itab-hizbs" class="index-grid" hidden>${hizbHtml}</div>`,
    (root) => {
      root.addEventListener('click', (e) => {
        const tabBtn = e.target.closest('[data-itab]');
        if (tabBtn) {
          const tab = tabBtn.dataset.itab;
          $$('.index-tab-btn', root).forEach((b) => {
            const on = b === tabBtn;
            b.classList.toggle('active', on);
            b.setAttribute('aria-selected', on ? 'true' : 'false');
          });
          $('#itab-juzs', root).hidden = tab !== 'juzs';
          $('#itab-hizbs', root).hidden = tab !== 'hizbs';
          return;
        }
        const btn = e.target.closest('[data-page]');
        if (!btn) return;
        const p = +btn.dataset.page;
        closeSheet();
        openPage(p);
      });
    }
  );
}

function openPageJump() {
  if (!state.quranMeta) {
    loadQuran().then(openPageJump).catch(() => toast('تعذّر تحميل الصفحات'));
    return;
  }
  const current = state.reader.page || 1;
  const pageHtml = state.quranMeta.pages
    .map(
      (pg) =>
        `<button class="index-page${pg.p === current ? ' on' : ''}" data-page="${pg.p}" aria-label="الصفحة ${ar(pg.p)}">${ar(pg.p)}</button>`
    )
    .join('');

  openSheet(
    `<h3 id="sheet-title">الانتقال إلى صفحة</h3>
     <p class="sub">اكتب رقم الصفحة من ١ إلى ٦٠٤، أو اختر من شبكة الصفحات.</p>
     <form class="form" id="page-jump-form">
       <label for="page-jump-input">رقم الصفحة</label>
       <input id="page-jump-input" type="number" inputmode="numeric" min="1" max="604" value="${current}" required>
       <div class="sheet-actions">
         <button type="submit" class="btn gold">انتقال للصفحة</button>
       </div>
     </form>
     <div class="index-section"><h4>الصفحات (٦٠٤)</h4><div class="index-pages">${pageHtml}</div></div>`,
    (root) => {
      const form = root.querySelector('#page-jump-form');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const p = clamp(+root.querySelector('#page-jump-input').value || 1, 1, 604);
        closeSheet();
        openPage(p);
      });
      root.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-page]');
        if (!btn) return;
        closeSheet();
        openPage(+btn.dataset.page);
      });
      requestAnimationFrame(() => {
        const curBtn = $('.index-page.on', root);
        if (curBtn) curBtn.scrollIntoView({ block: 'center' });
      });
    }
  );
}

function openQuranSearch() {
  if (!state.quran || !state.quranFlat) {
    loadQuran().then(openQuranSearch).catch(() => toast('تعذّر تحميل المصحف للبحث'));
    return;
  }
  openSheet(
    `<h3 id="sheet-title">البحث في القرآن الكريم</h3>
     <p class="sub">ابحث بكلمة أو جملة في جميع آيات القرآن (بدون الحاجة للتشكيل) أو باسم السورة.</p>
     <div class="searchbar" style="margin-top:10px">
       <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
       <input type="search" id="quran-text-search" placeholder="مثال: الحمد لله، آية الكرسي، الرحمن…" autocomplete="off" inputmode="search">
     </div>
     <div class="qsearch-results" id="quran-search-results">
       <p class="tiny" style="text-align:center;margin:18px 0">اكتب كلمتين أو أكثر للبحث السريع في ٦٢٣٦ آية.</p>
     </div>`,
    (root) => {
      const input = $('#quran-text-search', root);
      const out = $('#quran-search-results', root);
      let timer = null;

      const runSearch = (raw) => {
        const q = normalizeArabic(raw);
        if (q.length < 2) {
          out.innerHTML = `<p class="tiny" style="text-align:center;margin:18px 0">اكتب حرفين على الأقل للبحث في القرآن الكريم.</p>`;
          return;
        }
        const surahMatches = state.quran.surahs.filter(
          (su) => normalizeArabic(su.name).includes(q) || normalizeArabic(surahTitle(su.n)).includes(q)
        );
        const ayahMatches = [];
        const flat = state.quranFlat;
        for (let i = 0; i < flat.length; i++) {
          if (flat[i].norm.includes(q)) {
            ayahMatches.push(flat[i]);
            if (ayahMatches.length >= 60) break;
          }
        }

        if (!surahMatches.length && !ayahMatches.length) {
          out.innerHTML = `<div class="empty-state"><b>لا توجد نتائج مطابقة</b><span class="tiny">جرّب كلمات أخرى بدون تشكيل.</span></div>`;
          return;
        }

        const parts = [];
        surahMatches.slice(0, 6).forEach((su) => {
          const p = surahStartPage(su.n);
          parts.push(
            `<button class="qsearch-item" data-go-s="${su.n}" data-go-a="1" data-go-p="${p}">
              <div class="qsearch-head">
                <span>${escapeHtml(surahTitle(su.n))} (${escapeHtml(su.type)})</span>
                <span>صفحة ${ar(p)}</span>
              </div>
              <div class="tiny">${ar(su.ayahs.length)} آية — الانتقال لبداية السورة</div>
            </button>`
          );
        });
        ayahMatches.forEach((it) => {
          parts.push(
            `<button class="qsearch-item" data-go-s="${it.s}" data-go-a="${it.a}" data-go-p="${it.p}">
              <div class="qsearch-head">
                <span>${escapeHtml(surahTitle(it.s))} — الآية ${ar(it.a)}</span>
                <span>صفحة ${ar(it.p)}</span>
              </div>
              <div class="qsearch-text">${escapeHtml(it.text)}</div>
            </button>`
          );
        });
        if (ayahMatches.length >= 60) {
          parts.push(`<p class="tiny" style="text-align:center">تُعرض أول ٦٠ نتيجة — أضف كلمة لتضييق البحث.</p>`);
        }
        out.innerHTML = parts.join('');
      };

      input.addEventListener('input', (e) => {
        clearTimeout(timer);
        timer = setTimeout(() => runSearch(e.target.value), 120);
      });

      out.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-go-p]');
        if (!btn) return;
        const s = +btn.dataset.goS;
        const a = +btn.dataset.goA;
        const p = +btn.dataset.goP;
        closeSheet();
        if (state.reader.mushaf) openPage(p, { s, a, flash: true });
        else openSurah(s, a);
      });

      setTimeout(() => input.focus(), 60);
    }
  );
}

function hideReader() {
  if (!els.reader.classList.contains('open')) return;
  stopAudio();
  clearTimeout(state.reader.hudTimer);
  els.reader.classList.remove('open');
  els.reader.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  if (state.reader.observer) {
    state.reader.observer.disconnect();
    state.reader.observer = null;
  }
}

function closeReader() {
  hideReader();
  if (location.hash.startsWith('#s') || location.hash.startsWith('#p')) {
    history.replaceState(null, '', '#quran');
    showView('quran', { silent: true });
  }
}

function attachReaderObserver() {
  if (state.reader.observer) state.reader.observer.disconnect();
  const root = els.readerScroll;
  state.reader.observer = new IntersectionObserver(
    (entries) => {
      let best = null;
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const s = +(en.target.dataset.s || state.reader.surah);
        const a = +en.target.dataset.a;
        if (!best || s < best.s || (s === best.s && a < best.a)) best = { s, a };
      });
      if (state.audio.playing) return;
      if (best && (best.s !== state.reader.surah || best.a !== state.reader.ayah)) {
        state.reader.surah = best.s;
        state.reader.ayah = best.a;
        saveLastRead(best.s, best.a, state.reader.page);
        updateBookmarkButtons();
        updateReaderHeader();
      }
    },
    { root, rootMargin: '0px 0px -88% 0px', threshold: 0 }
  );
  $$('.ayah', els.ayahs).forEach((el) => state.reader.observer.observe(el));
}

function changeSurah(delta) {
  if (state.reader.mushaf) {
    changePage(delta);
    return;
  }
  const target = state.reader.surah + delta;
  if (target < 1 || target > 114) return;
  openSurah(target, 1);
}

/* ------------------------------- الصوت ----------------------------------- */

const audioEl = new Audio();
audioEl.preload = 'none';
// إبقاء عنصر الصوت داخل الصفحة يساعد Safari على تشغيله بشكل موثوق على الآيفون
audioEl.setAttribute('aria-hidden', 'true');
audioEl.style.display = 'none';
document.body.appendChild(audioEl);

function audioUrl(s, a) {
  return `https://everyayah.com/data/Alafasy_128kbps/${pad3(s)}${pad3(a)}.mp3`;
}

function setPlayIcon(playing) {
  if (!els.playIcon || !els.pauseIcon) return;
  // style.display أكثر موثوقية من خاصية hidden مع عناصر SVG في سفاري
  els.playIcon.removeAttribute('hidden');
  els.pauseIcon.removeAttribute('hidden');
  els.playIcon.style.display = playing ? 'none' : 'block';
  els.pauseIcon.style.display = playing ? 'block' : 'none';
  const btn = $('#player-toggle');
  if (btn) {
    btn.setAttribute('aria-label', playing ? 'إيقاف مؤقت' : 'تشغيل');
    btn.classList.toggle('playing', playing);
  }
  const topBtn = $('#reader-audio-btn');
  if (topBtn) {
    topBtn.classList.toggle('on', playing);
    topBtn.setAttribute('aria-label', playing ? 'إيقاف التلاوة' : 'تشغيل التلاوة');
  }
}

function updateReaderHeader() {
  if (!state.quran) return;
  const s = state.reader.surah;
  const a = state.reader.ayah || 1;
  const su = state.quran.surahs[s - 1];
  const nameEl = $('#reader-name');
  if (nameEl && su) nameEl.textContent = surahTitle(s);
  const totalEl = $('#reader-ayah-total');
  if (totalEl && su) totalEl.textContent = `${ar(su.ayahs.length)} آية`;
  const pageEl = $('#reader-page-inbar');
  if (pageEl) pageEl.textContent = `صفحة ${ar(state.reader.page || pageOfAyah(s, a))}`;
  const numEl = $('#reader-ayah-num');
  if (numEl) numEl.textContent = ar(a);
  const juzEl = $('#reader-juz-hizb');
  if (juzEl) {
    const p = state.reader.page || pageOfAyah(s, a);
    const meta = state.quranMeta && state.quranMeta.pages[p - 1];
    juzEl.textContent = meta ? `${juzLabelText(meta.j)} • ${hizbLabelText(meta.h)}` : 'الجزء الأول • الحزب ١';
  }
}

function markActiveAyah(s, a, scroll = false) {
  $$('.ayah.active').forEach((el) => el.classList.remove('active'));
  if (!a) return;
  const el =
    state.reader.flow === 'scroll'
      ? flowAyahEl(s, a)
      : state.reader.mushaf
        ? $('#a-' + s + '-' + a)
        : $('#a-' + a);
  if (el) {
    el.classList.add('active');
    if (scroll) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
}

function playAyah(s, a) {
  if (!state.quran) return;
  const su = state.quran.surahs[s - 1];
  if (!su) return;
  a = clamp(+a || 1, 1, su.ayahs.length);

  if (els.reader.classList.contains('open') && state.reader.mushaf && state.quranMeta) {
    const p = pageOfAyah(s, a);
    if (state.reader.flow === 'scroll') {
      if (p !== state.reader.page) {
        scrollFlowTo(p, { smooth: true });
        syncReaderToPage(p);
        if (location.hash !== `#p${p}`) history.replaceState(null, '', `#p${p}`);
      }
    } else if (p !== state.reader.page) {
      renderMushafPage(p, { s, a }, { silentHud: true });
      if (location.hash !== `#p${p}`) history.replaceState(null, '', `#p${p}`);
    }
  }

  if (state.audio.surah !== s) state.audio.failed = false;
  state.audio.surah = s;
  state.audio.ayah = a;
  state.audio.playing = true;
  state.audio.started = true;

  els.player.hidden = false;
  els.readerScroll.classList.add('has-player');
  fitMushafPages();
  els.playerAyah.textContent = `${surahTitle(s)} — الآية ${ar(a)}`;
  setPlayIcon(true);
  markActiveAyah(s, a, true);
  saveLastRead(s, a, state.reader.page);
  updateBookmarkButtons();

  audioEl.src = audioUrl(s, a);
  const p = audioEl.play();
  if (p && typeof p.catch === 'function') {
    p.catch(() => {
      state.audio.playing = false;
      setPlayIcon(false);
      if (!state.audio.failed) {
        state.audio.failed = true;
        toast(
          navigator.onLine
            ? 'تعذّر تشغيل الصوت — حاول مرة أخرى'
            : 'الصوت يحتاج اتصالًا بالإنترنت. النص يعمل أوفلاين دائمًا.',
          3600
        );
      }
    });
  }
}

function toggleAudio() {
  if (!state.audio.ayah) {
    playAyah(state.reader.surah, state.reader.ayah);
    return;
  }
  if (state.audio.playing) {
    audioEl.pause();
    state.audio.playing = false;
    setPlayIcon(false);
  } else {
    state.audio.playing = true;
    setPlayIcon(true);
    const p = audioEl.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        state.audio.playing = false;
        setPlayIcon(false);
        toast('تعذّر تشغيل الصوت — تحقق من الاتصال');
      });
    }
  }
}

function audioStep(delta) {
  const su = state.quran && state.quran.surahs[state.reader.surah - 1];
  if (!su) return;
  const base = state.audio.ayah || state.reader.ayah;
  const next = base + delta;
  if (next < 1) {
    if (state.reader.surah > 1) openSurah(state.reader.surah - 1, 1);
    return;
  }
  if (next > su.ayahs.length) {
    if (state.reader.surah < 114) openSurah(state.reader.surah + 1, 1);
    return;
  }
  playAyah(state.reader.surah, next);
}

function stopAudio() {
  audioEl.pause();
  audioEl.removeAttribute('src');
  state.audio.playing = false;
  state.audio.started = false;
  state.audio.ayah = 0;
  setPlayIcon(false);
  markActiveAyah(0, 0);
  if (els.player) els.player.hidden = true;
  if (els.readerScroll) els.readerScroll.classList.remove('has-player');
  fitMushafPages();
}

// مزامنة أيقونة التشغيل/الإيقاف مع حالة الصوت الفعلية (حتى عند مقاطعة النظام أو مكالمة)
audioEl.addEventListener('play', () => {
  state.audio.playing = true;
  setPlayIcon(true);
});
audioEl.addEventListener('pause', () => {
  if (audioEl.ended) return;
  state.audio.playing = false;
  setPlayIcon(false);
});

audioEl.addEventListener('ended', () => {
  const su = state.quran && state.quran.surahs[state.audio.surah - 1];
  if (!su) return;
  if (state.audio.ayah < su.ayahs.length) {
    playAyah(state.audio.surah, state.audio.ayah + 1);
  } else {
    state.audio.playing = false;
    setPlayIcon(false);
  }
});

audioEl.addEventListener('error', () => {
  if (!state.audio.started) return;
  state.audio.playing = false;
  setPlayIcon(false);
  if (!state.audio.failed) {
    state.audio.failed = true;
    toast(
      navigator.onLine
        ? 'تعذّر تشغيل الصوت — حاول مرة أخرى'
        : 'الصوت يحتاج اتصالًا بالإنترنت. النص يعمل أوفلاين دائمًا.',
      3600
    );
  }
});

/* -------------------------------- القبلة ---------------------------------- */

// شبكة الانحراف المغناطيسي (WMM) بمُدخلات كل ٢.٥ درجة — استيفاء ثنائي الخطية
function declinationAt(lat, lng) {
  const g = window.NoorDeclination;
  if (!g || !g.values) return 0;
  const fy = (lat - g.lat0) / g.step;
  const fxRaw = ((lng - g.lon0) % 360 + 360) % 360 / g.step;
  const y0 = clamp(Math.floor(fy), 0, g.nlat - 1);
  const y1 = clamp(y0 + 1, 0, g.nlat - 1);
  const x0 = Math.floor(fxRaw) % g.nlon;
  const x1 = (x0 + 1) % g.nlon;
  const tx = fxRaw - Math.floor(fxRaw);
  const ty = fy - Math.floor(fy);
  const at = (x, y) => g.values[y * g.nlon + x] || 0;
  const top = at(x0, y0) * (1 - tx) + at(x1, y0) * tx;
  const bottom = at(x0, y1) * (1 - tx) + at(x1, y1) * tx;
  return top * (1 - ty) + bottom * ty;
}

const qibla = {
  lat: null,
  lng: null,
  bearing: null,
  distance: null,
  heading: 0,
  magnetic: null,
  declination: 0,
  hasHeading: false,
  accuracy: null,
  listening: false,
  active: false,
  manualName: null,
  noSensorTimer: null,
  handler: null,
  useAbsolute: false,

  show() {
    if (this.lat !== null) this.attachSensors();
  },

  hide() {
    this.detachSensors();
  },

  attachSensors() {
    if (this.listening) return;
    this.listening = true;
    if (!this.handler) this.handler = (e) => this.onOrientation(e);
    this.useAbsolute =
      typeof DeviceOrientationEvent !== 'undefined' && 'ondeviceorientationabsolute' in window;
    if (this.useAbsolute) {
      window.addEventListener('deviceorientationabsolute', this.handler, true);
    } else {
      window.addEventListener('deviceorientation', this.handler, true);
    }
    clearTimeout(this.noSensorTimer);
    this.noSensorTimer = setTimeout(() => {
      if (!this.hasHeading && this.lat !== null) {
        this.staticStatus();
      }
    }, 2600);
  },

  detachSensors() {
    if (!this.listening) return;
    this.listening = false;
    if (this.handler) {
      window.removeEventListener('deviceorientationabsolute', this.handler, true);
      window.removeEventListener('deviceorientation', this.handler, true);
    }
    clearTimeout(this.noSensorTimer);
  },

  onOrientation(e) {
    const mag = this.magneticHeadingFrom(e);
    if (mag === null) return;
    const first = !this.hasHeading;
    if (first) {
      this.hasHeading = true;
      clearTimeout(this.noSensorTimer);
      $('#qibla-hint').textContent =
        'البوصلة تعمل الآن. ابعد الهاتف عن المعادن، وحرّكه على شكل ٨ إذا لاحظت عدم ثبات الاتجاه.';
    }
    this.accuracy = typeof e.webkitCompassAccuracy === 'number' ? e.webkitCompassAccuracy : null;

    // تصحيح الانحراف المغناطيسي حسب الموقع للوصول إلى الشمال الحقيقي
    const lat = this.lat !== null ? this.lat : KAABA.lat;
    const lng = this.lng !== null ? this.lng : KAABA.lng;
    this.declination = declinationAt(lat, lng);
    const h = (mag + this.declination + 360) % 360;
    this.magnetic = mag;

    if (first) {
      this.heading = h;
    } else {
      const prev = this.heading;
      const delta = ((h - prev + 540) % 360) - 180;
      const abs = Math.abs(delta);
      const factor = abs > 60 ? 0.55 : abs > 15 ? 0.32 : 0.18;
      this.heading = (prev + delta * factor + 360) % 360;
    }
    this.update();
  },

  magneticHeadingFrom(e) {
    if (typeof e.webkitCompassHeading === 'number' && e.webkitCompassHeading >= 0) {
      return e.webkitCompassHeading;
    }
    if (typeof e.alpha === 'number') {
      let screenAngle = 0;
      try {
        screenAngle =
          (screen.orientation && typeof screen.orientation.angle === 'number'
            ? screen.orientation.angle
            : window.orientation) || 0;
      } catch (err) {}
      const beta = typeof e.beta === 'number' ? e.beta : 0;
      const gamma = typeof e.gamma === 'number' ? e.gamma : 0;
      let h;
      if (Math.abs(beta) < 15 && Math.abs(gamma) < 15) {
        h = 360 - e.alpha;
      } else {
        h = this.tiltHeading(e.alpha, beta, gamma);
      }
      return ((h + screenAngle) % 360 + 360) % 360;
    }
    return null;
  },

  // تعويض ميل الهاتف: أدق من alpha وحدها عندما يكون الهاتف مائلًا/upright
  tiltHeading(alpha, beta, gamma) {
    const rad = Math.PI / 180;
    const x = beta * rad;
    const y = gamma * rad;
    const z = alpha * rad;
    const cX = Math.cos(x), cY = Math.cos(y), cZ = Math.cos(z);
    const sX = Math.sin(x), sY = Math.sin(y), sZ = Math.sin(z);
    const vx = -cZ * sY - sZ * sX * cY;
    const vy = -sZ * sY + cZ * sX * cY;
    let heading = Math.atan2(vx, vy) / rad;
    return ((heading % 360) + 360) % 360;
  },

  setPosition(lat, lng, label) {
    this.lat = lat;
    this.lng = lng;
    this.manualName = label || null;
    this.bearing = this.calcBearing(lat, lng);
    this.distance = this.calcDistance(lat, lng);
    this.declination = declinationAt(lat, lng);
    if (this.magnetic !== null) {
      this.heading = (this.magnetic + this.declination + 360) % 360;
    }
    $('#qibla-bearing').textContent = `${ar(Math.round(this.bearing))}°`;
    $('#qibla-distance').textContent = `${ar(Math.round(this.distance))} كم`;
    this.update();
  },

  calcBearing(lat, lng) {
    const toRad = (d) => (d * Math.PI) / 180;
    const dLng = toRad(KAABA.lng - lng);
    const lat1 = toRad(lat);
    const lat2 = toRad(KAABA.lat);
    const y = Math.sin(dLng) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
    return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  },

  calcDistance(lat, lng) {
    const R = 6371;
    const toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(KAABA.lat - lat);
    const dLng = toRad(KAABA.lng - lng);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat)) * Math.cos(toRad(KAABA.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
  },

  update() {
    if (this.lat === null || this.bearing === null) return;
    const b = this.bearing;
    const heading = this.hasHeading ? this.heading : 0;

    if (els.rose) els.rose.style.transform = `rotate(${-heading}deg)`;
    if (els.arm) els.arm.style.setProperty('--qibla-deg', b + 'deg');
    if (els.pin) els.pin.style.setProperty('--pin-counter', (heading - b) + 'deg');

    let diff = ((b - heading + 540) % 360) - 180;
    const absDiff = Math.abs(diff);
    const aligned = this.hasHeading && absDiff <= 7;

    if (els.compass) els.compass.classList.toggle('aligned', aligned);
    if (els.qiblaStatus) els.qiblaStatus.classList.toggle('aligned', aligned);

    if (!this.hasHeading) {
      this.staticStatus();
      return;
    }

    if (aligned) {
      els.qiblaStatus.innerHTML = `<b>أنت تواجه القبلة ✦</b><p>ثبّت الهاتف في هذا الاتجاه وابدأ صلاتك.</p>`;
    } else {
      const turn = diff > 0 ? 'يمينًا' : 'يسارًا';
      const mag = Math.round(Math.min(absDiff, 360 - absDiff));
      els.qiblaStatus.innerHTML = `<b>لفّ الهاتف ${turn} قليلًا</b><p>متبقٍ ${ar(mag)}° حتى يتطابق مؤشر القبلة مع أعلى الشاشة.</p>`;
    }

    if (this.accuracy !== null) {
      if (this.accuracy < 0) {
        $('#qibla-hint').textContent = 'دقة البوصلة غير معروفة. حرّك الهاتف على شكل ٨ لتحسين القراءة.';
      } else if (this.accuracy > 20) {
        $('#qibla-hint').textContent = `دقة البوصلة منخفضة (±${ar(Math.round(this.accuracy))}°). حرّك الهاتف على شكل ٨ لمعايرتها.`;
      }
    }
  },

  staticStatus() {
    if (this.bearing === null) return;
    const extra = this.manualName ? ` من ${this.manualName}` : '';
    els.qiblaStatus.innerHTML =
      `<b>اتجاه القبلة${escapeHtml(extra)}</b>` +
      `<p>بوصلة الجهاز غير متاحة. وجّه أعلى الهاتف ناحية الشمال، وستكون القبلة عند ${ar(Math.round(this.bearing))}° باتجاه عقارب الساعة.</p>`;
    if (els.compass) els.compass.classList.remove('aligned');
  },

  async start() {
    const btn = $('#qibla-start');
    if (!navigator.geolocation) {
      toast('جهازك لا يدعم تحديد الموقع');
      return;
    }
    btn.disabled = true;
    els.qiblaStatus.innerHTML = '<b>جارٍ تحديد موقعك…</b><p>قد يطلب الهاتف السماح بالوصول للموقع وحساس الحركة.</p>';

    try {
      if (
        typeof DeviceOrientationEvent !== 'undefined' &&
        typeof DeviceOrientationEvent.requestPermission === 'function'
      ) {
        const permission = await DeviceOrientationEvent.requestPermission();
        if (permission === 'granted') this.attachSensors();
        else {
          this.hasHeading = false;
          toast('لم يتم السماح بالوصول للبوصلة — سنعرض الاتجاه من الشمال');
        }
      } else {
        this.attachSensors();
      }
    } catch (e) {
      this.hasHeading = false;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        this.setPosition(pos.coords.latitude, pos.coords.longitude, null);
        btn.disabled = false;
        btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-5.1 7-11a7 7 0 1 0-14 0c0 5.9 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/></svg> إعادة تحديد الموقع';
        $('#qibla-hint').textContent = this.hasHeading
          ? `البوصلة تعمل. دقة الموقع ±${ar(Math.round(pos.coords.accuracy || 0))} م، ويُصحَّح الانحراف المغناطيسي تلقائيًا. حرّك الهاتف على شكل ٨ إذا لاحظت عدم ثبات الاتجاه.`
          : 'تم تحديد موقعك. بوصلة الجهاز غير متاحة — وجّه أعلى الهاتف ناحية الشمال.';
        if (!this.hasHeading && this.listening) {
          clearTimeout(this.noSensorTimer);
          this.noSensorTimer = setTimeout(() => this.staticStatus(), 1200);
        }
      },
      (err) => {
        btn.disabled = false;
        const city = $('#city-picker');
        if (city) city.open = true;
        let msg = 'تعذّر تحديد موقعك.';
        if (err.code === 1) msg = 'لم تسمح بالوصول لموقعك. اختَر مدينتك من الأسفل.';
        else if (err.code === 2) msg = 'الموقع غير متاح حاليًا. اختَر مدينتك من الأسفل.';
        else if (err.code === 3) msg = 'انتهت مهلة تحديد الموقع. حاول مرة أخرى أو اختَر مدينتك.';
        const loc = currentPrayerLocation();
        if (loc && loc.city) {
          this.setPosition(loc.city.lat, loc.city.lng, loc.city.name);
          this.attachSensors();
          msg += ` استخدمنا موقع ${loc.city.name} من إعدادات المواقيت كبديل تقريبي.`;
        }
        els.qiblaStatus.innerHTML = `<b>لم نتمكن من تحديد موقعك</b><p>${escapeHtml(msg)}</p>`;
        toast(msg, 4200);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 }
    );
  },
};

function buildCompassTicks() {
  const g = $('#rose-ticks');
  if (!g) return;
  const NS = 'http://www.w3.org/2000/svg';
  for (let deg = 0; deg < 360; deg += 5) {
    const line = document.createElementNS(NS, 'line');
    const major = deg % 90 === 0;
    const mid = deg % 30 === 0;
    const inner = major ? 82 : mid ? 87 : 92;
    line.setAttribute('x1', '100');
    line.setAttribute('y1', '4');
    line.setAttribute('x2', '100');
    line.setAttribute('y2', String(inner));
    line.setAttribute('transform', `rotate(${deg} 100 100)`);
    line.setAttribute('class', 'rose-tick' + (deg % 10 === 0 ? '' : ' minor'));
    line.setAttribute('stroke-width', major ? '1.8' : mid ? '1.1' : '0.7');
    g.appendChild(line);
  }
}

function buildCityOptions() {
  const select = $('#city-select');
  if (!select) return;
  const previous = select.value;
  select.innerHTML = '<option value="">— اختر مدينتك —</option>';

  if (state.prayer.cities && state.prayer.cities.countries) {
    state.prayer.cities.countries.forEach((country) => {
      const group = document.createElement('optgroup');
      group.label = country.name;
      country.cities.forEach((city) => {
        const opt = document.createElement('option');
        opt.value = `${city.lat},${city.lng}`;
        opt.textContent = city.name;
        opt.dataset.name = city.name;
        group.appendChild(opt);
      });
      select.appendChild(group);
    });
  } else {
    CITIES.forEach(([name, lat, lng]) => {
      const opt = document.createElement('option');
      opt.value = `${lat},${lng}`;
      opt.textContent = name;
      opt.dataset.name = name;
      select.appendChild(opt);
    });
  }
  if (previous) select.value = previous;
  if (select.dataset.bound) return;
  select.dataset.bound = '1';
  select.addEventListener('change', () => {
    if (!select.value) return;
    const [lat, lng] = select.value.split(',').map(Number);
    const name = select.options[select.selectedIndex].dataset.name;
    qibla.setPosition(lat, lng, name);
    qibla.attachSensors();
    const city = $('#city-picker');
    if (city) city.open = false;
    toast(`اتجاه القبلة من ${name}`);
    const btn = $('#qibla-start');
    btn.disabled = false;
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-5.1 7-11a7 7 0 1 0-14 0c0 5.9 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/></svg> إعادة تحديد الموقع';
  });
}

/* ---------------------------- مواقيت الصلاة ------------------------------ */

function loadCities() {
  if (state.prayer.cities) return Promise.resolve(state.prayer.cities);
  if (state.prayer.citiesPromise) return state.prayer.citiesPromise;
  state.prayer.citiesPromise = fetch('data/cities.json')
    .then((res) => {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then((data) => {
      state.prayer.cities = data;
      initPrayerLocation();
      buildPrayerSelects();
      buildCityOptions();
      refreshPrayerTimes();
      return data;
    })
    .catch((err) => {
      state.prayer.citiesPromise = null;
      console.warn('Cities load failed:', err);
      renderPrayerError();
      throw err;
    });
  return state.prayer.citiesPromise;
}

function prayerCountries() {
  return (state.prayer.cities && state.prayer.cities.countries) || [];
}

function findCountry(id) {
  return prayerCountries().find((c) => c.id === id) || null;
}

function findPrayerCity(countryId, cityId) {
  const country = findCountry(countryId);
  if (!country) return null;
  const city = country.cities.find((c) => c.id === cityId);
  return city ? { country, city } : null;
}

function currentPrayerLocation() {
  return findPrayerCity(state.prayer.country, state.prayer.city);
}

function initPrayerLocation() {
  const countries = prayerCountries();
  if (!countries.length) return;

  let country = findCountry(state.prayer.country);
  if (!country) {
    let tz = '';
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    } catch (e) {}
    country = countries.find((c) => c.cities.some((city) => city.tz === tz)) || null;
  }
  if (!country) country = findCountry('eg') || countries[0];

  let city = country.cities.find((c) => c.id === state.prayer.city);
  if (!city) city = country.cities[0];

  state.prayer.country = country.id;
  state.prayer.city = city.id;
  if (!state.prayer.method || !PrayerTimes.METHODS[state.prayer.method]) {
    state.prayer.method = country.method || 'mwl';
  }
  persistPrayerLocation();
}

function persistPrayerLocation() {
  store.set('prayerCountry', state.prayer.country);
  store.set('prayerCity', state.prayer.city);
  store.set('prayerMethod', state.prayer.method);
  store.set('prayerAsr', state.prayer.asr);
  store.set('adhanEnabled', state.prayer.adhan);
  store.set('adhanMuezzin', state.prayer.muezzin);
  store.set('adhanNotify', state.prayer.notify);
}

function buildPrayerSelects() {
  const countrySel = $('#prayer-country');
  const citySel = $('#prayer-city');
  const methodSel = $('#prayer-method');
  const asrSel = $('#prayer-asr');
  if (!countrySel || !citySel || !methodSel || !asrSel) return;

  countrySel.innerHTML = prayerCountries()
    .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`)
    .join('');
  countrySel.value = state.prayer.country;

  const country = findCountry(state.prayer.country) || prayerCountries()[0];
  if (country) {
    citySel.innerHTML = country.cities
      .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`)
      .join('');
    citySel.value = state.prayer.city;
  }

  methodSel.innerHTML = Object.keys(PrayerTimes.METHODS)
    .map(
      (key) =>
        `<option value="${escapeHtml(key)}">${escapeHtml(PrayerTimes.METHODS[key].name)}</option>`
    )
    .join('');
  methodSel.value = state.prayer.method;

  asrSel.value = state.prayer.asr;
}

function refreshPrayerTimes() {
  if (!window.PrayerTimes) return;
  const loc = currentPrayerLocation();
  if (!loc) {
    renderPrayerError();
    return;
  }
  const { country, city } = loc;
  const tz = city.tz;
  let parts;
  try {
    parts = PrayerTimes.todayInZone(tz);
  } catch (e) {
    renderPrayerError();
    return;
  }
  const options = { method: state.prayer.method || country.method || 'mwl', asr: state.prayer.asr };
  state.prayer.times = PrayerTimes.compute(parts.year, parts.month, parts.day, city.lat, city.lng, tz, options);
  const t = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + 1));
  state.prayer.tomorrow = PrayerTimes.compute(
    t.getUTCFullYear(),
    t.getUTCMonth() + 1,
    t.getUTCDate(),
    city.lat,
    city.lng,
    tz,
    options
  );
  state.prayer.dateKey = `${parts.year}-${parts.month}-${parts.day}`;
  state.prayer.renderedKey = '';
  renderPrayer();

  const summary = $('#prayer-settings-summary');
  if (summary) {
    summary.textContent = `${city.name} — ${PrayerTimes.METHODS[options.method].name}`;
  }
}

function prayerContext(now = new Date()) {
  const times = state.prayer.times;
  if (!times) return null;
  const current = PrayerTimes.currentPrayer(times, now);
  let next = PrayerTimes.nextPrayer(times, now);
  let tomorrow = false;
  if (!next && state.prayer.tomorrow) {
    next = { key: 'fajr', name: PrayerTimes.NAMES.fajr, at: state.prayer.tomorrow.fajr };
    tomorrow = true;
  }
  return { now, times, current, next, tomorrow };
}

function prayerLabel(name, tomorrow) {
  return tomorrow ? `${name} — غدًا` : name;
}

function renderPrayerLive() {
  const ctx = prayerContext();
  const loc = currentPrayerLocation();
  if (!ctx || !ctx.next || !loc) return;
  const tz = loc.city.tz;
  const countdown = $('#next-prayer-countdown');
  if (countdown) countdown.textContent = PrayerTimes.formatDuration(ctx.next.at - ctx.now);

  const fill = $('#prayer-progress-fill');
  if (fill) {
    let ratio = 0;
    if (ctx.current && ctx.next && ctx.next.at > ctx.current.at) {
      ratio = (ctx.now - ctx.current.at) / (ctx.next.at - ctx.current.at);
    }
    fill.style.width = `${clamp(ratio, 0, 1) * 100}%`;
  }

  const currentEl = $('#prayer-current');
  if (currentEl) {
    currentEl.textContent = ctx.current
      ? `الوقت الحالي: صلاة ${ctx.current.name} — أذّن ${PrayerTimes.formatTime(ctx.current.at, tz)}`
      : 'لم يدخل وقت الفجر بعد — استعد لصلاة الفجر.';
  }

  const homeCount = $('#home-prayer-count');
  if (homeCount) {
    homeCount.textContent = `${PrayerTimes.formatTime(ctx.next.at, tz)} — بعد ${PrayerTimes.formatDuration(ctx.next.at - ctx.now)}`;
  }

  const key = `${ctx.current ? ctx.current.key : '-'}|${ctx.next.key}|${ctx.tomorrow}`;
  if (key !== state.prayer.renderedKey) {
    state.prayer.renderedKey = key;
    renderPrayer();
  }
}

function renderPrayer() {
  const ctx = prayerContext();
  const loc = currentPrayerLocation();
  if (!ctx || !loc) return;
  const tz = loc.city.tz;

  const badge = $('#prayer-city-badge');
  if (badge) badge.textContent = loc.city.name;
  const dateEl = $('#prayer-date');
  if (dateEl) {
    try {
      dateEl.textContent = new Intl.DateTimeFormat('ar-EG', {
        timeZone: tz,
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(ctx.now);
    } catch (e) {
      dateEl.textContent = '';
    }
  }

  const nameEl = $('#next-prayer-name');
  const timeEl = $('#next-prayer-time');
  if (nameEl) nameEl.textContent = prayerLabel(ctx.next.name, ctx.tomorrow);
  if (timeEl) timeEl.textContent = PrayerTimes.formatTime(ctx.next.at, tz);
  renderPrayerLive();

  const list = $('#prayer-list');
  if (list) {
    const rows = [];
    for (const key of PrayerTimes.ORDER) {
      const at = ctx.times[key];
      if (!at) continue;
      const isSunrise = key === 'sunrise';
      const isNext = !isSunrise && ctx.next.key === key && !ctx.tomorrow;
      const passed = at.getTime() <= ctx.now.getTime();
      rows.push(`<div class="prayer-row${isNext ? ' next' : ''}${passed && !isNext ? ' passed' : ''}${isSunrise ? ' sunrise' : ''}">
        <span class="prayer-dot" aria-hidden="true"></span>
        <span class="prayer-name">${escapeHtml(PrayerTimes.NAMES[key])}${isSunrise ? ' (لا أذان)' : ''}</span>
        <b>${PrayerTimes.formatTime(at, tz)}</b>
      </div>`);
    }
    list.innerHTML = rows.join('');
  }

  const homeCity = $('#home-prayer-city');
  if (homeCity) homeCity.textContent = loc.city.name;
  const homeName = $('#home-prayer-name');
  if (homeName) homeName.textContent = `الصلاة القادمة: ${prayerLabel(ctx.next.name, ctx.tomorrow)}`;
}

function renderPrayerError() {
  const list = $('#prayer-list');
  if (list) {
    list.innerHTML = `<div class="empty-state">
      <b>تعذّر حساب المواقيت</b>
      <p class="tiny">تأكد أن ملفات التطبيق كاملة، أو أعد فتح التطبيق لتحميل بيانات المدن.</p>
      <button class="btn gold small" id="prayer-retry" style="margin-top:12px">إعادة المحاولة</button>
    </div>`;
    const retry = $('#prayer-retry');
    if (retry) {
      retry.addEventListener('click', () => {
        state.prayer.cities = null;
        state.prayer.citiesPromise = null;
        loadCities().catch(() => {});
      });
    }
  }
  const nameEl = $('#next-prayer-name');
  if (nameEl) nameEl.textContent = 'المواقيت غير متاحة';
  const timeEl = $('#next-prayer-time');
  if (timeEl) timeEl.textContent = '—';
}

function setPrayerCountry(countryId) {
  const country = findCountry(countryId);
  if (!country) return;
  state.prayer.country = country.id;
  state.prayer.city = country.cities[0].id;
  state.prayer.method = country.method || 'mwl';
  persistPrayerLocation();
  buildPrayerSelects();
  refreshPrayerTimes();
}

function setPrayerCity(cityId) {
  const loc = findPrayerCity(state.prayer.country, cityId);
  if (!loc) return;
  state.prayer.city = loc.city.id;
  persistPrayerLocation();
  refreshPrayerTimes();
}

function setPrayerMethod(method) {
  if (!PrayerTimes.METHODS[method]) return;
  state.prayer.method = method;
  persistPrayerLocation();
  refreshPrayerTimes();
}

function setPrayerAsr(asr) {
  if (asr !== 'hanafi' && asr !== 'shafi') return;
  state.prayer.asr = asr;
  persistPrayerLocation();
  refreshPrayerTimes();
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

function nearestPrayerCity(lat, lng) {
  let best = null;
  for (const country of prayerCountries()) {
    for (const city of country.cities) {
      const d = haversineKm(lat, lng, city.lat, city.lng);
      if (!best || d < best.distance) best = { country, city, distance: d };
    }
  }
  return best;
}

function locateForPrayer() {
  const btn = $('#prayer-locate');
  if (!navigator.geolocation) {
    toast('جهازك لا يدعم تحديد الموقع');
    return;
  }
  if (btn) btn.disabled = true;
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      if (btn) btn.disabled = false;
      const best = nearestPrayerCity(pos.coords.latitude, pos.coords.longitude);
      if (!best) {
        toast('تعذّر مطابقة موقعك بمدن التطبيق');
        return;
      }
      state.prayer.country = best.country.id;
      state.prayer.city = best.city.id;
      state.prayer.method = best.country.method || state.prayer.method;
      persistPrayerLocation();
      buildPrayerSelects();
      refreshPrayerTimes();
      qibla.setPosition(pos.coords.latitude, pos.coords.longitude, best.city.name);
      toast(`تم ضبط المواقيت على ${best.city.name} — ${ar(Math.round(best.distance))} كم من موقعك`);
    },
    (err) => {
      if (btn) btn.disabled = false;
      let msg = 'تعذّر تحديد موقعك. اختر مدينتك يدويًا من الإعدادات.';
      if (err.code === 1) msg = 'لم تسمح بالوصول لموقعك. اختر مدينتك يدويًا من الإعدادات.';
      else if (err.code === 3) msg = 'انتهت مهلة تحديد الموقع. اختر مدينتك يدويًا.';
      toast(msg, 4200);
      const settings = $('#prayer-settings');
      if (settings) settings.open = true;
    },
    { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 }
  );
}

function playAdhan() {
  const src = ADHAN_TRACKS[state.prayer.muezzin] || ADHAN_TRACKS.makkah;
  if (!state.prayer.audio) {
    state.prayer.audio = new Audio();
    state.prayer.audio.preload = 'auto';
    state.prayer.audio.addEventListener('ended', () => setAdhanPlaying(false));
    state.prayer.audio.addEventListener('error', () => {
      setAdhanPlaying(false);
      toast('تعذّر تشغيل ملف الأذان');
    });
  }
  const audio = state.prayer.audio;
  if (audio.src.indexOf(src) === -1) audio.src = src;
  audio.pause();
  audio.currentTime = 0;
  audio.volume = 0.95;
  const attempt = audio.play();
  if (attempt && typeof attempt.then === 'function') {
    attempt
      .then(() => setAdhanPlaying(true))
      .catch(() => {
        setAdhanPlaying(false);
        toast('النظام منع تشغيل الأذان تلقائيًا — اضغط زر تشغيل الأذان في التنبيه', 4600);
      });
  } else {
    setAdhanPlaying(true);
  }
}

function stopAdhan() {
  if (state.prayer.audio) {
    state.prayer.audio.pause();
    state.prayer.audio.currentTime = 0;
  }
  setAdhanPlaying(false);
}

function setAdhanPlaying(playing) {
  const stop = $('#adhan-stop');
  if (stop) stop.hidden = !playing;
}

function sendPrayerNotification(name, at) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const loc = currentPrayerLocation();
  const title = `حان وقت صلاة ${name}`;
  const options = {
    body: `${PrayerTimes.formatTime(at, loc.city.tz)} — ${loc.city.name}`,
    icon: 'icons/icon-192.png',
    badge: 'icons/favicon-64.png',
    tag: 'noor-prayer-time',
    renotify: true,
    dir: 'rtl',
    lang: 'ar',
  };
  if (navigator.serviceWorker && navigator.serviceWorker.ready) {
    navigator.serviceWorker.ready
      .then((reg) => reg.showNotification(title, options))
      .catch(() => {
        try {
          new Notification(title, options);
        } catch (e) {}
      });
  } else {
    try {
      new Notification(title, options);
    } catch (e) {}
  }
}

function firePrayerAlert(key) {
  const loc = currentPrayerLocation();
  const times = state.prayer.times;
  if (!loc || !times || !times[key]) return;
  const name = PrayerTimes.NAMES[key];
  const text = `${PrayerTimes.formatTime(times[key], loc.city.tz)} — ${loc.city.name}`;

  if (state.prayer.notify) sendPrayerNotification(name, times[key]);

  if (!state.prayer.adhan && !state.prayer.notify) return;

  const alert = els.prayerAlert;
  if (alert) {
    if (els.prayerAlertName) els.prayerAlertName.textContent = `حان وقت صلاة ${name}`;
    if (els.prayerAlertText) els.prayerAlertText.textContent = text;
    alert.hidden = false;
    clearTimeout(state.prayer.alertTimer);
    state.prayer.alertTimer = setTimeout(() => {
      alert.hidden = true;
    }, 60000);
  }

  if (state.prayer.adhan) playAdhan();
  toast(`حان وقت صلاة ${name} — ${text}`, 5000);
}

function checkPrayerTrigger() {
  if (!state.prayer.times) return;
  const now = Date.now();
  for (const key of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']) {
    const at = state.prayer.times[key];
    if (!at) continue;
    const tag = `${state.prayer.dateKey}:${key}`;
    const diff = now - at.getTime();
    if (diff >= 0 && diff < 90000 && state.prayer.lastTrigger !== tag) {
      state.prayer.lastTrigger = tag;
      store.set('adhanLastTrigger', tag);
      firePrayerAlert(key);
      return;
    }
  }
}

function prayerTick() {
  if (!state.prayer.times) return;
  const loc = currentPrayerLocation();
  if (!loc) return;
  try {
    const parts = PrayerTimes.todayInZone(loc.city.tz);
    if (`${parts.year}-${parts.month}-${parts.day}` !== state.prayer.dateKey) {
      refreshPrayerTimes();
      return;
    }
  } catch (e) {
    return;
  }
  checkPrayerTrigger();
  renderPrayerLive();
}

/* ------------------------------- التسابيح -------------------------------- */

function defaultTasbih() {
  return {
    items: DEFAULT_DHIKR.map((d, i) => ({
      id: 'd' + (i + 1),
      name: d.name,
      target: d.target,
      note: d.note,
      count: 0,
      round: 0,
      custom: false,
    })),
    total: 0,
    selected: 'd1',
  };
}

function loadTasbih() {
  const saved = store.get('tasbih', null);
  if (!saved || !Array.isArray(saved.items)) {
    state.tasbih = defaultTasbih();
    return;
  }
  saved.items = saved.items
    .filter((it) => it && typeof it.name === 'string')
    .map((it) => ({
      id: String(it.id || 'c' + Math.random().toString(36).slice(2)),
      name: String(it.name).slice(0, 80),
      target: clamp(parseInt(it.target, 10) || 33, 1, 100000),
      note: typeof it.note === 'string' ? it.note.slice(0, 300) : '',
      count: Math.max(0, parseInt(it.count, 10) || 0),
      round: Math.max(0, parseInt(it.round, 10) || 0),
      custom: !!it.custom,
    }));
  saved.total = Math.max(0, parseInt(saved.total, 10) || 0);
  if (!saved.items.some((it) => it.id === saved.selected)) {
    saved.selected = saved.items[0] ? saved.items[0].id : null;
  }
  state.tasbih = saved;
}

function saveTasbih() {
  store.set('tasbih', state.tasbih);
}

function selectedDhikr() {
  if (!state.tasbih) return null;
  return state.tasbih.items.find((it) => it.id === state.tasbih.selected) || state.tasbih.items[0] || null;
}

function ensureActiveChipVisible(smooth = false) {
  if (!els.dhikrChips) return;
  const active = $('.dhikr-chip.active', els.dhikrChips);
  if (!active) return;
  active.scrollIntoView({
    inline: smooth ? 'center' : 'nearest',
    block: 'nearest',
    behavior: smooth ? 'smooth' : 'auto',
  });
}

function renderTasbih() {
  if (!state.tasbih) return;
  const { items, total } = state.tasbih;
  $('#tasbih-total').textContent = ar(total);
  $('#home-total-tasbih').textContent = ar(total);
  if (els.tasbihResetAll) {
    els.tasbihResetAll.disabled = !(total > 0 || items.some((it) => it.count > 0 || it.round > 0));
  }

  const chips = els.dhikrChips;
  if (!items.length) {
    chips.innerHTML = '';
    els.tasbihStage.hidden = true;
    const empty = document.createElement('button');
    empty.className = 'btn gold';
    empty.id = 'tasbih-empty-add';
    empty.textContent = 'أضف أول ذكر لك';
    chips.appendChild(empty);
    return;
  }

  chips.innerHTML = items
    .map(
      (it) => `<button class="dhikr-chip ${it.id === state.tasbih.selected ? 'active' : ''}" data-id="${escapeHtml(it.id)}">
        ${escapeHtml(it.name)}
        ${it.count ? `<span class="count">${ar(it.count)}</span>` : ''}
      </button>`
    )
    .join('');

  els.tasbihStage.hidden = false;
  renderDhikrStage();
}

function renderDhikrStage() {
  const it = selectedDhikr();
  if (!it) return;
  els.dhikrTitle.textContent = it.name;
  els.dhikrNote.textContent = it.note || '';
  els.counterNum.textContent = ar(it.count);
  els.counterTarget.textContent = `من ${ar(it.target)}`;
  const roundNow = ar((it.round || 0) + 1);
  const roundDone = ar(it.round || 0);
  if (els.dhikrRoundNow && els.dhikrRoundNow.textContent !== roundNow) els.dhikrRoundNow.textContent = roundNow;
  if (els.dhikrRoundDone && els.dhikrRoundDone.textContent !== roundDone) els.dhikrRoundDone.textContent = roundDone;

  const ratio = it.target > 0 ? Math.min(it.count / it.target, 1) : 0;
  const C = 2 * Math.PI * 118;
  els.ringFill.style.strokeDasharray = String(C);
  els.ringFill.style.strokeDashoffset = String(C * (1 - ratio));
  els.counter.classList.toggle('complete', it.count >= it.target && it.count > 0);
}

function incrementTasbih() {
  const it = selectedDhikr();
  if (!it) return;

  // عند إكمال العدد: الضغطة التالية تُسجّل جولة مكتملة وتبدأ الجولة الجديدة من ١
  if (it.count > 0 && it.count >= it.target) {
    it.round = (it.round || 0) + 1;
    it.count = 1;
    state.tasbih.total += 1;
    saveTasbih();
    renderTasbih();
    ensureActiveChipVisible();
    els.counter.classList.remove('pulse');
    void els.counter.offsetWidth;
    els.counter.classList.add('pulse');
    toast(`أتممت الجولة ${ar(it.round)} — بدأت الجولة ${ar(it.round + 1)} ✦`, 3200);
    return;
  }

  it.count += 1;
  state.tasbih.total += 1;
  saveTasbih();
  renderTasbih();
  ensureActiveChipVisible();

  els.counter.classList.remove('pulse');
  void els.counter.offsetWidth;
  els.counter.classList.add('pulse');

  if (it.count === it.target) {
    toast(`أتممت ${ar(it.target)} — تقبّل الله منك، واضغط مرة أخرى لجولة جديدة ✦`, 3600);
  }
}

function undoDhikr() {
  const it = selectedDhikr();
  if (!it || it.count <= 0) return;
  it.count -= 1;
  state.tasbih.total = Math.max(0, state.tasbih.total - 1);
  saveTasbih();
  renderTasbih();
}

function resetDhikr() {
  const it = selectedDhikr();
  if (!it) return;
  openDialog({
    title: 'إعادة العدّ',
    message: `هل تريد تصفير عدّاد «${it.name}»؟ سيبقى إجمالي تسبيحاتك محفوظًا، وستبقى الجولات المكتملة كما هي.`,
    confirmText: 'تصفير العدّاد',
    onConfirm: () => {
      it.count = 0;
      saveTasbih();
      renderTasbih();
      toast('تم تصفير العدّاد');
    },
  });
}

function resetAllTasbih() {
  if (!state.tasbih) return;
  const { items, total } = state.tasbih;
  if (!(total > 0 || items.some((it) => it.count > 0 || it.round > 0))) return;
  openDialog({
    title: 'تصفير جميع التسابيح',
    message:
      'سيتم تصفير عدادات جميع الأذكار وجولاتها وإجمالي التسابيح. ستبقى قائمة الأذكار وأهدافها كما هي.',
    confirmText: 'تصفير الكل',
    danger: true,
    onConfirm: () => {
      items.forEach((it) => {
        it.count = 0;
        it.round = 0;
      });
      state.tasbih.total = 0;
      saveTasbih();
      renderTasbih();
      toast('تم تصفير جميع التسابيح');
    },
  });
}

function openDhikrForm(item) {
  const editing = !!item;
  openSheet(
    `<h3 id="sheet-title">${editing ? 'تعديل الذكر' : 'ذكر جديد'}</h3>
     <p class="sub">${editing ? 'يمكنك تعديل الاسم أو العدد المستهدف.' : 'أضف ذكرًا خاصًا بك وحدد العدد الذي تريد الوصول إليه.'}</p>
     <form class="form" id="dhikr-form">
       <label for="dhikr-name">الذكر</label>
       <input id="dhikr-name" name="name" type="text" maxlength="80" required
              placeholder="مثال: سُبْحَانَ اللَّهِ وَبِحَمْدِهِ" value="${editing ? escapeHtml(item.name) : ''}">
       <label for="dhikr-target">العدد المستهدف</label>
       <input id="dhikr-target" name="target" type="number" inputmode="numeric" min="1" max="100000" required
              value="${editing ? item.target : 33}">
       <label for="dhikr-form-note">فضل الذكر (اختياري)</label>
       <textarea id="dhikr-form-note" name="note" maxlength="300" placeholder="اكتب فضل الذكر إن أردت…">${editing ? escapeHtml(item.note) : ''}</textarea>
       <div class="sheet-actions">
         <button type="submit" class="btn gold">${editing ? 'حفظ التعديلات' : 'إضافة الذكر'}</button>
         ${editing ? '<button type="button" class="btn danger" id="dhikr-delete">حذف</button>' : '<button type="button" class="btn ghost" id="dhikr-cancel">إلغاء</button>'}
       </div>
     </form>`,
    (root) => {
      const form = $('#dhikr-form', root);
      const nameInput = $('#dhikr-name', root);
      const cancel = $('#dhikr-cancel', root);
      if (cancel) cancel.addEventListener('click', closeSheet);

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = nameInput.value.trim();
        const target = clamp(parseInt($('#dhikr-target', root).value, 10) || 0, 1, 100000);
        const note = $('#dhikr-form-note', root).value.trim();
        if (!name) {
          nameInput.focus();
          toast('اكتب نص الذكر أولًا');
          return;
        }
        if (editing) {
          item.name = name;
          item.target = target;
          item.note = note;
          state.tasbih.selected = item.id;
          toast('تم حفظ التعديلات');
        } else {
          const newItem = {
            id: 'c' + Date.now().toString(36),
            name,
            target,
            note,
            count: 0,
            round: 0,
            custom: true,
          };
          state.tasbih.items.push(newItem);
          state.tasbih.selected = newItem.id;
          toast('تمت إضافة الذكر');
        }
        saveTasbih();
        renderTasbih();
        ensureActiveChipVisible(true);
        closeSheet();
      });

      const del = $('#dhikr-delete', root);
      if (del) {
        del.addEventListener('click', () => {
          openDialog({
            title: 'حذف الذكر',
            message: `سيتم حذف «${item.name}» وعدّاده. هل أنت متأكد؟`,
            confirmText: 'حذف',
            danger: true,
            onConfirm: () => {
              state.tasbih.items = state.tasbih.items.filter((x) => x.id !== item.id);
              state.tasbih.selected = state.tasbih.items[0] ? state.tasbih.items[0].id : null;
              saveTasbih();
              renderTasbih();
              ensureActiveChipVisible(true);
              toast('تم حذف الذكر');
            },
          });
        });
      }
    }
  );
}

/* -------------------------------- الأذكار --------------------------------- */

const ICON_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const ICON_PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const ICON_UNDO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h9a7 7 0 1 1 0 14H8"/></svg>';

function loadAdhkar() {
  if (state.adhkar.data) return Promise.resolve(state.adhkar.data);
  return fetch('data/adhkar.json')
    .then((res) => {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then((data) => {
      state.adhkar.data = data;
      state.adhkar.loaded = true;
      ensureAdhkarDate();
      renderAdhkar();
      renderHome();
      return data;
    })
    .catch((err) => {
      state.adhkar.loaded = true;
      showAdhkarError(err);
      throw err;
    });
}

function emptyAdhkarCounts() {
  const out = {};
  ADHKAR_PERIODS.forEach((period) => {
    out[period] = {};
  });
  return out;
}

function normalizeAdhkarCounts(raw) {
  const out = emptyAdhkarCounts();
  if (!raw || typeof raw !== 'object') return out;
  for (const period of ADHKAR_PERIODS) {
    const src = raw[period];
    if (!src || typeof src !== 'object') continue;
    for (const key of Object.keys(src)) {
      const n = parseInt(src[key], 10);
      if (n > 0) out[period][key] = n;
    }
  }
  return out;
}

function saveAdhkarProgress() {
  store.set('adhkarProgress', { date: state.adhkar.date, counts: state.adhkar.counts });
}

// يرجع true لو تغيّر اليوم (لإعادة العدّ تلقائيًا)
function ensureAdhkarDate() {
  const today = todayKey();
  if (state.adhkar.date === today) return false;
  const saved = store.get('adhkarProgress', null);
  if (saved && saved.date === today) {
    state.adhkar.counts = normalizeAdhkarCounts(saved.counts);
  } else {
    state.adhkar.counts = emptyAdhkarCounts();
  }
  state.adhkar.date = today;
  if (!saved || saved.date !== today) saveAdhkarProgress();
  return true;
}

function currentAdhkarItems() {
  if (!state.adhkar.data) return [];
  return state.adhkar.data[state.adhkar.period] || [];
}

function adhkarItem(id) {
  return currentAdhkarItems().find((it) => it.id === id) || null;
}

function adhkarText(item) {
  if (!item) return '';
  if (item.quran) {
    if (!state.quran) return '';
    return item.quran
      .map((ref) => {
        const su = state.quran.surahs[ref.s - 1];
        return su ? su.ayahs[ref.a - 1] || '' : '';
      })
      .join(' ');
  }
  if (item.quranRange) {
    if (!state.quran) return '';
    return item.quranRange
      .map((ref) => {
        const su = state.quran.surahs[ref.s - 1];
        if (!su) return '';
        return su.ayahs.slice(ref.from - 1, ref.to).join(' ');
      })
      .filter(Boolean)
      .join(' ');
  }
  if (item.surahs) {
    if (!state.quran) return '';
    const basmala = state.quran.surahs[0].ayahs[0];
    return item.surahs
      .map((n) => {
        const su = state.quran.surahs[n - 1];
        if (!su) return '';
        const prefix = n === 1 || n === 9 ? '' : basmala + '\n';
        return prefix + su.ayahs.join(' ');
      })
      .join('\n\n۞\n\n');
  }
  return item.text || '';
}

function adhkarProgressInfo() {
  const items = currentAdhkarItems();
  const counts = state.adhkar.counts[state.adhkar.period] || {};
  const done = items.filter((it) => (counts[it.id] || 0) >= it.repeat).length;
  return { items, counts, done };
}

function showAdhkarError(err) {
  console.warn('Adhkar load failed:', err);
  renderAdhkar();
}

function updateAdhkarSummary() {
  const { items, done } = adhkarProgressInfo();
  if (els.adhkarProgress) {
    els.adhkarProgress.textContent = items.length ? `${ar(done)} / ${ar(items.length)}` : '…';
  }
  const sub = $('#home-adhkar-sub');
  if (sub && items.length) {
    const label = ADHKAR_LABELS[state.adhkar.period] || 'الأذكار';
    sub.textContent =
      done >= items.length
        ? `أتممت أذكار ${label} ✓`
        : `${label}: أتممت ${ar(done)} من ${ar(items.length)}`;
  }
}

function adhkarCardHtml(item) {
  const counts = state.adhkar.counts[state.adhkar.period] || {};
  const count = Math.min(counts[item.id] || 0, item.repeat);
  const done = count >= item.repeat;
  const text = adhkarText(item);
  const loading = !text && (item.quran || item.quranRange || item.surahs);
  return `<article class="adhkar-item card ${done ? 'done' : ''}" data-id="${escapeHtml(item.id)}">
    <div class="adhkar-head">
      <div>
        <h3>${escapeHtml(item.title)}</h3>
        <span class="adhkar-ref">${escapeHtml(item.ref || '')}</span>
      </div>
      <span class="adhkar-repeat">${ar(item.repeat)}×</span>
    </div>
    <div class="adhkar-text">
      ${item.intro ? `<p class="adhkar-intro-line">${escapeHtml(item.intro)}</p>` : ''}
      ${loading ? '<span class="tiny">جارٍ تحميل النص القرآني…</span>' : escapeHtml(text)}
    </div>
    <div class="adhkar-actions">
      <button class="adhkar-count" data-count="${escapeHtml(item.id)}" aria-label="عدّ ${escapeHtml(item.title)}">
        <span class="num">${ar(count)}</span><span>/ ${ar(item.repeat)}</span>
        <span class="adhkar-count-icon">${done ? ICON_CHECK : ICON_PLUS}</span>
      </button>
      <button class="adhkar-undo" data-undo="${escapeHtml(item.id)}" aria-label="تراجع عن العدّ" ${count ? '' : 'disabled'}>${ICON_UNDO}</button>
    </div>
  </article>`;
}

function renderAdhkar() {
  if (!els.adhkarList) return;
  ensureAdhkarDate();

  const period = state.adhkar.period;
  $$('.seg').forEach((btn) => {
    const on = btn.dataset.period === period;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-selected', on ? 'true' : 'false');
  });

  if (els.adhkarNote) {
    els.adhkarNote.textContent = ADHKAR_NOTES[period] || ADHKAR_NOTES.morning;
  }

  if (!state.adhkar.data) {
    if (state.adhkar.loaded) {
      els.adhkarList.innerHTML = `<div class="empty-state">
        <b>تعذّر تحميل الأذكار</b>
        <p class="tiny">تأكد أن التطبيق يعمل من خلال سيرفر وأن ملفات التطبيق كاملة.</p>
        <button class="btn gold small" id="adhkar-retry" style="margin-top:12px">إعادة المحاولة</button>
      </div>`;
      const retry = $('#adhkar-retry');
      if (retry) {
        retry.addEventListener('click', () => {
          state.adhkar.loaded = false;
          els.adhkarList.innerHTML = '<div class="skeleton-row"></div><div class="skeleton-row"></div><div class="skeleton-row"></div>';
          loadAdhkar().catch(() => {});
        });
      }
    }
    return;
  }

  const items = currentAdhkarItems();
  els.adhkarList.innerHTML = items.map(adhkarCardHtml).join('');
  updateAdhkarSummary();
}

function updateAdhkarCard(id) {
  if (!els.adhkarList) return;
  const item = adhkarItem(id);
  if (!item) return;
  const card = $$('.adhkar-item', els.adhkarList).find((c) => c.dataset.id === id);
  if (!card) return;
  const counts = state.adhkar.counts[state.adhkar.period] || {};
  const count = Math.min(counts[id] || 0, item.repeat);
  const done = count >= item.repeat;
  const num = $('.adhkar-count .num', card);
  if (num) num.textContent = ar(count);
  const undo = $('.adhkar-undo', card);
  if (undo) undo.disabled = count <= 0;
  const icon = $('.adhkar-count-icon', card);
  if (icon) icon.innerHTML = done ? ICON_CHECK : ICON_PLUS;
  card.classList.toggle('done', done);
}

function scrollToNextAdhkar(completedIndex) {
  const items = currentAdhkarItems();
  const counts = state.adhkar.counts[state.adhkar.period] || {};
  for (let i = completedIndex + 1; i < items.length; i++) {
    if ((counts[items[i].id] || 0) < items[i].repeat) {
      setTimeout(() => {
        const card = $$('.adhkar-item', els.adhkarList).find((c) => c.dataset.id === items[i].id);
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 280);
      return;
    }
  }
}

function incrementAdhkar(id) {
  ensureAdhkarDate();
  const item = adhkarItem(id);
  if (!item) return;
  const period = state.adhkar.period;
  const counts = state.adhkar.counts[period] || {};
  const count = counts[id] || 0;
  if (count >= item.repeat) {
    toast('أتممت هذا الذكر بالفعل ✦');
    return;
  }
  counts[id] = count + 1;
  saveAdhkarProgress();
  updateAdhkarCard(id);
  updateAdhkarSummary();

  if (counts[id] >= item.repeat) {
    const { items, done } = adhkarProgressInfo();
    if (done >= items.length) {
      toast(`أتممت أذكار ${ADHKAR_LABELS[period] || ''} — تقبّل الله منك ✦`, 3800);
    } else {
      toast(`أتممت: ${item.title} ✦`);
      scrollToNextAdhkar(items.indexOf(item));
    }
  }
}

function undoAdhkar(id) {
  ensureAdhkarDate();
  const item = adhkarItem(id);
  if (!item) return;
  const counts = state.adhkar.counts[state.adhkar.period] || {};
  const count = counts[id] || 0;
  if (count <= 0) return;
  counts[id] = count - 1;
  saveAdhkarProgress();
  updateAdhkarCard(id);
  updateAdhkarSummary();
}

function resetAdhkar() {
  const period = state.adhkar.period;
  openDialog({
    title: 'إعادة عدّ الأذكار',
    message: `هل تريد تصفير عدّاد أذكار ${ADHKAR_LABELS[period] || ''} لهذا اليوم؟`,
    confirmText: 'تصفير العدّاد',
    onConfirm: () => {
      ensureAdhkarDate();
      state.adhkar.counts[period] = {};
      saveAdhkarProgress();
      renderAdhkar();
      toast('تم تصفير عدّاد الأذكار');
    },
  });
}

function setAdhkarPeriod(period) {
  if (!ADHKAR_PERIODS.includes(period) || period === state.adhkar.period) return;
  state.adhkar.period = period;
  renderAdhkar();
  updateAdhkarSummary();
}

/* --------------------------- الرسائل القرآنية ---------------------------- */

function scheduleDailyMessage() {
  if (state.daily.scheduled || !state.quran || !state.homeVerse) return;
  if (store.get('dailyOff', false)) return;
  if (store.get('dailySeen', '') === todayKey()) return;
  state.daily.scheduled = true;
  setTimeout(() => {
    if (store.get('dailyOff', false)) return;
    if (store.get('dailySeen', '') === todayKey()) return;
    if (state.daily.open) return;
    // لا نُظهر الرسالة فوق شاشة القارئ أو رابط سورة/صفحة مباشر
    if (location.hash.startsWith('#s') || location.hash.startsWith('#p') || els.reader.classList.contains('open')) {
      state.daily.scheduled = false;
      return;
    }
    showDailyMessage(false);
  }, 900);
}

function showDailyMessage(manual = true) {
  if (!state.quran || !state.homeVerse) {
    toast('المصحف لم يُحمّل بعد');
    return;
  }
  const { s, a } = state.homeVerse;
  state.daily.verse = { s, a };
  const surah = state.quran.surahs[s - 1];
  els.dailyText.textContent = surah.ayahs[a - 1];
  els.dailyRef.textContent = `${surahTitle(s)} — الآية ${ar(a)}`;
  if (els.dailyEyebrow) els.dailyEyebrow.textContent = manual ? 'رسالة قرآنية' : 'رسالة اليوم';
  els.dailyBackdrop.hidden = false;
  state.daily.open = true;
  document.body.style.overflow = 'hidden';
  setTimeout(() => $('#daily-close').focus(), 60);
}

function closeDailyMessage({ markSeen = true } = {}) {
  if (!els.dailyBackdrop) return;
  els.dailyBackdrop.hidden = true;
  state.daily.open = false;
  if (markSeen) store.set('dailySeen', todayKey());
  if (!els.sheet.hidden || els.reader.classList.contains('open')) {
    document.body.style.overflow = 'hidden';
  } else {
    document.body.style.overflow = '';
  }
}

function updateDailyToggle() {
  const btn = $('#daily-toggle');
  if (!btn) return;
  const off = !!store.get('dailyOff', false);
  btn.textContent = off ? 'الرسائل القرآنية اليومية: متوقفة' : 'الرسائل القرآنية اليومية: مفعّلة';
  btn.setAttribute('aria-pressed', off ? 'false' : 'true');
}

function toggleDailyMessages() {
  const off = !store.get('dailyOff', false);
  store.set('dailyOff', off);
  updateDailyToggle();
  if (off) {
    closeDailyMessage({ markSeen: true });
    toast('تم إيقاف الرسائل اليومية — يمكنك تشغيلها من الصفحة الرئيسية');
  } else {
    toast('تم تشغيل الرسائل القرآنية اليومية ✦');
    if (store.get('dailySeen', '') !== todayKey()) {
      setTimeout(() => {
        if (store.get('dailyOff', false) || state.daily.open) return;
        if (location.hash.startsWith('#s') || location.hash.startsWith('#p') || els.reader.classList.contains('open')) return;
        showDailyMessage(false);
      }, 400);
    }
  }
}

function openDailyVerse() {
  const verse = state.daily.verse || state.homeVerse;
  closeDailyMessage();
  if (verse) openSurah(verse.s, verse.a);
}

/* ------------------------------ التثبيت ----------------------------------- */

let deferredPrompt = null;

function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.navigator.standalone === true
  );
}

function openInstallSheet() {
  const ua = navigator.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);

  const iosSteps = `<div class="install-block">
      <h4>Safari على الآيفون والآيباد</h4>
      <ol class="steps">
        <li>افتح رابط التطبيق في متصفح <b>Safari</b> (وليس Chrome).</li>
        <li>اضغط زر <b>المشاركة</b> (المربع الذي يخرج منه سهم).</li>
        <li>اختر <b>إضافة إلى الشاشة الرئيسية</b>.</li>
        <li>اضغط <b>إضافة</b>، وسيظهر تطبيق نور كأيقونة على شاشتك.</li>
      </ol>
    </div>`;

  const androidSteps = `<div class="install-block">
      <h4>Chrome على الأندرويد</h4>
      <ol class="steps">
        <li>افتح رابط التطبيق في متصفح <b>Chrome</b>.</li>
        <li>اضغط قائمة النقاط الثلاث <b>⋮</b> أعلى المتصفح.</li>
        <li>اختر <b>تثبيت التطبيق</b> أو <b>إضافة إلى الشاشة الرئيسية</b>.</li>
        <li>اضغط <b>تثبيت</b> / <b>إضافة</b>، وسيُضاف نور إلى شاشتك.</li>
      </ol>
    </div>`;

  const nativeBtn = deferredPrompt
    ? `<button class="btn gold wide" id="install-native" style="margin-top:14px">تثبيت الآن بضغطة واحدة</button>`
    : '';

  let body = '';
  if (isIOS) body = iosSteps + (isAndroid ? androidSteps : '');
  else if (isAndroid) body = androidSteps;
  else body = `<p class="sub">اختر تعليمات جهازك:</p>${iosSteps}${androidSteps}`;

  openSheet(
    `<h3 id="sheet-title">ثبّت نور على هاتفك</h3>
     <p class="sub">بعد أول فتح يعمل المصحف ومواقيت الصلاة والأذكار والقبلة بدون إنترنت، ويُحفظ الأذان داخل التطبيق.</p>
     ${nativeBtn}
     ${body}
     <div class="install-note">على الآيفون: التثبيت من Safari فقط، ويحتاج iOS 16.4 أو أحدث لاستقبال إشعارات المواقيت. صوت القرآن يحتاج اتصالًا بالإنترنت، أما الأذان فمحفوظ داخل التطبيق.</div>`,
    (root) => {
      const native = $('#install-native', root);
      if (native) {
        native.addEventListener('click', async () => {
          if (!deferredPrompt) return;
          deferredPrompt.prompt();
          try {
            await deferredPrompt.userChoice;
          } catch (e) {}
          deferredPrompt = null;
          closeSheet();
          $('#btn-install').hidden = true;
        });
      }
    }
  );
}

/* --------------------------- الشبكة والخدمة ------------------------------ */

function updateNetwork() {
  const pill = $('#net-pill');
  if (!pill) return;
  pill.hidden = navigator.onLine;
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // إعادة التحميل مرة واحدة عند وصول نسخة جديدة، حتى لا يبقى التطبيق على كود قديم
    if (!hadController) return;
    if (sessionStorage.getItem('noor:sw-reloaded') === '1') return;
    try {
      sessionStorage.setItem('noor:sw-reloaded', '1');
    } catch (e) {}
    location.reload();
  });
  const checkUpdate = () => {
    navigator.serviceWorker
      .getRegistration()
      .then((reg) => reg && reg.update())
      .catch(() => {});
  };
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('sw.js')
      .then((reg) => {
        if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      })
      .catch((err) => console.warn('SW registration failed:', err));
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkUpdate();
  });
}

/* ------------------------------- الأحداث ---------------------------------- */

function bindEvents() {
  $$('.tab').forEach((t) => t.addEventListener('click', () => navigate(t.dataset.view)));
  $$('[data-goto]').forEach((b) => b.addEventListener('click', () => navigate(b.dataset.goto)));

  window.addEventListener('hashchange', route);
  window.addEventListener('resize', () => {
    if (els.reader.classList.contains('open') && state.reader.mushaf) {
      fitMushafPages();
    }
  });

  $('#btn-theme').addEventListener('click', openThemeSheet);
  $('#btn-font').addEventListener('click', openFontSheet);

  // المصحف
  $('#surah-search').addEventListener('input', (e) => {
    state.query = e.target.value;
    $('#search-clear').hidden = !state.query;
    renderSurahList();
  });
  $('#search-clear').addEventListener('click', () => {
    state.query = '';
    $('#surah-search').value = '';
    $('#search-clear').hidden = true;
    renderSurahList();
  });
  $('#surah-filters').addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    state.filter = chip.dataset.filter;
    store.set('quranFilter', state.filter);
    syncFilterChips();
    renderSurahList();
  });
  $('#surah-list').addEventListener('click', (e) => {
    const pageRow = e.target.closest('.quran-idx-row');
    if (pageRow) {
      openPage(+pageRow.dataset.page);
      return;
    }
    const row = e.target.closest('.surah-row');
    if (!row) return;
    openSurah(+row.dataset.surah, 1);
  });
  $('#bookmarks-strip').addEventListener('click', (e) => {
    const remove = e.target.closest('[data-remove]');
    if (remove) {
      e.stopPropagation();
      const [s, a] = remove.dataset.remove.split(':').map(Number);
      state.bookmarks = state.bookmarks.filter((b) => !(b.s === s && b.a === a));
      store.set('bookmarks', state.bookmarks);
      renderBookmarks();
      toast('تمت إزالة العلامة');
      return;
    }
    const chip = e.target.closest('.bookmark-chip');
    if (chip) openSurah(+chip.dataset.bs, +chip.dataset.ba);
  });
  $('#verse-share').addEventListener('click', () => {
    if (state.homeVerse) shareVerse(state.homeVerse.s, state.homeVerse.a);
  });

  // الأذكار
  $('#adhkar-list').addEventListener('click', (e) => {
    const count = e.target.closest('[data-count]');
    if (count) {
      incrementAdhkar(count.dataset.count);
      return;
    }
    const undo = e.target.closest('[data-undo]');
    if (undo) undoAdhkar(undo.dataset.undo);
  });
  $('.adhkar-switch').addEventListener('click', (e) => {
    const seg = e.target.closest('.seg');
    if (seg) setAdhkarPeriod(seg.dataset.period);
  });
  $('#adhkar-reset').addEventListener('click', resetAdhkar);

  // الرسائل القرآنية
  $('#daily-toggle').addEventListener('click', toggleDailyMessages);
  $('#daily-close').addEventListener('click', () => closeDailyMessage());
  $('#daily-off').addEventListener('click', () => {
    store.set('dailyOff', true);
    updateDailyToggle();
    closeDailyMessage({ markSeen: true });
    toast('تم إيقاف الرسائل اليومية — يمكنك تشغيلها من الصفحة الرئيسية');
  });
  $('#daily-open').addEventListener('click', openDailyVerse);
  $('#daily-share').addEventListener('click', () => {
    if (state.daily.verse) shareVerse(state.daily.verse.s, state.daily.verse.a);
  });
  els.dailyBackdrop.addEventListener('click', (e) => {
    if (e.target === els.dailyBackdrop) closeDailyMessage();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      if (ensureAdhkarDate()) renderAdhkar();
      updateAdhkarSummary();
      prayerTick();
    }
  });

  // القارئ
  $('#reader-back').addEventListener('click', closeReader);
  $('#reader-bookmark').addEventListener('click', toggleBookmark);
  const juzBtn = $('#reader-juz-btn');
  if (juzBtn) juzBtn.addEventListener('click', openQuranIndex);
  const readerFontBtn = $('#reader-font-btn');
  if (readerFontBtn) readerFontBtn.addEventListener('click', openFontSheet);
  const readerThemeBtn = $('#reader-theme-btn');
  if (readerThemeBtn) readerThemeBtn.addEventListener('click', openThemeSheet);
  $('#reader-prev-page').addEventListener('click', () => changePage(-1));
  $('#reader-next-page').addEventListener('click', () => changePage(1));
  const barPageBtn = $('#reader-bar-page-btn');
  if (barPageBtn) barPageBtn.addEventListener('click', openPageJump);
  const flowBtn = $('#reader-flow-btn');
  if (flowBtn) {
    flowBtn.addEventListener('click', () => {
      setReaderFlow(state.reader.flow === 'scroll' ? 'page' : 'scroll');
    });
  }

  $('#prev-surah').addEventListener('click', () => changeSurah(-1));
  $('#next-surah').addEventListener('click', () => changeSurah(1));

  setupMushafSwipe();
  setupFlowInteractions();

  // الصوت
  const audioBtn = $('#reader-audio-btn');
  if (audioBtn) {
    audioBtn.addEventListener('click', () => {
      if (state.audio.started) toggleAudio();
      else playAyah(state.reader.surah || 1, state.reader.ayah || 1);
    });
  }
  const playerClose = $('#player-close');
  if (playerClose) playerClose.addEventListener('click', stopAudio);
  $('#player-toggle').addEventListener('click', toggleAudio);
  $('#player-prev').addEventListener('click', () => audioStep(-1));
  $('#player-next').addEventListener('click', () => audioStep(1));

  // القبلة
  $('#qibla-start').addEventListener('click', () => qibla.start());

  // مواقيت الصلاة
  $('#prayer-country').addEventListener('change', (e) => setPrayerCountry(e.target.value));
  $('#prayer-city').addEventListener('change', (e) => setPrayerCity(e.target.value));
  $('#prayer-method').addEventListener('change', (e) => setPrayerMethod(e.target.value));
  $('#prayer-asr').addEventListener('change', (e) => setPrayerAsr(e.target.value));
  $('#prayer-locate').addEventListener('click', locateForPrayer);
  $('#prayer-now').addEventListener('click', () => {
    refreshPrayerTimes();
    toast('تم تحديث مواقيت اليوم');
  });

  $('#adhan-enabled').addEventListener('change', (e) => {
    state.prayer.adhan = e.target.checked;
    $('#adhan-options').hidden = !state.prayer.adhan;
    persistPrayerLocation();
    if (state.prayer.adhan) toast('تم تفعيل الأذان عند دخول الوقت');
  });
  $('#adhan-muezzin').addEventListener('change', (e) => {
    state.prayer.muezzin = e.target.value === 'madinah' ? 'madinah' : 'makkah';
    persistPrayerLocation();
    stopAdhan();
  });
  $('#adhan-preview').addEventListener('click', playAdhan);
  $('#adhan-stop').addEventListener('click', stopAdhan);
  $('#adhan-notify').addEventListener('change', async (e) => {
    const box = e.target;
    if (!box.checked) {
      state.prayer.notify = false;
      persistPrayerLocation();
      return;
    }
    if (!('Notification' in window)) {
      box.checked = false;
      toast('جهازك لا يدعم إشعارات الويب — استخدم تنبيه التطبيق عند فتحه');
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        state.prayer.notify = true;
        persistPrayerLocation();
        toast('تم تفعيل تنبيه الصلاة ✦');
      } else {
        box.checked = false;
        state.prayer.notify = false;
        persistPrayerLocation();
        toast('لم يتم السماح بالإشعارات. يمكنك تفعيلها من إعدادات المتصفح.', 4200);
      }
    } catch (err) {
      box.checked = false;
      state.prayer.notify = false;
      persistPrayerLocation();
      toast('تعذّر طلب إذن الإشعارات');
    }
  });
  $('#prayer-alert-play').addEventListener('click', playAdhan);
  $('#prayer-alert-close').addEventListener('click', () => {
    els.prayerAlert.hidden = true;
    stopAdhan();
  });

  // التسابيح
  $('#tasbih-add').addEventListener('click', () => openDhikrForm(null));
  $('#tasbih-edit').addEventListener('click', () => {
    const it = selectedDhikr();
    if (it) openDhikrForm(it);
  });
  $('#tasbih-reset').addEventListener('click', resetDhikr);
  $('#tasbih-reset-all').addEventListener('click', resetAllTasbih);
  $('#tasbih-undo').addEventListener('click', undoDhikr);
  els.counter.addEventListener('click', incrementTasbih);

  els.dhikrChips.addEventListener('click', (e) => {
    if (e.target.closest('#tasbih-empty-add')) {
      openDhikrForm(null);
      return;
    }
    const chip = e.target.closest('.dhikr-chip');
    if (!chip) return;
    state.tasbih.selected = chip.dataset.id;
    saveTasbih();
    renderTasbih();
    const active = $('.dhikr-chip.active', els.dhikrChips);
    if (active) active.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  });

  // النافذة
  $('#sheet-close').addEventListener('click', closeSheet);
  els.sheet.addEventListener('click', (e) => {
    if (e.target === els.sheet) closeSheet();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (state.daily.open) closeDailyMessage();
      else if (!els.sheet.hidden) closeSheet();
      else if (els.reader.classList.contains('open')) closeReader();
    } else if (els.reader.classList.contains('open') && els.sheet.hidden && state.reader.mushaf) {
      if (e.key === 'ArrowLeft') changePage(1);
      else if (e.key === 'ArrowRight') changePage(-1);
    }
  });

  // الشبكة
  window.addEventListener('online', () => {
    updateNetwork();
    toast('عاد الاتصال بالإنترنت');
  });
  window.addEventListener('offline', () => {
    updateNetwork();
    toast('أنت بدون اتصال — كل شيء يعمل ما عدا صوت القرآن', 3600);
  });

  // التثبيت
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    $('#btn-install').hidden = false;
  });
  $('#btn-install').addEventListener('click', async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      try {
        await deferredPrompt.userChoice;
      } catch (e) {}
      deferredPrompt = null;
      $('#btn-install').hidden = true;
    } else {
      openInstallSheet();
    }
  });
  window.addEventListener('appinstalled', () => {
    $('#btn-install').hidden = true;
    toast('تم تثبيت نور بنجاح ✦');
  });
}

/* -------------------------------- التشغيل -------------------------------- */

function init() {
  els.toast = $('#toast');
  els.sheet = $('#sheet');
  els.sheetContent = $('#sheet-content');
  els.reader = $('#reader');
  els.readerScroll = $('#reader-scroll');
  els.ayahs = $('#ayahs');
  els.ayahsPrev = $('#ayahs-prev');
  els.ayahsNext = $('#ayahs-next');
  els.mushafStage = $('#mushaf-stage');
  els.slotPrev = $('#mushaf-slot-prev');
  els.slotCurr = $('#mushaf-slot-curr');
  els.slotNext = $('#mushaf-slot-next');
  els.foldShadow = $('#page-fold-shadow');
  els.mushafHud = $('#mushaf-hud');
  els.mushafHudText = $('#mushaf-hud-text');
  els.flow = $('#mushaf-flow');
  els.flowTrack = $('#mushaf-flow-track');
  els.basmala = $('#reader-basmala');
  els.player = $('#player');
  els.playerAyah = $('#player-ayah');
  els.playIcon = $('#play-icon');
  els.pauseIcon = $('#pause-icon');
  els.compass = $('#compass');
  els.rose = $('#compass-rose');
  els.arm = $('#qibla-arm');
  els.pin = $('#kaaba-pin');
  els.qiblaStatus = $('#qibla-status');
  els.qiblaBearing = $('#qibla-bearing');
  els.qiblaDistance = $('#qibla-distance');
  els.qiblaHint = $('#qibla-hint');
  els.counter = $('#counter');
  els.counterNum = $('#counter-num');
  els.counterTarget = $('#counter-target');
  els.ringFill = $('#ring-fill');
  els.dhikrTitle = $('#dhikr-title');
  els.dhikrNote = $('#dhikr-note');
  els.dhikrChips = $('#dhikr-chips');
  els.tasbihStage = $('#tasbih-stage');
  els.dhikrRoundNow = $('#dhikr-round-now');
  els.dhikrRoundDone = $('#dhikr-round-done');
  els.tasbihResetAll = $('#tasbih-reset-all');
  els.adhkarList = $('#adhkar-list');
  els.adhkarProgress = $('#adhkar-progress');
  els.adhkarNote = $('#adhkar-note');
  els.dailyBackdrop = $('#daily-backdrop');
  els.dailyText = $('#daily-text');
  els.dailyRef = $('#daily-ref');
  els.dailyEyebrow = $('#daily-eyebrow');
  els.prayerAlert = $('#prayer-alert');
  els.prayerAlertName = $('#prayer-alert-name');
  els.prayerAlertText = $('#prayer-alert-text');

  setDates();
  applyTheme(state.theme, { silent: true });

  if (!('Notification' in window) || Notification.permission !== 'granted') {
    state.prayer.notify = false;
  }
  $('#adhan-enabled').checked = state.prayer.adhan;
  $('#adhan-options').hidden = !state.prayer.adhan;
  $('#adhan-muezzin').value = state.prayer.muezzin;
  $('#adhan-notify').checked = state.prayer.notify;

  loadTasbih();
  renderTasbih();
  ensureAdhkarDate();
  renderAdhkar();
  updateDailyToggle();
  renderHome();
  renderLastRead();
  renderBookmarks();
  updateBookmarkButtons();
  buildCompassTicks();
  buildCityOptions();
  bindEvents();
  updateNetwork();
  registerServiceWorker();

  store.del('readerNight');
  store.del('readerBrightness');
  applyAppFont(state.appFont, { silent: true });
  applyQuranBold(state.quranBold, { silent: true });
  applyQuranSize();
  applyReaderDisplay(state.reader.display, { silent: true });
  syncFilterChips();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready
      .then(() => {
        fitMushafPages();
        // عند اكتمال تحميل الخط العثماني يتغيّر ارتفاع صفحات التمرير المتصل
        if (state.reader.flowBuilt && state.reader.flow === 'scroll' && els.reader.classList.contains('flow-mode')) {
          applyFlowFont();
          scrollFlowTo(state.reader.page || 1);
          requestAnimationFrame(() => scrollFlowTo(state.reader.page || 1));
        }
      })
      .catch(() => {});
  }

  if (!isStandalone()) $('#btn-install').hidden = false;

  // عرض الجوال: منع التكبير بالضغط المزدوج على الأزرار فقط
  document.addEventListener('dblclick', (e) => {
    if (e.target.closest('button')) e.preventDefault();
  });

  route();

  loadQuran().catch(() => {});
  loadAdhkar().catch(() => {});
  loadCities().catch(() => {});
  clearInterval(state.prayer.timer);
  state.prayer.timer = setInterval(prayerTick, 1000);

  if (location.hash === '' || location.hash === '#') {
    history.replaceState(null, '', '#home');
  }
}

init();
