import { $, $$, calm, clamp, cuts, ease, gsap, lerp, rise, ScrollTrigger, smooth } from '../../../_kit/common.js';
import { lacquer, metal, studio, THREE } from '../../../_kit/studio.js';
import FLAT from './flat.json';
const html = document.documentElement; html.classList.toggle('calm', calm);
const s = studio($('#stage'), { fov: 24, z: 17, exposure: .9, flat: { sheet: 'flat.webp', at: FLAT, draw: (pen) => paintFlat(pen) } }), LEAF = '#1f4a2c', CREAM = '#fff3d6';
const sun = new THREE.DirectionalLight(0xfff1d8, 1.5); sun.position.set(-5, 7, 8); s.scene.add(sun);

/* The page is the cup: clear water that turns to tea. */
const cup = { steep: 0 }, extra = { steep: 0 };
const water = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: 0 }, k: { value: 0 }, a: { value: 1 }, y: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: `
varying vec2 u; uniform float t, k, a, y;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float f(vec2 p){ float v = 0., g = .5; for (int i = 0; i < 5; i++) { v += g * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; g *= .5; } return v; }
vec3 tea(float x){ vec3 c0 = vec3(.957,.937,.863), c1 = vec3(.949,.753,.357), c2 = vec3(.867,.475,.141), c3 = vec3(.627,.208,.063), c4 = vec3(.38,.102,.043);
 return x < .3 ? mix(c0, c1, x / .3) : x < .58 ? mix(c1, c2, (x - .3) / .28) : x < .8 ? mix(c2, c3, (x - .58) / .22) : mix(c3, c4, clamp((x - .8) / .2, 0., 1.)); }
void main(){ vec2 p = vec2(u.x * a, u.y + y) * 1.7; vec2 q = vec2(f(p + vec2(0., t * .05)), f(p * 1.1 + vec2(5.2, t * .04))); float v = f(p * vec2(1.5, .8) + q * 2.1 + vec2(0., t * .07));
 float wide = .1 + .5 * k * (1. - k) * 2.; float x = k + (v - .47) * wide + (u.y - .5) * .16 * k * (1. - k) * 4.; gl_FragColor = vec4(tea(clamp(x, 0., 1.)), 1.); }` });
const pool = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), water); pool.frustumCulled = false; pool.renderOrder = -10; s.scene.add(pool);

/* Every plot has its own contour lines, made from its number. */
const hash = (x, y, k) => { const v = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x, y, k) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return lerp(lerp(hash(i, j, k), hash(i + 1, j, k), a), lerp(hash(i, j + 1, k), hash(i + 1, j + 1, k), a), b); };
const land = (x, y, k) => noise(x, y, k) * .68 + noise(x * 2.1 + 9, y * 2.1, k) * .24 + noise(x * 4.3, y * 4.3 + 3, k) * .08;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function contours(ctx, w, h, seed, { back, line, plot, scale = 3.4, step = .05, wrap = false, weight = 1.5 }) {
  const img = ctx.createImageData(w, h), d = img.data, B = rgb(back), L = rgb(line), P = rgb(plot), v = new Float32Array((w + 1) * (h + 1));
  for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) { const nx = x / h * scale, ny = y / h * scale; let z = land(nx, ny, seed); if (wrap) { const e = clamp((x / w - .85) / .15); z = lerp(z, land((x - w) / h * scale, ny, seed), e * e * (3 - 2 * e)); } v[y * (w + 1) + x] = z; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * (w + 1) + x, z = v[i], slope = Math.hypot(v[i + 1] - z, v[i + w + 1] - z) + 1e-5, m = ((z / step) % 1 + 1) % 1, dist = Math.min(m, 1 - m) * step / slope, a = clamp(weight - dist + .5), inside = z > .6, base = inside ? P : B, o = (y * w + x) * 4; for (let c = 0; c < 3; c++) d[o + c] = base[c] + ((inside ? B : L)[c] - base[c]) * a; d[o + 3] = 255; }
  ctx.putImageData(img, 0, 0);
}
const PLOTS = [
  { code: 'SA-14', flush: 'First flush', when: 'March', plot: 14, where: 'Near Tingkhong', acres: 'Two acres', text: 'Light and a little green, like the smell of a cut stem. Drink it without milk.', story: 'Picked before eight in the morning, while the leaf is still cool.', steep: .36, back: '#1f4a2c', field: '#f2c05b' },
  { code: 'SA-03', flush: 'Second flush', when: 'June', plot: 3, where: 'Near Doom Dooma', acres: 'Three acres', text: 'Malt, honey and a dark gold cup. This is the one people mean when they say Assam.', story: 'A row of areca palms gives shade to the bushes, and to the crows.', steep: .55, back: '#a63a12', field: '#fff3d6' },
  { code: 'SA-27', flush: 'Monsoon', when: 'August', plot: 27, where: 'Near Margherita', acres: 'An acre and a half', text: 'Strong, plain and red. Made for milk, sugar and a rainy window.', story: 'Every basket is weighed twice, and both numbers are written down.', steep: .9, back: '#fff3d6', field: '#a63a12' },
  { code: 'SA-09', flush: 'Autumn', when: 'October', plot: 9, where: 'Near Sonari', acres: 'Two acres', text: 'Rounder and softer, with a bit of toast. Good late in the day.', story: 'Half of these bushes were planted with a borrowed spade.', steep: .74, back: '#e9a63a', field: '#1f4a2c' }];

