// Kit fonts: every rendered short draws text only with the SIL OFL fonts in kit/fonts/ (bash kit/tools/get_fonts.sh),
// never with fonts that come with the OS (Thonburi, Sukhumvit Set, Arial, Menlo... are licensed to Apple/Monotype).
//   fontInitScript()   Playwright init script: loads every kit font into the page (FontFace from bytes, so it works
//                      for http:// and file:// pages) and records the font + text of every fillText / strokeText.
//   fontCheck(page)    after rendering: FAIL for any font stack that names a non-kit font, and for any character that
//                      no kit font in its stack has (Chromium would draw it with a system font, e.g. an emoji).
// Used by kit/tools/render.mjs (3D), kit/animate/tools/export.mjs (2D) and kit/tools/langcheck.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const FONT_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fonts');
const WEIGHTS = { Thin: 100, ExtraLight: 200, Light: 300, Regular: 400, Medium: 500, SemiBold: 600, Bold: 700, ExtraBold: 800, Black: 900 };
const VARIABLE = { NotoSansThai: ['Noto Sans Thai', '100 900'], STIXTwoText: ['STIX Two Text', '400 700'], JetBrainsMono: ['JetBrains Mono', '100 800'] };
const GENERIC = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'math', 'emoji', 'fangsong', 'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded']);
// drawn but never shown as a glyph
const INVISIBLE = (cp) => cp <= 0x20 || (cp >= 0x7f && cp <= 0xa0) || (cp >= 0x200b && cp <= 0x200f) || cp === 0xfe0e || cp === 0xfe0f || cp === 0xfeff;

