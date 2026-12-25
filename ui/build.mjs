// يجمع الواجهة كلها في ملف HTML واحد يعمل دون إنترنت: app/src/main/assets/index.html
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { AZKAR } from './src/azkar.js';
import { QURAN_DUAS } from './src/daily.js';
const require = createRequire(import.meta.url);
const quran = require('quran-json/dist/quran.json');

// quran-json يرمّز التنوين المفتوح بترميز مجمع الملك فهد القديم؛ خط Amiri Quran ينتظر رموز يونيكود القياسية.
const OPEN_TANWEEN = { '\u0657': '\u08F0', '\u065E': '\u08F1', '\u0656': '\u08F2' };
const uni = t => t.replace(/[\u0656\u0657\u065E]/g, c => OPEN_TANWEEN[c]);
const arNum = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
export function expand(cats) {
  return cats.map(c => ({ ...c, items: c.items.map(({ q, b, from, ...x }) => {
    if (!q) return x;
    const [s, a, z] = q;
    let text = quran[s - 1].verses.slice(a - 1, z).map(v => `${uni(v.text)} \u06DD${arNum(v.id)}`).join(' ');
    if (from) { const i = text.indexOf(from); if (i < 0) throw new Error(`لم أجد «${from}» في ${s}:${a}`); text = text.slice(i); }
    return { ...x, t: text, quran: true, ...(b ? { bas: uni(quran[0].verses[0].text) } : {}) };
  }) }));
}

export const quranDuas = () => QURAN_DUAS.map(([s, a, from, name]) => {
  const w = quran[s - 1].verses[a - 1].text.split(' '), i = w.findIndex(x => x.replace(/[^\u0621-\u064A]|\u0640/g, '') === from);
  if (i < 0) throw new Error(`لم أجد «${from}» في ${s}:${a}`);
  return { t: uni(w.slice(i).join(' ')), s: `${name} ${a}`, quran: true };
});

const face = (family, pkg, weight, subsets) => subsets.map(sub => {
  const css = readFileSync(require.resolve(`@fontsource/${pkg}/${weight}.css`), 'utf8');
  const block = css.split('@font-face').find(b => b.includes(`${pkg}-${sub}-${weight}-normal.woff2`));
  const range = /unicode-range:\s*([^;]+);/.exec(block)[1];
  const data = readFileSync(require.resolve(`@fontsource/${pkg}/files/${pkg}-${sub}-${weight}-normal.woff2`)).toString('base64');
  return `@font-face{font-family:"${family}";font-weight:${weight};font-display:block;src:url(data:font/woff2;base64,${data}) format("woff2");unicode-range:${range}}`;
}).join('\n');

export async function bundle() {
  const js = await build({
    entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'iife', target: 'chrome80', write: false, charset: 'utf8', legalComments: 'none',
    plugins: [{ name: 'azkar', setup(b) {
      b.onResolve({ filter: /^quran-duas$/ }, () => ({ path: 'duas', namespace: 'gen2' }));
      b.onLoad({ filter: /.*/, namespace: 'gen2' }, () => ({ contents: 'export default ' + JSON.stringify(quranDuas()), loader: 'js' }));
      b.onResolve({ filter: /^azkar-data$/ }, () => ({ path: 'azkar', namespace: 'gen' }));
      b.onLoad({ filter: /.*/, namespace: 'gen' }, () => ({ contents: 'export default ' + JSON.stringify(expand(AZKAR)), loader: 'js' }));
    } }],
  });
  const fonts = [
    face('Plex', 'ibm-plex-sans-arabic', 400, ['arabic', 'latin']), face('Plex', 'ibm-plex-sans-arabic', 600, ['arabic', 'latin']),
    face('Kufi', 'reem-kufi', 500, ['arabic', 'latin']), face('Dua', 'scheherazade-new', 400, ['arabic']), face('Mushaf', 'amiri-quran', 400, ['arabic']),
  ].join('\n');
  return readFileSync('src/index.html', 'utf8')
    .replace('/*FONTS*/', () => fonts).replace('/*CSS*/', () => readFileSync('src/style.css', 'utf8'))
    .replace('/*JS*/', () => js.outputFiles[0].text.replace(/<\/script/g, '<\\/script'));
}
if (process.argv[1]?.endsWith('build.mjs')) {
  const html = await bundle(), out = '../app/src/main/assets';
  mkdirSync(out, { recursive: true });
  writeFileSync(out + '/index.html', html);
  console.log(`index.html ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`);
}