/* The tin. */
const tin = new THREE.Group(); s.scene.add(tin);
const edge = (r, h, b = .07) => new THREE.LatheGeometry([[0, 0], [r - b, 0], [r - b * .3, b * .3], [r, b], [r, h - b], [r - b * .3, h - b * .3], [r - b, h], [0, h]].map(([x, y]) => new THREE.Vector2(x, y)), 140);
const steel = metal(0xe8dcc0, { roughness: .24 }), wrapMat = new THREE.MeshPhysicalMaterial({ roughness: .5, clearcoat: .55, clearcoatRoughness: .22 }), lidMat = lacquer(LEAF);
const body = new THREE.Mesh(edge(1.5, 3.7), steel), sleeve = new THREE.Mesh(new THREE.CylinderGeometry(1.512, 1.512, 3.4, 160, 1, true), wrapMat), lid = new THREE.Group(); body.position.y = -2.1; sleeve.position.y = -.27;
const cap = new THREE.Mesh(edge(1.55, .82, .1), lidMat); lid.add(cap); lid.position.y = 1.5; tin.add(body, sleeve, lid);
const textures = [];
const label = (i) => { if (textures[i]) return textures[i]; const G = PLOTS[i], c = document.createElement('canvas'), w = 2048, h = 736; c.width = w; c.height = h; const g = c.getContext('2d'); contours(g, w, h, i * 7 + 14, { back: G.back, line: G.back === '#fff3d6' ? '#d9b98a' : G.back === '#e9a63a' ? '#a8650f' : '#fff3d6', plot: G.field, wrap: true, scale: 2.5, weight: .8 });
  for (const cx of [w * .25, w * .75]) { g.fillStyle = CREAM; g.fillRect(cx - 235, 120, 470, 496); g.fillStyle = '#2b0d06'; g.textAlign = 'center'; g.font = '76px Rozha'; g.fillText('Plot', cx, 206); g.font = '210px Rozha'; g.fillText(G.plot, cx, 374); g.font = '600 35px Hind'; g.fillText(`${G.flush}, ${G.when}`, cx, 446); g.fillRect(cx - 190, 478, 380, 3); g.font = '54px Rozha'; g.fillText('Smallacre', cx, 558); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return (textures[i] = t); };

/* Where the tin stands in each scene: x, y (of the screen), size, lean, turn, lid. */
const POSE = { hero: [.265, -.04, 1.3, .16, 0, 0], gone: [.95, -.1, 1.1, .2, 2, 0], tins: [.24, -.02, 1.32, .16, 6.283, 0], open: [.28, -.13, 1.0, .42, 6.1, 1], off: [1, -.2, 1.1, .4, 8, 1], end: [.27, -.02, 1.0, .16, 12.566, 0] };
const TALL = { hero: [0, -.05, .78], gone: [1.3, 0, .6], tins: [0, .015, .5], open: [.16, -.01, .38], off: [1.4, 0, .5], end: [1.4, -.1, .5] };
const pose = (n) => { const p = POSE[n], t = innerHeight > innerWidth ? TALL[n] : p; return { x: t[0], y: t[1], s: t[2], lean: p[3], turn: p[4], lid: p[5] }; };
/** Without 3D: the tea as slow clouds of its own colour, and photographs of the tin, the open tin and its lid. */
let tinNow = 0; const TEA = [[0, 244, 239, 220], [.3, 242, 192, 91], [.58, 221, 120, 36], [.8, 160, 53, 16], [1, 97, 26, 11]], tea = (k, a = 1) => { const i = Math.max(1, TEA.findIndex(([at]) => at >= clamp(k))), p = TEA[i - 1], q = TEA[i], x = (clamp(k) - p[0]) / (q[0] - p[0]); return `rgba(${[1, 2, 3].map((c) => Math.round(lerp(p[c], q[c], x))).join()},${a})`; };
const Z = new THREE.Vector3(0, 0, 1), roll = new THREE.Quaternion(), high = new THREE.Vector3();
function paintFlat({ pen, put, w, h, screen }) {
  const k = water.uniforms.k.value, t = water.uniforms.t.value; screen(); pen.fillStyle = tea(k); pen.fillRect(0, 0, w, h);
  if (k > .02) for (let i = 0; i < 6; i++) { const x = w * (.5 + .55 * Math.sin(i * 2.4 + t * .05)), y = h * (.5 + .6 * Math.cos(i * 1.7 + t * .04)), r = Math.max(w, h) * (.28 + (i % 3) * .08), to = k + (i % 2 ? .11 : -.11) * Math.min(1, k * 4), g = pen.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, tea(to, .6)); g.addColorStop(.5, tea(to, .28)); g.addColorStop(1, tea(to, 0)); pen.fillStyle = g; pen.fillRect(0, 0, w, h); }
  if (!tin.visible) return; const o = lid.rotation.z / .5, turn = (a) => roll.setFromAxisAngle(Z, a); tin.updateMatrixWorld(true);
  if (o < .02) { put('tin' + tinNow, tin.position, now.s, turn(tin.rotation.z), 1, Math.abs(Math.cos(spin.v / 2))); return; }
  put('can' + tinNow, tin.position, now.s, turn(tin.rotation.z)); put('lid' + tinNow, lid.getWorldPosition(high), now.s, turn(tin.rotation.z + (o - 1) * .5));
}
s.shots = () => { const one = (i, lean, only) => () => { choose(i, true); tin.visible = true; tin.position.set(0, 0, 0); tin.scale.setScalar(1.3); tin.rotation.set(lean, lean > .3 ? 7.34 : 1.24, 0); body.visible = sleeve.visible = only !== 'lid'; lid.visible = only !== 'can'; lid.position.set(0, only ? 0 : 1.5, 0); lid.rotation.z = only ? .5 : 0; return [tin, 1.3]; }; return Object.fromEntries(PLOTS.flatMap((_, i) => [['tin' + i, one(i, .16)], ['can' + i, one(i, .42, 'can')], ['lid' + i, one(i, .42, 'lid')]])); };
const now = pose('hero'), spin = { v: 0 }, mouse = { x: 0, tx: 0 }; addEventListener('pointermove', (e) => { mouse.tx = e.clientX / innerWidth - .5; });
let away = false, chosen = 0, inTins = 0, timer = null;
const track = gsap.timeline({ defaults: { ease: 'sine.inOut' }, scrollTrigger: calm ? undefined : { trigger: 'main', start: 'top top', end: 'bottom bottom', scrub: .5, invalidateOnRefresh: true } });
const plan = () => { track.clear(); const total = html.scrollHeight - innerHeight, at = (q, f = 0) => clamp(($(q).offsetTop + f * innerHeight) / total);
  const run = (target, stops) => stops.slice(1).forEach(([t, v], i) => track.to(target, { ...v, duration: Math.max(1e-4, t - stops[i][0]) }, stops[i][0]));
  gsap.set(now, pose('hero')); run(now, [[0], [at('.lost', -.9), pose('hero')], [at('.lost', .1), pose('gone')], [at('.tins', -.7), pose('gone')], [at('.tins', .1), pose('tins')], [at('.tins', 2), pose('tins')], [at('.steep', .2), pose('open')], [at('.steep', 1.1), pose('open')], [at('.code', .1), pose('off')], [at('.end', -.9), pose('off')], [1, pose('end')]]);
  const k = (v) => ({ steep: v }); gsap.set(cup, k(0)); run(cup, [[0], [at('.lost', .1), k(.1)], [at('.lost', 4.6), k(.98)], [at('.share', -.5), k(.98)], [at('.share', .2), k(.12)], [at('.tins', -.4), k(.12)], [at('.tins', .1), k(.12)], [at('.steep', .1), k(0)], [at('.code', -.5), k(.04)], [at('.code', .2), k(.4)], [at('.price', 0), k(.12)], [at('.end', -.6), k(.12)], [1, k(.96)]]); };
