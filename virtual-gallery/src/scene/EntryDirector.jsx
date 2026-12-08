import { useEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import gsap from 'gsap'
import { ENTRY } from '../config/gallery'

/*
 * GSAP owns the entrance while `mode === 'entry'`, and nothing else writes to
 * the camera during that time.
 *
 * The doors swing open on their hinges first. The camera starts its glide
 * across the threshold only once the leaves have swung past the opening
 * (`ENTRY.walkOpenProgress`), and control returns to scrolling the moment the
 * camera settles.
 */

const DOOR_EASE = 'power2.out'
const GLIDE_EASE = 'power2.inOut'

// For power2.out, eased progress p is reached at linear time 1 - sqrt(1 - p).
const gateFraction = (progress) => 1 - Math.sqrt(1 - Math.min(progress, 0.999))

export default function EntryDirector({
  doorProgressRef,
  onArrived,
  reducedMotion = false,
}) {
  const camera = useThree((state) => state.camera)
  const reducedRef = useRef(reducedMotion)

  useEffect(() => {
    const duration = reducedRef.current
      ? ENTRY.reducedDuration
      : ENTRY.duration
    const doorDuration = duration * ENTRY.doorPortion
    const walkAt = doorDuration * gateFraction(ENTRY.walkOpenProgress)
    const glideDuration = Math.max(0.5, duration - walkAt)
    const [fromX, fromY, fromZ] = ENTRY.from
    const [toX, toY, toZ] = ENTRY.to
    const door = { value: 0 }

    doorProgressRef.current = 0
    camera.position.set(fromX, fromY, fromZ)
    camera.rotation.set(0, 0, 0)

    const timeline = gsap.timeline({
      onComplete: () => {
        doorProgressRef.current = 1
        camera.position.set(toX, toY, toZ)
        onArrived()
      },
    })

    timeline.to(
      door,
      {
        value: 1,
        duration: doorDuration,
        ease: DOOR_EASE,
        onUpdate: () => {
          doorProgressRef.current = door.value
        },
      },
      0,
    )

    timeline.to(
      camera.position,
      {
        x: toX,
        y: toY,
        z: toZ,
        duration: glideDuration,
        ease: GLIDE_EASE,
      },
      walkAt,
    )

    return () => {
      timeline.kill()
    }
  }, [camera, doorProgressRef, onArrived])

  return null
}
