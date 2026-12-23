// The one switch of the admin page: do the block world's sounds come from minecraft.wiki, or from our own free recordings? Runs on Vercel; vite.config.js runs it at home.
import { createHash, timingSafeEqual } from 'node:crypto'
import { MongoClient } from 'mongodb'

let link
const settings = async () => {
  link ??= new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 }).connect().catch(e => { link = null; throw e })
  return (await link).db('portfolio').collection('settings')
}
const digest = s => createHash('sha256').update(String(s)).digest()
const reply = (body, status = 200, keep = 'no-store') => Response.json(body, { status, headers: { 'cache-control': keep } })

export async function GET() {
  try {
    const doc = await (await settings()).findOne({ _id: 'sounds' })
    return reply({ wiki: doc?.wiki ?? true }, 200, 's-maxage=60')
  } catch (e) { console.error(e); return reply({ error: 'The database does not answer.' }, 503) }
}

export async function POST(request) {
  const { password, wiki } = await request.json().catch(() => ({})) ?? {}
  if (!process.env.ADMIN_PASSWORD || !timingSafeEqual(digest(password), digest(process.env.ADMIN_PASSWORD))) return reply({ error: 'Wrong password.' }, 401)
  if (typeof wiki !== 'boolean') return reply({ error: 'Say wiki: true or false.' }, 400)
  try {
    await (await settings()).updateOne({ _id: 'sounds' }, { $set: { wiki } }, { upsert: true })
    return reply({ wiki })
  } catch (e) { console.error(e); return reply({ error: 'The database does not answer. Nothing was changed.' }, 503) }
}
