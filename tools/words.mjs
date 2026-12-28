/**
 * What the site says, for whoever does not run its scripts: search engines at first, most AI crawlers, and visitors without JavaScript.
 * All of it is taken from the files that the site itself is made of, so it cannot say anything else. tools/production.mjs puts it
 * into the finished build: the text into index.html, a card for shared links into every project, and the sitemap.
 */
import { existsSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'), all = (text, pattern) => [...text.matchAll(pattern)].map((found) => found.slice(1));
const safe = (text) => String(text).replace(/&(?!\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const must = (value, what) => { if (!value?.length) throw new Error(`tools/words.mjs cannot find ${what} any more`); return value; };

const studies = Object.values(JSON.parse(read('src/work/studies.json')));
/** The projects as folders under /projects. The festivals have none: their designs are in Figma. */
const folders = (study) => study.links.map(([label, href]) => [label, /^\.\/projects\/([^/]+)\/index\.html$/.exec(href)?.[1]]).filter(([, folder]) => folder);
export const projects = studies.flatMap((study) => folders(study).map(([label, folder], _, list) => ({ folder, name: list.length > 1 ? label : study.name, study })));

function facts() {
  const site = read('src/config/site.ts'), index = read('index.html');
  // How he got here, without the day job of the last sentence: search engines took that for his title.
  const about = must(/<p className="only-read">([^<{]+)<\/p>/.exec(read('src/components/About.tsx')), 'the text about Kaustav')[1].replace(/ Today he is .*$/, '');
  return {
    title: must(/<h1[^>]*>([^<{]+)<\/h1>/.exec(read('src/components/Opening.tsx')), 'the headline')[1], text: must(/<meta name="description" content="([^"]+)"/.exec(index), 'the description')[1],
    about, email: must(/email: '([^']+)'/.exec(site), 'the email address')[1],
    socials: must(all(site, /label: '([^']+)'.*?href: '([^']+)'/g), 'the profiles'), services: must(all(read('src/components/WhatICanOffer.tsx'), /title: '([A-Z]+)'.*?detail: '([^']+)'/g), 'the services'),
    skills: must(all(must(/NAMES *= *\[([^\]]+)\]/.exec(read('src/skills/icons.ts')), 'the skills')[1], /['"]([^'"]+)['"]/g), 'the skills').map(([name]) => name)
  };
}

/** The whole page as plain text with links. React takes its place. */
export function words() {
  const { title, text, about, email, socials, services, skills } = facts(), capital = (word) => word[0] + word.slice(1).toLowerCase();
  const work = studies.map((study) => `<li><h3>${safe(study.name)}</h3><p>${safe(`${study.type}, ${study.year}. ${study.role}. ${study.line}`)}</p><p>${safe(study.note)}</p><p>${(folders(study).length ? folders(study).map(([label, folder]) => [label, `./projects/${folder}/`]) : study.links).map(([label, href]) => `<a href="${safe(href)}">${safe(`${study.name}: ${label}`)}</a>`).join(' ')}</p></li>`).join('');
  return `<main class="words"><h1>${safe(title)}</h1><p>${safe(text)}</p><h2>About me</h2><p>${safe(about)}</p><h2>Work</h2><ul>${work}</ul><h2>What I can offer</h2><ul>${services.map(([name, detail]) => `<li>${capital(name)}: ${safe(detail)}</li>`).join('')}</ul><h2>Skills</h2><p>${safe(skills.join(', '))}</p><h2>Contact</h2><p><a href="mailto:${email}">${email}</a> ${socials.map(([label, href]) => `<a href="${href}">${label}</a>`).join(' ')}</p></main>`;
}

/** The same facts in the form that search engines read (schema.org). */
export function data(site) {
  const { title, text, email, socials, skills } = facts(), name = title.split(',')[0], me = `${site}/#kaustav`;
  const graph = [
    { '@type': 'WebSite', '@id': `${site}/#site`, url: `${site}/`, name, inLanguage: 'en', publisher: { '@id': me } },
    { '@type': 'ProfilePage', '@id': `${site}/#page`, url: `${site}/`, name: title, description: text, isPartOf: { '@id': `${site}/#site` }, mainEntity: { '@id': me } },
    { '@type': 'Person', '@id': me, name, url: `${site}/`, image: `${site}/preview.jpg`, jobTitle: title.split(', ')[1], email: `mailto:${email}`, address: { '@type': 'PostalAddress', addressLocality: 'Pune', addressCountry: 'IN' }, knowsAbout: skills, sameAs: socials.map(([, href]) => href) },
    ...projects.map(({ folder, name: project, study }) => ({ '@type': 'CreativeWork', name: project, url: `${site}/projects/${folder}/`, description: `${study.line} ${study.note}`, dateCreated: study.year.split(', ').at(-1), creator: { '@id': me } }))
  ];
  return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;
}

/** The address of a page and what a shared link to it shows, before the end of its head. `path` is where it lies in the build. */
export function card(html, path, site) {
  const url = `${site}/${path.replace(/index\.html$/, '')}`, title = /<title>([^<]+)<\/title>/.exec(html)?.[1], text = /<meta name="description" content="([^"]+)"/.exec(html)?.[1], picture = path.replace(/[^/]+$/, 'preview.jpg');
  if (html.includes('rel="canonical"') || !title) return html;
  const tags = [['og:type', 'website'], ['og:site_name', 'Kaustav Dev'], ['og:title', title], ['og:description', text], ['og:url', url], ['og:image', existsSync(new URL(`../public/${picture}`, import.meta.url)) && `${site}/${picture}`]].filter(([, value]) => value);
  return html.replace(/\s*<\/head>/, `\n<link rel="canonical" href="${url}">\n${tags.map(([name, value]) => `<meta property="${name}" content="${value.replace(/"/g, '&quot;')}">`).join('\n')}\n<meta name="twitter:card" content="summary_large_image">\n</head>`);
}

export const sitemap = (site) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...projects.map(({ folder }) => `projects/${folder}/`)].map((path) => `  <url><loc>${site}/${path}</loc></url>`).join('\n')}\n</urlset>\n`;
