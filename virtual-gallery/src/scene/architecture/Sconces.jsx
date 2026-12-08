import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { ROOM, ROTUNDA } from '../../config/gallery'

const BRASS = '#b08a4c'
const BRASS_DARK = '#7d5f33'
const WAX = '#efe2c6'

/** Sconce angles, set between the hung works so no flame crosses a canvas. */
const ROTUNDA_ANGLES = [0.52, 1.52, 2.45, 3.37, 4.31, 5.24]

/**
 * A brass candle sconce with a visible loop handle, a live flame and a small
 * warm pool of light. Local +z faces into the room; the backplate sits on the
 * wall behind it. `phase` offsets the flicker so the candles never pulse in
 * unison, and reduced motion holds them perfectly still.
 */
export function Sconce({
  position,
  rotation = [0, 0, 0],
  phase = 0,
  reducedMotion = false,
  scale = 1,
}) {
  const flameRef = useRef(null)
  const haloRef = useRef(null)
  const lightRef = useRef(null)

  const seed = useMemo(() => phase + position[0] * 1.7 + position[2] * 0.9, [
    phase,
    position,
  ])

  useFrame(({ clock }) => {
    if (reducedMotion) return
    const t = clock.elapsedTime + seed
    const flicker =
      0.9 +
      0.075 * Math.sin(t * 8.3) +
      0.045 * Math.sin(t * 17.9 + 1.7) +
      0.025 * Math.sin(t * 31.1 + 0.4)
    if (flameRef.current) {
      flameRef.current.scale.y = 0.88 + flicker * 0.18
      flameRef.current.scale.x = 0.94 + flicker * 0.08
    }
    if (haloRef.current) {
      haloRef.current.material.opacity = 0.16 + flicker * 0.1
    }
    if (lightRef.current) {
      lightRef.current.intensity = 3.4 * flicker
    }
  })

  return (
    <group
      position={position}
      rotation={rotation}
      scale={scale}
      name="candle-sconce"
    >
      {/* Cast backplate */}
      <mesh position={[0, 0, 0.015]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.085, 0.1, 0.03, 20]} />
        <meshStandardMaterial
          color={BRASS_DARK}
          metalness={0.82}
          roughness={0.4}
        />
      </mesh>

      {/* Swept arm and its small curl */}
      <mesh position={[0, 0.035, 0.15]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.014, 0.016, 0.24, 12]} />
        <meshStandardMaterial
          color={BRASS}
          metalness={0.88}
          roughness={0.32}
        />
      </mesh>
      <mesh position={[0, 0.06, 0.27]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.035, 0.009, 8, 20]} />
        <meshStandardMaterial
          color={BRASS}
          metalness={0.88}
          roughness={0.32}
        />
      </mesh>

      {/* Loop handle, hanging below the backplate */}
      <mesh position={[0, -0.075, 0.045]}>
        <torusGeometry args={[0.055, 0.011, 8, 24]} />
        <meshStandardMaterial
          color={BRASS}
          metalness={0.86}
          roughness={0.34}
        />
      </mesh>

      {/* Drip cup, candle and flame */}
      <mesh position={[0, 0.085, 0.27]}>
        <cylinderGeometry args={[0.05, 0.062, 0.05, 18]} />
        <meshStandardMaterial
          color={BRASS_DARK}
          metalness={0.8}
          roughness={0.42}
        />
      </mesh>
      <mesh position={[0, 0.2, 0.27]}>
        <cylinderGeometry args={[0.024, 0.026, 0.21, 16]} />
        <meshStandardMaterial
          color={WAX}
          roughness={0.78}
          emissive="#6a4824"
          emissiveIntensity={0.32}
        />
      </mesh>
      <mesh
        ref={flameRef}
        position={[0, 0.335, 0.27]}
        scale={[1, 1.8, 1]}
      >
        <sphereGeometry args={[0.018, 10, 8]} />
        <meshBasicMaterial color="#ffd48a" toneMapped={false} />
      </mesh>
      <mesh ref={haloRef} position={[0, 0.34, 0.27]}>
        <sphereGeometry args={[0.075, 12, 10]} />
        <meshBasicMaterial
          color="#ffb765"
          transparent
          opacity={0.18}
          toneMapped={false}
          depthWrite={false}
          blending={2}
        />
      </mesh>

      <pointLight
        ref={lightRef}
        position={[0, 0.36, 0.34]}
        color="#ffb266"
        intensity={3.4}
        distance={7}
        decay={2}
      />
    </group>
  )
}

/**
 * Every sconce in the building: six between the paintings of the rotunda and
 * a pair flanking the vestibule.
 */
export default function Sconces({ reducedMotion = false }) {
  const wallRadius = ROTUNDA.radius - 0.03

  return (
    <group>
      {ROTUNDA_ANGLES.map((angle, index) => (
        <Sconce
          key={angle}
          position={[
            Math.sin(angle) * wallRadius,
            2.12,
            ROTUNDA.centerZ + Math.cos(angle) * wallRadius,
          ]}
          rotation={[0, angle + Math.PI, 0]}
          phase={index * 1.31}
          reducedMotion={reducedMotion}
        />
      ))}

      {[-1, 1].map((side) => (
        <Sconce
          key={side}
          position={[side * (ROOM.width / 2 - 0.03), 1.94, 4.1]}
          rotation={[0, side * -Math.PI * 0.5, 0]}
          phase={side * 2.2 + 4}
          reducedMotion={reducedMotion}
          scale={0.92}
        />
      ))}
    </group>
  )
}
