// The button for talking, and who is near enough to hear. What does the talking (voice.js) is only fetched when somebody near talks, or we do. We hear them from the start: whoever does not want to clicks their name, or turns the voices down in the options.
import { icon } from './icons.js'

const make = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e }

/** game: { send(wish), shared(), say(text), where(id), typing() }. */
export function createTalk(game, touch) {
  const word = make('span'), button = make('button', { type: 'button' }, ...touch ? [icon('talk')] : [], make('i'), word), list = make('ul'), root = make('div', { id: 'talk' }, button, list)
  let voice = null, loading = null, asking = false
  const draw = () => { root.dataset.on = voice?.on ? voice.open ? 'open' : 'shut' : 'off'; button.ariaPressed = !!voice?.open; word.textContent = asking ? 'Asking...' : voice?.on ? voice.open ? 'You are heard' : 'Muted' : touch ? 'Talk' : 'V  Talk' }
  // only who talks, and whoever we do not hear: a list of all who stand about is in the way
  const show = people => list.replaceChildren(...people.filter(p => p.late || p.mute).map(p => make('li', {}, make('button', { type: 'button', className: `${p.talks ? 'talks' : ''} ${p.mute ? 'mute' : ''}`, textContent: p.name, title: p.mute ? 'Hear them again' : 'Do not hear them', onclick() { voice?.mute(p.id) } }))))
  const open = () => loading ??= import('./voice.js').then(({ createVoice }) => voice = createVoice({ send: (id, data) => game.send(['rtc', id, data]), say: (ids, piece) => game.send(['said', ids, piece]), where: game.where, show, lost: () => { self.leave(); game.say('The microphone is gone. Press Talk to try again') } })).catch(e => { loading = null; throw e })
  const self = {
    /** First time: ask for the microphone. Then: mute, and speak again. */
    async press() {
      if (asking) return
      if (voice?.on) { voice.open = !voice.open; return draw() }
      if (!game.shared()) return game.say('Talking works in the shared world. You play alone right now')
      if (!navigator.mediaDevices?.getUserMedia) return game.say('This browser cannot use a microphone here')
      asking = true; draw()
      try {
        await (await open()).start()
        game.send(['voice', 1]); game.say('Whoever is near can hear you')
      } catch (e) { game.say(e.name === 'NotAllowedError' ? 'The browser did not allow the microphone' : 'No microphone was found') } finally { asking = false; draw() }
    },
    /** The microphone is off. We still hear the others. */
    leave() { if (!voice?.on) return; voice.stop(); game.send(['voice', 2]); draw() },
    get on() { return !!voice?.on },
    /** We are in the shared world (again), or no longer. */
    back() { self.near([]); game.send(['voice', voice?.on ? 1 : 2]) },
    near(people) { if (loading || people.length) open().then(v => v.near(people)).catch(() => {}) },
    hear(id, text) { loading?.then(v => v.hear(id, text)).catch(() => {}) },
    said(id, text) { voice?.said(id, text) },
  }
  button.onclick = () => { button.blur(); self.press() }
  addEventListener('keydown', e => { if (e.code === 'KeyV' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.matches?.('input,textarea') && !game.typing()) self.press() })
  draw(); document.getElementById('hud').after(root)
  return self
}
