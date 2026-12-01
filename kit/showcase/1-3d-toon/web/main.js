// Style showcase, 3D toon. The engine sections are kit/engine/main.js (toon materials, ink contract, cards, post);
// the world is a grassy knoll with a pot that becomes a fruit tree. Captions are drawn on the 2D canvas #c over the GL frame.
import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { TOTAL, shotAt, camAt, dofAt, lightFor, actorsAt, worldAt, fxAt, CUE, STYLE_TH, CAP_TH, TREE, HERO } from './story.js';

const W = 1080, H = 1920;
const glc = document.getElementById('gl'), out = document.getElementById('c'), og = out.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 1500);
const rx = (a) => a * Math.PI / 180;

// ---------- materials ----------
const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const M = {
  grass: texM(P.grass(6), 24, 24), dirt: texM(P.dirt(7), 1, 1), soil: toon({ color: '#6b4630' }),
  pot: toon({ color: '#c8673e' }), potRim: toon({ color: '#d97b4e' }),
  trunk: toon({ color: '#7a5034' }), leaf: toon({ color: '#4f9a3e' }), leafL: toon({ color: '#6cb84a' }), leafD: toon({ color: '#3f7f35' }),
  red: toon({ color: '#d93a2f' }), yellow: toon({ color: '#f2c03a' }), stem: toon({ color: '#5b8a2e' }), seed: toon({ color: '#6a4026' }),
  cloud: toon({ color: '#c3cddb' }), hill: toon({ color: '#7aa64c' }), hillFar: toon({ color: '#8fb46a' }), pine: toon({ color: '#4f7f3a' }),
  fence: toon({ color: '#e9dcc0' }), house: texM(P.plaster(8), 1, 1), roof: texM(P.roof(9), 2, 2), door: toon({ color: '#5a3a24' }), window: toon({ color: '#2b2430' }),
  flowerA: toon({ color: '#f28cb0' }), flowerB: toon({ color: '#ffffff' }), flowerC: toon({ color: '#f6d64a' }),
};
// ---------- ink / normal-depth contract ----------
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
// ---------- helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m; };
const sph = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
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
const world = new THREE.Group(); scene.add(world);
const ground = add(new THREE.CircleGeometry(120, 64), M.grass, 0, 0, 0, world, { cast: false }); ground.rotation.x = -Math.PI / 2;
// rolling hills, a far ring of pines, a cottage, a fence, flowers
const rh = P.rng(21);
for (let i = 0; i < 12; i++) { const a = -Math.PI * 0.95 + rh() * Math.PI * 0.9, d = 30 + rh() * 40; const h = add(sph(10 + rh() * 10, 24, 12), i % 2 ? M.hill : M.hillFar, Math.cos(a) * d, -3, Math.sin(a) * d, world, { cast: false }); h.scale.set(1.6, 0.55 + rh() * 0.3, 1); }
const pine = (x, z, h) => { const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g); add(new THREE.CylinderGeometry(0.12, 0.18, h * 0.4, 6), M.trunk, 0, h * 0.2, 0, g); add(new THREE.ConeGeometry(h * 0.22, h * 0.8, 8), M.pine, 0, h * 0.62, 0, g); return g; };
for (let i = 0; i < 22; i++) { const x = -14 + rh() * 28, z = -9 - rh() * 10; if (Math.abs(x - TREE[0]) < 2.5 && z > -11) continue; pine(x, z, 2.5 + rh() * 2.5); }
{ const g = new THREE.Group(); g.position.set(-4.2, 0, -7); g.rotation.y = 0.5; world.add(g);
  add(new THREE.BoxGeometry(2.6, 1.9, 2.2), M.house, 0, 0.95, 0, g); const rf = add(new THREE.ConeGeometry(2.2, 1.2, 4), M.roof, 0, 2.5, 0, g); rf.rotation.y = Math.PI / 4; rf.scale.set(1.2, 1, 1);
  add(new THREE.BoxGeometry(0.6, 1.1, 0.06), M.door, 0.4, 0.55, 1.12, g, { cast: false }); add(new THREE.BoxGeometry(0.5, 0.45, 0.06), M.window, -0.6, 1.2, 1.12, g, { cast: false }); }
