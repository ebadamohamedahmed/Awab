import AZKAR from 'azkar-data';
import { TASBIH } from './azkar.js';
import { HADITH, DUAS, pick } from './daily.js';
import QURAN_DUAS from 'quran-duas';
import * as T from './times.js';
import * as H from './hijri.js';

/* ---------- الحالة والجسر مع أندرويد ---------- */
const A = window.Android || null;
const DEFAULTS = {
  loc: T.CITIES[0], method: 'auto', hanafi: false, offsets: {}, sat: true, hijri: 0, h24: false, arabicDigits: false, theme: 'auto', fs: 27,
  notify: false, muted: {}, before: 0, azkarNotify: false, dailyNotify: false, dailyHour: 9, adhan: { list: [], voice: '', fajr: 'same', loud: false }, tas: { i: 0, n: 0, goal: 33, total: 0 },
};
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* المعاينة قد تمنع التخزين */ } },
};
const S = { ...DEFAULTS, ...store.get('settings', {}) };
const save = () => store.set('settings', S);
const now = () => new Date(Date.now() + (window.__shift || 0));

const $ = (s, r = document) => r.querySelector(s);
const view = $('#view'), sheet = $('#sheet');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = x => S.arabicDigits ? String(x).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(x);
const two = n => String(n).padStart(2, '0');
function clock(date, tz) {
  if (!date) return '—';
  const c = T.civil(date, tz);
  if (S.h24) return num(`${two(c.h)}:${two(c.min)}`);
  return num(`${c.h % 12 || 12}:${two(c.min)}`) + (c.h < 12 ? ' ص' : ' م');
}
const hText = h => h ? `${num(h.d)} ${H.HMONTHS[h.m - 1]} ${num(h.y)} هـ` : '';
const gText = c => `${num(c.d)} ${H.GMONTHS[c.m - 1]} ${num(c.y)} م`;
const today = () => T.civil(now(), S.loc.tz);

const I = (p, s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const ICON = {
  prayer: '<path d="M3 18h18M6 18a6 6 0 0 1 12 0M12 5v3M4.5 9.5l2 1.6M19.5 9.5l-2 1.6"/>',
  calendar: '<path d="M16.5 4.5a8 8 0 1 0 3 11.2A6.5 6.5 0 0 1 16.500 4.500z"/>',
  qibla: '<circle cx="12" cy="12" r="9"/><path d="M12 6.500l3 10.500-3-2-3 2z"/>',
  azkar: '<circle cx="12" cy="4.500" r="1.700"/><circle cx="17.500" cy="7" r="1.700"/><circle cx="19" cy="12.800" r="1.700"/><circle cx="6.500" cy="7" r="1.700"/><circle cx="5" cy="12.800" r="1.700"/><circle cx="8.500" cy="17.200" r="1.700"/><circle cx="15.500" cy="17.200" r="1.700"/><path d="M12 19v3"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4"/>',
  bellOff: '<path d="M6 16V11a6 6 0 0 1 9-5.200M18 11v5l1.500 2H8M10 21h4M4 4l16 16"/>',
  share: '<circle cx="18" cy="5" r="2.500"/><circle cx="6" cy="12" r="2.500"/><circle cx="18" cy="19" r="2.500"/><path d="M8.200 10.800l7.600-4.500M8.200 13.200l7.600 4.500"/>',
  play: '<path d="M8 5.500v13l10.500-6.500z"/>', stop: '<rect x="6.500" y="6.500" width="11" height="11" rx="1.500"/>', trash: '<path d="M5 7h14M10 7V4.500h4V7M7 7l1 12.500h8L17 7M10.500 10.500v5.500M13.500 10.500v5.500"/>',
  back: '<path d="M9 5l7 7-7 7"/>', fwd: '<path d="M15 5l-7 7 7 7"/>', down: '<path d="M6 9l6 6 6-6"/>', undo: '<path d="M4 5v5h5M4.500 10a8 8 0 1 1-.5 4"/>',
};
const icon = (n, s) => I(ICON[n], s);

const ZEKR = [...QURAN_DUAS, ...DUAS];
const daily = c => ({ zekr: pick(ZEKR, c), hadith: pick(HADITH, c) });
const quote = (x, kind) => `<article class="quote"><p class="t${x.quran ? ' quran' : ''}">${x.t}</p><footer><span>${x.r ? `عن ${x.r}، ` : ''}${num(x.s)}</span><button class="icon" data-share="${kind}" aria-label="مشاركة">${icon('share', 22)}</button></footer></article>`;
function share(x) {
  const text = `${x.t}\n\n${x.r ? `عن ${x.r}، ` : ''}${x.s}`;
  if (A?.share) return A.share(text);
  const p = navigator.clipboard?.writeText(text);
  p ? p.then(() => toast('نُسخ النص'), () => toast('تعذّر النسخ')) : toast('تعذّر النسخ');
}

let toastTimer;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2800); }

function dark() { return S.theme === 'dark' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); }
function applyTheme() {
  document.documentElement.dataset.theme = dark() ? 'dark' : 'light';
  document.documentElement.style.setProperty('--fs', S.fs + 'px');
  // أيقونات شريط الحالة: داكنة فوق الخلفية الفاتحة، وبيضاء فوق السماء دائمًا
  A?.setBars(!dark() && !(tab === 'prayer' && sheet.hidden), !dark());
}
addEventListener('resize', () => { if (tab === 'prayer' && sheet.hidden) { timers.forEach(clearInterval); timers = []; const y = view.scrollTop; prayerView(); view.scrollTop = y; } });
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);

