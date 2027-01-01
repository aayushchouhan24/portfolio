// What search engines, AI assistants and everybody without the game read: the story and the projects as plain pages, made from the same words as in the world.
import { readFileSync } from 'node:fs'
import { LINKS, MAIL, SECRETS } from '../src/world/tale.js'
import { STORIES } from './stories.mjs'

const HOME = 'https://aayushchouhan.in', ME = `${HOME}/#me`, PHOTO = `${HOME}/aayush-chouhan.jpg`
const LEFT = ['game-mods', 'deadshot-hacks', 'vdocipher-drm']   // only to be found behind the gate, not under my name in a search
const words = s => s.text.replace(' Open a line to read what happened.', '')   // here every line is open
const all = JSON.parse(readFileSync(new URL('../src/journey/projects.json', import.meta.url), 'utf8')).filter(p => !LEFT.includes(p.id))
const KINDS = { '3d': ['3D and shaders', '立体'], apps: ['Apps and sites', '創造'], ai: ['Artificial minds', '知能'], lib: ['Libraries', '技'], hw: ['Hardware', '機械'], prod: ['Live products', '本番'], sec: ['Security', '侵入'] }   // the chapters of src/journey/plan.js
const safe = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`)
const link = ([name, to]) => `<a href="${safe(to)}">${safe(name)}</a>`, web = list => (list || []).filter(l => /^(https|mailto):/.test(l[1]))
const profiles = LINKS.filter(l => l[0] !== 'Email' && l[0] !== 'Sponsor me').map(l => l[1])

const MORE = [['YouTube', 'https://www.youtube.com/@aayushchouhan24'], ['npm', 'https://www.npmjs.com/~aayushchouhan24'], ['DEV', 'https://dev.to/aayushchouhan24'], ['Instagram (tech)', 'https://www.instagram.com/aayush.x64/']]   // mine too, but only on the plain pages

const person = {
  '@type': 'Person', '@id': ME, name: 'Aayush Chouhan', alternateName: ['Techno Aayush', 'aayushchouhan24'], url: `${HOME}/`, image: PHOTO,
  disambiguatingDescription: 'Developer from Bhopal, Madhya Pradesh, India, who wrote the JavaScript library Shery.js and works at Sheryians Coding School.',
  description: 'Creative developer, software developer and reverse engineer in Bhopal, India. Author of Shery.js, on the core team of Sheryians Coding School.',
  jobTitle: 'Creative Developer', worksFor: { '@type': 'Organization', name: 'Sheryians Coding School', url: 'https://sheryians.com' }, alumniOf: { '@type': 'CollegeOrUniversity', name: 'Oriental Group of Institutes' },
  address: { '@type': 'PostalAddress', addressLocality: 'Bhopal', addressRegion: 'Madhya Pradesh', addressCountry: 'IN' },
  knowsAbout: ['Three.js', 'WebGL', 'GLSL', 'React', 'Node.js', 'Reverse engineering', 'Web security', 'ESP32', 'AI agents'], sameAs: [...profiles, ...MORE.map(l => l[1])],
}
/** What people ask about me, answered in a sentence or two: for the page about me, llms.txt and whoever quotes them. */
const ASKED = [
  ['Who is Aayush Chouhan?', 'Aayush Chouhan is a creative developer and software developer from Bhopal, India. He is the author of the JavaScript effects library Shery.js and works on the core team of Sheryians Coding School.'],
  ['What is Aayush Chouhan known for?', `For Shery.js, which has more than 300 stars on GitHub, for a portfolio that is a multiplayer block world in the browser, and for ${all.length} projects in 3D, AI, web and hardware.`],
  ['What does Aayush Chouhan work with?', 'Three.js, WebGL and GLSL for 3D, React and Node.js for the web, AI agents and tools, and ESP32 boards for hardware. He studied Cyber Security.'],
  ['Where can I see his work?', 'At aayushchouhan.in, which is a world to walk through, and at projects.aayushchouhan.in, where the projects run live. The code is on GitHub as aayushchouhan24.'],
  ['Which profiles are his?', 'aayushchouhan24 on GitHub, LinkedIn, X, YouTube, npm and DEV. On Instagram aayushchouhan_24, and aayush.x64 for tech.'],
]
const asked = { '@type': 'FAQPage', '@id': `${HOME}/about#asked`, about: { '@id': ME }, mainEntity: ASKED.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }
const site = { '@type': 'WebSite', '@id': `${HOME}/#site`, name: 'Aayush Chouhan', url: `${HOME}/`, inLanguage: 'en', author: { '@id': ME } }
const graph = (...list) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': list }).replace(/</g, '\\u003c')}</script>`
const PAGES = {
  index: { path: '/', title: 'Aayush Chouhan | Creative Developer in Bhopal, India', text: 'The portfolio of Aayush Chouhan: a block world in the browser to walk through. Creative developer, software developer and reverse engineer, author of Shery.js, at Sheryians Coding School.', data: [site, person] },
  about: { path: '/about', title: 'About Aayush Chouhan | Creative Developer and Reverse Engineer', text: 'Who Aayush Chouhan is: creative developer from Bhopal, India, core team of Sheryians Coding School, author of Shery.js. His career, tools, security work, hardware and AI projects.', data: [{ '@type': 'ProfilePage', '@id': `${HOME}/about`, url: `${HOME}/about`, name: 'About Aayush Chouhan', isPartOf: { '@id': `${HOME}/#site` }, mainEntity: { '@id': ME } }, site, person, asked] },
  projects: { path: '/projects', title: `${all.length} Projects by Aayush Chouhan | 3D, AI, Web, Hardware`, text: `${all.length} projects by Aayush Chouhan with pictures, live demos and code: Three.js and shaders, AI tools, web apps, npm libraries, ESP32 hardware and security.`, data: [{ '@type': 'CollectionPage', '@id': `${HOME}/projects`, url: `${HOME}/projects`, name: 'Projects by Aayush Chouhan', isPartOf: { '@id': `${HOME}/#site` }, about: { '@id': ME } }, site, person] },
  ...Object.fromEntries(STORIES.map(s => [s.id, { path: `/${s.id}`, title: `${s.title} | Aayush Chouhan`, text: s.text, type: 'article', data: [{ '@type': 'BlogPosting', '@id': `${HOME}/${s.id}`, url: `${HOME}/${s.id}`, headline: s.title, description: s.text, image: `${HOME}/world/${s.view}.webp`, datePublished: s.date, inLanguage: 'en', author: { '@id': ME }, isPartOf: { '@id': `${HOME}/#site` } }, site, person] }])),
}
const head = ({ path, title, text, data, type }) => `<title>${safe(title)}</title>
  <meta name="description" content="${safe(text)}">
  <link rel="canonical" href="${HOME}${path}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta name="author" content="Aayush Chouhan">
  <meta property="og:type" content="${type || (path === '/about' ? 'profile' : 'website')}">
  <meta property="og:site_name" content="Aayush Chouhan">
  <meta property="og:title" content="${safe(title)}">
  <meta property="og:description" content="${safe(text)}">
  <meta property="og:url" content="${HOME}${path}">
  <meta property="og:image" content="${HOME}/preview.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="The block world of Aayush Chouhan, with his statue in front of a village">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:creator" content="@aayushchouhan24">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <meta name="theme-color" content="#0a1130">
  ${graph(...data)}`

