import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { ROOM, ROTUNDA } from '../../config/gallery'

const BRASS = '#a4834b'
const BRASS_DARK = '#6f542e'
const CZ = ROTUNDA.centerZ

/** Five pendants hung inside the walking ring, between the canvases. */
const PENDANT_ANGLES = [0.66, 1.77, 2.88, 3.99, 5.1]
const PENDANT_RADIUS = 8.4

function createPoolTexture() {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  const gradient = ctx.createRadialGradient(
    size / 2,
    size / 2,
    4,
    size / 2,
    size / 2,
    size / 2,
  )
  gradient.addColorStop(0, 'rgba(255, 205, 138, 0.55)')
  gradient.addColorStop(0.38, 'rgba(255, 197, 126, 0.26)')
  gradient.addColorStop(0.72, 'rgba(255, 190, 116, 0.07)')
  gradient.addColorStop(1, 'rgba(255, 190, 116, 0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

/**
 * One hanging brass-and-amber fixture. The rod is real geometry so the eye can
 * follow it up into the dark; the shade throws a warm cone, and a small point
 * light underneath does the actual work.
 */
function Pendant({
  x,
  z,
  ceiling,
  drop = 1.58,
  intensity = 85,
  distance = 26,
  scale = 1,
  color = '#ffbe7a',
}) {
  const shadeY = ceiling - drop
  const rodLength = drop - 0.22

  return (
    <group position={[x, 0, z]} scale={scale}>
      {/* Ceiling rose */}
      <mesh position={[0, ceiling - 0.035, 0]}>
        <cylinderGeometry args={[0.1, 0.13, 0.07, 20]} />
        <meshStandardMaterial
          color={BRASS_DARK}
          metalness={0.8}
          roughness={0.45}
        />
      </mesh>

      {/* Suspension rod */}
      <mesh position={[0, ceiling - 0.06 - rodLength / 2, 0]}>
        <cylinderGeometry args={[0.013, 0.013, rodLength, 10]} />
        <meshStandardMaterial
          color={BRASS}
          metalness={0.9}
          roughness={0.3}
        />
      </mesh>

      {/* Amber glass shade */}
      <mesh position={[0, shadeY, 0]}>
        <cylinderGeometry args={[0.3, 0.46, 0.38, 28, 1, true]} />
        <meshStandardMaterial
          color="#e9b874"
          metalness={0.18}
          roughness={0.34}
          emissive="#8a5a20"
          emissiveIntensity={0.55}
          transparent
          opacity={0.92}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, shadeY - 0.02, 0]}>
        <cylinderGeometry args={[0.28, 0.44, 0.34, 28, 1, true]} />
        <meshBasicMaterial
          color="#ffcf8b"
          toneMapped={false}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Brass gallery ring and bulb */}
      <mesh
        position={[0, shadeY - 0.19, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <torusGeometry args={[0.43, 0.014, 8, 32]} />
        <meshStandardMaterial
          color={BRASS}
          metalness={0.9}
          roughness={0.32}
        />
      </mesh>
      <mesh position={[0, shadeY - 0.08, 0]}>
        <sphereGeometry args={[0.09, 14, 12]} />
        <meshBasicMaterial color="#ffe2ae" toneMapped={false} />
      </mesh>

      <pointLight
        position={[0, shadeY - 0.24, 0]}
        color={color}
        intensity={intensity}
        distance={distance}
        decay={2}
      />
    </group>
  )
}

/**
 * Candlelit museum lighting: a very low warm base, five amber pendants over
 * the ring, one fixture in the vestibule, and a soft accent in the alcove.
 * Nothing casts shadows, which keeps the frame budget free for the paintings.
 */
export default function GalleryLighting() {
  const poolTexture = useMemo(createPoolTexture, [])

  useEffect(() => () => poolTexture.dispose(), [poolTexture])

  const alcoveAngle = ROTUNDA.alcove.angle
  const alcoveLightRadius = 15.4

  return (
    <>
      {/* Dim warm fill. The room is dark on purpose; spots and candles carve it. */}
      <hemisphereLight args={['#7a6448', '#221811', 0.42]} />
      <ambientLight intensity={0.16} color="#e8c79b" />

      {/* A hint of direction from the vestibule doorway, so the stone reads. */}
      <directionalLight
        position={[0, 5.2, 8]}
        intensity={0.28}
        color="#ffd9a3"
      />

      {/* Pendants over the ring */}
      {PENDANT_ANGLES.map((angle, index) => (
        <Pendant
          key={angle}
          x={Math.sin(angle) * PENDANT_RADIUS}
          z={CZ + Math.cos(angle) * PENDANT_RADIUS}
          ceiling={ROTUNDA.wallHeight}
          intensity={82 + index * 3}
        />
      ))}

      {/* Pendant in the opening room, shorter and dimmer */}
      <Pendant
        x={0}
        z={ROOM.backZ / 2}
        ceiling={ROOM.height}
        drop={0.6}
        intensity={16}
        distance={11}
        scale={0.72}
        color="#ffc98f"
      />

      {/* Alcove accent, washing the hanging panel from above the opening */}
      <pointLight
        position={[
          Math.sin(alcoveAngle) * alcoveLightRadius,
          3.5,
          CZ + Math.cos(alcoveAngle) * alcoveLightRadius,
        ]}
        color="#ffc98c"
        intensity={22}
        distance={9}
        decay={2}
      />

      {/* Soft light pools drawing the eye along the walk */}
      {PENDANT_ANGLES.map((angle) => (
        <mesh
          key={`pool-${angle}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[
            Math.sin(angle) * PENDANT_RADIUS,
            0.011,
            CZ + Math.cos(angle) * PENDANT_RADIUS,
          ]}
        >
          <circleGeometry args={[3.1, 40]} />
          <meshBasicMaterial
            map={poolTexture}
            transparent
            opacity={0.3}
            depthWrite={false}
            toneMapped={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
    </>
  )
}
