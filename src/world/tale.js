// The story of the island: who tells it, what lies hidden, and the book everybody carries. Plain data.
import { PORTAL, SPAWN, VILLAGE } from './spot.js'

/** People who tell a part of it. at: the column they stand in, skin: a model of bodies.js. */
export const TELLERS = [
  { id: 'aayush', name: 'Aayush', skin: 'me', at: [SPAWN[0] - 5.5, SPAWN[2] - 5], says: [
    'Hey! You came in through my eye. I am Aayush Chouhan, and this island is my portfolio.',
    'I am a creative developer, a software developer and a security person. I build things, and I break things to see how they work.',
    'Seven years, more than 300 projects: 3D for the web, AI tools, Android apps, Discord bots and small electronics.',
    'You carry my book. Open it when you are lost. One road runs around the whole island. Twelve places lie on it, and each one is a chapter of my story.',
    'My work is not here, though. Go straight north, through the village. At its end stands a purple gate. Walk in.' ] },
  { id: 'keeper', name: 'Gatekeeper', skin: 'mason', at: [PORTAL.x + 8.5, PORTAL.z + 9.5], says: [
    'This gate does not lead to the Nether. It leads to a white place where a man sits and reads.',
    'Go close to him, and his book takes you in. Every project Aayush has made is drawn in there.',
    'Do not fight the current. Let it carry you.' ] },
  { id: 'librarian', name: 'Librarian', skin: 'fletcher', at: [VILLAGE.x - 8.5, VILLAGE.z - 3.5], says: [
    'I keep the libraries. Not the ones with paper: the ones on npm. Aayush has published eleven.',
    'Shery.js is the best known: effects for websites, more than 300 stars on GitHub. He wrote it alone.',
    'Together they were downloaded about 42,000 times in the last year.' ] },
  { id: 'tinkerer', name: 'Tinkerer', skin: 'smith', at: [VILLAGE.x + 8.5, VILLAGE.z - 3.5], says: [
    'See these hands? Solder. Aayush makes things too: macro keyboards, screens of electronic ink, lights that follow the music.',
    'Most of them run on an ESP32, a chip smaller than an emerald.',
    'If a thing has a wire, he will put a web page on it.' ] },
  { id: 'crier', name: 'Town crier', skin: 'butcher', at: [VILLAGE.x + 7.5, VILLAGE.z + 5.5], says: [
    'Hear, hear! Thousands of students talk in the Discord servers of Sheryians Coding School, and Aayush looks after all of them.',
    'He also wrote the bots there. Mr. Bot has its own small programming language!',
    'By day he works on the school\'s platform. By night, well, you are standing in it.' ] },
]

const GITHUB = 'https://github.com/aayushchouhan24', LINKEDIN = 'https://www.linkedin.com/in/aayushchouhan24/'
/**
 * The stations of the story, chapter by chapter along the road. landmarks.js builds what stands there and gives them x, y and z. hint: where to look.
 * area: the name that floats over it; facts: [number, what of]; rows: [when, what, where]; pics: projects whose pictures are shown, the first on the board; take them from the top of the showcase; links: [text, address]
 */
