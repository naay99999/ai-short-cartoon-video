#!/usr/bin/env node
// Language check: every string a short draws on screen, for 3D (web/) and 2D (index.html) projects.
// Catches English left over from a template or demo in a Thai short: captions, tags, signs, carved text,
// painted textures (all canvases, including the offscreen ones the 3D engine maps onto meshes) and the
// pixel style's bitmap font (pixText).
//   usage (from a video folder (accounts/<account>/<slug>/)): node $R/kit/tools/langcheck.mjs [--lang th|en] [--allow cos,sin,Z] [--every 15]
// --lang defaults to the voice's language (work/phrases.json "source" ends in "(th)" or "(en)"); th if unknown.
// With --lang th, a string with Latin words FAILS unless every Latin word in it is intended: written in the approved
// script (script.txt / SCRIPT.md: loanwords and terms like API, AI, Wi-Fi) or listed in --allow.
// Single letters, digits and symbols pass (a "Z" over a sleeper, "?", "+100").
// Also the font check (kit/tools/kitfonts.mjs): FAIL for any text drawn with a font that is not in kit/fonts (OFL).
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { fontInitScript, fontCheck } from './kitfonts.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const P = process.cwd();
const ph = path.join(P, 'work', 'phrases.json');
const PH = fs.existsSync(ph) ? JSON.parse(fs.readFileSync(ph, 'utf8')) : null;
const lang = opt('--lang', (PH?.source || '').match(/\((\w+)\)\s*$/)?.[1] || 'th');
const allow = new Set((opt('--allow', '') || '').split(',').map((s) => s.trim()).filter(Boolean));
// English words the script itself uses are intended (case-insensitive)
const scriptWords = new Set();
for (const f of ['script.txt', 'SCRIPT.md', 'work/script.txt']) {
  const fp = path.join(process.cwd(), f);
  // speaker prefixes (@friend:) are not script words
  if (fs.existsSync(fp)) for (const w of fs.readFileSync(fp, 'utf8').replace(/^\s*@[A-Za-z][\w-]*\s*:/gm, '').match(/[A-Za-z]{2,}/g) || []) scriptWords.add(w.toLowerCase());
}
for (const a of allow) scriptWords.add(a.toLowerCase());
const every = Number(opt('--every', 15));
const is2d = fs.existsSync(path.join(P, 'piece.json'));
if (!is2d && !fs.existsSync(path.join(P, 'web', 'index.html'))) { console.error('run from a video folder (accounts/<account>/<slug>/) (needs web/index.html or piece.json + index.html)'); process.exit(2); }
if (is2d && !fs.existsSync(path.join(P, 'index.html'))) { console.error('no index.html: build first (node $R/kit/animate/tools/build.mjs .)'); process.exit(2); }

// record every fillText / strokeText on any canvas, from the first script on
const HOOK = () => {
  window.__drawn = new Map();
  const P = CanvasRenderingContext2D.prototype;
  for (const name of ['fillText', 'strokeText']) {
    const orig = P[name];
    P[name] = function (s, ...rest) { const k = String(s); if (k.trim()) window.__drawn.set(k, (window.__drawn.get(k) || 0) + 1); return orig.call(this, s, ...rest); };
  }
};

let srv = null, url;
if (is2d) url = pathToFileURL(path.join(P, 'index.html')).href + '?export=1';
else {
  const root = path.join(P, 'web');
  const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };
  srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(root) || !fs.existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); }).listen(0, '127.0.0.1');
  await new Promise((r) => srv.on('listening', r));
  url = `http://127.0.0.1:${srv.address().port}/index.html`;
}
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
pg.on('pageerror', (e) => console.error('PAGE ERROR:', e.message));
await pg.addInitScript({ content: fontInitScript() });
await pg.addInitScript(HOOK);
await pg.goto(url);
let n = 0;
if (is2d) {
  await pg.waitForFunction(() => window.TIMELINE && window.renderFrame, null, { timeout: 120000 });
  n = await pg.evaluate((every) => {
    // the pixel style draws Latin with a bitmap font (rects, no fillText): record its strings too
    if (typeof window.pixText === 'function') { const o = window.pixText; window.pixText = function (s, ...r) { const k = String(s); if (k.trim()) window.__drawn.set(k, (window.__drawn.get(k) || 0) + 1); return o.call(this, s, ...r); }; }
    const T = window.TIMELINE; let n = 0;
    for (let f = 0; f < T.frames; f += every) { window.renderFrame(f / T.fps); n++; }
    window.renderFrame((T.frames - 1) / T.fps); return n + 1;
  }, every);
} else {
  await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 180000 });
  const err = await pg.evaluate(() => window.err); if (err) { console.error('engine error:', err); process.exit(1); }
  const total = PH?.frames30 || 600;
  n = await pg.evaluate(([total, every]) => { let n = 0; for (let f = 0; f < total; f += every) { window.renderFrame(f); n++; } window.renderFrame(total - 1); return n + 1; }, [total, every]);
}
const drawn = await pg.evaluate(() => [...window.__drawn.entries()]);
console.log('FONT CHECK (kit/fonts OFL only):');
const fontFails = await fontCheck(pg);
await b.close(); if (srv) srv.close();

const latinWords = (s) => s.match(/[A-Za-z]{2,}/g) || [];   // runs of letters: "api-01" -> api, "Wi-Fi" -> Wi, Fi
// a word being typed on (count reveal) shows its prefixes: "ap" while "api" types in
const intended = (w) => { const l = w.toLowerCase(); if (scriptWords.has(l)) return true; for (const x of scriptWords) if (x.startsWith(l)) return true; return false; };
const latin = (s) => !allow.has(s.trim()) && latinWords(s).some((w) => !intended(w));
const bad = lang === 'th' ? drawn.filter(([s]) => latin(s)) : [];
// text carved or painted one glyph at a time (the 3D helmet message) shows up as single letters: 3+ different
// Latin letters is a word, not a "Z" over a sleeper
const singles = [...new Set(drawn.map(([s]) => s.trim()).filter((s) => /^[A-Za-z]$/.test(s) && !allow.has(s)))];
const spelled = lang === 'th' && singles.length >= 3;
const show = (s) => (s.length > 60 ? s.slice(0, 60) + '…' : s);
console.log(`LANG CHECK (${is2d ? '2D' : '3D'}, lang ${lang}): ${drawn.length} distinct strings drawn over ${n} sampled frames`);
for (const [s] of drawn) console.log(`  ${bad.some(([x]) => x === s) ? 'FAIL' : 'ok  '}  ${JSON.stringify(show(s))}`);
if (spelled) console.log(`  FAIL  single Latin letters drawn one at a time: ${singles.join(' ')} (a word drawn glyph by glyph; --allow them if intended)`);
const fail = bad.length + (spelled ? 1 : 0) + fontFails;
console.log(fail ? `lang: FAIL (${fail} issue(s): Latin text in a ${lang} short -> translate or --allow; font -> use a kit/fonts family)` : 'lang: PASS');
process.exit(fail ? 1 : 0);
