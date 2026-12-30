/*
A 2D picture drawn on `paper` at the VHS filter's line count and shown on `display`
through the filter. With the filter off it is drawn at the window's full resolution.
*/
export function createTape(display, vhs, lines) {
  const shown = display.getContext('2d')
  // Read back for the filter every frame.
  const paper = document.createElement('canvas').getContext('2d', { willReadFrequently: true })

  function resize() {
    const height = vhs.enabled ? lines : Math.round(innerHeight * devicePixelRatio)
    const width = Math.round((height * innerWidth) / innerHeight)
    if (paper.canvas.width === width && paper.canvas.height === height) return

    paper.canvas.width = display.width = width
    paper.canvas.height = display.height = height
  }

  function present() {
    const { width, height } = paper.canvas
    if (!vhs.enabled) {
      shown.drawImage(paper.canvas, 0, 0)
      return
    }

    const frame = paper.getImageData(0, 0, width, height).data
    const tape = vhs.apply(width, height, (input) => input.set(frame))
    const pixels = new Uint8ClampedArray(tape.pixels.buffer, tape.pixels.byteOffset, tape.pixels.length)
    // The tuner's scale can make the tape larger than the frame.
    if (display.width !== tape.width || display.height !== tape.height) {
      display.width = tape.width
      display.height = tape.height
    }
    shown.putImageData(new ImageData(pixels, tape.width, tape.height), 0, 0)
  }

  return { paper, resize, present }
}
