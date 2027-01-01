// The pages for search engines: everything is in them, the data in them can be read, and what stays out stays out.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { FILES, fill } from '../tools/pages.mjs'
import { SECRETS } from '../src/world/tale.js'
import { STORIES } from '../tools/stories.mjs'

for (const name of ['index', 'about', 'projects', ...STORIES.map(s => s.id)]) {
  const html = fill(readFileSync(new URL(`../${name}.html`, import.meta.url), 'utf8'), name), one = re => { const all = [...html.matchAll(re)]; assert.equal(all.length, 1, `${name} ${re}`); return all[0][1] }
  assert(!/<!--(head|page)-->|undefined|\[object/.test(html), name)
  assert(one(/<title>(.*?)<\/title>/g).length <= 70); assert(one(/name="description" content="(.*?)"/g).length <= 210); assert(one(/rel="canonical" href="(.*?)"/g).startsWith('https://aayushchouhan.in/')); one(/property="og:image" content="(.*?)"/g); one(/(<h1)/g)
  const data = JSON.parse(one(/ld\+json">(.*?)<\/script>/g))['@graph']; assert(data.some(d => d['@type'] === 'Person' && d.sameAs.length === 5))
  const ids = [...html.matchAll(/ id="(.*?)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length, `${name}: every id once`)
  assert(!/wallhack|deadshot-hacks|DRM Bypass/i.test(html), name)
  if (name === 'about') { for (const s of SECRETS) assert(ids.includes(s.id), s.id); for (const [, id] of html.matchAll(/href="\/projects#(.*?)"/g)) assert(fill('<!--page-->', 'projects').includes(`id="${id}"`), id) }
}
assert(!/wallhack|DRM Bypass/i.test(FILES['llms.txt'])); assert.equal(FILES['sitemap.xml'].match(/<loc>/g).length, 3 + STORIES.length); assert(FILES['robots.txt'].includes('Sitemap: https://aayushchouhan.in/sitemap.xml'))
console.log('pages ok')
