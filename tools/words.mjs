/**
 * What the site says, for whoever does not run its scripts: search engines at first, most AI crawlers, and visitors without JavaScript.
 * All of it is taken from the files that the site itself is made of, so it cannot say anything else. tools/production.mjs puts it
 * into the finished build: the text into index.html, a card for shared links into every project, the sitemap and llms.txt.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dates } from './dates.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'), all = (text, pattern) => [...text.matchAll(pattern)].map((found) => found.slice(1));
const safe = (text) => String(text).replace(/&(?!\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const must = (value, what) => { if (!value?.length) throw new Error(`tools/words.mjs cannot find ${what} any more`); return value; };

/** The site itself is built whenever something about it changes. */
const today = new Date().toISOString().slice(0, 10);
const studies = Object.values(JSON.parse(read('src/work/studies.json')));
/** The projects as folders under /projects. The festivals have none: their designs are in Figma. */
const folders = (study) => study.links.map(([label, href]) => [label, /^\.\/projects\/([^/]+)\/index\.html$/.exec(href)?.[1]]).filter(([, folder]) => folder);
export const projects = studies.flatMap((study) => folders(study).map(([label, folder], _, list) => ({ folder, name: list.length > 1 ? label : study.name, study })));

/** The site itself in pictures (public/pictures), for image search. Nobody who visits the site loads them. */
export const pictures = Object.entries({
  playground: 'The landing: Kaustav Dev in blue letters under a town of toy blocks', landing: 'The landing: a spreadsheet that turns into a playground', 'top-secret': 'The fall, with a red folder marked top secret',
  fall: 'The fall through colourful ribbons and blocks', 'goalkeeper-game': 'About: a penalty game against me in goal', 'design-toolkit': 'Skills: my design toolkit as small drawings',
  work: 'Work: every project has its own cover and colour', 'what-i-can-offer': 'What I can offer', splash: 'The second fall ends in a splash of colour', 'lets-connect': 'The footer: a toy city with a sign that says let’s connect'
}).map(([name, caption]) => ({ path: `pictures/kaustav-dev-${name}.jpg`, caption }));

function facts() {
  const site = read('src/config/site.ts'), index = read('index.html');
  const about = must(/<p className="only-read">([^<{]+)<\/p>/.exec(read('src/components/About.tsx')), 'the text about Kaustav')[1];
  return {
    title: must(/<h1[^>]*>([^<{]+)<\/h1>/.exec(read('src/components/Opening.tsx')), 'the headline')[1], text: must(/<meta name="description" content="([^"]+)"/.exec(index), 'the description')[1],
    about, email: must(/email: '([^']+)'/.exec(site), 'the email address')[1],
    socials: must(all(site, /label: '([^']+)'.*?href: '([^']+)'/g), 'the profiles'), services: must(all(read('src/components/WhatICanOffer.tsx'), /title: '([A-Z]+)'.*?detail: '([^']+)'/g), 'the services'),
    skills: must(all(must(/NAMES *= *\[([^\]]+)\]/.exec(read('src/skills/icons.ts')), 'the skills')[1], /['"]([^'"]+)['"]/g), 'the skills').map(([name]) => name)
  };
}

/** The whole page as plain text with links. React takes its place. */
const capital = (word) => word[0] + word.slice(1).toLowerCase();
export function words() {
  const { title, text, about, email, socials, services, skills } = facts();
  const work = studies.map((study) => `<li><h3>${safe(study.name)}</h3><p>${safe(`${study.type}, ${study.year}. ${study.role}. ${study.line}`)}</p><p>${safe(`The problem: ${study.why.problem}`)}</p><p>${safe(study.note)}</p><p>${(folders(study).length ? folders(study).map(([label, folder]) => [label, `./projects/${folder}/`]) : study.links).map(([label, href]) => `<a href="${safe(href)}">${safe(`${study.name}: ${label}`)}</a>`).join(' ')}</p></li>`).join('');
  return `<main class="words"><h1>${safe(title)}</h1><p>${safe(text)}</p><h2>About me</h2><p>${safe(about)}</p><h2>Work</h2><ul>${work}</ul><h2>What I can offer</h2><ul>${services.map(([name, detail]) => `<li>${capital(name)}: ${safe(detail)}</li>`).join('')}</ul><h2>Skills</h2><p>${safe(skills.join(', '))}</p><h2>Contact</h2><p><a href="mailto:${email}">${email}</a> ${socials.map(([label, href]) => `<a href="${href}">${label}</a>`).join(' ')}</p></main>`;
}

