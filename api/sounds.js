// Do the block world's sounds come from minecraft.wiki, or from our own free recordings? The admin page decides (server/admin.js). Runs on Vercel; vite.config.js runs it at home.
import { MongoClient } from 'mongodb'

let link
const reply = (body, status = 200, keep = 'no-store') => Response.json(body, { status, headers: { 'cache-control': keep } })

export async function GET() {
  try {
    link ??= new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 }).connect().catch(e => { link = null; throw e })
    const doc = await (await link).db(process.env.DB || 'portfolio').collection('settings').findOne({ _id: 'sounds' })
    return reply({ wiki: doc?.wiki ?? true }, 200, 's-maxage=60')
  } catch (e) { console.error(e); return reply({ wiki: true }, 200, 's-maxage=60') }   // the database does not answer: as if nobody had chosen, and kept, or every visitor would wait for it
}
