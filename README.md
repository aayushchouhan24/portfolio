# Aayush Chouhan: portfolio

A film made of words, a block island you can play with others, and a journey through paper and ink to all my projects. Three.js, no framework.

**Live: [aayushchouhan.in](https://aayushchouhan.in)** · projects only: [projects.aayushchouhan.in](https://projects.aayushchouhan.in) ([code](https://github.com/aayushchouhan24/showcase))

## Run it

```
npm install
npm run dev
npm test
```

No setup is needed: without a `.env` the shared world runs beside the page and forgets everything when it stops. `.env.example` lists what can be set.

## Where things are

| Folder | What it holds |
|---|---|
| `src/film` | The opening film: my body made of words, the camera, the letters |
| `src/world` | The rules of the island. Runs on the server and in the browser, so it never touches the page |
| `src/game` | What the player sees and hears of the island: drawing, screens, sound, touch, the line to the server |
| `src/journey` | Behind the nether gate: the flight, the white world, paper, ink, the project rooms |
| `server` | The shared world: accounts, the socket, and who runs it |
| `api` | Vercel function: which set of sounds is on |
| `public` | Only the packed film: the first thing a visitor waits for comes from the same address. Sounds, pictures and films are on ImageKit |
| `tools` | Scripts that make the files in `public` |
| `deploy` | How the server gets onto its machine |
| `test` | `npm test` |

`src/main.js` starts the film. Nothing of the island loads before the film runs, and the journey loads when the gate is near.

## How it is online

```
browser ── site and /admin ─────────── Vercel
   │
   └── wss: the shared world ── Render (main) ───┬── MongoDB  players with their accounts, the island
                             └─ Render (spare) ──┴── Redis  who runs the world now
```

Only one machine may run the world at a time. The right to do so lies in Redis for 15 seconds and is renewed all the time. If the main machine goes silent, players land on the spare one with their things; when it comes back, the spare one saves, hands over and sends everybody back. When the site is renewed, the new machine calls the world over with its first visitor, for the old one goes on for another minute.

A push to `main` tests everything and then deploys: Vercel and both Render servers, each by itself.

The main server can also move to a machine on AWS. `deploy/setup.sh` and the last job in `.github/workflows/deploy.yml` are written for that, but have not run yet: the job is skipped until `AWS_ROLE` is set.

## Sounds

[SOUNDS.md](SOUNDS.md) says where every sound comes from. Not an official Minecraft product; not approved by or associated with Mojang or Microsoft.
