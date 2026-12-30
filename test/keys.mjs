// node test/keys.mjs: nothing in the code has the same name twice in one object. The later one would win without a word, as when nobody could hand over the scroll.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { parseAst } from 'vite'

const twice = []
for (const dir of ['src', 'server']) for (const file of readdirSync(dir, { recursive: true }).filter(f => f.endsWith('.js'))) {
  const text = readFileSync(`${dir}/${file}`, 'utf8'), look = n => {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(look)
    if (n.type === 'ObjectExpression') { const seen = new Set(); for (const p of n.properties) { if (p.type !== 'Property' || p.computed) continue; const name = `${p.kind === 'init' ? '' : p.kind} ${p.key.name ?? p.key.value}`; if (seen.has(name)) twice.push(`${dir}/${file}:${text.slice(0, p.start).split('\n').length}${name}`); seen.add(name) } }
    for (const k in n) if (k !== 'type') look(n[k])
  }
  look(parseAst(text))
}
assert.deepEqual(twice, [])
console.log('keys ok')
