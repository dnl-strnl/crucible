import init, { NtscEffectBuf, NtscSettingsList, ResizeFilter, Rotation } from './ntsc_rs_web_wrapper.js'
// Vite turns this import into the URL the wasm file is served from.
import wasmUrl from './ntsc_rs_web_wrapper_bg.wasm?url'

// The setting kinds schema() reports.
export const Kind = { Enumeration: 0, Percentage: 1, IntRange: 2, FloatRange: 3, Boolean: 4, Group: 5 }

/*
The ntsc-rs composite video simulation, run on the CPU over a finished frame.
The frame number drives the moving artifacts, so the tape tear and noise animate.
`scale` 2 doubles the frame before filtering for finer artifacts, at 4x the cost.
*/
export async function createNtsc(presetJson) {
  // Loads the wasm module; its memory holds every pixel the filter touches.
  const { memory } = await init({ module_or_path: wasmUrl })
  const buffer = new NtscEffectBuf()
  const list = new NtscSettingsList()
  let frame = 0

  // A parsed preset can be handed over only once, so every change parses afresh.
  const setPreset = (json) => buffer.setEffectSettings(list.settingsFromJSON(json))

  /*
  Filters one RGBA frame of width x height, rows top first. `write` fills the input
  view in place. The returned pixels live in wasm memory and stay valid only until
  the next call.
  */
  function apply(width, height, write) {
    write(buffer.inputBuffer(width, height))

    const outWidth = width * filter.scale
    const outHeight = height * filter.scale
    const start = performance.now()
    const out = buffer.applyEffect(
      frame++,
      outWidth,
      outHeight,
      ResizeFilter.Nearest,
      true, // pads odd sizes to even
      true,
      Rotation.None,
      0,
      outWidth,
      outHeight,
      0,
    )
    filter.lastMs = performance.now() - start

    // Taken after the call: if wasm memory grew, views made before it are dead.
    const pixels = new Uint8Array(memory.buffer, out.ptr, out.len)
    const result = { pixels, width: out.width, height: out.height }
    out.free()
    return result
  }

  const filter = {
    enabled: true,
    scale: 1,
    lastMs: 0,
    setPreset,
    apply,
    // Every setting with its label, range and nesting, as the web.ntsc.rs sliders use it.
    schema: () => JSON.parse(list.getSettingsList()),
    defaultPreset: () => list.defaultPreset(),
  }
  setPreset(presetJson)
  return filter
}