if (!calm) { plan(); ScrollTrigger.addEventListener('refreshInit', plan); ScrollTrigger.create({ trigger: '.tins', start: 'top 45%', end: 'bottom 70%', onToggle: (e) => gsap.to(tinTint, { on: +e.isActive, duration: .8 }) }); }
if (calm) cuts([['.hero', 'hero'], ['.tins', 'tins'], ['.steep', 'open'], ['.end', 'end']], (n) => { away = !n; if (n) Object.assign(now, pose(n)); });
const tinTint = { on: +calm, steep: PLOTS[0].steep };
gsap.ticker.add(() => {
  const h = 2 * Math.tan(12 * Math.PI / 180) * 17, w = h * s.aspect, t = performance.now() / 1000; mouse.x += (mouse.tx - mouse.x) * .05;
  tin.position.set(now.x * w, now.y * h, 0); tin.scale.setScalar(now.s); tin.rotation.set(now.lean, now.turn + 1.02 + spin.v + mouse.x * .8 + (calm ? 0 : Math.sin(t * .5) * .1), (calm ? 0 : Math.sin(t * .7) * .015) - .05); tin.visible = !away && Math.abs(now.x) < .9;
  const o = ease(now.lid); lid.position.set(o * -.9, 1.5 + o * 1.1, o * .3); lid.rotation.z = o * .5;
  const k = clamp(Math.max(lerp(cup.steep, tinTint.steep, tinTint.on), extra.steep)); water.uniforms.k.value = k; water.uniforms.t.value = calm ? 4 : t; water.uniforms.a.value = s.aspect; water.uniforms.y.value = -scrollY / innerHeight * .12; html.classList.toggle('deep', k > .665);
  s.render();
});

