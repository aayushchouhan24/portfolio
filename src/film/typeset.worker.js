import { compose } from './compose.js'
onmessage = async ({ data }) => { const out = await compose(data); postMessage(out, [...Object.values(out.attributes).map(([a]) => a.buffer), out.normal.buffer, out.cover.buffer]) }
