// Tecnoesis, refined: a portal, a robot, two states. The letters are redrawn after the wordmark in the Figma file.
import { calm, $, $$, clamp, lerp, ease, gsap, smooth } from '../../../../_kit/common.js';
import { THREE, studio } from '../../../../_kit/studio.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
smooth();
const G = { T: 'M0 8.5H100M58 8.5V90', E: 'M100 8.5H22Q8.5 8.5 8.5 22V68Q8.5 81.5 22 81.5H100M8.5 45H84', C: 'M100 8.5H22Q8.5 8.5 8.5 22V68Q8.5 81.5 22 81.5H100', N: 'M8.5 90V8.5H26L74 81.5H91.5V0', O: 'M22 8.5H78Q91.5 8.5 91.5 22V68Q91.5 81.5 78 81.5H22Q8.5 81.5 8.5 68V22Q8.5 8.5 22 8.5Z', S: 'M100 8.5H22Q8.5 8.5 8.5 22V31Q8.5 45 22 45H78Q91.5 45 91.5 59V68Q91.5 81.5 78 81.5H0', I: 'M8.5 0V90', R: 'M8.5 90V8.5H78Q91.5 8.5 91.5 22V40Q91.5 53 78 53H8.5M58 53L92 90', B: 'M8.5 8.5H76Q89 8.5 89 21V32Q89 44 76 44H8.5M76 44Q91.5 44 91.5 57V68Q91.5 81.5 78 81.5H8.5M8.5 0V90', W: 'M7 0L34 81.5H42L64 22 86 81.5H94L121 0', a: 'M6 8.5H78Q91.5 8.5 91.5 22V90M91.5 46H22Q8.5 46 8.5 59V68Q8.5 81.5 22 81.5H91.5' }, WIDE = { I: 17, W: 128 };
const word = (t, color = '#fff') => { let x = 0; const p = [...t].map((c) => { const s = `<path transform="translate(${x} 0)" d="${G[c]}"/>`; x += (WIDE[c] || 100) + 13; return s; }).join(''); return `<svg viewBox="0 0 ${x - 13} 90"><g fill="none" stroke="${color}" stroke-width="17">${p}</g></svg>`; };
$('.logo').innerHTML = word('TECNOESIS'); $('h1').innerHTML = word('TECNOESIS'); $('h2').innerHTML = word('ROBOWaRS');

const st = studio($('#stage'), { fov: 30, z: 11, exposure: 1.05, env: .32 }), { scene, camera } = st;
/* The portal and the sky: one shader far behind the robot. */
const U = { t: { value: 0 }, k: { value: 0 }, size: { value: new THREE.Vector2(1, 1) }, at: { value: new THREE.Vector3(0, 0, 1) } };
const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'void main(){ gl_Position = vec4(position.xy, .999, 1.); }', fragmentShader: `
uniform float t,k; uniform vec2 size; uniform vec3 at;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.1; a*=.5; } return s; }
float band(float r,float a,float w){ return smoothstep(w,0.,abs(r-a)); }
void main(){
  vec2 p=(gl_FragCoord.xy-.5*size)/size.y; vec2 q=(p-at.xy)/at.z; float r=length(q), a=atan(q.y,q.x);
  vec3 cold=vec3(.10,.55,1.), hot=vec3(1.,.27,.09), c=mix(cold,hot,k), lite=mix(vec3(.62,.93,1.),vec3(1.,.78,.5),k);
  vec3 o=mix(vec3(.006,.013,.045),vec3(.035,.008,.02),k);
  vec2 g=floor(p*160.); float s=h(g); o+=step(.9965,s)*max(.1,.35+.65*sin(t*1.3+s*400.))*.55*lite;
  o+=c*.34*exp(-max(r-1.,0.)*2.1);
  if(r<1.){ float z=.42/(r+.10); vec2 u=vec2(a*1.2+z*.5,z*1.7-t*.42); vec2 v=q*2.3+vec2(sin(t*.17),cos(t*.13)); float f=fb(v+fb(v*1.7+t*.12)*1.8); float sw=fb(vec2(cos(a+z*.8),sin(a+z*.8))*2.2+z*.7-t*.3);
    vec3 w=mix(c*.10,c*1.15,smoothstep(.28,.72,sw)); w+=lite*pow(smoothstep(.45,.95,f),2.)*1.1; w+=lite*.9*exp(-r*r*5.5)*.7; w*=mix(1.,.55,smoothstep(.55,1.,r)); o=mix(o,w,smoothstep(1.,.985,r)); }
  o+=lite*band(r,1.,.022)*1.5+c*band(r,1.,.11)*.8;
  float seg=step(.18,fract((a+t*.12)/6.2831*9.)); o+=(lite*band(r,1.13,.011)+c*.5*band(r,1.13,.05))*seg*1.2;
  float seg2=step(.55,fract((a-t*.2)/6.2831*28.)); o+=c*band(r,1.21,.020)*seg2*.9;
  float seg3=step(.72,fract((a+t*.06)/6.2831*5.)); o+=lite*band(r,1.33,.007)*seg3;
  float y=p.y-at.y+at.z*1.02; if(y<0.){ float d=.16/(-y+.02); vec2 e=vec2((p.x-at.x)*d*7.,d*3.-t*.35); vec2 f=abs(fract(e)-.5); float l=smoothstep(.47,.5,max(f.x,f.y)); vec3 fl=c*.05+c*l*.34*exp(y*2.4)*exp(-abs(p.x-at.x)*1.1); fl+=c*.42*exp(-pow((p.x-at.x)/at.z*1.05,2.)*1.6)*exp(y*3.6); o=mix(o,fl+o*.10,smoothstep(0.,-.01,y)); }
  o+= (h(gl_FragCoord.xy+t)-.5)*.018; o=1.-exp(-o*1.35); gl_FragColor=vec4(pow(o,vec3(.88)),1.);
}` })); back.frustumCulled = false; back.renderOrder = -10; scene.add(back);

