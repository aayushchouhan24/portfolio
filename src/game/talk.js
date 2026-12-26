// The button for talking, and who is near enough to hear. What does the talking (voice.js) is only fetched when somebody near talks, or we do. We hear them from the start: whoever does not want to clicks their name, or turns the voices down in the options.
import { icon } from './icons.js'
import { S, set } from './settings.js'

const make = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e }

/** game: { send(wish), shared(), say(text), where(id), typing() }. */
export function createTalk(game, touch) {
  const word = make('span'), button = make('button', { type: 'button' }, ...touch ? [icon('talk')] : [], make('i'), word), list = make('ul'), root = make('div', { id: 'talk' }, button, list)
  let voice = null, loading = null, asking = false, group = '', groups = [], pass = '', tried = ''   // group: the one we talk to, '' for who is near
  const draw = () => { root.dataset.on = voice?.on ? voice.open ? 'open' : 'shut' : 'off'; button.ariaPressed = !!voice?.open; word.textContent = asking ? 'Asking...' : voice?.on ? voice.open ? group ? `${group}${S.nearby ? ' and nearby hear' : ' hears'} you` : 'You are heard' : 'Muted' : touch ? 'Talk' : group ? `V  Talk to ${group}` : 'V  Talk' }
  // only who talks, and whoever we do not hear: a list of all who stand about is in the way
  const show = people => list.replaceChildren(...people.filter(p => p.late || p.mute).map(p => make('li', {}, make('button', { type: 'button', className: `${p.talks ? 'talks' : ''} ${p.mute ? 'mute' : ''}`, textContent: p.name, title: p.mute ? 'Hear them again' : 'Do not hear them', onclick() { voice?.mute(p.id) } }))))
  const open = () => loading ??= import('./voice.js').then(({ createVoice }) => voice = createVoice({ send: (id, data) => game.send(['rtc', id, data]), say: (ids, piece) => game.send(['said', ids, piece]), where: game.where, show, lost: () => { self.leave(); game.say('The microphone is gone. Press Talk to try again') } })).catch(e => { loading = null; throw e })
  const tell = () => game.send(['voice', voice?.on ? 1 : 2, +S.nearby])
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
        tell(); game.say(group ? `${group} can hear you${S.nearby ? ', and so can whoever is near' : ', and nobody else'}` : 'Whoever is near can hear you. For a group: Menu, Voice Group')
      } catch (e) { game.say(e.name === 'NotAllowedError' ? 'The browser did not allow the microphone' : 'No microphone was found') } finally { asking = false; draw() }
    },
    /** The microphone is off. We still hear the others. */
    leave() { if (!voice?.on) return; voice.stop(); tell(); draw() },
    get on() { return !!voice?.on },
    /** We are in the shared world (again), or no longer. */
    back() { self.near([]); tell(); if (group) game.send(['group', group, pass]) },
    /** Whether we, in a group, also talk with who is near. */
    nearby() { set('nearby', !S.nearby); tell(); draw() },
    /** Voice groups: they hear each other from anywhere. '' leaves ours. */
    join(name, word = '') { tried = word; game.send(['group', name, word]) },
    get group() { return group }, get groups() { return groups },   // groups: [name, who is in it, whether it asks for a password]
    grouped(list, mine) { if (mine !== group) pass = mine ? tried : ''; if (mine !== group) game.say(mine ? voice?.on ? `${mine} can hear you now` : `You hear ${mine} now. Press ${touch ? 'the microphone' : 'V'} to talk` : 'You left the group. Whoever is near still hears you'); groups = list; group = mine; draw(); self.changed?.() },
    near(people) { if (loading || people.length) open().then(v => v.near(people)).catch(() => {}) },
    hear(id, text) { loading?.then(v => v.hear(id, text)).catch(() => {}) },
    said(id, text) { voice?.said(id, text) },
  }
  button.onclick = () => { button.blur(); self.press() }
  addEventListener('keydown', e => { if (e.code === 'KeyV' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.matches?.('input,textarea') && !game.typing()) self.press() })
  draw(); document.getElementById('hud').after(root)
  return self
}
