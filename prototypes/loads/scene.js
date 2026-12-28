import { calm, $, $$, clamp, lerp, ease, smooth } from '../../../_kit/common.js';
import { THREE, studio, lacquer, metal } from '../../../_kit/studio.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import FONT from './letters.json';
import FLAT from './flat.json';
import { readyCut } from './letters.js';

/** Lets the page draw and answer before the next piece of work. */
const turn = () => new Promise((go) => setTimeout(go));

/** Builds the scene one piece at a time and lets the letters in. What comes further down is got ready after that. */
async function start() {
const cut = readyCut(THREE); smooth(); await turn();

const small = () => innerWidth <= 760, S = studio($('#stage'), { fov: 22, z: 26, exposure: 1.02, env: .8, later: true, flat: { sheet: 'flat.webp', at: FLAT, draw: (pen) => paintFlat(pen) } }), VIEW = 2 * Math.tan(11 * Math.PI / 180) * 26;
const key = new THREE.DirectionalLight(0xffffff, 1.9); key.position.set(-5, 9, 10); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 7; key.shadow.bias = -.0006; key.shadow.normalBias = .06; Object.assign(key.shadow.camera, { left: -10, right: 10, top: 7, bottom: -7, near: 1, far: 34 }); S.scene.add(key);
const lit = S.airSoon(); await turn();

/* Cloth: patterns printed on a canvas, and a knit you can almost feel. */
const RED = '#ff5136', INK = '#15157a', SUN = '#ffd644', PINK = '#ffb3d2', WHITE = '#fdfcf8', BLUE = '#2f5bff';
const print = (draw) => { const c = document.createElement('canvas'); c.width = c.height = 256; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const plain = (a) => print((g) => { g.fillStyle = a; g.fillRect(0, 0, 256, 256); });
const stripes = (a, b, n = 2) => print((g) => { g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; const h = 256 / n; for (let i = 0; i < n; i++) g.fillRect(0, i * h, 256, h * .46); });
const check = (a, b) => print((g) => { g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; g.globalAlpha = .55; g.fillRect(0, 0, 128, 256); g.fillRect(0, 0, 256, 128); });
const dots = (a, b) => print((g) => { g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; for (const [x, y] of [[64, 64], [192, 192]]) { g.beginPath(); g.arc(x, y, 36, 0, 7); g.fill(); } });
const knit = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#777'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.strokeStyle = '#e8e8e8'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x * 16 + 2, y * 16 + 2); g.lineTo(x * 16 + 8, y * 16 + 12); g.lineTo(x * 16 + 14, y * 16 + 2); g.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); return t; })();
const LOOKS = [stripes(WHITE, RED), plain(RED), check(WHITE, BLUE), dots(INK, WHITE), stripes(PINK, INK, 3), plain(WHITE), plain(BLUE), dots(WHITE, RED), check(SUN, RED), stripes(WHITE, INK), plain(PINK), dots(RED, PINK)];

/* A letter is a stuffed shape. It can wave, and it can fold in half. They come ready cut (letters.bin); without that file they are cut here. */
const loader = new SVGLoader(), stuffed = {};
function letter(c) {
  if (stuffed[c]) return stuffed[c];
  const shapes = loader.parse(`<svg><path d="${FONT.g[c].d}"/></svg>`).paths.flatMap((p) => SVGLoader.createShapes(p)), D = .7, T = .62;
  let g = new THREE.ExtrudeGeometry(shapes, { depth: D, bevelEnabled: true, bevelThickness: T, bevelSize: .5, bevelOffset: -.5, bevelSegments: 7, curveSegments: 14 });
  g.scale(.1, -.1, .1); { const i = g.attributes.position.array; for (let k = 0; k < i.length; k += 9) for (let j = 0; j < 3; j++) [i[k + j], i[k + 3 + j]] = [i[k + 3 + j], i[k + j]]; }
  g.computeBoundingBox(); const b = g.boundingBox, w = b.max.x - b.min.x, h = b.max.y - b.min.y, left = b.min.x; g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -(b.min.z + b.max.z) / 2);
  g = new TessellateModifier(.085, 6).modify(g); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g, 1e-4);
  // The further from the seam, the fuller.
  const rim = []; for (const s of shapes) { const e = s.extractPoints(24); for (const ring of [e.shape, ...e.holes]) ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; for (let k = 0; k < 4; k++) rim.push(lerp(p.x, q.x, k / 4) * .1 - (b.min.x + b.max.x) / 2, -lerp(p.y, q.y, k / 4) * .1 - (b.min.y + b.max.y) / 2); }); }
  const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let d = 9; for (let k = 0; k < rim.length; k += 2) { const u = rim[k] - x, v = rim[k + 1] - y; d = Math.min(d, u * u + v * v); } d = Math.sqrt(d); const full = Math.sqrt(clamp(d / .13)); p.setZ(i, z * (1 + .5 * full)); uv[i * 2] = x * 2.4; uv[i * 2 + 1] = y * 2.4; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals(); return stuffed[c] = { g, w, h, left, adv: FONT.g[c].w / 10 };
}
const time = { value: 0 }, ready = await cut;
for (const c of new Set('TAKEALOADOFF')) { if (ready?.[c]) stuffed[c] = { ...ready[c](), adv: FONT.g[c].w / 10 }; else letter(c); await turn(); }
function cloth(map) {
  const u = { uFold: { value: 0 }, uWave: { value: 0 }, uTime: time, uSeed: { value: Math.random() * 9 } };
  const m = new THREE.MeshPhysicalMaterial({ map, bumpMap: knit, bumpScale: 1.1, roughness: .82, sheen: .55, sheenRoughness: .5, sheenColor: new THREE.Color(0xffffff) }); m.userData.u = u;
  const change = (s) => { Object.assign(s.uniforms, u); const head = `uniform float uFold,uWave,uTime,uSeed; float bendAt(float y){ return uFold*3.14159*smoothstep(-.05,.05,y); }\n`;
    s.vertexShader = head + s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n{ float a=bendAt(position.y),c=cos(a),k=sin(a); objectNormal=vec3(objectNormal.x,objectNormal.y*c-objectNormal.z*k,objectNormal.y*k+objectNormal.z*c); }`)
      .replace('#include <begin_vertex>', `vec3 transformed=position; { float a=bendAt(position.y),c=cos(a),k=sin(a),h=.15; float y=transformed.y,z=transformed.z-h; transformed.y=y*c-z*k; transformed.z=y*k+z*c+h; transformed.z+=sin(position.x*4.2+position.y*2.+uTime*3.1+uSeed)*uWave; transformed.x+=sin(position.y*4.+uTime*2.6+uSeed)*uWave*.55; }`); };
  m.onBeforeCompile = change; const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); depth.onBeforeCompile = change; m.userData.depth = depth;
  return m;
}
const WORDS = 'TAKEALOADOFF', items = [...WORDS].map((c, i) => { const s = letter(c), mesh = new THREE.Mesh(s.g, cloth(LOOKS[i])); mesh.castShadow = mesh.receiveShadow = true; mesh.customDepthMaterial = mesh.material.userData.depth; delete mesh.material.userData.depth; const hang = new THREE.Group(); hang.add(mesh); S.scene.add(hang); return { c, i, ...s, mesh, hang, u: mesh.material.userData.u, r: (i * 7.31 % 1) * 2 - 1 }; });

await turn();
/* The drum. */
const drum = new THREE.Group(), turning = new THREE.Group(); S.scene.add(drum); drum.add(turning);
{ const holes = print((g) => { g.fillStyle = '#a9b4d6'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#4a5590'; for (const [x, y] of [[64, 64], [192, 192]]) { g.beginPath(); g.arc(x, y, 30, 0, 7); g.fill(); } }); holes.repeat.set(16, 16);
  const back = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.MeshPhysicalMaterial({ map: holes, metalness: .55, roughness: .42 })); back.position.z = -1.0; back.receiveShadow = true; turning.add(back);
  const wallMap = holes.clone(); wallMap.repeat.set(26, 5); const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.2, 96, 1, true), new THREE.MeshPhysicalMaterial({ map: wallMap, metalness: .55, roughness: .4, side: THREE.BackSide })); wall.rotation.x = Math.PI / 2; wall.position.z = -.4; turning.add(wall);
  for (let k = 0; k < 3; k++) { const fin = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .8, 8, 24), metal(0xe8ecfb, { roughness: .3 })); fin.rotation.x = Math.PI / 2; fin.position.set(Math.cos(k * 2.094) * .95, Math.sin(k * 2.094) * .95, -.45); turning.add(fin); }
  const rubber = new THREE.Mesh(new THREE.TorusGeometry(1.0, .075, 32, 160), new THREE.MeshPhysicalMaterial({ color: 0x20235e, roughness: .55, clearcoat: .3 })); rubber.position.z = .16; const rim = new THREE.Mesh(new THREE.TorusGeometry(1.13, .115, 40, 200), lacquer(0xffffff, { roughness: .18 })); rim.position.z = .2; drum.add(rubber, rim);
  const latch = new THREE.Mesh(new RoundedBoxGeometry(.13, .4, .16, 6, .06), lacquer(0xff5136)); latch.position.set(1.15, 0, .32); drum.add(latch); drum.traverse((m) => { if (m.isMesh && m !== back && m !== wall) m.castShadow = true; }); }
await turn();
/* Suds. */
const suds = Array.from({ length: 26 }, (_, i) => { const m = new THREE.Mesh(suds0(), sudsM()); m.userData = { a: i * 2.4, s: .05 + (i * 37 % 10) / 10 * .11, v: .05 + (i * 13 % 7) / 7 * .07, x: ((i * 61) % 100) / 100 * 2 - 1 }; S.scene.add(m); return m; });
function suds0() { return suds0.g ||= new THREE.SphereGeometry(1, 40, 28); } function sudsM() { return suds0.m ||= new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .3, roughness: .05, clearcoat: 1, iridescence: .7, iridescenceIOR: 1.3, depthWrite: false }); }
await turn();
/* Two lines and the pegs. */
const ropes = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshPhysicalMaterial({ color: 0x15157a, roughness: .7 })); S.scene.add(m); return m; });
const pegs = items.map((it, i) => { const g = new THREE.Group(), mat = lacquer([0xff5136, 0x2f5bff, 0xffffff][i % 3], { roughness: .3 }); [-1, 1].forEach((d) => { const m = new THREE.Mesh(new RoundedBoxGeometry(.05, .24, .07, 4, .02), mat); m.position.set(d * .028, 0, .06); m.rotation.z = d * -.05; g.add(m); }); const spring = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .13, 12), metal(0xd5daf0)); spring.rotation.z = Math.PI / 2; spring.position.set(0, .02, .1); g.add(spring); S.scene.add(g); return g; });

/* Where every letter is in a set of lines. Sizes in pixels: em is the type size. */
const set = (lines, em, gap, align, top, box) => { const out = []; lines.forEach((word, l) => { let w = 0; const at = [...word].map((c) => { if (c === ' ') { w += .34; return null; } const f = letter(c); const x = w + f.left + f.w / 2 + .0; w += f.adv * .985; return x; }); const free = box[1] - w * em, x0 = box[0] + free * align[l]; [...word].forEach((c, k) => { if (at[k] !== null) out.push({ x: x0 + at[k] * em, y: top + l * gap * em + FONT.cap / 20 * em, em, l }); }); }); return out; };
let L = {}, was = '';
function layout() {
  const vw = innerWidth, vh = $('.pin').offsetHeight, n = small(), pad = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pad')) || (n ? 18 : vw * .024), p = n ? 18 : clamp(vw * .024, 18, 48), W = [p, vw - 2 * p]; void pad;
  const width = (s) => [...s].reduce((a, c) => a + (c === ' ' ? .34 : letter(c).adv * .985), 0), fit = (lines, tall, gap) => Math.min(W[1] / Math.max(...lines.map(width)), tall / ((lines.length - 1) * gap + FONT.cap / 10));
  const h1 = n ? ['TAKE', 'A', 'LOAD', 'OFF'] : ['TAKE A', 'LOAD', 'OFF'], e1 = fit(h1, vh * (n ? .62 : .76), .84), g1 = n ? 1.02 : .84;
  L.hero = set(h1, e1, g1, n ? [0, .5, 1, 0] : [0, 1, 0], n ? vh * .17 : vh * .125, W);
  const h2 = n ? ['TAKE', 'A LOAD', 'OFF'] : ['TAKE A', 'LOAD OFF'], g2 = n ? 1.45 : 1.36, e2 = fit(h2, vh * (n ? .6 : .6), g2); L.dry = set(h2, e2, g2, h2.map(() => .5), vh * (n ? .16 : .17), W); L.dryLines = h2.length; L.dryTop = h2.map((_, l) => vh * (n ? .16 : .17) + l * g2 * e2);
  const h3 = ['LOAD', 'OFF'], e3 = fit(n ? h3 : ['LOAD OFF'], vh * .5, .9), E = set(n ? h3 : ['LOAD OFF'], e3, .9, [0, 1], n ? 110 : vh * .16, W), pile = n ? Math.min(vw * .34, 170) : vh * .3; L.pile = pile; L.end = [...[0, 1, 2, 3, 4].map((k) => ({ pile: k, x: vw * (n ? .68 : .74), y: vh * (n ? .66 : .8), em: pile * .82 })), ...E.map((e) => e)];
  L.fold = items.map((_, i) => ({ pile: i >> 1, x: vw * .5 + (i % 2 ? 1 : -1) * pile * .62, y: vh * (n ? .56 : .66), em: pile })); L.drum = n ? vw * .4 : vh * .34; L.vh = vh; was = innerWidth + 'x' + innerHeight;
}
const V = new THREE.Vector3(), mouse = { x: 0, y: 0, px: -999, py: -999 }; addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; mouse.px = e.clientX; mouse.py = e.clientY; }, { passive: true });
const Q = new THREE.Quaternion(), Eu = new THREE.Euler(), pose = () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1, fold: 0, wave: 0 }), A = pose(), B = pose();
const run = $('.run'), end = $('.end'), hero = $('.hero'), steps = $$('.step'), BACK = ['#cfe3ff', '#2433e6', '#ffd644', '#ffc4dc'].map((c) => new THREE.Color(c)), tint = new THREE.Color(); let swing = 0, yWas = 0, clock = 0, hung = 0;
/** The first time, every letter pops up, one after the other. */
const pop = (t, i) => { const v = calm ? 0 : clamp((t - hung - i * .04) / .55) - 1; return Math.max(.001, 1 + 2.4 * v ** 3 + 1.4 * v ** 2); };

/** Fills a pose. u: pixels to world. */
function at(o, name, it, t, u, vw, vh, shift) {
  const X = (x) => (x - vw / 2) * u, Y = (y) => -(y - vh / 2) * u, i = it.i; o.fold = 0; o.wave = 0;
  if (name === 'wash') { const R = L.drum * u, c = (t * .3 + i / 12) % 1, r = R * (.5 + (i * 5 % 4) * .09); let x, y; const a0 = -1.9, a1 = 1.15; if (c < .56) { const a = lerp(a0, a1, c / .56); x = Math.cos(a) * r; y = Math.sin(a) * r; } else { const q = (c - .56) / .44; x = lerp(Math.cos(a1), Math.cos(a0), q) * r - Math.sin(q * Math.PI) * r * .42; y = lerp(Math.sin(a1), Math.sin(a0), q * q) * r; }
    o.p.set(x + X(vw / 2), y + Y(L.drumY), ((i % 4) - 1.5) * .42 * R * .5); Eu.set(Math.sin(t * .9 + i) * .5, Math.cos(t * .7 + i * 2) * .55, t * 1.15 + i * 1.7); o.q.setFromEuler(Eu); o.s = R * .62; o.wave = .05; return; }
  const k = L[name][i], em = k.em * u;
  if (k.pile !== undefined) { const th = em * .36; o.p.set(X(k.x) + it.r * em * .05, Y(k.y) + (k.pile - (name === 'end' ? 1.2 : 2)) * th * .93 + shift, k.pile * .05); Eu.set(-1.08, it.r * .1, it.r * .16); o.q.setFromEuler(Eu); o.s = em; o.fold = 1; o.p.y += em * .1; return; }
  o.s = em; o.p.set(X(k.x), Y(k.y) + shift, 0);
  if (name === 'dry') { const h = it.h * em / 2, sag = sagAt(k.x / vw, k.l, t) * u, z = Math.sin(t * 1.5 + i * .8) * .05 + swing * (1 + it.r * .3), xr = Math.sin(t * 1.25 + i * .55) * .16 + .06; o.p.y += h - sag; Eu.set(xr, 0, z); o.q.setFromEuler(Eu); V.set(0, -h, 0).applyQuaternion(o.q); it.top = [o.p.x, o.p.y, z]; o.p.add(V); o.wave = .035; return; }
  const dx = (mouse.px - k.x) / k.em, dy = (mouse.py + 0 - (k.y)) / k.em, near = calm ? 0 : Math.exp(-(dx * dx + dy * dy) * 2.6); it.near = lerp(it.near || 0, near, .12);
  Eu.set(Math.sin(t * .8 + i) * .035 + dy * it.near * -.6, Math.sin(t * .7 + i * 1.3) * .06 + dx * it.near * .8, Math.sin(t * .6 + i * 2.1) * .018 + dx * it.near * .25); o.q.setFromEuler(Eu); o.p.z = it.near * .5; o.p.x -= dx * it.near * em * .2; o.p.y += dy * it.near * em * .2 + Math.sin(t * .9 + i) * em * .008; o.s *= 1 - it.near * .06; o.wave = .006 + it.near * .02;
}
const sagAt = (x, l, t) => (Math.sin(clamp(x) * Math.PI) * .032 + Math.sin(t * .9 + l) * .002) * innerHeight;
function rope(m, y, t, u, vw, l, grow) { const pts = []; for (let i = 0; i <= 24; i++) { const x = i / 24; pts.push(new THREE.Vector3((x * 1.08 - .04 - .5) * vw * u * grow, y - sagAt(x * 1.08 - .04, l, t) * u, 0)); } m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, .028, 8); }

function frame(t) {
  if (innerWidth + 'x' + innerHeight !== was) layout();
  const vw = innerWidth, vh = L.vh, H = innerHeight, y = scrollY, u = VIEW / H, dt = Math.min(.05, t - clock || .016); clock = t; time.value = calm ? 0 : t;
  const span = run.offsetHeight - vh, p = calm ? 0 : clamp(y / Math.max(1, span)), s = p * 3.75, v = (y - yWas) / Math.max(.008, dt) / H; yWas = y; swing = lerp(swing, clamp(v * -.05, -.5, .5), .07); L.drumY = H * (small() ? .4 : .47);
  // hero, wash, dry, fold: each one holds for a while, then hands over
  const hold = (a) => ease(clamp((a - .32) / .5)), k = Math.min(2, s | 0), q = Math.min(1, s - k), names = ['hero', 'wash', 'dry', 'fold'];
  const endTop = end.getBoundingClientRect().top, atEnd = endTop < H * 1.6, lift = Math.max(0, y - span) * u;
  tint.copy(BACK[k]).lerp(BACK[k + 1], ease(clamp((q - .42) / .24))); const dark = k === 0 ? q > .54 : k === 1 && q < .54, rs = run.style; rs.setProperty('--back', '#' + tint.getHexString()); run.style.setProperty('--text', dark ? '#fff' : '#15157a');
  const bar = $('.bar'), under = $$('.day, .label, .end').find((e) => { const r = e.getBoundingClientRect(); return r.top <= 40 && r.bottom > 40; }); bar.style.setProperty('--text', under ? (under.className === 'label' ? '#fff' : '#15157a') : dark ? '#fff' : '#15157a'); bar.style.setProperty('--back', under ? { day: '#fbfaf6', label: '#15157a', end: '#ffd644' }[under.className] : '#' + tint.getHexString());
  const show = (el, on) => { el.style.visibility = on > .01 ? 'visible' : 'hidden'; el.style.opacity = on; el.style.translate = `0 ${(1 - on) * 34}px`; }; if (!calm) { show(hero, 1 - clamp((s - .28) / .16)); steps.forEach((el, i) => { const c = i + 1; show(el, ease(clamp((s - (c - .34)) / .2)) * (i < 2 ? 1 - ease(clamp((s - (c + .3)) / .16)) : 1)); }); }
  items.forEach((it) => {
    const late = (it.i * 5 % 12) / 12 * .3, w = atEnd ? 0 : ease(clamp((q - .3 - late * .6) / .42));
    if (atEnd) { const e = ease(clamp((H * .95 - endTop - it.i * 14) / (H * .75))); at(A, 'end', it, t, u, vw, H, 0); const off = (calm ? endTop : endTop) * u; if (L.end[it.i].pile === undefined) { A.p.y -= off; A.p.y += (1 - e) * VIEW * .5 * (1 + it.r * .3); Eu.set((1 - e) * 1.2, 0, (1 - e) * it.r * 2.4); A.q.multiply(Q.setFromEuler(Eu)); } else A.p.y -= off; }
    else { at(A, names[k], it, t, u, vw, H, lift); if (w > 0) { at(B, names[k + 1], it, t, u, vw, H, lift); const arc = Math.sin(w * Math.PI); A.p.lerp(B.p, w); A.p.z += arc * 1.2; A.p.y += k === 2 ? arc * VIEW * .07 * (1 + it.r) : 0; A.q.slerp(B.q, w); A.s = lerp(A.s, B.s, w); A.fold = lerp(A.fold, B.fold, ease(clamp((w - .35) / .65))); A.wave = Math.max(lerp(A.wave, B.wave, w), arc * .06); } if (calm) A.p.y += y * u; }
    it.hang.position.copy(A.p); it.hang.quaternion.copy(A.q); it.hang.scale.setScalar(A.s * pop(t, it.i)); it.u.uFold.value = A.fold; it.u.uWave.value = calm ? 0 : A.wave; it.hang.visible = Math.abs(A.p.y) < VIEW * 1.2;
    const out = ease(clamp((s - 1.86) / .1)) * (1 - ease(clamp((s - 2.3) / .12))), g = pegs[it.i]; g.visible = out > .01 && !atEnd; if (g.visible) { if (k !== 2 && w <= 0) at(B, 'dry', it, t, u, vw, H, lift); const [x, py, z] = it.top || [0, 0, 0]; g.position.set(x, py + .02, .1); g.rotation.z = z * .5; g.scale.setScalar(out * L.dry[it.i].em * u * 1.05); }
  });
  const dw = ease(clamp((s - .3) / .42)) * (1 - ease(clamp((s - 1.36) / .36))); drum.visible = dw > .005 && !atEnd; if (drum.visible) { const R = L.drum * u; drum.scale.setScalar(R * lerp(.6, 1, dw)); drum.position.set(0, -(L.drumY - H / 2) * u - (1 - dw) * VIEW * .95 * (s < 1 ? 1 : -1), -.55 * R * .2); drum.rotation.set(mouse.y * .05, mouse.x * .07, 0); turning.rotation.z = t * 1.05; }
  suds.forEach((m) => { const d = m.userData, f = ((t * d.v + d.a) % 1.0); m.visible = drum.visible; m.position.set((d.x * vw * .52 + Math.sin(t + d.a) * 14) * u, (f - .5) * VIEW * 1.15, d.x * 2.2 + 1); m.scale.setScalar(d.s * 3 * dw * (.5 + f)); });
  const rw = ease(clamp((s - 1.55) / .3)) * (1 - ease(clamp((s - 2.5) / .22))); ropes.forEach((m, l) => { m.visible = rw > .01 && l < L.dryLines && !atEnd; if (m.visible) rope(m, -(L.dryTop[l] - H / 2) * u + lift + (1 - rw) * VIEW * .8, t, u, vw, l, 1); });
  S.camera.position.x = mouse.x * .25; S.camera.position.y = -mouse.y * .18; S.camera.lookAt(0, 0, 0); S.render();
}

/** Without 3D: photographs of the letters, open and folded, and of the drum. The lines, the pegs and the suds are drawn. */
const Z = new THREE.Vector3(0, 0, 1), roll = new THREE.Quaternion(), lying = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.08, 0, 0)), up = lying.clone().invert();
function paintFlat({ pen, put, spot, u, screen }) {
  screen(); pen.lineCap = 'round'; pen.strokeStyle = '#15157a'; pen.lineWidth = .056 * u;
  ropes.forEach((m) => { if (!m.visible) return; pen.beginPath(); m.geometry.parameters.path.points.forEach((p, i) => { pen[i ? 'lineTo' : 'moveTo'](...spot(p)); }); pen.stroke(); });
  if (drum.visible) put('drum', drum.position, drum.scale.x, roll.setFromAxisAngle(Z, turning.rotation.z));
  items.forEach(({ hang, i, u: { uFold } }) => { if (!hang.visible) return; const f = clamp((uFold.value - .35) / .3); put('l' + i, hang.position, hang.scale.x, hang.quaternion, 1 - f); put('f' + i, hang.position, hang.scale.x, roll.copy(hang.quaternion).multiply(up), f); });
  if (drum.visible) put('ring', drum.position, drum.scale.x);
  pegs.forEach((g, i) => { if (!g.visible) return; const k = g.scale.x * u; screen(); pen.translate(...spot(g.position)); pen.rotate(-g.rotation.z); pen.fillStyle = ['#ff5136', '#2f5bff', '#ffffff'][i % 3]; pen.beginPath(); pen.roundRect(-.055 * k, -.12 * k, .05 * k, .24 * k, .02 * k); pen.roundRect(.005 * k, -.12 * k, .05 * k, .24 * k, .02 * k); pen.fill(); pen.fillStyle = '#c4c9de'; pen.fillRect(-.065 * k, -.03 * k, .13 * k, .03 * k); });
  screen(); suds.forEach((m) => { if (!m.visible) return; const [x, y] = spot(m.position), r = m.scale.x * u; pen.beginPath(); pen.arc(x, y, r, 0, 7); pen.fillStyle = 'rgba(255,255,255,.24)'; pen.fill(); pen.beginPath(); pen.arc(x - r * .35, y - r * .4, r * .16, 0, 7); pen.fillStyle = 'rgba(255,255,255,.6)'; pen.fill(); });
}
S.shots = () => { const it = (i, fold) => () => { const { hang, u } = items[i]; hang.visible = true; hang.position.set(0, 0, 0); hang.scale.setScalar(4.6); u.uFold.value = fold; u.uWave.value = 0; if (fold) hang.quaternion.copy(lying); else hang.quaternion.identity(); return [hang, 4.6]; }, d = (inside) => () => { drum.visible = true; drum.position.set(0, 0, 0); drum.rotation.set(0, 0, 0); drum.scale.setScalar(3.2); drum.children.forEach((c) => { c.visible = (c === turning) === inside; }); return [drum, 3.2]; }; return { ...Object.fromEntries(items.flatMap((_, i) => [['l' + i, it(i, 0)], ['f' + i, it(i, 1)]])), drum: d(true), ring: d(false) }; };

layout(); window.__loads = { items, drum };
// The graphics card prepares its programs by itself, and the page waits without standing still. Without a card, or if that takes too long, the photographs come first.
const t0 = performance.now(), { prepare } = S, now = () => (performance.now() - t0) / 1000 + 4; let going = false;
const loop = () => { frame(now()); requestAnimationFrame(loop); }, go = () => { if (going) return; going = true; hung = now(); loop(); };
if (!S.has) { go(); return; }
const slow = setTimeout(() => { S.wait(); go(); }, Math.max(500, 3000 - t0)); await lit;
// The letter itself, and the shadow it throws.
const shade = items[0].mesh.customDepthMaterial, dark = new THREE.WebGLRenderTarget(4, 4); shade.side = THREE.BackSide; shade.map = items[0].mesh.material.map;
await prepare(items[0].hang); await turn(); await prepare(new THREE.Mesh(items[0].g, shade), dark); dark.dispose(); await turn();
clearTimeout(slow); if (S.without) S.solid(); go();
// Everything else is drawn once before it is needed, so the drum does not stop the scroll when it arrives. Nobody sees it: the right picture is drawn over it at once.
ropes.forEach((m, l) => rope(m, 0, 0, .01, innerWidth, l, 1));
for (const what of [drum, suds[0], pegs[0], ropes[0]]) {
  await turn(); await prepare(what); await new Promise(requestAnimationFrame); if (S.without) break;
  const parts = []; what.traverse((o) => { parts.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); S.render(); parts.forEach(([o, seen, culled]) => { o.visible = seen; o.frustumCulled = culled; }); frame(now());
}
}
void start();