let schedTimer;
function reschedule() {
  if (!A) return;
  clearTimeout(schedTimer);
  schedTimer = setTimeout(() => A.schedule(T.buildSchedule(S.loc, S, now(), 365, daily)), 500);
}
function changed() { save(); reschedule(); }

/* ---------- التنقّل ---------- */
let tab = 'prayer', sub = null, sheetRender = null, timers = [];
const TABS = [['prayer', 'الصلاة'], ['calendar', 'التقويم'], ['qibla', 'القبلة'], ['azkar', 'الأذكار']];
function go(t, s = null) {
  timers.forEach(clearInterval); timers = [];
  if (tab === 'qibla') A?.stopCompass();
  tab = t; sub = s;
  $('#tabs').innerHTML = TABS.map(([k, n]) => `<button data-tab="${k}" ${k === t ? 'aria-current="page"' : ''}>${icon(k)}${n}</button>`).join('');
  VIEWS[t]();
  view.scrollTop = 0;
  applyTheme();
}
$('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); });
function openSheet(render) { sheetRender = render; sheet.hidden = false; render(); sheet.scrollTop = 0; applyTheme(); }
function closeSheet() { sheet.hidden = true; sheetRender = null; go(tab, sub); }
/** يستدعيه زر الرجوع في أندرويد؛ يعيد true إن بقينا داخل التطبيق. */
function back() {
  if (!sheet.hidden) { closeSheet(); return true; }
  if (sub) { go(tab); return true; }
  if (tab !== 'prayer') { go('prayer'); return true; }
  return false;
}

/* ---------- الصلاة ---------- */
const SKY = [[-18, '#0a1330', '#1c2c58'], [-9, '#17265a', '#5b5288'], [-3, '#2b3a78', '#b8695f'], [2, '#33598f', '#c07a4c'], [12, '#2a659f', '#4f8fbd'], [40, '#1f62a6', '#4488c0']];
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, '0')).join('');
function skyColors(alt) {
  if (alt <= SKY[0][0]) return SKY[0].slice(1);
  for (let i = 1; i < SKY.length; i++) if (alt <= SKY[i][0]) { const t = (alt - SKY[i - 1][0]) / (SKY[i][0] - SKY[i - 1][0]); return [mix(SKY[i - 1][1], SKY[i][1], t), mix(SKY[i - 1][2], SKY[i][2], t)]; }
  return SKY[SKY.length - 1].slice(1);
}
/** مسار الشمس الحقيقي ليوم المدينة؛ الوقت يسير من اليمين إلى اليسار. */
function arc(times, at, nextKey) {
  const { lat, lon, tz } = S.loc, c = T.civil(at, tz), sec = c.h * 3600 + c.min * 60 + c.s, start = +at - sec * 1000;
  const W = Math.min(innerWidth, 900), HZ = 94, x = t => W - (t - start) / 864e5 * W, y = a => HZ - Math.sin(a * Math.PI / 180) * 72;
  let d = '';
  for (let i = 0; i <= 96; i++) { const t = start + i * 9e5; d += `${i ? 'L' : 'M'}${x(t).toFixed(1)} ${y(T.sunAltitude(new Date(t), lat, lon)).toFixed(1)}`; }
  const dots = T.KEYS.filter(k => k !== 'sunrise' && times[k]).map(k => {
    const px = x(+times[k]), py = y(T.sunAltitude(times[k], lat, lon));
    return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${k === nextKey ? 5.5 : 3.5}" fill="#fff" ${times[k] < at ? 'opacity=".55"' : ''}/>`;
  }).join('');
  const alt = T.sunAltitude(at, lat, lon), sx = x(+at), sy = y(alt);
  const sun = alt > -0.8 ? `<circle cx="${sx}" cy="${sy}" r="11" fill="#f6b73c"/>` : `<circle cx="${sx}" cy="${sy}" r="9" fill="none" stroke="#f6b73c" stroke-width="2.500"/>`;
  return `<svg class="arc" viewBox="0 0 ${W} 176" role="img" aria-label="موضع الشمس الآن على مسارها اليومي بين الصلوات"><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.500"/>${dots}${sun}</svg>`;
}
function prayerView() {
  const n = now(), c = today(), times = T.dayTimes(S.loc, S, c), next = T.nextPrayer(S.loc, S, n), hij = H.toHijri(c, S.hijri);
  const fri = T.weekday(c) === 5, label = k => k === 'dhuhr' && fri ? 'الجمعة' : T.NAMES[k];
  const nextIsToday = next && times[next.key] && +times[next.key] === +next.at;
  const nextFri = next && T.weekday(T.civil(next.at, S.loc.tz)) === 5;
  const nName = next ? (next.key === 'dhuhr' && nextFri ? 'الجمعة' : T.NAMES[next.key]) : '';
  const [a, b] = skyColors(T.sunAltitude(n, S.loc.lat, S.loc.lon)), ev = hij && H.eventOn(hij);
  view.innerHTML = `<div class="home">
  <section class="sky" style="background:linear-gradient(${a},${b})"><div class="sky-in">
    <div class="sky-top"><button class="place" data-a="city">${esc(S.loc.name)}${icon('down', 18)}</button><button class="icon" data-a="settings" aria-label="الإعدادات">${icon('gear')}</button></div>
    <div class="next"><h1>${next ? `${nName} بعد` : 'لا يوجد وقت محسوب'}</h1><div class="count num" role="timer"></div></div>
    <p class="dates">${H.WEEKDAYS[T.weekday(c)]} ${hText(hij)}، ${gText(c)}${ev ? `<br><b>${ev}</b>` : ''}</p>
    ${arc(times, n, nextIsToday ? next.key : '')}
  </div></section>
  <div class="cols"><div>${A && !S.notify ? `<div class="ask"><div><p>التنبيهات متوقفة. فعّلها ليصلك إشعار عند دخول كل صلاة.</p><button class="btn" data-a="notify">تفعيل</button></div></div>` : ''}
  <ul class="rows">${T.KEYS.map(k => {
    const past = times[k] && times[k] < n, isNext = nextIsToday && next.key === k, on = S.notify && !S.muted[k];
    return `<li class="${isNext ? 'now' : past ? 'past' : ''}"><span class="n">${label(k)}</span><span class="t num">${clock(times[k], S.loc.tz)}</span>${k === 'sunrise' ? '<span class="icon"></span>' : `<button class="icon" data-bell="${k}" aria-pressed="${on}" aria-label="تنبيه ${label(k)}">${icon(on ? 'bell' : 'bellOff', 22)}</button>`}</li>`;
  }).join('')}</ul>
  <p class="source">${esc(T.methodLabel(S.loc, S))}</p></div>
  <section class="daily" id="daily"><h2>ذكر اليوم</h2>${quote(daily(c).zekr, 'zekr')}<h2>حديث اليوم</h2>${quote(daily(c).hadith, 'hadith')}</section></div></div>`;
  const el = $('.count'), minute = c.min;
  const tick = () => {
    const t = now();
    if (!next) return;
    if (t >= next.at || T.civil(t, S.loc.tz).min !== minute) { if (tab === 'prayer' && sheet.hidden) { timers.forEach(clearInterval); timers = []; const y = view.scrollTop; prayerView(); view.scrollTop = y; } return; }
    const s = Math.ceil((next.at - t) / 1000);
    el.textContent = num(`${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`);
  };
  tick(); timers.push(setInterval(tick, 1000));
}
function enableNotify(then, key = 'notify') {
  if (!A) { toast('التنبيهات تعمل داخل تطبيق أندرويد فقط'); return; }
  if (A.notificationsAllowed()) { S[key] = true; changed(); then?.(); } else { pendingNotify = { key, then }; A.requestNotifications(); }
}
let pendingNotify = null;

