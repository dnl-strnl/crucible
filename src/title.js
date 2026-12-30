/*
The title screen shown once when the page loads, drawn on a canvas so the VHS filter runs
over it as it does over the select screen. An engraving burns blood red behind rising heat
and sparks, under a wordmark poured in molten metal. Start, any key or a click goes on;
the hidden gallery button opens the shield gallery over it instead.
*/
import { createTape } from './tape.js'
import { clamp, createRandom } from './math.js'
// An engraving of white lines on black; Vite turns the import into the URL it is served from.
import artUrl from '/assets/title/engraving-bonfire.png?url'
// The game's name, lettered by scripts/bake-wordmark.mjs.
import wordmarkUrl from '/assets/title/wordmark.png?url'

const TAU = Math.PI * 2
const BLOOD = [194, 48, 26]
const SPARK_COUNT = 70
const DESIGN_LINES = 480 // sizes in pixels below are for a picture this tall

const flicker = (t) =>
  clamp(
    0.78 +
      0.12 * Math.sin(t * 11.3) +
      0.07 * Math.sin(t * 23.7 + 1.3) +
      0.05 * Math.sin(t * 5.1 + 0.4),
    0,
    1,
  )
const blink = (t) => (t % 1.2 < 0.75 ? 1 : 0)

// The engraving's white lines taken to blood red, its near-blacks pushed to black.
function bloodied(image) {
  const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height })
  const g = canvas.getContext('2d', { willReadFrequently: true })
  g.drawImage(image, 0, 0)
  const data = g.getImageData(0, 0, canvas.width, canvas.height)
  const px = data.data

  for (let i = 0; i < px.length; i += 4) {
    const luma = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255
    const level = clamp((luma - 0.05) / 0.95, 0, 1)
    px[i] = level * BLOOD[0]
    px[i + 1] = level * BLOOD[1]
    px[i + 2] = level * BLOOD[2]
  }

  g.putImageData(data, 0, 0)
  return canvas
}

/*
Returns paint(ctx, w, h, t), which draws the whole title at t seconds. art is
{ engraving, wordmark }: white lines on black, and the name lettered white on clear, two
letter heights tall with its baseline through the middle. words is { begin }.
*/
export function createTitlePainter(art, words, seed) {
  const engraving = bloodied(art.engraving)
  const random = createRandom(seed)
  const sparks = Array.from({ length: SPARK_COUNT }, () => Array.from({ length: 6 }, random))
  // The wordmark is poured here first, so its metal and sheen land only on the letters.
  const foundry = document.createElement('canvas')

  function heat(ctx, w, h, t) {
    const rising = ctx.createLinearGradient(0, h, 0, 0.45 * h)
    rising.addColorStop(0, `rgba(255, 70, 10, ${0.35 * flicker(0.6 * t)})`)
    rising.addColorStop(1, 'rgba(255, 70, 10, 0)')
    ctx.fillStyle = rising
    ctx.fillRect(0, 0, w, h)
  }

  // The engraving drawn in rows, each swayed sideways as though seen through rising heat.
  function shimmer(ctx, w, h, unit, t) {
    const size = 1.05 * h
    const x = (w - size) / 2
    const y = (h - size) / 2 + 0.04 * h
    const rows = 120
    const band = engraving.height / rows
    const drawn = size / rows
    ctx.globalAlpha = 0.55
    for (let row = 0; row < rows; row++) {
      const sway = 2.5 * unit * (row / rows) * Math.sin(0.5 * row + 4.5 * t)
      ctx.drawImage(engraving, 0, row * band, engraving.width, band, x + sway, y + row * drawn, size, drawn)
    }
    ctx.globalAlpha = 1
  }

  // A dark band behind the wordmark, fading out toward the screen's sides.
  function band(ctx, w, h) {
    const shade = ctx.createLinearGradient(0, 0, w, 0)
    shade.addColorStop(0, 'rgba(0, 0, 0, 0)')
    shade.addColorStop(0.12, 'rgba(0, 0, 0, 0.6)')
    shade.addColorStop(0.88, 'rgba(0, 0, 0, 0.6)')
    shade.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = shade
    ctx.fillRect(0, 0.4 * h, w, 0.22 * h)
  }

  function rise(ctx, w, h, unit, t) {
    for (const [across, speed, sway, phase, grain, hot] of sparks) {
      const age = (t * (0.12 + 0.2 * speed) + phase) % 1
      const x = across * w + 10 * unit * Math.sin(t * (0.8 + sway) + TAU * phase)
      const y = h - age * (0.5 + 0.5 * speed) * h
      const side = (1 + 1.5 * grain) * unit
      ctx.globalAlpha = (1 - age) ** 2 * (0.5 + 0.5 * Math.sin(30 * t + 40 * phase))
      ctx.fillStyle = hot > 0.7 ? '#fff0b0' : '#ffa040'
      ctx.fillRect(x, y, side, side)
    }
    ctx.globalAlpha = 1
  }

  function wordmark(ctx, w, h, unit, t) {
    if (foundry.width !== w || foundry.height !== h) Object.assign(foundry, { width: w, height: h })
    const g = foundry.getContext('2d')
    const size = 0.19 * h
    const y = 0.57 * h
    const tall = 2 * size
    const wide = (tall * art.wordmark.width) / art.wordmark.height
    g.clearRect(0, 0, w, h)
    g.imageSmoothingQuality = 'high'
    g.drawImage(art.wordmark, (w - wide) / 2, y - size, wide, tall)

    const metal = g.createLinearGradient(0, y - 0.75 * size, 0, y)
    metal.addColorStop(0, '#fff6d8')
    metal.addColorStop(0.35, '#ffc25a')
    metal.addColorStop(0.7, '#e8561a')
    metal.addColorStop(1, '#7a1206')
    g.globalCompositeOperation = 'source-in'
    g.fillStyle = metal
    g.fillRect(0, 0, w, h)

    const sweep = (((0.22 * t) % 1.6) - 0.3) * w
    const sheen = g.createLinearGradient(sweep - 0.1 * w, y - size, sweep + 0.1 * w, y)
    sheen.addColorStop(0, 'rgba(255, 255, 240, 0)')
    sheen.addColorStop(0.5, 'rgba(255, 255, 240, 0.8)')
    sheen.addColorStop(1, 'rgba(255, 255, 240, 0)')
    g.globalCompositeOperation = 'source-atop'
    g.fillStyle = sheen
    g.fillRect(0, 0, w, h)
    g.globalCompositeOperation = 'source-over'

    ctx.shadowColor = 'rgba(255, 90, 20, 0.9)'
    ctx.shadowBlur = 16 * unit
    ctx.drawImage(foundry, 0, 0)
    ctx.shadowBlur = 0
  }

  function prompt(ctx, w, h, t) {
    const size = 0.03 * h
    const spacing = 0.5 * size
    ctx.font = `600 ${size}px Cinzel`
    ctx.letterSpacing = `${spacing}px`
    ctx.textAlign = 'center'
    ctx.globalAlpha = blink(t)
    ctx.fillStyle = '#ffcf8a'
    ctx.fillText(words.begin.toUpperCase(), w / 2 + spacing / 2, 0.75 * h)
    ctx.globalAlpha = 1
  }

  function vignette(ctx, w, h) {
    const far = Math.hypot(w, h) / 2
    const shade = ctx.createRadialGradient(w / 2, h / 2, 0.35 * far, w / 2, h / 2, far)
    shade.addColorStop(0, 'rgba(0, 0, 0, 0)')
    shade.addColorStop(1, 'rgba(0, 0, 0, 0.65)')
    ctx.fillStyle = shade
    ctx.fillRect(0, 0, w, h)
  }

  return function paint(ctx, w, h, t) {
    const unit = h / DESIGN_LINES
    ctx.save()
    ctx.fillStyle = '#050100'
    ctx.fillRect(0, 0, w, h)

    // Light is added: the engraving's black field and the sparks' gaps leave the picture as it was.
    ctx.globalCompositeOperation = 'lighter'
    heat(ctx, w, h, t)
    shimmer(ctx, w, h, unit, t)
    ctx.globalCompositeOperation = 'source-over'
    band(ctx, w, h)
    ctx.globalCompositeOperation = 'lighter'
    rise(ctx, w, h, unit, t)
    ctx.globalCompositeOperation = 'source-over'

    wordmark(ctx, w, h, unit, t)
    prompt(ctx, w, h, t)
    vignette(ctx, w, h)
    ctx.restore()
  }
}

