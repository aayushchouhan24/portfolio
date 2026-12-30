import * as THREE from 'three'
import { breath } from './breath.js'
import { ink } from './ink.js'
import { MEASURES } from './measures.js'

// Each language: the fonts it may be set in, then its words. The first font is also the fallback.
const LANGUAGES = {
  en: [['400 "Berkshire Swash"', 'italic 800 "Playfair Display"', '400 "Style Script"', '900 "Elsie Swash Caps"', '400 "Playball"', '400 "Gloock"', '700 "Oleo Script Swash Caps"', '400 "Great Vibes"'],
    'Aayush|Chouhan|developer|creative|hacker|builder|breaker|reverse engineer|pentester|three.js|WebGL|GLSL|shaders|shery.js|React|Node.js|Next.js|TypeScript|C++|Kotlin|Java|Python|Android|ESP32|hardware|bluetooth|discord bots|community|security|exploit|bug hunter|open source|npm|AI agents|MCP|automation|motion|3D|design|Figma|GSAP|Redis|Docker|AWS|Bhopal|Sheryians|curious|tinkerer|traveller|anime|Ladakh|Spiti|Kashmir|gamer|steganography|full stack|maker|dreamer|night owl|root|sudo|ship it|why not?|glitch|pixels|macro keyboard|e-ink|memory editing|vertex|fragment|localhost|undefined|404|plus ultra|chaos|magic|jugaad|chai|wild|loud|play|break it|fix it|again'],
  hi: [['800 "Noto Serif Devanagari"'], 'आयुष|चौहान|निर्माता|जिज्ञासु|हैकर|जुगाड़|भोपाल|सपने|कोड|रचनात्मक|यात्री|चाय|पागलपन|खोज'],
  ja: [['800 "Shippori Mincho"', '400 "Yuji Boku"', '400 "Kaisei Decol"'], '開発者|創造|ハッカー|好奇心|無限|夢|忍者|革命|魔法|冒険|作る|壊す|アーユシュ|コード|未来'],
  ko: [['400 "Song Myung"', '400 "East Sea Dokdo"'], '개발자|창작|해커|호기심|꿈|무한|마법|모험|아유시|코드|미래'],
  zh: [['400 "Ma Shan Zheng"', '400 "Liu Jian Mao Cao"'], '开发者|创造|黑客|好奇|梦想|无限|自由|未来|代码|阿尤什'],
  ar: [['400 "Lalezar"'], 'آيوش|مطور|مبدع|هاكر|فضول|حلم|برمجة|مستقبل|سحر'],
  he: [['800 "Frank Ruhl Libre"'], 'מפתח|יוצר|האקר|סקרן|חלום|קוד'],
  ru: [['italic 800 "Playfair Display"', '400 "Marck Script"'], 'Аюш|разработчик|хакер|творец|мечта|код|любопытный|будущее|магия'],
  el: [['400 "GFS Didot"'], 'δημιουργός|χάκερ|όνειρο|κώδικας|περιέργεια|μέλλον'],
  th: [['700 "Charm"', '400 "Chonburi"'], 'นักพัฒนา|แฮกเกอร์|สร้างสรรค์|ความฝัน|โค้ด|อนาคต'],
  ta: [['700 "Arima"'], 'ஆயுஷ்|கனவு|படைப்பாளி|குறியீடு'],
  bn: [['400 "Galada"'], 'আয়ুষ|স্বপ্ন|হ্যাকার|কৌতূহল|নির্মাতা'],
  gu: [['700 "Rasa"'], 'આયુષ|સર્જક|સપના|હેકર'],
  pa: [['700 "Noto Serif Gurmukhi"'], 'ਆਯੂਸ਼|ਸੁਪਨੇ|ਹੈਕਰ|ਕੋਡ'],
  te: [['700 "Noto Serif Telugu"'], 'ఆయుష్|కల|హ్యాకర్|కోడ్'],
  kn: [['700 "Noto Serif Kannada"'], 'ಆಯುಷ್|ಕನಸು|ಹ್ಯಾಕರ್'],
  ml: [['700 "Noto Serif Malayalam"'], 'ആയുഷ്|സ്വപ്നം|ഹാക്കർ'],
  es: [['400 "Playball"', '400 "Berkshire Swash"'], 'desarrollador|creativo|curioso|sueños|rompo cosas'],
  fr: [['400 "Great Vibes"', 'italic 800 "Playfair Display"'], 'créateur|rêveur|bidouilleur|curieux'],
  de: [['900 "Elsie Swash Caps"', '400 "Gloock"'], 'Entwickler|Schöpfer|Neugier|Träumer'],
  it: [['400 "Style Script"'], 'creatore|sognatore|curiosità'],
  pt: [['700 "Oleo Script Swash Caps"'], 'criador|sonhador|código'],
  tr: [['italic 800 "Playfair Display"'], 'geliştirici|yaratıcı|hayal'],
  vi: [['italic 800 "Playfair Display"'], 'nhà phát triển|sáng tạo|ước mơ'],
  pl: [['italic 800 "Playfair Display"'], 'twórca|marzyciel|ciekawość'],
  id: [['400 "Playball"'], 'pengembang|pencipta|impian'],
  sw: [['400 "Berkshire Swash"'], 'msanidi|ndoto|ubunifu'],
  ka: [['700 "Noto Serif Georgian"'], 'შემოქმედი|ოცნება|კოდი|ჰაკერი'],
  hy: [['700 "Noto Serif Armenian"'], 'ստեղծող|երազ|կոդ'],
  am: [['700 "Noto Serif Ethiopic"'], 'ህልም|ፈጣሪ|ኮድ'],
  km: [['400 "Moul"'], 'សុបិន|អ្នកបង្កើត'],
  si: [['800 "Abhaya Libre"'], 'සිහිනය|නිර්මාණ'],
  my: [['700 "Padauk"'], 'အိပ်မက်|ဖန်တီးသူ'],
  runes: [['400 "Noto Sans Runic"'], 'ᚨᛃᚢᛋᚺ|ᚺᚨᚲᛖᚱ'],
  tifinagh: [['400 "Noto Sans Tifinagh"'], 'ⴰⵢⵓⵛ'],
}

