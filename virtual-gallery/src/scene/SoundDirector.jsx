import { useFrame, useThree } from '@react-three/fiber'
import { galleryAudio } from '../audio/galleryAudio'

/**
 * Feeds the live camera position to the audio engine so the room tone
 * crossfades between the vestibule, the round hall and the final alcove.
 */
export default function SoundDirector() {
  const camera = useThree((state) => state.camera)

  useFrame(() => {
    galleryAudio.updateZone(camera.position)
  })

  return null
}
