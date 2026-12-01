import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } from './story.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);
const rx = (a) => a * Math.PI / 180;

// ---------- materials ----------
const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const flatM = (c) => { const t = P.tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return new THREE.MeshBasicMaterial({ map: t }); }; // signs: unlit so they stay readable
const M = {
  plank: texM(P.planks(1), 1, 1), plankDark: texM(P.planks(5), 1, 1, '#b09080'), beam: texM(P.beam(2), 1, 1),
  grass: texM(P.grass(6), 40, 40), dirt: texM(P.dirt(7), 1, 1), plaster: texM(P.plaster(8), 1, 1), plaster2: texM(P.plaster(18, 28), 1, 1), plaster3: texM(P.plaster(19, 190), 1, 1),
  roof: texM(P.roof(9), 1, 1), brick: texM(P.brick(22), 1, 1), brick2: texM(P.brick(26, [28, 30, 50]), 1, 1),
  asphalt: texM(P.asphalt(24), 1, 1), sidewalk: texM(P.sidewalk(25), 1, 1),
  wallpaper: texM(P.wallpaper(20), 1, 1), wainscot: texM(P.wainscot(21), 1, 1), tile: texM(P.tile(23), 1, 1), tileDark: texM(P.tile(27, '#5a6070', '#4a5060'), 1, 1),
  concrete: texM(P.tile(28, '#a8a6a0', '#9c9a94', 4), 1, 1), chart: texM(P.heightChart(), 1, 1), cork: texM(P.cork(59), 1, 1), shelves: texM(P.shelfBoxes(58), 1, 1),
  trunk: toon({ color: '#6a4a32' }), tree: toon({ color: '#5c8a3c' }), bush: toon({ color: '#6c9a42' }), hill: toon({ color: '#7aa64c' }), hillFar: toon({ color: '#86ad60' }),
  iron: toon({ color: '#5c5a57' }), steel: toon({ color: '#9aa2ac' }), wood: toon({ color: '#7a5434' }), woodDark: toon({ color: '#4a2f1e' }), door: toon({ color: '#5a3a24' }),
  window: toon({ color: '#2b3440' }), red: toon({ color: '#b8282b' }), leather: toon({ color: '#8f2a2a' }), green: toon({ color: '#2f6a4a' }), brass: toon({ color: '#c8a03a' }),
  white: toon({ color: '#f4f2ec' }), cream: toon({ color: '#efe4c4' }), card: toon({ color: '#c9a46a' }), cardDark: toon({ color: '#a8834e' }), lamp: toon({ color: '#fff4c8', emissive: '#fff0b0', emissiveIntensity: 0.8 }),
  carA: toon({ color: '#7fc4c0' }), carB: toon({ color: '#e07a5a' }), chrome: toon({ color: '#e4e8ee' }), tire: toon({ color: '#26242a' }), glass: toon({ color: '#a8c8e0' }),
  awnA: texM((() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f4f2ec' : '#c8383b'; g.fillRect(i * 16, 0, 16, 128); } return c; })(), 1, 1),
  awnB: texM((() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f4f2ec' : '#3f7a8a'; g.fillRect(i * 16, 0, 16, 128); } return c; })(), 1, 1),
};

// ---------- ink / normal-depth contract ----------
const NOINK = 'noink'; // userData flag: never outlined (cards, fx, water handled specially)
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});
const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});
const waterNd = new THREE.ShaderMaterial({
  vertexShader: `varying float vD; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying float vD; void main(){ gl_FragColor=vec4(.5,1.,.5,vD); }`,
});

// ---------- helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const uvScale = (geo, su, sv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; };
/** box with world-scaled UVs per face (texel density 1 tile per `t` metres) */
const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};

// ---------- sky ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .55)); if(vP.y<0.) c = hor;
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
      gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