/* ---------- التقويم ---------- */
let cal = null;
function calendarView() {
  const t = today(), th = H.toHijri(t, S.hijri);
  cal ||= { y: th.y, m: th.m, d: th.d };
  const len = H.monthLength(cal.y, cal.m), first = H.fromHijri({ ...cal, d: 1 }, S.hijri), last = T.addDays(first, len - 1);
  cal.d = Math.min(cal.d, len);
  const g1 = H.GMONTHS[first.m - 1], g2 = H.GMONTHS[last.m - 1];
  let cells = H.WEEKDAYS.map(w => `<div class="wd">${w.replace('ال', '')}</div>`).join('') + '<i></i>'.repeat(T.weekday(first));
  for (let d = 1; d <= len; d++) {
    const g = T.addDays(first, d - 1), h = { y: cal.y, m: cal.m, d }, isT = g.y === t.y && g.m === t.m && g.d === t.d, e = H.eventOn(h);
    cells += `<button class="day${isT ? ' today' : ''}${d === cal.d ? ' sel' : ''}${T.weekday(g) === 5 ? ' fri' : ''}${e ? ' ev' : ''}" data-d="${d}" aria-label="${d} ${H.HMONTHS[cal.m - 1]}، ${g.d} ${H.GMONTHS[g.m - 1]}${e ? '، ' + e : ''}"><b class="num">${num(d)}</b><small class="num">${num(g.d)}</small></button>`;
  }
  const g = T.addDays(first, cal.d - 1), times = T.dayTimes(S.loc, S, g), sel = { y: cal.y, m: cal.m, d: cal.d };
  const notes = [H.eventOn(sel), H.whiteDay(sel) ? 'من الأيام البيض' : null].filter(Boolean).join('، ');
  const up = [];
  for (let i = 0; up.length < 6 && i < 400; i++) { const c = T.addDays(t, i), h = H.toHijri(c, S.hijri), e = h && H.eventOn(h); if (e && !up.some(u => u.e === e)) up.push({ e, c, h, i }); }
  const inDays = i => i === 0 ? 'اليوم' : i === 1 ? 'غدًا' : i === 2 ? 'بعد يومين' : `بعد ${num(i)} ${i % 100 >= 3 && i % 100 <= 10 ? 'أيام' : 'يومًا'}`;
  view.innerHTML = `<div class="page cols"><div>
  <div class="mhead"><div><h1>${H.HMONTHS[cal.m - 1]} ${num(cal.y)}</h1><p class="sub">${g1 === g2 ? g1 : `${g1} – ${g2}`} ${num(last.y)}</p></div>
  <button class="icon" data-mon="-1" aria-label="الشهر السابق">${icon('back')}</button><button class="icon" data-mon="1" aria-label="الشهر التالي">${icon('fwd')}</button></div>
  <div class="grid">${cells}</div></div><div>
  <div class="dayinfo"><h2>${H.WEEKDAYS[T.weekday(g)]} ${hText(sel)}</h2><p class="sub">${gText(g)}${notes ? `، ${notes}` : ''}</p>
  <div class="mini">${T.KEYS.map(k => `<div><span>${T.NAMES[k]}</span><b class="num">${clock(times[k], S.loc.tz).replace(/ [صم]$/, '')}</b></div>`).join('')}</div></div>
  <h2 class="sec">المناسبات القادمة</h2>
  <ul class="list">${up.map(u => `<li><button class="row" data-jump="${u.h.y}-${u.h.m}-${u.h.d}"><span>${u.e}<small>${hText(u.h)}، ${gText(u.c)}</small></span><span class="sub">${inDays(u.i)}</span></button></li>`).join('')}</ul>
  <p class="sub">التواريخ حسب تقويم أم القرى، وقد يختلف الإعلان الرسمي يومًا حسب رؤية الهلال. يمكنك ضبط الفرق من الإعدادات.</p></div></div>`;
}

