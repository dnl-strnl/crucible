/*
The page published while the game is unfinished: the title screen alone, which announces
the game instead of starting it and answers no controls.
*/
import { createNtsc } from './ntsc/filter.js'
import vhsPreset from './ntsc/preset.json?raw'
import { createTitleDisplay } from './title.js'

const WORDS = { begin: 'Coming soon...' }
const LINES = 480 // rows the VHS filter is given; the effect is modelled on 480
const SEED = 0

const vhs = await createNtsc(vhsPreset)
const draw = await createTitleDisplay(document.getElementById('title-screen'), vhs, LINES, WORDS, SEED)

function frame(now) {
  draw(now)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
