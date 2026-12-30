// The story of the island: who tells it, what lies hidden, and the book everybody carries. Plain data.
import { spotOf } from './leafvillage.js'
import { PORTAL, SPAWN, VILLAGE } from './spot.js'
import { SHIP } from './island.js'
/** Whom one must have beaten before the Hokage sends for us. The dragons and the Ember Lord do not count, they are no people. */
export const PEOPLE_BEATEN = ['thornking', 'shukaku', 'crocodile', 'blackbeard', 'blueoni', 'redoni', 'ogress', 'shuten', 'thundergod']

/** What some of them ask of us. by: who, title: what the line under the small map says, steps: [who has to be beaten, what it says then, where: [x, z]], with: who walks with us, gone: who is not at home meanwhile. The last step ends it. Nobody in steps fights us before we were sent: plea is what they say then, and find where the line under the small map leads: [whom to find, where they are]. */
export const MISSIONS = {
  gaara: { by: 'leafhokage', plea: 'Send a message to Tsunade... I may not hold it any more...', find: ['Find Tsunade', 'Leaf Village, top of the round hall'], title: 'Mission: stop Gaara', steps: [['shukaku', 'Stop Gaara in the desert', [338, 302]]], with: ['naruto', 'kakashi'], gone: ['leafnaruto', 'leafkakashi'] },
  kaido: { by: 'shipluffy', plea: 'You are not worthy. Bring the Straw Hats here!', find: ['Find Luffy', 'On the ship of the Straw Hats'], title: 'Mission: Onigashima', steps: [['blueoni', 'Beat Queen', [227, 251]], ['redoni', 'Beat King', [203, 227]], ['ogress', 'Beat Big Mom', [227, 251]], ['shuten', 'Beat Kaido with Luffy', [224, 248]]], with: [] },
  oro: { by: 'leafhokage', plea: '', find: ['Find Tsunade', 'Leaf Village, top of the round hall'], title: 'Mission: find Orochimaru', steps: [['orochimaru', 'The hideout is under the Elf Forest', [173, 442]]], with: ['naruto', 'sakura', 'sai'], gone: ['leafnaruto', 'leafsakura', 'leafsasuke'] },
}
/** What somebody says to us now. who: one of TELLERS, now: { missions, has(id): whether we carry it, beaten(name) }. says, keys: under which name each line is recorded, ask: as above, hands: they take something from us at the end and give something for it. */
export function talkOf(who, { missions, has, beaten }) {
  const own = { says: who.says, keys: who.says.map((_, i) => `l${i}`), ask: who.ask, voice: who.spoken && who.id }
  if (who.id === 'leafhokage' && has('snakescroll')) return { says: ["You're all alive. Give me that scroll.", "Take this letter to Jiraiya. You've earned it."], keys: ['scroll', 'letter'], hands: true, voice: 'lasttsunade' }
  if (who.id === 'leafjiraiya' && has('tsunadeletter')) return { says: ['A letter from Tsunade? Let me see!', "This scroll holds two of my best student's moves. Use it well!"], keys: ['letter', 'scroll'], hands: true, voice: 'lastjiraiya' }
  if (who.id === 'leafhokage' && missions.oro !== 2 && (missions.oro === 1 || PEOPLE_BEATEN.every(beaten))) return { ...own, says: ["We found Orochimaru's hideout. Sasuke is there.", 'Go with Naruto, Sakura and Sai. Bring Sasuke home.'], keys: ['hideout', 'go'], ask: { ...who.ask, mission: 'oro' }, voice: 'lasttsunade' }
  return own
}
/** Which mission one needs for a lord, by the name of his lair. */
export const NEEDS = Object.fromEntries(Object.entries(MISSIONS).flatMap(([id, M]) => M.steps.map(([who]) => [who, id])))
/** People who tell a part of it. at: the column they stand in, skin: a model of bodies.js, y: where their feet are, if there is a roof over them. spoken: their lines are recorded (voices.json: l0, l1 and so on). ask: { mission, and what they say to yes and to no, and when it is done }. */
export const TELLERS = [
  { id: 'aayush', name: 'Aayush', skin: 'me', at: [SPAWN[0] - 5.5, SPAWN[2] - 5], says: [
    'Hey! You came in through my eye. I am Aayush Chouhan, and this island is my portfolio.',
    'I am a creative developer, a software developer and a reverse engineer. I build things, and I break things to see how they work.',
    'Seven years, more than 300 projects: 3D for the web, AI tools, Android apps, Discord bots and small electronics.',
    'You carry my book. Open it when you are lost. One road runs around the whole island. Twelve places lie on it, and each one is a chapter of my story.',
    'My work is not here, though. Go straight north, through the village. At its end stands a purple gate. Walk in.',
    'And see the one in orange, up the road before my statue? That is Goku. He knows the islands across the sea, every boss and every power. Talk to him before you sail.' ] },
  { id: 'goku', name: 'Goku', skin: 'goku', at: [124.8, 199], says: ['Hey, I\'m Goku!'] },   // he shows it: LESSON, in game/lesson.js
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
  // who one meets in the Hidden Leaf Village
  { id: 'leafteuchi', name: 'Teuchi', skin: 'leafteuchi', at: spotOf(13, -10), y: 29, says: ['Sit, sit! The broth has been on since before sunrise.', 'Naruto eats here so often that I should put his name on the stool.'] },   // cooks at Ichiraku
  { id: 'leafnaruto', name: 'Naruto', skin: 'leafnaruto', at: spotOf(4, -12), y: 29, says: ['Hey, are you new? This is the best ramen in the whole world, I promise!', 'First I eat, then I train, then I eat again. That is the plan.'] },   // close to the noodles
  { id: 'leafsasuke', name: 'Sasuke', skin: 'leafsasuke', at: spotOf(-23, -6), y: 29, says: ['...You are standing in my light.', 'It is quiet here. I would like it to stay that way.'] },   // in a quiet lane
  { id: 'leafkakashi', name: 'Kakashi', skin: 'leafkakashi', at: spotOf(32, -6), y: 29, says: ['Sorry, I was going to be on time. Then I found this tree.', 'What am I reading? Research. Very serious research.'] },   // reads by a tree
  { id: 'leafsakura', name: 'Sakura', skin: 'leafsakura', at: spotOf(-26, 15), y: 29, says: ['Scratches, burns, dragon bites: the clinic is right here, any free bed.', 'If Naruto sent you to me with a stomach ache: no more ramen today.'] },   // by the clinic
  { id: 'leafhinata', name: 'Hinata', skin: 'leafhinata', at: spotOf(-31, 7), y: 29, says: ['Oh! H-hello. I am looking after the vegetables.', 'They grow better when one speaks softly to them.'] },   // in the garden
  { id: 'leafrocklee', name: 'Rock Lee', skin: 'leafrocklee', at: spotOf(55, 0), y: 29, says: ['Five hundred kicks done! If I miss one, I start again!', 'I cannot do every trick there is. So I work harder than everybody.'] },   // trains in the dome
  { id: 'leafguy', name: 'Might Guy', skin: 'leafguy', at: spotOf(58, 2), y: 29, says: ['Look at Lee go! That is what I call a burning heart!', 'Race me around the village? On our hands, of course!'] },   // his teacher
  { id: 'leafshikamaru', name: 'Shikamaru', skin: 'leafshikamaru', at: spotOf(-30, -19), y: 29, says: ['Walking all the way here to talk to me... what a bother.', 'See that cloud? It has nothing to do today. I envy it.'] },   // rests under a tree
  { id: 'leafiruka', name: 'Iruka', skin: 'leafiruka', at: spotOf(47, 16), y: 29, says: ['Welcome to the academy. Class starts soon, so no running!', 'Every one of them was loud once. The loudest one made me the proudest.'] },   // at the academy
  { id: 'leafjiraiya', name: 'Jiraiya', skin: 'leafjiraiya', at: spotOf(3, -46), y: 29, says: ['A traveller! So am I. Welcome to the Hidden Leaf Village.', 'I am writing a new book. The hero has just walked through a gate like this one.'] },   // just inside the gate
  { id: 'leafkonohamaru', name: 'Konohamaru', skin: 'leafkonohamaru', at: spotOf(24, 24), y: 29, says: ['Shh! We are playing hide and seek. You have not seen me!', 'The Hokage? In the round hall, right up under the roof. The ladder is at the back.', 'One day I will be the one who looks after this village. Just wait!'] },   // plays by the hall
  { id: 'leafhokage', name: 'Tsunade', skin: 'leafhokage', at: spotOf(0, 22), y: 46, spoken: true, says: ["So you're the new one. Good, I need someone tough.", 'Gaara has lost control in the desert. If Shukaku wakes, sand buries us all.', 'Take Naruto and Kakashi and stop him. Will you do it?'],
    ask: { mission: 'gaara', yes: "Good. Go now, and don't die. That's an order!", no: "Then stop wasting my time. Come back when you're ready.", done: 'You really did it. The village owes you one.' } },   // the Hokage, in the room under the roof of the round hall
  // the straw hats, on the lawn of their ship
  { id: 'shipluffy', name: 'Luffy', skin: 'strawhat', at: [SHIP.x + 2.5, SHIP.z + 2.5], y: 29, spoken: true, says: ['Hey! Welcome aboard! Got any meat?', "We're going to Onigashima to beat Kaido. Wanna join us?"],
    ask: { mission: 'kaido', yes: 'Yes! I knew I liked you! Meet you there!', no: 'Aww. Okay, tell me when you change your mind.', done: 'We won! Time for a party!' } },
  { id: 'shipzoro', name: 'Zoro', skin: 'swordsman', at: [SHIP.x - 3.5, SHIP.z - 1.5], y: 29, spoken: true, says: ['The island is that way. Or that way.', "Don't slow us down."] },
  { id: 'shipsanji', name: 'Sanji', skin: 'cook', at: [SHIP.x - 4.5, SHIP.z + 3.5], y: 29, spoken: true, says: ['Eat something first. Nobody fights hungry on my ship.', 'Leave some of Queen for me.'] },
]

