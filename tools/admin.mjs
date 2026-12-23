// node --env-file=.env tools/admin.mjs <ID> [off]: makes an account an admin, or takes that away. An admin opens /admin.
// PASSWORD in the environment sets the password of the account too, GOOGLE the address whose Google account opens it. DB names the database.
import { randomBytes } from 'node:crypto'
import { MongoClient } from 'mongodb'
import { printOf, seal } from '../server/accounts.js'

const [id, off] = process.argv.slice(2), { MONGODB_URI, DB = 'portfolio', PASSWORD, GOOGLE } = process.env
if (!/^[A-Za-z0-9_]{3,16}$/.test(id || '') || off && off !== 'off') throw new Error('node --env-file=.env tools/admin.mjs <ID> [off]')
const link = await new MongoClient(MONGODB_URI).connect(), db = link.db(DB), accounts = db.collection('accounts'), _id = id.toLowerCase()
if (PASSWORD && PASSWORD.length < 8) console.log('That password is short. Choose a longer one')
await accounts.updateOne({ _id }, { $set: { ...PASSWORD && await seal(PASSWORD), ...GOOGLE && { google: printOf(GOOGLE) } , name: id }, $setOnInsert: { player: randomBytes(32).toString('hex'), made: new Date() } }, { upsert: !off })
const { player } = await accounts.findOne({ _id })
await db.collection('roles').updateOne({ _id: player }, off ? { $unset: { admin: 1 } } : { $set: { admin: true, name: id } }, { upsert: !off })
console.log(`${DB}: ${id} is ${off ? 'no admin any more' : 'an admin'}`)
await link.close()