/* ---------- القبلة ---------- */
let targets = [], smooth = null;
const KAABA_ICON = '<rect x="-13" y="-13" width="26" height="26" rx="2" fill="#10151d" stroke="var(--raised)" stroke-width="2"/><rect x="-13" y="-6" width="26" height="4" fill="#d9a83a"/>';
const SAT_ICON = '<g fill="none" stroke="var(--sat)" stroke-width="2.200" stroke-linejoin="round"><rect x="-4.500" y="-6" width="9" height="12" rx="1.500" fill="var(--raised)"/><rect x="-16" y="-4" width="8" height="8" fill="var(--raised)"/><rect x="8" y="-4" width="8" height="8" fill="var(--raised)"/><path d="M-8 0h3.500M4.500 0H8"/></g>';
const delta = (a, h) => ((a - h) % 360 + 540) % 360 - 180;
const dg = (x, d = 0) => `\u2066${num(x.toFixed(d))}°\u2069`; // عزل الاتجاه كي تبقى علامة الدرجة بعد الرقم
function qiblaView() {
  smooth = null;
  const { lat, lon } = S.loc, q = T.qibla(lat, lon), dist = T.km(lat, lon, T.KAABA.lat, T.KAABA.lon), sat = S.sat ? T.lookAngles(lat, lon, T.ARABSAT_5A.lon) : null;
  targets = [{ id: 'q', az: q, on: false }];
  if (sat && sat.el > 0) targets.push({ id: 's', az: sat.az, on: false });
  let marks = '';
  for (let i = 0; i < 360; i += 5) marks += `<line class="tick" x1="170" x2="170" y1="14" y2="${i % 10 ? 19 : i % 30 ? 23 : 28}" transform="rotate(${i} 170 170)"/>`;
  for (let i = 0; i < 360; i += 30) marks += i % 90
    ? `<text class="deg" x="170" y="44" text-anchor="middle" transform="rotate(${i} 170 170)">${num(i)}</text>`
    : `<text class="card${i ? '' : ' north'}" x="170" y="47" text-anchor="middle" transform="rotate(${i} 170 170)">${T.windName(i)}</text>`;
  const satY = sat && Math.abs(delta(sat.az, q)) < 24 ? 122 : 74;
  const satMark = sat && sat.el > 0 ? `<g transform="rotate(${sat.az} 170 170)"><line x1="170" x2="170" y1="170" y2="${satY + 10}" stroke="var(--sat)" stroke-width="2" stroke-dasharray="5 5"/><g transform="translate(170 ${satY})">${SAT_ICON}</g></g>` : '';
  const row = (id, ico, name, az, detail) => `<li><div class="row"><svg width="34" height="34" viewBox="-18 -18 36 36" aria-hidden="true">${ico}</svg><span>${name}<small>${detail}</small></span><span class="to"><b class="num">${dg(az, 1)}</b><small id="to-${id}">${T.windName(az)}</small></span></div></li>`;
  view.innerHTML = `<div class="page qibla"><h1>القبلة من ${esc(S.loc.name)}</h1>
  <svg class="dial" viewBox="0 0 340 340" role="img" aria-label="القبلة على ${Math.round(q)} درجة${satMark ? `، وعربسات 5A على ${Math.round(sat.az)} درجة` : ''} من الشمال"><circle class="ring" cx="170" cy="170" r="160"/><g id="rose">${marks}${satMark}
  <g transform="rotate(${q} 170 170)"><path class="needle" d="M170 92 L185 180 L170 171 L155 180Z"/><g transform="translate(170 74)">${KAABA_ICON}</g></g></g>
  <path d="M160 0h20l-10 16z" fill="var(--sun)"/></svg>
  <p class="bearing num" id="now">${dg(q)}</p><p class="hint" id="qhint"></p>
  <ul class="list aims">${row('q', KAABA_ICON, 'القبلة', q, `${num(Math.round(dist).toLocaleString('en-US'))} كم إلى الكعبة`)}
  ${sat ? sat.el > 0 ? row('s', SAT_ICON, T.ARABSAT_5A.name, sat.az, `الارتفاع ${dg(sat.el, 1)}، ميل LNB ${dg(Math.abs(sat.skew), 1)} ${sat.skew >= 0 ? 'مع' : 'عكس'} عقارب الساعة`) : `<li><p class="row">${T.ARABSAT_5A.name} تحت الأفق من هذا الموقع.</p></li>` : ''}</ul></div>`;
  $('#qhint').textContent = A ? 'ضع الهاتف أفقيًا أمامك' : 'الزوايا من الشمال الحقيقي باتجاه عقارب الساعة. تعمل البوصلة الحية داخل التطبيق.';
  A?.startCompass(lat, lon);
}
function onHeading(h, acc) {
  if (tab !== 'qibla' || !$('#rose')) return;
  const hint = $('#qhint');
  if (h === null) { hint.textContent = 'لا توجد بوصلة في هذا الجهاز. الزوايا محسوبة من الشمال الحقيقي باتجاه عقارب الساعة.'; return; }
  smooth = smooth === null ? h : smooth + delta(h, smooth) * 0.25;
  const head = (smooth % 360 + 360) % 360;
  $('#rose').setAttribute('transform', `rotate(${(-smooth).toFixed(1)} 170 170)`);
  for (const t of targets) {
    const d = delta(t.az, head), on = Math.abs(d) < (t.on ? 5 : 3), el = $('#to-' + t.id);
    if (on && !t.on) A?.haptic();
    t.on = on;
    el.textContent = on ? 'أمامك' : `${dg(Math.abs(d))} ${d > 0 ? 'يمينًا' : 'يسارًا'}`;
    el.closest('.to').classList.toggle('on', on);
  }
  $('.dial').classList.toggle('on', targets[0].on);
  $('#now').textContent = `${dg(Math.round(head) % 360)} ${T.windName(head)}`;
  hint.classList.toggle('warn', acc < 2);
  hint.textContent = acc < 2 ? 'دقة البوصلة منخفضة. حرّك الهاتف على شكل رقم 8 وأبعده عن المعادن.' : targets[0].on ? 'أنت باتجاه القبلة' : 'اتجاه الهاتف الآن';
}