const GITHUB = 'https://github.com/aayushchouhan24', LINKEDIN = 'https://www.linkedin.com/in/aayushchouhan24/'
export const MAIL = 'aayushchouhan24@gmail.com', SPONSOR = 'https://github.com/sponsors/aayushchouhan24'
/**
 * The stations of the story, chapter by chapter along the road. landmarks.js builds what stands there and gives them x, y and z. hint: where to look.
 * links: [text, an address, or 'write' for the page with the message, or 'gate' for the way to the projects].
 * area: the name that floats over it; facts: [number, what of]; rows: [when, what, where, the item in front of it, more: it opens]; story: rows under a heading of their own; pics: projects whose pictures are shown, the first on the board; take them from the top of the showcase; links: [text, address]
 */
export const SECRETS = [
  { id: 'start', hint: 'Under the statue, straight up the road', area: 'About me', title: 'I build things, and I break things',
    text: 'I am Aayush, a creative developer, software developer and reverse engineer living in Bhopal. I do not stick to one field: I take a problem apart, prototype fast, then polish it.',
    facts: [['7+', 'years building'], ['300+', 'projects'], ['11', 'npm packages']], chips: ['Creative developer', 'Software developer', 'Reverse engineer', 'Hardware tinkerer'], pics: ['effectshow', 'head-tracking', 'immersive-g', 'peachworld'], links: [['GitHub', GITHUB], ['LinkedIn', LINKEDIN]] },
  { id: 'well', hint: 'On the deck over the pond, among the cherry trees', area: 'Off the screen', title: 'Mountains, anime and one more game',
    text: 'Home is Dobi in Madhya Pradesh. I live in Bhopal, the city of lakes, where I work at Sheryians. Away from the laptop I am on the road, at an anime event, or lost in a world with magic in it, Marvel included. I love cosplay too, though so far only from the crowd.',
    facts: [['500+', 'anime watched'], ['20+', 'places seen in India']],
    rows: [['Games', 'Valorant, Black Myth: Wukong, Minecraft', 'Valorant ID: Techno Aayush #00000', 'diamond_sword'], ['Peaks', 'Ladakh, Spiti, Jammu and Kashmir, Manali, Shimla, Sikkim, Darjeeling', '', 'snow'], ['Temples', 'Varanasi, Prayagraj, Mathura, Vrindavan, Maihar', '', 'campfire'], ['Cities', 'Delhi, Agra, Jaipur, Chandigarh, Indore, Ranchi, Siliguri, and on to Maharashtra and Goa', '', 'compass']],
    pics: ['text-from-shader', 'particle-video', 'limitless-reign'], links: [['Instagram', 'https://www.instagram.com/aayushchouhan_24/']] },
  { id: 'field', hint: 'Between the windmill and the giant anvil', area: 'Toolbox', title: 'What I work with',
    text: 'From shaders to servers to circuit boards. I pick the tool that fits, and learn it on the way if I have to.',
    rows: [['Web', 'React, Next.js, Node.js, TypeScript', '', 'cobweb'], ['3D', 'Three.js, GLSL, React Three Fiber, GSAP, Blender, Unreal Engine 5', '', 'diamond'], ['AI', 'Claude, ChatGPT, Gemini, MCP servers, agents', '', 'enderpearl'], ['Hacking', 'Burp Suite, IDA, Ghidra, Frida, Wireshark', '', 'tnt'], ['Design and video', 'Figma, After Effects, DaVinci Resolve, Remotion', '', 'feather'], ['Data', 'MongoDB, PostgreSQL, Redis, Docker, Kubernetes, AWS', '', 'chest'], ['Mobile', 'Java, Kotlin, React Native, Flutter', '', 'map'], ['Chips', 'ESP32, BLE, e-ink, Arduino, C++', '', 'redstone']], pics: ['ai-coder', 'devtube', 'kakoon', 'scrollforge'], links: [['See the code', GITHUB]] },
  { id: 'bridge', hint: 'On the balcony in the middle of the high bridge', area: 'Career', title: 'The road so far', text: 'From a phone repair shop to the core team of a school that thousands learn from. Open a line to read what happened.',
    rows: [
      ['Oct 2024', 'Community manager', 'Sheryians, Discord and Reddit', 'goldenapple', 'I look after the Discord servers and the Reddit community of Sheryians, and I build the bots that help me do it.'],
      ['2024', 'Software developer and security', 'Sheryians Coding School, core team', 'iron_pickaxe', 'That is what it says on paper. In practice I do what is needed: the platform, its security, 3D. When we needed somebody for 3D, I learned Three.js and Blender in about a month. That is how I got into creative work.'],
      ['Jun 2023', 'Web developer', 'Sheryians Coding School', 'stone_pickaxe', 'I found a way to get every course for 1 rupee and reported it. They fixed it, I got in again, they fixed it again. Then the CEO asked what I do at home all day. Lie around, I said. Do the same here, he said, and learn beside us. I was in my third year of college.'],
      ['College', 'Video editor and tech help', 'for my college', 'feather', 'I edited the videos of the college and did whatever else there had a screen or a cable.'],
      ['Oct 2019', 'Freelance Android developer', 'and game tester, until March 2021', 'wooden_pickaxe', 'Apps and test jobs for strangers on the internet, still in school. What I earned in those years bought my first phone.'],
      ['Class 6 to 8', 'Helper in a phone repair shop', 'my uncle\'s, in the holidays', 'redstone', 'Other children had holidays, I had my mama\'s repair shop. I learned to solder, to use the tools, and to bring dead phones back with the right software.'],
    ],
    story: ['How I got here', [
      ['Class 5', 'My first language: BASIC', '', 'book', 'I worked it out on the computers at school. I had no laptop and no phone, so the school lab and my uncle\'s shop were the only places where I could try things. At home I built small gadgets, a projector among them.'],
      ['Class 9 and 10', 'Head boy, and 3 marks in maths', '', 'goldenapple', 'I was house captain, head boy and the voice of the school events. Today I can hardly say my own name into a microphone. I also got 3 marks in the maths exam of class 10 and just passed the second try. Then I chose maths and computer science for class 11 anyway. The school was against it, my family was not.'],
      ['Class 11 and 12', 'Python, without a teacher', '', 'slimeball', 'Python was new in the course and our teachers knew C and C++. So I taught it to myself, then to my friends, then to the teacher. My first program on a PC was a Snake game. It is still behind the purple gate.'],
      ['Class 11 and 12', 'Taking phones and games apart', '', 'tnt', 'Rooting, custom ROMs, and the insides of the big mobile games. First with Lua on a phone, then on a second-hand Dell with a Pentium and very little memory. It ran Android Studio. Slowly.'],
      ['Lockdown', 'Java and C++, by accident', '', 'clock', 'The lockdown came with our last exams, and I spent it building for Android. I learned Java and C++ on the way, without knowing how big those languages are.'],
      ['College', 'A semester for 2 rupees', '', 'gold', 'I was trying out Burp Suite and found that the payment page of my college believed any price it was told. A semester of 40,000 rupees went through for 2. I reported it. They praised me, and I paid the full 40,000.'],
      ['Second year', 'A student at Sheryians', '', 'paper', 'I came to learn web development and went to my first hackathons. A year later I worked there.'],
      ['2024', 'B.Tech in Cyber Security', 'Oriental Group of Institutes', 'diamond', 'With a CGPA of 8.11. The best thing I took from the lectures is object-oriented C++.'],
      ['Since then', 'AI', '', 'enderpearl', 'When AI took off, I picked it up fast. I know how to code, so I know what to ask it for, and when it is wrong.'],
    ]], pics: ['hero-a', 'mrbot', 'grid-coding-game', 'lando'], links: [['LinkedIn', LINKEDIN]] },
  { id: 'gate', hint: 'In the open classroom in the north-west', area: 'Sheryians', title: 'Where I work',
    text: 'I came as a student, came back with a bug report, and was hired by the CEO. Today I am on the core team: I work on the platform, the classroom and the career portal, I keep the systems safe, and I look after the community and its bots.',
    facts: [['2023', 'joined in June'], ['Mr Bot', 'my bot, with its own language']], chips: ['Platform', 'Classroom', 'Career portal', 'Discord bots', 'Security audits'], pics: ['src', 'ai-coder', 'mrbot'], links: [['Sheryians Games, live', 'https://games-sheryians.vercel.app']] },
  { id: 'hall', hint: 'In front of the glass core', area: 'Systems', title: 'What runs behind the screen',
    text: 'The part nobody sees until it breaks: servers, sandboxes and streams. I build them, put them online and keep them running. The one that runs this island is mine too.',
    rows: [['This island', 'One shared world for everybody, with Node.js, WebSockets, MongoDB and Redis', '', 'grass'], ['GhostDock', 'A real Chrome on my own server, streamed to any browser. It also turns a GitHub repo into a running app', '', 'enderchest'], ['SheryCraft', 'Minecraft servers in Docker on AWS, with a desktop client and a dashboard', '', 'diamond_pickaxe'], ['MongoMigrate', 'Copies databases from one cluster to another and keeps backups', '', 'chest'], ['Judge0 Lean', 'Runs the code of Sheryians students, each in a sandbox, on Kubernetes', '', 'redstone'], ['AudioSplitX', 'One sound on several speakers at once, in sync. Written in C++', '', 'copper']],
    chips: ['Docker', 'Kubernetes', 'AWS', 'Redis', 'MongoDB', 'WebSockets'], pics: ['testhub', 'sherycraft', 'mongo-migrate', 'judge0-lean'], links: [['GhostDock', GITHUB + '/GhostDock'], ['MongoMigrate', GITHUB + '/mongo-migrate']] },
  { id: 'summit', hint: 'Under the glowing cube, on the highest point', area: '3D and shaders', title: 'Scenes that stop the scrolling',
    text: 'This is the part I love most. It began when Sheryians needed somebody for 3D and I had a month to learn it. Since then: shaders, cloth, hands and faces from a webcam, models on printed paper. You are standing on the newest one.',
    facts: [['35', '3D pieces behind the gate'], ['314', 'stars for Shery.js'], ['1', 'month to learn Three.js']],
    rows: [['Sheryians 3D Hero', 'A 3D model that flips from one scene to the next, made for a Sheryians page', '', 'goldblock'], ['Shery.js', 'My effects library: shader images, gooey sliders, magnets, in a few lines', '', 'diamond'], ['AR Studio', 'Upload a picture and a 3D model: a phone camera shows the model standing on the print', '', 'enderpearl'], ['PeachWorlds', 'A world one scrolls through, rebuilt to learn how its scenes hang together', '', 'pink'], ['Blob Mixer', 'A wobbling ball of shaders with colours to mix', '', 'slimeball'], ['EffectShow', 'Effects that follow hands, faces and music', '', 'torch']],
    chips: ['Three.js', 'React Three Fiber', 'WebGL', 'GLSL', 'Blender', 'MediaPipe', 'MindAR', 'GSAP'], pics: ['hero-a', 'sheryjs2', 'ar-model-card', 'peachworld', 'blob-mixer', 'effectshow', 'prism-drape', 'animal-futures'], links: [['EffectShow, live', 'https://effectshow.vercel.app'], ['3D Hero', GITHUB + '/Sheryians-3D-Hero'], ['AR Studio, live', 'https://aayushchouhan-ar-studio.vercel.app']] },
  { id: 'mine', hint: 'In the yard of the fortress', area: 'Security', title: 'I want to see how it works inside',
    text: 'Apps, websites, firmware, games: taking a thing apart is the fastest way I know to understand it. At Sheryians it is my job: I attack our own platforms, then report what I find together with the fix.',
    facts: [['B.Tech', 'Cyber Security'], ['6', 'security and IT certificates'], ['2', 'payment holes reported']],
    rows: [['Sheryians audits', 'The site, the classroom and the career portal: I look for the holes and help to close them', '', 'shield'], ['The 1 rupee bug', 'Every Sheryians course for 1 rupee. I reported it, they fixed it, I got in again. Then they hired me', '', 'emerald'], ['Bug hunting', 'Websites with Burp Suite, from prices one can change to doors left open. The payment page of my college was one', '', 'spidereye'], ['Games', 'Deadshot.io and the big mobile shooters, opened up to see how they draw and what they trust', '', 'bow'], ['Phones', 'Rooting, custom ROMs and repairs, since the days in my uncle\'s shop', '', 'redstone'], ['Discord', 'How it counts the progress of a quest, worked out from the browser console', '', 'compass']],
    chips: ['Web pentesting', 'Reverse engineering', 'Burp Suite', 'IDA', 'Android', 'Cisco', 'Google IT Security'], pics: ['deadshot-hacks', 'game-mods', 'discord-quest-engine'], links: [['LinkedIn', LINKEDIN], ['See the code', GITHUB]] },
  { id: 'west', hint: 'At the machine in the desert', area: 'AI', title: 'Machines that help',
    text: 'I use AI every day, and I build the tools around it: one that edits videos, one that writes code in the browser, one that asks the questions in an interview, and one that plays Minecraft. The model is the easy part. The work is giving it eyes, hands and limits.',
    facts: [['11', 'AI projects behind the gate'], ['24/7', 'AutoSocial watches streams']],
    rows: [['Sheryians Editor', 'Raw footage in, finished edit out: captions, cutaways and music', '', 'bookshelf'], ['AI Coder', 'Opens a GitHub project in the browser, then reads it, changes it and runs it', '', 'table'], ['AI Interview', 'Asks by voice and scores every answer with the evidence, for the Sheryians bootcamp', '', 'book'], ['Wanderbots', 'Bots that join a Minecraft server. Claude can play one: it mines, fights, chats and remembers', '', 'diamond_pickaxe'], ['Cutroom', 'Describe the edit. It watches the footage, plans the shots and cuts them', '', 'shears'], ['AutoSocial', 'Finds the best moments of a live stream and turns them into short clips', '', 'clock'], ['Can AI replace you?', 'Reads real articles about a job, then gives a score and a plan', '', 'compass']],
    chips: ['Claude', 'MCP', 'AI agents', 'Remotion', 'Playwright', 'WebContainers', 'ffmpeg'], pics: ['sheryians-editor', 'ai-coder', 'wanderbots', 'ai-interview', 'cutroom', 'autosocial', 'cyrba', 'sketch-to-real'], links: [['AI Coder, live', 'https://aayushchouhan-ai-coder.vercel.app'], ['Sheryians Editor', 'https://sheryians-editor.vercel.app']] },
  { id: 'north', hint: 'On the circuit board', area: 'Hardware', title: 'Software you can hold',
    text: 'It began with a soldering iron in my uncle\'s repair shop. Now I write both halves: the firmware on the chip and the app that talks to it. Most of it runs on an ESP32.',
    facts: [['28', 'stars for MacroPad'], ['10', 'keys and a dial'], ['60', 'frames a second to a tiny screen']],
    rows: [['MacroPad', 'My own wireless keyboard: ten keys, a dial, Bluetooth and USB, with an app to set it up', '', 'redstone'], ['E-ink display', 'Anime art and a quote on electronic paper, set up from the browser', '', 'paper'], ['Screen Streamer', 'A Windows desktop, live over Wi-Fi on a screen as big as a thumb', '', 'glass'], ['Robot controller', 'A phone turns into a gamepad and drives a robot over Bluetooth', '', 'compass'], ['LED Sync', 'A light that takes the colours of the screen', '', 'lamp'], ['Pocket web server', 'A whole website uploaded into a chip, which then serves it', '', 'chest'], ['Kakoon CodeLab', 'Blocks to snap together, so that kids can program real hardware', '', 'yellow']],
    chips: ['ESP32', 'C++', 'Bluetooth LE', 'Wi-Fi', 'E-ink', 'M5Stack', 'Electron', 'Win32'], pics: ['macropad', 'eink', 'esp-screen', 'esp-controller', 'led-sync', 'esp-website', 'kakoon', 'm5webscreen'], links: [['MacroPad', GITHUB + '/MacroPad'], ['E-ink, live', 'https://eink-anime.vercel.app'], ['CodeLab, live', 'https://kakoon-code-lab.vercel.app']] },
  { id: 'wreck', hint: 'On the ship at the pier', area: 'Open source', title: 'Shery.js and ten more',
    text: 'Shery.js was my first library that people really used. I wrote it alone and gave it away. Ten more packages followed, and I send fixes to projects of other people too.',
    facts: [['314', 'stars for Shery.js'], ['44k', 'npm downloads in a year'], ['11', 'packages']],
    rows: [['Oppia', 'A free learning platform with 7,000 stars. I fixed the Sign In button that flashed on every page change, and they merged it', '', 'emerald'], ['Shery.js', 'Shader images, magnets, followers and gooey sliders in a few lines. It is on cdnjs too', '', 'diamond'], ['react-native-auto', 'One command sets up everything React Native needs. 19k downloads in a year', '', 'rocket'], ['generate-webpack', 'A Webpack project that is ready to go, with Three.js if you like', '', 'table'], ['limitless-reign-mcp', 'Lets an AI agent run a Discord server through any Discord.js bot', '', 'enderpearl'], ['Shader3', 'Three.js materials that take your own shaders', '', 'lapis'], ['StegoJS', 'Hides a text inside a picture or a sound, and reads it back', '', 'map'], ['MacroPad', 'The keyboard is open too: firmware and app', '', 'redstone']],
    chips: ['npm', 'JavaScript', 'TypeScript', 'Three.js', 'GLSL', 'Angular', 'CLI tools'], pics: ['sheryjs2', 'shader3', 'steganography-hub', 'macropad'], links: [['Shery.js', GITHUB + '/SHERYJS'], ['My fix in Oppia', 'https://github.com/oppia/oppia/pull/24735'], ['All packages', 'https://www.npmjs.com/~aayushchouhan24']] },
  { id: 'south', hint: 'At the foot of the lighthouse', area: 'Say hello', title: 'Let us build something. Or break it.',
    text: `You looked where most people do not look. That is how I work too. Tell me what you have in mind: write it right here, or send a mail to ${MAIL}.`,
    rows: [['A site people remember', '3D, shaders, games, or all of it at once, like this island', '', 'diamond'], ['A tool, a bot or a server', 'From the first idea until it runs on its own', '', 'table'], ['Something to break', 'I test it, tell you what I found and how to close it', '', 'shield'], ['Something with wires', 'A chip, its firmware and the app that talks to it', '', 'redstone'], ['Just hello', 'Anime, Valorant and Minecraft count as good reasons too', '', 'poppy']],
    chips: ['Open to projects', 'Collaborations', 'Creative work', 'Reverse engineering', 'Bhopal, India'], pics: ['aliens-tattoo', 'ticket', 'cloth-waving'],
    links: [['Send a message', 'write'], ['Email', `mailto:${MAIL}`], ['Sponsor me', SPONSOR], ['To my projects', 'gate'], ['LinkedIn', LINKEDIN], ['GitHub', GITHUB], ['Instagram', 'https://www.instagram.com/aayushchouhan_24/'], ['X', 'https://x.com/aayushchouhan24']] },
]