// Whole sentences that run through the rows. Facts come from About.MD.
const SENTENCES = [
  'I build things and I break things', 'from shaders to servers', 'from phone apps to circuit boards', 'I learn by building and refine until it shines',
  'seven years of building', 'three hundred projects and counting', 'eleven packages on npm', 'I wrote shery.js', 'I want to know how it works all the way down',
  'from Bhopal with code', 'shaders by night', 'break a problem down, prototype fast', 'software that touches the physical world',
]

/** Every font we use with the letters it must hold. tools/pack.mjs turns this into the shipped font files. */
export function fontLetters(heroText) {
  const letters = new Map([['400 "Playfair"', 'Experience with sound or without']])   // the gate's; first, because it is shown first
  for (const [fonts, words] of Object.values(LANGUAGES)) for (const f of fonts) letters.set(f, (letters.get(f) || '') + words)
  const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('')
  LANGUAGES.en[0].forEach((f, i) => letters.set(f, letters.get(f) + SENTENCES.join('') + heroText + (i < 2 ? ascii : '')))   // these two also set the site
  return [...letters].map(([font, text]) => [font, [...new Set(text)].join('')])
}

// Easter eggs: people, hidden among the other words. Set in the two fonts that hold every letter.
const NAMES = 'Mummy|Papa|Nandini Didi|Muskan Didi|Harsh Bhiya|Patel Bhiya|Ankur|Akarsh Bhiya|Dhanesh Bhiya|Adarsh Bhiya|Apoorva|Anurag'

const SIZE = 4096

/** What MEASURES was made from: other words, fonts or sizes, and it no longer counts. */
const keyOf = heroes => { let h = 0; for (const c of JSON.stringify([heroes.map(([w, f]) => [w, f]), LANGUAGES, SENTENCES, NAMES, SIZE])) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h }

