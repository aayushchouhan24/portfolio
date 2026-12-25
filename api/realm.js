// The shared world of a preview. Every preview runs one of its own, so nobody tests on the live island: no database, no Redis, and it forgets everything when it sleeps.
// The live site has machines of its own, see server/index.js; there this answers nothing.
import { createServer } from 'node:http'
import { attach, openStore } from '../server/index.js'

const preview = process.env.VERCEL_ENV === 'preview', STAY = 280e3   // Vercel ends every line after 300 s and may take the world with it: we end it first, and the browser comes straight back
const http = createServer((req, res) => {
  if (!world) return res.writeHead(404).end()
  if (req.method === 'POST') { setHost(req); return world.then(w => w.admin(req, res)) }
  world.then(w => res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify({ here: w.here, preview: true, version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) })))
})
/** The page and the world have one address, whatever stands between them. */
function setHost(req) { req.headers.host = req.headers['x-forwarded-host'] || req.headers.host }

let world = null
if (preview) {
  http.on('upgrade', (req, socket) => { setHost(req); req.url = '/realm'; const t = setTimeout(() => socket.destroy(), STAY + 5000); socket.once('close', () => clearTimeout(t)) })
  // Whoever makes an account here runs this preview, or /admin could not be tried
  world = openStore('').then(store => attach(http, { store: { ...store, addAccount: async (k, account) => await store.addAccount(k, account) && (await store.mark(k, { role: 'admin' }), true) }, client: '', origins: [], stay: STAY }))
} else http.on('upgrade', (req, socket) => socket.destroy())

export default http
