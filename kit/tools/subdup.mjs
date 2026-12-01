// usage (from a video folder): node $R/kit/tools/subdup.mjs [step] -> every moment a camera-pinned card (hud() with meta:
// a chat bubble, speech bubble, tag, stamp, paper) shows the same words as the subtitle on screen at that time.
// Cues come from `subs.py --cues` (work/subs.json settings, --skip-who / --mute-at already applied). Story: web/storyWarp.js
// when it exists, else web/story.js (STORY=story.js forces one). Match = after removing spaces and punctuation, the card
// text sits inside the cue (or the cue inside the card), or they share a run of MIN (default 6) characters.
// Fix each hit: mute the cue (`subs.py --mute-at FROM-TO`, the card carries the words) or change the card's wording.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
import { fontInitScript } from './kitfonts.mjs';
const step = +(process.argv[2] || 2), root = path.resolve('web'), MIN = +(process.env.MIN || 6);
const story = process.env.STORY || (fs.existsSync('web/storyWarp.js') ? 'storyWarp.js' : 'story.js');
const R = execFileSync('git', ['rev-parse', '--show-toplevel']).toString().trim();
const cues = JSON.parse(execFileSync(path.join(R, '.venv/bin/python'), [path.join(R, 'kit/tools/subs.py'), '--cues']).toString());
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); }).listen(0, '127.0.0.1');
await new Promise(r => srv.on('listening', r));
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await pg.addInitScript({ content: fontInitScript() });
await pg.goto(`http://127.0.0.1:${srv.address().port}/index.html`);
await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 180000 });
const seen = await pg.evaluate(async ([step, story]) => {
  const S = await import('./' + story), T = await import('./toon.js'), cache = {}, out = [];
  const texts = (key, draw) => { if (key in cache) return cache[key]; const c = document.createElement('canvas'); c.width = 600; c.height = 1000; const g = c.getContext('2d'), got = [], ft = g.fillText.bind(g);
    g.fillText = (t, x, y, mw) => { got.push(String(t)); return ft(t, x, y, mw); };
    try { draw(new T.Pen(g)); } catch (e) { try { draw({ g }); } catch (e2) { /* not a 2D card */ } }
    return (cache[key] = got); };
  for (let f = 0; f < S.TOTAL; f += step) for (const a of S.actorsAt(f, T)) { if (!a.meta) continue; const t = texts(a.key, a.draw); if (t.length) out.push([f, S.shotAt(f).id, a.key, t]); }
  return out; }, [step, story]);
await b.close(); srv.close();
const norm = (t) => t.replace(/[\s.,!?…"'()\-:;ฯๆ]/g, '');
const run = (a, b) => { let best = 0; for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) { let k = 0; while (a[i + k] && a[i + k] === b[j + k]) k++; if (k > best) best = k; } return best; };
const hits = new Map();
for (const [f, id, key, ts] of seen) { const t = f / 30, cue = cues.find(([s, e]) => t >= s && t < e); if (!cue) continue; const cn = norm(cue[2]);
  for (const raw of ts) { const n = norm(raw); if (n.length < 2) continue;
    const kind = cn.includes(n) ? 'card in sub' : n.includes(cn) && cn.length >= 3 ? 'sub in card' : run(n, cn) >= MIN ? 'shared ' + run(n, cn) : null;
    if (!kind) continue; const k = `${id}|${raw}|${cue[0]}`; const h = hits.get(k);
    if (!h) hits.set(k, { f0: f, f1: f, id, card: raw, kind, cue }); else h.f1 = f; } }
for (const h of [...hits.values()].sort((a, b) => a.f0 - b.f0))
  console.log(`${h.f0}-${h.f1}`.padStart(11), h.id.padEnd(9), h.kind.padEnd(11), `card "${h.card}"`.padEnd(46), `sub ${h.cue[0].toFixed(2)}-${h.cue[1].toFixed(2)} "${h.cue[2]}"`);
console.log('duplicates:', hits.size, `(story ${story}, ${cues.length} cues)`);
