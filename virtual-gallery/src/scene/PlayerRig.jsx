import { useMemo } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useKeyboardControls } from '@react-three/drei'
import { PLAYER, ROOM, SCROLL } from '../config/gallery'
import { galleryAudio } from '../audio/galleryAudio'
import { isWalkable } from './walkable'

/**
 * Walking shell for the WASD mode.
 *
 * Uses the same floor plan as click-to-walk (`isWalkable`): the opening room,
 * both thresholds, the round hall and the alcove niche, with the radial screen
 * as a blocker. Each axis is tested separately, so pushing diagonally into a
 * wall slides along it instead of stopping dead. The door leaves are opened by
 * proximity — up to a point, so nobody walks through a shut door.
 */
export default function PlayerRig({ active, doorStateRef }) {
  const camera = useThree((state) => state.camera)
  const [, getKeys] = useKeyboardControls()

  const euler = useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), [])
  const forward = useMemo(() => new THREE.Vector3(), [])
  const right = useMemo(() => new THREE.Vector3(), [])

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, PLAYER.maxDelta)

    // The doors follow the visitor in free-walk mode; in scroll mode the
    // ScrollDirector owns this ref.
    if (active && doorStateRef?.current) {
      const doors = doorStateRef.current
      const ease = 1 - Math.exp(-4 * delta)
      const mainTarget =
        1 - smoothstep(1.2, 2.4, Math.hypot(camera.position.x, camera.position.z - ROOM.frontZ))
      const returnTarget =
        1 -
        smoothstep(
          0.7,
          1.6,
          Math.hypot(
            camera.position.x - ROOM.returnDoor.x,
            camera.position.z - ROOM.frontZ,
          ),
        )
      doors.main += (mainTarget - doors.main) * ease
      doors.return += (returnTarget - doors.return) * ease
    }

    if (!active || document.pointerLockElement === null) {
      galleryAudio.setWalking(false)
      return
    }

    camera.position.y = SCROLL.eyeHeight

    const keys = getKeys()
    const forwardInput = (keys.forward ? 1 : 0) - (keys.backward ? 1 : 0)
    const strafeInput = (keys.right ? 1 : 0) - (keys.left ? 1 : 0)

    if (forwardInput === 0 && strafeInput === 0) {
      galleryAudio.setWalking(false)
      return
    }

    euler.setFromQuaternion(camera.quaternion)
    const yaw = euler.y

    forward.set(-Math.sin(yaw), 0, -Math.cos(yaw))
    right.set(Math.cos(yaw), 0, -Math.sin(yaw))

    let moveX = forward.x * forwardInput + right.x * strafeInput
    let moveZ = forward.z * forwardInput + right.z * strafeInput

    const magnitude = Math.hypot(moveX, moveZ)
    if (magnitude < 1e-6) {
      galleryAudio.setWalking(false)
      return
    }

    const step = (PLAYER.speed * delta) / magnitude
    moveX *= step
    moveZ *= step

    const previousX = camera.position.x
    const previousZ = camera.position.z
    const doors = doorStateRef?.current

    // Slide: test each axis against the floor plan on its own.
    if (isWalkable(previousX + moveX, previousZ, doors)) {
      camera.position.x = previousX + moveX
    }
    if (isWalkable(camera.position.x, previousZ + moveZ, doors)) {
      camera.position.z = previousZ + moveZ
    }

    camera.position.y = SCROLL.eyeHeight

    galleryAudio.setWalking(
      Math.hypot(camera.position.x - previousX, camera.position.z - previousZ) >
        1e-5,
    )
  })

  return null
}

function smoothstep(edge0, edge1, value) {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}