/* The robot. */
const shell = new THREE.MeshPhysicalMaterial({ color: 0x1b2130, metalness: .5, roughness: .34, clearcoat: 1, clearcoatRoughness: .12 }), dark = new THREE.MeshPhysicalMaterial({ color: 0x07090f, metalness: .8, roughness: .42 }), white = new THREE.MeshPhysicalMaterial({ color: 0xdfe7f2, roughness: .3, clearcoat: 1, clearcoatRoughness: .1 }), lampM = new THREE.MeshBasicMaterial({ toneMapped: false }), glass = new THREE.MeshPhysicalMaterial({ color: 0x02040a, roughness: .06, clearcoat: 1, metalness: .2 });
const bot = new THREE.Group(), head = new THREE.Group(), mesh = (g, m, x = 0, y = 0, z = 0, to = bot) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); to.add(o); return o; }, rb = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 8, r), cyl = (a, b, h, s = 48) => new THREE.CylinderGeometry(a, b, h, s);
scene.add(bot); bot.add(head); head.position.y = 1.22;
mesh(rb(1.72, 1.34, 1.42, .5), white, 0, .42, 0, head); mesh(rb(1.42, .74, .5, .28), glass, 0, .4, .56, head); mesh(rb(1.76, .2, 1.46, .09), shell, 0, -.06, 0, head);
const eyes = [-1, 1].map((s) => mesh(new THREE.CapsuleGeometry(.085, .16, 8, 20), lampM, s * .3, .42, .8, head));
[-1, 1].forEach((s) => { const e = mesh(cyl(.32, .32, .22), shell, s * .93, .4, 0, head); e.rotation.z = Math.PI / 2; const r = mesh(new THREE.TorusGeometry(.2, .035, 16, 40), lampM, s * 1.05, .4, 0, head); r.rotation.y = Math.PI / 2; const a = mesh(cyl(.028, .04, .72, 16), dark, s * .98, .98, -.05, head); a.rotation.z = -s * .16; mesh(new THREE.SphereGeometry(.065, 20, 20), lampM, s * 1.04, 1.36, -.05, head); });
for (let i = 0; i < 4; i++) mesh(cyl(.4 + (i % 2) * .05, .4 + (i % 2) * .05, .1), dark, 0, .74 + i * .11);
mesh(rb(2.35, 1.66, 1.36, .46), white, 0, -.2, 0); mesh(rb(1.34, .96, .3, .22), shell, 0, -.12, .62); const core = mesh(new THREE.TorusGeometry(.25, .055, 20, 60), lampM, 0, -.1, .8); mesh(cyl(.13, .13, .08), lampM, 0, -.1, .79).rotation.x = Math.PI / 2; mesh(rb(1.5, .7, 1.0, .3), shell, 0, -1.22, 0);
const arms = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 1.5, .16, 0); bot.add(g); mesh(new THREE.SphereGeometry(.56, 48, 40), shell, 0, 0, 0, g); const cap = mesh(new THREE.SphereGeometry(.62, 48, 30, 0, 7, 0, 1.35), white, s * .03, .05, 0, g); cap.rotation.z = -s * .35; mesh(cyl(.25, .22, .8), dark, s * .12, -.72, 0, g); mesh(rb(.62, 1.05, .68, .24), white, s * .16, -1.4, .05, g); const r = mesh(new THREE.TorusGeometry(.32, .03, 14, 44), lampM, s * .16, -1.0, .05, g); r.rotation.x = Math.PI / 2; mesh(rb(.56, .5, .6, .2), shell, s * .16, -2.05, .1, g); return g; });
const rimL = new THREE.DirectionalLight(0x4db8ff, 7), rimR = new THREE.DirectionalLight(0x4db8ff, 7), topL = new THREE.DirectionalLight(0xbfe6ff, 3.2), front = new THREE.DirectionalLight(0xffffff, .55); rimL.position.set(-6, 2, -4); rimR.position.set(6, 2.4, -4); topL.position.set(0, 8, -3); front.position.set(-3, 3, 7); scene.add(rimL, rimR, topL, front);
const cold = new THREE.Color(0x57d8ff), hot = new THREE.Color(0xff5a24), lite = new THREE.Color(), col = new THREE.Color(), mouse = { x: 0, y: 0 }, see = { x: 0, y: 0 };
addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = 1 - e.clientY / innerHeight * 2; }, { passive: true });
const heroEl = $('.hero'), robo = $('.robo'), run = $('.run');
function frame(t) {
  const n = st.aspect < .8, p = clamp(scrollY / Math.max(1, run.offsetHeight - innerHeight)), k = ease(clamp((p - .28) / .34));
  see.x = lerp(see.x, mouse.x, .07); see.y = lerp(see.y, mouse.y, .07);
  col.lerpColors(cold, hot, k); lampM.color.copy(col).multiplyScalar(1.5 + Math.sin(t * 3) * .12); [rimL, rimR].forEach((l) => l.color.copy(col)); topL.color.lerpColors(lite.set(0xbfe6ff), hot, k * .6);
  const s = n ? lerp(.8, .98, k) : lerp(.98, 1.5, k); bot.scale.setScalar(s); bot.position.set(n ? 0 : lerp(0, 2.3, k), n ? lerp(.2, .62, k) : lerp(.16, -.72, k), 0); bot.position.y += Math.sin(t * 1.3) * .05;
  bot.rotation.y = see.x * .22 - k * (n ? 0 : .34) + Math.sin(t * .4) * .05; head.rotation.y = see.x * .42; head.rotation.x = -see.y * .24 + k * .1; head.rotation.z = Math.sin(t * .7) * .03;
  const b = t % 3.7; eyes.forEach((e, i) => { e.scale.y = b < .16 ? .15 : 1 - k * .2; e.rotation.z = (i ? 1 : -1) * k * .75; }); core.rotation.z = t; arms.forEach((a, i) => { const d = i ? 1 : -1; a.rotation.z = d * (.1 + Math.sin(t * 1.3 + i) * .02); a.rotation.x = -k * .5 - Math.sin(t * 1.1 + i * 2) * .04; });
  const cv = st.renderer.domElement; U.size.value.set(cv.width, cv.height); U.t.value = t; U.k.value = k; U.at.value.set((n ? 0 : lerp(0, .52, k)) + see.x * -.012, lerp(n ? .06 : .04, .02, k) - see.y * .01, n ? lerp(.2, .23, k) : lerp(.37, .47, k));
  heroEl.style.opacity = 1 - clamp((p - .2) / .16); heroEl.style.visibility = p > .38 ? 'hidden' : 'visible'; robo.style.opacity = clamp((p - .52) / .16); robo.style.visibility = p < .5 ? 'hidden' : 'visible'; st.render();
}
// Both sections share one screen; the second waits under the first.
robo.style.marginTop = '-100svh'; heroEl.style.zIndex = 1;
if (calm) { const f = () => frame(2); f(); addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); setTimeout(f, 300); } else { gsap.ticker.add(frame); gsap.from('.hero h1 path', { opacity: 0, duration: .05, stagger: { each: .07, from: 'random' }, delay: .2 }); }
