import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../src/times.js';
import * as H from '../src/hijri.js';
import { AZKAR } from '../src/azkar.js';
import { expand, quranDuas } from '../build.mjs';
import { HADITH, DUAS, pick } from '../src/daily.js';

const S = { method: 'auto', offsets: {}, muted: {} };
const hm = (d, tz) => { const c = T.civil(d, tz); return `${String(c.h).padStart(2, '0')}:${String(c.min).padStart(2, '0')}`; };
const row = (l, y, m, d, s = S) => { const t = T.dayTimes(l, s, { y, m, d }); return T.KEYS.map(k => hm(t[k], l.tz)); };
const min = x => { const [h, m] = x.split(':'); return h * 60 + +m; };

test('عجمان: ضمن ثلاث دقائق من جدول خليج تايمز، والفجر والشروق ضمن دقيقة', () => {
  const kt = { 1: '05:25 06:43 12:11 15:09 17:32 18:50', 5: '05:28 06:46 12:12 15:10 17:32 18:51', 10: '05:31 06:49 12:14 15:11 17:33 18:52', 16: '05:34 06:53 12:17 15:13 17:36 18:54', 25: '05:39 06:58 12:22 15:18 17:40 18:59' };
  assert.equal(T.CITIES[0].name, 'عجمان');
  for (const [d, r] of Object.entries(kt)) row(T.CITIES[0], 2026, 12, +d).forEach((v, i) => assert.ok(Math.abs(min(v) - min(r.split(' ')[i])) <= (i < 2 ? 1 : 3), `${d} ${T.KEYS[i]} ${v} مقابل ${r}`));
});
test('كل المدن: ترتيب صحيح للأوقات طوال 2027', () => {
  for (const c of T.CITIES) for (let i = 0; i < 365; i += 9) {
    const day = T.addDays({ y: 2027, m: 1, d: 1 }, i), t = T.dayTimes(c, S, day);
    for (let k = 0; k < 6; k++) { assert.ok(t[T.KEYS[k]], `${c.name} ${JSON.stringify(day)} ${T.KEYS[k]}`); if (k) assert.ok(t[T.KEYS[k]] > t[T.KEYS[k - 1]], `${c.name} ${JSON.stringify(day)} ${T.KEYS[k]}`); }
  }
});
test('السنوات خارج مدى الجداول تبقى محسوبة', () => assert.ok(T.dayTimes(T.CITIES[0], S, { y: 2035, m: 6, d: 1 }).fajr));
test('الحنفي أبعد من الجمهور، والتعديل بالدقائق يعمل', () => {
  for (const c of T.CITIES) { const d = { y: 2027, m: 3, d: 1 }; assert.ok(T.dayTimes(c, { ...S, hanafi: true }, d).asr > T.dayTimes(c, S, d).asr, c.name); }
  const d = { y: 2027, m: 3, d: 1 }; assert.equal(T.dayTimes(T.CITIES[0], { ...S, offsets: { asr: 3 } }, d).asr - T.dayTimes(T.CITIES[0], S, d).asr, 180000);
});
test('تحديد الموقع يختار الجهة الصحيحة', () => {
  const l = T.locate(25.4, 55.48, 'Asia/Dubai'); assert.equal(l.method, 'uae'); assert.equal(l.name, 'عجمان');
  assert.equal(T.locate(21.42, 39.82, 'Asia/Riyadh').method, 'saudi');
  assert.equal(T.locate(30.05, 31.24, 'Africa/Cairo').method, 'egypt');
  assert.equal(T.locate(-33.87, 151.2, 'Australia/Sydney').method, 'adhan:MuslimWorldLeague');
});
test('القبلة', () => {
  assert.ok(Math.abs(T.qibla(51.5072, -0.1276) - 119) < 0.5); // لندن
  assert.ok(Math.abs(T.qibla(40.7128, -74.006) - 58.5) < 0.5); // نيويورك
  assert.ok(Math.abs(T.qibla(30.0444, 31.2357) - 136.1) < 0.6); // القاهرة
});
test('الهجري يطابق أم القرى، والتحويل عكسي', () => {
  assert.deepEqual(H.toHijri({ y: 2026, m: 12, d: 25 }), { y: 1448, m: 7, d: 16 });
  const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
  for (let i = 0; i < 18000; i += 1) {
    const g = T.addDays({ y: 2019, m: 1, d: 1 }, i), h = H.toHijri(g), o = {};
    for (const p of f.formatToParts(Date.UTC(g.y, g.m - 1, g.d))) o[p.type] = parseInt(p.value);
    assert.deepEqual(h, { y: o.year, m: o.month, d: o.day }); assert.deepEqual(H.fromHijri(h), g);
  }
  assert.equal(H.toHijri({ y: 2026, m: 12, d: 25 }, 1).d, 17);
});
test('الصلاة القادمة بعد العشاء هي فجر الغد', () => {
  const n = T.nextPrayer(T.CITIES[0], S, new Date('2026-12-25T20:00:00Z')); assert.equal(n.key, 'fajr'); assert.ok(n.at > new Date('2026-12-26T00:00Z'));
});
test('جدول التنبيهات', () => {
  const at = new Date('2026-12-25T00:00:00Z'), s = { ...S, notify: true, before: 10, azkarNotify: true, muted: { isha: true } };
  const l = T.buildSchedule(T.CITIES[0], s, at, 365).split('\n').map(x => x.split('|'));
  assert.ok(l.every(x => x.length === 4) && l.every((x, i) => !i || +x[0] >= +l[i - 1][0]) && +l[0][0] > +at);
  assert.equal(l.filter(x => x[1] === 'prayer').length, 365 * 4); assert.ok(!l.some(x => x[2].includes('العشاء')));
  assert.ok(l.some(x => x[2] === 'حان وقت صلاة الجمعة'));
  assert.equal(T.buildSchedule(T.CITIES[0], { ...s, notify: false, azkarNotify: false }, at, 365), '');
  assert.ok(T.buildSchedule(T.CITIES[0], { ...s, notify: false }, at, 5).split('\n').every(x => x.includes('|azkar|')));
});
test('الأذكار: كل عنصر له نص وعدد ومصدر', () => {
  for (const c of expand(AZKAR)) for (const x of c.items) assert.ok(x.t && x.n > 0 && x.s, JSON.stringify(x));
});
test('دعوة ذي النون تبدأ من «لا إله إلا أنت»', () => {
  const x = expand(AZKAR).find(c => c.id === 'distress').items.find(i => i.quran);
  assert.equal(x.t.replace(/[^\u0621-\u064A ]/g, '').split(' ').slice(0, 4).join(' ').replace(/ـ/g, ''), 'لا إله إلا أنت');
});
test('المغرب لا يسبق الغروب الفلكي، والشروق لا يتأخر عنه', () => {
  for (const c of T.CITIES.filter(c => c.method === 'uae')) for (let i = 0; i < 365; i += 3) {
    const t = T.dayTimes(c, S, T.addDays({ y: 2027, m: 1, d: 1 }, i));
    assert.ok(T.sunAltitude(t.maghrib, c.lat, c.lon) < -0.8, c.name); assert.ok(T.sunAltitude(t.sunrise, c.lat, c.lon) < -0.7, c.name);
  }
});
test('حديث اليوم: لا يتكرر قبل مرور القائمة كلها، ولكل حديث مصدر ورقم', () => {
  for (const l of [HADITH, [...quranDuas(), ...DUAS]]) {
    const seen = new Set(); for (let i = 0; i < l.length; i++) seen.add(pick(l, T.addDays({ y: 2026, m: 12, d: 25 }, i)));
    assert.equal(seen.size, l.length);
  }
  for (const x of [...HADITH, ...DUAS]) assert.match(x.s, /\(\d+\)/); for (const x of HADITH) assert.ok(x.r);
  assert.equal(new Set(HADITH.map(x => x.t)).size, HADITH.length);
});
test('إشعار اليوم في الساعة المختارة ودون تنبيهات الصلاة، ويتبع التوقيت الصيفي', () => {
  const day = c => ({ zekr: pick(DUAS, c), hadith: pick(HADITH, c) });
  for (const name of ['عجمان', 'لندن', 'نيويورك']) {
    const c = T.CITIES.find(x => x.name === name), at = new Date('2026-12-25T00:00:00Z');
    const l = T.buildSchedule(c, { ...S, dailyNotify: true, dailyHour: 9 }, at, 365, day).split('\n').map(x => x.split('|'));
    assert.ok(l.length >= 728 && l.every(x => x.length === 4 && ['daily', 'hadith'].includes(x[1]) && hm(new Date(+x[0]), c.tz) === '09:00'), name);
  }
});
test('قناة الأذان: صوت لكل الصلوات، وصوت مستقل للفجر، ورجوع إلى الإشعار إن حُذف الصوت', () => {
  const list = [{ id: '1' }, { id: '2' }], c = (adhan, k) => T.prayerChannel({ adhan }, k);
  assert.equal(T.prayerChannel({}, 'fajr'), 'prayer');
  assert.equal(c({ list, voice: '1', fajr: 'same' }, 'fajr'), 'adhan:1:0'); assert.equal(c({ list, voice: '1', fajr: '2', loud: true }, 'fajr'), 'adhan:2:1');
  assert.equal(c({ list, voice: '1', fajr: '' }, 'fajr'), 'prayer'); assert.equal(c({ list, voice: '1', fajr: '2' }, 'asr'), 'adhan:1:0');
  assert.equal(c({ list, voice: '9', fajr: 'same' }, 'asr'), 'prayer');
  const l = T.buildSchedule(T.CITIES[0], { ...S, notify: true, adhan: { list, voice: '1', fajr: '2' } }, new Date('2026-12-25T00:00:00Z'), 3).split('\n').map(x => x.split('|'));
  assert.ok(l.every(x => x.length === 4 && x[1] === (x[2].includes('الفجر') ? 'adhan:2:0' : 'adhan:1:0')));
});
test('زوايا عربسات 5A: تطابق المعادلة الكروية، والقمر جنوبًا تمامًا على خط طوله', () => {
  const r = Math.PI / 180, sph = (lat, lon, s) => { // معادلة مستقلة للمقارنة
    const c = Math.cos(lat * r) * Math.cos((lon - s) * r); return { az: 180 + Math.atan(Math.tan((lon - s) * r) / Math.sin(lat * r)) / r, el: Math.atan((c - 6378.137 / 42164.17) / Math.sqrt(1 - c * c)) / r };
  };
  for (const n of ['عجمان', 'أبوظبي', 'القاهرة', 'لندن', 'كراتشي']) {
    const c = T.CITIES.find(x => x.name === n), a = T.lookAngles(c.lat, c.lon, 30.5), b = sph(c.lat, c.lon, 30.5);
    assert.ok(Math.abs(a.az - b.az) < 0.25 && Math.abs(a.el - b.el) < 0.25, `${n} ${JSON.stringify([a, b])}`);
  }
  const s = T.lookAngles(30, 30.5, 30.5); assert.ok(Math.abs(s.az - 180) < 1e-6 && Math.abs(s.skew) < 1e-9);
  assert.ok(T.lookAngles(25.4, 55.4, 30.5).skew > 0 && T.lookAngles(33, 10, 30.5).skew < 0); // القمر غربًا: مع عقارب الساعة
  assert.ok(T.lookAngles(40.7, -74, 30.5).el < 0); assert.ok(T.lookAngles(-6.2, 106.8, 30.5).az > 270);
  assert.equal(T.windName(258), 'غرب'); assert.equal(T.windName(227), 'جنوب غرب'); assert.equal(T.windName(359), 'شمال');
});
test('الترجمة: كل نص تستدعيه الواجهة أو بياناتها له مقابل إنجليزي', async () => {
  const { readFileSync } = await import('node:fs'), I = await import('../src/i18n.js'), D = await import('../src/daily.js');
  const need = new Set(), ar = /[\u0600-\u06FF]/;
  for (const f of ['app', 'times']) for (const m of readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8').matchAll(/\bL\(((?:[^()'`]|'[^']*'|\([^()]*\))*)/g)) for (const q of m[1].matchAll(/'([^']*)'/g)) if (ar.test(q[1])) need.add(q[1]);
  assert.ok(need.size > 130, String(need.size));
  for (const x of [...T.CITIES.map(c => c.name), ...T.METHODS.map(m => m[1]), ...Object.values(T.NAMES), ...H.HMONTHS, ...H.GMONTHS, ...H.WEEKDAYS, ...H.EVENTS.map(e => e[2]), ...AZKAR.flatMap(c => [c.name, c.when, ...c.items.map(i => i.h)]).filter(Boolean)]) need.add(x);
  assert.deepEqual([...need].filter(x => !I.EN[x]), []);
  assert.deepEqual(Object.entries(I.EN).filter(([k, v]) => ar.test(v.replace('١٢٣', '')) || (k.match(/\{\d\}/g) || []).sort().join() !== (v.match(/\{\d\}/g) || []).sort().join()), []);
  I.setLang('en');
  try {
    for (const s of [...AZKAR.flatMap(c => c.items.map(i => i.s)), ...HADITH.map(h => h.s), ...DUAS.map(h => h.s), ...quranDuas().map(q => q.s)]) assert.ok(!ar.test(I.source(s)), I.source(s));
    for (const h of HADITH) assert.ok(!ar.test(I.narrator(h.r)), h.r);
    for (const c of T.CITIES) { assert.ok(!ar.test(I.country(c.country)), c.country); assert.ok(!ar.test(T.methodLabel(c, S)), T.methodLabel(c, S)); }
    assert.equal(I.source('البخاري (15) ومسلم'), 'al-Bukhari (15) and Muslim'); assert.equal(I.source('أبو داود وابن ماجه'), 'Abu Dawud and Ibn Majah'); assert.equal(I.source('سورة الناس'), 'Surah al-Nas');
    const l = T.buildSchedule(T.CITIES[0], { ...S, notify: true, before: 10, azkarNotify: true }, new Date('2026-12-25T00:00:00Z'), 8); assert.ok(!ar.test(l)); assert.ok(l.includes('Time for Jumu’ah|Ajman') && l.includes('Maghrib in 10 minutes'));
  } finally { I.setLang('ar'); }
});
