import { PLAYER, ROOM, ROTUNDA } from '../config/gallery'

/**
 * The floor plan the visitor is allowed to stand on.
 *
 * `isWalkable` is the single source of truth for both WASD movement and
 * click-to-walk: the opening room, the two thresholds, the round hall and the
 * alcove niche, minus the radial screen. Doorways are passable only when their
 * leaf is open enough to walk through, so a closed door reads as a wall.
 */

const CZ = ROTUNDA.centerZ
const R = ROTUNDA.radius

const ROOM_INNER_X = ROOM.width / 2 - PLAYER.radius
const ROOM_FRONT_Z = PLAYER.radius * 0.4
const ROOM_BACK_Z = ROOM.backZ - PLAYER.radius

const MAIN_HALF = ROOM.door.width / 2 - PLAYER.radius
const RETURN_HALF = ROOM.returnDoor.width / 2 - PLAYER.radius
/** The door reveal: from just inside the room to just inside the hall. */
const THRESHOLD_FRONT_Z = -PLAYER.radius * 2
const THRESHOLD_BACK_Z = PLAYER.radius * 2.5

const HALL_RADIUS = R - PLAYER.radius - 0.25

const ALC = ROTUNDA.alcove
const ALC_X = Math.sin(ALC.angle)
const ALC_Z = Math.cos(ALC.angle)
const ALC_HALF = Math.tan(ALC.halfAngle) * ALC.depth - PLAYER.radius * 0.5
const ALC_NEAR = R - 0.9
const ALC_FAR = R + ALC.depth - PLAYER.radius

const PART = ROTUNDA.partition
const PART_HALF = PART.thickness / 2 + PLAYER.radius
const PART_NEAR = PART.innerRadius - PLAYER.radius
const PART_FAR = PART.outerRadius + PLAYER.radius

/** Doors fully open, for validating a click path the tour will open on the way. */
export const DOORS_OPEN = Object.freeze({ main: 1, return: 1 })

const HALF_OPEN = 0.8

/** Rotunda-local frame: lateral offset from the alcove axis, radius from centre. */
function alcoveLocal(x, z) {
  const dx = x
  const dz = z - CZ
  return {
    lateral: dx * ALC_Z - dz * ALC_X,
    radial: dx * ALC_X + dz * ALC_Z,
  }
}

export function isWalkable(x, z, doors = DOORS_OPEN) {
  // Opening room floor.
  if (
    Math.abs(x) <= ROOM_INNER_X &&
    z >= ROOM_FRONT_Z &&
    z <= ROOM_BACK_Z
  ) {
    return true
  }

  // Main double doorway, through the front wall.
  if (
    doors.main >= HALF_OPEN &&
    Math.abs(x) <= MAIN_HALF &&
    z >= THRESHOLD_FRONT_Z &&
    z <= THRESHOLD_BACK_Z
  ) {
    return true
  }

  // Return doorway, east side of the room.
  if (
    doors.return >= HALF_OPEN &&
    Math.abs(x - ROOM.returnDoor.x) <= RETURN_HALF &&
    z >= THRESHOLD_FRONT_Z &&
    z <= THRESHOLD_BACK_Z
  ) {
    return true
  }

  const radius = Math.hypot(x, z - CZ)

  // Alcove niche, off the hall's far side.
  if (radius > ALC_NEAR) {
    const { lateral, radial } = alcoveLocal(x, z)
    if (Math.abs(lateral) <= ALC_HALF && radial <= ALC_FAR) return true
  }

  // The round hall floor itself.
  return radius <= HALL_RADIUS && !insidePartition(alcoveLocal(x, z))
}

function insidePartition({ lateral, radial }) {
  return (
    Math.abs(lateral) <= PART_HALF &&
    radial >= PART_NEAR &&
    radial <= PART_FAR
  )
}

/**
 * Whether a straight walk from `from` to `to` stays on the floor the whole way.
 * Samples every 18 cm so a click cannot cut a corner through the wall or the
 * radial screen.
 */
export function isPathWalkable(from, to, doors = DOORS_OPEN) {
  const dx = to.x - from.x
  const dz = to.z - from.z
  const distance = Math.hypot(dx, dz)
  const steps = Math.max(1, Math.ceil(distance / 0.18))
  for (let index = 1; index <= steps; index += 1) {
    const t = index / steps
    if (!isWalkable(from.x + dx * t, from.z + dz * t, doors)) return false
  }
  return true
}
