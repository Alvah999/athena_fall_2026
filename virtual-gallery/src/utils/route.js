import { PAINTINGS, PAINTING_Y } from '../config/paintings'
import { ROOM, ROTUNDA, SCROLL } from '../config/gallery'
import { clamp, lerp } from './random'

/**
 * The closed scroll route.
 *
 * Progress is unbounded; the route repeats once per whole lap. Everything below
 * works on the fractional part `f`, so the pose at the end of a lap is exactly
 * the pose at the start of the next. The twelve stages are one continuous walk:
 *
 *   1  room -> closed doors            7  retreat from the alcove
 *   2  at the doors                    8  outbound arc along the east wall
 *   3  through the threshold           9  through the second doorway
 *   4  join the ring (landing)        10  connector into the room
 *   5  circuit of the five works      11  walk back through the room
 *   6  final approach to Salvator     12 turnaround onto the start mark
 *
 * Stage lengths are the real travelled distances; stage timing is linear in
 * `t`, so walking speed stays constant from stage to stage and across the seam.
 */

const TWO_PI = Math.PI * 2
const CX = 0
const CZ = ROTUNDA.centerZ

/** Fractional part of any progress value, always in [0, 1). */
export const wrapProgress = (progress) =>
  progress - Math.floor(progress)

/** Shortest distance between two fractional progress values. */
export const circularDistance = (a, b) => {
  const difference = Math.abs(wrapProgress(a) - wrapProgress(b))
  return Math.min(difference, 1 - difference)
}

