// The button for talking, and who is near enough to hear. What does the talking (voice.js) is only fetched when somebody wants it.
const make = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e }

/** game: { send(wish), shared(), say(text), far(id), typing() }. */
export function createTalk(game, touch) {
  const word = make('span'), button = make('button', { type: 'button' }, make('i'), word), list = make('ul'), root = make('div', { id: 'talk' }, button, list)
  let voice = null, asking = false
  const draw = () => { root.dataset.on = voice ? voice.open ? 'open' : 'shut' : 'off'; button.ariaPressed = !!voice?.open; word.textContent = asking ? 'Asking...' : voice ? voice.open ? 'You are heard' : 'Muted' : touch ? 'Talk' : 'V  Talk' }
  const show = people => list.replaceChildren(...people.map(p => make('li', {}, make('button', { type: 'button', className: `${p.talks ? 'talks' : ''} ${p.mute ? 'mute' : ''}`, textContent: p.name, title: p.mute ? 'Hear them again' : 'Do not hear them', onclick() { voice?.mute(p.id) } }))))
  const self = {
    /** First time: ask for the microphone. Then: mute, and speak again. */
    async press() {
      if (asking) return
      if (voice) { voice.open = !voice.open; return draw() }
      if (!game.shared()) return game.say('Talking works in the shared world. You play alone right now')
      if (!navigator.mediaDevices?.getUserMedia) return game.say('This browser cannot use a microphone here')
      asking = true; draw()
      try {
        const { createVoice } = await import('./voice.js')
        voice = await createVoice({ send: (id, data) => game.send(['rtc', id, data]), far: game.far, show, lost: () => self.leave() })
        game.send(['voice', 1]); game.say('Whoever is near and talks too can hear you')
      } catch (e) { game.say(e.name === 'NotAllowedError' ? 'The browser did not allow the microphone' : 'No microphone was found') } finally { asking = false; draw() }
    },
    /** Out of it altogether: the microphone is off, and we hear nobody. */
    leave() { if (!voice) return; voice.end(); voice = null; game.send(['voice', 0]); draw() },
    get on() { return !!voice },
    /** We are in the shared world (again), or no longer. */
    back() { voice?.near([]); if (voice) game.send(['voice', 1]) },
    near(people) { voice?.near(people) },
    hear(id, text) { voice?.hear(id, text) },
  }
  button.onclick = () => { button.blur(); self.press() }
  addEventListener('keydown', e => { if (e.code === 'KeyV' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.matches?.('input,textarea') && !game.typing()) self.press() })
  draw(); document.getElementById('hud').after(root)
  return self
}