export const LINKS = [['Email', `mailto:${MAIL}`], ['Sponsor me', SPONSOR], ['GitHub', 'https://github.com/aayushchouhan24'], ['LinkedIn', 'https://www.linkedin.com/in/aayushchouhan24/'], ['Instagram', 'https://www.instagram.com/aayushchouhan_24/'], ['X', 'https://x.com/aayushchouhan24']]

/** What Goku explains, page by page. short: on its tab, shows: which picture of lesson.js goes with it, says: his words, each one line for a voice. */
export const LESSON = [
  { short: 'World', title: 'The other world', shows: 'map', says: 'Hey, I\'m Goku! This island is only the beginning. Across the sea there are more islands, and somebody really strong lives on almost every one of them.' },
  { short: 'Bosses', title: 'Who rules there', shows: 'bosses', says: 'These are the strongest ones out there. Beat them, and each one leaves you something special. But one dragon is not enough! Beat all three dragons, and then you get the storm wings.' },
  { short: 'Fruits', title: 'How a fruit works', shows: 'eat', says: 'See a strange fruit? Eat it! It gives you two attacks. They need a moment to rest, and the stronger they are, the longer they rest.' },
  { short: 'Powers', title: 'Every power', shows: 'powers', says: 'Here is every power I know. Tap one, and I will show you how hard it hits. Pirates drop small fruits that work only once, but one in a hundred is a true one, and that one stays with you.' },
  { short: 'Armour', title: 'The best armour', shows: 'armour', says: 'Now this one gets me excited! Put the storm wings between diamond, gold and netherite, and you get armour that can fly. There is nothing better in this world.' },
  { short: 'Fight', title: 'How to win', shows: 'fight', says: 'One last thing. Watch their arms, dodge at the last moment, and stay close. If you lose, eat something and try again. That is how I got strong. Now go, and have fun!' },
]