// one entry per file: { file, family, weight, style }
export function kitFonts() {
  if (!fs.existsSync(FONT_DIR)) return [];
  const out = [];
  for (const file of fs.readdirSync(FONT_DIR).filter((f) => /\.(ttf|otf)$/i.test(f)).sort()) {
    const base = file.replace(/\.(ttf|otf)$/i, '');
    const vm = base.match(/^([A-Za-z]+?)(-Italic)?\[/);
    if (vm && VARIABLE[vm[1]]) { const [family, weight] = VARIABLE[vm[1]]; out.push({ file, family, weight, style: vm[2] ? 'italic' : 'normal' }); continue; }
    const m = base.match(/^([A-Za-z]+)-([A-Za-z]+)$/);
    if (!m) continue;
    const italic = /Italic$/.test(m[2]), w = m[2].replace(/Italic$/, '') || 'Regular';
    out.push({ file, family: m[1], weight: String(WEIGHTS[w] ?? 400), style: italic ? 'italic' : 'normal' });
  }
  return out;
}

export function requireKitFonts() {
  const f = kitFonts();
  if (!f.some((x) => x.family === 'Kanit')) { console.error('kit fonts missing: run  bash kit/tools/get_fonts.sh  (SIL OFL fonts into kit/fonts/)'); process.exit(2); }
  return f;
}

export function fontInitScript() {
  const fonts = requireKitFonts().map((f) => ({ ...f, b64: fs.readFileSync(path.join(FONT_DIR, f.file)).toString('base64') }));
  return `(() => {
  const F = ${JSON.stringify(fonts)};
  for (const f of F) {
    const s = atob(f.b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    const ff = new FontFace(f.family, u.buffer, { weight: f.weight, style: f.style }); document.fonts.add(ff); ff.load().catch((e) => console.error('kit font', f.file, e.message));
  }
  window.__fontUse = new Map();
  const P = CanvasRenderingContext2D.prototype, O = typeof OffscreenCanvasRenderingContext2D !== 'undefined' ? OffscreenCanvasRenderingContext2D.prototype : null;
  for (const proto of [P, O].filter(Boolean)) for (const name of ['fillText', 'strokeText']) {
    const orig = proto[name];
    proto[name] = function (s, ...rest) { const t = String(s); if (t.trim()) { const k = this.font + '\\n' + t; window.__fontUse.set(k, (window.__fontUse.get(k) || 0) + 1); } return orig.call(this, s, ...rest); };
  }
})();`;
}

// --- coverage: code points each family has (cmap formats 4 and 12) ---
function cmapCodepoints(buf) {
  const n = buf.readUInt16BE(4); let cmap = -1;
  for (let i = 0; i < n; i++) { const r = 12 + i * 16; if (buf.toString('latin1', r, r + 4) === 'cmap') cmap = buf.readUInt32BE(r + 8); }
  if (cmap < 0) return new Set();
  const subs = []; for (let i = 0, k = buf.readUInt16BE(cmap + 2); i < k; i++) { const r = cmap + 4 + i * 8; subs.push({ p: buf.readUInt16BE(r), e: buf.readUInt16BE(r + 2), o: cmap + buf.readUInt32BE(r + 4) }); }
  const pick = subs.find((s) => buf.readUInt16BE(s.o) === 12) || subs.find((s) => buf.readUInt16BE(s.o) === 4 && (s.p === 3 || s.p === 0));
  const cps = new Set(); if (!pick) return cps;
  const o = pick.o;
  if (buf.readUInt16BE(o) === 12) {
    for (let i = 0, g = buf.readUInt32BE(o + 12); i < g; i++) { const r = o + 16 + i * 12, a = buf.readUInt32BE(r), b = buf.readUInt32BE(r + 4), gid = buf.readUInt32BE(r + 8); for (let c = a; c <= b; c++) if (gid + (c - a)) cps.add(c); }
  } else {
    const seg = buf.readUInt16BE(o + 6) / 2, end = o + 14, start = end + seg * 2 + 2, delta = start + seg * 2, ro = delta + seg * 2;
    for (let i = 0; i < seg; i++) {
      const a = buf.readUInt16BE(start + i * 2), b = buf.readUInt16BE(end + i * 2), d = buf.readInt16BE(delta + i * 2), r = buf.readUInt16BE(ro + i * 2);
      for (let c = a; c <= b && c !== 0xffff; c++) {
        let g; if (!r) g = (c + d) & 0xffff; else { const at = ro + i * 2 + r + (c - a) * 2; g = buf.readUInt16BE(at); if (g) g = (g + d) & 0xffff; }
        if (g) cps.add(c);
      }
    }
  }
  return cps;
}
let COVER = null;
function coverage() {
  if (COVER) return COVER;
  COVER = new Map();
  for (const f of kitFonts()) { const k = f.family.toLowerCase(); if (!COVER.has(k)) COVER.set(k, new Set()); for (const c of cmapCodepoints(fs.readFileSync(path.join(FONT_DIR, f.file)))) COVER.get(k).add(c); }
  return COVER;
}
const families = (font) => {
  const m = font.match(/\d+(?:\.\d+)?px(?:\s*\/\s*\S+)?\s+(.+)$/); if (!m) return [];
  return m[1].split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
};

// uses: [[ "<ctx.font>\n<text>", count ], ...]  ->  { fails: [message], fonts: Set of stacks }
export function checkUses(uses) {
  const cov = coverage(), fails = [], seen = new Set();
  for (const [k] of uses) {
    const i = k.indexOf('\n'), font = k.slice(0, i), text = k.slice(i + 1), fam = families(font);
    const sys = fam.filter((f) => !cov.has(f.toLowerCase()) && !GENERIC.has(f.toLowerCase()));
    if (sys.length && !seen.has(font)) { seen.add(font); fails.push(`non-kit font named in "${font}": ${sys.join(', ')}`); }
    const kit = fam.map((f) => cov.get(f.toLowerCase())).filter(Boolean);
    const miss = [...new Set([...text].filter((ch) => { const cp = ch.codePointAt(0); return !INVISIBLE(cp) && !kit.some((s) => s.has(cp)); }))];
    if (miss.length) fails.push(`no kit font has ${miss.map((c) => `"${c}" U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`).join(' ')} (in ${JSON.stringify(text.length > 40 ? text.slice(0, 40) + '…' : text)}, font "${font}"): a system font would draw it`);
  }
  return fails;
}

// pages: one Playwright page or several; prints the report, returns the number of failures
export async function fontCheck(pages) {
  const uses = [];
  for (const page of [pages].flat()) uses.push(...await page.evaluate(() => (window.__fontUse ? [...window.__fontUse.entries()] : [])));
  const fails = checkUses(uses);
  for (const f of fails) console.log(`  FAIL  ${f}`);
  console.log(fails.length ? `fonts: FAIL (${fails.length}; use only kit/fonts families: Kanit, Prompt, Mitr, Sarabun, Noto Sans Thai, Mali, Itim, Sriracha, Trirong, STIX Two Text, JetBrains Mono)` : `fonts: PASS (${uses.length} strings, kit fonts only)`);
  return fails.length;
}
