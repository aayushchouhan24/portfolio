// The projects of the showcase, for the manga world: node tools/projects.mjs [showcase folder]
// Writes src/journey/projects.json from its list. Pictures are on ImageKit, pages on the showcase's own site.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const from = resolve(process.argv[2] || '../showcase'), SITE = 'https://projects.aayushchouhan.in/', CDN = 'https://ik.imagekit.io/technoaayush/portfolio/'
const { projects } = await import(pathToFileURL(`${from}/src/projects.js`))
const missing = []
const there = async url => (await fetch(url, { method: 'HEAD' })).ok
const take = async file => {   // a page or picture of the showcase; an address stays an address
  if (!file || /^https?:/.test(file)) return file
  const html = file.endsWith('.html'), ok = html ? existsSync(`${from}/public/${file}`) : await there(CDN + file)
  if (!ok) { missing.push(file); return null }
  return (html ? SITE : CDN) + file
}
/** The moving preview its card in the showcase plays, if it has one. */
const moving = async p => {
  if (p.anim) return `${CDN}shots/${p.id}.mp4?v=8`
  if (p.view === 'npm' || p.fresh) return undefined
  if (await there(`${CDN}shots/${p.id}.mp4`)) return `${CDN}shots/${p.id}.mp4?v=8`   // the same clip as a video: a third of the size
  const file = CDN + (p.preview || `previews/${p.id}.webp`)
  return await there(file) ? file : undefined
}
const anims = await Promise.all(projects.map(moving))
const out = await Promise.all(projects.map(async (p, i) => {
  const page = p.view === 'live' ? (p.noFrame ? null : p.url) : p.view === 'npm' ? await take(`npmpage/${p.url.split('/package/')[1]}.html`) : p.view === 'readme' ? await take(`readme/${p.code}.html`) : null
  const more = (await Promise.all([...p.images || [], ...p.photos || []].map(take))).filter(Boolean)
  return {
    id: p.id, cat: p.cat, title: p.title, kind: p.kind, text: p.desc, tags: p.types || p.tags || [],
    shot: await take(p.shot || `shots/${p.id}.webp`) || more.find(f => !f.endsWith('.mp4')) || null,
    anim: anims[i], page: page || undefined, film: p.view === 'video' ? p.src : more.find(f => f.endsWith('.mp4')) && p.view === 'collage' ? more.find(f => f.endsWith('.mp4')) : undefined,
    more: more.length ? more : undefined, open: p.url || undefined, code: p.repo && p.repo !== p.url ? p.repo : undefined,
  }
}))
writeFileSync('src/journey/projects.json', `[\n${out.map(p => JSON.stringify(p)).join(',\n')}\n]\n`)
console.log(out.length, 'projects,', Buffer.byteLength(readFileSync('src/journey/projects.json')), 'bytes; not found:', missing.join(', ') || 'nothing')
