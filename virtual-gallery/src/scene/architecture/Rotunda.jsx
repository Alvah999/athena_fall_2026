import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { ENTRANCE, ROOM, ROTUNDA } from '../../config/gallery'
import { createPlasterTextures } from '../materials/plaster'
import { createWoodFloorTexture } from '../materials/wood'

const WALL_SEGMENTS = [
  // From the main doorway's eastern jamb to the return doorway's west jamb.
  { thetaStart: 0.09375, thetaLength: 0.059375 },
  // From the return doorway's east jamb, round the circuit to the alcove opening.
  { thetaStart: 0.246875, thetaLength: 5.391815 },
  // From the far side of the alcove opening to the main doorway's west jamb.
  { thetaStart: 5.8877, thetaLength: 0.3018 },
]

const CEILING_COLOR = '#3b3328'
const CORNICE_COLOR = '#4a4033'
const SKIRTING_COLOR = '#302216'
const GILT_COLOR = '#9a7a42'

const R = ROTUNDA.radius
const H = ROTUNDA.wallHeight
const CZ = ROTUNDA.centerZ

function cloneRepeat(texture, repeatX, repeatY) {
  const clone = texture.clone()
  clone.wrapS = texture.wrapS
  clone.wrapT = texture.wrapT
  clone.repeat.set(repeatX, repeatY)
  clone.needsUpdate = true
  return clone
}

/**
 * The round hall: a 32 m oak floor, lime-plastered curved walls tall enough
 * to lose the ceiling in shadow, a dark cornice and a continuous brass inlay
 * underfoot. The wall leaves a 3 m doorway into the opening room, a 1.5 m
 * return doorway just east of it, and a 4 m opening for the alcove; otherwise
 * it is unbroken so the paintings read as a continuous frieze around the walk.
 */