// ---------- world ----------
const DECK = 0; // every set stands on y = 0
const world = new THREE.Group(); scene.add(world);
const plane = (w, d, mat, x, y, z, rep = 2, parent = world) => { const g = new THREE.PlaneGeometry(w, d); uvScale(g, w / rep, d / rep); const m = add(g, mat, x, y, z, parent, { cast: false }); m.rotation.x = -Math.PI / 2; return m; };
const wall = (w, h, mat, x, y, z, ry = 0, rep = 2, parent = world) => { const g = new THREE.PlaneGeometry(w, h); uvScale(g, w / rep, h / rep); const m = add(g, mat, x, y, z, parent, { cast: false }); m.rotation.y = ry; return m; };
const signPlane = (canvas, w, h, x, y, z, ry = 0, parent = world) => { const m = add(new THREE.PlaneGeometry(w, h), flatM(canvas), x, y, z, parent, { cast: false }); m.rotation.y = ry; return m; };
const tree = (x, z, h = 5) => { const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g); add(new THREE.CylinderGeometry(0.16, 0.24, h * 0.5, 7), M.trunk, 0, h * 0.25, 0, g); const c = add(new THREE.SphereGeometry(1, 12, 9), M.tree, 0, h * 0.62, 0, g); c.scale.set(h * 0.32, h * 0.3, h * 0.32); return g; };

// ===== STREET (x ~ 0): 1965 main street, storefronts face +z, sidewalk z -6..-1, road z -1..7 =====
add(new THREE.PlaneGeometry(2000, 2000), M.grass, 0, -0.02, 0, world, { cast: false }).rotation.x = -Math.PI / 2;
M.grass.map.repeat.set(400, 400);
plane(90, 6, M.asphalt, 0, 0.005, 3, 6);
plane(90, 5, M.sidewalk, 0, 0.02, -3.5, 1.6);
add(tbox(90, 0.15, 0.25, 1), M.sidewalk, 0, 0.075, -1.0, world);
const STORES = [[-26, 7, 7.5, M.brick, 'A'], [-18.6, 7.4, 6.2, M.plaster3, 'B'], [-11.2, 7, 8.6, M.brick2, 'A'], [-3.9, 7.2, 7.0, M.plaster, 'B'], [3.4, 7.2, 9.4, M.brick, 'A'], [10.8, 7.4, 6.6, M.plaster2, 'B'], [18.4, 7.6, 8.0, M.brick2, 'A'], [26, 7.4, 7.2, M.plaster3, 'B']];
for (const [x, w, h, mat, aw] of STORES) {
  const g = new THREE.Group(); g.position.set(x, 0, -9.5); world.add(g);
  add(tbox(w, h, 6, 2), mat, 0, h / 2, 0, g);
  add(tbox(w + 0.3, 0.35, 6.3, 1), M.cream, 0, h + 0.1, 0, g); // cornice
  add(box(w * 0.62, 1.9, 0.1), M.window, -w * 0.12, 1.45, 3.02, g, { cast: false }); // shop window
  add(box(1.0, 2.2, 0.1), M.door, w * 0.32, 1.1, 3.02, g, { cast: false });
  for (const s of [-1, 1]) add(box(1.0, 1.2, 0.1), M.window, s * w * 0.25, h - 1.8, 3.02, g, { cast: false });
  const awn = add(tbox(w * 0.8, 0.12, 1.6, 0.6), aw === 'A' ? M.awnA : M.awnB, -w * 0.05, 2.9, 3.75, g); awn.rotation.x = 0.32;
}
signPlane(P.sign([['DINER', 150, '#c8383b', 900], ['อาหาร · กาแฟ', 70, '#241726']], 1024, 400, '#f4ecd0'), 4.6, 1.8, 3.4, 4.6, -6.42);
// rooftop billboard "1965"
const bb = new THREE.Group(); bb.position.set(-3.9, 7.0, -9.0); world.add(bb);
for (const s of [-1, 1]) add(tbox(0.18, 3.0, 0.18, 1), M.woodDark, s * 2.6, 1.5, 0, bb);
add(tbox(6.0, 3.0, 0.15, 1), M.woodDark, 0, 3.4, -0.05, bb);
signPlane(P.sign([['อเมริกา', 120, '#f4ecd0'], ['1965', 230, '#ffd84a', 900]], 1024, 512, '#2f4f7a', '#f4ecd0'), 5.8, 2.8, 0, 3.4, 0.05, 0, bb);
// health-fair booth (doctor) at x -8
const booth = new THREE.Group(); booth.position.set(-8, 0, -3.2); world.add(booth);
add(tbox(2.4, 0.8, 0.9, 1), M.white, 0, 0.4, 0, booth);
add(tbox(2.5, 0.06, 1.0, 1), M.wood, 0, 0.83, 0, booth);
for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), M.woodDark, s * 1.2, 1.3, -0.5, booth);
signPlane(P.sign([['ตรวจหัวใจ ฟรี', 120, '#c8383b']], 1024, 256, '#f4ecd0'), 2.6, 0.65, 0, 2.45, -0.48, 0, booth);
const heartTable = new THREE.Vector3(-8, 0.86, -3.0);
// soapbox crate at x 4
const soap = add(tbox(1.0, 0.55, 0.8, 0.6), M.wood, 4.0, 0.275, -3.4, world);
signPlane(P.sign([['น้ำตาล', 120, '#b8282b']], 512, 200, '#efe4c4', null), 0.9, 0.35, 4.0, 0.3, -2.99);
// lamp posts, trees, parked cars
for (const x of [-22, -12, 0, 12, 22]) { add(new THREE.CylinderGeometry(0.07, 0.09, 4.2, 8), M.iron, x, 2.1, -1.4, world); add(new THREE.SphereGeometry(0.22, 10, 8), M.lamp, x, 4.3, -1.4, world); }
for (const x of [-16, 7, 16]) tree(x, -1.7, 4.6);
const car = (x, z, mat, ry = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; world.add(g);
  add(tbox(4.4, 0.7, 1.8, 1), mat, 0, 0.65, 0, g); const cab = add(tbox(2.4, 0.6, 1.6, 1), mat, -0.2, 1.3, 0, g);
  for (const s of [-1, 1]) { add(box(2.0, 0.42, 0.04), M.glass, -0.2, 1.32, s * 0.81, g, { cast: false }); }
  add(tbox(4.5, 0.14, 1.85, 1), M.chrome, 0, 0.32, 0, g);
  for (const [dx, dz] of [[-1.4, -0.85], [1.4, -0.85], [-1.4, 0.85], [1.4, 0.85]]) { const w = add(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14), M.tire, dx, 0.34, dz, g); w.rotation.x = Math.PI / 2; }
  return g; };
