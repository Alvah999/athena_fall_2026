import { Suspense } from 'react'
import { PointerLockControls } from '@react-three/drei'
import VanGoghRoom from './architecture/VanGoghRoom'
import Rotunda from './architecture/Rotunda'
import Alcove from './architecture/Alcove'
import Sconces from './architecture/Sconces'
import Doors from './architecture/Doors'
import GalleryLighting from './lighting/GalleryLighting'
import { Paintings } from './art/Painting'
import PlayerRig from './PlayerRig'
import ScrollDirector from './ScrollDirector'
import CenterTargeting from './CenterTargeting'
import SoundDirector from './SoundDirector'

export default function GalleryScene({
  mode,
  locked,
  hoveredId,
  activeId,
  onHover,
  onSelect,
  onFloorClick,
  reducedMotion,
  controlsRef,
  doorStateRef,
  scrollStateRef,
  glanceRef,
  dragRef,
  walkRef,
}) {
  return (
    <>
      <color attach="background" args={['#14100d']} />
      <fog attach="fog" args={['#191410', 24, 88]} />

      <GalleryLighting />

      <VanGoghRoom onFloorClick={onFloorClick} />
      <Rotunda onFloorClick={onFloorClick} />
      <Alcove reducedMotion={reducedMotion} onFloorClick={onFloorClick} />
      <Sconces reducedMotion={reducedMotion} />
      <Doors doorStateRef={doorStateRef} />

      <Suspense fallback={null}>
        <Paintings
          interactive={mode === 'scroll'}
          activeId={hoveredId ?? activeId}
          onHover={onHover}
          onSelect={onSelect}
        />
      </Suspense>

      <PointerLockControls ref={controlsRef} selector="#gallery-lock-guard" />
      <PlayerRig active={mode === 'manual'} doorStateRef={doorStateRef} />

      <ScrollDirector
        active={mode === 'scroll'}
        scrollStateRef={scrollStateRef}
        glanceRef={glanceRef}
        dragRef={dragRef}
        walkRef={walkRef}
        doorStateRef={doorStateRef}
        reducedMotion={reducedMotion}
      />

      <CenterTargeting
        active={mode === 'manual' && locked}
        onHover={onHover}
      />

      <SoundDirector />
    </>
  )
}
