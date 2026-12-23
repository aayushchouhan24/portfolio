// The projects of the showcase, for the manga world: node tools/projects.mjs [showcase folder]
// Builds that site as it is into public/work/ (Tab shows it), and writes src/journey/projects.json, which uses its pictures and pages.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const from = resolve(process.argv[2] || '../showcase'), web = '/work/'
execFileSync(process.execPath, [`${from}/node_modules/vite/bin/vite.js`, 'build', `--base=${web}`, `--outDir=${resolve('public/work')}`, '--emptyOutDir'], { cwd: from, stdio: 'inherit' })
const { projects } = await import(pathToFileURL(`${from}/src/projects.js`))
const missing = []
const take = file => {   // a file of the showcase; an address stays an address
  if (!file || /^https?:/.test(file)) return file
  if (!existsSync(`${from}/public/${file}`)) { missing.push(file); return null }
  return web + file
}
const CDN = 'https://ik.imagekit.io/technoaayush/portfolio/'
/** The moving preview its card in the showcase plays, if it has one. */
const moving = async p => {
  if (p.anim) return `${CDN}shots/${p.id}.mp4?v=8`
  if (p.view === 'npm' || p.fresh) return undefined
  const file = CDN + (p.preview || `previews/${p.id}.webp`)
  return (await fetch(file, { method: 'HEAD' })).ok ? file : undefined
}
const anims = await Promise.all(projects.map(moving))
const out = projects.map((p, i) => {
  const page = p.view === 'live' ? (p.noFrame ? null : p.url) : p.view === 'npm' ? take(`npmpage/${p.url.split('/package/')[1]}.html`) : p.view === 'readme' ? take(`readme/${p.code}.html`) : null
  const more = [...p.images || [], ...p.photos || []].map(take).filter(Boolean)
  return {
    id: p.id, cat: p.cat, title: p.title, kind: p.kind, text: p.desc, tags: p.types || p.tags || [],
    shot: take(p.shot || `shots/${p.id}.webp`) || more.find(f => !f.endsWith('.mp4')) || null,
    anim: anims[i], page: page || undefined, film: p.view === 'video' ? p.src : more.find(f => f.endsWith('.mp4')) && p.view === 'collage' ? more.find(f => f.endsWith('.mp4')) : undefined,
    more: more.length ? more : undefined, open: p.url || undefined, code: p.repo && p.repo !== p.url ? p.repo : undefined,
  }
})
writeFileSync('src/journey/projects.json', `[\n${out.map(p => JSON.stringify(p)).join(',\n')}\n]\n`)
console.log(out.length, 'projects,', Buffer.byteLength(readFileSync('src/journey/projects.json')), 'bytes; not found:', missing.join(', ') || 'nothing')