car(-14, 0.4, M.carA); car(11.5, 0.4, M.carB);
// hills + clouds far away
const rt = P.rng(44);
for (let i = 0; i < 14; i++) { const a = rt() * Math.PI * 2, d = 160 + rt() * 160; const h = add(new THREE.SphereGeometry(40 + rt() * 40, 20, 10), i % 2 ? M.hill : M.hillFar, Math.cos(a) * d, -12, Math.sin(a) * d - 60, world, { cast: false }); h.scale.y = 0.5 + rt() * 0.3; }
for (let i = 0; i < 18; i++) tree(-40 + rt() * 80, -16 - rt() * 30, 5 + rt() * 3);
const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 14; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = -Math.PI * (0.1 + 0.8 * r()), d = 650 + r() * 250; m.position.set(Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d); m.scale.setScalar(160 + r() * 140);
    m.userData.ndSkip = true; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }

// ===== OFFICE (x 100): three-walled stage, back wall z -4 =====
const OX = 100;
plane(12, 9, M.plank, OX, 0.01, 0.5, 1.4);
wall(12, 1.2, M.wainscot, OX, 0.6, -4, 0, 1.2); wall(12, 3.2, M.wallpaper, OX, 2.8, -4, 0, 1.0);
for (const s of [-1, 1]) { wall(9, 1.2, M.wainscot, OX + s * 6, 0.6, 0.5, -s * Math.PI / 2, 1.2); wall(9, 3.2, M.wallpaper, OX + s * 6, 2.8, 0.5, -s * Math.PI / 2, 1.0); }
add(tbox(12, 0.12, 0.08, 1), M.woodDark, OX, 1.22, -3.96, world); // chair rail
const winDay = flatM(P.cityWindow(false)), winDusk = flatM(P.cityWindow(true));
const officeWin = add(new THREE.PlaneGeometry(2.2, 1.8), winDay, OX + 2.6, 2.4, -3.97, world, { cast: false });
add(tbox(2.5, 0.14, 0.2, 1), M.woodDark, OX + 2.6, 1.45, -3.9, world); add(tbox(2.5, 0.14, 0.12, 1), M.woodDark, OX + 2.6, 3.35, -3.94, world);
for (const s of [-1, 1]) add(tbox(0.14, 2.0, 0.12, 1), M.woodDark, OX + 2.6 + s * 1.17, 2.4, -3.94, world);
const shelf = add(tbox(2.2, 3.0, 0.5, 3), M.shelves, OX - 3.6, 1.5, -3.7, world);
// framed sugar-cube portrait + calendar
add(tbox(1.0, 1.2, 0.06, 1), M.brass, OX - 0.6, 2.6, -3.96, world);
signPlane(P.sign([['น้ำตาล', 80, '#b8282b'], ['ทรายขาว', 60, '#241726']], 512, 600, '#f4ecd0', null), 0.85, 1.02, OX - 0.6, 2.6, -3.92);
const calTex = {}; const calMat = (y) => calTex[y] || (calTex[y] = flatM(P.calendar(y)));
const officeCal = add(new THREE.PlaneGeometry(0.62, 0.78), calMat(1965), OX + 0.8, 2.55, -3.95, world, { cast: false });
// desk
const desk = new THREE.Group(); desk.position.set(OX, 0, -1.5); world.add(desk);
add(tbox(2.8, 0.08, 1.2, 1), M.woodDark, 0, 0.82, 0, desk);
add(tbox(2.7, 0.74, 0.06, 1), M.wood, 0, 0.4, 0.55, desk);
for (const s of [-1, 1]) add(tbox(0.7, 0.78, 1.1, 1), M.wood, s * 1.0, 0.39, 0, desk);
const lampG = new THREE.Group(); lampG.position.set(-1.0, 0.86, -0.3); desk.add(lampG);
add(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 8), M.brass, 0, 0.22, 0, lampG); const shade = add(new THREE.CylinderGeometry(0.1, 0.24, 0.18, 14, 1, true), M.green, 0, 0.48, 0, lampG);
add(new THREE.CylinderGeometry(0.12, 0.14, 0.04, 14), M.brass, 0, 0.02, 0, lampG);
// journal lying on the desk (cover on top) + open sponsor page
const jTex = { a: flatM(P.journalCover(true, false)), b: flatM(P.journalCover(true, true)) };
const journal = new THREE.Group(); journal.position.set(0.35, 0.87, 0.1); desk.add(journal);
add(tbox(0.42, 0.04, 0.56, 1), M.cream, 0, 0, 0, journal);
const jCover = add(new THREE.PlaneGeometry(0.42, 0.56), jTex.a, 0, 0.021, 0, journal, { cast: false }); jCover.rotation.x = -Math.PI / 2;
const spCanvas = P.sponsorPage(0), spTex = P.tex(spCanvas); spTex.wrapS = spTex.wrapT = THREE.ClampToEdgeWrapping;
const sponsor = add(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ map: spTex }), -0.35, 0.865, 0.25, desk, { cast: false }); sponsor.rotation.x = -Math.PI / 2;
let spErase = -1;
const setErase = (e) => { e = Math.round(e * 20) / 20; if (e === spErase) return; spErase = e; const c = P.sponsorPage(e); spCanvas.getContext('2d').drawImage(c, 0, 0); spTex.needsUpdate = true; };
// rubber stamp
const stamp = new THREE.Group(); desk.add(stamp);
add(tbox(0.2, 0.05, 0.12, 1), M.red, 0, 0.025, 0, stamp); add(tbox(0.16, 0.05, 0.1, 1), M.wood, 0, 0.075, 0, stamp);
add(new THREE.CylinderGeometry(0.025, 0.03, 0.14, 10), M.wood, 0, 0.17, 0, stamp); add(new THREE.SphereGeometry(0.05, 12, 8), M.woodDark, 0, 0.26, 0, stamp);
// armchair + side table (twist) at right
const chairG = new THREE.Group(); chairG.position.set(OX + 1.9, 0, -1.05); chairG.rotation.y = -0.3; world.add(chairG);
add(tbox(1.1, 0.45, 0.95, 1), M.leather, 0, 0.32, 0, chairG); add(tbox(1.1, 1.0, 0.25, 1), M.leather, 0, 0.9, -0.42, chairG);
for (const s of [-1, 1]) add(tbox(0.22, 0.65, 0.95, 1), M.leather, s * 0.55, 0.42, 0, chairG);
for (const [dx, dz] of [[-0.45, -0.4], [0.45, -0.4], [-0.45, 0.4], [0.45, 0.4]]) add(new THREE.CylinderGeometry(0.04, 0.03, 0.12, 6), M.woodDark, dx, 0.06, dz, chairG);
add(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 16), M.woodDark, 0.95, 0.62, 0.3, chairG); add(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 8), M.woodDark, 0.95, 0.3, 0.3, chairG);
// lectern with the journal standing up (twist)
const lect = new THREE.Group(); lect.position.set(OX + 0.3, 0, 0.3); world.add(lect);
add(tbox(0.5, 1.1, 0.4, 1), M.wood, 0, 0.55, 0, lect); const lTop = add(tbox(0.7, 0.05, 0.5, 1), M.woodDark, 0, 1.18, 0.02, lect); lTop.rotation.x = 0.5;
const jStand = add(new THREE.PlaneGeometry(0.46, 0.62), jTex.b, 0, 1.47, 0.02, lect, { cast: false }); jStand.rotation.x = -0.25;
// three empty chairs (gone)
const emptyChairs = new THREE.Group(); world.add(emptyChairs);
for (let i = 0; i < 3; i++) { const g = new THREE.Group(); g.position.set(OX - 0.68 + i * 0.68, 0, i === 1 ? 0.05 : 0.45); g.rotation.y = (i - 1) * 0.18; emptyChairs.add(g);
  add(tbox(0.5, 0.05, 0.48, 1), M.wood, 0, 0.48, 0, g); add(tbox(0.5, 0.6, 0.05, 1), M.wood, 0, 0.8, -0.22, g);
  for (const [dx, dz] of [[-0.21, -0.2], [0.21, -0.2], [-0.21, 0.2], [0.21, 0.2]]) add(tbox(0.05, 0.48, 0.05, 1), M.woodDark, dx, 0.24, dz, g);
    add(new THREE.TorusGeometry(0.07, 0.012, 6, 16), M.iron, 0.12 * (i - 1), 0.51, 0.08, g).rotation.x = Math.PI / 2; } // glasses left on the seat

