// Longer texts about single things, each a page of its own: made by pages.mjs. view: a picture of public/world. In the text a line with ## is a heading, [words](address) a link.
export const STORIES = [
  { id: 'making-shery-js', view: 'wreck', date: '2027-01-01', title: 'Shery.js: effects for websites in a few lines',
    text: 'Aayush Chouhan, the author of Shery.js, on the JavaScript effects library with more than 300 stars on GitHub: what it does, how to start, and where it came from.',
    body: `Shery.js is a JavaScript library for effects on websites: pictures that melt into each other, buttons that pull at the pointer, text that comes in letter by letter. I am Aayush Chouhan, the author of it. It is published under Sheryians Coding School, where I work.

## Where it came from

When Sheryians needed somebody for 3D, I learned Three.js and Blender in about a month. Shaders are wonderful and slow to learn, and most people who build a page only want the effect. So I put the effects into a library that asks for one line.

The first version went to npm in August 2023. It was the first thing I made that people I had never met really used.

## How to start

Install it with npm i sheryjs, or take it from a CDN. Then one call is one effect:

- Shery.mouseFollower() gives the pointer a follower.
- Shery.makeMagnet(".button") makes an element pull at the pointer.
- Shery.imageEffect(".picture", { style: 1 }) puts a shader on a picture.

With debug: true the image effects open a panel, where you move the sliders until it looks right and then copy the values.

## Where it is now

It has more than 300 stars on GitHub, and npm counted over 13,000 downloads in 2026. Ten more packages of mine followed, among them Shader3 for custom Three.js materials and react-native-auto, which sets up React Native with one command.

The code is on [GitHub](https://github.com/aayushchouhan24/SHERYJS), the package on [npm](https://www.npmjs.com/package/sheryjs), and the rest of my libraries on [the page of my projects](/projects#kind-lib).` },
  { id: 'a-portfolio-you-can-play', view: 'start', date: '2027-01-01', title: 'I made my portfolio a world you can play',
    text: 'The portfolio of Aayush Chouhan is a shared block world in the browser, made with Three.js and no framework. What is in it and how it stays online.',
    body: `Most portfolios are a page with cards. Mine is an island. I am Aayush Chouhan, a creative developer from Bhopal, and at [aayushchouhan.in](/) you walk through my work instead of scrolling past it.

## What is in it

It opens with a short film in which my body is made of words. Then you stand on a block island. One road runs around it with twelve places, and each one is a chapter of my story: career, hardware, security, 3D, AI. North of the village stands a purple gate. Behind it is a white world of paper and ink with my projects in it.

There is a game around that: bosses, powers, a story with missions, and other islands across the sea. Everybody who visits is in the same world, so you may meet somebody there.

## How it is made

Three.js, and no framework. The rules of the island run twice, on the server and in the browser, from the same files. That is why those files never touch the page.

The shared world needs one machine that decides what is true. There are two, a main one and a spare. The right to run the world lies in Redis for 15 seconds and is renewed all the time. If the main machine goes silent, the spare one takes over and the players land there with their things. When both are gone, every visitor gets a world of their own, and the site still works.

## And for everybody who does not want to play

A world like this is closed to search engines and hard for people who cannot use a mouse. So the same words are also plain pages: [about me](/about) and [my projects](/projects). Both are made from the same data as the island, so they never tell two different stories.

The code is open on [GitHub](https://github.com/aayushchouhan24/portfolio).` },
]