export const smoothstep = (edge0, edge1, value) => {
  if (edge0 === edge1) return value < edge0 ? 0 : 1
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

/** Main doors: swing open on the approach, close again once inside. */
export const doorProgressFor = (progress) => {
  const f = wrapProgress(progress)
  return (
    smoothstep(SCROLL.doorStart, SCROLL.doorEnd, f) *
    (1 - smoothstep(SCROLL.closeStart, SCROLL.closeEnd, f))
  )
}

/** Second doorway: swings open on the way back toward the room. */
export const returnDoorProgressFor = (progress) => {
  const f = wrapProgress(progress)
  return (
    smoothstep(SCROLL.returnDoorStart, SCROLL.returnDoorEnd, f) *
    (1 - smoothstep(SCROLL.returnCloseStart, SCROLL.returnCloseEnd, f))
  )
}

/** Progress at which the route crosses the rotunda wall on the way out. */
const EXIT_ANGLE = TWO_PI + ROTUNDA.returnDoor.angle
const EXIT_X = Math.sin(EXIT_ANGLE) * ROTUNDA.radius
const EXIT_Z = CZ + Math.cos(EXIT_ANGLE) * ROTUNDA.radius

/** Target of the walk back into the room, just inside the second doorway. */
const CONNECTOR_END_X = ROOM.returnDoor.x
const CONNECTOR_END_Z = 0.45

/** Centre and radius of the turnaround at the start of the next lap. */
const TURN_CENTER_X = ROOM.returnDoor.x / 2
const TURN_RADIUS = ROOM.returnDoor.x / 2

/** Polar pose helper, writing world x/z from an angle and radius. */
function polar(theta, radius) {
  return {
    x: CX + Math.sin(theta) * radius,
    z: CZ + Math.cos(theta) * radius,
  }
}

/**
 * Camera pose at a route progress. Writes into `out` when supplied so the
 * render loop can reuse one object per frame.
 *
 * `theta` / `r` are the polar coordinates around the rotunda centre; outside
 * the hall they are derived from the world position and are only informational.
 */
export function routePose(progress, out = {}) {
  const f = wrapProgress(progress)
  const b = SCROLL.boundaries
  let x = 0
  let z = ROOM.startZ
  let theta = 0
  let r = Math.abs(z - CZ)

  if (f <= b.approachEnd) {
    const t = (f - 0) / (b.approachEnd - 0)
    z = lerp(ROOM.startZ, ROOM.approachZ, t)
  } else if (f <= b.doorsEnd) {
    const t = (f - b.approachEnd) / (b.doorsEnd - b.approachEnd)
    z = lerp(ROOM.approachZ, ROOM.doorZ, t)
  } else if (f <= b.thresholdEnd) {
    const t = (f - b.doorsEnd) / (b.thresholdEnd - b.doorsEnd)
    z = lerp(ROOM.doorZ, ROOM.thresholdZ, t)
  } else if (f <= b.landing) {
    const t = (f - b.thresholdEnd) / (b.landing - b.thresholdEnd)
    theta = lerp(0, 0.28, t)
    r = lerp(12.6, ROTUNDA.ringRadius, t)
    ;({ x, z } = polar(theta, r))
  } else if (f <= b.circuitEnd) {
    const t = (f - b.landing) / (b.circuitEnd - b.landing)
    theta = lerp(0.28, 5.3, t)
    r = ROTUNDA.ringRadius
    ;({ x, z } = polar(theta, r))
  } else if (f <= b.salvatorStop) {
    const t = (f - b.circuitEnd) / (b.salvatorStop - b.circuitEnd)
    theta = lerp(5.3, 5.755, t)
    r = lerp(ROTUNDA.ringRadius, 13.45, t)
    ;({ x, z } = polar(theta, r))
  } else if (f <= b.retreatEnd) {
    const t = (f - b.salvatorStop) / (b.retreatEnd - b.salvatorStop)
    theta = lerp(5.755, 5.8, t)
    r = lerp(13.45, 11.3, t)
    ;({ x, z } = polar(theta, r))
  } else if (f <= b.exitArcEnd) {
    const t = (f - b.retreatEnd) / (b.exitArcEnd - b.retreatEnd)
    theta = lerp(5.8, 6.4, t)
    r = 11.3
    ;({ x, z } = polar(theta, r))
  } else if (f <= b.exitDoorEnd) {
    const t = (f - b.exitArcEnd) / (b.exitDoorEnd - b.exitArcEnd)
    theta = lerp(6.4, EXIT_ANGLE, t)
    r = lerp(11.3, ROTUNDA.radius, t)
    ;({ x, z } = polar(theta, r))
  } else if (f <= b.connectorEnd) {
    const t = (f - b.exitDoorEnd) / (b.connectorEnd - b.exitDoorEnd)
    x = lerp(EXIT_X, CONNECTOR_END_X, t)
    z = lerp(EXIT_Z, CONNECTOR_END_Z, t)
  } else if (f <= b.roomReturnEnd) {
    const t = (f - b.connectorEnd) / (b.roomReturnEnd - b.connectorEnd)
    x = CONNECTOR_END_X
    z = lerp(CONNECTOR_END_Z, ROOM.startZ, t)
  } else {
    const t = (f - b.roomReturnEnd) / (1 - b.roomReturnEnd)
    const turn = Math.PI * t
    x = TURN_CENTER_X + Math.cos(turn) * TURN_RADIUS
    z = ROOM.startZ + Math.sin(turn) * TURN_RADIUS
  }

  // Outside the hall the polar fields are informational; fill them from the
  // world position without disturbing the unwrapped angles used on the ring.
  if (f <= b.thresholdEnd) {
    r = z - CZ
  } else if (f > b.exitDoorEnd) {
    theta = Math.atan2(x - CX, z - CZ)
    r = Math.hypot(x - CX, z - CZ)
  }

  out.x = x
  out.y = SCROLL.eyeHeight
  out.z = z
  out.theta = theta
  out.r = r
  return out
}

/** World position of the alcove painting, used for the closing look. */
export const SALVATOR_POSITION = Object.freeze({
  x: Math.sin(ROTUNDA.alcove.angle) * ROTUNDA.alcove.paintingRadius,
  y: PAINTING_Y,
  z:
    CZ +
    Math.cos(ROTUNDA.alcove.angle) * ROTUNDA.alcove.paintingRadius,
})

const SIDE_PAINTINGS = PAINTINGS.filter((painting) => !painting.alcove)

/** Painting centres in the same order as SCROLL.stops, then Salvator Mundi. */
const FOCUS_TARGETS = [
  ...SCROLL.stops.map((_, index) => {
    const angle = SIDE_PAINTINGS[index].angle
    return {
      stop: SCROLL.stops[index],
      x: Math.sin(angle) * ROTUNDA.paintingRadius,
      y: PAINTING_Y,
      z: CZ + Math.cos(angle) * ROTUNDA.paintingRadius,
    }
  }),
  {
    stop: SCROLL.salvatorStop,
    x: SALVATOR_POSITION.x,
    y: SALVATOR_POSITION.y,
    z: SALVATOR_POSITION.z,
  },
]

/**
 * The point the camera should look at for a given route progress.
 *
 * The base target is the route point 3.5 m ahead, so the head follows every
 * bend without snapping at stage corners. Near each stop the target eases onto
 * that painting's centre, which turns the viewer toward the work on approach
 * and gives the tour its slow, deliberate viewing beat.
 */
export function routeLook(progress, pose, out = {}) {
  const f = wrapProgress(progress)
  const ahead = routePose(f + SCROLL.lookAhead, scratchPose)

  let x = ahead.x
  let y = 2.05
  let z = ahead.z

  for (let index = 0; index < FOCUS_TARGETS.length; index += 1) {
    const target = FOCUS_TARGETS[index]
    const distance = circularDistance(f, target.stop)
    const weight = 1 - smoothstep(0.008, SCROLL.focusWindow, distance)
    if (weight <= 0) continue
    x = lerp(x, target.x, weight)
    y = lerp(y, target.y, weight)
    z = lerp(z, target.z, weight)
  }

  out.x = x
  out.y = y
  out.z = z
  return out
}

/** Landing point of the "skip" action: inside the round hall. */
export const LANDING = SCROLL.landing

/** All painting stops, in route order. */
export const PAINTING_STOPS = Object.freeze([
  ...SCROLL.stops,
  SCROLL.salvatorStop,
])

/** The unbounded copy of the next painting stop ahead of `progress`. */
export function nextStopAhead(progress) {
  let best = Infinity
  const lap = Math.floor(progress)
  for (let copy = lap - 1; copy <= lap + 2; copy += 1) {
    for (const stop of PAINTING_STOPS) {
      const candidate = stop + copy
      if (candidate > progress + 1e-6 && candidate < best) best = candidate
    }
  }
  return best
}

/** The unbounded copy of the nearest painting stop to `progress`. */
export function nearestStopCopy(progress) {
  let best = progress
  let bestDistance = Infinity
  const lap = Math.floor(progress)
  for (let copy = lap - 1; copy <= lap + 2; copy += 1) {
    for (const stop of PAINTING_STOPS) {
      const candidate = stop + copy
      const distance = Math.abs(candidate - progress)
      if (distance < bestDistance) {
        bestDistance = distance
        best = candidate
      }
    }
  }
  return best
}

const scratchPose = {}

/**
 * Nearest route progress for an arbitrary camera position (used when WASD
 * exploration or a floor click hands control back to the route). The search is
 * over fractional poses; `around` keeps the returned value on the same lap as
 * the visitor so walking back onto the route never jumps a lap.
 */
export function progressFromPosition(position, around = 0) {
  let bestFraction = 0
  let bestDistance = Infinity
  const steps = 720

  for (let index = 0; index < steps; index += 1) {
    const fraction = index / steps
    const pose = routePose(fraction, scratchPose)
    const dx = pose.x - position.x
    const dz = pose.z - position.z
    const distance = dx * dx + dz * dz
    if (distance < bestDistance) {
      bestDistance = distance
      bestFraction = fraction
    }
  }

  const lap = Math.round(around - bestFraction)
  return bestFraction + lap
}
