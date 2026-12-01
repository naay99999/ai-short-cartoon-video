// usage (from a video folder (accounts/<account>/<slug>/)): node $R/kit/tools/render.mjs <outdir> <frames: "a-b" or "1,2,3"> [step] [quality]
// env: GL=metal (default, GPU on macOS) | swiftshader (CPU) | gl ; RESUME=1 skips existing frames ; WEB=dir ; HASH=#nd|#e
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
import { fontInitScript, fontCheck } from './kitfonts.mjs';   // kit OFL fonts only (bash kit/tools/get_fonts.sh)
const FONTS = fontInitScript();
const [,, outdir, spec, step = '1', qual = '0.96'] = process.argv;
if (!outdir || !spec) { console.log('usage: render.mjs <outdir> <frames> [step] [quality]'); process.exit(2); }
fs.mkdirSync(outdir, { recursive: true });
let frames = [];
for (const part of spec.split(',')) { if (part.includes('-')) { const [a, b] = part.split('-').map(Number); for (let f = a; f <= b; f += +step) frames.push(f); } else frames.push(+part); }
const root = process.env.WEB || path.resolve('web');
// a video linked to its account engine (kit/tools/acct_engine.py): cast.js/roman.js are symlinks, so rebuild toon.js
// when either changed since it was concatenated. Legacy and frozen videos (plain files) are never touched.
{ const parts = ['toonbase.js', 'roman.js', 'cast.js'].map((n) => path.join(root, n)), toon = path.join(root, 'toon.js');
  const linked = parts.slice(1).some((p) => fs.existsSync(p) && fs.lstatSync(p).isSymbolicLink());
  if (linked && parts.every((p) => fs.existsSync(p)) && (!fs.existsSync(toon) || parts.some((p) => fs.statSync(p).mtimeMs > fs.statSync(toon).mtimeMs))) {
    fs.writeFileSync(toon, Buffer.concat(parts.map((p) => fs.readFileSync(p)))); console.log('toon.js rebuilt (linked engine)'); } }
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };
const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(root) || !fs.existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); }).listen(0, '127.0.0.1');
await new Promise(r => srv.on('listening', r));

const ANGLE = { metal: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'], gl: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'],
  swiftshader: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] };

async function open(gl) {
  const b = await chromium.launch({ args: ANGLE[gl] || ANGLE.swiftshader });
  const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  pg.on('console', m => console.log('PAGE', m.text())); pg.on('pageerror', e => console.log('ERR', e.message));
  await pg.addInitScript({ content: FONTS });
  await pg.goto(`http://127.0.0.1:${srv.address().port}/index.html${process.env.HASH || ''}`);
  await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 180000 });
  const err = await pg.evaluate(() => window.err);
  const info = await pg.evaluate(() => { const g = document.getElementById('c').getContext('webgl2'); const d = g && g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : String(!!g); });
  return { b, pg, err, info };
}
const grab = (pg, f, q) => pg.evaluate(([f, q]) => { if (location.hash === '#nd') window.DEBUG_ND = 1; if (location.hash === '#e') window.DEBUG_E = 1; window.renderFrame(f); return document.getElementById('c').toDataURL('image/jpeg', q); }, [f, q]);
// a frame that is (nearly) all one dark value means the GPU path failed silently
const blank = (pg) => pg.evaluate(() => { const c = document.getElementById('c'), t = document.createElement('canvas'); t.width = 54; t.height = 96; const x = t.getContext('2d'); x.drawImage(c, 0, 0, 54, 96); const d = x.getImageData(0, 0, 54, 96).data; let s = 0, s2 = 0; for (let i = 0; i < d.length; i += 4) { const l = d[i] + d[i + 1] + d[i + 2]; s += l; s2 += l * l; } const n = d.length / 4, m = s / n; return m < 15 || (s2 / n - m * m) < 4; });

let gl = process.env.GL || 'metal';
let { b, pg, err, info } = await open(gl);
if (!err && gl !== 'swiftshader') { await grab(pg, frames[0], 0.5); if (await blank(pg)) err = 'blank frame'; }
if (err && gl !== 'swiftshader') { console.log(`GL=${gl} failed (${err}); falling back to swiftshader`); await b.close(); gl = 'swiftshader'; ({ b, pg, err, info } = await open(gl)); }
if (err) { console.log('page error:', err); await b.close(); srv.close(); process.exit(1); }
console.log(`GL=${gl} renderer: ${info}`);

const t0 = Date.now(); let n = 0;
for (const f of frames) {
  const out = path.join(outdir, `f${String(f).padStart(4, '0')}.jpg`);
  if (process.env.RESUME && fs.existsSync(out)) continue;
  const d = await grab(pg, f, +qual);
  fs.writeFileSync(out, Buffer.from(d.split(',')[1], 'base64')); n++;
  if (n % 25 === 0) console.log(`frame ${f} (${n}/${frames.length}) ${((Date.now() - t0) / n / 1000).toFixed(2)} s/frame`);
}
console.log(`done ${n} frames, ${n ? ((Date.now() - t0) / n / 1000).toFixed(2) : 0} s/frame (GL=${gl})`);
const fontFails = await fontCheck(pg);
await b.close(); srv.close();
if (fontFails) process.exit(1);