for (let i = 0; i < 9; i++) { const x = -5 + i * 1.2; add(new THREE.BoxGeometry(0.1, 0.7, 0.1), M.fence, x, 0.35, -3.8, world); }
for (const y of [0.25, 0.55]) add(new THREE.BoxGeometry(9.8, 0.08, 0.06), M.fence, -0.2, y, -3.82, world);
const flowers = [];
{ const r = P.rng(5); for (let i = 0; i < 26; i++) { const x = -3.5 + r() * 7, z = -2.8 + r() * 4.8; if (Math.hypot(x - TREE[0], z - TREE[2]) < 0.9 || Math.hypot(x - HERO[0], z - HERO[2]) < 0.6) continue;
  const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g); add(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 4), M.stem, 0, 0.11, 0, g, { cast: false });
  add(sph(0.045, 8, 6), [M.flowerA, M.flowerB, M.flowerC][i % 3], 0, 0.23, 0, g, { cast: false }); g.userData.ph = r() * 6; flowers.push(g); } }
// the pot with soil, the mound, the seed
const potG = new THREE.Group(); potG.position.set(TREE[0], 0, TREE[2]); world.add(potG);
add(new THREE.CylinderGeometry(0.42, 0.32, 0.5, 24), M.pot, 0, 0.25, 0, potG); add(new THREE.CylinderGeometry(0.47, 0.47, 0.1, 24), M.potRim, 0, 0.5, 0, potG);
add(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 24), M.soil, 0, 0.5, 0, potG);
const mound = add(sph(0.22, 16, 8), M.soil, 0, 0.5, 0, potG); mound.scale.set(1, 0.4, 1);
const seed = add(sph(0.06, 10, 8), M.seed); seed.scale.set(1, 0.75, 1);
// the sprout
const sprout = new THREE.Group(); potG.add(sprout); sprout.position.y = 0.52;
const sStem = add(new THREE.CylinderGeometry(0.02, 0.03, 1, 6), M.stem, 0, 0.5, 0, sprout);
const sLeaves = [-1, 1].map((d) => { const l = add(sph(0.12, 12, 8), M.leafL, 0, 0, 0, sprout); l.userData.d = d; return l; });
// the tree: a tapered trunk, two branches, a crown of toon spheres, fruit
const tree = new THREE.Group(); potG.add(tree); tree.position.y = 0.52;
const trunk = add(new THREE.CylinderGeometry(0.12, 0.2, 1, 10), M.trunk, 0, 0.5, 0, tree);
const branches = [[-1, 0.7], [1, 0.62]].map(([d, h]) => { const b = add(new THREE.CylinderGeometry(0.05, 0.08, 0.9, 8), M.trunk, 0, 0, 0, tree); b.userData = { d, h }; return b; });
const CROWN = [[0, 2.85, 0, 1.15, M.leaf], [-0.75, 2.55, 0.2, 0.75, M.leafD], [0.8, 2.6, 0.1, 0.78, M.leafL], [0.1, 3.4, -0.1, 0.8, M.leafL], [-0.1, 2.5, 0.6, 0.7, M.leaf]];
const crown = CROWN.map(([x, y, z, r, m]) => { const c = add(sph(r, 24, 16), m, x, y, z, tree); c.userData.base = [x, y, z, r]; return c; });
const FRUIT = [[-0.7, 2.4, 0.75], [0.55, 2.3, 0.85], [0.05, 3.05, 0.9], [1.25, 2.75, 0.4], [-1.2, 2.75, 0.45], [0.35, 3.7, 0.5], [-0.45, 3.55, 0.5], [0.95, 3.25, 0.55]];
for (const p of FRUIT) { const dy = p[1] - 2.85; p[2] = Math.sqrt(Math.max(0.05, 1.45 * 1.45 - p[0] * p[0] - dy * dy)) + 0.08; }
const fruit = FRUIT.map((p, i) => { const g = new THREE.Group(); g.position.set(...p); tree.add(g); add(sph(0.16, 14, 10), i % 3 === 2 ? M.yellow : M.red, 0, 0, 0, g); add(sph(0.06, 8, 6), M.leafD, 0.06, 0.15, 0, g).scale.set(1.4, 0.5, 0.8); return g; });
// the rain cloud
const cloudG = new THREE.Group(); scene.add(cloudG);
[[0, 0, 0, 0.75], [-0.75, -0.15, 0.1, 0.55], [0.75, -0.12, 0, 0.58], [0.3, 0.35, -0.1, 0.5], [-0.35, 0.3, 0.1, 0.48]].forEach(([x, y, z, r]) => add(sph(r, 18, 12), M.cloud, x, y, z, cloudG, { cast: false }));
// far clouds: painted billboards (no fog, no ink)
const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 10; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = -Math.PI * 0.85 + r() * Math.PI * 0.7, d = 500 + r() * 200; m.position.set(Math.cos(a) * d, 90 + r() * 140, Math.sin(a) * d); m.scale.setScalar(120 + r() * 100);
    m.userData.ndSkip = true; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }

// ---------- cards ----------
const CW = 1200, CH = 2000, CM = 2.25;
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.6));
class Card {
  constructor() {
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
    fn(new T.Pen(g)); this.t.needsUpdate = true;
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- render targets & post (ink + grade + lens), as kit/engine/main.js ----------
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
      if (card && ds > 0.) continue;
      if (card) ds = 1e4;
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9);
    }
    return e * (1. - smoothstep(140., 520., d)*.8);
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb; float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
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
dofScene.children[0].material.toneMapped = false;

// ---------- per-frame state ----------
const tmpV = new THREE.Vector3();
function applyLight(L) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
}
function placeSun(L, focus) {
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV); sun.position.copy(focus).addScaledVector(tmpV, 60); sun.target.position.copy(focus);
  const ext = L.shadowExt || 10, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 150; sc.updateProjectionMatrix();
}
const vis = (o, k, eps = 0.003) => { o.visible = k > eps; return o.visible; };
function worldState(S, f) {
  const s = S.t;
  for (const g of flowers) g.rotation.z = Math.sin(s * 2.2 + g.userData.ph) * 0.12;
  if (vis(seed, S.seed ? 1 : 0)) { seed.position.set(...S.seed); seed.rotation.z = s * 9; }
  if (vis(mound, S.mound * (1 - Math.min(1, S.grow * 3)))) mound.scale.set(S.mound, 0.4 * S.mound, S.mound);
  // sprout until the tree takes over
  const sp = S.grow > 0.05 ? 0 : S.sprout;
  if (vis(sprout, sp)) {
    sStem.scale.set(1, 0.45 * sp, 1); sStem.position.y = 0.225 * sp;
    for (const l of sLeaves) { const d = l.userData.d, a = 0.35 + 0.8 * S.leaves; l.position.set(d * (0.06 + 0.1 * S.leaves), 0.45 * sp + 0.02, 0); l.scale.set(0.6 + 0.6 * S.leaves, 0.25, 0.45 + 0.3 * S.leaves); l.rotation.z = -d * a; }
  }
  const g = Math.max(0, S.grow);
  if (vis(tree, g)) {
    const th = 2.3 * g; trunk.scale.set(Math.min(1, g + 0.2), th, Math.min(1, g + 0.2)); trunk.position.y = th / 2;
    for (const b of branches) { const { d, h } = b.userData; b.position.set(d * 0.32 * g, (2.3 * h + 0.3) * g, 0); b.rotation.z = -d * 0.9; b.scale.set(g, g, g); }
    crown.forEach((c, i) => { const [x, y, z, r] = c.userData.base, k = Math.max(0, S.crown[i]); c.visible = k > 0.01; c.position.set(x * g, y * g, z * g); c.scale.setScalar(Math.max(0.001, k)); });
    fruit.forEach((fr, i) => { const k = S.fruit[i]; fr.visible = k > 0.01; fr.scale.setScalar(Math.max(0.001, k)); fr.position.set(FRUIT[i][0] * g, FRUIT[i][1] * g, FRUIT[i][2] * g); });
  }
  // the cloud slides in over the pot, bobs, slides off
  if (vis(cloudG, S.cloud, 0.01)) { cloudG.position.set(TREE[0] + (1 - S.cloud) * 5, 1.95 + Math.sin(s * 2) * 0.04, TREE[2] - 0.1); cloudG.scale.setScalar(0.5); }
}
function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i); c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.color.set(a.tint || '#ffffff'); c.mat.opacity = a.alpha ?? 1; c.mesh.castShadow = a.shadow !== false; c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false) { c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? 0) + 0.02, a.z); c.blob.scale.set(0.95 * s, 0.6 * s, 1); }
  });
}
const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) { o.userData.mat0 = o.material; if (o.userData.ndSkip || o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; } o.material = o.userData.nd || ndMat; }
    else { o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; } }
  });
};

