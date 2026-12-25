import { FIRST_YEAR, FIRST_DAY, MONTHS } from './hijri-table.js';
export const HMONTHS = ['محرّم','صفر','ربيع الأول','ربيع الآخر','جمادى الأولى','جمادى الآخرة','رجب','شعبان','رمضان','شوّال','ذو القعدة','ذو الحجة'];
export const GMONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
export const WEEKDAYS = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];

const starts = [];
{ let d = FIRST_DAY; for (const b of MONTHS) for (let m = 0; m < 12; m++) { starts.push(d); d += 29 + (b >> m & 1); } starts.push(d); }
const epoch = c => Date.UTC(c.y, c.m - 1, c.d) / 864e5;
const fromEpoch = n => { const t = new Date(n * 864e5); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; };

/** adjust: تصحيح رؤية الهلال بالأيام؛ +1 يقدّم التاريخ الهجري يومًا. */
export function toHijri(c, adjust = 0) {
  const n = epoch(c) + adjust;
  if (n < starts[0] || n >= starts[starts.length - 1]) return null;
  let i = Math.min(starts.length - 2, Math.floor((n - starts[0]) / 29.53) + 1);
  while (starts[i] > n) i--;
  return { y: FIRST_YEAR + Math.floor(i / 12), m: i % 12 + 1, d: n - starts[i] + 1 };
}
export function monthLength(y, m) { const i = (y - FIRST_YEAR) * 12 + m - 1; return starts[i + 1] - starts[i]; }
export function fromHijri({ y, m, d }, adjust = 0) { return fromEpoch(starts[(y - FIRST_YEAR) * 12 + m - 1] + d - 1 - adjust); }
export const validMonth = (y, m) => y >= FIRST_YEAR && y < FIRST_YEAR + MONTHS.length && m >= 1 && m <= 12;

export const EVENTS = [
  [1,1,'رأس السنة الهجرية'],[1,9,'تاسوعاء'],[1,10,'عاشوراء'],[3,12,'المولد النبوي'],[7,27,'الإسراء والمعراج'],
  [9,1,'أول رمضان'],[9,21,'بداية العشر الأواخر'],[10,1,'عيد الفطر'],[12,1,'أول عشر ذي الحجة'],[12,8,'يوم التروية'],[12,9,'يوم عرفة'],
  [12,10,'عيد الأضحى'],[12,11,'أيام التشريق'],[12,12,'أيام التشريق'],[12,13,'أيام التشريق'],
];
export const eventOn = h => (EVENTS.find(e => e[0] === h.m && e[1] === h.d) || [])[2] || null;
/** الأيام البيض، عدا 13 ذي الحجة لأنه من أيام التشريق. */
export const whiteDay = h => h.d >= 13 && h.d <= 15 && !(h.m === 12 && h.d === 13);