/* ---------- الأذكار ---------- */
const dayKey = () => { const c = today(); return `${c.y}-${c.m}-${c.d}`; };
function progress() { const p = store.get('azkar', {}); return p.day === dayKey() ? p : { day: dayKey(), c: {} }; }
const left = (p, cat, i) => cat.items[i].n - (p.c[cat.id]?.[i] || 0);
const doneCount = (p, cat) => cat.items.filter((_, i) => left(p, cat, i) <= 0).length;
const dhikrWord = n => n === 1 ? 'ذكر واحد' : n === 2 ? 'ذكران' : n <= 10 ? `${num(n)} أذكار` : `${num(n)} ذكرًا`;
function azkarView() {
  if (sub === 'tasbih') return tasbihView();
  if (sub === 'hadith') return hadithView();
  if (sub) return dhikrView(AZKAR.find(c => c.id === sub));
  const p = progress();
  const row = c => { const d = doneCount(p, c); return `<li><button class="row" data-cat="${c.id}"><span>${c.name}<small>${c.when || dhikrWord(c.items.length)}</small></span>${d ? `<span class="sub num">${d === c.items.length ? 'اكتملت' : `${num(d)} من ${num(c.items.length)}`}</span>` : ''}${icon('fwd', 20)}</button></li>`; };
  view.innerHTML = `<div class="page"><h1>الأذكار</h1><ul class="list">${AZKAR.slice(0, 4).map(row).join('')}
  <li><button class="row" data-cat="tasbih"><span>المسبحة<small>عدّاد حر</small></span>${icon('fwd', 20)}</button></li>
  <li><button class="row" data-cat="hadith"><span>أحاديث من الصحيحين<small>${num(HADITH.length)} حديثًا</small></span>${icon('fwd', 20)}</button></li></ul>
  <h2 class="sec">أدعية اليوم والليلة</h2><ul class="list">${AZKAR.slice(4).map(row).join('')}</ul></div>`;
}
function hadithView() {
  view.innerHTML = `<header class="bar"><button class="icon" data-a="back" aria-label="رجوع">${icon('back')}</button><h1>أحاديث من الصحيحين</h1></header>
  <div class="body daily">${HADITH.map((x, i) => quote(x, i)).join('')}</div>`;
}
function dhikrView(cat) {
  const p = progress(), pct = doneCount(p, cat) / cat.items.length * 100;
  view.innerHTML = `<header class="bar"><button class="icon" data-a="back" aria-label="رجوع">${icon('back')}</button><h1>${cat.name}</h1><button class="icon" data-a="reset" aria-label="إعادة العدّ من البداية">${icon('undo', 22)}</button><div class="prog" style="width:${pct}%"></div></header>
  <div class="body">${cat.items.map((x, i) => { const l = left(p, cat, i); return `<button class="dhikr${l <= 0 ? ' done' : ''}" data-i="${i}">${x.h ? `<span class="h">${x.h}</span>` : ''}${x.bas ? `<span class="bas">${x.bas}</span>` : ''}<span class="t${x.quran ? ' quran' : ''}">${x.t}</span><span class="f"><span>${num(x.s)}</span><span class="cnt num">${l <= 0 ? 'تم' : num(l)}</span></span></button>`; }).join('')}</div>`;
}
function countDhikr(btn) {
  const cat = AZKAR.find(c => c.id === sub), i = +btn.dataset.i, p = progress();
  if (left(p, cat, i) <= 0) return;
  (p.c[cat.id] ||= {})[i] = (p.c[cat.id][i] || 0) + 1;
  store.set('azkar', p);
  mem = p;
  A?.haptic();
  const l = left(p, cat, i);
  $('.cnt', btn).textContent = l <= 0 ? 'تم' : num(l);
  if (l <= 0) {
    btn.classList.add('done');
    const d = doneCount(p, cat);
    $('.prog').style.width = d / cat.items.length * 100 + '%';
    if (d === cat.items.length) toast(`اكتملت ${cat.name}`);
    else { const nx = btn.nextElementSibling; if (nx) view.scrollTo({ top: nx.offsetTop - $('.bar').offsetHeight, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  }
}
let mem = null; // نسخة احتياطية حين لا يتاح التخزين
{ const g = store.get; store.get = (k, d) => { const v = g(k, null); return v ?? (k === 'azkar' && mem ? mem : d); }; }
function tasbihView() {
  const t = S.tas;
  view.innerHTML = `<header class="bar"><button class="icon" data-a="back" aria-label="رجوع">${icon('back')}</button><h1>المسبحة</h1><button class="icon" data-a="tzero" aria-label="تصفير العدّاد">${icon('undo', 22)}</button></header>
  <div class="body"><button class="pad" data-a="count"><span class="p">${TASBIH[t.i]}</span><span class="c num">${num(t.n)}</span><span class="sub" id="tsub">${tasSub()}</span></button>
  <div class="chips" role="group" aria-label="العدد المستهدف">${[33, 100, 0].map(g => `<button data-goal="${g}" aria-pressed="${t.goal === g}">${g ? num(g) : 'بلا حد'}</button>`).join('')}</div>
  <div class="chips dua" role="group" aria-label="الذكر">${TASBIH.map((x, i) => `<button data-tas="${i}" aria-pressed="${t.i === i}">${x}</button>`).join('')}</div></div>`;
}
const tasSub = () => S.tas.goal ? `من ${num(S.tas.goal)}` : 'اضغط للعدّ';

/* ---------- الأذان ---------- */
let playing = null;
function adhanSettings() {
  if (!A?.pickAdhan || !S.notify) return '';
  const a = S.adhan, opts = a.list.map(v => [v.id, esc(v.name)]);
  return `<h2 class="sec">صوت الأذان</h2><ul class="list">
  ${a.list.map(v => `<li><div class="row"><span>${esc(v.name)}</span><button class="icon" data-play="${v.id}" aria-label="${playing === v.id ? 'إيقاف' : 'استماع إلى'} ${esc(v.name)}">${icon(playing === v.id ? 'stop' : 'play')}</button><button class="icon" data-del="${v.id}" aria-label="حذف ${esc(v.name)}">${icon('trash', 22)}</button></div></li>`).join('')}
  <li class="add"><button class="btn quiet" data-a="addAdhan">إضافة صوت من الهاتف</button>${a.list.length ? '' : '<p class="sub">أضف ملف أذان بصوت المؤذن الذي تحبه، وسيُشغَّل كاملًا عند دخول وقت الصلاة.</p>'}</li>
  ${a.list.length ? sel('adhan.voice', 'الصلوات', [['', 'إشعار فقط'], ...opts], a.voice)
    + sel('adhan.fajr', 'الفجر', [['same', 'الصوت نفسه'], ['', 'إشعار فقط'], ...opts], a.fajr)
    + sw('adhan.loud', 'يُسمع في الوضع الصامت', 'وإلا يصل إشعار فقط حين يكون الهاتف صامتًا أو في وضع عدم الإزعاج', a.loud) : ''}</ul>`;
}
function deleteVoice(id) {
  const a = S.adhan;
  if (playing === id) A.stopAdhan();
  A.deleteAdhan(id);
  a.list = a.list.filter(v => v.id !== id);
  if (a.voice === id) a.voice = '';
  if (a.fajr === id) a.fajr = 'same';
  changed(); settingsView();
}

/* ---------- الإعدادات ---------- */
const sw = (k, label, hint, on) => `<li><button class="row" role="switch" aria-checked="${!!on}" data-sw="${k}"><span>${label}${hint ? `<small>${hint}</small>` : ''}</span><span class="sw"></span></button></li>`;
const sel = (k, label, opts, v) => `<li><label class="row"><span>${label}</span><select data-sel="${k}">${opts.map(([a, b]) => `<option value="${a}" ${String(a) === String(v) ? 'selected' : ''}>${b}</option>`).join('')}</select></label></li>`;
const step = (k, label, v, hint) => `<li><div class="row"><span>${label}${hint ? `<small>${hint}</small>` : ''}</span><span class="step"><button data-step="${k}:-1" aria-label="إنقاص ${label}">−</button><span class="num">${v > 0 ? '+' : ''}${num(v)}</span><button data-step="${k}:1" aria-label="زيادة ${label}">+</button></span></div></li>`;
function settingsView() {
  const y = sheet.scrollTop;
  sheet.innerHTML = `<header class="bar"><button class="icon" data-a="close" aria-label="رجوع">${icon('back')}</button><h1>الإعدادات</h1></header><div class="body">
  <h2 class="sec">التنبيهات</h2><ul class="list">
  ${sw('notify', 'تنبيه أوقات الصلاة', '', S.notify)}
  ${S.notify ? sel('before', 'تذكير قبل الصلاة', [[0, 'بلا'], [5, '5 دقائق'], [10, '10 دقائق'], [15, '15 دقيقة'], [30, '30 دقيقة']], S.before)
    + (A ? `<li><button class="row" data-a="sound"><span>نغمة الإشعار<small>تُسمع عند اختيار «إشعار فقط»</small></span>${icon('fwd', 20)}</button></li>` : '') : ''}
  ${sw('azkarNotify', 'تذكير بأذكار الصباح والمساء', '', S.azkarNotify)}
  ${sw('dailyNotify', 'ذكر اليوم وحديثه', '', S.dailyNotify)}
  ${S.dailyNotify ? sel('dailyHour', 'وقت الذكر والحديث', [6, 7, 8, 9, 10, 12, 16, 18, 20, 21, 22].map(h => [h, h === 12 ? '12 ظهرًا' : h < 12 ? `${h} صباحًا` : `${h - 12} مساءً`]), S.dailyHour) : ''}</ul>
  ${adhanSettings()}
  <h2 class="sec">المواقيت</h2><ul class="list">
  <li><button class="row" data-a="city"><span>المدينة<small>${esc(S.loc.name)}</small></span>${icon('fwd', 20)}</button></li>
  ${sel('method', 'طريقة الحساب', T.METHODS, S.method)}
  ${sel('hanafi', 'وقت العصر', [['', 'الجمهور'], ['1', 'الحنفي']], S.hanafi ? '1' : '')}</ul>
  <h2 class="sec">تعديل بالدقائق</h2><ul class="list">${T.KEYS.map(k => step('o.' + k, T.NAMES[k], S.offsets[k] || 0)).join('')}</ul>
  <h2 class="sec">التقويم والعرض</h2><ul class="list">
  ${step('hijri', 'فرق رؤية الهلال', S.hijri, 'اليوم: ' + hText(H.toHijri(today(), S.hijri)))}
  ${sel('theme', 'المظهر', [['auto', 'حسب الهاتف'], ['light', 'فاتح'], ['dark', 'داكن']], S.theme)}
  ${sel('fs', 'حجم خط الأذكار', [[23, 'صغير'], [27, 'متوسط'], [32, 'كبير'], [38, 'كبير جدًا']], S.fs)}
  ${sw('sat', 'عربسات 5A في شاشة القبلة', '', S.sat)}
  ${sw('h24', 'توقيت 24 ساعة', '', S.h24)}${sw('arabicDigits', 'أرقام عربية (١٢٣)', '', S.arabicDigits)}</ul>
  <h2 class="sec">عن التطبيق</h2><p class="sub">يعمل دون إنترنت، ولا يرسل موقعك إلى أي جهة. المواقيت محسوبة على الجهاز، فإن اختلفت عن أذان مسجدك فاعتمد المسجد واضبط الفرق بالدقائق أعلاه.</p></div>`;
  sheet.scrollTop = y;
}
let cityQ = '';
const norm = s => s.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064B-\u0652]/g, '');
function cityRows() {
  const q = norm(cityQ.trim()), l = T.CITIES.filter(c => norm(c.name + ' ' + c.country).includes(q));
  return l.length ? l.map(c => `<li><button class="row" data-city="${c.id}"><span>${c.name}<small>${c.country}</small></span>${c.id === S.loc.id ? '<span class="sub">الحالية</span>' : ''}</button></li>`).join('') : '<li><p class="row">لا توجد مدينة بهذا الاسم. استخدم موقعك بدلًا منها.</p></li>';
}
function cityView() {
  cityQ = '';
  sheet.innerHTML = `<header class="bar"><button class="icon" data-a="close" aria-label="رجوع">${icon('back')}</button><h1>اختر المدينة</h1></header><div class="body">
  <input class="search" type="search" placeholder="ابحث عن مدينة" aria-label="ابحث عن مدينة"><button class="btn quiet" data-a="gps" style="width:100%">تحديد موقعي</button><ul class="list">${cityRows()}</ul></div>`;
}
function setLoc(l) { S.loc = l; cal = null; changed(); }
function gps() {
  toast('جارٍ تحديد الموقع…');
  if (A) return A.locate();
  if (!navigator.geolocation) return onNative('locationError', 'unavailable');
  navigator.geolocation.getCurrentPosition(p => onNative('location', [p.coords.latitude, p.coords.longitude]), () => onNative('locationError', 'denied'), { timeout: 15000 });
}

/* ---------- الأحداث ---------- */
const ACT = {
  city: () => openSheet(cityView), settings: () => openSheet(settingsView), close: closeSheet, back: () => back(),
  addAdhan: () => A.pickAdhan(),
  notify: () => enableNotify(() => { toast('فُعّلت التنبيهات'); go('prayer'); }), gps, sound: () => A?.openChannelSettings(),
  reset: () => { const p = progress(); delete p.c[sub]; store.set('azkar', p); mem = p; azkarView(); },
  tzero: () => { S.tas.n = 0; save(); tasbihView(); },
  count: () => {
    const t = S.tas; if (t.goal && t.n >= t.goal) t.n = 0;
    t.n++; save(); A?.haptic();
    $('.pad .c').textContent = num(t.n);
    if (t.goal && t.n === t.goal) toast(`أتممت ${num(t.goal)}`);
  },
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.a) return ACT[d.a]?.();
  if (d.bell) { const k = d.bell; if (!S.notify) return enableNotify(() => { delete S.muted[k]; changed(); go('prayer'); }); S.muted[k] = !S.muted[k]; changed(); const y = view.scrollTop; go('prayer'); view.scrollTop = y; return; }
  if (d.d) { cal.d = +d.d; const y = view.scrollTop; calendarView(); view.scrollTop = y; return; }
  if (d.mon) { let y = cal.y, m = cal.m + +d.mon; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } if (H.validMonth(y, m)) { cal = { y, m, d: 1 }; const t = H.toHijri(today(), S.hijri); if (t.y === y && t.m === m) cal.d = t.d; calendarView(); } return; }
  if (d.jump) { const [y, m, dd] = d.jump.split('-').map(Number); cal = { y, m, d: dd }; calendarView(); view.scrollTop = 0; return; }
  if (d.cat) return go('azkar', d.cat);
  if (d.share) return share(/^\d+$/.test(d.share) ? HADITH[d.share] : daily(today())[d.share]);
  if (d.i) return countDhikr(b);
  if (d.goal) { S.tas.goal = +d.goal; S.tas.n = 0; save(); return tasbihView(); }
  if (d.tas) { S.tas.i = +d.tas; S.tas.n = 0; save(); tasbihView(); view.scrollTop = 0; return; }
  if (d.city) { setLoc(T.CITIES.find(c => c.id === d.city)); return closeSheet(); }
  if (d.play) return playing === d.play ? A.stopAdhan() : A.playAdhan(d.play, S.adhan.list.find(v => v.id === d.play).name);
  if (d.del) {
    if (d.sure) return deleteVoice(d.del);
    d.sure = '1'; b.classList.add('sure'); toast('اضغط مرة أخرى للحذف');
    setTimeout(() => { delete d.sure; b.classList.remove('sure'); }, 2800);
    return;
  }
  if (d.sw === 'adhan.loud') { S.adhan.loud = !S.adhan.loud; changed(); return settingsView(); }
  if (d.sw) {
    if (/otify$/.test(d.sw) && !S[d.sw]) return enableNotify(settingsView, d.sw);
    S[d.sw] = !S[d.sw]; changed(); return settingsView();
  }
  if (d.step) {
    const [k, v] = d.step.split(':');
    if (k === 'hijri') { S.hijri = Math.max(-2, Math.min(2, S.hijri + +v)); cal = null; }
    else { const p = k.slice(2); S.offsets[p] = Math.max(-30, Math.min(30, (S.offsets[p] || 0) + +v)); }
    changed(); return settingsView();
  }
});
sheet.addEventListener('change', e => {
  const k = e.target.dataset.sel; if (!k) return;
  const v = e.target.value;
  if (k.startsWith('adhan.')) { S.adhan[k.slice(6)] = v; return changed(); }
  S[k] = k === 'hanafi' ? !!v : k === 'before' || k === 'fs' || k === 'dailyHour' ? +v : v;
  applyTheme(); changed();
});
sheet.addEventListener('input', e => { if (e.target.classList.contains('search')) { cityQ = e.target.value; $('.list', sheet).innerHTML = cityRows(); } });

