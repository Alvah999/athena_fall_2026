import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { INSPECT } from '../config/gallery'

const CENTER = new THREE.Vector2(0, 0)

/**
 * Casts a ray through the exact centre of the screen and reports which
 * painting it hits, if any. Only runs during pointer-locked free exploration.
 */
export default function CenterTargeting({ active, onHover }) {
  const camera = useThree((state) => state.camera)
  const scene = useThree((state) => state.scene)
  const raycaster = useMemo(() => new THREE.Raycaster(), [])
  const lastId = useRef(null)

  useFrame(() => {
    if (!active) {
      if (lastId.current !== null) {
        lastId.current = null
        onHover(null)
      }
      return
    }

    const artworks = scene.getObjectByName('artworks')
    let id = null

    if (artworks) {
      camera.updateMatrixWorld()
      raycaster.setFromCamera(CENTER, camera)
      raycaster.far = INSPECT.reach
      const hit = raycaster.intersectObject(artworks, true)[0]
      id = hit?.object.userData.paintingId ?? null
    }

    if (id !== lastId.current) {
      lastId.current = id
      onHover(id)
    }
  })

  return null
}