// ---------- captions on the 2D canvas: toon cards (white, thick ink, a drop shadow), Thai bold ----------
const FONT = '"Kanit", sans-serif';
function toonCard(str, x, y, size, k, o = {}) {
  if (k <= 0.01) return;
  og.save(); og.font = `700 ${size}px ${FONT}`; const w = og.measureText(str).width + size * 1.0, h = size * 1.55;
  og.translate(x, y); og.rotate(o.rot ?? -0.03); og.scale(k, k);
  const rr = (dx, dy) => { og.beginPath(); og.roundRect(-w / 2 + dx, -h / 2 + dy, w, h, h * 0.32); };
  rr(8, 10); og.fillStyle = 'rgba(36,23,38,0.35)'; og.fill();
  rr(0, 0); og.fillStyle = o.fill ?? '#fffaf0'; og.fill(); og.lineWidth = size * 0.09; og.strokeStyle = '#241726'; og.stroke();
  og.fillStyle = o.color ?? '#241726'; og.textAlign = 'center'; og.textBaseline = 'middle'; og.fillText(str, 0, size * 0.06);
  og.restore();
}
const back = (u) => { u = Math.max(0, Math.min(1, u)) - 1; return u * u * (2.7 * u + 1.7) + 1; };

window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const W_ = worldAt(f); worldState(W_, f);
  placeSun(L, new THREE.Vector3(0, 0, 0));
  drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera);
  sky.position.copy(camera.position);
  for (const c of clouds) c.quaternion.copy(camera.quaternion);
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  const D = dofAt(f);
  inkU.px.value = 2.5; inkU.flash.value = f >= Math.round(CUE.grow * 30) && f < Math.round(CUE.grow * 30) + 5 ? 0.5 * (1 - (f - Math.round(CUE.grow * 30)) / 5) : 0; inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  // composite + captions
  og.setTransform(1, 0, 0, 1, 0, 0); og.drawImage(glc, 0, 0);
  const s = f / 30;
  og.save(); og.font = `700 58px ${FONT}`; const tw = og.measureText(STYLE_TH).width; og.restore();
  toonCard(STYLE_TH, 70 + (tw + 58) / 2, 330, 58, back((s - 0.15) / 0.35));
  if (s >= CUE.cap && s < CUE.title) toonCard(CAP_TH, 590, 1440, 62, back((s - CUE.cap) / 0.35), { rot: 0.02 });
  if (s >= CUE.title) toonCard(STYLE_TH, 600, 1430, 96, back((s - CUE.title) / 0.35), { fill: '#ffd84a' });
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;
