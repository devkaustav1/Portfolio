// The little film beside "About" in the menu: a duck that heads a football. Usage: node tools/about_duck.mjs <folder for 40 pictures> (needs playwright-core), then
// ffmpeg -framerate 20 -i %02d.png -c:v libx264 -crf 24 -pix_fmt yuv420p -movflags +faststart public/assets/ducks/5.mp4
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright-core'), out = process.argv[2];
const font = readFileSync(new URL('../src/assets/fonts/' + (process.env.TALL || 'bebas-neue.woff2'), import.meta.url)).toString('base64');
const browser = await chromium.launch({ channel: 'chrome' }), page = await browser.newPage({ viewport: { width: 360, height: 240 } });
await page.setContent(`<style>@font-face{font-family:Tall;src:url(data:font/woff2;base64,${font})}body{margin:0}</style><canvas width=360 height=240></canvas>`);
await page.evaluate(async () => {
  await document.fonts.load('40px Tall'); const g = document.querySelector('canvas').getContext('2d'), INK = '#17131a', TAU = Math.PI * 2;
  const line = (w = 7) => { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = g.lineCap = 'round'; g.stroke(); }, fill = (c, w = 7) => { g.fillStyle = c; g.fill(); if (w) line(w); }, oval = (x, y, a, b = a, t = 0) => { g.beginPath(); g.ellipse(x, y, a, b, t, 0, TAU); }, way = (p) => { g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); };
  window.frame = (i) => {
    const t = i / 40, half = (t * 2) % 1, high = 4 * half * (1 - half), side = t < .5 ? 1 : -1, hit = Math.exp(-((Math.min(half, 1 - half)) ** 2) / .006), lean = Math.sin(t * TAU) * .05;
    g.setTransform(.5, 0, 0, .5, 0, 0); g.fillStyle = '#c6ee55'; g.fillRect(0, 0, 720, 480); g.fillStyle = '#17131a22'; for (let x = 12; x < 720; x += 28) for (let y = 12; y < 480; y += 28) { g.beginPath(); g.arc(x, y, 2.6, 0, TAU); g.fill(); }
    g.save(); g.translate(340, 372); g.scale(1 + .05 * hit, 1 - .07 * hit);
    oval(0, -66, 122, 82); fill('#ffdd35'); g.rotate(lean); oval(0, -156, 116, 112); fill('#ffdd35');
    // The band, tied at the back.
    const flap = Math.sin(t * TAU * 2) * 9; way([[-106, -206], [-160, -232 + flap], [-146, -190]]); fill('#ff3b26', 6); way([[-106, -200], [-164, -180 + flap], [-128, -168]]); fill('#ff3b26', 6);
    g.beginPath(); g.moveTo(-108, -198); g.quadraticCurveTo(0, -248, 106, -204); g.lineTo(116, -172); g.quadraticCurveTo(0, -214, -115, -166); g.closePath(); fill('#ff3b26'); g.beginPath(); g.moveTo(-108, -182); g.quadraticCurveTo(0, -230, 108, -188); g.lineWidth = 6; g.strokeStyle = '#fffaf0'; g.stroke();
    oval(-50, -112, 21, 11, -.1); fill('#ff9a5c', 0); for (const x of [-22, 54]) { oval(x, -146, 27, 34); fill('#fffaf0', 6); oval(x + 6, -154 - 8 * high, 11, 17); fill(INK, 0); }
    g.beginPath(); g.moveTo(22, -112); g.quadraticCurveTo(80, -74, 142, -112); g.quadraticCurveTo(100, -128, 22, -112); fill('#f4502f', 6); g.beginPath(); g.moveTo(14, -118); g.quadraticCurveTo(30, -150, 92, -146); g.quadraticCurveTo(156, -142, 152, -126); g.quadraticCurveTo(80, -92, 14, -118); fill('#ff9226', 6); g.restore();
    g.save(); g.translate(340 + side * 20 * Math.sin(half * Math.PI), 95 + 9 * hit - 40 * high); g.rotate(side * half * 3.4 + (t < .5 ? 0 : 3.4)); oval(0, 0, 41, 41 - 5 * hit); fill('#fffaf0'); g.save(); g.clip(); const five = (x, y, r, a) => { way(Array.from({ length: 5 }, (_, n) => [x + Math.cos(a + n / 5 * TAU) * r, y + Math.sin(a + n / 5 * TAU) * r])); fill(INK, 0); }; five(0, 0, 15, -1.57); for (let n = 0; n < 5; n++) { const a = -1.57 + n / 5 * TAU; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 32, Math.sin(a) * 32); line(4); five(Math.cos(a) * 40, Math.sin(a) * 40, 13, a + Math.PI); } g.restore(); oval(0, 0, 41, 41 - 5 * hit); line(); g.restore();
    g.beginPath(); g.roundRect(30, 372, 660, 92, 9); g.fillStyle = INK; g.fill(); g.font = '78px Tall'; g.textAlign = 'center'; g.fillStyle = g.strokeStyle = '#fffaf0'; g.lineWidth = 2.5; g.fillText('WHO DIS?', 360, 446); g.strokeText('WHO DIS?', 360, 446);
  };
});
for (let i = 0; i < 40; i++) { await page.evaluate((n) => window.frame(n), i); await page.screenshot({ path: `${out}/${String(i).padStart(2, '0')}.png` }); }
await browser.close();