/** The same facts in the form that search engines read (schema.org). */
export function data(site) {
  const { title, text, email, socials, skills } = facts(), name = title.split(',')[0], me = `${site}/#kaustav`;
  const graph = [
    { '@type': 'WebSite', '@id': `${site}/#site`, url: `${site}/`, name, inLanguage: 'en', publisher: { '@id': me } },
    { '@type': 'ProfilePage', '@id': `${site}/#page`, url: `${site}/`, name: title, description: text, dateModified: today, isPartOf: { '@id': `${site}/#site` }, mainEntity: { '@id': me }, image: [{ '@type': 'ImageObject', contentUrl: `${site}/preview.jpg`, caption: text }, ...pictures.map(({ path, caption }) => ({ '@type': 'ImageObject', contentUrl: `${site}/${path}`, caption }))] },
    { '@type': 'Person', '@id': me, name, url: `${site}/`, image: `${site}/preview.jpg`, jobTitle: title.split(', ')[1], email: `mailto:${email}`, address: { '@type': 'PostalAddress', addressLocality: 'Pune', addressCountry: 'IN' }, knowsAbout: skills, sameAs: socials.map(([, href]) => href) },
    ...projects.map((project) => piece(project, site, { '@id': me }))
  ];
  return script({ '@graph': graph });
}
const script = (facts) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...facts }).replace(/</g, '\\u003c')}</script>`;
/** A project, which says of itself that its brand is invented. */
const piece = ({ folder, name, study }, site, creator) => ({ '@type': 'CreativeWork', name, url: `${site}/projects/${folder}/`, description: `${study.line} ${study.note}`, genre: study.type, image: `${site}/projects/${folder}/preview.jpg`, dateCreated: study.year.split(', ').at(-1), dateModified: dates[folder].day, creator });

/** The address of a page and what a shared link to it shows, before the end of its head. `path` is where it lies in the build. */
export function card(html, path, site) {
  const url = `${site}/${path.replace(/index\.html$/, '')}`, title = /<title>([^<]+)<\/title>/.exec(html)?.[1], text = /<meta name="description" content="([^"]+)"/.exec(html)?.[1], picture = path.replace(/[^/]+$/, 'preview.jpg');
  if (html.includes('rel="canonical"') || !title) return html;
  const project = projects.find(({ folder }) => path === `projects/${folder}/index.html`);
  const tags = [['og:type', 'website'], ['og:site_name', 'Kaustav Dev'], ['og:title', title], ['og:description', text], ['og:url', url], ['og:image', existsSync(new URL(`../public/${picture}`, import.meta.url)) && `${site}/${picture}`]].filter(([, value]) => value);
  return html.replace(/\s*<\/head>/, () => `\n<link rel="canonical" href="${url}">\n${tags.map(([name, value]) => `<meta property="${name}" content="${value.replace(/"/g, '&quot;')}">`).join('\n')}\n<meta name="twitter:card" content="summary_large_image">${project ? `\n${script(piece(project, site, { '@type': 'Person', '@id': `${site}/#kaustav`, name: 'Kaustav Dev', url: `${site}/` }))}` : ''}\n</head>`);
}

const pages = () => [['', today, ['preview.jpg', ...pictures.map(({ path }) => path)]], ...projects.map(({ folder }) => [`projects/${folder}/`, dates[folder].day, [`projects/${folder}/preview.jpg`]])];
export const sitemap = (site) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${pages().map(([path, day, images]) => `  <url><loc>${site}/${path}</loc><lastmod>${day}</lastmod>${images.map((image) => `<image:image><image:loc>${site}/${image}</image:loc></image:image>`).join('')}</url>`).join('\n')}\n</urlset>\n`;

/** The same in Markdown, for AI tools (llmstxt.org). */
export function llms(site) {
  const { title, text, email, socials, services, skills } = facts();
  const work = studies.map((study) => { const [folder] = folders(study).map(([, name]) => name); return `- [${study.name}](${folder ? `${site}/projects/${folder}/` : study.links[0][1]}): ${study.type}, ${study.year}. ${study.role}. ${study.line} ${study.note}\n  - The problem: ${study.why.problem}\n${study.why.solve.map(([what, reason]) => `  - How it is solved: ${what}. ${reason}`).join('\n')}\n${study.why.design.map(([what, reason]) => `  - Design: ${what}. ${reason}`).join('\n')}\n${study.why.dropped.map(([what, reason]) => `  - Decided against: ${what}. ${reason}`).join('\n')}\n  - ${study.why.result ?? 'What it does now'}: ${study.why.made.map(([figure, words]) => `${figure} ${words}`).join('. ')}. ${study.why.open}`; });
  return `# ${title}\n\n> ${text}\n\n## Work\n\n${work.join('\n')}\n\n## Services\n\n${services.map(([name, detail]) => `- ${capital(name)}: ${detail}`).join('\n')}\n\n## Skills\n\n${skills.join(', ')}\n\n## Contact\n\n- [Website](${site}/)\n- Email: ${email}\n${socials.map(([label, href]) => `- [${label}](${href})`).join('\n')}\n`;
}
