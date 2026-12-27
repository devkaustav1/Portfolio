// A film that follows the hand: one seek at a time, always to the newest wish. The last still lies underneath, so nothing is ever blank.
import { calm } from '../../../_kit/common.js';
const FPS = 24;
export function film(video, name, frames) {
  const stage = video.parentElement; let want = 0, busy = false, now = -1, held = '', url = ''; const me = { ready: false, at, shape };
  const seek = () => { const f = Math.round(want); if (busy || !me.ready || f === now) return; busy = true; now = f; video.currentTime = (f + .5) / FPS; };
  video.addEventListener('seeked', () => { busy = false; seek(); });
  function at(f) { want = Math.min(frames - 1, Math.max(0, f)); seek(); }
  function shape(s) {
    held = s; me.ready = busy = false; now = -1; stage.style.background = `url(film/${name}-${s}${calm && name === 'above' ? '-still' : ''}.webp) 0 0 / 100% 100%`; if (calm) return;
    const load = async () => {
      // As one piece, so that every host can jump about in it; opened from the disk, the browser reads the file itself.
      let src = `film/${name}-${s}.mp4`; try { const r = await fetch(src); if (r.ok) { const b = await r.blob(); if (held !== s) return; if (url) URL.revokeObjectURL(url); src = url = URL.createObjectURL(b); } } catch { /* file:// */ }
      video.src = src; video.load(); video.addEventListener('loadeddata', async () => { try { await video.play(); video.pause(); } catch { /* it still seeks */ } me.ready = true; seek(); }, { once: true });
    };
    if (name === 'ship') load(); else { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); load(); } }, { rootMargin: '400% 0px' }); io.observe(stage); }
  }
  return me;
}
