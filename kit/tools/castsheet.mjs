// usage (from the repo root): node kit/tools/castsheet.mjs <account> [out.png]
// Renders the account's cast reference sheet: every pose in CAST_SHEET of accounts/<account>/cast/cast.js (keys in its
// optional CAST_DRAW use their own painter, e.g. an animal), drawn with
// kit/vendor/toon.ts + kit/engine/roman.js + that cast.js (the same code setup.sh puts in web/toon.js).
// Default output: accounts/<account>/cast/sheet.png
import fs from 'node:fs';
import path from 'node:path';
import { stripTypeScriptTypes } from 'node:module';
import { chromium } from 'playwright';

const [,, account, outArg] = process.argv;
if (!account) { console.log('usage: node kit/tools/castsheet.mjs <account> [out.png]'); process.exit(2); }
const KIT = path.resolve(import.meta.dirname, '..'), ROOT = path.dirname(KIT);
const castJs = path.join(ROOT, 'accounts', account, 'cast', 'cast.js');
if (!fs.existsSync(castJs)) { console.log(`no cast: ${path.relative(ROOT, castJs)}`); process.exit(1); }
const out = outArg ? path.resolve(outArg) : path.join(path.dirname(castJs), 'sheet.png');

const ts = fs.readFileSync(path.join(KIT, 'vendor', 'toon.ts'), 'utf8');
let base; for (const mode of ['strip', 'transform']) { try { base = stripTypeScriptTypes(ts, { mode }); break; } catch {} }
if (!base) throw new Error('cannot strip toon.ts types (node >= 22.6 needed)');
const code = [base, fs.readFileSync(path.join(KIT, 'engine', 'roman.js'), 'utf8'), fs.readFileSync(castJs, 'utf8')].join('\n');

const sheet = `
if (typeof CAST_SHEET === 'undefined' || !CAST_SHEET.length) throw new Error('cast.js exports no CAST_SHEET poses');
const cols = Math.min(3, CAST_SHEET.length), rows = Math.ceil(CAST_SHEET.length / cols), cw = 560, ch = 960;
const cv = document.getElementById('c'); cv.width = cols * cw; cv.height = rows * ch;
const x = cv.getContext('2d'); x.fillStyle = '#f3ead8'; x.fillRect(0, 0, cv.width, cv.height);
CAST_SHEET.forEach(([label, key, opts], i) => {
  const c = document.createElement('canvas'); c.width = 1200; c.height = 2000; const g = c.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0);
  const pen = new Pen(g);
  if (typeof CAST_DRAW !== 'undefined' && CAST_DRAW[key]) CAST_DRAW[key](pen, opts); else romanFront(pen, key, opts);
  const cx = (i % cols) * cw, cy = Math.floor(i / cols) * ch;
  x.drawImage(c, 0, 80, 1200, 1920, cx + 10, cy + 40, cw - 20, (cw - 20) * 1920 / 1200);
  x.fillStyle = '#241726'; x.font = 'bold 40px Kanit, sans-serif'; x.fillText(label, cx + 24, cy + 52);
});
window.done = true;`;

const html = `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0}</style></head><body><canvas id="c"></canvas>
<script type="module">${code}\n${sheet}</script></body></html>`;
const b = await chromium.launch();
try {
  const pg = await b.newPage({ viewport: { width: 1680, height: 1920 } });
  let err = null; pg.on('pageerror', (e) => { err = e.message; });
  await pg.setContent(html);
  await pg.waitForFunction(() => window.done, null, { timeout: 15000 }).catch(() => { throw new Error(err || 'sheet did not finish'); });
  await (await pg.$('#c')).screenshot({ path: out });
  console.log(`wrote ${path.relative(ROOT, out)}`);
} finally { await b.close(); }
