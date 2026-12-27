# Where the sounds come from

There are two sets, and the switch between them is on `/admin`:

1. **Minecraft Wiki (default).** The game plays the recordings straight from `https://minecraft.wiki/images/…`; `src/game/wiki.js` lists the links. No file is copied into this project or onto the site. The recordings belong to Mojang: if they or the wiki object, switch to our own set.
2. **Our own.** The free recordings below. They also play whenever a wiki file or the switch itself does not answer, and in browsers that cannot decode .ogg.

## Our own set

Every sound of this set is a real recording released under CC0 (public domain): free to use on a public site, no credit required. `tools/sounds.py` cuts them into `public/blocks.mp3` (upload it to ImageKit as `portfolio/sound/blocks.mp3`, then delete it here) and writes `src/game/sounds.json`.

From OpenGameArt (each pack unpacked into `<folder>/<name>/x`):

| name | pack |
|---|---|
| foot | https://opengameart.org/content/fantozzis-footsteps-grasssand-stone |
| snow | https://opengameart.org/content/4-dry-snow-steps |
| wood | https://opengameart.org/content/100-cc0-metal-and-wood-sfx |
| brk | https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx |
| sfx | https://opengameart.org/content/100-cc0-sfx |
| rpg | https://opengameart.org/content/50-rpg-sound-effects |
| rpg80 | https://opengameart.org/content/80-cc0-rpg-sfx |
| crea | https://opengameart.org/content/80-cc0-creature-sfx |
| slime | https://opengameart.org/content/40-cc0-water-splash-slime-sfx |
| swish | https://opengameart.org/content/swishes-sound-pack |
| more | splash1_0, splash2_0: https://opengameart.org/content/water-splash-and-sand-footsteps, swim: https://opengameart.org/content/skippy-fish-water-sound-collection |

From Kenney (https://kenney.nl/assets/impact-sounds, CC0), as packed in https://github.com/Boyquotes/kenney-impact-sounds-for-godot, all files in `imp/k`: blows on stone, wood and metal, steps on wood and concrete.

No sound in this set is Minecraft's own. The length, fade and colour of the water, wood and stone takes were matched by measurement to sounds of the game; the recordings themselves are the free ones listed.

From BigSoundBank by Joseph Sardin (https://bigsoundbank.com/licenses.html), `https://bigsoundbank.com/UPLOAD/ogg/<number>.ogg`:

- pig 1658 as `pig/pig.ogg`, cow 2382 as `cow/cow.ogg`, sheep 2343 as `sheep/sheep.ogg`
- in `bsb/`: cow 2383 to 2385, sheep 2345 2347 2349 2351, hen 0453, zombie 2109 to 2112, bones 0596 1408 1409, archery 0548 0549, apple 3081 3082, splash 1529 1530, fireplace 0030, explosion 1023, steps in grass 1253, brook 0864, lighter 0049, match 2131

## The drawn world behind the gate

The world of the stick fighters and the ship that takes us home have a set of their own, whatever the switch says. `python tools/tones.py <folder>` cuts it into `src/journey/tones.mp3` (upload it, see below) and writes `src/journey/tones.json`; both belong to the site and are built with it. The recordings are CC0 (public domain) and come from two npm packages (`npm pack <name>`):

| folder | package | what we take |
|---|---|---|
| kit | `@fastmotion/sfx@0.7.0`, folder `package` (SFX Kit by Wyzowl, CC0) | whooshes, pops, deep booms, paper |
| kenney | `game-sound-effects@0.2.5`, folder `package/public/sounds` (only the packs of https://kenney.nl, CC0) | blows, steps, cloth, glass, engines, explosions |

## Bosses, dragons, bandits and those who ate a fruit

Nothing of these is Minecraft's, whatever the switch says. `python tools/foes.py <folder>` cuts them into `src/game/foes.mp3` (upload it, see below) with `foes.json`, and makes `src/game/battle.mp3`, the music of a boss fight. Everything is CC0 (public domain); wind, thunder, ice and blows are partly computed in the script.

| folder | pack |
|---|---|
| crea | https://opengameart.org/content/80-cc0-creature-sfx |
| rpg | https://opengameart.org/content/80-cc0-rpg-sfx |
| battle.mp3 | "Battle Theme A", https://opengameart.org/content/battle-theme-a |

## Where the files are

The sounds of our own are on ImageKit, except the voices and cries made last, which are in `public/voices` and played from the site itself. The others are not in this repository. They are on ImageKit, in `portfolio/sound`: `tones.mp3`, `foes.mp3`, `battle.mp3`, and `voices/` with one file for each speaker and `powers.mp3`. The tools write them to disk; upload them, do not commit them, and raise the `?v=` in `src/game/sound.js` or `src/journey/tones.js`, because browsers keep a file for a year.

## Voices and powers

The lines in `tools/voices.json` were written for this world, and spoken by two kinds of voices. Aayush made those of the eight friends, the pirates, SMILE users, dinosaur users and agents, the Fire Dragon and all other lords except the Ember Lord, the Ice Dragon, the Earth Dragon, Patolli and Licht, with an outside voice tool. The rest, those five and the people of the village, are invented: Qwen3-TTS made each from a description in words, none after a real person or an actor. `python tools/voices.py <folder>` speaks them, `python tools/voicepack.py <folder> <out>` cuts them, writes `src/game/voices.json` and makes the sounds of the powers out of nothing but numbers.

## Cries of each kind of people

Pirates, SMILE users, dinosaur users, the men and women of Baroque Works, the lords and the dragons each have grunts, pains, deaths and roars of their own. `python tools/kin.py <folder>` cuts them into `public/voices/kin.mp3` and `src/game/kin.json`. Everything is CC0 (two packs are offered under a choice of licences, CC0 among them). Each pack is unpacked into `<folder>/<name>/x`; a single file is called `all`.

| name | pack |
| --- | --- |
| crea | https://opengameart.org/content/80-cc0-creature-sfx |
| crea2 | https://opengameart.org/content/80-cc0-creture-sfx-2 |
| rpgp | https://opengameart.org/content/rpg-sound-pack |
| beast | https://opengameart.org/content/monster-or-beast-sounds |
| death | https://opengameart.org/content/grunts-male-death-and-pain |
| yell | https://opengameart.org/content/male-gruntyelling-sounds |
| strain | https://opengameart.org/content/15-vocal-male-strainhurtpainjump-sounds |
| femhurt | https://opengameart.org/content/female-hurt-grunts-groans |
| dyingf | https://opengameart.org/content/dying-voices-female-rpg |
