import { gsap } from 'gsap';
import { useEffect, useRef } from 'react';

interface LiquidButtonProps {
  label: string;
  href: string;
  /** Ink colour of the blob. */
  ink?: string;
}

/**
 * Venom-like magnetic liquid ink CTA ("Let's connect").
 * Nearest contour edge stretches smoothly toward the pointer within 120px
 * while keeping the actual clickable button target rock-solid.
 */
export function LiquidButton({ label, href, ink = '#141414' }: LiquidButtonProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const dropRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const pathEl = pathRef.current;
    const dropEl = dropRef.current;
    const wrapEl = wrapRef.current;
    if (!pathEl || !wrapEl) return;

    const W = 260;
    const H = 116;
    const cx = W / 2;
    const cy = H / 2;
    const rx = 86;
    const ry = 25;

    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let vx = 0;
    let vy = 0;

    const buildBlob = (px: number, py: number, t: number) => {
      const pts: [number, number][] = [];
      const count = 16;
      const pLen = Math.hypot(px, py);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const dx = Math.cos(a);
        const dy = Math.sin(a);
        // Squircle base shaped like a sleek pill button
        const baseX = Math.sign(dx) * Math.pow(Math.abs(dx), 0.72) * rx;
        const baseY = Math.sign(dy) * Math.pow(Math.abs(dy), 0.85) * ry;
        const breathe = Math.sin(t * 2.2 + i * 1.1) * 1.4;
        // Directional stretch toward pointer
        let pull = 0;
        if (pLen > 1) {
          const dot = Math.max(0, (dx * px + dy * py) / pLen);
          pull = Math.pow(dot, 2.6) * Math.min(26, pLen * 0.42);
        }
        pts.push([cx + baseX + dx * (breathe + pull), cy + baseY + dy * (breathe + pull)]);
      }

      // Smooth closed Catmull-Rom-like quadratic spline
      let d = '';
      for (let i = 0; i < count; i++) {
        const p0 = pts[i];
        const p1 = pts[(i + 1) % count];
        const mx = (p0[0] + p1[0]) / 2;
        const my = (p0[1] + p1[1]) / 2;
        if (i === 0) {
          const prev = pts[count - 1];
          d += `M ${(prev[0] + p0[0]) / 2} ${(prev[1] + p0[1]) / 2} `;
        }
        d += `Q ${p0[0].toFixed(1)} ${p0[1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)} `;
      }
      return d + 'Z';
    };

    pathEl.setAttribute('d', buildBlob(0, 0, 0));
    if (reduced || coarse) return;

    const onMove = (e: PointerEvent) => {
      const r = wrapEl.getBoundingClientRect();
      const ox = e.clientX - (r.left + r.width / 2);
      const oy = e.clientY - (r.top + r.height / 2);
      const dist = Math.hypot(ox, oy);
      if (dist < 135) {
        const strength = Math.pow(1 - dist / 135, 1.4);
        targetX = ox * strength * 1.2;
        targetY = oy * strength * 1.1;
      } else {
        targetX = 0;
        targetY = 0;
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    const start = performance.now();
    // It only lives while it can be seen: the bar it is in fades out with the landing and is inert from then on.
    const bar = wrapEl.closest<HTMLElement>('header');
    let onScreen = true;
    const eye = new IntersectionObserver((entries) => { onScreen = entries[entries.length - 1].isIntersecting; });
    eye.observe(wrapEl);

    const tick = () => {
      if (document.hidden || !onScreen || bar?.inert) return;
      const t = (performance.now() - start) / 1000;
      // Elastic spring with subtle overshoot
      vx = (vx + (targetX - curX) * 0.16) * 0.74;
      vy = (vy + (targetY - curY) * 0.16) * 0.74;
      curX += vx;
      curY += vy;

      pathEl.setAttribute('d', buildBlob(curX, curY, t));
      if (dropEl) {
        const mag = Math.hypot(curX, curY);
        const show = mag > 6 ? Math.min(1, (mag - 6) / 14) : 0;
        dropEl.setAttribute('cx', (cx + curX * 1.7 + Math.sign(curX || 1) * 58).toFixed(1));
        dropEl.setAttribute('cy', (cy + curY * 1.35).toFixed(1));
        dropEl.setAttribute('r', (show * 4.8).toFixed(2));
        dropEl.setAttribute('opacity', show.toFixed(2));
      }
    };
    gsap.ticker.add(tick);

    return () => {
      window.removeEventListener('pointermove', onMove);
      eye.disconnect();
      gsap.ticker.remove(tick);
    };
  }, []);

  return (
    <div className="liquid-cta-wrap" ref={wrapRef}>
      <svg className="liquid-cta-svg" viewBox="0 0 260 116" aria-hidden="true">
        <path ref={pathRef} fill={ink} />
        <circle ref={dropRef} fill="#EF3F2F" r="0" opacity="0" />
      </svg>
      <a
        href={href}
        {...(href.startsWith('http') && { target: '_blank', rel: 'noreferrer' })}
        className="liquid-cta-btn"
      >
        {label}
        <span className="liquid-cta-underline" aria-hidden="true" />
      </a>
    </div>
  );
}

