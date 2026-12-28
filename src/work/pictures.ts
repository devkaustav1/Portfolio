import data from './studies.json';

export interface StudyData {
  name: string; client: string; type: string; role: string; year: string; line: string; note: string;
  /** The reasoning: the problem that is solved, one figure from the background study (and its source) if there is one, how it is solved, what the design does for that, what was decided against and why (with its picture), and what came out of it. `result` is there if the site went live. */
  why: { problem: string; fact: string[]; solve: string[][]; design: string[][]; dropped: string[][]; made: string[][]; open: string; result?: string };
  /** One short sentence for each chapter. */
  panel: Record<string, string>;
  /** chapter, kind, file, caption, and 'half' for a tile that shares its row */
  gallery: string[][]; size: Record<string, number[]>; links: string[][];
}
/** The case studies by project name. They are written in projects/_kit/studies.json, which also makes the long documents. */
export const STUDIES: Record<string, { slug: string; study: StudyData }> = Object.fromEntries(Object.entries(data).map(([slug, study]) => [study.name, { slug, study: study as unknown as StudyData }]));

/** Every picture is there in its full width and, if it has more than that, in these (projects/_kit/publish.py). */
const WIDTHS = [700, 1100];
const named = (src: string, width: number) => src.replace('.webp', `-${width}.webp`);
/** The smallest file that is still sharp when it is shown `pixels` wide. */
export const fileFor = (src: string, pixels: number, full: number) => { const width = WIDTHS.find((width) => width < full && width >= pixels * 0.92); return width ? named(src, width) : src; };
/** The same choice, left to the browser. A phone does not need every one of its pixels: two to the point are enough. */
export const choices = (src: string, full: number, half: boolean) => ({
  srcSet: [...WIDTHS.filter((width) => width < full).map((width) => `${named(src, width)} ${width}w`), `${src} ${full}w`].join(', '),
  sizes: `(max-width: 599px) 66vw, (max-width: 899px) ${half ? 50 : 100}vw, ${half ? 36 : 72}vw`
});
/** The first picture of a project, as wide as its page is going to show it. */
export function firstPicture(name: string) {
  const { slug, study } = STUDIES[name], file = study.gallery[0], full = study.size[file[2]][0], column = innerWidth < 900 ? innerWidth - 20 : innerWidth - Math.max(300, Math.min(480, innerWidth * 0.27)) - 24;
  return fileFor(`./assets/work/${slug}/${file[2]}.webp`, pixelsFor(file[4] && innerWidth > 599 ? column / 2 : column, file[1] === 'mock'), full);
}
/** Real pixels for a tile. A mockup is shown a little larger than its tile, to slide inside it. */
export const pixelsFor = (width: number, slides: boolean) => width * Math.min(devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 1.75 : 2) * (slides ? 1.09 : 1);
