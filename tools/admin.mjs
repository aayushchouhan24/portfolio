// node --env-file=.env tools/admin.mjs <ID> [off]: makes a player with an account an admin, or takes that away. An admin opens /admin.
// PASSWORD in the environment sets the password of the account too, GOOGLE the address whose Google account opens it. DB names the database.
import { randomBytes } from 'node:crypto'
import { MongoClient } from 'mongodb'
import { printOf, seal } from '../server/accounts.js'

const [name, off] = process.argv.slice(2), { MONGODB_URI, DB = 'portfolio', PASSWORD, GOOGLE } = process.env
if (!/^[A-Za-z0-9_ ]{3,16}$/.test(name || '') || off && off !== 'off') throw new Error('node --env-file=.env tools/admin.mjs <ID> [off]')
if (PASSWORD && PASSWORD.length < 8) throw new Error('A password has at least 8 characters')
const link = await new MongoClient(MONGODB_URI).connect(), players = link.db(DB).collection('players'), id = name.replace(/ /g, '').toLowerCase()
const parts = { ...PASSWORD && await seal(PASSWORD), ...GOOGLE && { mail: printOf(GOOGLE) } }, set = Object.fromEntries(Object.entries(parts).map(([k, v]) => [`account.${k}`, v]))
const { matchedCount, upsertedCount } = await players.updateOne({ 'account.id': id }, off ? { $unset: { role: 1 } } : { $set: { ...set, role: 'admin' }, $setOnInsert: { _id: randomBytes(32).toString('hex'), name } }, { upsert: !off && !!PASSWORD })
console.log(matchedCount + upsertedCount ? `${DB}: ${name} is ${off ? 'no admin any more' : 'an admin'}` : `${DB}: nobody has the ID ${name}. With PASSWORD it is made`)
await link.close()