// ===== LINE-UP ROOM (x 200): height chart wall z -2.2 =====
const LX = 200;
plane(10, 8, M.tileDark, LX, 0.01, 1.5, 1.2);
wall(8, 4, M.chart, LX, 2.0, -2.2, 0, 8);
for (const s of [-1, 1]) wall(6, 4, M.tileDark, LX + s * 4, 2.0, 0.8, -s * Math.PI / 2, 1.2);
const pool = add(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: P.tex(P.radial('255,246,214', 0.55)), transparent: true, depthWrite: false }), LX, 0.02, -1.0, world, { cast: false });
pool.rotation.x = -Math.PI / 2; pool.userData.ndSkip = true;

// ===== FACTORY (x 300): conveyor along x at z -1, brick wall z -5 =====
const FX_ = 300;
plane(30, 14, M.concrete, FX_, 0.01, 0, 2);
wall(30, 8, M.brick, FX_, 4, -5, 0, 3);
for (let i = 0; i < 4; i++) { add(box(2.2, 2.6, 0.1), M.glass, FX_ - 9 + i * 6, 4.6, -4.95, world, { cast: false }); add(tbox(2.4, 0.15, 0.2, 1), M.iron, FX_ - 9 + i * 6, 3.25, -4.9, world); }
for (const y of [6.2, 6.7]) add(new THREE.CylinderGeometry(0.16, 0.16, 30, 10), M.steel, FX_, y, -4.6, world).rotation.z = Math.PI / 2;
const vat = add(new THREE.CylinderGeometry(1.4, 1.4, 4.2, 20), M.steel, FX_ + 7, 2.1, -3.4, world);
add(new THREE.CylinderGeometry(1.45, 1.45, 0.15, 20), M.iron, FX_ + 7, 3.0, -3.4, world);
const conv = new THREE.Group(); conv.position.set(FX_, 0, -1); world.add(conv);
add(tbox(22, 0.18, 1.3, 1), M.iron, 0, 0.8, 0, conv);
const beltTex = P.tex(P.belt(60), 22 / 1.2, 1); const beltMat = toon({ map: beltTex });
const beltTop = add(new THREE.PlaneGeometry(22, 1.1), beltMat, 0, 0.9, 0, conv, { cast: false }); beltTop.rotation.x = -Math.PI / 2;
for (let i = -5; i <= 5; i++) add(tbox(0.12, 0.8, 1.2, 1), M.iron, i * 2, 0.4, 0, conv);
const boxLab = flatM(P.boxLabel()), boxes = [];
for (let i = 0; i < 9; i++) { const g = new THREE.Group(); conv.add(g); add(tbox(0.5, 0.42, 0.42, 1), M.white, 0, 0.21, 0, g); add(new THREE.PlaneGeometry(0.46, 0.38), boxLab, 0, 0.21, 0.215, g, { cast: false }); boxes.push(g); }
// sugar sack hanging above the belt, pivot at the hook
const sackG = new THREE.Group(); sackG.position.set(FX_ + 1.2, 3.3, -1); world.add(sackG);
add(new THREE.CylinderGeometry(0.02, 0.02, 3, 6), M.iron, 0, 1.6, 0, sackG);
const sackBody = new THREE.Group(); sackBody.position.set(0, 0, 0); sackG.add(sackBody);
const sb = add(new THREE.SphereGeometry(0.62, 16, 12), toon({ map: P.tex(P.sackLabel()) }), 0, -0.55, 0, sackBody); sb.scale.set(1, 1.25, 0.8); sb.rotation.y = -Math.PI / 2;
add(new THREE.CylinderGeometry(0.12, 0.18, 0.3, 10), toon({ color: '#c9b48a' }), 0, 0.15, 0, sackBody);

