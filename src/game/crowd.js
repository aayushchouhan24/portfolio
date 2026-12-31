// Everything that moves and is not us, as the world tells it ten times a second. In between it glides.
import { wet } from '../world/body.js'
import { PARTS } from '../world/items.js'
import * as THREE from 'three'
import { FALL } from '../world/drops.js'
import { BLOCKS, H } from '../world/land.js'
import { SPARE, flight } from '../world/knock.js'
import { sided } from '../world/mobs.js'
import { ACTS, POSES } from '../world/lords.js'
import { CALM, holds, modelOf } from './bodies.js'
import { angles, flight as air, soaring } from './flight.js'
const Q = new THREE.Quaternion(), EU = new THREE.Euler(0, 0, 0, 'YXZ')

const on = (flags, i) => !!(flags >> i & 1), near = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k

/** A name over a head. */
/** full: how much health they have left, in percent, as a bar below. */
export function label(text, color, back = '#0007', full = null) {
  const c = document.createElement('canvas'), g = c.getContext('2d')
  g.font = '32px Pixel, monospace'
  c.width = Math.ceil(g.measureText(text).width) + 16; c.height = full === null ? 44 : 60
  g.fillStyle = back; g.fillRect(0, 0, c.width, c.height)
  g.font = '32px Pixel, monospace'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(text, 8, 23)
  if (full !== null) { g.fillStyle = '#000'; g.fillRect(6, 44, c.width - 12, 12); g.fillStyle = full > 50 ? '#5ee06a' : full > 25 ? '#ffc94a' : '#ff5a4a'; g.fillRect(8, 46, (c.width - 16) * full / 100, 8) }
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace; map.magFilter = THREE.NearestFilter
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, toneMapped: false, transparent: true }))
  s.scale.set(c.width / 44 * 0.24, c.height / 44 * 0.24, 1)
  return s
}
/** What is written over the lords, their people and our friends. */
/** Those who make signs with their hands before a jutsu, and what is one. */
const NINJA = /^(orochimaru|sasukecursed|kabuto|hashirama|tobirama)$/, JUTSU = new Set(['volley', 'spikes', 'rain', 'twister', 'bolts', 'line'])
const titleOf = kind => kind.title || (kind.lord || kind.voice || kind.ally) && kind.called.replace(/^(an?|the) /, '').replace(/(^| )[a-z]/g, c => c.toUpperCase())
/** game: { world, mobs, drops, eye }. people: other players, { uid, name, pos, half, tall }. */
export function createCrowd(game) {
  const { world, mobs, drops } = game, all = new Map(), people = [], M = new THREE.Vector3()
  let last = 0, gap = 100, rough = 10, glide = 0.13   // how often news comes on this line, and how unevenly: we glide just that long, so that nobody stops and starts
  const LIST = { p: people, m: mobs.list, i: drops.items, o: drops.orbs, a: drops.arrows }
  const unname = e => { if (e.sign) { world.group.remove(e.sign); e.sign.material.map.dispose(); e.sign.material.dispose() } }
  function drop(key) { const e = all.get(key); if (!e) return; all.delete(key); unname(e); const list = LIST[key[0]], i = list.indexOf(e); if (i >= 0) list.splice(i, 1) }
  function head(e, x, y, z, most = 6) { e.from.copy(e.real); e.to.set(x, y, z); e.t = 0; if (e.from.distanceTo(e.to) > most) { e.from.copy(e.to); if (e.flight) { e.flight = null; e.real = e.pos } } }
  /** Arrows are too fast for the news: they fly here as they do there, and each news only puts them right. */
  function fly(e, dt) {
    if (!e.still) {
      e.v.y -= FALL * dt; M.copy(e.at).addScaledVector(e.v, dt)
      const solid = !BLOCKS[world.get(Math.floor(M.x), Math.floor(M.y), Math.floor(M.z))].soft
      if (solid) e.v.y += FALL * dt; else e.at.copy(M)   // it sticks: where exactly we hear in a moment
      if (e.age > 0.12 && [game.me, ...people].some(o => o && Math.abs(M.x - o.pos.x) < o.half && Math.abs(M.z - o.pos.z) < o.half && M.y > o.pos.y && M.y < o.pos.y + o.tall)) e.over = true   // it has hit
    }
    e.pos.copy(e.at).add(e.off.multiplyScalar(Math.exp(-dt * 20)))
  }
  function take(row) {
    const [t, id] = row, key = t + id, at = { p: 3, m: 4, i: 4, o: 3, a: 2 }[t]
    let e = all.get(key)
    if (!e) {
      const pos = new THREE.Vector3(row[at], row[at + 1], row[at + 2])
      e = { uid: id, pos, from: pos.clone(), to: pos.clone(), t: 1, v: new THREE.Vector3(), age: 0, turn: Math.random() * 6, walk: 0, stride: 0, swing: 0, squash: 1, look: [0, 0], aim: [0, 0], yaw: 0 }
      if (t === 'm') { const kind = sided(row[2], row[14]); Object.assign(e, { name: row[2], kind, half: kind.half, tall: kind.tall, yaw: row[7], dying: 0, sore: 0 }) }
      if (t === 'p') Object.assign(e, { half: 0.3, tall: 1.8, yaw: row[6], red: -9, soon: 0, flight: null })
      e.real = e.pos   // where the news has them: another place than where we show them only while they fly from a blow
      all.set(key, e)
      LIST[t].push(e)
    }
    head(e, row[at], row[at + 1], row[at + 2], t === 'p' && row[8] === 4 ? 24 : 6)   // who flies from station to station is fast
    if (t === 'p') {
      const [, , name, , , , yaw, pitch, pose, flags, hand, off, ...worn] = row
      if (e.name !== name) { unname(e); e.name = name; world.group.add(e.sign = label(name, '#fff')) }
      Object.assign(e, { turned: yaw, pitch, pose, fire: on(flags, 0), guard: on(flags, 1), pull: on(flags, 2), lie: on(flags, 3), sore: on(flags, 4), spared: on(flags, 5), hand, off, holdUp: on(flags, 6), offUp: on(flags, 7), book: on(flags, 12) ? 'grimoire' : null, rolled: flags >> 16 & 63, gourd: on(flags, 13) && (on(flags, 15) ? 'hip' : 'gourd'), worn: [...worn.map((id, i) => id ? { id, up: +on(flags, 8 + i) } : null), on(flags, 14) ? { id: 'stormwings' } : null] }); e.curse = e.worn.curse = flags >> 22 & 3; e.part = PARTS[flags >> 24 & 3]
    } else if (t === 'm') {
      const [, , , skin, , , , yaw, a, b, flags, fuse, words, hold] = row, [, called, full] = e.kind.ally && /^(.*)#(\d+)$/.exec(words) || [0, words], teller = e.name === 'teller'
      Object.assign(e, { turned: yaw, aim: [a, b], baby: +on(flags, 0), bare: +on(flags, 1), fire: +on(flags, 2), angry: on(flags, 6), ground: on(flags, 7), glide: on(flags, 8), cast: on(flags, 9), hid: on(flags, 10), sleeps: on(flags, 11), doing: POSES[ACTS[flags >> 12]] || ACTS[flags >> 12] || (e.kind?.ally && on(flags, 9) ? 'seal' : ''), fuse, hold, [teller ? 'skin' : 'job']: skin || undefined })
      if (on(flags, 3) && !e.dying) e.dying = 0.001
      if (on(flags, 4) && e.sore <= 0) e.sore = 0.4
      if (on(flags, 5) && e.swing < 0.3) e.swing = 1
      const title = titleOf(e.kind); if (title) {   // a name, or what they say just now
        const text = e.kind.lord ? title : called || title, shown = text + (full || ''); e.said = called
        if (e.named !== shown) { unname(e); e.named = shown; world.group.add(e.sign = label(text, e.kind.lord ? e.sleeps ? '#b8c0d8' : '#ffb27a' : e.kind.ally ? '#9affa8' : '#ff9a8a', '#0007', full ? +full : null)); if (e.kind.lord) e.sign.scale.multiplyScalar(1.7) }
      } else if ((called || '') !== (e.said || '')) { unname(e); e.sign = null; e.said = called; if (teller) e.tale = called; if (called && !e.kind.lord) world.group.add(e.sign = teller ? label(called, '#ffe07a') : label(called, '#ffc79a', '#000b')) }
    } else if (t === 'i') e.stack = { id: row[2], n: row[3], up: row[7] }
    else if (t === 'o') e.n = row[2]
    else { e.v.set(row[5], row[6], row[7]); e.pearl = row[8] === 1; e.fire = Math.max(0, row[8] - 1); e.still = !!row[9]; e.over = false; e.off = e.off ? e.pos.clone().sub(e.to) : new THREE.Vector3(); e.at = e.to.clone() }
  }
  return {
    people,
    now(rows, gone) {
      const t = performance.now(), g = t - last; last = t
      if (g < 400) { gap += (g - gap) * 0.05; rough += (Math.abs(g - gap) - rough) * 0.05; glide = Math.min(0.35, Math.max(0.11, (gap + 2 * rough) / 1000)) }
      for (const k of gone) drop(k); rows.forEach(take)
    },
    clear() { for (const k of [...all.keys()]) drop(k) },
    /** They were struck: they turn red and fly, before their own page can tell us that they do. Returns false if we show it already. */
    struck(id, push) {
      const e = all.get(`p${id}`)
      if (!e || e.red > 0.4 - SPARE) return false
      const own = new THREE.Vector3().subVectors(e.to, e.from).setY(0).divideScalar(glide).multiplyScalar(e.t < 1 ? 1 : 0).clampLength(0, 5.8)
      e.red = 0.4; e.real = e.real.clone(); e.flight = flight(world, e, own, push)
      return true
    },
    /** The world says no: it did not hurt them. */
    miss(id) { const e = all.get(`p${id}`); if (e?.flight && !e.flight.late) { e.flight.miss(); e.red = 0 } },
    /** Whether a blow of ours would hurt them, as far as we can see. eye: where it comes from. */
    open: (e, eye) => !e.spared && e.red <= 0.4 - SPARE && !(e.guard && (e.pos.x - eye.x) * Math.sin(e.turned) + (e.pos.z - eye.z) * Math.cos(e.turned) > 0),
    /** A step of their flight, sooner than the usual news. */
    spot(id, x, y, z) { const e = all.get(`p${id}`); if (e) { head(e, x, y, z); e.soon = 0.4 } },
    /** Somebody is an animal for a while, see shows.js. */
    form(id, what, secs, time, still) { const e = all.get(`p${id}`); if (e) e.form = { what, still, born: still && e.form?.what === what && e.form.ends > time ? e.form.born : time, ends: time + secs } },
    wave(id, how) { const e = all.get(`p${id}`); if (e) { if (!CALM.has(how)) e.swing = 1; if (how) { e.casts = how; e.cast = 1 } } },
    update(dt) {
      for (const [key, e] of all) {
        e.age += dt
        if (key[0] === 'a') { fly(e, dt); continue }
        if (e.t < 1) {
          M.copy(e.pos)
          e.t = Math.min(1, e.t + dt / (e.soon > 0 ? 0.06 : glide))
          e.real.lerpVectors(e.from, e.to, e.t)
        } else M.copy(e.pos)
        if (key[0] === 'p') { e.red -= dt; e.soon -= dt; if (e.flight && !e.flight.update(dt, e.real, e.pos)) { e.pos.copy(e.real); e.real = e.pos; e.flight = null } }
        if (key[0] !== 'm' && key[0] !== 'p') continue
        const pace = dt ? Math.min(12, Math.hypot(e.pos.x - M.x, e.pos.z - M.z) / dt) : 0, k = Math.min(1, dt * 12)
        if (e.cast > 0) e.cast -= dt / 0.95
        e.walk += (e.kind?.swims ? 9 : pace * (e.kind?.boat ? 0.9 : e.tall < 1 ? 4.5 : 2.66)) * dt
        e.stride += (Math.min(1, pace / 4.4) - e.stride) * Math.min(1, dt * 10)
        e.swing = Math.max(0, e.swing - dt * (e.kind ? 3 : 3.3))
        if (e.kind) {
          e.yaw = near(e.yaw, e.turned, k)
          e.look[0] += (e.aim[0] - e.look[0]) * k; e.look[1] += (e.aim[1] - e.look[1]) * k
          e.sore -= dt
          if (titleOf(e.kind)) {   // what they do comes and goes softly: how much of it one sees just now
            const mix = e.mix ??= { air: 0, sleep: 0 }, to = (k, on, fast) => { mix[k] = (mix[k] || 0) + (on - (mix[k] || 0)) * (1 - Math.exp(-dt * fast)) }
            if (e.doing !== e.did) { e.did = e.doing; e.since = 0 } const does = NINJA.test(e.name) && JUTSU.has(e.doing) && (e.since += dt) < 0.5 ? 'seal' : e.doing
            if (does && !(does in mix)) mix[does] = 0
            for (const k in mix) to(k, k === 'air' ? +e.glide : k === 'sleep' ? +(e.sleeps && !e.kind.lord) : +(k === does), k === 'air' ? 5 : k === 'sleep' ? 3 : k === does ? 13 : 9)
            const turns = Math.atan2(Math.sin(e.turned - e.yaw), Math.cos(e.turned - e.yaw)); e.climb = (e.climb || 0) + ((dt ? (e.pos.y - M.y) / dt : 0) - (e.climb || 0)) * Math.min(1, dt * 5); e.bank = (e.bank || 0) + (Math.max(-0.6, Math.min(0.6, turns * 1.6)) - (e.bank || 0)) * Math.min(1, dt * 4)
            const r = e.run ??= [0, 0], X = dt ? (e.pos.x - M.x) / dt : 0, Z = dt ? (e.pos.z - M.z) / dt : 0, s = Math.sin(e.yaw), c = Math.cos(e.yaw), soft = Math.min(1, dt * 5); r[0] += (-X * s - Z * c - r[0]) * soft; r[1] += (X * c - Z * s - r[1]) * soft   // how fast it goes ahead and to the side
          }
          if (e.dying) e.dying = Math.min(0.99, e.dying + dt / 0.7)
          e.squash += ((e.ground ? 1 : 1.18) - e.squash) * Math.min(1, dt * 9)
        } else {   // the body follows the feet, then the head
          const way = pace > 1 ? Math.atan2(M.x - e.pos.x, M.z - e.pos.z) : e.yaw, back = Math.cos(way - e.turned) < -0.1 ? Math.PI : 0
          e.yaw = near(e.yaw, pace > 1 ? way + back : e.yaw, k)
          const ahead = Math.atan2(Math.sin(e.turned - e.yaw), Math.cos(e.turned - e.yaw))
          if (Math.abs(ahead) > 0.85) e.yaw = e.turned - Math.sign(ahead) * 0.85
          e.look = [Math.atan2(Math.sin(e.turned - e.yaw), Math.cos(e.turned - e.yaw)), -e.pitch]
          if (e.pose === 4 || e.wing?.in) { const s = e.speed ??= { x: 0, y: 0, z: 0 }; if (dt) for (const a of 'xyz') s[a] += ((e.pos[a] - M[a]) / dt - s[a]) * Math.min(1, dt * 8); const w = e.wing ??= air(); if (e.pose === 4) { const to = Q.setFromEuler(EU.set(e.pitch, e.turned, e.rolled ? (e.rolled - 32) / 31 * Math.PI : 0)); e.flown = angles(e.q ? e.q.slerp(to, 1 - Math.exp(-dt * 14)) : e.q = to.clone()); e.free ||= !!e.rolled } else { e.q = null; e.free = false }   // turned as one: past the top of a loop all three angles leap
            soaring(w, dt, e.pose === 4, s, e.flown?.[0] ?? e.turned, e.flown?.[1] ?? 0, false, e.free ? e.flown[2] : undefined); world.vfx?.wake(e, dt, w, e.pos, e.flown?.[0] ?? e.turned) }
        }
        if (e.sign) { e.sign.position.set(e.pos.x, e.pos.y + (e.kind?.beast || e.kind?.drake ? e.kind.size * 2.5 : e.sleeps && !e.kind?.lord ? 1.6 : e.tall) + (e.kind?.lord ? 0.5 : 0) + (e.pose === 1 ? 0.15 : e.kind?.works || e.skin === 'goku' ? 0.95 : 0.45), e.pos.z); e.sign.visible = !e.dying && e.pos.distanceTo(game.eye) < (e.kind?.lord ? 44 : e.kind ? 24 : 48) && !e.hid && !world.bodies?.least }
      }
    },
    draw(time) {
      for (const e of people) {
        if (e.part && world.bodies.least) continue   // in a film somebody stands in for them
        const look = world.light(Math.floor(e.pos.x), Math.min(H - 1, Math.floor(e.pos.y + 1)), Math.floor(e.pos.z))
        if (e.form && time > e.form.ends) { e.form = null }
        if (e.form && e.pose !== 3 && e.pose !== 4 && !e.lie) { world.shows?.body(e.form.what, e.pos, e.red > 0 ? [1.2, 0.35, 0.35] : look, { yaw: e.yaw, pitch: e.look?.[1] ? -e.look[1] : 0, walk: e.walk, stride: e.stride, swing: e.swing, age: time, ...e.form }); continue }
        world.bodies.figure(e.part || modelOf(e.name), e.pose === 3 ? M.copy(e.pos).setY(e.pos.y - 0.55) : e.pos, e.red > 0 || e.sore && e.red < -1 ? [1.2, 0.35, 0.35] : e.fire ? [1.1, 0.75, 0.45] : look, { yaw: e.pose === 4 ? e.flown?.[0] ?? e.turned : e.yaw, head: e.look, walk: e.walk, stride: e.pose === 4 ? 0 : e.stride, swing: e.swing, mix: e.spin ? holds(e.spin) : e.cast > 0 ? { [e.casts]: Math.min(1, (1 - e.cast) * 9, e.cast * 2.6) } : undefined, age: time + e.turn, crouch: e.pose === 1, fly: e.pose === 4 || !e.kind && e.wing?.in > 0.25, wing: e.wing, sit: e.pose === 3, flat: e.pose === 2, swim: wet(world, e.pos, 0.1) && (e.pose === 2 ? 'crawl' : wet(world, e.pos, 0.9) && 'tread'), dive: e.pose === 4 || wet(world, e.pos, 0.8) ? e.pitch : 0, lie: e.lie, hold: e.hand || null, off: e.off || null, holdUp: e.holdUp, offUp: e.offUp, guard: e.guard && e.off === 'shield', arms: e.pull ? 'aim' : null, worn: e.worn, book: e.book, gourd: e.gourd })
      }
    },
  }
}
