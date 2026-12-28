import { useEffect, useRef } from 'react';
import { createAbout } from '../about/game';
import { inTurn } from '../core/turns';
import '../styles/about.css';

/** The blank sheet of the folder. On it stands his story in three panels, each of them a game against him; all of it is drawn in src/about. */
export function About() {
  const root = useRef<HTMLElement>(null), host = useRef<HTMLDivElement>(null), words = useRef<HTMLDivElement>(null), line = useRef<HTMLParagraphElement>(null), hint = useRef<HTMLParagraphElement>(null), tag = useRef<HTMLParagraphElement>(null);
  useEffect(() => inTurn(() => createAbout(root.current!, { host: host.current!, words: words.current!, line: line.current!, hint: hint.current!, tag: tag.current! })), []);
  return <section className="about" id="about" aria-label="About me" ref={root}>
    <div className="about-board" ref={host} aria-hidden="true" />
    <p className="about-label"><span>01 &nbsp; / &nbsp; ABOUT</span></p>
    <div className="about-words" ref={words}>
      <h2 className="only-read">About me</h2>
      <p className="about-line" ref={line} />
      <p className="only-read" ref={hint} aria-live="polite" />
    </div>
    <p className="only-read">He has played table tennis since childhood, then became a goalkeeper, a graphic designer, and in college a UI/UX designer. Today he is an analyst, and designs at night.</p>
    <p className="about-tag" ref={tag} aria-hidden="true">About me</p>
  </section>;
}
