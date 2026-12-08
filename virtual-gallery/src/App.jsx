import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { KeyboardControls } from '@react-three/drei'
import gsap from 'gsap'
import { Matrix4, Quaternion, Vector3 } from 'three'
import GalleryScene from './scene/GalleryScene'
import Scrollbar from './ui/Scrollbar'
import BrushTransition from './ui/BrushTransition'
import WebGLFallback from './ui/WebGLFallback'
import { KEYBOARD_MAP } from './config/keyboard'
import { CAMERA, INSPECT, ROTUNDA, SCROLL } from './config/gallery'
import { PAINTINGS, PAINTING_Y } from './config/paintings'
import { galleryAudio } from './audio/galleryAudio'
import { usePointerLockState } from './hooks/usePointerLockState'
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion'
import { isWebGLAvailable } from './utils/webgl'
import { clamp } from './utils/random'
import {
  LANDING,
  nearestStopCopy,
  nextStopAhead,
  progressFromPosition,
  smoothstep,
  wrapProgress,
} from './utils/route'
import { DOORS_OPEN, isPathWalkable, isWalkable } from './scene/walkable'
import './App.css'

const LOCK_ERROR =
  'Хулганыг түгжих боломжгүй байна. Хэсэг хүлээгээд дахин дарна уу.'

const LOCK_TIMEOUT_MS = 1600

/** First-visit gate: the title card is shown once per browser. */
const VISITED_KEY = 'gallery-visited'

function readVisited() {
  try {
    return window.localStorage.getItem(VISITED_KEY) === '1'
  } catch {
    return false
  }
}

function markVisited() {
  try {
    window.localStorage.setItem(VISITED_KEY, '1')
  } catch {
    /* private mode — the visit simply starts at the title card again */
  }
}

/**
 * When a catalogue panel opens, the painting is framed in the free space:
 * the view turns so the work sits this fraction of a half-viewport away from
 * centre. In scroll mode the panel itself is anchored at the cursor.
 */
const FOCUS_PAN = 0.33

const MUSIC_SOURCE =
  'https://commons.wikimedia.org/wiki/File:Gymnopedie_No._1_(ISRC_USUAN1100787).mp3'
const MUSIC_LICENSE = 'https://creativecommons.org/licenses/by/3.0/'

/** Radians of look per pixel of drag. */
const DRAG_GAIN = 0.0042
/** Movement below this is a click, not a drag. */
const DRAG_THRESHOLD = 4
/** Quiet period after manual scrolling before the automatic tour may begin. */
const AUTO_ENGAGE_DELAY_MS = 1200

const UP = new Vector3(0, 1, 0)
const scratchEye = new Vector3()
const scratchTarget = new Vector3()
const scratchRight = new Vector3()
const scratchMatrix = new Matrix4()

/**
 * Camera pose that frames one painting square-on, from inside the hall. Side
 * works are approached along their radius; Salvator Mundi is approached from
 * the mouth of its alcove. The look target is then panned so the work clears
 * the catalogue panel.
 */
function focusPoseFor(painting, aspect) {
  const vFov = (CAMERA.fov * Math.PI) / 180
  const distance = Math.max(
    1.8,
    painting.displayHeight / (2 * Math.tan(vFov / 2) * 0.66),
  )

  const angle = painting.angle
  const radius = painting.alcove
    ? ROTUNDA.alcove.paintingRadius
    : ROTUNDA.paintingRadius

  scratchTarget.set(
    Math.sin(angle) * radius,
    PAINTING_Y,
    ROTUNDA.centerZ + Math.cos(angle) * radius,
  )
  scratchEye.set(
    scratchTarget.x - Math.sin(angle) * distance,
    PAINTING_Y,
    scratchTarget.z - Math.cos(angle) * distance,
  )

  scratchMatrix.lookAt(scratchEye, scratchTarget, UP)
  scratchRight.setFromMatrixColumn(scratchMatrix, 0)

  const halfWidth =
    distance * Math.tan(vFov / 2) * Math.max(aspect || 1.6, 1)
  scratchTarget.addScaledVector(scratchRight, halfWidth * FOCUS_PAN)
  scratchMatrix.lookAt(scratchEye, scratchTarget, UP)

  return {
    position: scratchEye.clone(),
    quaternion: new Quaternion().setFromRotationMatrix(scratchMatrix),
  }
}

const formatPrice = (auction) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: auction.currency,
    maximumFractionDigits: 0,
  }).format(auction.price)

/**
 * Full catalogue entry, read in the order a museum label is read: the painting
 * first, then artist and title, one short looking prompt, then the documented
 * auction record and its source. Provenance metadata, rights and the
 * substitution note follow.
 */