export default function Rotunda({ onFloorClick }) {
  const floorTexture = useMemo(() => {
    const texture = createWoodFloorTexture()
    // 26 tiles across the 32.3 m diameter, four planks each: ~0.31 m boards.
    texture.repeat.set(26, 26)
    texture.anisotropy = 8
    texture.needsUpdate = true
    return texture
  }, [])

  const plaster = useMemo(() => createPlasterTextures(), [])

  const walls = useMemo(
    () =>
      WALL_SEGMENTS.map((segment) => {
        const arc = R * segment.thetaLength
        const map = cloneRepeat(plaster.map, arc / 3.2, H / 3.2)
        const bumpMap = cloneRepeat(plaster.bumpMap, arc / 3.2, H / 3.2)
        return { ...segment, map, bumpMap }
      }),
    [plaster],
  )

  const headerTextures = useMemo(() => {
    const width = ENTRANCE.width + 0.1
    const height = H - ENTRANCE.height
    return {
      map: cloneRepeat(plaster.map, width / 3.2, height / 3.2),
      bumpMap: cloneRepeat(plaster.bumpMap, width / 3.2, height / 3.2),
    }
  }, [plaster])

  const returnHeaderTextures = useMemo(() => {
    const arc = R * ROTUNDA.returnDoor.halfAngle * 2
    const height = H - ROOM.returnDoor.height
    return {
      map: cloneRepeat(plaster.map, arc / 3.2, height / 3.2),
      bumpMap: cloneRepeat(plaster.bumpMap, arc / 3.2, height / 3.2),
    }
  }, [plaster])

  const partitionTextures = useMemo(() => {
    return {
      map: cloneRepeat(plaster.map, 1.1, 1.1),
      bumpMap: cloneRepeat(plaster.bumpMap, 1.1, 1.1),
    }
  }, [plaster])

  useEffect(
    () => () => {
      floorTexture.dispose()
      walls.forEach(({ map, bumpMap }) => {
        map.dispose()
        bumpMap.dispose()
      })
      ;[headerTextures, returnHeaderTextures, partitionTextures].forEach(
        ({ map, bumpMap }) => {
          map.dispose()
          bumpMap.dispose()
        },
      )
      plaster.map.dispose()
      plaster.bumpMap.dispose()
    },
    [
      floorTexture,
      plaster,
      walls,
      headerTextures,
      returnHeaderTextures,
      partitionTextures,
    ],
  )

  const partition = ROTUNDA.partition
  const partitionMid = (partition.innerRadius + partition.outerRadius) / 2
  const partitionLength =
    (partition.outerRadius - partition.innerRadius) * 1.01

  return (
    <group>
      {/* Dark oak floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, CZ]}
        onClick={(event) => {
          event.stopPropagation()
          onFloorClick?.(event.point.x, event.point.z)
        }}
      >
        <circleGeometry args={[R + 0.16, 96]} />
        <meshStandardMaterial
          map={floorTexture}
          roughness={0.46}
          metalness={0.04}
        />
      </mesh>

      {/* Brass inlay rings, marking the circuit and the centre */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, CZ]}>
        <ringGeometry args={[9.02, 9.09, 128]} />
        <meshStandardMaterial
          color={GILT_COLOR}
          metalness={0.7}
          roughness={0.4}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, CZ]}>
        <ringGeometry args={[3.1, 3.16, 96]} />
        <meshStandardMaterial
          color={GILT_COLOR}
          metalness={0.7}
          roughness={0.42}
        />
      </mesh>

      {/* Tall ceiling, kept almost black so the pendants do the work */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, H, CZ]}>
        <circleGeometry args={[R + 0.16, 96]} />
        <meshStandardMaterial color={CEILING_COLOR} roughness={0.98} />
      </mesh>

      {/* Curved wall, split around the doorway and the alcove */}
      {walls.map((segment) => (
        <mesh key={segment.thetaStart} position={[0, 0, CZ]}>
          <cylinderGeometry
            args={[
              R,
              R,
              H,
              96,
              1,
              true,
              segment.thetaStart,
              segment.thetaLength,
            ]}
          />
          <meshStandardMaterial
            map={segment.map}
            bumpMap={segment.bumpMap}
            bumpScale={0.018}
            roughness={0.96}
            side={THREE.BackSide}
            color="#cdbfaa"
          />
        </mesh>
      ))}

      {/* The wall above the main doors, filling the cylinder's doorway gap */}
      <mesh
        position={[0, ENTRANCE.height + (H - ENTRANCE.height) / 2, -0.26]}
        rotation={[0, Math.PI, 0]}
      >
        <planeGeometry args={[ENTRANCE.width + 0.1, H - ENTRANCE.height]} />
        <meshStandardMaterial
          map={headerTextures.map}
          bumpMap={headerTextures.bumpMap}
          bumpScale={0.018}
          roughness={0.96}
          color="#cdbfaa"
        />
      </mesh>

      {/* The curved wall above the return doorway */}
      <mesh
        position={[
          0,
          ROOM.returnDoor.height + (H - ROOM.returnDoor.height) / 2,
          CZ,
        ]}
      >
        <cylinderGeometry
          args={[
            R,
            R,
            H - ROOM.returnDoor.height,
            32,
            1,
            true,
            ROTUNDA.returnDoor.angle - ROTUNDA.returnDoor.halfAngle,
            ROTUNDA.returnDoor.halfAngle * 2,
          ]}
        />
        <meshStandardMaterial
          map={returnHeaderTextures.map}
          bumpMap={returnHeaderTextures.bumpMap}
          bumpScale={0.018}
          roughness={0.96}
          side={THREE.BackSide}
          color="#cdbfaa"
        />
      </mesh>

      {/* Oak architrave around the return doorway, on the hall side */}
      {[
        ROTUNDA.returnDoor.angle - ROTUNDA.returnDoor.halfAngle,
        ROTUNDA.returnDoor.angle + ROTUNDA.returnDoor.halfAngle,
      ].map((a) => (
        <mesh
          key={`return-jamb-${a}`}
          position={[
            Math.sin(a) * (R - 0.07),
            ROOM.returnDoor.height / 2,
            CZ + Math.cos(a) * (R - 0.07),
          ]}
          rotation={[0, a, 0]}
        >
          <boxGeometry args={[0.11, ROOM.returnDoor.height, 0.1]} />
          <meshStandardMaterial color="#5a3d1e" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, ROOM.returnDoor.height + 0.055, CZ]}>
        <cylinderGeometry
          args={[
            R - 0.04,
            R - 0.04,
            0.11,
            32,
            1,
            true,
            ROTUNDA.returnDoor.angle - ROTUNDA.returnDoor.halfAngle - 0.006,
            ROTUNDA.returnDoor.halfAngle * 2 + 0.012,
          ]}
        />
        <meshStandardMaterial
          color="#5a3d1e"
          roughness={0.6}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Cornice and gilt line */}
      <mesh position={[0, H - 0.2, CZ]}>
        <cylinderGeometry args={[R - 0.12, R - 0.12, 0.34, 96, 1, true]} />
        <meshStandardMaterial
          color={CORNICE_COLOR}
          roughness={0.85}
          side={THREE.BackSide}
        />
      </mesh>
      <mesh position={[0, H - 0.39, CZ]}>
        <cylinderGeometry args={[R - 0.2, R - 0.2, 0.035, 96, 1, true]} />
        <meshStandardMaterial
          color={GILT_COLOR}
          metalness={0.7}
          roughness={0.38}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Oak skirting, following the curved wall and stopping at the gaps */}
      {WALL_SEGMENTS.map((segment) => (
        <mesh key={`skirt-${segment.thetaStart}`} position={[0, 0.1, CZ]}>
          <cylinderGeometry
            args={[
              R - 0.05,
              R - 0.05,
              0.2,
              96,
              1,
              true,
              segment.thetaStart,
              segment.thetaLength,
            ]}
          />
          <meshStandardMaterial
            color={SKIRTING_COLOR}
            roughness={0.66}
            side={THREE.BackSide}
          />
        </mesh>
      ))}

      {/* Radial screen between the entrance and the alcove */}
      <group position={[0, 0, CZ]} rotation={[0, partition.angle, 0]}>
        <mesh position={[0, partition.height / 2, partitionMid]}>
          <boxGeometry
            args={[partition.thickness, partition.height, partitionLength]}
          />
          <meshStandardMaterial
            map={partitionTextures.map}
            bumpMap={partitionTextures.bumpMap}
            bumpScale={0.016}
            roughness={0.95}
            color="#bdae97"
          />
        </mesh>

        {/* Oak dado and brass cap rail */}
        <mesh position={[0, 0.56, partitionMid]}>
          <boxGeometry
            args={[
              partition.thickness + 0.05,
              1.12,
              partitionLength + 0.02,
            ]}
          />
          <meshStandardMaterial color={SKIRTING_COLOR} roughness={0.7} />
        </mesh>
        <mesh position={[0, partition.height + 0.025, partitionMid]}>
          <boxGeometry
            args={[
              partition.thickness + 0.09,
              0.05,
              partitionLength + 0.05,
            ]}
          />
          <meshStandardMaterial
            color={GILT_COLOR}
            metalness={0.72}
            roughness={0.36}
          />
        </mesh>

        {/* Reeded stiles on the face turned toward the entrance */}
        {[-0.95, 0.95].map((offset) => (
          <mesh
            key={offset}
            position={[
              partition.thickness / 2 + 0.012,
              partition.height / 2 + 0.15,
              partitionMid + offset,
            ]}
          >
            <boxGeometry args={[0.03, partition.height - 0.5, 0.09]} />
            <meshStandardMaterial color="#8b744c" roughness={0.6} />
          </mesh>
        ))}
        <mesh
          position={[
            partition.thickness / 2 + 0.012,
            2.82,
            partitionMid,
          ]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.16, 0.16, 0.025, 28]} />
          <meshStandardMaterial
            color="#3a2c1a"
            metalness={0.45}
            roughness={0.52}
          />
        </mesh>
        <mesh
          position={[
            partition.thickness / 2 + 0.032,
            2.82,
            partitionMid,
          ]}
          rotation={[0, Math.PI / 2, 0]}
        >
          <torusGeometry args={[0.16, 0.025, 10, 32]} />
          <meshStandardMaterial
            color={GILT_COLOR}
            metalness={0.8}
            roughness={0.34}
          />
        </mesh>
      </group>
    </group>
  )
}
