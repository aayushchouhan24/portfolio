import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const here = f => fileURLToPath(new URL(f, import.meta.url))
if (existsSync(here('.env'))) process.loadEnvFile(here('.env'))

/** Runs api/sounds.js at home, as Vercel does on the live site. */
const api = ({ middlewares }) => { middlewares.use('/api/sounds', async (req, res) => {
  const { [req.method]: run } = await import('./api/sounds.js'), body = []
  for await (const part of req) body.push(part)
  const r = run ? await run(new Request('http://localhost/api/sounds', { method: req.method, body: req.method === 'POST' ? Buffer.concat(body) : undefined })) : new Response(null, { status: 405 })
  res.writeHead(r.status, Object.fromEntries(r.headers)).end(await r.text())
}) }

/** The shared world runs beside the page at home; on the live site it has a machine of its own, see server/index.js. */
const realm = async ({ httpServer }) => { const { attach } = await import('./server/index.js'), world = await attach(httpServer); httpServer.once('close', () => world.close()) }

export default {
  plugins: [{ name: 'api', configureServer: api, configurePreviewServer: api }, { name: 'realm', configureServer: s => { realm(s).catch(console.error) }, configurePreviewServer: s => { realm(s).catch(console.error) } }],
  build: { rolldownOptions: { input: [here('index.html'), here('admin.html')] } },
}