export const SECRETS = [
  { id: 'start', hint: 'Under the statue, straight up the road', area: 'About me', title: 'I build things, and I break things',
    text: 'I am Aayush, a creative developer, software developer and security researcher from Bhopal. I do not stick to one field: I take a problem apart, prototype fast, then polish it.',
    facts: [['7+', 'years building'], ['300+', 'projects'], ['11', 'npm packages']], chips: ['Creative developer', 'Software developer', 'Security researcher', 'Hardware tinkerer'], pics: ['effectshow', 'head-tracking', 'immersive-g', 'peachworld'], links: [['GitHub', GITHUB], ['LinkedIn', LINKEDIN]] },
  { id: 'well', hint: 'On the deck over the pond, among the cherry trees', area: 'Off the screen', title: 'Mountains, anime and late nights',
    text: 'Home is Bhopal, the city of lakes. When I close the laptop I travel across India, and I watch far too much anime. You will notice that behind the gate.',
    facts: [['7', 'journeys so far'], ['1', 'city of lakes']], chips: ['Leh Ladakh', 'Spiti Valley', 'Kashmir', 'Sikkim', 'Goa', 'Kashi', 'Mahakumbh'], pics: ['text-from-shader', 'particle-video', 'limitless-reign'], links: [['Instagram', 'https://www.instagram.com/aayushchouhan_24/']] },
  { id: 'field', hint: 'Between the windmill and the giant anvil', area: 'Toolbox', title: 'What I work with',
    text: 'From shaders to servers to circuit boards. I pick the tool that fits, and learn it on the way if I have to.',
    rows: [['Web', 'React, Next.js, Node.js, TypeScript', ''], ['3D', 'Three.js, GLSL, React Three Fiber, GSAP, Blender', ''], ['Data', 'MongoDB, PostgreSQL, Redis, Docker, Kubernetes, AWS', ''], ['Mobile', 'Java, Kotlin, React Native, Flutter', ''], ['Chips', 'ESP32, BLE, e-ink, Arduino, C++', '']], pics: ['ai-coder', 'devtube', 'kakoon', 'scrollforge'], links: [['See the code', GITHUB]] },
  { id: 'bridge', hint: 'On the balcony in the middle of the high bridge', area: 'Career', title: 'The road so far', text: 'It began with Android apps for strangers on the internet. It led to the core team of a school that thousands learn from.',
    rows: [['Oct 2019', 'Freelance Android developer', 'until March 2021'], ['Jun 2023', 'Web developer', 'Sheryians Coding School, core team'], ['2024', 'Software developer and security', 'Sheryians Coding School'], ['Oct 2024', 'Community manager', 'every Sheryians Discord server'], ['Dec 2024', 'B.Tech in Cyber Security', 'Oriental Group of Institutes']], pics: ['hero-a', 'mrbot', 'grid-coding-game', 'lando'], links: [['LinkedIn', LINKEDIN]] },
  { id: 'gate', hint: 'In the open classroom in the north-west', area: 'Sheryians', title: 'Where I work',
    text: 'I am on the core team of Sheryians Coding School. I work on the platform, the classroom and the career portal, I keep the systems safe, and I look after the community and its bots.',
    facts: [['2023', 'joined in June'], ['Mr Bot', 'my bot, with its own language']], chips: ['Platform', 'Classroom', 'Career portal', 'Discord bots', 'Security audits'], pics: ['src', 'ai-coder', 'mrbot'], links: [['Sheryians Games, live', 'https://games-sheryians.vercel.app']] },
  { id: 'hall', hint: 'In front of the glass core', area: 'Systems', title: 'Judge0 Lean, under pressure',
    text: 'The engine that runs the code of students in their tests. It compiles once, runs every case side by side, each in its own sandbox, and stands on Kubernetes. It is in production, and it holds.',
    chips: ['Docker', 'Kubernetes', 'Redis', 'isolate', 'cgroup v2'], pics: ['judge0-lean', 'audiosplitx', 'grid-coding-game'], links: [['See the code', GITHUB + '/judge0-lean']] },
  { id: 'summit', hint: 'Under the glowing cube, on the highest point', area: '3D and shaders', title: 'Scenes that stop the scrolling',
    text: 'This is the part I love most. Three.js, GLSL and a lot of patience. You are standing on the newest one.',
    facts: [['35', '3D pieces behind the gate']], chips: ['Three.js', 'WebGL', 'GLSL', 'MediaPipe', 'GSAP'], pics: ['prism-drape', 'animal-futures', 'the-bride', 'garage', 'blob-mixer'], links: [['EffectShow, live', 'https://effectshow.vercel.app']] },
  { id: 'mine', hint: 'In the yard of the fortress', area: 'Security', title: 'I want to see how it works inside',
    text: 'Apps, websites, firmware, games: taking a thing apart is the fastest way I know to understand it. I test the platforms of Sheryians and report what I find together with the fix.',
    facts: [['B.Tech', 'Cyber Security'], ['6', 'security and IT certificates']], chips: ['Web pentesting', 'Reverse engineering', 'Burp Suite', 'Android', 'Cisco', 'Google IT Security'], pics: ['game-mods', 'wanderbots'], links: [['WAVault, live', 'https://wavault.vercel.app']] },
  { id: 'west', hint: 'At the machine in the desert', area: 'AI', title: 'Machines that help',
    text: 'I build with AI and I build tools for it: an editor that cuts videos, a farm that clips the best moments of a stream, interviews, and a server that lets an assistant run a whole Discord.',
    facts: [['280+', 'tools in Limitless Reign'], ['24/7', 'AutoSocial clips']], chips: ['Claude', 'MCP', 'Remotion', 'Playwright'], pics: ['limitless-reign', 'cutroom', 'autosocial', 'infinite-landing'], links: [['Limitless Reign MCP', GITHUB + '/limitless-reign-mcp']] },
  { id: 'north', hint: 'On the circuit board', area: 'Hardware', title: 'Software you can hold',
    text: 'A keyboard with my own keys, a page of electronic ink with a new anime quote, a tiny system for a wall of LEDs. Most of it runs on an ESP32.',
    facts: [['28', 'stars for MacroPad'], ['10', 'keys and a dial']], chips: ['ESP32', 'Bluetooth', 'E-ink', 'M5Stack', 'C++'], pics: ['macropad', 'esp-screen', 'ar-model-card'], links: [['MacroPad', GITHUB + '/MacroPad'], ['E-ink, live', 'https://eink-anime.vercel.app']] },
  { id: 'wreck', hint: 'On the ship at the pier', area: 'Open source', title: 'Shery.js and ten more',
    text: 'My first library that people really used: shader images, magnets, followers and gooey sliders in a few lines. I wrote it alone and gave it away. Ten more packages followed.',
    facts: [['314', 'stars for Shery.js'], ['42k', 'npm downloads last year'], ['11', 'packages']], pics: ['sheryjs2', 'shader3', 'prism-drape'], links: [['Shery.js on GitHub', GITHUB + '/SHERYJS'], ['All packages', 'https://www.npmjs.com/~aayushchouhan24']] },
  { id: 'south', hint: 'At the foot of the lighthouse', area: 'Say hello', title: 'Let us build something. Or break it.',
    text: 'You looked where most people do not look. That is how I work too. I am open to interesting projects, creative work and security research.',
    chips: ['Open to projects', 'Collaborations', 'Creative work', 'Security research'], pics: ['aliens-tattoo', 'ticket', 'cloth-waving'], links: [['LinkedIn', LINKEDIN], ['GitHub', GITHUB], ['Instagram', 'https://www.instagram.com/aayushchouhan_24/'], ['X', 'https://x.com/aayushchouhan24']] },
]

