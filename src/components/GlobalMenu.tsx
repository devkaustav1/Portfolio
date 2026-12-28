import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { inTurn } from '../core/turns';
import { gsap } from 'gsap';
import { PART2_STAGES, SECTION_AT, scrollUnit, stageHeight } from '../config/motion';
import type { SectionId } from '../core/smoothScroll';
import { goToSection } from './PageTransition';
import { soundManager } from '../core/SoundManager';

const items = ['HOME', 'ABOUT', 'WORK', 'SKILLS', 'SERVICES', 'CONTACT'];
const targets: SectionId[] = ['top', 'about', 'work', 'skills', 'services', 'contact'];
/** The film beside each word, by its number in assets/ducks. */
const FILMS = [0, 5, 1, 2, 3, 4];
const closedClip = 'polygon(0% 0%, 100% 0%, 100% 0%, 0% 0%)', closed = { clipPath: closedClip, visibility: 'hidden' } as const;
const openClip = 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)';

/** The little films beside the words only play under a mouse, so only then are they fetched: as soon as it comes near the button. */
const HOVERS = matchMedia('(hover: hover) and (pointer: fine)').matches;
/** Each letter carries its double below, so the word can roll over on hover. */
const roll = (word: string) => Array.from(word, (letter, i) => <i key={i} data-letter={letter} style={{ '--i': i } as React.CSSProperties}>{letter}</i>);

