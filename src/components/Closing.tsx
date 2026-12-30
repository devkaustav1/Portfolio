import { forwardRef, useEffect, useRef, useState, type CSSProperties } from 'react';
import { SITE } from '../config/site';
import { effects } from '../core/effects';
import type { Trick } from '../closing/antics';
import '../styles/closing.css';

const PAGES = [['about', 'About'], ['skills', 'Skills'], ['work', 'Work'], ['services', 'Services']];
/** What he can be asked for. The three toy blocks at his feet are drawn with the city (src/closing/city.ts); these are the buttons over them, in the same order. */
const TRICKS: [Trick, string][] = [
  ['wave', 'Say hi'], ['flip', 'Backflip'], ['toss', 'Toss the letter']
];
const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' });

/** A toy clock that shows the time in Pune, with the place beside it. */
function Pune() {
  const [now, setNow] = useState(() => clock.format(new Date())), [hour, minute] = now.split(':').map(Number);
  useEffect(() => { const timer = window.setInterval(() => setNow(clock.format(new Date())), 5000); return () => window.clearInterval(timer); }, []);
  return <p className="closing-place">
    <svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="24" cy="23" r="17.500" fill="#c22a1c" /><circle cx="20" cy="21" r="17.500" fill="#fffaf0" /><path className="clock-marks" d="M20 7v1M34 21h-1M20 35v-1M6 21h1" /><path d="M20 21V13.500" transform={`rotate(${hour * 30 + minute / 2} 20 21)`} /><path d="M20 21V10.500" transform={`rotate(${minute * 6} 20 21)`} /></svg>
    <span><b>Pune, India</b> <time>{now} IST</time></span> <span className="closing-degrees">18.5204° N, 73.8567° E</span>
  </p>;
}

const ICONS = {
  in: <><circle cx="33" cy="51" r="6" /><path d="M27.500 62h11v33h-11zM45 62h10.500v4.500c2.200-3.500 6-5.500 10.500-5.500 9 0 13 5.500 13 15V95H68V78.500c0-4.500-1.500-7-5.300-7-4.200 0-6.700 2.800-6.700 7.500v16H45z" /></>,
  camera: <><rect className="is-line" x="26" y="47" width="50" height="50" rx="14" /><circle className="is-line" cx="51" cy="72" r="11.500" /><circle cx="65" cy="58" r="3.800" /></>,
  ball: <><circle className="is-line" cx="51" cy="72" r="26" /><path className="is-line" d="M41 48c10 12 17 28 20 46M26 68c18 1 35-3 45-14M35 92c6-15 22-23 41-18" /></>,
  copy: <path className="is-line" d="M41 62h31v31H41zM60 62V50H29v31h12" />,
  done: <path className="is-line" d="m31 73 14 14 27-30" />
};
/** The block of every profile. */
const LOOKS: Record<string, { icon: keyof typeof ICONS; tone: 'blue' | 'pink' | 'orange' }> = { LinkedIn: { icon: 'in', tone: 'blue' }, Dribbble: { icon: 'ball', tone: 'orange' }, Instagram: { icon: 'camera', tone: 'pink' } };
/** One of the solid blocks that stand on the ground in front of the city: front, lid, side and the shadow it throws. */
function Block({ icon, tone }: { icon: keyof typeof ICONS; tone: 'blue' | 'pink' | 'orange' | 'yellow' }) {
  return <svg className={`closing-block is-${tone}`} viewBox="0 0 124 124" aria-hidden="true">
    <path className="block-shadow" d="M8 118h86l44-9 20-22-44 9z" />
    <g><path className="block-lid" d="M8 34 28 14h86L94 34z" /><path className="block-side" d="M94 34l20-20v82l-20 22z" /><path className="block-front" d="M8 34h86v84H8z" /><g className="block-icon">{ICONS[icon]}</g></g>
  </svg>;
}

/** The address, to write to: in plain type. Its letters hop one after the other. */
const Address = () => <a className="closing-address" href={`mailto:${SITE.email}`} aria-label={SITE.email} data-cursor="Write to me">{[...SITE.email].map((letter, i) => <span key={i} aria-hidden="true" style={{ '--i': i } as CSSProperties}>{letter}</span>)}</a>;

function Copy({ taken }: { taken?: () => void }) {
  const [copied, setCopied] = useState<'' | 'done' | 'failed'>(''), timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = async () => {
    let result: 'done' | 'failed' = 'done'; try { await navigator.clipboard.writeText(SITE.email); } catch { result = 'failed'; }
    setCopied(result); if (result === 'done') { effects.copied(); taken?.(); }
    window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setCopied(''), 2400);
  };
  return <button type="button" className="closing-toy" aria-label="Copy the email address" onClick={copy}><Block icon={copied === 'done' ? 'done' : 'copy'} tone="yellow" /><span aria-hidden="true">{copied === 'done' ? 'Copied' : 'Copy'}</span>
    <span className="only-read" role="status">{copied === 'done' ? 'Email address copied' : copied === 'failed' ? `Copying was blocked. The address is ${SITE.email}` : ''}</span></button>;
}

/**
 * The footer: the edge of the ground that the city stands on. The city itself, with the sign and him in it, is drawn behind this by
 * src/closing; `.closing-room` keeps the space for it free.
 */
export const Closing = forwardRef<HTMLElement, { /** The address has been copied. */ taken?: () => void; /** He is asked for a trick. Without this there are no buttons for it. */ ask?: (trick: Trick) => void }>(function Closing({ taken, ask }, ref) {
  return <>
    <div className="closing-room" aria-hidden="true" />
    <footer className="closing" ref={ref}>
      <h2 className="only-read">Let’s connect</h2>
      {ask && <div className="closing-play" role="group" aria-label="Play with me">{TRICKS.map(([trick, name]) => <button type="button" key={trick} data-trick={trick} data-cursor={name} aria-label={name} onClick={() => ask(trick)} />)}</div>}
      <div className="closing-hello">
        <div className="closing-reach">{SITE.email && <Address />}<div className="closing-toys">
          {SITE.email && <Copy taken={taken} />}
          {SITE.socials.map((link) => <a className="closing-toy" key={link.href} href={link.href} target="_blank" rel="noreferrer" aria-label={`${link.label}, ${link.handle}`}><Block {...LOOKS[link.label]} /><span aria-hidden="true">{link.label}</span></a>)}
        </div></div>
        <nav aria-label="Pages">{PAGES.map(([id, name]) => <a key={id} href={`#${id}`}>{name}</a>)}</nav>
      </div>
      <div className="closing-last">
        <Pune />
        <span className="closing-year">© {new Date().getFullYear()} Kaustav Dev</span>
        <a href="#top" className="closing-top">Back to top <span aria-hidden="true">↑</span></a>
      </div>
    </footer>
  </>;
});
