import { useEffect } from 'react';
import { About } from './components/About';
import { GlobalMenu } from './components/GlobalMenu';
import { Opening } from './components/Opening';
import { PageTransition, goToSection } from './components/PageTransition';
import { ScrollRail } from './components/ScrollRail';
import { SelectedWork } from './components/SelectedWork';
import { SiteCursor } from './components/SiteCursor';
import { WhatICanOffer } from './components/WhatICanOffer';
import { stageHeight } from './config/motion';
import { jumpTo, keepPlace, startSmoothScroll, type SectionId } from './core/smoothScroll';
import { startSoundscape } from './core/soundscape';
import { inTurn } from './core/turns';
import './styles/services.css';
import './styles/work-menu.css';
import './styles/navigation.css';

const SECTIONS: SectionId[] = ['about', 'skills', 'work', 'services', 'contact'];
const inAddress = () => SECTIONS.find((id) => id === window.location.hash.slice(1));

function App() {
  useEffect(() => inTurn(startSmoothScroll), []);
  useEffect(() => inTurn(keepPlace), []);
  useEffect(() => inTurn(startSoundscape), []);
  useEffect(() => {
    const first = inTurn(() => { const id = inAddress(); if (id) jumpTo(id); });
    const travel = () => { const id = inAddress(); if (id) goToSection(id); };
    // Links to a section travel behind the page transition, not through every scene on the way.
    const click = (event: MouseEvent) => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const id = (event.target as Element).closest?.('a[href^="#"]')?.getAttribute('href')?.slice(1) as SectionId | undefined;
      if (!id || !(SECTIONS.includes(id) || (id === 'top' && window.scrollY > stageHeight()))) return;
      event.preventDefault(); event.stopPropagation();
      if (inAddress() !== id) window.history.pushState(null, '', id === 'top' ? window.location.pathname + window.location.search : `#${id}`);
      goToSection(id);
    };
    window.addEventListener('hashchange', travel); document.addEventListener('click', click, true);
    return () => { first(); window.removeEventListener('hashchange', travel); document.removeEventListener('click', click, true); };
  }, []);

  // The order counts: the opening has to be there before the loader sets it.
  return <>
    <main>
      <div className="hero-scroll-track">
        <section className="hero-stage" aria-label="Kaustav Dev">
          <Opening />
          <About />
          <SelectedWork />
        </section>
      </div>
      <WhatICanOffer />
    </main>
    <ScrollRail />
    <SiteCursor />
    <GlobalMenu />
    <PageTransition />
  </>;
}
export default App;
