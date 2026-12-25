// Who runs the shared world. Two machines can, but only one may at a time, or friends would land in two worlds and one would write over the other.
// The right to do it lies in Redis and runs out by itself. The main machine always gets it back; the spare one has it only while the main one is away.
// Each main machine has a name of its own, so a second one waits for its turn. One that stops leaves the right to the next main machine, not to the spare one.
import { hostname } from 'node:os'
import { createClient } from 'redis'

const HOLD = 15000, KEY = 'portfolio:world', NEXT = 'main:next'   // ms it stays ours without a word from us; NEXT: kept for whichever main machine comes
const TAKE = `local o, spare = redis.call('get', KEYS[1]), ARGV[1] == 'spare'
if not o or o == ARGV[1] or (o == ARGV[3] and not spare) then redis.call('set', KEYS[1], ARGV[1], 'PX', ARGV[2]); if redis.call('exists', KEYS[2]) == 1 then if spare then return 'wanted' end redis.call('del', KEYS[2]) end return 'ours' end
if not spare then redis.call('set', KEYS[2], 1, 'PX', ARGV[2]) end
return 'theirs'`
const GIVE = `if redis.call('get', KEYS[1]) == ARGV[1] then if ARGV[1] == 'spare' then redis.call('del', KEYS[1]) else redis.call('set', KEYS[1], ARGV[3], 'PX', ARGV[2]) end end return 1`

/** url: of Redis, spare: we are the second machine, id: what tells this main machine from another; the same after a restart, so it goes on at once. */
export async function createLease(url, { spare = false, hold = HOLD, key = KEY, id = hostname() } = {}) {
  const me = spare ? 'spare' : `main:at:${id}`, redis = createClient({ url, disableOfflineQueue: true, socket: { connectTimeout: 5000, reconnectStrategy: n => Math.min(5000, 200 * 2 ** n) } })
  let said = '', refused = false   // refused: another machine had it when Redis last answered
  redis.on('error', e => { const what = e.code || e.message; if (what !== said) console.error('[lease]', said = what) })
  redis.on('ready', () => { said = '' })
  const ready = redis.connect().catch(() => {}), keys = [key, `${key}:wanted`], args = [me, String(hold), NEXT]
  await Promise.race([ready, new Promise(r => setTimeout(r, 6000))])
  return {
    spare, hold,
    /** 'ours', 'wanted' (ours, but the main machine is back), 'theirs', or 'unknown' when Redis does not answer and nobody else was known to have it. */
    async take() {
      try { const is = await Promise.race([redis.eval(TAKE, { keys, arguments: args }), new Promise((_, no) => setTimeout(no, 4000, new Error('Redis is slow')))]); refused = is === 'theirs'; return is } catch { return refused ? 'theirs' : 'unknown' }
    },
    async give() { try { await redis.eval(GIVE, { keys, arguments: args }) } catch {} },
    close() { try { redis.destroy() } catch {} },
  }
}
