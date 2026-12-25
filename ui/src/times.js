import { nearestPlace, placesOf, placeById, timesFor } from 'mihrab-methods/uae';
import 'mihrab-methods/saudi';
import 'mihrab-methods/egypt';
import 'mihrab-methods/qatar';
import 'mihrab-methods/oman';
import 'mihrab-methods/jordan';
import * as adhan from 'adhan';
import { UAE_NAMES, WORLD } from './cities.js';
import { L, isEn, source } from './i18n.js';
import { toHijri, fromHijri, monthLength } from './hijri.js';

export const KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
export const NAMES = { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
/** اسم الصلاة بلغة الواجهة؛ ظهر الجمعة يظهر باسمها. */
export const prayerName = (k, friday) => (k === 'dhuhr' && friday ? (isEn() ? 'Jumu’ah' : 'الجمعة') : L(NAMES[k]));
const AUTHORITIES = ['uae', 'saudi', 'egypt', 'qatar', 'oman', 'jordan'];
const MAX_KM = 60;

export const METHODS = [
  ['auto', 'تلقائي حسب الموقع'],
  ['adhan:MuslimWorldLeague', 'رابطة العالم الإسلامي'],
  ['adhan:UmmAlQura', 'أم القرى'],
  ['adhan:Egyptian', 'الهيئة المصرية العامة للمساحة'],
  ['adhan:Dubai', 'دبي (حساب فلكي عام)'],
  ['adhan:Kuwait', 'الكويت'],
  ['adhan:Karachi', 'جامعة العلوم الإسلامية بكراتشي'],
  ['adhan:NorthAmerica', 'أمريكا الشمالية (ISNA)'],
  ['adhan:Turkey', 'تركيا (تقريبي)'],
  ['adhan:Singapore', 'سنغافورة وماليزيا وإندونيسيا'],
];
const AUTH_LABEL = {
  uae: 'وفق طريقة الهيئة العامة للشؤون الإسلامية والأوقاف والزكاة',
  saudi: 'وفق تقويم أم القرى', egypt: 'وفق الهيئة المصرية العامة للمساحة', qatar: 'وفق دار التقويم القطري',
  oman: 'وفق وزارة الأوقاف والشؤون الدينية العُمانية', jordan: 'وفق وزارة الأوقاف الأردنية',
};

export const CITIES = [
  ...Object.keys(UAE_NAMES).map(k => placeById('uae:' + k)).filter(Boolean)
    .sort((a, b) => order(a.key) - order(b.key))
    .map(p => ({ id: p.id, name: UAE_NAMES[p.key], country: 'الإمارات', lat: p.lat, lon: p.lon, tz: p.tz, method: 'uae' })),
  ...WORLD.map(([name, country, lat, lon, tz, method]) => ({ id: 'w:' + name, name, country, lat, lon, tz, method })),
];
function order(k) { return ['66','69','91','36','37','82','73','94'].indexOf(String(k)) + 1 || 99; }

const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
export function km(a, b, c, d) {
  const s = Math.sin(rad(c - a) / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(rad(d - b) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(s));
}
export const KAABA = { lat: 21.4225, lon: 39.8262 };
export function qibla(lat, lon) {
  const d = rad(KAABA.lon - lon);
  return (deg(Math.atan2(Math.sin(d), Math.cos(rad(lat)) * Math.tan(rad(KAABA.lat)) - Math.sin(rad(lat)) * Math.cos(d))) + 360) % 360;
}

export const ARABSAT_5A = { name: 'عربسات 5A', lon: 30.5 };
/** زوايا توجيه طبق نحو قمر ثابت على خط طول معيّن: السمت من الشمال الحقيقي، والارتفاع، وميل LNB
 *  (موجب = مع عقارب الساعة للواقف خلف الطبق). على نموذج WGS84، دون انكسار الغلاف الجوي. */
export function lookAngles(lat, lon, satLon) {
  const f = rad(lat), l = rad(lon), a = 6378.137, e2 = 0.00669437999014, R = 42164.17, n = a / Math.sqrt(1 - e2 * Math.sin(f) ** 2);
  const dx = R * Math.cos(rad(satLon)) - n * Math.cos(f) * Math.cos(l), dy = R * Math.sin(rad(satLon)) - n * Math.cos(f) * Math.sin(l), dz = -n * (1 - e2) * Math.sin(f);
  const east = -Math.sin(l) * dx + Math.cos(l) * dy;
  const north = -Math.sin(f) * Math.cos(l) * dx - Math.sin(f) * Math.sin(l) * dy + Math.cos(f) * dz;
  const up = Math.cos(f) * Math.cos(l) * dx + Math.cos(f) * Math.sin(l) * dy + Math.sin(f) * dz;
  return {
    az: (deg(Math.atan2(east, north)) + 360) % 360, el: deg(Math.atan2(up, Math.hypot(east, north))),
    skew: deg(Math.atan2(Math.sin(rad(lon - satLon)), Math.tan(f))),
  };
}
const WINDS = ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'];
export const windName = a => WINDS[Math.round(((a % 360) + 360) % 360 / 45) % 8];

/** يحوّل إحداثيات الجهاز إلى موقع بأقرب جهة رسمية، وإلا بحساب فلكي عام. */
export function locate(lat, lon, tz) {
  let best = null;
  for (const a of AUTHORITIES) {
    const n = nearestPlace(a, lat, lon);
    if (n && n.distanceKm <= MAX_KM && (!best || n.distanceKm < best.n.distanceKm)) best = { a, n };
  }
  const city = WORLD.map(w => ({ w, d: km(lat, lon, w[2], w[3]) })).sort((x, y) => x.d - y.d)[0];
  let name = city.d < 35 ? city.w[0] : 'موقعي الحالي';
  if (best?.a === 'uae') name = UAE_NAMES[best.n.place.key];
  return { id: 'gps', name, country: '', lat, lon, tz: best ? best.n.place.tz : tz, method: best ? best.a : (city.d < 300 ? city.w[5] : 'adhan:MuslimWorldLeague') };
}

function resolved(loc, s) {
  const m = s.method && s.method !== 'auto' ? s.method : loc.method;
  return AUTHORITIES.includes(m) && !nearestPlace(m, loc.lat, loc.lon) ? 'adhan:MuslimWorldLeague' : m;
}
export function methodLabel(loc, s) {
  const m = resolved(loc, s);
  return L(AUTH_LABEL[m] || (METHODS.find(x => x[0] === m) || [, ''])[1]);
}

/** مواقيت يوم مدني {y,m,d} → { fajr: Date, … }، أو null لوقت لا يتحقق. */
export function dayTimes(loc, s, { y, m, d }) {
  const method = resolved(loc, s), out = {};
  if (method.startsWith('adhan:')) {
    const c = new adhan.Coordinates(loc.lat, loc.lon);
    const p = adhan.CalculationMethod[method.slice(6)]();
    p.madhab = s.hanafi ? adhan.Madhab.Hanafi : adhan.Madhab.Shafi;
    p.highLatitudeRule = adhan.HighLatitudeRule.recommended(c);
    p.polarCircleResolution = adhan.PolarCircleResolution.AqrabYaum;
    const t = new adhan.PrayerTimes(c, new Date(y, m - 1, d), p);
    for (const k of KEYS) out[k] = isNaN(t[k]) ? null : new Date(+t[k]);
    // تقويم أم القرى يجعل العشاء في رمضان بعد المغرب بساعتين بدل ساعة ونصف، والمكتبة تترك ذلك للتطبيق
    if (method === 'adhan:UmmAlQura' && out.isha && ramadan({ y, m, d }, s)) out.isha = new Date(+out.isha + 30 * 60000);
  } else {
    const place = loc.id.startsWith('uae:') ? placeById(loc.id) : nearestPlace(method, loc.lat, loc.lon).place;
    const r = timesFor(place, { year: y, month: m, day: d }, s.hanafi ? { asr: 'hanafi' } : undefined);
    for (const k of KEYS) out[k] = r.times?.[k]?.instant ? new Date(+r.times[k].instant) : null;
  }
  for (const k of KEYS) if (out[k] && s.offsets?.[k]) out[k] = new Date(+out[k] + s.offsets[k] * 60000);
  return out;
}

/** التاريخ الهجري إن كان اليوم من رمضان، وإلا null. */
export function ramadan(c, s) { const h = toHijri(c, s.hijri || 0); return h?.m === 9 ? h : null; }
export const imsak = (t, s) => (s.imsak && t.fajr ? new Date(+t.fajr - s.imsak * 60000) : null);
/** أيام رمضان الجاري أو القادم: [{ d, c, times }]. */
export function imsakiya(loc, s, now) {
  const h = toHijri(civil(now, loc.tz), s.hijri || 0), y = h.m > 9 ? h.y + 1 : h.y, first = fromHijri({ y, m: 9, d: 1 }, s.hijri || 0);
  return { y, days: Array.from({ length: monthLength(y, 9) }, (_, i) => { const c = addDays(first, i); return { d: i + 1, c, times: dayTimes(loc, s, c) }; }) };
}

const fmtCache = {};
export function civil(date, tz) {
  const f = fmtCache[tz] ||= new Intl.DateTimeFormat('en-US-u-nu-latn', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
  const o = {};
  for (const p of f.formatToParts(date)) if (p.type !== 'literal') o[p.type] = +p.value;
  return { y: o.year, m: o.month, d: o.day, h: o.hour, min: o.minute, s: o.second };
}
export function addDays({ y, m, d }, n) {
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}
export const weekday = c => new Date(Date.UTC(c.y, c.m - 1, c.d)).getUTCDay();

/** ارتفاع الشمس بالدرجات — لرسم السماء فقط، لا للمواقيت. */
export function sunAltitude(date, lat, lon) {
  const n = +date / 86400000 + 2440587.5 - 2451545, g = rad(357.529 + 0.98560028 * n), q = 280.459 + 0.98564736 * n;
  const L = rad(q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)), e = rad(23.439 - 0.00000036 * n);
  const dec = Math.asin(Math.sin(e) * Math.sin(L)), ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const H = rad((280.46061837 + 360.98564736629 * n + lon) % 360) - ra;
  return deg(Math.asin(Math.sin(rad(lat)) * Math.sin(dec) + Math.cos(rad(lat)) * Math.cos(dec) * Math.cos(H)));
}

/** الصلاة القادمة بعد لحظة معيّنة (الشروق ليس صلاة). */
export function nextPrayer(loc, s, now) {
  const today = civil(now, loc.tz);
  for (let i = -1; i < 3; i++) {
    const t = dayTimes(loc, s, addDays(today, i));
    for (const k of KEYS) if (k !== 'sunrise' && t[k] && t[k] > now) return { key: k, at: t[k] };
  }
  return null;
}

/** التسجيلات المرفقة بالتطبيق (AdhanService.bundled). صوت الفجر فيه «الصلاة خير من النوم»، فلا يُعرض لغيره. */
export const VOICES = [
  { id: 'madinah', name: 'المسجد النبوي', by: 'ejaz215', license: 'CC BY 3.0', url: 'commons.wikimedia.org/wiki/File:33937_ejaz215_call-to-prayer-from-the-prophet-s-mo.ogg', terms: 'creativecommons.org/licenses/by/3.0' },
  { id: 'khalaf_fajr', name: 'أذان الفجر، أحمد خلف', fajr: true, by: 'Ahmed Khalaf', license: 'CC BY 4.0', url: 'github.com/nandxorandor/Athan', terms: 'creativecommons.org/licenses/by/4.0' },
];

/** قناة تنبيه الصلاة: «adhan:المعرّف:0|1» إن اختير صوت، وإلا «prayer». الرقم الأخير: يُسمع في الوضع الصامت. */
export function prayerChannel(s, k) {
  const a = s.adhan || {}, v = k === 'fajr' && a.fajr !== 'same' ? a.fajr : a.voice;
  return v && [...VOICES, ...(a.list || [])].some(x => x.id === v) ? `adhan:${v}:${a.loud ? 1 : 0}` : 'prayer';
}

/** أحداث التنبيه: كل سطر «وقت|قناة|عنوان|نص» مرتبة زمنيًا. */
export function buildSchedule(loc, s, now, days, daily) {
  const ev = [], today = civil(now, loc.tz), clean = x => x.replace(/[|\n]/g, ' ');
  const push = (at, ch, title, text) => { if (at > now) ev.push([+at, ch, clean(title), clean(text)]); };
  if (!s.notify && !s.azkarNotify && !s.dailyNotify && !s.suhoor) return '';
  for (let i = -1; i < days; i++) {
    const c = addDays(today, i), t = dayTimes(loc, s, c), fri = weekday(c) === 5, ram = ramadan(c, s);
    if (ram && s.suhoor && t.fajr) push(new Date(+t.fajr - s.suhoor * 60000), 'suhoor', L('وقت السحور'), L('بقي {0} دقيقة على الفجر', s.suhoor));
    for (const k of KEYS) {
      if (!s.notify || k === 'sunrise' || !t[k] || s.muted?.[k]) continue;
      const n = prayerName(k, fri), city = L(loc.name);
      push(t[k], prayerChannel(s, k), L('حان وقت صلاة {0}', n), ram && k === 'maghrib' ? `${L('حان وقت الإفطار')} · ${city}` : city);
      if (s.before) push(new Date(+t[k] - s.before * 60000), 'before', L('صلاة {0} بعد {1} دقيقة', n, s.before), city);
    }
    if (s.dailyNotify && daily) {
      const noon = Date.UTC(c.y, c.m - 1, c.d, 12), z = civil(new Date(noon), loc.tz);
      const at = new Date(noon + (s.dailyHour - z.h) * 3600000 - z.min * 60000), x = daily(c);
      push(at, 'daily', L('ذكر اليوم'), `${x.zekr.t} [${source(x.zekr.s).replace(/[()]/g, "")}]`);
      push(at, 'hadith', L('حديث اليوم'), `${x.hadith.t} [${source(x.hadith.s).replace(/[()]/g, "")}]`);
    }
    if (s.azkarNotify) {
      if (t.sunrise) push(new Date(+t.sunrise - 20 * 60000), 'azkar', L('أذكار الصباح'), L('افتح التطبيق لقراءتها'));
      if (t.asr) push(new Date(+t.asr + 45 * 60000), 'azkar', L('أذكار المساء'), L('افتح التطبيق لقراءتها'));
    }
  }
  return ev.sort((a, b) => a[0] - b[0]).map(e => e.join('|')).join('\n');
}

/** بيانات الويدجت. السطر الأول «rtl|المدينة»، ثم سطر لكل يوم: «بدايته|التاريخ|لحظة,صلاة؟,الاسم,الوقت المختصر,العنوان,الوقت الكامل|…». */
export function widgetData(loc, s, now, days, { clock, date }) {
  const clean = x => String(x).replace(/[|,\n]/g, ' '), today = civil(now, loc.tz), out = [`${isEn() ? 0 : 1}|${clean(L(loc.name))}`];
  for (let i = -1; i < days; i++) {
    const c = addDays(today, i), t = dayTimes(loc, s, c), fri = weekday(c) === 5, ram = ramadan(c, s);
    const noon = Date.UTC(c.y, c.m - 1, c.d, 12), z = civil(new Date(noon), loc.tz), diff = Date.UTC(z.y, z.m - 1, z.d, z.h, z.min) - noon;
    const cells = KEYS.filter(k => t[k]).map(k => {
      const full = clock(t[k]), name = prayerName(k, fri);
      return [+t[k], k === 'sunrise' ? 0 : 1, clean(name), clean(full.replace(/ \S+$/, '')), clean(L('{0} بعد', ram && k === 'maghrib' ? L('الإفطار') : name)), clean(full)].join(',');
    });
    out.push([Date.UTC(c.y, c.m - 1, c.d) - diff, clean(date(c)), ...cells].join('|'));
  }
  return out.join('\n');
}