// ===== ARCHIVE (x 400): shelf aisle along -z =====
const AX = 400;
plane(8, 14, M.plankDark, AX, 0.01, -1, 1.4);
wall(8, 4.4, M.brick2, AX, 2.2, -6, 0, 2.5);
for (const s of [-1, 1]) for (let k = 0; k < 3; k++) add(tbox(0.6, 3.6, 3.0, 3), M.shelves, AX + s * 2.6, 1.8, -4.4 + k * 3.2, world);
const archCal = add(new THREE.PlaneGeometry(0.62, 0.78), calMat(1967), AX + 1.1, 2.6, -5.97, world, { cast: false });
const aTable = add(tbox(1.6, 0.06, 0.9, 1), M.wood, AX, 0.82, -2.6, world);
for (const [dx, dz] of [[-0.7, -0.38], [0.7, -0.38], [-0.7, 0.38], [0.7, 0.38]]) add(tbox(0.06, 0.82, 0.06, 1), M.woodDark, AX + dx, 0.41, -2.6 + dz, world);
const aBox = new THREE.Group(); aBox.position.set(AX - 0.1, 0.85, -2.6); world.add(aBox);
add(tbox(0.6, 0.38, 0.42, 1), M.card, 0, 0.19, 0, aBox);
signPlane(P.sign([['เอกสาร 1965', 60, '#241726']], 512, 160, '#f2ead6', null), 0.4, 0.12, 0, 0.2, 0.215, 0, aBox);
const lid = new THREE.Group(); lid.position.set(0, 0.38, -0.21); aBox.add(lid);
add(tbox(0.62, 0.05, 0.44, 1), M.cardDark, 0, 0.025, 0.21, lid);
const lampA = add(new THREE.SphereGeometry(0.2, 12, 10), M.lamp, AX + 0.4, 3.4, -2.4, world);
add(new THREE.CylinderGeometry(0.01, 0.01, 1.4, 4), M.iron, AX + 0.4, 4.2, -2.4, world);

