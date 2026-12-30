// Single characters from the words of the film, so our own fonts take over from the system's as they land.
const FONTS = '"Playfair Display","Shippori Mincho","Song Myung","Noto Serif Devanagari","GFS Didot","Frank Ruhl Libre","Charm","Arima","Noto Serif Georgian",serif'
const SCRIPTS = ['आयषचहनमतजसकरगभपख', '開発者創造好奇心無限夢忍革命魔法冒険', '개발자창작해커호기심꿈무한마법', 'хакертвоцмчдлюбпынйущ', 'δημιουργςχκνπλ', 'מפתחיוצראקסלד', 'นกพฒสรงค', 'கனவபடளய', 'შემოქდიცნბაკრ', 'アユシコハカ']
/** About how wide a character of each is at a size of 100. To measure them all kept a slow phone busy for a second. */
const WIDE = [72, 100, 96, 66, 62, 62, 68, 104, 66, 100]
const ROWS = 8
const pick = list => list[Math.floor(Math.random() * list.length)]

/**
 * The start button is its own loader: a cipher in many scripts that turns into the real text as the site loads.
 * The characters roll as compositor animations, so they keep going while the body is being built.
 */
export function decipher(button) {
  const text = button.textContent
  button.setAttribute('aria-label', text)
  button.textContent = ''
  const cells = [...text].map(c => {
    const el = button.appendChild(document.createElement('span'))
    el.ariaHidden = true
    el.appendChild(document.createElement('b')).textContent = c
    return el
  })
  const size = parseFloat(getComputedStyle(button).fontSize), home = cells.map(el => el.offsetLeft / size), end = cells.at(-1).offsetWidth / size + home.at(-1)
  const width = home.map((x, i) => (home[i + 1] ?? end) - x)
  const coded = [...text].flatMap((c, i) => c === ' ' ? [] : [i]), total = coded.length
  const even = coded.reduce((sum, i) => sum + width[i], 0) / total * 1.12   // a coded character's room: all the same
  const shift = cells.map(() => 0)
  let part = 0, timer

  for (const i of coded) {
    const roll = cells[i].appendChild(document.createElement('i')), column = roll.appendChild(document.createElement('span'))
    roll.style.cssText = `width:${even}em;font-family:${FONTS}`
    let script
    for (let n = 0; n < ROWS; n++) {
      script = pick(SCRIPTS.filter(s => s !== script))
      const row = column.appendChild(document.createElement('span')), glyph = row.appendChild(document.createElement('span'))
      glyph.textContent = pick([...script])
      glyph.style.fontSize = `${Math.min(0.8, even * 92 / WIDE[SCRIPTS.indexOf(script)])}em`
    }
    column.animate([{ transform: 'none' }, { transform: 'translateY(-100%)' }], { duration: ROWS * (85 + 60 * Math.random()), iterations: Infinity, easing: `steps(${ROWS})` })
  }

  /** Coded cells are even, real letters have their own width: slide everyone to where that puts them. */
  function place(time) {
    const room = width.map((w, i) => coded.includes(i) ? even : w)
    let x = home[0] + (end - home[0] - room.reduce((a, b) => a + b)) / 2
    return Promise.all(cells.map((el, i) => {
      const from = shift[i], to = shift[i] = x + room[i] / 2 - home[i] - width[i] / 2
      x += room[i]
      return el.animate([{ transform: `translateX(${from}em)` }, { transform: `translateX(${to}em)` }], { duration: time, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' }).finished
    }))
  }
  function solve(delay = 0) {
    const i = pick(coded), [letter, roll] = cells[i].children
    coded.splice(coded.indexOf(i), 1)
    roll.animate({ opacity: 0 }, { duration: 160, delay, fill: 'forwards' }).finished.then(() => roll.remove())
    letter.animate({ opacity: 1 }, { duration: 260, delay, fill: 'forwards' })   // apart from the glow, which would tie it to the busy main thread
    letter.animate([{ textShadow: '0 0 .5em #fff' }, { textShadow: '0 0 .3em #fff', offset: 0.3 }, { textShadow: '0 0 .3em #fff0' }], { duration: 900, delay })
  }
  function step() {
    if (total - coded.length < Math.floor(part * total)) { solve(); place(260) }
    timer = setTimeout(step, 65)
  }
  place(0)
  timer = setTimeout(step, 250)
  return {
    /** 0..1: how much of the text may be readable. */
    progress(p) { part = p },
    /** Solves the rest. Resolves when the text can be read. */
    async settle() {
      clearTimeout(timer)
      const gap = 400 / coded.length   // however many are left, it takes the same short moment
      for (let n = 0; coded.length; n++) solve(n * gap)
      await place(600)
    },
  }
}
