import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { ENTRANCE, ROOM } from '../../config/gallery'
import { createGroundSpillTexture } from '../materials/glow'

const OAK = '#6f4a26'
const OAK_PANEL = '#5b3b1d'
const OAK_LIGHT = '#8a5e32'
const IRON = '#2b241e'
const BRASS = '#b8914f'

const RETURN = ROOM.returnDoor
const HALF_DEPTH = 0.035

/**
 * One panelled oak door leaf, hinged at the jamb.
 *
 * The leaf hangs inside a hinge group placed at the opening edge, so rotating
 * that group swings the door about its real hinge line. Panels, stiles and
 * rails are separate raised boxes, which gives the door visible depth from
 * either side; the iron straps and brass ring are layered over them.
 */
function DoorLeaf({
  hingeX,
  direction,
  width,
  height,
  hingeRef,
  strapYs,
  handleY,
}) {
  const localStrapYs = strapYs.map((y) => y - height / 2)
  const halfWidth = width / 2
  const stileX = halfWidth - 0.065
  const panelWidth = width - 0.26

  const upperPanelHeight = height * 0.46
  const lowerPanelHeight = height * 0.4
  const upperPanelY = height * 0.21
  const lowerPanelY = -height * 0.24

  return (
    <group ref={hingeRef} position={[hingeX, 0, ROOM.frontZ]}>
      <group position={[direction * halfWidth, height / 2, 0]}>
        {/* Solid leaf */}
        <mesh>
          <boxGeometry args={[width, height, HALF_DEPTH * 2]} />
          <meshStandardMaterial color={OAK} roughness={0.6} metalness={0.02} />
        </mesh>

        {[1, -1].map((face) => (
          <group key={face}>
            {/* Recessed panels */}
            <mesh position={[0, upperPanelY, face * (HALF_DEPTH + 0.002)]}>
              <boxGeometry args={[panelWidth, upperPanelHeight, 0.008]} />
              <meshStandardMaterial color={OAK_PANEL} roughness={0.68} />
            </mesh>
            <mesh position={[0, lowerPanelY, face * (HALF_DEPTH + 0.002)]}>
              <boxGeometry args={[panelWidth, lowerPanelHeight, 0.008]} />
              <meshStandardMaterial color={OAK_PANEL} roughness={0.68} />
            </mesh>

            {/* Raised stiles and rails framing the panels */}
            {[-stileX, stileX].map((x) => (
              <mesh key={`stile-${x}`} position={[x, 0, face * (HALF_DEPTH + 0.012)]}>
                <boxGeometry args={[0.13, height - 0.12, 0.024]} />
                <meshStandardMaterial color={OAK_LIGHT} roughness={0.55} />
              </mesh>
            ))}
            {[height / 2 - 0.09, height * 0.012, -height / 2 + 0.1].map(
              (y) => (
                <mesh key={`rail-${y}`} position={[0, y, face * (HALF_DEPTH + 0.012)]}>
                  <boxGeometry args={[panelWidth + 0.02, 0.15, 0.024]} />
                  <meshStandardMaterial color={OAK_LIGHT} roughness={0.55} />
                </mesh>
              ),
            )}

            {/* Iron strap hinges with rivets */}
            {localStrapYs.map((y) => (
              <group key={`strap-${face}-${y}`}>
                <mesh
                  position={[
                    -direction * (halfWidth - 0.28),
                    y,
                    face * (HALF_DEPTH + 0.026),
                  ]}
                >
                  <boxGeometry args={[0.54, 0.065, 0.022]} />
                  <meshStandardMaterial
                    color={IRON}
                    metalness={0.7}
                    roughness={0.48}
                  />
                </mesh>
                {[0.06, 0.15, 0.24, 0.33, 0.42].map((offset) => (
                  <mesh
                    key={offset}
                    position={[
                      -direction * (halfWidth - 0.04 - offset),
                      y,
                      face * (HALF_DEPTH + 0.04),
                    ]}
                  >
                    <sphereGeometry args={[0.013, 10, 8]} />
                    <meshStandardMaterial
                      color={IRON}
                      metalness={0.8}
                      roughness={0.42}
                    />
                  </mesh>
                ))}
              </group>
            ))}

            {/* Brass ring pull near the free edge */}
            <mesh
              position={[
                direction * (halfWidth - 0.17),
                handleY - height / 2,
                face * (HALF_DEPTH + 0.03),
              ]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <cylinderGeometry args={[0.045, 0.045, 0.03, 16]} />
              <meshStandardMaterial
                color={BRASS}
                metalness={0.92}
                roughness={0.28}
              />
            </mesh>
            <mesh
              position={[
                direction * (halfWidth - 0.17),
                handleY - height / 2,
                face * (HALF_DEPTH + 0.062),
              ]}
            >
              <torusGeometry args={[0.065, 0.013, 10, 24]} />
              <meshStandardMaterial
                color={BRASS}
                metalness={0.92}
                roughness={0.28}
              />
            </mesh>
          </group>
        ))}

        {/* Hinge barrels on the hinge edge */}
        {localStrapYs.map((y) => (
          <mesh key={`barrel-${y}`} position={[-direction * halfWidth, y, 0]}>
            <cylinderGeometry args={[0.034, 0.034, 0.32, 12]} />
            <meshStandardMaterial color={IRON} metalness={0.8} roughness={0.42} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/**
 * The oak doors of the opening room.
 *
 * `doorStateRef` carries `{ main, return }`, each 0 (closed) to 1 (open). The
 * double main doors swing into the rotunda; the single return door on the east
 * side swings back into the room. Warm light behind each opening widens with
 * the swing, and a soft pool of it falls across the threshold boards.
 */
export default function Doors({ doorStateRef }) {
  const leftRef = useRef(null)
  const rightRef = useRef(null)
  const returnRef = useRef(null)
  const spillLightRef = useRef(null)
  const groundGlowRef = useRef(null)
  const insideStripRef = useRef(null)
  const returnSpillRef = useRef(null)
  const returnGlowRef = useRef(null)

  const spillTexture = useMemo(() => createGroundSpillTexture(), [])

  useEffect(() => () => spillTexture.dispose(), [spillTexture])

  useFrame(() => {
    const state = doorStateRef?.current ?? {}
    const main = state.main ?? 0
    const back = state.return ?? 0

    const angle = ENTRANCE.doorOpenAngle * main
    if (leftRef.current) leftRef.current.rotation.y = angle
    if (rightRef.current) rightRef.current.rotation.y = -angle
    if (returnRef.current) returnRef.current.rotation.y = ENTRANCE.doorOpenAngle * back

    if (spillLightRef.current) {
      spillLightRef.current.intensity = main * main * 26
    }
    if (groundGlowRef.current) {
      groundGlowRef.current.material.opacity = main * 0.55
    }

    const strip = insideStripRef.current
    if (strip) {
      const length = 2 + main * 5.2
      strip.scale.x = Math.max(0.02, main)
      strip.scale.y = length
      strip.position.z = -length / 2 - 0.02
      strip.material.opacity = main * 0.72
    }

    if (returnSpillRef.current) {
      returnSpillRef.current.intensity = back * back * 16
    }
    if (returnGlowRef.current) {
      returnGlowRef.current.material.opacity = back * 0.42
    }
  })

  return (
    <group>
      <DoorLeaf
        hingeX={-ENTRANCE.width / 2}
        direction={1}
        width={ENTRANCE.doorLeafWidth}
        height={ENTRANCE.doorLeafHeight}
        hingeRef={leftRef}
        strapYs={[0.9, 2.36]}
        handleY={1.14}
      />
      <DoorLeaf
        hingeX={ENTRANCE.width / 2}
        direction={-1}
        width={ENTRANCE.doorLeafWidth}
        height={ENTRANCE.doorLeafHeight}
        hingeRef={rightRef}
        strapYs={[0.9, 2.36]}
        handleY={1.14}
      />

      {/* Single door on the east side, leading back from the rotunda */}
      <DoorLeaf
        hingeX={RETURN.x + RETURN.width / 2}
        direction={-1}
        width={RETURN.width - 0.03}
        height={RETURN.height - 0.04}
        hingeRef={returnRef}
        strapYs={[0.78, 2.04]}
        handleY={1.08}
      />

      {/* Threshold plates */}
      <mesh position={[0, 0.012, 0]}>
        <boxGeometry args={[ENTRANCE.width, 0.024, ROOM.frontZ * 2]} />
        <meshStandardMaterial color="#8a7a5e" metalness={0.4} roughness={0.48} />
      </mesh>
      <mesh position={[RETURN.x, 0.012, 0]}>
        <boxGeometry args={[RETURN.width, 0.024, ROOM.frontZ * 2]} />
        <meshStandardMaterial color="#8a7a5e" metalness={0.4} roughness={0.48} />
      </mesh>

      {/* Gallery light reaching the threshold from inside */}
      <pointLight
        ref={spillLightRef}
        position={[0, 1.35, -0.35]}
        color="#ffdcae"
        intensity={0}
        distance={7}
        decay={2}
      />

      {/* Additive pool of light on the floor of the opening room */}
      <mesh
        ref={groundGlowRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.004, 3.2]}
      >
        <planeGeometry args={[4, 3]} />
        <meshBasicMaterial
          map={spillTexture}
          transparent
          opacity={0}
          toneMapped={false}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Warm strip widening across the hall floor beyond the threshold */}
      <mesh
        ref={insideStripRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.006, -1.02]}
      >
        <planeGeometry args={[ENTRANCE.width, 1]} />
        <meshBasicMaterial
          map={spillTexture}
          color="#ffd9a6"
          transparent
          opacity={0}
          toneMapped={false}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* The return doorway's own small spill */}
      <pointLight
        ref={returnSpillRef}
        position={[RETURN.x, 1.2, -0.3]}
        color="#ffd6a3"
        intensity={0}
        distance={6}
        decay={2}
      />
      <mesh
        ref={returnGlowRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[RETURN.x, 0.005, 2.1]}
      >
        <planeGeometry args={[2.0, 1.7]} />
        <meshBasicMaterial
          map={spillTexture}
          color="#ffd9a6"
          transparent
          opacity={0}
          toneMapped={false}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  )
}