/* What each hand takes off the sentence. */
const WORDS = [['Somebody', 2], ['picked', 3], ['this', 5], ['tea', 9], ['by', 3], ['hand', 3], ['on', 1], ['two', 1], ['acres', 1], ['behind', 1], ['the', 1], ['house.', 1]], HANDS = ['This is what the leaf knows when it leaves the garden.', 'An agent buys it at the gate. The place is gone.', 'The factory mixes it with leaf from other plots. The grower is gone.', 'It is cut, dried and graded. The picking is gone.', 'It is sold in lots, by grade and number.', 'And this is what is left on the packet.'];
const line = $('.sentence'); line.innerHTML = WORDS.map(([t, k]) => `<span data-k="${k}" aria-hidden="true">${t}</span>`).join(' '); const note = $('.stage-name'); note.textContent = HANDS[0];
if (!calm) { const tl = gsap.timeline({ scrollTrigger: { trigger: '.lost', start: 'top top', end: 'bottom bottom', scrub: .4 } }); $$('span', line).forEach((el, i) => { const k = +el.dataset.k; if (k < 9) tl.to(el, { opacity: 0, filter: 'blur(16px)', yPercent: 24, duration: .5, ease: 'power1.in' }, k - .35 + (i % 4) * .08); }); 
  tl.to($('[data-k="9"]', line), { x: () => { const e = $('[data-k="9"]', line); return $('.lost').clientWidth * .5 - e.offsetLeft - e.offsetWidth * .5 - line.offsetLeft; }, y: () => { const e = $('[data-k="9"]', line); return innerHeight * .46 - line.offsetTop - e.offsetTop - e.offsetHeight / 2; }, scale: () => Math.min(3.1, innerWidth * .8 / $('[data-k="9"]', line).offsetWidth), duration: 1, ease: 'power2.inOut' }, 5.1).to({}, { duration: .7 });
  let was = 0; ScrollTrigger.create({ trigger: '.lost', start: 'top top', end: 'bottom bottom', onUpdate: (e) => { const i = clamp(Math.floor(e.progress * 6.8 + .4), 0, 5); if (i === was) return; was = i; gsap.timeline({ overwrite: true }).to(note, { opacity: 0, y: -14, duration: .15 }).add(() => { note.textContent = HANDS[i]; }).fromTo(note, { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: .45, ease: 'power3.out' }); } }); }

