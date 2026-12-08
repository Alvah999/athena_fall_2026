import { useEffect, useMemo } from 'react'
import { ROTUNDA } from '../../config/gallery'
import { createPlasterTextures } from '../materials/plaster'
import { createWoodFloorTexture } from '../materials/wood'
import { Sconce } from './Sconces'

const A = ROTUNDA.alcove
const CZ = ROTUNDA.centerZ

const OAK = '#302216'
const GILT = '#9a7a42'
const PILASTER = '#8a7658'
const PANEL = '#3b211c'

/**
 * The end alcove: a three-sided niche cut into the rotunda wall, wide enough
 * for the final painting but shallow enough that the approach still feels like
 * stepping into a room. Oak dado, a deep red hanging panel, a small plaster
 * ceiling at 4 m, and a pair of candles flanking the canvas.
 */
export default function Alcove({ reducedMotion = false, onFloorClick }) {
  const plaster = useMemo(() => {
    const textures = createPlasterTextures(6113)
    textures.map.repeat.set(1.4, 1.4)
    textures.bumpMap.repeat.set(1.4, 1.4)
    return textures
  }, [])

  const floorTexture = useMemo(() => {
    const texture = createWoodFloorTexture()
    texture.repeat.set(3.4, 0.52)
    texture.anisotropy = 8
    texture.needsUpdate = true
    return texture
  }, [])

  useEffect(
    () => () => {
      plaster.map.dispose()
      plaster.bumpMap.dispose()
      floorTexture.dispose()
    },
    [plaster, floorTexture],
  )

  const openHalfWidth = Math.sin(A.halfAngle) * ROTUNDA.radius
  const depth = A.depth
  const sideX = openHalfWidth - 0.03
  const backZ = ROTUNDA.radius + depth - 0.08
  const midZ = ROTUNDA.radius + depth / 2

  const plasterMaterial = (
    <meshStandardMaterial
      map={plaster.map}
      bumpMap={plaster.bumpMap}
      bumpScale={0.012}
      roughness={0.95}
      color="#c7b8a1"
    />
  )

  return (
    <group position={[0, 0, CZ]} rotation={[0, A.angle, 0]}>
      {/* Floor continues the oak out into the niche */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.004, midZ]}
        onClick={(event) => {
          event.stopPropagation()
          onFloorClick?.(event.point.x, event.point.z)
        }}
      >
        <planeGeometry args={[openHalfWidth * 2 + 0.2, depth + 0.1]} />
        <meshStandardMaterial
          map={floorTexture}
          roughness={0.46}
          metalness={0.04}
        />
      </mesh>

      {/* Side walls */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * sideX, 2, midZ]}>
          <boxGeometry args={[0.12, 4, depth + 0.1]} />
          {plasterMaterial}
        </mesh>
      ))}

      {/* Back wall behind the painting */}
      <mesh position={[0, 2, backZ]}>
        <boxGeometry args={[openHalfWidth * 2 + 0.25, 4, 0.16]} />
        {plasterMaterial}
      </mesh>

      {/* Small ceiling over the niche */}
      <mesh position={[0, 4.04, midZ]}>
        <boxGeometry args={[openHalfWidth * 2 + 0.2, 0.12, depth + 0.1]} />
        <meshStandardMaterial color="#3d3428" roughness={0.98} />
      </mesh>

      {/* Curved wall above the opening, sealing the cylinder gap */}
      <mesh position={[0, 6.3, ROTUNDA.radius - 0.08]}>
        <boxGeometry args={[openHalfWidth * 2 + 0.36, 4.6, 0.2]} />
        {plasterMaterial}
      </mesh>

      {/* Dressed portal jambs and lintel */}
      {[-1, 1].map((side) => (
        <group key={`portal-${side}`}>
          <mesh position={[side * (openHalfWidth + 0.02), 2, ROTUNDA.radius + 0.02]}>
            <boxGeometry args={[0.17, 4, 0.36]} />
            <meshStandardMaterial
              color={PILASTER}
              roughness={0.88}
              metalness={0.05}
            />
          </mesh>
          <mesh
            position={[
              side * (openHalfWidth + 0.02),
              3.96,
              ROTUNDA.radius + 0.02,
            ]}
          >
            <boxGeometry args={[0.23, 0.08, 0.4]} />
            <meshStandardMaterial
              color={GILT}
              metalness={0.68}
              roughness={0.42}
            />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 4.02, ROTUNDA.radius + 0.02]}>
        <boxGeometry args={[openHalfWidth * 2 + 0.28, 0.1, 0.36]} />
        <meshStandardMaterial
          color={GILT}
          metalness={0.62}
          roughness={0.46}
        />
      </mesh>

      {/* Oak dado inside the niche */}
      {[-1, 1].map((side) => (
        <mesh
          key={`dado-${side}`}
          position={[side * (sideX - 0.075), 0.52, midZ]}
        >
          <boxGeometry args={[0.05, 1.0, depth - 0.04]} />
          <meshStandardMaterial color={OAK} roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[0, 0.52, backZ - 0.095]}>
        <boxGeometry args={[openHalfWidth * 2 - 0.08, 1.0, 0.05]} />
        <meshStandardMaterial color={OAK} roughness={0.7} />
      </mesh>

      {/* Gilt dado rail */}
      {[-1, 1].map((side) => (
        <mesh
          key={`rail-${side}`}
          position={[side * (sideX - 0.1), 1.04, midZ]}
        >
          <boxGeometry args={[0.035, 0.025, depth - 0.04]} />
          <meshStandardMaterial
            color={GILT}
            metalness={0.7}
            roughness={0.4}
          />
        </mesh>
      ))}
      <mesh position={[0, 1.04, backZ - 0.12]}>
        <boxGeometry args={[openHalfWidth * 2 - 0.1, 0.025, 0.035]} />
        <meshStandardMaterial
          color={GILT}
          metalness={0.7}
          roughness={0.4}
        />
      </mesh>

      {/* Deep red hanging panel behind Salvator Mundi */}
      <mesh position={[0, 2.0, backZ - 0.105]}>
        <boxGeometry args={[2.85, 3.18, 0.035]} />
        <meshStandardMaterial
          color={PANEL}
          roughness={0.94}
          metalness={0.02}
        />
      </mesh>
      <mesh position={[0, 3.6, backZ - 0.13]}>
        <boxGeometry args={[3.0, 0.045, 0.04]} />
        <meshStandardMaterial
          color={GILT}
          metalness={0.76}
          roughness={0.38}
        />
      </mesh>

      {/* A candle on either side of the painting */}
      {[-1, 1].map((side) => (
        <Sconce
          key={`alcove-candle-${side}`}
          position={[side * 1.58, 1.95, backZ - 0.14]}
          rotation={[0, Math.PI, 0]}
          phase={side * 1.9 + 7}
          reducedMotion={reducedMotion}
          scale={0.9}
        />
      ))}
    </group>
  )
}