/* ---------- رسائل أندرويد ---------- */
function onNative(type, v) {
  if (type === 'heading') onHeading(v[0], v[1]);
  else if (type === 'location') {
    const l = T.locate(v[0], v[1], Intl.DateTimeFormat().resolvedOptions().timeZone);
    setLoc(l); toast(`تم ضبط الموقع: ${l.name}`); if (!sheet.hidden) closeSheet(); else go(tab, sub);
  } else if (type === 'locationError') toast(v === 'denied' ? 'لم يُسمح بالوصول إلى الموقع. اختر مدينتك من القائمة.' : 'تعذّر تحديد الموقع. شغّل خدمة الموقع أو اختر مدينتك من القائمة.');
  else if (type === 'notifications') {
    const f = pendingNotify; pendingNotify = null;
    if (v) { S[f?.key || 'notify'] = true; changed(); f?.then?.(); } else toast('الإشعارات محظورة. اسمح بها من إعدادات الهاتف لهذا التطبيق.');
  } else if (type === 'adhanAdded') {
    S.adhan.list.push({ id: v.id, name: v.name });
    if (!S.adhan.voice) S.adhan.voice = v.id;
    changed(); if (sheetRender === settingsView) settingsView(); toast(`أُضيف: ${v.name}`);
  } else if (type === 'adhanError') toast({ size: 'الملف أكبر من 30 ميغابايت. اختر ملفًا أصغر.', format: 'تعذّرت قراءة الملف. اختر ملفًا صوتيًا مثل MP3.', picker: 'لا يوجد في الهاتف تطبيق لاختيار الملفات.', missing: 'ملف الصوت غير موجود. احذفه وأضفه من جديد.' }[v]);
  else if (type === 'adhanPlaying') { playing = v; if (sheetRender === settingsView) settingsView(); }
  else if (type === 'insets') { document.documentElement.style.setProperty('--top', v[0] + 'px'); document.documentElement.style.setProperty('--bottom', v[1] + 'px'); }
  else if (type === 'resume') { if (A && !A.notificationsAllowed()) { S.notify = S.azkarNotify = S.dailyNotify = false; save(); } if (sheet.hidden && !sub) go(tab); reschedule(); }
  else if (type === 'open') { if (v === 'daily') { sheet.hidden = true; go('prayer'); view.scrollTop = $('#daily').offsetTop - 12; } else if (v === 'azkar') { const c = T.civil(now(), S.loc.tz); if (!sheet.hidden) sheet.hidden = true; go('azkar', c.h < 12 ? 'morning' : 'evening'); } }
}
window.App = { back, onNative };

const VIEWS = { prayer: prayerView, calendar: calendarView, qibla: qiblaView, azkar: azkarView };
go('prayer');
reschedule();
A?.ready();
