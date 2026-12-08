import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { ENTRANCE } from '../../config/gallery'
import {
  clonePavingTextures,
  createLimestoneTextures,
} from '../materials/stone'

const STONE = '#cfc3ab'
const STONE_DARK = '#b6a88d'
const STONE_TRIM = '#c2b295'
const BRONZE = '#6f5636'

/** Gold lettering over the doors. */
function createNameTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 160

  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#241d14'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.strokeStyle = 'rgba(206, 172, 111, 0.5)'
  ctx.lineWidth = 4
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#d9b97c'
  ctx.font = '58px Georgia, "Times New Roman", serif'
  ctx.fillText('THE LONG GALLERY', canvas.width / 2, canvas.height / 2 + 2)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

/**
 * Limestone museum front outside the threshold: ashlar face, portal with an
 * architrave and keystone, pilasters with bases and capitals, dentilled
 * cornice, steps, sconces, raking uplights and a paved forecourt.
 */
export default function EntranceFacade() {
  const nameTexture = useMemo(() => createNameTexture(), [])
  const stone = useMemo(() => createLimestoneTextures(), [])
  const paving = useMemo(() => clonePavingTextures(stone, 20, 12), [stone])

  const faceShapes = useMemo(() => {
    const makeShape = (x0, x1, y0, y1) => {
      const shape = new THREE.Shape()
      shape.moveTo(x0, y0)
      shape.lineTo(x1, y0)
      shape.lineTo(x1, y1)
      shape.lineTo(x0, y1)
      shape.closePath()
      return shape
    }

    return [
      makeShape(-8, -ENTRANCE.width / 2, 0, 5.2),
      makeShape(ENTRANCE.width / 2, 8, 0, 5.2),
      makeShape(-ENTRANCE.width / 2, ENTRANCE.width / 2, ENTRANCE.height, 5.2),
    ]
  }, [])

  useEffect(
    () => () => {
      nameTexture.dispose()
      stone.map.dispose()
      stone.bumpMap.dispose()
      paving.map.dispose()
      paving.bumpMap.dispose()
    },
    [nameTexture, stone, paving],
  )

  const facadeWidth = 16
  const facadeHeight = 5.2
  const depth = 0.45
  const faceZ = ENTRANCE.facadeDepth + depth / 2
  const faceFront = faceZ + depth / 2
  const sideWidth = (facadeWidth - ENTRANCE.width) / 2

  return (
    <group>
      {/* Carrying mass of the facade behind the dressed face */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[
            side * (ENTRANCE.width / 2 + sideWidth / 2),
            facadeHeight / 2,
            faceZ,
          ]}
        >
          <boxGeometry args={[sideWidth, facadeHeight, depth]} />
          <meshStandardMaterial color={STONE} roughness={0.9} />
        </mesh>
      ))}
      <mesh
        position={[0, (facadeHeight + ENTRANCE.height) / 2, faceZ]}
      >
        <boxGeometry
          args={[ENTRANCE.width, facadeHeight - ENTRANCE.height, depth]}
        />
        <meshStandardMaterial color={STONE} roughness={0.9} />
      </mesh>

      {/* Dressed limestone face. ShapeGeometry emits world-space UVs, so the
          ashlar courses line up across all three pieces and keep one scale. */}
      {faceShapes.map((shape, index) => (
        <mesh
          key={index}
          position={[0, 0, faceFront + 0.002]}
        >
          <shapeGeometry args={[shape]} />
          <meshStandardMaterial
            map={stone.map}
            bumpMap={stone.bumpMap}
            bumpScale={0.06}
            roughness={0.9}
            metalness={0.02}
          />
        </mesh>
      ))}

      {/* Base course */}
      <mesh position={[0, 0.18, faceZ - 0.04]}>
        <boxGeometry args={[facadeWidth + 0.6, 0.36, depth + 0.14]} />
        <meshStandardMaterial color={STONE_DARK} roughness={0.9} />
      </mesh>

      {/* Pilasters with bases and capitals */}
      {[-6.2, -2.0, 2.0, 6.2].map((x) => (
        <group key={x}>
          <mesh position={[x, 2.34, 0.9]}>
            <boxGeometry args={[0.55, 4.0, 0.3]} />
            <meshStandardMaterial color={STONE_TRIM} roughness={0.84} />
          </mesh>
          <mesh position={[x, 0.49, 0.9]}>
            <boxGeometry args={[0.72, 0.3, 0.4]} />
            <meshStandardMaterial color={STONE_DARK} roughness={0.88} />
          </mesh>
          <mesh position={[x, 4.22, 0.9]}>
            <boxGeometry args={[0.7, 0.24, 0.4]} />
            <meshStandardMaterial color={STONE_DARK} roughness={0.86} />
          </mesh>
        </group>
      ))}

      {/* Door architrave and keystone */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 1.61, 1.53, 0.8]}>
          <boxGeometry args={[0.22, 3.06, 0.1]} />
          <meshStandardMaterial color={STONE_TRIM} roughness={0.86} />
        </mesh>
      ))}
      <mesh position={[0, 3.12, 0.8]}>
        <boxGeometry args={[3.44, 0.24, 0.1]} />
        <meshStandardMaterial color={STONE_TRIM} roughness={0.86} />
      </mesh>
      <mesh position={[0, 3.13, 0.82]}>
        <boxGeometry args={[0.32, 0.46, 0.12]} />
        <meshStandardMaterial color={STONE_DARK} roughness={0.84} />
      </mesh>

      {/* Frieze and cornice */}
      <mesh position={[0, 3.85, 0.95]}>
        <boxGeometry args={[8.4, 0.55, 0.4]} />
        <meshStandardMaterial color={STONE_TRIM} roughness={0.84} />
      </mesh>

      {/* Dentils tucked under the cornice */}
      {Array.from({ length: 21 }, (_, index) => -4 + index * 0.4).map((x) => (
        <mesh key={x} position={[x, 4.19, 1.1]}>
          <boxGeometry args={[0.18, 0.13, 0.18]} />
          <meshStandardMaterial color={STONE_DARK} roughness={0.88} />
        </mesh>
      ))}

      <mesh position={[0, 4.36, 0.93]}>
        <boxGeometry args={[9.0, 0.22, 0.66]} />
        <meshStandardMaterial color={STONE_DARK} roughness={0.86} />
      </mesh>

      {/* Attic band */}
      <mesh position={[0, 4.86, 0.78]}>
        <boxGeometry args={[7.6, 0.76, 0.32]} />
        <meshStandardMaterial color={STONE} roughness={0.88} />
      </mesh>

      {/* Inscribed name over the doors */}
      <mesh position={[0, 3.85, 1.157]}>
        <planeGeometry args={[2.7, 0.42]} />
        <meshBasicMaterial map={nameTexture} toneMapped={false} />
      </mesh>

      {/* Threshold steps */}
      <mesh position={[0, 0.06, 1.1]}>
        <boxGeometry args={[4.6, 0.12, 0.8]} />
        <meshStandardMaterial color={STONE_DARK} roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.03, 1.72]}>
        <boxGeometry args={[5.4, 0.06, 0.5]} />
        <meshStandardMaterial color={STONE_DARK} roughness={0.92} />
      </mesh>

      {/* Forecourt paving */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.012, 22.3]}
        receiveShadow
      >
        <planeGeometry args={[80, 44]} />
        <meshStandardMaterial
          map={paving.map}
          bumpMap={paving.bumpMap}
          bumpScale={0.03}
          color="#a29a8b"
          roughness={0.95}
        />
      </mesh>

      {/* Sconces flanking the doors */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 2.55, 2.55, 0.82]}>
          <mesh position={[0, 0, 0.05]}>
            <boxGeometry args={[0.12, 0.26, 0.1]} />
            <meshStandardMaterial color={BRONZE} metalness={0.6} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0, 0.14]}>
            <sphereGeometry args={[0.11, 20, 16]} />
            <meshBasicMaterial color="#ffe3ad" toneMapped={false} />
          </mesh>
          <pointLight
            position={[0, 0.05, 0.24]}
            color="#ffd9a0"
            intensity={7}
            distance={7}
            decay={2}
          />
        </group>
      ))}

      {/* Raking uplights wash the lower stone and bring out its relief */}
      {[-1, 1].map((side) => (
        <pointLight
          key={side}
          position={[side * 5.0, 0.28, 1.2]}
          color="#ffd9a6"
          intensity={13}
          distance={7.5}
          decay={2}
        />
      ))}

      {/* Low exterior fill from the forecourt side */}
      <pointLight
        position={[0, 3.4, 6]}
        color="#f3e6cd"
        intensity={8}
        distance={22}
        decay={2}
      />

    </group>
  )
}
