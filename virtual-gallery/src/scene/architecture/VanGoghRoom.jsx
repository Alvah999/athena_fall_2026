import { Suspense, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useLoader } from '@react-three/fiber'
import { ROOM } from '../../config/gallery'
import { ROOM_ART, ROOM_ART_Y, roomArtPlacement } from '../../config/roomArt'
import { createContactShadowTexture, createPlaqueTexture } from '../materials/artwork'
import { createPlasterTextures } from '../materials/plaster'
import { createWoodFloorTexture } from '../materials/wood'

/** Room shell measurements, derived once from the shared gallery config. */
const W = ROOM.width
const HW = W / 2
const H = ROOM.height
const BACK = ROOM.backZ
const FRONT = ROOM.frontZ
const WALL_T = FRONT * 2
const DOOR = ROOM.door
const RETURN = ROOM.returnDoor

const COBALT = '#274a8c'
const COBALT_DARK = '#1b3564'
const CEILING = '#d8cbb2'
const OAK = '#7a5127'
const OAK_LIGHT = '#976a37'
const HONEY = '#d2a367'
const BRASS = '#b08a4c'

/** Clone a wrapping texture with its own repeat, for one painted surface. */
function cloneRepeat(texture, repeatX, repeatY) {
  const clone = texture.clone()
  clone.wrapS = THREE.RepeatWrapping
  clone.wrapT = THREE.RepeatWrapping
  clone.repeat.set(repeatX, repeatY)
  clone.needsUpdate = true
  return clone
}

/** One framed Van Gogh reproduction, hung flat against a room wall. */
function RoomArtwork({ art }) {
  const { position, rotationY } = roomArtPlacement(art)
  const texture = useLoader(THREE.TextureLoader, art.src)

  const labelWidth = Math.min(0.95, Math.max(0.62, art.displayHeight * 0.62))
  const labelHeight = labelWidth * (384 / 1024)
  const width = art.displayHeight * art.imageAspect
  const height = art.displayHeight

  const plaqueTexture = useMemo(
    () =>
      createPlaqueTexture({
        artist: art.artist,
        title: art.title,
        year: art.year,
        medium: art.medium,
        dimensions: art.dimensions,
      }),
    [art],
  )
  const shadowTexture = useMemo(createContactShadowTexture, [])
  const spotTarget = useMemo(() => new THREE.Object3D(), [])

  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 8
    texture.needsUpdate = true
  }, [texture])

  useEffect(
    () => () => {
      plaqueTexture.dispose()
      shadowTexture.dispose()
    },
    [plaqueTexture, shadowTexture],
  )

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={spotTarget} position={[0, 0.12, 0.25]} />

      {/* Soft shadow where the frame meets the plaster */}
      <mesh position={[0, 0, -0.052]}>
        <planeGeometry args={[width + 0.5, height + 0.5]} />
        <meshBasicMaterial
          map={shadowTexture}
          transparent
          opacity={0.85}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Gilt frame with a brighter inner slip */}
      <mesh>
        <boxGeometry args={[width + 0.16, height + 0.16, 0.09]} />
        <meshStandardMaterial color="#5c3d1d" roughness={0.45} metalness={0.32} />
      </mesh>
      <mesh position={[0, 0, 0.012]}>
        <boxGeometry args={[width + 0.055, height + 0.055, 0.082]} />
        <meshStandardMaterial color="#a07d43" roughness={0.35} metalness={0.5} />
      </mesh>

      {/* Canvas */}
      <mesh position={[0, 0, 0.056]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial
          map={texture}
          emissive="#ffffff"
          emissiveMap={texture}
          emissiveIntensity={0.16}
          roughness={0.86}
          metalness={0}
        />
      </mesh>

      {/* Museum label beneath the work */}
      <mesh
        position={[0, -height / 2 - 0.17 - labelHeight / 2, 0.06]}
      >
        <planeGeometry args={[labelWidth, labelHeight]} />
        <meshBasicMaterial map={plaqueTexture} toneMapped={false} />
      </mesh>

      {/* Brass picture light above the frame */}
      <mesh position={[0, height / 2 + 0.24, 0.28]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.024, 0.024, 0.58, 12]} />
        <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.3} />
      </mesh>
      <spotLight
        position={[0, height / 2 + 0.52, 0.8]}
        target={spotTarget}
        color="#ffddb0"
        intensity={48}
        distance={7}
        decay={2}
        angle={0.46}
        penumbra={0.7}
      />
    </group>
  )
}