/** Finds each word its place on the sheet, at once: they hold { u0, v0, u1, v1, aspect }. draw(): then puts them there, and returns the texture. measured: for measures.js, see there. */
export function buildAtlas(heroes, known = MEASURES.key === keyOf(heroes) ? MEASURES.list : null) {
  const g = known ? null : document.createElement('canvas').getContext('2d')
  let x = 0, y = 0, row = 0
  const measured = [], draws = [], face = (font, px) => font.replace('"', `${px}px "`) + ', sans-serif'
  /** [size of the type, room to its left, room it takes, its line]. To ask the browser costs a slow phone seconds. */
  const measure = (word, font, h) => {
    // scale each font so its tallest strokes fill the cell: scripts then look equally big
    const set = px => { g.font = face(font, px); return g.measureText(word) }
    let m = set(100)
    const px = Math.min(h * 0.92, 100 * h * 0.86 / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent))
    m = set(px)
    const pad = h * 0.09, w = Math.ceil(m.actualBoundingBoxLeft + m.actualBoundingBoxRight + pad * 2)
    const ink = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent
    // small letters sit on a shared line, tall words are centred
    return [px, pad + m.actualBoundingBoxLeft, w, ink < h * 0.6 ? h * 0.76 : (h - ink) / 2 + m.actualBoundingBoxAscent].map(v => +v.toFixed(2))
  }
  const put = (word, font, h) => {
    const at = known ? known.slice(measured.length, measured.length + 4) : measure(word, font, h), [px, left, w, base] = at; measured.push(...at)
    if (x + w > SIZE || h !== row) { if (x) y += row; x = 0; row = h }
    if (y + h > SIZE) throw new Error('word atlas is full')
    const X = x + left, Y = y + base; draws.push([word, font, px, X, Y])
    const r = { u0: x / SIZE, v0: 1 - (y + h) / SIZE, u1: (x + w) / SIZE, v1: 1 - y / SIZE, aspect: w / h }
    x += w
    return r
  }
  const big = []
  for (const [word, font] of heroes) big.push(put(word, font, 208))
  const latin = [], world = []
  for (const [lang, [fonts, list]] of Object.entries(LANGUAGES)) for (const [i, word] of list.split('|').entries()) {
    if (lang === 'en') for (const j of [0, 3]) latin.push(put(word, fonts[(i + j) % fonts.length], 88))
    else world.push(put(word, fonts[i % fonts.length], 88))
  }
  const sentences = SENTENCES.map((s, i) => s.split(' ').map(w => put(w, LANGUAGES.en[0][[1, 0, 5][i % 3]], 88)))
  const names = NAMES.split('|').map((w, i) => put(w, LANGUAGES.en[0][i % 2], 88))
  return {
    big, latin, world, sentences, names, measured: { key: keyOf(heroes), list: measured },
    /** faces: the fonts as they came in the pack, for a worker has none of the page's. */
    async draw(faces) {
      let texture
      try {
        const picture = await new Promise((ok, no) => { const w = new Worker(new URL('./sheet.worker.js', import.meta.url), { type: 'module' }), end = f => v => { w.terminate(); f(v) }; w.onmessage = e => end(ok)(e.data); w.onerror = end(no); w.postMessage({ size: SIZE, faces, draws }) })
        texture = new THREE.Texture(picture); texture.flipY = false; texture.needsUpdate = true
      } catch (e) {   // an old browser: on the page itself, a little at a time
        console.warn('drawn on the page itself', e.message)
        const canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE }), put = ink(canvas.getContext('2d'), SIZE)
        for (const word of draws) { await breath(24); put(word) }
        texture = new THREE.CanvasTexture(canvas)
      }
      texture.format = THREE.RedFormat   // one channel is enough: a quarter of the memory
      return texture
    },
  }
}

/** Words bent around circles, merged into one geometry. rings: [{ r, h, z, wall, color }]; wall = stand on the tunnel wall. */
export function ringGeometry(rings, rects, random) {
  const pos = [], uv = [], col = [], idx = [], SEG = 8
  for (const { r, h, z, wall, color } of rings) {
    const c = new THREE.Color(color)
    let a = random() * 6.28, misses = 0
    const end = a + Math.PI * 2
    while (misses < 12) {
      const w = rects[Math.floor(random() * rects.length)]
      const span = (w.aspect * h) / r
      if (a + span > end || span > 2) { misses++; continue }
      const base = pos.length / 3, glow = 0.55 + 1.1 * random() ** 3
      for (let i = 0; i <= SEG; i++) for (const v of [0, 1]) {
        const th = -(a + span * i / SEG), rr = wall ? r : r + v * h
        pos.push(Math.cos(th) * rr, Math.sin(th) * rr, wall ? z + v * h : z)
        col.push(c.r * glow, c.g * glow, c.b * glow)
        uv.push(w.u0 + (w.u1 - w.u0) * i / SEG, v ? w.v1 : w.v0)
      }
      for (let i = 0; i < SEG; i++) { const k = base + i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) }
      a += span + h / r * 0.12
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  geo.setIndex(idx)
  return geo
}
