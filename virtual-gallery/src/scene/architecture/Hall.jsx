import { useEffect, useMemo } from 'react'
import {
  CEILING_LIGHT_Z,
  ENTRANCE,
  GALLERY,
  HALL_CENTER_Z,
} from '../../config/gallery'
import { createWoodFloorTexture } from '../materials/wood'
import { createPlasterTextures } from '../materials/plaster'

const CEILING_COLOR = '#e7e2d7'
const SKIRTING_COLOR = '#3e372f'

/**
 * The empty 200 × 12 × 4 m hall: timber floor, plaster walls, ceiling,
 * skirting boards, cove light strips and recessed downlight discs.
 */
export default function Hall() {
  const floorTexture = useMemo(() => createWoodFloorTexture(), [])
  const plaster = useMemo(() => {
    const textures = createPlasterTextures()
    textures.map.repeat.set(24, 1.2)
    textures.bumpMap.repeat.set(24, 1.2)
    return textures
  }, [])

  useEffect(
    () => () => {
      floorTexture.dispose()
      plaster.map.dispose()
      plaster.bumpMap.dispose()
    },
    [floorTexture, plaster],
  )

  const halfWidth = GALLERY.width / 2
  const halfHeight = GALLERY.height / 2

  return (
    <group>
      {/* Floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, HALL_CENTER_Z]}
      >
        <planeGeometry args={[GALLERY.width, GALLERY.length]} />
        <meshStandardMaterial
          map={floorTexture}
          roughness={0.52}
          metalness={0.03}
        />
      </mesh>

      {/* Ceiling */}
      <mesh
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, GALLERY.height, HALL_CENTER_Z]}
      >
        <planeGeometry args={[GALLERY.width, GALLERY.length]} />
        <meshStandardMaterial color={CEILING_COLOR} roughness={0.94} />
      </mesh>

      {/* Long walls */}
      <mesh
        rotation={[0, Math.PI / 2, 0]}
        position={[-halfWidth, halfHeight, HALL_CENTER_Z]}
      >
        <planeGeometry args={[GALLERY.length, GALLERY.height]} />
        <meshStandardMaterial
          map={plaster.map}
          bumpMap={plaster.bumpMap}
          bumpScale={0.012}
          roughness={0.96}
        />
      </mesh>
      <mesh
        rotation={[0, -Math.PI / 2, 0]}
        position={[halfWidth, halfHeight, HALL_CENTER_Z]}
      >
        <planeGeometry args={[GALLERY.length, GALLERY.height]} />
        <meshStandardMaterial
          map={plaster.map}
          bumpMap={plaster.bumpMap}
          bumpScale={0.012}
          roughness={0.96}
        />
      </mesh>

      {/* Entrance wall, built as three blocks around the doorway */}
      {[
        [-(GALLERY.width + ENTRANCE.width) / 4, halfHeight, 0],
        [(GALLERY.width + ENTRANCE.width) / 4, halfHeight, 0],
      ].map(([x, y, z]) => (
        <mesh
          key={x}
          position={[
            x,
            y,
            GALLERY.entranceZ + ENTRANCE.facadeDepth / 2,
          ]}
        >
          <boxGeometry
            args={[
              (GALLERY.width - ENTRANCE.width) / 2,
              GALLERY.height,
              ENTRANCE.facadeDepth,
            ]}
          />
          <meshStandardMaterial
            map={plaster.map}
            bumpMap={plaster.bumpMap}
            bumpScale={0.012}
            roughness={0.96}
          />
        </mesh>
      ))}
      <mesh
        position={[
          0,
          (GALLERY.height + ENTRANCE.height) / 2,
          GALLERY.entranceZ + ENTRANCE.facadeDepth / 2,
        ]}
      >
        <boxGeometry
          args={[
            ENTRANCE.width,
            GALLERY.height - ENTRANCE.height,
            ENTRANCE.facadeDepth,
          ]}
        />
        <meshStandardMaterial
          map={plaster.map}
          bumpMap={plaster.bumpMap}
          bumpScale={0.012}
          roughness={0.96}
        />
      </mesh>

      {/* Far wall, 200 m away */}
      <mesh position={[0, halfHeight, GALLERY.farZ]}>
        <planeGeometry args={[GALLERY.width, GALLERY.height]} />
        <meshStandardMaterial
          map={plaster.map}
          bumpMap={plaster.bumpMap}
          bumpScale={0.012}
          roughness={0.96}
        />
      </mesh>

      {/* Skirting boards */}
      <mesh position={[-halfWidth + 0.03, 0.08, HALL_CENTER_Z]}>
        <boxGeometry args={[0.06, 0.16, GALLERY.length]} />
        <meshStandardMaterial color={SKIRTING_COLOR} roughness={0.7} />
      </mesh>
      <mesh position={[halfWidth - 0.03, 0.08, HALL_CENTER_Z]}>
        <boxGeometry args={[0.06, 0.16, GALLERY.length]} />
        <meshStandardMaterial color={SKIRTING_COLOR} roughness={0.7} />
      </mesh>
      {[
        -(ENTRANCE.width / 2 + (GALLERY.width - ENTRANCE.width - 0.12) / 4),
        ENTRANCE.width / 2 + (GALLERY.width - ENTRANCE.width - 0.12) / 4,
      ].map((x) => (
        <mesh key={x} position={[x, 0.08, GALLERY.entranceZ - 0.03]}>
          <boxGeometry
            args={[
              (GALLERY.width - ENTRANCE.width - 0.12) / 2,
              0.16,
              0.06,
            ]}
          />
          <meshStandardMaterial color={SKIRTING_COLOR} roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[0, 0.08, GALLERY.farZ + 0.03]}>
        <boxGeometry args={[GALLERY.width - 0.12, 0.16, 0.06]} />
        <meshStandardMaterial color={SKIRTING_COLOR} roughness={0.7} />
      </mesh>

      {/* Continuous cove strips along both ceiling edges */}
      {[-4.7, 4.7].map((x) => (
        <mesh
          key={x}
          rotation={[Math.PI / 2, 0, 0]}
          position={[x, GALLERY.height - 0.02, HALL_CENTER_Z]}
        >
          <planeGeometry args={[0.22, GALLERY.length - 12]} />
          <meshBasicMaterial color="#fdf4e0" toneMapped={false} />
        </mesh>
      ))}

      {/* Recessed downlights, aligned with the point lights */}
      {CEILING_LIGHT_Z.map((z) => (
        <mesh
          key={z}
          rotation={[Math.PI / 2, 0, 0]}
          position={[0, GALLERY.height - 0.025, z]}
        >
          <circleGeometry args={[0.26, 32]} />
          <meshBasicMaterial color="#fff3d8" toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}
