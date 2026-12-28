import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject, type SyntheticEvent } from 'react';
import { effects } from '../core/effects';
import { saving } from '../core/preload';
import { choices, type StudyData } from '../work/pictures';
import { prepareSheets, startSheets, type Sheets } from '../work/sheets';
import '../styles/study.css';

export interface Picture { src: string; alt: string; size: number[] }
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const there = (event: SyntheticEvent) => event.currentTarget.closest('figure')!.classList.add('is-there');
const CHAPTERS: [key: string, title: string][] = [['idea', 'Idea'], ['process', 'Process'], ['breakdown', 'Breakdown'], ['system', 'Design system'], ['screens', 'Screens'], ['end', 'Outcome']];

/** Every recording is packed twice or three times (projects/_kit/films.py). A browser takes the first kind that it can play, and the last one plays everywhere. */
const packs = (wide: number) => [['-av1', 'av01.0.05M.08'], [wide > 800 && innerWidth < 900 ? '-small' : '', 'avc1.640028']];

/** A silent recording. It is only fetched once it can be seen, plays while it is, and can be stopped. */
function Film({ src, poster, label, size, plain }: { src: string; poster: string; label: string; size: number[]; plain: boolean }) {
  const video = useRef<HTMLVideoElement>(null), [playing, setPlaying] = useState(false), stopped = useRef(calm() || saving());
  useEffect(() => {
    const el = video.current!;
    const watch = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) el.pause(); else if (!stopped.current) el.play().catch(() => {}); }, { threshold: 0.2 });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const toggle = () => { const el = video.current!; stopped.current = !el.paused; effects.film(el.paused); if (el.paused) el.play().catch(() => {}); else el.pause(); };
  return <><video ref={video} poster={plain ? poster : undefined} data-src={poster} width={size[0]} height={size[1]} muted loop playsInline preload="none" aria-label={label} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}>{packs(size[0]).map(([pack, codec]) => <source key={pack} src={src.replace('.mp4', `${pack}.mp4`)} type={`video/mp4; codecs="${codec}"`} />)}</video><button type="button" className="case-play" onClick={toggle} aria-label={`${playing ? 'Pause' : 'Play'}: ${label}`}><i className={playing ? 'is-pause' : ''} /></button></>;
}

interface Props { slug: string; study: StudyData; art: ReactNode; next: ReactNode; nextColours: CSSProperties; scroller: RefObject<HTMLDialogElement>; zoom: (picture: Picture | null) => void }

