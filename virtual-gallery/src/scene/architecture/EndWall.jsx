import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { GALLERY } from '../../config/gallery'
import { createWallGlowTexture } from '../materials/glow'

const WALL_GLOW_Z = GALLERY.farZ + 0.015

/**
 * The far end of the hall, kept deliberately plain: a soft wash on the wall
 * and enough clear floor in front of Salvator Mundi to stand and inspect it.
 * The painting's own dedicated spotlights live with the artwork.
 */
export default function EndWall() {
  const glowTexture = useMemo(() => createWallGlowTexture(), [])

  useEffect(() => () => glowTexture.dispose(), [glowTexture])

  return (
    <group>
      {/* Broad, faint halo behind the final work */}
      <mesh position={[0, 2.0, WALL_GLOW_Z]}>
        <planeGeometry args={[8.4, 3.2]} />
        <meshBasicMaterial
          map={glowTexture}
          transparent
          opacity={0.28}
          toneMapped={false}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Ambient warmth along the end wall and its corners */}
      <pointLight
        position={[0, 3.2, GALLERY.farZ + 1.4]}
        color="#ffe3b8"
        intensity={12}
        distance={10}
        decay={2}
      />
      {[-4.9, 4.9].map((x) => (
        <pointLight
          key={x}
          position={[x, 2.6, GALLERY.farZ + 1.6]}
          color="#ffd9a6"
          intensity={5}
          distance={7}
          decay={2}
        />
      ))}
    </group>
  )
}