/** An original wooden studio easel carrying a blank primed canvas. */
function Easel({ position, rotation }) {
  const leg = (
    x,
    z,
    tiltZ,
    tiltX,
  ) => (
    <mesh position={[x, 0.92, z]} rotation={[tiltX, 0, tiltZ]}>
      <cylinderGeometry args={[0.026, 0.034, 1.84, 10]} />
      <meshStandardMaterial color={OAK} roughness={0.62} metalness={0.04} />
    </mesh>
  )

  return (
    <group position={position} rotation={rotation}>
      {/* Three splayed legs */}
      {leg(-0.32, 0.06, 0.1, 0.04)}
      {leg(0.32, 0.06, -0.1, 0.04)}
      {leg(0, -0.34, 0, -0.3)}

      {/* Centre mast */}
      <mesh position={[0, 1.0, -0.08]} rotation={[0.04, 0, 0]}>
        <boxGeometry args={[0.075, 1.95, 0.06]} />
        <meshStandardMaterial color={OAK_LIGHT} roughness={0.58} />
      </mesh>

      {/* Lower canvas ledge and its two pegs */}
      <mesh position={[0, 0.66, 0.06]}>
        <boxGeometry args={[0.86, 0.055, 0.18]} />
        <meshStandardMaterial color={OAK} roughness={0.6} />
      </mesh>
      <mesh position={[-0.3, 0.705, 0.1]}>
        <boxGeometry args={[0.035, 0.06, 0.035]} />
        <meshStandardMaterial color={BRASS} metalness={0.8} roughness={0.35} />
      </mesh>
      <mesh position={[0.3, 0.705, 0.1]}>
        <boxGeometry args={[0.035, 0.06, 0.035]} />
        <meshStandardMaterial color={BRASS} metalness={0.8} roughness={0.35} />
      </mesh>

      {/* Primed canvas board, turned a little off the wall */}
      <group position={[0, 1.24, 0.05]} rotation={[-0.06, 0, 0]}>
        <mesh position={[0, 0, -0.02]}>
          <boxGeometry args={[0.8, 1.0, 0.045]} />
          <meshStandardMaterial color="#cfc4a9" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0, 0.004]}>
          <planeGeometry args={[0.76, 0.96]} />
          <meshStandardMaterial color="#e9dfc8" roughness={0.92} />
        </mesh>
        {/* Stretcher lip */}
        <mesh position={[0, 0.5, -0.018]}>
          <boxGeometry args={[0.8, 0.03, 0.03]} />
          <meshStandardMaterial color={OAK_LIGHT} roughness={0.6} />
        </mesh>
      </group>

      {/* Top clamp */}
      <mesh position={[0, 1.77, 0.06]}>
        <boxGeometry args={[0.3, 0.07, 0.1]} />
        <meshStandardMaterial color={OAK} roughness={0.6} />
      </mesh>
    </group>
  )
}

/**
 * The opening Van Gogh room.
 *
 * A cobalt-plastered studio with honey floorboards, five framed Van Gogh
 * reproductions, an original easel and two ways out: the main double doorway
 * at the centre of the front wall and the smaller return door on its east side,
 * which leads back from the rotunda. The room is a display space, not a
 * catalogue: its works carry title, medium, dimensions and collection, and no
 * sale price.
 */
