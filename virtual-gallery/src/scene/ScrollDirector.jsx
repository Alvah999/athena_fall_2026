import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { ROOM, SCROLL } from '../config/gallery'
import {
  doorProgressFor,
  progressFromPosition,
  returnDoorProgressFor,
  routeLook,
  routePose,
  smoothstep,
  wrapProgress,
} from '../utils/route'

const WALK_SPEED = 3.1
const WALK_TURN = 8
const SETTLE_DURATION = 0.45

/**
 * Scroll-driven camera.
 *
 * The overlay owns `scrollStateRef = { target, current }`: the wheel, keys,
 * scrollbar and the automatic tour move the target, and this director eases the
 * camera along the route. Three optional refinements sit on top of the route:
 *
 *  - a glance offset following the cursor by up to 12° sideways and 6° up/down;
 *  - a drag offset from pointer dragging, which accumulates up to 75°/26°;
 *  - click-to-walk: `walkRef.current = { x, z }` is consumed here, the camera
 *    crosses the floor and then eases back onto the nearest route point.
 *
 * It runs only in scroll mode, so opening a catalogue panel freezes the camera
 * exactly where it is and closing it restores the same pose.
 */
export default function ScrollDirector({
  active,
  scrollStateRef,
  glanceRef,
  dragRef,
  walkRef,
  doorStateRef,
  reducedMotion,
}) {
  const camera = useThree((state) => state.camera)
  const motion = useRef({ walk: null, settle: null })
  const euler = useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), [])
  const matrix = useMemo(() => new THREE.Matrix4(), [])
  const eye = useMemo(() => new THREE.Vector3(), [])
  const look = useMemo(() => new THREE.Vector3(), [])
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), [])
  const targetQuat = useMemo(() => new THREE.Quaternion(), [])
  const settleQuat = useMemo(() => new THREE.Quaternion(), [])
  const pose = useMemo(() => ({}), [])
  const lookPoint = useMemo(() => ({ x: 0, y: 2.05, z: 0 }), [])

  /** Orientation that looks from the route pose toward its route look point. */
  const routeOrientation = (progress) => {
    routePose(progress, pose)
    routeLook(progress, pose, lookPoint)
    eye.set(pose.x, SCROLL.eyeHeight, pose.z)
    look.set(lookPoint.x, lookPoint.y, lookPoint.z)
    matrix.lookAt(eye, look, up)
    targetQuat.setFromRotationMatrix(matrix)
    return targetQuat
  }

  useFrame((_, rawDelta) => {
    if (!active) return

    const delta = Math.min(rawDelta, 0.05)
    const state = scrollStateRef.current
    const mote = motion.current

    // A fresh floor click starts (or replaces) a walk.
    const requested = walkRef?.current
    if (requested && Number.isFinite(requested.x) && Number.isFinite(requested.z)) {
      walkRef.current = null
      mote.walk = {
        x: requested.x,
        z: requested.z,
      }
      mote.settle = null
      if (dragRef?.current) {
        const drag = dragRef.current
        drag.targetYaw = 0
        drag.targetPitch = 0
        drag.currentYaw = 0
        drag.currentPitch = 0
      }
    }

    if (mote.walk) {
      advanceWalk(delta, mote.walk)
    } else if (mote.settle) {
      advanceSettle(delta, mote.settle)
    } else {
      const step = 1 - Math.exp(-SCROLL.damping * delta)
      state.current += (state.target - state.current) * step
      if (Math.abs(state.target - state.current) < 1e-4) {
        state.current = state.target
      }

      routePose(state.current, pose)
      routeLook(state.current, pose, lookPoint)

      camera.position.set(pose.x, SCROLL.eyeHeight, pose.z)

      eye.copy(camera.position)
      look.set(lookPoint.x, lookPoint.y, lookPoint.z)
      matrix.lookAt(eye, look, up)
      euler.setFromQuaternion(
        camera.quaternion.setFromRotationMatrix(matrix),
        'YXZ',
      )
      applyLookOffsets(delta, euler, true)
      camera.quaternion.setFromEuler(euler)
    }

    updateDoors(state)
  })

  /** Walk straight across the floor, then ease back onto the scroll route. */
  function advanceWalk(delta, walk) {
    const dx = walk.x - camera.position.x
    const dz = walk.z - camera.position.z
    const distance = Math.hypot(dx, dz)
    const stride = WALK_SPEED * delta

    if (distance <= stride || distance < 0.02) {
      camera.position.x = walk.x
      camera.position.z = walk.z
      settleFromHere()
      motion.current.walk = null
      return
    }

    const t = stride / distance
    camera.position.x += dx * t
    camera.position.z += dz * t

    // Face the direction of travel, keeping the head level.
    const desire = Math.atan2(-dx, -dz)
    euler.setFromQuaternion(camera.quaternion, 'YXZ')
    const turn = shortestAngle(desire - euler.y)
    euler.y += turn * (1 - Math.exp(-WALK_TURN * delta))
    euler.x += (0 - euler.x) * (1 - Math.exp(-WALK_TURN * delta))
    applyLookOffsets(delta, euler, false)
    camera.quaternion.setFromEuler(euler)
  }

  /** Hand the walked position back to the route, without a cut. */
  function settleFromHere() {
    const state = scrollStateRef.current
    const progress = progressFromPosition(camera.position, state.current)
    state.current = progress
    state.target = progress

    settleQuat.copy(camera.quaternion)
    motion.current.settle = {
      t: 0,
      fromX: camera.position.x,
      fromZ: camera.position.z,
      fromQuat: settleQuat.clone(),
      toQuat: routeOrientation(progress).clone(),
      toX: pose.x,
      toZ: pose.z,
    }
  }

  function advanceSettle(delta, settle) {
    settle.t += delta
    const alpha = smoothstep(0, 1, settle.t / SETTLE_DURATION)

    camera.position.set(
      settle.fromX + (settle.toX - settle.fromX) * alpha,
      SCROLL.eyeHeight,
      settle.fromZ + (settle.toZ - settle.fromZ) * alpha,
    )
    camera.quaternion.copy(settle.fromQuat).slerp(settle.toQuat, alpha)

    // Idle the glance and drag back to centre while the route takes over.
    if (glanceRef?.current) {
      const glance = glanceRef.current
      glance.currentX += (0 - glance.currentX) * (1 - Math.exp(-6 * delta))
      glance.currentY += (0 - glance.currentY) * (1 - Math.exp(-6 * delta))
    }

    if (settle.t >= SETTLE_DURATION) motion.current.settle = null
  }

  /** Damp and apply the glance and drag offsets onto a yaw/pitch euler. */
  function applyLookOffsets(delta, target, allowGlance) {
    if (glanceRef?.current) {
      const glance = glanceRef.current
      const glanceStep = reducedMotion
        ? 0
        : 1 - Math.exp(-SCROLL.glance.damping * delta)
      glance.currentX += (glance.targetX - glance.currentX) * glanceStep
      glance.currentY += (glance.targetY - glance.currentY) * glanceStep
      if (allowGlance) {
        target.y -= glance.currentX * SCROLL.glance.yaw
        target.x -= glance.currentY * SCROLL.glance.pitch
      }
    }

    if (dragRef?.current) {
      const drag = dragRef.current
      const step = 1 - Math.exp(-SCROLL.drag.damping * delta)
      drag.targetYaw = clampAngle(drag.targetYaw, SCROLL.drag.yaw)
      drag.targetPitch = clampAngle(drag.targetPitch, SCROLL.drag.pitch)
      drag.currentYaw += (drag.targetYaw - drag.currentYaw) * step
      drag.currentPitch += (drag.targetPitch - drag.currentPitch) * step
      target.y += drag.currentYaw
      target.x += drag.currentPitch
    }
  }

  /** Door leaves follow the route, and open early for whoever stands near them. */
  function updateDoors(state) {
    if (!doorStateRef?.current) return
    const f = wrapProgress(state.current)
    const x = camera.position.x
    const z = camera.position.z

    const nearMain = 1 - smoothstep(1.6, 2.8, Math.hypot(x, z - ROOM.frontZ))
    const nearReturn =
      1 - smoothstep(0.9, 2.0, Math.hypot(x - ROOM.returnDoor.x, z - ROOM.frontZ))

    const doors = doorStateRef.current
    doors.main = Math.max(doorProgressFor(f), nearMain)
    doors.return = Math.max(returnDoorProgressFor(f), nearReturn)
  }

  return null
}

/** Shortest signed difference between two angles. */
function shortestAngle(angle) {
  const twoPi = Math.PI * 2
  let value = angle % twoPi
  if (value > Math.PI) value -= twoPi
  if (value < -Math.PI) value += twoPi
  return value
}

/** Clamp an angle to a symmetric limit. */
function clampAngle(value, limit) {
  return Math.min(limit, Math.max(-limit, value))
}