// ---------- cards ----------
const CW = 1200, CH = 2000, CM = 2.25; // canvas px, card height in metres (design 600x1000 -> 2.25 m)
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.6));
class Card {
  constructor(scale = 1) {
    [this.c, this.g] = (() => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return [c, c.getContext('2d')]; })();
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    const p = new T.Pen(g); fn(p); this.t.needsUpdate = true;
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- render targets & post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, fogCol: { value: new THREE.Color() },
  sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;            // character cards: never outlined by the world ink
      if (card) ds = 1e4;                        // sky
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));                           // depth jump, near side only
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9); // crease
    }
    return e * (1. - smoothstep(140., 520., d)*.8);
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
    if (flash < -0.5) c = vec3(e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){
    float c0 = coc(vUv);
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }` }));
// final copy with sRGB handled by the renderer output (we render to screen with linear->sRGB in the shader chunk)
dofScene.children[0].material.toneMapped = false;

// ---------- per-frame state ----------
const tmpV = new THREE.Vector3();
function applyLight(L, f) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
}
function placeSun(L, focus) {
  // sun direction from azimuth/elevation in world space
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}

function worldState(S, f) {
  jCover.material = S.stamped ? jTex.b : jTex.a;
  setErase(S.erase || 0);
  stamp.visible = S.stamp !== null && S.stamp !== undefined;
  if (stamp.visible) stamp.position.set(0.35, 0.87 + S.stamp * 0.42, 0.1 + S.stamp * 0.12);
  officeCal.material = calMat(S.officeYear || 1965);
  archCal.material = calMat(S.archYear || 1967);
  officeWin.material = S.dusk ? winDusk : winDay;
  emptyChairs.visible = !!S.chairs;
  lect.visible = !!S.lectern; chairG.visible = !!S.armchair;
  beltTex.offset.x = -(S.belt || 0) / 1.2;
  boxes.forEach((b, i) => { const x = (((S.belt || 0) + i * 2.4) % 21.6) - 10.8; b.position.set(x, 0.9, 0); });
  sackG.rotation.z = S.sackTip || 0; sackG.rotation.x = 0.03 * Math.sin(f * 0.07);
  lid.rotation.x = -(S.lid || 0) * 1.9;
}

function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.color.set(a.tint || '#ffffff'); c.mat.opacity = a.alpha ?? 1;
    c.mesh.castShadow = a.shadow !== false;
    c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false && a.y < (a.ground ?? DECK) + 0.5) { c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? DECK) + 0.02, a.z); c.blob.scale.set(0.95 * s, 0.6 * s, 1); }
  });
}


const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip) { o.userData.vis0 = o.visible; o.visible = false; return; }
      if (o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L, f);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const W_ = worldAt(f); worldState(W_, f);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera);
  sky.position.copy(camera.position);
  for (const c of clouds) c.quaternion.copy(camera.quaternion);
  // pass A: colour
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  // pass B: normal + depth
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  if (window.DEBUG_ND) { const dm = new THREE.MeshBasicMaterial({ map: rtNd.texture }); const ds = fs(dm); renderer.setRenderTarget(null); renderer.render(ds, fsCam); return true; }
  // ink + grade
  const D = dofAt(f);
  inkU.px.value = 2.5; inkU.flash.value = window.DEBUG_E ? -1 : (C.flash || 0); inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  // lens
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;