/** One project: large tiles on the left, a narrow column of facts on the right that stays in place. */
export function Study({ slug, study, art, next, nextColours, scroller, zoom }: Props) {
  // `plain`: the page shows its own pictures, because the sheets cannot run here.
  const sheets = useRef<Sheets | null>(null), root = useRef<HTMLDivElement>(null), [on, setOn] = useState(0), [plain, setPlain] = useState(false), base = `./assets/work/${slug}/`;
  const list = CHAPTERS.filter(([key]) => key === 'process' || study.gallery.some(([chapter]) => chapter === key));

  // The chapter that fills most of the screen is the open one.
  useEffect(() => {
    const el = scroller.current!, parts = Array.from(root.current!.querySelectorAll<HTMLElement>('.case-chapter'));
    let waiting = 0;
    const read = () => { waiting = 0; const line = innerHeight * 0.42; let now = 0; parts.forEach((part, i) => { if (part.getBoundingClientRect().top < line) now = i; }); setOn(now); };
    const scroll = () => { waiting ||= requestAnimationFrame(read); };
    el.addEventListener('scroll', scroll, { passive: true }); addEventListener('resize', scroll);
    return () => { cancelAnimationFrame(waiting); el.removeEventListener('scroll', scroll); removeEventListener('resize', scroll); };
  }, [scroller]);

  // The tiles are sheets that unroll as they come in. If the graphics card is gone, the page's own pictures are bent instead, and it is asked again a few times.
  const [round, setRound] = useState(0);
  useEffect(() => {
    let wait = 0, asked = 0; const next = () => setRound((n) => n + 1), again = () => { if (asked++ < 6) wait = window.setTimeout(() => prepareSheets() ? next() : again(), 1500 * asked); };
    const run = sheets.current = startSheets(scroller.current!, root.current!, () => { setPlain(true); next(); });
    setPlain(!run || run.bare);
    if (run?.bare) again();
    return () => { clearTimeout(wait); sheets.current = null; run?.stop(); };
  }, [scroller, round]);

  const jump = useCallback((i: number) => { const el = scroller.current!, part = root.current!.querySelectorAll<HTMLElement>('.case-chapter')[i]; const top = i ? el.scrollTop + part.getBoundingClientRect().top - 12 : 0; if (sheets.current) sheets.current.scrollTo(top); else el.scrollTo({ top, behavior: calm() ? 'auto' : 'smooth' }); }, [scroller]);

  const tile = ([, kind, file, caption, width]: string[]) => {
    const size = study.size[file], alt = `${study.name}: ${caption}`, src = `${base}${file}.webp`;
    return <figure className={`case-tile is-${kind}${width ? ` is-${width}` : ''}`} key={kind + file} style={{ '--ratio': `${size[0]} / ${size[1]}` } as CSSProperties}>
      {kind.startsWith('film') ? <Film src={`${base}${file}.mp4`} poster={`${base}${file === 'walkthrough' ? 'poster' : `${file}-poster`}.webp`} label={alt} size={size} plain={plain} />
        : <button type="button" onClick={() => zoom({ src, alt, size })} aria-label={`Enlarge: ${caption}`}><img loading="lazy" decoding="async" data-src={src} {...(plain ? { ...choices(src, size[0], !!width), src } : {})} width={size[0]} height={size[1]} alt={alt} onLoad={there} onError={there} /></button>}
    </figure>;
  };

  const { problem, fact: [figure, words, source, url], solve, design, dropped, made, open, result } = study.why;
  const reasons = (title: string, list: string[][]) => <div className="case-choices"><h3>{title}</h3><dl>{list.map(([what, reason]) => <div key={what}><dt>{what}</dt><dd>{reason}</dd></div>)}</dl></div>;
  /** The part that is there to be read. */
  const process = <>
    <div className="case-problem"><h3>The problem</h3><p>{problem}</p></div>
    {figure && <div className="case-study"><h3>Background study</h3><b>{figure.split(' ')[0]}{figure.includes(' ') && <small> {figure.split(' ').slice(1).join(' ')}</small>}</b><div><p>{words}</p>{url && <a href={url} target="_blank" rel="noreferrer">{source}</a>}</div></div>}
    {reasons('How I solve it', solve)}
    {reasons('What the design does for that', design)}
    <h3 className="case-heading">What I decided against</h3>
    {dropped.map(([what, reason, file]) => <div className="case-dropped" key={what}>{file ? tile(['process', 'early', file, what, 'half']) : <p className="case-struck" aria-hidden="true"><s>{what}</s></p>}<h4 className={file ? undefined : 'only-read'}>{what}</h4><p>{reason}</p></div>)}
  </>;
  const outcome = <div className="case-made"><h3>{result ?? 'What it does now'}</h3><ul>{made.map(([figure, words]) => <li key={words}><b>{figure}</b><span>{words}</span></li>)}</ul><p>{open}</p></div>;

  return <div className={`case ${plain ? 'is-plain' : ''}`} ref={root}>
    <div className="project-art">{art}</div>
    <header className="case-panel">
      <div className="case-head"><h2 className="project-title" aria-label={study.name}><span aria-hidden="true">{Array.from(study.name, (letter, i) => <i key={i}>{letter === ' ' ? '\u00a0' : letter}</i>)}</span></h2><p className="case-line">{study.line}</p></div>
      <dl className="project-facts">{([['Client', study.client], ['Year', study.year], ['Type', study.type], ['Role', study.role]] as const).map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
      <nav className="case-index" aria-label="Chapters">{list.map(([key, title], i) => <button type="button" key={key} aria-current={i === on ? 'true' : undefined} onClick={() => jump(i)}><b>{title}</b><span><em>{study.panel[key]}</em></span></button>)}</nav>
      {study.links.length > 0 && <div className="case-links">{study.links.length > 2 && <small>Open</small>}{study.links.map(([label, url]) => <a key={url} href={url} target="_blank" rel="noreferrer">{label}<i aria-hidden="true">↗</i></a>)}</div>}
      <p className="case-note">{study.note}</p>
    </header>
    <div className="case-media">
      {list.map(([key, title]) => <section className="case-chapter" key={key} aria-label={title}>
        <p className="case-label"><b>{title}</b>{study.panel[key]}</p>
        {key === 'process' ? process : key === 'end' ? outcome : null}
        {study.gallery.filter(([chapter]) => chapter === key).map(tile)}
      </section>)}
      <div className="case-tile is-next" style={nextColours}>{next}</div>
    </div>
  </div>;
}