export default function VanGoghRoom({ onFloorClick }) {
  const plaster = useMemo(() => createPlasterTextures(7311), [])
  const surfaces = useMemo(() => {
    const make = (width, height) => ({
      map: cloneRepeat(plaster.map, width / 3.2, height / 3.2),
      bumpMap: cloneRepeat(plaster.bumpMap, width / 3.2, height / 3.2),
    })
    return {
      back: make(W, H),
      left: make(BACK, H),
      right: make(BACK, H),
      ceiling: make(W, BACK),
      pierLeft: make(3.7, H),
      headerMain: make(DOOR.width, H - DOOR.height),
      betweenDoors: make(1.05, H),
      headerReturn: make(RETURN.width, H - RETURN.height),
      pierRight: make(1.15, H),
      connector: make(1.8, RETURN.height),
    }
  }, [plaster])

  const floorMaterial = useMemo(() => {
    const texture = createWoodFloorTexture()
    texture.repeat.set(8, 28)
    texture.needsUpdate = true
    return { texture }
  }, [])

  useEffect(
    () => () => {
      floorMaterial.texture.dispose()
      Object.values(surfaces).forEach((surface) => {
        surface.map.dispose()
        surface.bumpMap.dispose()
      })
      plaster.map.dispose()
      plaster.bumpMap.dispose()
    },
    [floorMaterial, plaster, surfaces],
  )

  return (
    <group>
      {/* Honey floorboards */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, BACK / 2]}
        receiveShadow
        onClick={(event) => {
          event.stopPropagation()
          onFloorClick?.(event.point.x, event.point.z)
        }}
      >
        <planeGeometry args={[W, BACK]} />
        <meshStandardMaterial
          map={floorMaterial.texture}
          color={HONEY}
          roughness={0.55}
          metalness={0.03}
        />
      </mesh>

      {/* Pale plaster ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, H, BACK / 2]}>
        <planeGeometry args={[W, BACK]} />
        <meshStandardMaterial
          map={surfaces.ceiling.map}
          bumpMap={surfaces.ceiling.bumpMap}
          bumpScale={0.02}
          color={CEILING}
          roughness={0.96}
        />
      </mesh>

      {/* Cobalt side and back walls */}
      <mesh position={[-HW, H / 2, BACK / 2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[BACK, H]} />
        <meshStandardMaterial
          map={surfaces.left.map}
          bumpMap={surfaces.left.bumpMap}
          bumpScale={0.025}
          color={COBALT}
          roughness={0.94}
        />
      </mesh>
      <mesh position={[HW, H / 2, BACK / 2]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[BACK, H]} />
        <meshStandardMaterial
          map={surfaces.right.map}
          bumpMap={surfaces.right.bumpMap}
          bumpScale={0.025}
          color={COBALT}
          roughness={0.94}
        />
      </mesh>
      <mesh position={[0, H / 2, BACK]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[W, H]} />
        <meshStandardMaterial
          map={surfaces.back.map}
          bumpMap={surfaces.back.bumpMap}
          bumpScale={0.025}
          color={COBALT}
          roughness={0.94}
        />
      </mesh>

      {/* Front wall, built as slabs around both doorways */}
      <mesh position={[-3.35, H / 2, 0]}>
        <boxGeometry args={[3.7, H, WALL_T]} />
        <meshStandardMaterial
          map={surfaces.pierLeft.map}
          bumpMap={surfaces.pierLeft.bumpMap}
          bumpScale={0.025}
          color={COBALT}
          roughness={0.94}
        />
      </mesh>
      <mesh position={[2.025, H / 2, 0]}>
        <boxGeometry args={[1.05, H, WALL_T]} />
        <meshStandardMaterial
          map={surfaces.betweenDoors.map}
          bumpMap={surfaces.betweenDoors.bumpMap}
          bumpScale={0.025}
          color={COBALT}
          roughness={0.94}
        />
      </mesh>
      <mesh position={[4.625, H / 2, 0]}>
        <boxGeometry args={[1.15, H, WALL_T]} />
        <meshStandardMaterial
          map={surfaces.pierRight.map}
          bumpMap={surfaces.pierRight.bumpMap}
          bumpScale={0.025}
          color={COBALT}
          roughness={0.94}
        />
      </mesh>
      <mesh position={[0, DOOR.height + (H - DOOR.height) / 2, 0]}>
        <boxGeometry args={[DOOR.width, H - DOOR.height, WALL_T]} />
        <meshStandardMaterial
          map={surfaces.headerMain.map}
          bumpMap={surfaces.headerMain.bumpMap}
          bumpScale={0.025}
          color={COBALT}
          roughness={0.94}
        />
      </mesh>
      <mesh position={[RETURN.x, RETURN.height + (H - RETURN.height) / 2, 0]}>
        <boxGeometry args={[RETURN.width, H - RETURN.height, WALL_T]} />
        <meshStandardMaterial
          map={surfaces.headerReturn.map}
          bumpMap={surfaces.headerReturn.bumpMap}
          bumpScale={0.025}
          color={COBALT}
          roughness={0.94}
        />
      </mesh>

      {/* Oak skirting on the side and back walls */}
      {[
        { args: [0.035, 0.2, BACK - 0.04], position: [-HW + 0.018, 0.1, BACK / 2] },
        { args: [0.035, 0.2, BACK - 0.04], position: [HW - 0.018, 0.1, BACK / 2] },
        { args: [W - 0.04, 0.2, 0.035], position: [0, 0.1, BACK - 0.018] },
      ].map((piece) => (
        <mesh key={piece.position.join()} position={piece.position}>
          <boxGeometry args={piece.args} />
          <meshStandardMaterial color={OAK} roughness={0.65} />
        </mesh>
      ))}

      {/* Skirting on the front piers */}
      <mesh position={[-3.35, 0.1, FRONT + 0.018]}>
        <boxGeometry args={[3.7 - 0.06, 0.2, 0.035]} />
        <meshStandardMaterial color={OAK} roughness={0.65} />
      </mesh>
      <mesh position={[2.025, 0.1, FRONT + 0.018]}>
        <boxGeometry args={[1.05 - 0.06, 0.2, 0.035]} />
        <meshStandardMaterial color={OAK} roughness={0.65} />
      </mesh>
      <mesh position={[4.625, 0.1, FRONT + 0.018]}>
        <boxGeometry args={[1.15 - 0.06, 0.2, 0.035]} />
        <meshStandardMaterial color={OAK} roughness={0.65} />
      </mesh>

      {/* Oak architrave around both doorways */}
      {[
        [-DOOR.width / 2 - 0.06, DOOR.height / 2, 0.09, DOOR.height + 0.12],
        [DOOR.width / 2 + 0.06, DOOR.height / 2, 0.09, DOOR.height + 0.12],
      ].map(([x, y, w, h]) => (
        <mesh key={`main-${x}`} position={[x, y, FRONT + 0.02]}>
          <boxGeometry args={[w, h, 0.045]} />
          <meshStandardMaterial color={OAK_LIGHT} roughness={0.58} />
        </mesh>
      ))}
      <mesh position={[0, DOOR.height + 0.06, FRONT + 0.02]}>
        <boxGeometry args={[DOOR.width + 0.24, 0.12, 0.045]} />
        <meshStandardMaterial color={OAK_LIGHT} roughness={0.58} />
      </mesh>
      {[
        [RETURN.x - RETURN.width / 2 - 0.05, RETURN.height / 2, 0.08, RETURN.height + 0.1],
        [RETURN.x + RETURN.width / 2 + 0.05, RETURN.height / 2, 0.08, RETURN.height + 0.1],
      ].map(([x, y, w, h]) => (
        <mesh key={`return-${x}`} position={[x, y, FRONT + 0.02]}>
          <boxGeometry args={[w, h, 0.045]} />
          <meshStandardMaterial color={OAK_LIGHT} roughness={0.58} />
        </mesh>
      ))}
      <mesh position={[RETURN.x, RETURN.height + 0.05, FRONT + 0.02]}>
        <boxGeometry args={[RETURN.width + 0.2, 0.1, 0.045]} />
        <meshStandardMaterial color={OAK_LIGHT} roughness={0.58} />
      </mesh>

      {/* Short stone-lined throat between the return door and the rotunda */}
      <mesh position={[RETURN.x, 0.012, -0.18]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[RETURN.width + 0.2, 0.42]} />
        <meshStandardMaterial color="#6a6257" roughness={0.9} />
      </mesh>
      <mesh position={[RETURN.x - RETURN.width / 2 - 0.04, RETURN.height / 2, -0.18]}>
        <boxGeometry args={[0.06, RETURN.height, 0.42]} />
        <meshStandardMaterial
          map={surfaces.connector.map}
          bumpMap={surfaces.connector.bumpMap}
          bumpScale={0.02}
          color={COBALT_DARK}
          roughness={0.95}
        />
      </mesh>
      <mesh position={[RETURN.x + RETURN.width / 2 + 0.04, RETURN.height / 2, -0.18]}>
        <boxGeometry args={[0.06, RETURN.height, 0.42]} />
        <meshStandardMaterial
          map={surfaces.connector.map}
          bumpMap={surfaces.connector.bumpMap}
          bumpScale={0.02}
          color={COBALT_DARK}
          roughness={0.95}
        />
      </mesh>
      <mesh position={[RETURN.x, RETURN.height - 0.03, -0.18]}>
        <boxGeometry args={[RETURN.width + 0.2, 0.07, 0.42]} />
        <meshStandardMaterial color={COBALT_DARK} roughness={0.95} />
      </mesh>

      {/* The studio easel, set left of the approach and angled toward it */}
      <Easel position={[-2.45, 0, 5.15]} rotation={[0, 1.62, 0]} />

      {/* Five framed Van Gogh reproductions */}
      <Suspense fallback={null}>
        {ROOM_ART.map((art) => (
          <RoomArtwork key={art.id} art={art} />
        ))}
      </Suspense>

      {/* Warm room light at the centre, and a soft fill near the back wall */}
      <pointLight
        position={[0, 3.55, 5.9]}
        color="#ffd6a1"
        intensity={38}
        distance={17}
        decay={2}
      />
      <pointLight
        position={[0, 2.6, 10.6]}
        color="#ffc98b"
        intensity={12}
        distance={9}
        decay={2}
      />
    </group>
  )
}