$('.leaves').innerHTML = Array.from({ length: 100 }, (_, i) => `<svg viewBox="0 0 24 34" class="${i < 48 ? 'full' : ''}" style="rotate:${Math.round((hash(i, 2, 3) - .5) * 34)}deg"><path d="M12 33C2 25 1 12 12 1c11 11 10 24 0 32Z"/></svg>`).join('');

/* Choosing a harvest changes the tin and the colour of the cup. */
const choose = (i, first) => { chosen = i; const G = PLOTS[i]; $$('.pick button').forEach((b, k) => { b.setAttribute('aria-checked', k === i); b.tabIndex = k === i ? 0 : -1; }); $('#flush').textContent = `${G.flush}, ${G.when}`; $('#flush-text').textContent = G.text + ' ₹480 for 100 g.'; const swap = () => { tinNow = i; wrapMat.map = label(i); wrapMat.needsUpdate = true; lidMat.color.set(G.field === '#fff3d6' || i === 0 ? G.back : G.field); };
  if (calm || first) { swap(); tinTint.steep = G.steep; return; } gsap.to(tinTint, { steep: G.steep, duration: 1.4, ease: 'power2.inOut' }); gsap.timeline({ overwrite: true }).to(spin, { v: Math.PI, duration: .38, ease: 'power2.in' }).add(swap).to(spin, { v: Math.PI * 2, duration: .8, ease: 'expo.out' }).set(spin, { v: 0 }); gsap.fromTo('#flush, #flush-text', { y: 34, opacity: 0 }, { y: 0, opacity: 1, duration: .8, stagger: .06, ease: 'expo.out' }); };
PLOTS.forEach((G, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.textContent = G.flush; b.onclick = () => choose(i); $('.pick').append(b); });
$('.pick').addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; choose((chosen + d + 4) % 4); $$('.pick button')[chosen].focus(); });

/* A real four-minute timer. It uses the clock, so a sleeping tab still gets it right. */
const go = $('#go'), out = $('#time'); const stop = (text) => { clearInterval(timer); timer = null; go.textContent = 'Start the timer'; $('#steep-text').textContent = text; };
go.onclick = () => { if (timer) { stop('The page steeps with your cup. Leave it open.'); out.textContent = '4:00'; gsap.to(extra, { steep: 0, duration: 1 }); return; } const end = Date.now() + 240000; extra.steep = 0; go.textContent = 'Pour it out'; $('#steep-text').textContent = 'Watch the colour. It should not be ready yet.'; const tick = () => { const left = Math.max(0, end - Date.now()), sec = Math.ceil(left / 1000); out.textContent = `${sec / 60 | 0}:${String(sec % 60).padStart(2, '0')}`; extra.steep = Math.pow(1 - left / 240000, .7) * .82; if (!left) { stop('Ready. Take the leaves out.'); } }; tick(); timer = setInterval(tick, 200); };

/* Codes. */
const map = $('#plot').getContext('2d'), find = (code, first) => { const k = PLOTS.findIndex((g) => g.code === code.trim().toUpperCase()), h3 = $('.code h3'), p = $('.code article p'); if (k < 0) { h3.textContent = 'No tin with that code.'; p.textContent = 'Codes look like SA-14. Check the stamp under the tin.'; return; } const G = PLOTS[k]; contours(map, 1200, 900, k * 7 + 14, { back: LEAF, line: '#8fae7c', plot: '#f2c05b', scale: 3, weight: 1.2 }); h3.textContent = `Plot ${G.plot}`; p.textContent = `${G.where}. ${G.acres}. ${G.story}`; if (!first && !calm) { gsap.fromTo('#plot', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.1, ease: 'expo.out' }); gsap.fromTo([h3, p], { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .8, stagger: .08, ease: 'expo.out' }); } };
$('.code form').onsubmit = (e) => { e.preventDefault(); find($('#lid').value); }; find('SA-14', true);

if (!calm) { rise('.rise'); gsap.from('.hero h1', { y: 80, opacity: 0, duration: 1.3, ease: 'expo.out', delay: .15 }); gsap.from('.leaves svg', { scale: 0, duration: .7, stagger: .012, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.leaves', start: 'top 82%' } }); gsap.from('.split div', { scaleY: 0, duration: 1, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: '.split', start: 'top 85%' } }); }
Promise.all([document.fonts.load('108px Rozha'), document.fonts.load('600 35px Hind')]).then(() => { choose(0, true); ScrollTrigger.refresh(); }); smooth();
