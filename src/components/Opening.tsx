import { useEffect, useRef } from 'react';
import { SHEET, scrollUnit } from '../config/motion';
import { createOpening } from '../landing/opening';
import { glideTo, sectionTop } from '../core/smoothScroll';
import { inTurn } from '../core/turns';
import { LiquidButton } from './LiquidButton';
import '../styles/landing.css';

/** Where the arrow takes him: through the dark, into the first pictures of the fall. Without motion there is no fall, only the next section. */
const down = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? glideTo(sectionTop('about')) : glideTo(scrollUnit() * (SHEET.full - 1), 3);

/** The landing and the first fall. Everything in them is drawn; the page only adds the bar at the top and a real button on the arrow. */
export function Opening() {
  const view = useRef<HTMLDivElement>(null), cue = useRef<HTMLButtonElement>(null), bar = useRef<HTMLElement>(null);
  useEffect(() => inTurn(() => createOpening(view.current!, cue.current!, bar.current!)), []);
  return <>
    <h1 className="only-read">Kaustav Dev, UI/UX and brand designer</h1>
    <div className="landing" ref={view}>
      <button type="button" className="landing-cue" ref={cue} aria-label="Start the fall" onClick={down} />
    </div>
    <header className="hero-topbar" ref={bar}>
      <a className="wordmark" href="#top" aria-label="Kaustav Dev home"><span>KD</span><span className="wordmark-dot" aria-hidden="true" /></a>
      <nav className="hero-nav" aria-label="Primary"><LiquidButton label="Let’s connect" href="#contact" /></nav>
    </header>
  </>;
}
