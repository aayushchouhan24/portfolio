// Who runs the shared world. Two machines can, but only one may at a time, or friends would land in two worlds and one would write over the other.
// The right to do it lies in Redis and runs out by itself. The main machine always gets it back; the spare one has it only while the main one is away.
import { createClient } from 'redis'

const HOLD = 15000, KEY = 'portfolio:world'   // ms it stays ours without a word from us
const TAKE = `local o = redis.call('get', KEYS[1])
if not o or o == ARGV[1] then redis.call('set', KEYS[1], ARGV[1], 'PX', ARGV[2]); if redis.call('exists', KEYS[2]) == 1 then if ARGV[1] == 'main' then redis.call('del', KEYS[2]) else return 'wanted' end end return 'ours' end
if ARGV[1] == 'main' then redis.call('set', KEYS[2], 1, 'PX', ARGV[2]) end
return 'theirs'`
const GIVE = `if redis.call('get', KEYS[1]) == ARGV[1] then redis.call('del', KEYS[1]) end return 1`

/** url: of Redis, spare: we are the second machine. */
export async function createLease(url, { spare = false, hold = HOLD, key = KEY } = {}) {
  const me = spare ? 'spare' : 'main', redis = createClient({ url, disableOfflineQueue: true, socket: { connectTimeout: 5000, reconnectStrategy: n => Math.min(5000, 200 * 2 ** n) } })
  let said = ''
  redis.on('error', e => { const what = e.code || e.message; if (what !== said) console.error('[lease]', said = what) })
  redis.on('ready', () => { said = '' })
  const ready = redis.connect().catch(() => {}), keys = [key, `${key}:wanted`]
  await Promise.race([ready, new Promise(r => setTimeout(r, 6000))])
  return {
    spare, hold,
    /** 'ours', 'wanted' (ours, but the main machine is back), 'theirs', or 'unknown' when Redis does not answer. */
    async take() { try { return await Promise.race([redis.eval(TAKE, { keys, arguments: [me, String(hold)] }), new Promise((_, no) => setTimeout(no, 4000, new Error('Redis is slow')))]) } catch { return 'unknown' } },
    async give() { try { await redis.eval(GIVE, { keys, arguments: [me] }) } catch {} },
    close() { try { redis.destroy() } catch {} },
  }
}
