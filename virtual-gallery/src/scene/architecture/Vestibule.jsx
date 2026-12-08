import { useEffect, useMemo } from 'react'
import { ENTRANCE, VESTIBULE } from '../../config/gallery'
import { clonePavingTextures, createLimestoneTextures } from '../materials/stone'

const TILE_METRES = 2.4
const CEILING_COLOR = '#4a4237'
const TRIM_COLOR = '#6a5c48'
const SKIRTING_COLOR = '#372c20'

const HALF_WIDTH = VESTIBULE.width / 2
const HALF_HEIGHT = VESTIBULE.height / 2
/** z of the vestibule face of the doorway wall. */
const DOOR_WALL_FACE = 0.04

function StoneMaterial({ textures, bumpScale = 0.05 }) {
  return (
    <meshStandardMaterial
      map={textures.map}
      bumpMap={textures.bumpMap}
      bumpScale={bumpScale}
      roughness={0.96}
      metalness={0.015}
    />
  )
}

/**
 * The dim stone vestibule outside the bronze doors.
 *
 * The visitor starts nine metres back, in a cool, close room: dressed
 * limestone, an oak dado, a low plaster ceiling. The only warm light comes
 * through the doorway seams ahead, so the opening reads as the invitation it
 * is. The doorway wall is built around the 3 m opening rather than as a single
 * plane, leaving a real threshold for the doors and the camera to cross.
 */
export default function Vestibule() {
  const stone = useMemo(() => createLimestoneTextures(7331), [])

  const textures = useMemo(() => {
    const floor = clonePavingTextures(
      stone,
      VESTIBULE.width / TILE_METRES,
      VESTIBULE.backZ / TILE_METRES,
    )
    const sides = clonePavingTextures(
      stone,
      VESTIBULE.backZ / TILE_METRES,
      VESTIBULE.height / TILE_METRES,
    )
    const ends = clonePavingTextures(
      stone,
      VESTIBULE.width / TILE_METRES,
      VESTIBULE.height / TILE_METRES,
    )
    const header = clonePavingTextures(
      stone,
      ENTRANCE.width / TILE_METRES,
      (VESTIBULE.height - ENTRANCE.height) / TILE_METRES,
    )
    return { floor, sides, ends, header }
  }, [stone])

  useEffect(
    () => () => {
      Object.values(textures).forEach(({ map, bumpMap }) => {
        map.dispose()
        bumpMap.dispose()
      })
      stone.map.dispose()
      stone.bumpMap.dispose()
    },
    [stone, textures],
  )

  const jambWidth = (VESTIBULE.width - ENTRANCE.width) / 2
  const jambCentre = ENTRANCE.width / 2 + jambWidth / 2
  const headerHeight = VESTIBULE.height - ENTRANCE.height
  const centreZ = VESTIBULE.backZ / 2

  return (
    <group>
      {/* Dressed limestone floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, centreZ]}>
        <planeGeometry args={[VESTIBULE.width, VESTIBULE.backZ]} />
        <StoneMaterial textures={textures.floor} bumpScale={0.035} />
      </mesh>

      {/* Low stone ceiling */}
      <mesh
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, VESTIBULE.height, centreZ]}
      >
        <planeGeometry args={[VESTIBULE.width, VESTIBULE.backZ]} />
        <meshStandardMaterial
          color={CEILING_COLOR}
          roughness={0.98}
          metalness={0}
        />
      </mesh>

      {/* Side walls */}
      <mesh
        rotation={[0, Math.PI / 2, 0]}
        position={[-HALF_WIDTH, HALF_HEIGHT, centreZ]}
      >
        <planeGeometry args={[VESTIBULE.backZ, VESTIBULE.height]} />
        <StoneMaterial textures={textures.sides} />
      </mesh>
      <mesh
        rotation={[0, -Math.PI / 2, 0]}
        position={[HALF_WIDTH, HALF_HEIGHT, centreZ]}
      >
        <planeGeometry args={[VESTIBULE.backZ, VESTIBULE.height]} />
        <StoneMaterial textures={textures.sides} />
      </mesh>

      {/* Wall behind the visitor */}
      <mesh
        rotation={[0, Math.PI, 0]}
        position={[0, HALF_HEIGHT, VESTIBULE.backZ]}
      >
        <planeGeometry args={[VESTIBULE.width, VESTIBULE.height]} />
        <StoneMaterial textures={textures.ends} />
      </mesh>

      {/* Doorway wall: two jambs and a header, leaving the bronze doors */}
      {[-jambCentre, jambCentre].map((x) => (
        <mesh key={x} position={[x, HALF_HEIGHT, -0.1]}>
          <boxGeometry args={[jambWidth, VESTIBULE.height, 0.28]} />
          <StoneMaterial textures={textures.ends} />
        </mesh>
      ))}
      <mesh
        position={[
          0,
          ENTRANCE.height + headerHeight / 2,
          -0.1,
        ]}
      >
        <boxGeometry
          args={[ENTRANCE.width, headerHeight, 0.28]}
        />
        <StoneMaterial textures={textures.header} bumpScale={0.03} />
      </mesh>

      {/* Darker dressed-stone surround, proud of the wall */}
      {[-1, 1].map((side) => (
        <mesh
          key={`jamb-trim-${side}`}
          position={[side * (ENTRANCE.width / 2 + 0.06), 1.52, 0.07]}
        >
          <boxGeometry args={[0.12, 3.04, 0.1]} />
          <meshStandardMaterial color={TRIM_COLOR} roughness={0.88} />
        </mesh>
      ))}
      <mesh position={[0, ENTRANCE.height + 0.045, 0.07]}>
        <boxGeometry args={[ENTRANCE.width + 0.24, 0.09, 0.1]} />
        <meshStandardMaterial color={TRIM_COLOR} roughness={0.88} />
      </mesh>

      {/* Oak dado along the walls, keeping the stone base dark */}
      {[-1, 1].map((side) => (
        <mesh
          key={`dado-${side}`}
          position={[
            side * (HALF_WIDTH - 0.035),
            0.47,
            centreZ,
          ]}
        >
          <boxGeometry args={[0.07, 0.94, VESTIBULE.backZ]} />
          <meshStandardMaterial color={SKIRTING_COLOR} roughness={0.72} />
        </mesh>
      ))}
      <mesh position={[0, 0.47, VESTIBULE.backZ - 0.035]}>
        <boxGeometry args={[VESTIBULE.width, 0.94, 0.07]} />
        <meshStandardMaterial color={SKIRTING_COLOR} roughness={0.72} />
      </mesh>

      {/* Brass dado rail, a thin warm line in the dim room */}
      {[-1, 1].map((side) => (
        <mesh
          key={`dado-rail-${side}`}
          position={[
            side * (HALF_WIDTH - 0.06),
            0.955,
            centreZ,
          ]}
        >
          <boxGeometry args={[0.05, 0.03, VESTIBULE.backZ]} />
          <meshStandardMaterial
            color="#9a7b45"
            metalness={0.75}
            roughness={0.38}
          />
        </mesh>
      ))}

      {/* Ceiling cove: one faint amber band above the doorway */}
      <mesh position={[0, VESTIBULE.height - 0.06, DOOR_WALL_FACE + 2.4]}>
        <boxGeometry args={[2.6, 0.02, 0.06]} />
        <meshBasicMaterial color="#b99a67" toneMapped={false} />
      </mesh>
    </group>
  )
}
