// The film runs on the clock of the theme: 135 beats a minute. beat(15) = 7.1 s is the drop, beat(17) = 8.0 s the first line.
export const beat = n => 0.46 + 0.4447 * n

export const BUILT = 7.2        // the last word lands and the drone takes off
export const DIVE = 27          // on the line that runs through the pupil
export const ENTER = 28.5       // through the lens
export const DURATION = 29.7    // out of the tunnel: the site
export const LAND = 35          // the drone sets us down in the block world: the site

const SWASH = '400 "Berkshire Swash"', ITALIC = 'italic 800 "Playfair Display"', SCRIPT = '400 "Style Script"', FANCY = '900 "Elsie Swash Caps"', SERIF = '400 "Gloock"', BRUSH = '700 "Oleo Script Swash Caps"'

// Sentences hidden in the body's own small print, one line per row. dir: which side of the body; lat: how far to the
// right of its middle; y: height, on the outside of that part (-0.95 shoes, 0.95 hair). Each word is [text, font, beat it lights up on].
export const READ = [
  { part: 'jacket', dir: [0, 0, -1], lat: 0, y: 0.33, lines: [
    [['I', SERIF, 17], ['build', SWASH, 17.5], ['things,', SWASH, 18]],
    [['and', ITALIC, 19], ['I', ITALIC, 19.5], ['break', FANCY, 20], ['things.', FANCY, 21]]] },
  { part: 'jacket', dir: [-0.97, 0, 0.24], lat: -0.03, y: 0.1, lines: [
    [['7', FANCY, 27], ['years', ITALIC, 27.5]],
    [['300+', FANCY, 29], ['projects', SWASH, 29.5]],
    [['11', FANCY, 31], ['npm', SERIF, 31.5], ['packages', BRUSH, 32]]] },
  { part: 'jacket', dir: [0.25, 0, 1], lat: 0.11, y: 0.13, lines: [
    [['From', SERIF, 37], ['shaders', FANCY, 38]],
    [['to', ITALIC, 40], ['servers', ITALIC, 40.5]],
    [['to', SWASH, 42], ['circuit', SWASH, 43], ['boards.', SWASH, 44]]] },
  { part: 'jacket', dir: [0.5, 0.1, 0.86], lat: 0.09, y: 0.47, lines: [
    [["I'm", ITALIC, 49], ['Aayush.', FANCY, 49.5]],
    [['Creative', SCRIPT, 51], ['developer,', SCRIPT, 52]],
    [['security', SERIF, 53], ['researcher.', SERIF, 54]]] },
]
