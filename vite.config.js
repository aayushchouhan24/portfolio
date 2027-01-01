import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { pages } from './tools/pages.mjs'
import { STORIES } from './tools/stories.mjs'

const here = f => fileURLToPath(new URL(f, import.meta.url))
if (existsSync(here('.env'))) process.loadEnvFile(here('.env'))
process.env.DB ??= 'portfolio-dev'   // a world of its own at home: two servers on one would overwrite each other

/** Runs api/sounds.js at home, as Vercel does on the live site. */
const api = ({ middlewares }) => { middlewares.use('/api/sounds', async (req, res) => {
  const r = await (await import('./api/sounds.js')).GET()
  res.writeHead(r.status, Object.fromEntries(r.headers)).end(await r.text())
}) }

let door = null   // of the admin page
const knock = ({ middlewares }) => { middlewares.use('/realm/admin', (req, res) => door ? door(req, res) : res.writeHead(503).end('{}')) }

/** The shared world runs beside the page at home; on the live site it has a machine of its own, see server/index.js. */
const realm = async ({ httpServer }) => { const { attach } = await import('./server/index.js'), world = await attach(httpServer); door = world.admin; httpServer.once('close', () => world.close()) }

export default {
  plugins: [pages, { name: 'api', configureServer: api, configurePreviewServer: api }, { name: 'realm', configureServer: s => { knock(s); realm(s).catch(console.error) }, configurePreviewServer: s => { knock(s); realm(s).catch(console.error) } }],
  build: { rolldownOptions: { input: [here('index.html'), here('admin.html'), here('about.html'), here('projects.html'), ...STORIES.map(s => here(`${s.id}.html`))] } },
}