function ArtworkDetail({ painting, onClose }) {
  const { auction, rights, substitution } = painting
  const panelRef = useRef(null)

  useEffect(() => {
    // Focus the panel itself, not the button at its foot: focusing a control
    // at the bottom would scroll the fresh catalogue past the painting.
    panelRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <section
      ref={panelRef}
      className="gallery-panel gallery-artwork"
      tabIndex={-1}
    >
      <div className="gallery-artwork-bar">
        <button
          type="button"
          className="gallery-artwork-close"
          onClick={onClose}
        >
          Хаах <span aria-hidden="true">×</span>
        </button>
      </div>

      <figure className="gallery-artwork-figure">
        <img
          src={painting.image}
          alt={`${painting.title} — ${painting.artist}`}
          decoding="async"
        />
      </figure>

      <p className="gallery-eyebrow">Дуудлагын бүтээл</p>
      <h2 id="artwork-heading" className="gallery-artwork-title">
        {painting.title}
      </h2>
      <p className="gallery-artwork-sub">
        {painting.artist} · {painting.year}
      </p>

      <section className="gallery-observation">
        <p className="gallery-observation-question">Юуг анзаарах вэ?</p>
        <p className="gallery-observation-body">{painting.observation}</p>
      </section>

      <dl className="gallery-meta gallery-meta--auction">
        <div className="gallery-meta-row gallery-meta-row--price">
          <dt>Дуудлагын үнэ</dt>
          <dd>
            <strong>{formatPrice(auction)}</strong>{' '}
            <span className="gallery-meta-alt">{auction.currency}</span>
          </dd>
        </div>
        <div className="gallery-meta-row">
          <dt>Дуудлагын огноо</dt>
          <dd>{auction.dateLabel}</dd>
        </div>
        <div className="gallery-meta-row">
          <dt>Дуудлагын газар</dt>
          <dd>
            {auction.house}, {auction.city}
          </dd>
        </div>
        <div className="gallery-meta-row">
          <dt>Эх сурвалж</dt>
          <dd>
            <a
              className="gallery-link"
              href={auction.sourceUrl}
              target="_blank"
              rel="noreferrer noopener"
            >
              {auction.sourceLabel}
            </a>
          </dd>
        </div>
      </dl>

      {auction.priceNote && (
        <p className="gallery-artwork-note">{auction.priceNote}</p>
      )}

      <dl className="gallery-meta">
        <div className="gallery-meta-row">
          <dt>Уран бүтээлч</dt>
          <dd>
            {painting.artist}{' '}
            <span className="gallery-meta-alt">({painting.artistLife})</span>
          </dd>
        </div>
        <div className="gallery-meta-row">
          <dt>Бүтээлийн нэр</dt>
          <dd>
            {painting.title}{' '}
            <span className="gallery-meta-alt">{painting.titleEn}</span>
          </dd>
        </div>
        <div className="gallery-meta-row">
          <dt>Огноо</dt>
          <dd>{painting.year}</dd>
        </div>
        <div className="gallery-meta-row">
          <dt>Техник</dt>
          <dd>
            {painting.medium}{' '}
            <span className="gallery-meta-alt">{painting.mediumEn}</span>
          </dd>
        </div>
        <div className="gallery-meta-row">
          <dt>Хэмжээ</dt>
          <dd>{painting.dimensions}</dd>
        </div>
        <div className="gallery-meta-row">
          <dt>Зургийн эрх</dt>
          <dd>
            {rights.label}
            {' · '}
            <a
              className="gallery-link"
              href={rights.sourceUrl}
              target="_blank"
              rel="noreferrer noopener"
            >
              Wikimedia Commons
            </a>
          </dd>
        </div>
      </dl>

      <p className="gallery-artwork-desc">{painting.description}</p>

      {substitution && (
        <aside className="gallery-substitution">
          <p className="gallery-substitution-label">Орлуулсан бүтээл</p>
          <p className="gallery-substitution-for">{substitution.for}</p>
          <p className="gallery-substitution-reason">{substitution.reason}</p>
        </aside>
      )}

      <button type="button" className="gallery-start" onClick={onClose}>
        Буцах
      </button>
    </section>
  )
}

/** Small camera-corner label for one catalogue panel. */
function MusicCredit({ className = '' }) {
  return (
    <p className={className}>
      Хөгжим:{' '}
      <a href={MUSIC_SOURCE} target="_blank" rel="noreferrer noopener">
        Kevin MacLeod — Gymnopedie No. 1
      </a>{' '}
      ·{' '}
      <a href={MUSIC_LICENSE} target="_blank" rel="noreferrer noopener">
        CC BY 3.0
      </a>
    </p>
  )
}

/** Which corner of the click the panel should grow from. */
function anchorFor(point) {
  if (!point) return null
  const x = clamp(point.x, 0, window.innerWidth)
  const y = clamp(point.y, 0, window.innerHeight)
  return {
    x,
    y,
    horizontal: x < window.innerWidth / 2 ? 'left' : 'right',
    vertical: y < window.innerHeight / 2 ? 'top' : 'bottom',
  }
}

/** Reset every look offset to dead centre. */
function centreLook(glanceRef, dragRef) {
  Object.assign(glanceRef.current, {
    targetX: 0,
    targetY: 0,
    currentX: 0,
    currentY: 0,
  })
  Object.assign(dragRef.current, {
    targetYaw: 0,
    targetPitch: 0,
    currentYaw: 0,
    currentPitch: 0,
  })
}

/**
 * Visitor flow:
 *
 *   start → scroll ⇄ inspect
 *              ↓
 *           manual ⇄ inspect
 *              ↓ Esc
 *           paused → scroll | manual
 *
 * Scrolling is the default once the doors open. Once the visitor is inside the
 * hall, an automatic tour glides between the works; any deliberate input —
 * wheel, key, scrub, drag, a clicked frame or floor — pauses it and a resume
 * button offers a short glide back onto the route.
 *
 * The camera has exactly one owner at a time: ScrollDirector while scrolling,
 * PlayerRig while walking, and GSAP only for the walking-mode inspect framing.
 * In scroll mode the catalogue freezes the camera instead of moving it, so
 * closing the panel returns the visitor to the same view.
 */
export default function App() {
  const webglAvailable = useMemo(() => isWebGLAvailable(), [])
  const locked = usePointerLockState()
  const reducedMotion = usePrefersReducedMotion()

  const [returning] = useState(readVisited)
  const [mode, setMode] = useState(returning ? 'scroll' : 'start')
  const [hoveredId, setHoveredId] = useState(null)
  const [activeId, setActiveId] = useState(null)
  const [inspectOrigin, setInspectOrigin] = useState('scroll')
  const [panelAnchor, setPanelAnchor] = useState(null)
  const [lockError, setLockError] = useState('')
  const [soundOn, setSoundOn] = useState(() =>
    galleryAudio.getSavedEnabled(),
  )
  const [tourEngaged, setTourEngaged] = useState(returning)
  const [tourRunning, setTourRunning] = useState(
    returning && !reducedMotion,
  )

  const controlsRef = useRef(null)
  const cameraRef = useRef(null)
  const glRef = useRef(null)
  const doorStateRef = useRef({ main: 0, return: 0 })
  const scrollStateRef = useRef({
    target: returning ? LANDING : 0,
    current: returning ? LANDING : 0,
  })
  const glanceRef = useRef({
    targetX: 0,
    targetY: 0,
    currentX: 0,
    currentY: 0,
  })
  const dragRef = useRef({
    targetYaw: 0,
    targetPitch: 0,
    currentYaw: 0,
    currentPitch: 0,
  })
  const walkRef = useRef(null)
  const tourRef = useRef({
    engaged: returning,
    gliding: false,
    dwellUntil: 0,
  })
  const tourTweenRef = useRef(null)
  const dragGestureRef = useRef({
    active: false,
    pointerId: null,
    x: 0,
    y: 0,
    total: 0,
  })
  const suppressClickRef = useRef(false)
  const manualAtRef = useRef(0)
  const pendingLockRef = useRef(false)
  const suppressPauseRef = useRef(false)
  const manualSinceRef = useRef(0)
  const lockTimerRef = useRef(0)
  const inspectPoseRef = useRef(null)
  const cameraMovedRef = useRef(false)
  const cameraTweenRef = useRef(null)
  const doorSoundRef = useRef(false)

  const hoveredPainting = useMemo(
    () => PAINTINGS.find((painting) => painting.id === hoveredId) ?? null,
    [hoveredId],
  )
  const activePainting = useMemo(
    () => PAINTINGS.find((painting) => painting.id === activeId) ?? null,
    [activeId],
  )

  const requestLock = useCallback(() => {
    pendingLockRef.current = true
    suppressPauseRef.current = false
    setLockError('')
    controlsRef.current?.lock()

    window.clearTimeout(lockTimerRef.current)
    lockTimerRef.current = window.setTimeout(() => {
      if (document.pointerLockElement !== null) return
      if (!pendingLockRef.current) return
      pendingLockRef.current = false
      setLockError(LOCK_ERROR)
      setMode((previous) => (previous === 'manual' ? 'paused' : previous))
    }, LOCK_TIMEOUT_MS)
  }, [])

  /** Anything deliberate the visitor does cancels the automatic tour. */
  const pauseTour = useCallback(() => {
    tourTweenRef.current?.kill()
    tourTweenRef.current = null
    tourRef.current.gliding = false
    setTourRunning(false)
  }, [])

  /** Remember the moment of the last hands-on input. */
  const noteManual = useCallback(() => {
    manualAtRef.current = performance.now()
  }, [])

  /** GSAP-authored camera move: position lerp plus quaternion slerp. */
  const animateCamera = useCallback(
    (toPosition, toQuaternion, duration, onComplete) => {
      const camera = cameraRef.current
      if (!camera) {
        onComplete?.()
        return
      }

      cameraTweenRef.current?.kill()

      const fromPosition = camera.position.clone()
      const fromQuaternion = camera.quaternion.clone()
      const progress = { value: 0 }

      cameraTweenRef.current = gsap.to(progress, {
        value: 1,
        duration: Math.max(duration, 0.001),
        ease: 'power2.inOut',
        onUpdate: () => {
          camera.position.lerpVectors(
            fromPosition,
            toPosition,
            progress.value,
          )
          camera.quaternion.slerpQuaternions(
            fromQuaternion,
            toQuaternion,
            progress.value,
          )
        },
        onComplete: () => {
          cameraTweenRef.current = null
          camera.position.copy(toPosition)
          camera.quaternion.copy(toQuaternion)
          onComplete?.()
        },
      })
    },
    [],
  )

  /** Put the camera back exactly where the tour was parked. */
  const restoreInspectPose = useCallback(() => {
    cameraTweenRef.current?.kill()
    cameraTweenRef.current = null
    const camera = cameraRef.current
    const pose = inspectPoseRef.current
    if (camera && pose) {
      camera.position.copy(pose.position)
      camera.quaternion.copy(pose.quaternion)
    }
  }, [])

  // A pointer lock that disappears without our asking means the visitor
  // pressed Esc: offer both ways to continue.
  useEffect(() => {
    if (locked) {
      pendingLockRef.current = false
      window.clearTimeout(lockTimerRef.current)
      setLockError('')
      return
    }

    if (suppressPauseRef.current) {
      suppressPauseRef.current = false
      return
    }
    if (pendingLockRef.current) return

    setHoveredId(null)
    setMode((previous) => (previous === 'manual' ? 'paused' : previous))
  }, [locked])

  useEffect(() => {
    const onPointerLockError = () => {
      pendingLockRef.current = false
      window.clearTimeout(lockTimerRef.current)
      setLockError(LOCK_ERROR)
      setMode((previous) => (previous === 'manual' ? 'paused' : previous))
    }

    document.addEventListener('pointerlockerror', onPointerLockError)
    return () =>
      document.removeEventListener('pointerlockerror', onPointerLockError)
  }, [])

  useEffect(
    () => () => {
      window.clearTimeout(lockTimerRef.current)
      cameraTweenRef.current?.kill()
      tourTweenRef.current?.kill()
      galleryAudio.dispose()
    },
    [],
  )

  // The automatic tour: glide toward the next catalogue stop, easing out of
  // each painting and back in to the next, then dwell. The route is a closed
  // loop, so `nextStopAhead` simply finds the following copy of a stop and the
  // last one hands over to the first of the next lap.
  useEffect(() => {
    if (mode !== 'scroll' || !tourRunning || reducedMotion) return undefined

    let frame = 0
    let last = performance.now()

    const tick = (now) => {
      const delta = Math.min((now - last) / 1000, 0.05)
      last = now

      const state = scrollStateRef.current
      const tour = tourRef.current

      if (!tour.gliding && now >= tour.dwellUntil) {
        const next = nextStopAhead(state.target)
        const gap = next - state.target
        if (Number.isFinite(gap) && gap > 0) {
          const ramp =
            0.12 + 0.88 * smoothstep(0, SCROLL.tour.slowRadius, gap)
          const advance = SCROLL.tour.speed * ramp * delta
          if (advance >= gap - 1e-4) {
            state.target = next
            tour.dwellUntil = now + SCROLL.tour.dwell * 1000
          } else {
            state.target += advance
          }
        }
      }

      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [mode, tourRunning, reducedMotion])

  // The tour begins by itself the first time the visitor scrolls into the
  // hall — after a short quiet beat so it never yanks the view mid-scroll.
  // It stays off under reduced motion, and it is a one-shot per visit.
  useEffect(() => {
    if (mode !== 'scroll' || tourRef.current.engaged) return undefined

    let frame = 0
    const tick = () => {
      const tour = tourRef.current
      if (!tour.engaged) {
        const f = wrapProgress(scrollStateRef.current.current)
        const quiet =
          performance.now() - manualAtRef.current > AUTO_ENGAGE_DELAY_MS
        if (quiet && f >= LANDING && f < 0.9) {
          tour.engaged = true
          tour.gliding = false
          tour.dwellUntil = performance.now() + 900
          setTourEngaged(true)
          if (!reducedMotion) setTourRunning(true)
        }
      }
      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [mode, reducedMotion])

  // Wheel and trackpad drive the free scroll in either direction, across the
  // loop seam and back, and always pause the automatic tour.
  useEffect(() => {
    if (mode !== 'scroll') return undefined

    const onWheel = (event) => {
      event.preventDefault()
      pauseTour()
      noteManual()

      const unit =
        event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? window.innerHeight
            : 1
      const state = scrollStateRef.current
      state.target += event.deltaY * unit * SCROLL.wheelGain
    }

    window.addEventListener('wheel', onWheel, { passive: false })
    return () => window.removeEventListener('wheel', onWheel)
  }, [mode, pauseTour, noteManual])

  // Keyboard scrolling, for visitors without a wheel. The scrollbar's own
  // handler marks its key events as handled, so they are not applied twice.
  useEffect(() => {
    if (mode !== 'scroll') return undefined

    const onKeyDown = (event) => {
      if (event.defaultPrevented) return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (
        event.target instanceof Element &&
        event.target.closest(
          'button, a, input, textarea, select, [role="slider"]',
        )
      ) {
        return
      }

      const state = scrollStateRef.current
      let next

      switch (event.key) {
        case 'ArrowDown':
          next = state.target + SCROLL.keyStep
          break
        case 'ArrowUp':
          next = state.target - SCROLL.keyStep
          break
        case 'PageDown':
          next = state.target + SCROLL.pageStep
          break
        case 'PageUp':
          next = state.target - SCROLL.pageStep
          break
        case 'Home':
          next = Math.floor(state.target)
          break
        case 'End':
          next = SCROLL.salvatorStop + Math.round(state.target - SCROLL.salvatorStop)
          break
        default:
          return
      }

      event.preventDefault()
      pauseTour()
      noteManual()
      state.target = next
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mode, pauseTour, noteManual])

  // Cursor glance: while scrolling, the mouse turns the head a few degrees.
  // It is a separate effect from pointer lock, and is switched off entirely
  // under reduced motion. Leaving the scene recentres the view.
  useEffect(() => {
    if (mode !== 'scroll' || reducedMotion) return undefined

    const glance = glanceRef.current

    const onPointerMove = (event) => {
      // While dragging, the drag offset owns the view.
      if (dragGestureRef.current.active) return
      glance.targetX = (event.clientX / window.innerWidth) * 2 - 1
      glance.targetY = (event.clientY / window.innerHeight) * 2 - 1
    }

    const recentre = () => {
      glance.targetX = 0
      glance.targetY = 0
    }

    window.addEventListener('pointermove', onPointerMove)
    document.addEventListener('mouseleave', recentre)
    window.addEventListener('blur', recentre)

    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('mouseleave', recentre)
      window.removeEventListener('blur', recentre)
    }
  }, [mode, reducedMotion])

  // Drag to look: press on the scene and pull the view around, up to the
  // limits in SCROLL.drag. A press that never moves is a click and falls
  // through to the paintings and floor.
  useEffect(() => {
    if (mode !== 'scroll') return undefined

    const gesture = dragGestureRef.current

    const onPointerDown = (event) => {
      if (event.button !== 0) return
      if (event.target !== glRef.current) return
      gesture.active = true
      gesture.pointerId = event.pointerId
      gesture.x = event.clientX
      gesture.y = event.clientY
      gesture.total = 0
      suppressClickRef.current = false
    }

    const onPointerMove = (event) => {
      if (!gesture.active || event.pointerId !== gesture.pointerId) return

      const dx = event.clientX - gesture.x
      const dy = event.clientY - gesture.y
      gesture.x = event.clientX
      gesture.y = event.clientY
      gesture.total += Math.abs(dx) + Math.abs(dy)

      if (!suppressClickRef.current && gesture.total > DRAG_THRESHOLD) {
        suppressClickRef.current = true
        pauseTour()
        noteManual()
        // Freeze the cursor glance so the drag starts from the current view.
        const glance = glanceRef.current
        glance.targetX = glance.currentX
        glance.targetY = glance.currentY
      }

      if (!suppressClickRef.current) return

      const drag = dragRef.current
      drag.targetYaw += dx * DRAG_GAIN
      drag.targetPitch += dy * DRAG_GAIN
    }

    const endGesture = (event) => {
      if (!gesture.active || event.pointerId !== gesture.pointerId) return
      gesture.active = false
      gesture.pointerId = null
    }

    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', endGesture)
    window.addEventListener('pointercancel', endGesture)

    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', endGesture)
      window.removeEventListener('pointercancel', endGesture)
      gesture.active = false
      gesture.pointerId = null
    }
  }, [mode, pauseTour, noteManual])

  // The bronze doors begin their own sound each lap, the moment they start to
  // move — re-armed once the visitor is well past them.
  useEffect(() => {
    if (mode !== 'scroll') return undefined

    let frame = 0
    const tick = () => {
      const f = wrapProgress(scrollStateRef.current.current)
      if (f > 0.3) doorSoundRef.current = false
      if (
        !doorSoundRef.current &&
        f >= SCROLL.doorStart &&
        f <= 0.3
      ) {
        doorSoundRef.current = true
        galleryAudio.playEntrance()
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [mode])

  const handleStart = useCallback(() => {
    markVisited()
    pauseTour()
    tourTweenRef.current?.kill()
    tourTweenRef.current = null
    const state = scrollStateRef.current
    state.target = 0
    state.current = 0
    doorStateRef.current.main = 0
    doorStateRef.current.return = 0
    centreLook(glanceRef, dragRef)
    inspectPoseRef.current = null
    cameraMovedRef.current = false
    doorSoundRef.current = false
    manualAtRef.current = performance.now()
    tourRef.current.engaged = false
    tourRef.current.gliding = false
    tourRef.current.dwellUntil = 0
    setTourEngaged(false)
    setTourRunning(false)
    setHoveredId(null)
    setActiveId(null)
    setPanelAnchor(null)
    setInspectOrigin('scroll')
    setLockError('')
    // The click itself is the gesture that may open the audio context. When
    // sound is off the visit stays silent; nothing is ever created.
    galleryAudio.setEnabled(soundOn)
    // Reduced motion skips the whole approach: the visitor is placed in the
    // hall, with no automatic travel and no brush swoosh.
    if (reducedMotion) {
      state.target = SCROLL.reducedEntrance
      state.current = SCROLL.reducedEntrance
    }
    setMode('scroll')
  }, [soundOn, reducedMotion, pauseTour])

  /** Straight to the hall landing point, tour running. */
  const handleSkip = useCallback(() => {
    markVisited()
    const state = scrollStateRef.current
    state.target = LANDING
    state.current = LANDING
    doorStateRef.current.main = 0
    doorStateRef.current.return = 0
    centreLook(glanceRef, dragRef)
    inspectPoseRef.current = null
    cameraMovedRef.current = false
    doorSoundRef.current = true
    manualAtRef.current = 0
    tourRef.current.engaged = true
    tourRef.current.gliding = false
    tourRef.current.dwellUntil = performance.now() + 900
    setTourEngaged(true)
    setTourRunning(!reducedMotion)
    setHoveredId(null)
    setActiveId(null)
    setPanelAnchor(null)
    setInspectOrigin('scroll')
    setLockError('')
    galleryAudio.setEnabled(soundOn)
    setMode('scroll')
  }, [soundOn, reducedMotion])

  const handleToggleSound = useCallback(() => {
    setSoundOn((current) => {
      const next = !current
      galleryAudio.setEnabled(next)
      return next
    })
  }, [])

  const handleScrub = useCallback(
    (progress, direct) => {
      pauseTour()
      noteManual()
      const state = scrollStateRef.current
      state.target = progress
      // Dragging the thumb moves the camera with the pointer rather than
      // gliding toward it, so the bar and the view never disagree.
      if (direct) state.current = progress
    },
    [pauseTour, noteManual],
  )

  const openInspect = useCallback(
    (paintingId, point, origin = 'scroll') => {
      const camera = cameraRef.current
      const painting = PAINTINGS.find((item) => item.id === paintingId)

      if (origin === 'scroll') {
        pauseTour()
        noteManual()
        // Freeze the camera exactly where it is. The target is parked on the
        // current progress so closing the panel cannot cause a catch-up glide.
        const state = scrollStateRef.current
        state.target = state.current

        // Freeze the cursor glance too; the pointer becomes a panel pointer
        // while the catalogue is open.
        const glance = glanceRef.current
        glance.targetX = glance.currentX
        glance.targetY = glance.currentY

        inspectPoseRef.current = camera
          ? {
              position: camera.position.clone(),
              quaternion: camera.quaternion.clone(),
              progress: state.current,
              glance: {
                currentX: glance.currentX,
                currentY: glance.currentY,
                targetX: glance.currentX,
                targetY: glance.currentY,
              },
            }
          : null
        cameraMovedRef.current = false
        setPanelAnchor(anchorFor(point))
      } else {
        suppressPauseRef.current = true
        pendingLockRef.current = false
        window.clearTimeout(lockTimerRef.current)
        controlsRef.current?.unlock()

        inspectPoseRef.current = camera
          ? {
              position: camera.position.clone(),
              quaternion: camera.quaternion.clone(),
            }
          : null
        cameraMovedRef.current = false
        setPanelAnchor(null)

        if (!reducedMotion && painting && camera) {
          const pose = focusPoseFor(painting, camera.aspect)
          cameraMovedRef.current = true
          animateCamera(pose.position, pose.quaternion, INSPECT.focusDuration)
        }
      }

      setHoveredId(null)
      setActiveId(paintingId)
      setInspectOrigin(origin)
      setMode('inspect')
    },
    [animateCamera, reducedMotion, pauseTour, noteManual],
  )

  // A painting only counts as clicked when the gesture was not a drag.
  const handleSelectPainting = useCallback(
    (paintingId, point) => {
      if (suppressClickRef.current) {
        suppressClickRef.current = false
        return
      }
      openInspect(paintingId, point, 'scroll')
    },
    [openInspect],
  )

  // Click-to-walk in scroll mode: the floor is reachable only if the visitor
  // could actually walk there, without passing through a wall or a shut door.
  const handleFloorClick = useCallback(
    (x, z) => {
      if (mode !== 'scroll') return
      if (suppressClickRef.current) {
        suppressClickRef.current = false
        return
      }
      const camera = cameraRef.current
      if (!camera) return
      if (!Number.isFinite(x) || !Number.isFinite(z)) return
      if (!isWalkable(x, z, DOORS_OPEN)) return
      if (
        !isPathWalkable(
          { x: camera.position.x, z: camera.position.z },
          { x, z },
          DOORS_OPEN,
        )
      ) {
        return
      }
      pauseTour()
      noteManual()
      walkRef.current = { x, z }
    },
    [mode, pauseTour, noteManual],
  )

  const handleCloseInspect = useCallback(() => {
    setActiveId(null)
    setPanelAnchor(null)

    if (inspectOrigin === 'manual') {
      // Walking resumes at the exact spot; the pose is restored before the
      // pointer is locked again so nothing fights over the camera.
      restoreInspectPose()
      inspectPoseRef.current = null
      cameraMovedRef.current = false
      manualSinceRef.current = performance.now()
      requestLock()
      setMode('manual')
      return
    }

    // Scroll mode never moved the camera: restore its exact pose and the same
    // route progress and glance, then hand it back to ScrollDirector. The tour
    // stays paused until the visitor asks for it.
    const pose = inspectPoseRef.current
    const camera = cameraRef.current
    if (pose && camera) {
      camera.position.copy(pose.position)
      camera.quaternion.copy(pose.quaternion)
      const state = scrollStateRef.current
      state.current = pose.progress
      state.target = pose.progress
      Object.assign(glanceRef.current, pose.glance)
    }
    inspectPoseRef.current = null
    cameraMovedRef.current = false
    setMode('scroll')
  }, [inspectOrigin, requestLock, restoreInspectPose])

  /** Glide from wherever the visitor paused back onto the nearest stop. */
  const handleResumeTour = useCallback(() => {
    if (reducedMotion) return
    const state = scrollStateRef.current
    const destination = nearestStopCopy(state.target)
    const tour = tourRef.current

    tourTweenRef.current?.kill()
    tour.gliding = true
    const proxy = { value: state.target }

    tourTweenRef.current = gsap.to(proxy, {
      value: destination,
      duration: SCROLL.tour.resumeDuration,
      ease: 'power2.inOut',
      onUpdate: () => {
        state.target = proxy.value
      },
      onComplete: () => {
        state.target = destination
        tourTweenRef.current = null
        tour.gliding = false
        tour.dwellUntil = performance.now() + SCROLL.tour.dwell * 1000
        setTourRunning(true)
      },
    })

    // Level the view while the camera swings back onto the route.
    dragRef.current.targetYaw = 0
    dragRef.current.targetPitch = 0
    noteManual()
  }, [reducedMotion, noteManual])

  // Escape also closes the catalogue panel, which lives outside pointer lock.
  useEffect(() => {
    if (mode !== 'inspect') return undefined

    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      handleCloseInspect()
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mode, handleCloseInspect])

  const handleFreeRoam = useCallback(() => {
    pauseTour()
    noteManual()
    manualSinceRef.current = performance.now()
    centreLook(glanceRef, dragRef)
    setHoveredId(null)
    setPanelAnchor(null)
    requestLock()
    setMode('manual')
  }, [pauseTour, noteManual, requestLock])

  const handleResumeWalk = useCallback(() => {
    manualSinceRef.current = performance.now()
    setLockError('')
    requestLock()
    setMode('manual')
  }, [requestLock])

  // Return from walking to scrolling near the visitor's current position.
  // The tour is engaged but waits for the visitor to resume it.
  const handleResumeScroll = useCallback(() => {
    pauseTour()
    const position = cameraRef.current?.position
    const progress = position
      ? progressFromPosition(position, scrollStateRef.current.current)
      : LANDING
    const state = scrollStateRef.current
    state.current = progress
    state.target = progress
    centreLook(glanceRef, dragRef)
    tourRef.current.engaged = true
    tourRef.current.gliding = false
    setTourEngaged(true)
    setHoveredId(null)
    setActiveId(null)
    setPanelAnchor(null)
    setLockError('')
    setMode('scroll')
  }, [pauseTour])

  // Click-to-inspect in walking mode. The guard keeps the click that switched
  // into WASD mode from also opening a work under the fresh crosshair.
  useEffect(() => {
    if (mode !== 'manual' || !hoveredId) return undefined

    const onPointerDown = (event) => {
      if (event.button !== 0) return
      if (document.pointerLockElement === null) return
      if (performance.now() - manualSinceRef.current < INSPECT.clickGuardMs) {
        return
      }

      event.preventDefault()
      openInspect(hoveredId, null, 'manual')
    }

    window.addEventListener('pointerdown', onPointerDown)
    return () => window.removeEventListener('pointerdown', onPointerDown)
  }, [mode, hoveredId, openInspect])

  if (!webglAvailable) {
    return <WebGLFallback />
  }

  const hovering = mode === 'scroll' && hoveredPainting !== null
  const rootClass = `gallery-root${hovering ? ' is-hovering' : ''}${
    mode === 'scroll' ? ' is-scroll' : ''
  }`
  const anchorClass = panelAnchor
    ? `is-anchor-${panelAnchor.horizontal}-${panelAnchor.vertical}`
    : 'is-centered'
  const anchorStyle = panelAnchor
    ? {
        '--panel-x': `${panelAnchor.x}px`,
        '--panel-y': `${panelAnchor.y}px`,
      }
    : undefined

  return (
    <KeyboardControls map={KEYBOARD_MAP}>
      <main className={rootClass}>
        <Canvas
          camera={{
            position: CAMERA.start,
            rotation: CAMERA.rotation,
            fov: CAMERA.fov,
            near: CAMERA.near,
            far: CAMERA.far,
          }}
          dpr={[1, 1.75]}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          onCreated={({ camera, gl }) => {
            cameraRef.current = camera
            glRef.current = gl.domElement
          }}
        >
          <GalleryScene
            mode={mode}
            locked={locked}
            hoveredId={hoveredId}
            activeId={activeId}
            onHover={setHoveredId}
            onSelect={handleSelectPainting}
            onFloorClick={handleFloorClick}
            reducedMotion={reducedMotion}
            controlsRef={controlsRef}
            doorStateRef={doorStateRef}
            scrollStateRef={scrollStateRef}
            glanceRef={glanceRef}
            dragRef={dragRef}
            walkRef={walkRef}
          />
        </Canvas>

        <BrushTransition
          scrollStateRef={scrollStateRef}
          mode={mode}
          reducedMotion={reducedMotion}
        />

        {mode === 'start' && (
          <div className="gallery-overlay gallery-overlay--start">
            <section
              className="gallery-panel"
              aria-labelledby="gallery-heading"
            >
              <p className="gallery-eyebrow">The Long Gallery</p>
              <h1 id="gallery-heading" className="gallery-heading">
                Урт галерей
              </h1>
              <p className="gallery-lede">
                Хүрэл хаалганы цаана лааны гэрэлд гэрэлтсэн дугуй танхим.
                Гүйлгэхэд хаалга нээгдэж, зургаан бүтээл нэг нэгээрээ
                илэрнэ. Гүйлгэх үед хулганаа хөдөлгөж эргэн тойрноо харж,
                бүтээл дээр дарж дуудлагын түүхийг үзээрэй.
              </p>
              <div className="gallery-start-actions">
                <button
                  type="button"
                  className="gallery-start"
                  onClick={handleStart}
                >
                  Аяллаа эхлэх
                </button>
                <button
                  type="button"
                  className="gallery-secondary"
                  onClick={handleSkip}
                >
                  Алгасах
                </button>
              </div>
              <p className="gallery-controls">
                Гүйлгэх · хулганы дугуй, trackpad эсвэл баруун талын бариул
              </p>
              <MusicCredit className="gallery-credit" />
            </section>
          </div>
        )}

        {mode === 'scroll' && (
          <>
            <div className="gallery-hud" aria-hidden="true">
              <p className="gallery-hud-eyebrow">The Long Gallery</p>
              <p className="gallery-hud-title">
                Лааны гэрэлт дугуй танхим · Дуудлагын дээд үнэтэй зургаан
                бүтээл
              </p>
            </div>

            <p className="gallery-scroll-hint" aria-hidden="true">
              Гүйлгэж хөдөлнө · чирж эргэн тойрноо харна · шал дээр дарж
              алхана
            </p>

            <button
              type="button"
              className="gallery-walk-button"
              onClick={handleFreeRoam}
            >
              Чөлөөтэй үзэх
              <span className="gallery-walk-sub">WASD · Pointer Lock</span>
            </button>

            <Scrollbar scrollStateRef={scrollStateRef} onScrub={handleScrub} />

            {tourEngaged && !tourRunning && !reducedMotion && (
              <button
                type="button"
                className="gallery-tour-resume"
                onClick={handleResumeTour}
              >
                <span className="gallery-tour-dot" aria-hidden="true" />
                Аяллаа үргэлжлүүлэх
              </button>
            )}

            {hoveredPainting && (
              <div className="gallery-hover-card" role="status">
                <span className="gallery-hover-artist">
                  {hoveredPainting.artist}
                </span>
                <span className="gallery-hover-title">
                  {hoveredPainting.title}
                </span>
                <span className="gallery-hover-action">
                  Дарж дэлгэрэнгүй үзэх
                </span>
              </div>
            )}
          </>
        )}

        {mode === 'manual' && locked && (
          <>
            <div className="gallery-crosshair" aria-hidden="true" />
            {hoveredPainting && (
              <div className="gallery-target">
                <span className="gallery-target-title">
                  {hoveredPainting.title}
                </span>
                <span className="gallery-target-action">Дарж үзэх</span>
              </div>
            )}
          </>
        )}

        {mode === 'inspect' && activePainting && (
          <div
            className={`gallery-overlay gallery-overlay--inspect ${anchorClass}`}
            style={anchorStyle}
            role="dialog"
            aria-modal="true"
            aria-labelledby="artwork-heading"
          >
            <ArtworkDetail
              painting={activePainting}
              onClose={handleCloseInspect}
            />
          </div>
        )}

        {mode === 'paused' && (
          <div className="gallery-overlay">
            <section
              className="gallery-panel gallery-panel--compact"
              aria-labelledby="pause-heading"
            >
              <p className="gallery-eyebrow">Түр зогсолт</p>
              <h2 id="pause-heading" className="gallery-pause-heading">
                Гүйлгээ эсвэл алхалтаа сонгоно уу
              </h2>
              <p className="gallery-lede">
                Хулгана чөлөөлөгдлөө. Гүйлгээгээр үргэлжлүүлэх эсвэл
                алхаж үзэх боломжтой.
              </p>
              <div className="gallery-pause-actions">
                <button
                  type="button"
                  className="gallery-start"
                  onClick={handleResumeScroll}
                >
                  Гүйлгээгээр үргэлжлүүлэх
                </button>
                <button
                  type="button"
                  className="gallery-secondary"
                  onClick={handleResumeWalk}
                >
                  Алхаж үргэлжлүүлэх
                </button>
              </div>
              {lockError && (
                <p className="gallery-error" role="alert">
                  {lockError}
                </p>
              )}
            </section>
          </div>
        )}

        {mode !== 'start' && mode !== 'inspect' && (
          <MusicCredit className="gallery-music-credit" />
        )}

        {/* Kept visible from the start so the visit can begin silent; hidden
            only where it would sit under a panel or a locked pointer. */}
        {mode !== 'inspect' && mode !== 'manual' && (
          <button
            type="button"
            className={`gallery-sound${soundOn ? ' is-on' : ''}`}
            aria-pressed={soundOn}
            onClick={handleToggleSound}
          >
            <span className="gallery-sound-icon" aria-hidden="true" />
            {soundOn ? 'Дуу асаалттай' : 'Дуу унтарсан'}
          </button>
        )}
      </main>
    </KeyboardControls>
  )
}
