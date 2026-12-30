const TAU = Math.PI * 2

export const clamp = (x, min, max) => Math.min(max, Math.max(min, x))
export const lerp = (a, b, t) => a + (b - a) * t
export const easeInQuad = (t) => t * t
export const easeOutQuad = (t) => 1 - (1 - t) * (1 - t)
export const easeOutCubic = (t) => 1 - (1 - t) ** 3
export const smoothstep = (t) => t * t * (3 - 2 * t)

// Of the points spaced `period` apart through `base`, the one nearest `near`.
export const nearestRepeat = (base, period, near) => base + period * Math.round((near - base) / period)

// Frame-rate independent blend factor for exponential smoothing.
export const dampFactor = (sharpness, dt) => 1 - Math.exp(-sharpness * dt)

export const damp = (current, target, sharpness, dt) =>
  lerp(current, target, dampFactor(sharpness, dt))

/*
Advances an exponentially decaying velocity by dt in place and returns the distance
factor for that step, so the total travel is exactly |velocity| / decayRate.
*/
export function decayStep(velocity, decayRate, dt) {
  const remaining = Math.exp(-decayRate * dt)
  const travel = (1 - remaining) / decayRate
  velocity.multiplyScalar(remaining)
  return travel / remaining
}

export function angleDelta(from, to) {
  const delta = (to - from) % TAU
  return delta > Math.PI ? delta - TAU : delta < -Math.PI ? delta + TAU : delta
}

export const dampAngle = (current, target, sharpness, dt) =>
  current + angleDelta(current, target) * dampFactor(sharpness, dt)

// Yaw that turns a model facing +Z toward the direction (x, z).
export const yawToward = (x, z) => Math.atan2(x, z)

// mulberry32
export function createRandom(seed) {
  let state = seed >>> 0

  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  next.range = (min, max) => lerp(min, max, next())
  next.signed = () => next() * 2 - 1
  // A whole number from min to max, both included.
  next.int = (min, max) => Math.floor(next.range(min, max + 1))

  return next
}

/*
Pulls `position` back onto the circle of `radius` around `center` on the floor if it
lies beyond it, and returns the move it made, { x, z }, or null if it was inside.
*/
export function confine(position, center, radius) {
  const dx = position.x - center.x
  const dz = position.z - center.z
  const distance = Math.hypot(dx, dz)
  if (distance <= radius) return null

  const pull = radius / distance - 1
  const shift = { x: dx * pull, z: dz * pull }
  position.x += shift.x
  position.z += shift.z
  return shift
}
