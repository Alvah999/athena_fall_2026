import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useLoader } from '@react-three/fiber'
import { ROTUNDA } from '../../config/gallery'
import { PAINTING_Y, PAINTINGS } from '../../config/paintings'
import {
  createContactShadowTexture,
  createPlaqueTexture,
} from '../materials/artwork'

const FRAME_COLOR = '#4b3a25'
const FRAME_EMISSIVE = '#c9964f'
const BRASS = '#a4834b'

const LABEL_WIDTH = 1.02
const LABEL_HEIGHT = LABEL_WIDTH * (384 / 1024)

const CZ = ROTUNDA.centerZ

/**
 * One framed reproduction on the round wall. The group sits on the polar
 * angle of the work and turns its local +Z toward the middle of the hall, so
 * the canvas faces the walking line and the alcove work faces the approach.
 *
 * In scroll mode the frame and plaque are clickable; in walking mode the
 * crosshair targets them instead, so the pointer handlers stay off.
 */
function Painting({ painting, interactive, activeId, onHover, onSelect }) {
  const radius = painting.alcove
    ? ROTUNDA.alcove.paintingRadius
    : ROTUNDA.paintingRadius

  // The catalogue stores the true canvas aspect; display size follows it.
  const width = painting.displayHeight * painting.imageAspect
  const height = painting.displayHeight

  const texture = useLoader(THREE.TextureLoader, painting.image)

  useMemo(() => {
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 8
    texture.needsUpdate = true
  }, [texture])

  const plaqueTexture = useMemo(
    () =>
      createPlaqueTexture({
        artist: painting.artist,
        title: painting.title,
        year: painting.year,
        medium: painting.medium,
        dimensions: painting.dimensions,
        wide: painting.alcove,
      }),
    [painting],
  )
  const shadowTexture = useMemo(() => createContactShadowTexture(), [])

  useEffect(() => () => plaqueTexture.dispose(), [plaqueTexture])
  useEffect(() => () => shadowTexture.dispose(), [shadowTexture])

  const frameRef = useRef(null)
  const glowRef = useRef(null)
  const spotTarget = useMemo(() => new THREE.Object3D(), [])

  const highlighted = activeId === painting.id

  useFrame((_, delta) => {
    const glow = glowRef.current
    if (!glow) return

    const target = highlighted ? 0.55 : 0
    const step = Math.min(1, delta * 9)
    glow.material.opacity += (target - glow.material.opacity) * step

    const frame = frameRef.current
    if (frame) {
      frame.material.emissiveIntensity =
        0.02 + (glow.material.opacity / 0.55) * 0.4
    }
  })

  const handlers = interactive
    ? {
        onPointerOver: (event) => {
          event.stopPropagation()
          onHover?.(painting.id)
        },
        onPointerOut: (event) => {
          event.stopPropagation()
          onHover?.(null)
        },
        onClick: (event) => {
          event.stopPropagation()
          const native = event.nativeEvent
          // The catalogue panel grows from the exact spot the visitor clicked.
          onSelect?.(
            painting.id,
            native ? { x: native.clientX, y: native.clientY } : null,
          )
        },
      }
    : {}

  const shared = { ...handlers, userData: { paintingId: painting.id } }

  const angle = painting.angle
  const position = [
    Math.sin(angle) * radius,
    PAINTING_Y,
    CZ + Math.cos(angle) * radius,
  ]

  const labelWidth = painting.alcove ? LABEL_WIDTH * 1.1 : LABEL_WIDTH
  const labelHeight = painting.alcove
    ? LABEL_WIDTH * (720 / 1024)
    : LABEL_HEIGHT

  return (
    <group position={position} rotation={[0, angle + Math.PI, 0]}>
      {/* Picture-light target, a little proud of the canvas */}
      <primitive object={spotTarget} position={[0, 0.12, 0.25]} />

      {/* Soft halo, visible around the frame while hovered or newly opened */}
      <mesh ref={glowRef} position={[0, 0, -0.08]} {...shared}>
        <planeGeometry args={[width + 0.38, height + 0.38]} />
        <meshBasicMaterial
          color="#ffd88f"
          transparent
          opacity={0}
          toneMapped={false}
          depthWrite={false}
        />
      </mesh>

      {/* Soft contact shadow, so the frame sits into the plaster */}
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

      {/* Frame */}
      <mesh ref={frameRef} {...shared}>
        <boxGeometry args={[width + 0.18, height + 0.18, 0.1]} />
        <meshStandardMaterial
          color={FRAME_COLOR}
          roughness={0.44}
          metalness={0.34}
          emissive={FRAME_EMISSIVE}
          emissiveIntensity={0.02}
        />
      </mesh>

      {/* Canvas */}
      <mesh position={[0, 0, 0.052]} {...shared}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial
          map={texture}
          emissive="#ffffff"
          emissiveMap={texture}
          emissiveIntensity={0.2}
          roughness={0.86}
          metalness={0}
        />
      </mesh>

      {/* Museum label beneath the work */}
      <mesh
        position={[0, -height / 2 - 0.16 - labelHeight / 2, 0.06]}
        {...shared}
      >
        <planeGeometry args={[labelWidth, labelHeight]} />
        <meshBasicMaterial map={plaqueTexture} toneMapped={false} />
      </mesh>

      {/* Brass picture light above the frame */}
      <mesh
        position={[0, height / 2 + 0.22, 0.26]}
        rotation={[0, 0, Math.PI / 2]}
      >
        <cylinderGeometry args={[0.026, 0.026, 0.62, 12]} />
        <meshStandardMaterial
          color={BRASS}
          metalness={0.9}
          roughness={0.3}
        />
      </mesh>

      {/* Picture light */}
      {painting.alcove ? (
        <>
          <spotLight
            position={[0, height / 2 + 0.55, 0.85]}
            target={spotTarget}
            color="#ffe2b8"
            intensity={115}
            distance={9}
            decay={2}
            angle={0.42}
            penumbra={0.62}
          />
          <spotLight
            position={[0, -height / 2 + 0.3, 1.35]}
            target={spotTarget}
            color="#ffd19c"
            intensity={22}
            distance={8}
            decay={2}
            angle={0.6}
            penumbra={0.9}
          />
        </>
      ) : (
        <spotLight
          position={[0, height / 2 + 0.5, 0.78]}
          target={spotTarget}
          color="#ffddb0"
          intensity={68}
          distance={8}
          decay={2}
          angle={0.46}
          penumbra={0.7}
        />
      )}
    </group>
  )
}

/**
 * All six works, grouped so a single raycast can target the exhibition.
 * `activeId` drives the hover glow; selection is reported to the overlay.
 */
export function Paintings({ interactive = false, activeId = null, onHover, onSelect }) {
  return (
    <group name="artworks">
      {PAINTINGS.map((painting) => (
        <Painting
          key={painting.id}
          painting={painting}
          interactive={interactive}
          activeId={activeId}
          onHover={onHover}
          onSelect={onSelect}
        />
      ))}
    </group>
  )
}