// The pictures the title is painted from; the prompt's font is ready once they are.
export async function loadTitleArt() {
  const [engraving, wordmark] = await Promise.all([
    loadImage(artUrl),
    loadImage(wordmarkUrl),
    document.fonts.load('600 20px Cinzel'),
  ])
  return { engraving, wordmark }
}

// Returns draw(now), which paints the title at now milliseconds onto display through the VHS filter.
export async function createTitleDisplay(display, vhs, lines, words, seed) {
  const { paper, resize, present } = createTape(display, vhs, lines)
  const paint = createTitlePainter(await loadTitleArt(), words, seed)

  return function draw(now) {
    resize()
    paint(paper, paper.canvas.width, paper.canvas.height, now / 1000)
    present()
  }
}

export async function createTitle(config, vhs, input, gallery) {
  const screen = document.getElementById('title')
  const display = document.getElementById('title-screen')
  const draw = await createTitleDisplay(display, vhs, config.style.vhs.lines, config.hud.title, config.seed)
  let state = 'closed'
  let resolveStart = null

  display.addEventListener('click', start)

  // Fades the screen out over whatever is behind it.
  function start() {
    if (state !== 'waiting') return

    state = screen.dataset.state = 'leaving'
    screen.classList.add('closing')
    screen.addEventListener('transitionend', () => {
      state = screen.dataset.state = 'closed'
      screen.hidden = true
    }, { once: true })
    resolveStart()
  }

  // The title is held still under the gallery until it is left.
  async function visit() {
    state = screen.dataset.state = 'away'
    await gallery.show()
    state = screen.dataset.state = 'waiting'
    requestAnimationFrame(frame)
  }

  // Draws every animation frame until the screen has faded; reads the controls until it is left.
  function frame(now) {
    if (state === 'closed' || state === 'away') return

    if (state === 'waiting') {
      const pressed = input.poll()
      if (pressed.gallery) visit()
      else if (pressed.pressedKeys.size > 0 || pressed.pause || pressed.confirm) start()
    }

    draw(now)
    requestAnimationFrame(frame)
  }

  // Shows the title and resolves once it is left.
  function show() {
    state = screen.dataset.state = 'waiting'
    requestAnimationFrame(frame)
    return new Promise((resolve) => (resolveStart = resolve))
  }

  return { show }
}

async function loadImage(url) {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}