export function GlobalMenu() {
  const [near, setNear] = useState(false);
  const [open, setOpen] = useState(false);
  const [onArtwork, setOnArtwork] = useState(false);
  const [sound, setSound] = useState(soundManager.isEnabled());
  const [available, setAvailable] = useState<boolean[]>([]);
  const root = useRef<HTMLElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const wasOpen = useRef(false);
  const reduced = useRef(false);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const hoverTweens = useRef<(gsap.core.Timeline | null)[]>([]);

  useLayoutEffect(() => inTurn(() => {
    const node = root.current;
    if (!node) return;
    reduced.current = matchMedia('(prefers-reduced-motion: reduce)').matches;
    gsap.set(node, { clipPath: closedClip, visibility: 'hidden' });
    const ctx = gsap.context(() => {
      timeline.current = gsap.timeline({ paused: true, onReverseComplete: () => {
        const main = document.querySelector('main');
        if (main) main.inert = false;
        document.body.style.overflow = '';
        gsap.set(node, { visibility: 'hidden' });
        videos.current.forEach((video) => video?.pause());
        opener.current?.focus({ preventScroll: true });
      }});
      timeline.current.set(node, { visibility: 'visible' })
        // Never zero: a timeline without length does not report that it has closed.
        .to(node, { clipPath: openClip, duration: reduced.current ? 0.01 : 0.8, ease: 'power3.inOut' }, 0);
      // Without motion the words are simply there.
      if (!reduced.current) timeline.current.fromTo('.global-menu-label', { yPercent: 105, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7, stagger: 0.06, ease: 'power4.out' }, 0.12)
        .fromTo('.global-menu-meta', { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }, 0.2);
    }, node);
    return () => { ctx.revert(); timeline.current = null; document.body.style.overflow = ''; const main = document.querySelector('main'); if (main) main.inert = false; };
  }), []);
  useEffect(() => {
    if (root.current) root.current.inert = !open;
    if (open) {
      setAvailable(targets.map((id) => id === 'top' || !!document.getElementById(id)));
      const main = document.querySelector('main'); if (main) main.inert = true;
      document.body.style.overflow = 'hidden';
      window.dispatchEvent(new CustomEvent('portfolio-menu', { detail: true }));
      gsap.set(root.current, { visibility: 'visible' });
      timeline.current?.play();
      opener.current?.focus({ preventScroll: true });
      wasOpen.current = true;
    } else if (wasOpen.current) {
      window.dispatchEvent(new CustomEvent('portfolio-menu', { detail: false }));
      timeline.current?.reverse();
    }
  }, [open]);
  useEffect(() => { setSound(soundManager.isEnabled()); return soundManager.subscribe(setSound); }, []);
  // The sound button stands beside this one, however wide its word is.
  useEffect(() => {
    const button = opener.current!, watch = new ResizeObserver(() => button.parentElement!.style.setProperty('--menu-width', `${button.offsetWidth}px`));
    watch.observe(button); return () => watch.disconnect();
  }, []);
  // Give the trigger its own background while it sits on top of artwork.
  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      const track = document.querySelector('.hero-scroll-track');
      const section = document.getElementById('services'), under = section?.dataset.under;
      const services = section?.getBoundingClientRect();
      const at = track ? -track.getBoundingClientRect().top / scrollUnit() : 0;
      const [about, work] = ['about', 'work'].map((id) => document.getElementById(id)?.getBoundingClientRect()), within = (box?: DOMRect) => !!box && box.top < 40 && box.bottom > 60;
      const onFilm = reduce.matches ? within(work) || within(about) : at > 0.12 && (at < SECTION_AT.work || under === 'work'); // film, the skill cards, and the colours of Work
      const onDemo = !!services && under !== 'work' && (under === 'board' || window.innerWidth > window.innerHeight) && services.top < 40 && services.bottom > 60;
      const end = document.getElementById('contact'), fall = reduce.matches ? 0 : PART2_STAGES - 0.03;
      const onFall = !!end && end.getBoundingClientRect().top - (parseFloat(end.style.scrollMarginTop) || 0) < stageHeight() * fall + 40;
      setOnArtwork(onFilm || onDemo || onFall);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    window.addEventListener('services-under', update);
    return () => { window.removeEventListener('services-under', update); window.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, []);
  useLayoutEffect(() => inTurn(() => {
    const button = opener.current;
    if (!button) return;
    const menuLabel = button.querySelector('.global-menu-trigger-open');
    const closeLabel = button.querySelector('.global-menu-trigger-close');
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.22;
    gsap.to(menuLabel, { yPercent: open ? -100 : 0, opacity: open ? 0 : 1, duration, ease: 'power3.out', overwrite: true });
    gsap.to(closeLabel, { yPercent: open ? 0 : 100, opacity: open ? 1 : 0, duration, ease: 'power3.out', overwrite: true });
    return () => { gsap.killTweensOf([menuLabel, closeLabel]); };
  }), [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setOpen(false); }
      if (event.key === 'Tab' && root.current) {
        const controls = [opener.current, opener.current?.nextElementSibling as HTMLButtonElement, ...Array.from(root.current.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))].filter((button): button is HTMLButtonElement => !!button);
        const first = controls[0], last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [open]);
  /** The menu closes unseen while the transition covers it. */
  const travel = (id: SectionId) => goToSection(id, () => { setOpen(false); timeline.current?.reverse().totalProgress(0); });
  const hover = (index: number, active: boolean) => {
    const row = root.current?.querySelectorAll<HTMLElement>('.global-menu-item')[index];
    const video = videos.current[index];
    if (!row || !video || !HOVERS) return;
    hoverTweens.current[index]?.kill();
    const wrap = row.querySelector('.global-menu-video');
    const label = row.querySelector('.global-menu-word');
    if (active && !reduced.current) void video.play().catch(() => {});
    const w = Math.min(row.clientHeight * 1.5, window.innerWidth * 0.22);
    hoverTweens.current[index] = gsap.timeline({ onComplete: () => { if (!active) { video.pause(); video.currentTime = 0; } } })
      .to(wrap, { opacity: active ? 1 : 0, scale: active ? 1 : 0.85, duration: reduced.current ? 0 : 0.35, ease: 'power4.out' }, 0)
      .to(label, { x: active ? w + 10 : 0, duration: reduced.current ? 0 : 0.35, ease: 'power4.out' }, 0);
  };
  return <div className="global-menu-shell" role={open ? 'dialog' : undefined} aria-modal={open ? true : undefined} aria-label={open ? 'Navigation menu' : undefined}>
    <button ref={opener} className={`global-menu-trigger ${onArtwork && !open ? 'is-on-artwork' : ''}`} aria-haspopup="dialog" aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'} onPointerEnter={() => setNear(HOVERS)} onFocus={() => setNear(HOVERS)} onClick={() => setOpen(!open)} onPointerMove={(event) => {
      if (event.pointerType !== 'mouse' || reduced.current) return;
      // Leans a few pixels towards the pointer. CSS smooths the way there and back.
      const el = event.currentTarget, box = el.getBoundingClientRect();
      el.style.translate = `${((event.clientX - box.left) / box.width - 0.5) * 12}px ${((event.clientY - box.top) / box.height - 0.5) * 10}px`;
    }} onPointerLeave={(event) => { event.currentTarget.style.translate = ''; }}><span className="global-menu-trigger-labels" aria-hidden="true"><span className="global-menu-trigger-open">{roll('Menu')}</span><span className="global-menu-trigger-close">{roll('Close')}</span></span><span className="global-menu-trigger-icon" aria-hidden="true" /></button>
    <button type="button" className={`sound-toggle ${sound ? 'is-on' : ''} ${onArtwork && !open ? 'is-on-artwork' : ''}`} aria-label="Sound" aria-pressed={sound} onClick={() => soundManager.toggle()}><i /><i /><i /><i /></button>
    <section ref={root} className="global-menu" style={closed}>
      <div className="global-menu-logo global-menu-meta"><button className="wordmark" aria-label="Kaustav Dev, home" onClick={() => travel('top')}><span>KD</span><span className="wordmark-dot" aria-hidden="true" /></button></div>
      <nav aria-label="Main navigation" className="global-menu-links">
        {[items.slice(0, 3), items.slice(3)].map((group, col) => <div className="global-menu-column" key={col}>{group.map((label, k) => {
          const i = col ? k + 3 : k;
          return <div className="global-menu-mask" key={label}><div className="global-menu-label"><button className="global-menu-item" disabled={available[i] === false} onPointerEnter={() => hover(i, true)} onPointerLeave={() => hover(i, false)} onFocus={() => hover(i, true)} onBlur={() => hover(i, false)} onClick={() => travel(targets[i])}>
            <span className="global-menu-video"><video ref={(el) => { videos.current[i] = el; }} src={near ? `./assets/ducks/${FILMS[i]}.mp4` : undefined} poster={near ? `./assets/ducks/${FILMS[i]}.webp` : undefined} muted loop playsInline preload="auto" /></span><span className="global-menu-word">{label}</span>
          </button></div></div>;
        })}</div>)}
      </nav>
      <div className="global-menu-base global-menu-meta"><span>© {new Date().getFullYear()}</span><span>PUNE, INDIA</span></div>
    </section>
  </div>;
}