/** The pages of the book, before the list of stations. touch: on a phone. */
export const pages = touch => [
  ['Welcome', 'This island is the portfolio of Aayush Chouhan.', 'Talk to the people with a name over their head. Follow the road with the lanterns: twelve places lie on it, each a chapter about me. Walk through the purple gate behind the village to see the projects.'],
  ['The way', 'You start on the southern shore. The big wall there is a map. Press M for your own.', `The village lies straight north, around x ${VILLAGE.x}, z ${VILLAGE.z}. The purple gate stands there at x ${PORTAL.x}, z ${PORTAL.z}. Your place is written under the small map. At a station the map lets you fly to any other one.`],
  touch ? ['Controls', 'Left thumb: walk, push it far to run. Right thumb: look.', 'Mine and Use work on what the cross points at. Hold Mine to dig, hold Use to eat. The three dots open your things.'] : ['Controls', 'W A S D to walk, mouse to look, Space to jump, Ctrl to run, Shift to sneak.', 'Left click mines, right click uses. E opens the bag, Q drops, F5 changes the view, F3 shows the numbers, Esc opens the menu.'],
  ['Staying alive', 'Hit a tree for wood. Make planks, a crafting table, a pickaxe. Eat when you are hungry.', 'Monsters come at night. Sleep in a bed, or stay near light.'],
  ['Boats', 'Five planks make a boat. Put it on the water, right click to get in, steer with W A S D.', 'Shift takes you out. Hit it to take it with you.'],
  ['Endermen', 'Tall, black, purple eyes. They leave you alone until you look them in the face. They hate water.', 'Their pearls take you to where you throw them, and that hurts a little.'],
  ['Wings', 'Find all twelve stations and you get a half worn elytra and 64 rockets. Mending or Unbreaking makes it last. Beat all three dragons for a rocket that never runs out and storm wings that never wear out.', touch ? 'Tap Jump, then again in the air, to fly. Tap with the rocket in your hand to go faster.' : 'Press Space, then again in the air, to fly. Right click with the rocket in your hand to go faster.'],
  ['Powers', 'Bosses leave fruits, and so do the pirates across the sea. Eat one and its attacks are yours.', touch ? 'The two gold buttons use them. Goku, on the road to my statue, explains them all. They are also in the menu, under Powers.' : 'R is the first attack, X the second. Goku, on the road to my statue, explains them all. They are also in the menu: Esc, then Powers.'],
  ['A shared world', 'Other people walk here too. They can fight you, and you them.', 'What you build stays. Copper golems mend this island; the others across the sea are yours. New ore grows every hour.'],
  ['Your ender chest', 'You began with one. Put it down anywhere, open it, take it back with your bare hands.', 'Nobody but you sees what is inside, and it survives everything.'],
]