export const LINKS = [['GitHub', 'https://github.com/aayushchouhan24'], ['LinkedIn', 'https://www.linkedin.com/in/aayushchouhan24/'], ['Instagram', 'https://www.instagram.com/aayushchouhan_24/'], ['X', 'https://x.com/aayushchouhan24']]

/** The pages of the book, before the list of stations. touch: on a phone. */
export const pages = touch => [
  ['Welcome', 'This island is the portfolio of Aayush Chouhan.', 'Talk to the people with a name over their head. Follow the road with the lanterns: twelve places lie on it, each a chapter about me. Walk through the purple gate behind the village to see the projects.'],
  ['The way', 'You start on the southern shore. The big wall there is a map. Press M for your own.', `The village lies straight north, around x ${VILLAGE.x}, z ${VILLAGE.z}. The purple gate stands there at x ${PORTAL.x}, z ${PORTAL.z}. Your place is written under the small map. At a station the map lets you fly to any other one.`],
  touch ? ['Controls', 'Left thumb: walk, push it far to run. Right thumb: look.', 'Mine and Use work on what the cross points at. Hold Mine to dig, hold Use to eat. The three dots open your things.'] : ['Controls', 'W A S D to walk, mouse to look, Space to jump, Ctrl to run, Shift to sneak.', 'Left click mines, right click uses. E opens the bag, Q drops, F5 changes the view, F3 shows the numbers, Esc opens the menu.'],
  ['Staying alive', 'Hit a tree for wood. Make planks, a crafting table, a pickaxe. Eat when you are hungry.', 'Monsters come at night. Sleep in a bed, or stay near light.'],
  ['Boats', 'Five planks make a boat. Put it on the water, right click to get in, steer with W A S D.', 'Shift takes you out. Hit it to take it with you.'],
  ['Endermen', 'Tall, black, purple eyes. They leave you alone until you look them in the face. They hate water.', 'Their pearls take you to where you throw them, and that hurts a little.'],
  ['Wings', 'Find all twelve stations and you get an elytra and a rocket that never runs out.', touch ? 'Tap Jump, then again in the air, to fly. Tap with the rocket in your hand to go faster.' : 'Press Space, then again in the air, to fly. Right click with the rocket in your hand to go faster.'],
  ['A shared world', 'Other people walk here too. They can fight you, and you them.', 'The island is made new every 12 hours, and new ore grows in between. What you carry stays yours.'],
  ['Your ender chest', 'You began with one. Put it down anywhere, open it, take it back with your bare hands.', 'Nobody but you sees what is inside, and it survives everything.'],
]