const shot = (p, eager) => p.shot ? `<img src="${safe(p.shot)}" alt="${safe(`${p.title}, a project by Aayush Chouhan`)}"${eager ? '' : ' loading="lazy"'} width="640" height="400">` : ''
/** A picture of the world, taken there: public/world. */
const view = (id, alt, eager) => `<img class="view" src="/world/${id}.webp" srcset="/world/${id}-s.webp 800w, /world/${id}.webp 1600w" sizes="(orientation: portrait) 130vw, 100vw" alt="${safe(alt)}" width="1600" height="900"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>`
const rows = list => `<ul class="rows">${list.map(([when, what, where, item, more]) => `<li><img src="/items/${item}.png" alt="" width="16" height="16" loading="lazy"><div><h3>${safe(what)}</h3><p class="when">${safe(when)}${where ? `, ${safe(where)}` : ''}</p>${more ? `<p>${safe(more)}</p>` : ''}</div></li>`).join('')}</ul>`
/** In some rows the first word is the name and the second tells about it; in the career it is the time. */
const named = list => `<ul class="rows">${list.map(([name, what, where, item]) => `<li><img src="/items/${item}.png" alt="" width="16" height="16" loading="lazy"><div><h3>${safe(name)}</h3><p>${safe(what)}</p>${where ? `<p class="when">${safe(where)}</p>` : ''}</div></li>`).join('')}</ul>`
// one day on the island: the ground under each picture has the colour of its hour
const HOURS = ['#4a2f52', '#0f4a78', '#0d5284', '#0c5588', '#0b5486', '#0d4f80', '#114a78', '#5c3142', '#40293c', '#241f38', '#101938', '#0a1130']
const station = (s, i) => {
  const pics = s.pics.map(id => all.find(p => p.id === id)).filter(p => p?.shot).slice(0, 3), Head = i ? 'h2' : 'h1'
  return `<section id="${s.id}" style="--hour:${HOURS[i]}"><div class="place">${view(s.id, `${s.area}: a place in the block world of Aayush Chouhan`, !i)}<div class="sign"><${Head}>${i ? safe(s.area) : 'Aayush Chouhan'}</${Head}><p>${i ? safe(s.title) : 'Creative developer, software developer and reverse engineer in Bhopal, India'}</p></div></div>
<div class="tale"><div class="say">${i ? '' : `<img class="me" src="/aayush-chouhan.jpg" alt="Aayush Chouhan, creative developer from Bhopal, India" width="460" height="460"><h2>${safe(s.title)}</h2>`}<p class="text">${safe(words(s))}</p>${s.facts ? `<ul class="facts">${s.facts.map(([n, of]) => `<li><b>${safe(n)}</b> ${safe(of)}</li>`).join('')}</ul>` : ''}<p class="links">${web(s.links).map(link).join(' ')}</p></div>
${s.rows ? (s.story ? rows : named)(s.rows) : `<div class="pics">${pics.map(p => `<a href="/projects#${p.id}">${shot(p)}${safe(p.title)}</a>`).join('')}</div>`}${s.story ? `<div class="say"><h2>${safe(s.story[0])}</h2></div>${rows(s.story[1])}` : ''}
${s.rows && pics.length ? `<div class="pics row">${pics.map(p => `<a href="/projects#${p.id}">${shot(p)}${safe(p.title)}</a>`).join('')}</div>` : ''}${s.chips ? `<p class="chips">${s.chips.map(safe).join(', ')}</p>` : ''}</div></section>`
}
const work = (p, i) => `<article id="${p.id}">${shot(p, i < 2) || '<span class="none"></span>'}<div><h3>${safe(p.title)}</h3><p class="kind">${safe(p.kind)}</p><p>${safe(p.text)}</p><p class="links">${[['Open it', p.open], ['Code', p.code]].filter(l => l[1]).map(l => `<a href="${safe(l[1])}" aria-label="${safe(`${l[0]}: ${p.title}`)}">${l[0]}</a>`).join(' ')}</p></div></article>`
const kinds = [...new Set(all.map(p => p.cat))], top = `<nav class="top" aria-label="Pages"><a href="/">Play the world</a> <a href="/about">About me</a> <a href="/projects">Projects</a></nav>`
const inline = s => safe(s).replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>')
const told = s => `${top}<main class="read"><div class="place">${view(s.view, 'A place in the block world of Aayush Chouhan', true)}<div class="sign"><h1>${safe(s.title)}</h1></div></div><div class="tell">
${s.body.split('\n\n').map(p => p.startsWith('## ') ? `<h2>${inline(p.slice(3))}</h2>` : p.startsWith('- ') ? `<ul>${p.split('\n').map(l => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>` : `<p>${inline(p)}</p>`).join('\n')}</div></main>`
const BODY = {
  ...Object.fromEntries(STORIES.map(s => [s.id, () => told(s)])),
  about: () => `${top}<main>${SECRETS.map(station).join('\n')}<section id="asked" class="tell"><h2>Questions about me</h2>${ASKED.map(([q, a]) => `<h3>${safe(q)}</h3><p>${safe(a)}</p>`).join('')}</section></main>`,
  projects: () => `${top}<main class="manga"><div class="place">${view('portal', 'The purple gate in the block world of Aayush Chouhan: it leads to the projects', true)}<div class="sign"><h1>Projects</h1><p>${all.length} things Aayush Chouhan has built. In the world they are behind the purple gate.</p></div></div>
<nav class="kinds" aria-label="Chapters">${kinds.map(k => `<a href="#kind-${k}">${safe(KINDS[k][0])}</a>`).join(' ')}</nav>
${kinds.map(k => `<section id="kind-${k}"><h2>${safe(KINDS[k][0])} <span lang="ja" aria-hidden="true">${KINDS[k][1]}</span></h2><div class="works">${all.filter(p => p.cat === k).map(work).join('\n')}</div></section>`).join('\n')}</main>`,
}
const foot = `<footer><p><a class="play" href="/">Come and see me in the world</a></p><p class="links">${STORIES.map(s => link([s.title, `/${s.id}`])).join(' ')}</p><p class="links">${[...LINKS, ...MORE].map(([name, to]) => link([/^(Email|Sponsor)/.test(name) ? name : `Aayush Chouhan on ${name}`, to])).join(' ')}</p></footer>`
/** The same as text, for assistants that ask for it: https://llmstxt.org */
const notes = () => `# Aayush Chouhan\n\n> ${person.description}\n\nPages: [About](${HOME}/about), [Projects](${HOME}/projects), [the block world](${HOME}/)\nStories: ${STORIES.map(s => `[${s.title}](${HOME}/${s.id})`).join(', ')}\n\n## Questions\n\n${ASKED.map(([q, a]) => `### ${q}\n${a}\n`).join('\n')}\nContact: ${MAIL}\nProfiles: ${person.sameAs.join(', ')}\n\n${SECRETS.map(s => `## ${s.area}: ${s.title}\n\n${words(s)}\n${(s.facts || []).map(f => `- ${f.join(' ')}\n`).join('')}${[...(s.rows || []), ...(s.story?.[1] || [])].map(([a, b, c, , more]) => `- ${a}: ${[b, c, more].filter(Boolean).join('. ')}\n`).join('')}`).join('\n')}\n## Projects\n\n${all.map(p => `- [${p.title}](${p.open || p.code || `${HOME}/projects#${p.id}`}): ${p.text}`).join('\n')}\n`

export const FILES = {
  'robots.txt': `User-agent: *\nAllow: /\n\nSitemap: ${HOME}/sitemap.xml\n`,
  'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${Object.values(PAGES).map(p => `<url><loc>${HOME}${p.path}</loc></url>`).join('')}</urlset>\n`,
  'llms.txt': notes(),
}
/** Puts it into a page: at <!--head-->, <!--page-->. */
export const fill = (html, name) => PAGES[name] ? html.replace('<!--head-->', () => head(PAGES[name])).replace('<!--page-->', () => `${BODY[name]?.() || ''}${foot}`) : html
/** For vite: the pages at every start, the files beside them at every build. */
export const pages = { name: 'pages', transformIndexHtml: { order: 'pre', handler: (html, { path }) => fill(html, path.replace(/^\/|\.html$/g, '')) }, generateBundle() { for (const [fileName, source] of Object.entries(FILES)) this.emitFile({ type: 'asset', fileName, source }) } }
