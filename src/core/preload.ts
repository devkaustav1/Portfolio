import type { SectionId } from './smoothScroll';

/** What has to be there before a section can be shown whole. The rest arrives while the visitor reads. */
const PICTURES: Record<SectionId, string[]> = {
  top: [],
  about: [],
  skills: [],
  work: [],
  services: [],
  contact: []
};
const FONTS: Record<SectionId, string[]> = {
  top: ['20px Anton', '500 20px "Space Grotesk"'],
  about: ['20px Anton', '700 20px "Space Grotesk"'],
  skills: ['20px "Bebas Neue"', '700 20px "Space Grotesk"'],
  work: ['20px "Bebas Neue"', '20px "Space Grotesk"'],
  services: ['20px "Bebas Neue"', '700 20px "Space Grotesk"'],
  contact: ['20px Anton', '700 20px "Space Grotesk"']
};

let open = false, tell = () => {};
/** Settles when the first page is on screen. Whatever that page does not show waits for it, so as not to hold it up. */
export const opened = new Promise<void>((resolve) => { tell = resolve; });
export const isOpen = () => open;
export const openPage = () => { open = true; tell(); };

const picture = (src: string) => new Promise<void>((resolve) => {
  const image = new Image();
  image.src = src;
  // Decoded too, so that drawing it for the first time does not hold up the page.
  image.decode().then(resolve, () => resolve());
});
const pageLoaded = () => new Promise<void>((resolve) => {
  if (document.readyState === 'complete') resolve(); else window.addEventListener('load', () => resolve(), { once: true });
});

/**
 * Loads a section and says how far it is, from 0 to 1. Whatever is missing or too slow
 * never keeps the visitor waiting past `limit` milliseconds.
 */
export function loadSection(id: SectionId, options: { first?: boolean; limit: number }) {
  const jobs: Promise<unknown>[] = [
    ...FONTS[id].map((font) => document.fonts.load(font).catch(() => {})),
    ...PICTURES[id].map(picture)
  ];
  // Only a page that opens further down has to wait for all of it, to find its place.
  if (options.first && id !== 'top') jobs.push(pageLoaded());
  let done = 0, late = false;
  jobs.forEach((job) => void job.then(() => { done++; }));
  window.setTimeout(() => { late = true; }, options.limit);
  return () => late ? 1 : done / jobs.length;
}

/** Whoever asked their browser to save data only gets what they ask for. */
export const saving = () => !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;

/** Fetches what the other sections need while nothing else is going on. */
export function warmSections() {
  if (saving()) return;
  const idle = window.requestIdleCallback || ((run: () => void) => window.setTimeout(run, 1500));
  idle(() => { for (const id of ['about', 'skills', 'work', 'services', 'contact'] as SectionId[]) loadSection(id, { limit: 0 }); });
}
