import { useCallback, useEffect, useRef, useState } from 'react'
import { SCROLL } from '../config/gallery'
import { wrapProgress } from '../utils/route'

/** Nearest copy of the route fraction to where the visitor already is. */
const onCurrentLap = (fraction, target) =>
  fraction + Math.round(target - fraction)

/**
 * A draggable scrollbar pinned to the right edge of the hall.
 *
 * The route is a closed loop, so the thumb shows the fractional position within
 * one lap and wraps at the seam. Scrubbing keeps to the visitor's current lap
 * and snaps to the nearest copy, so dragging across the top or bottom crosses
 * the seam in that direction instead of jumping a whole lap.
 */
export default function Scrollbar({ scrollStateRef, onScrub, disabled = false }) {
  const trackRef = useRef(null)
  const thumbRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [readout, setReadout] = useState(0)

  useEffect(() => {
    let frame = 0
    let shown = -1

    const tick = () => {
      const track = trackRef.current
      const thumb = thumbRef.current
      if (track && thumb) {
        const fraction = wrapProgress(scrollStateRef.current.current)
        const trackHeight = track.clientHeight
        const thumbHeight = thumb.offsetHeight
        thumb.style.transform = `translateY(${
          fraction * (trackHeight - thumbHeight)
        }px)`
        thumb.style.setProperty('--p', fraction.toFixed(4))

        if (Math.abs(fraction - shown) > 0.004) {
          shown = fraction
          setReadout(fraction)
        }
      }
      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [scrollStateRef])

  const scrubTo = useCallback(
    (progress, direct) => {
      onScrub(progress, direct)
    },
    [onScrub],
  )

  const progressAt = useCallback((clientY) => {
    const track = trackRef.current
    if (!track) return 0
    const rect = track.getBoundingClientRect()
    return (clientY - rect.top) / rect.height
  }, [])

  const handlePointerDown = (event) => {
    if (disabled || event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    setDragging(true)
    const state = scrollStateRef.current
    scrubTo(onCurrentLap(progressAt(event.clientY), state.target), true)
  }

  const handlePointerMove = (event) => {
    if (!dragging || disabled) return
    const state = scrollStateRef.current
    scrubTo(onCurrentLap(progressAt(event.clientY), state.target), true)
  }

  const endDrag = (event) => {
    if (!dragging) return
    setDragging(false)
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const handleKeyDown = (event) => {
    if (disabled) return
    const state = scrollStateRef.current
    const current = state.target
    let next = null

    if (event.key === 'ArrowDown') next = current + SCROLL.keyStep
    else if (event.key === 'ArrowUp') next = current - SCROLL.keyStep
    else if (event.key === 'PageDown') next = current + SCROLL.pageStep
    else if (event.key === 'PageUp') next = current - SCROLL.pageStep
    else if (event.key === 'Home') next = Math.floor(current)
    else if (event.key === 'End') {
      next = SCROLL.salvatorStop + Math.round(current - SCROLL.salvatorStop)
    }

    if (next === null) return
    event.preventDefault()
    scrubTo(next, false)
  }

  // Percentage around the lap, for the visible readout.
  const percent = Math.round((readout * 100) / 5) * 5

  return (
    <div
      className={`scrollbar${dragging ? ' is-dragging' : ''}${
        disabled ? ' is-disabled' : ''
      }`}
      aria-hidden={disabled}
    >
      <span className="scrollbar__end scrollbar__end--top" aria-hidden="true">
        Эхлэл
      </span>
      <span
        className="scrollbar__end scrollbar__end--bottom"
        aria-hidden="true"
      >
        Salvator Mundi
      </span>

      <div
        ref={trackRef}
        className="scrollbar__track"
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label="Зочны замын байрлал"
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`Замын ${percent} хувь`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={handleKeyDown}
      >
        <div className="scrollbar__line" />
        <div ref={thumbRef} className="scrollbar__thumb">
          <span className="scrollbar__grip" />
        </div>
      </div>

      <span className="scrollbar__percent">{percent}%</span>
    </div>
  )
}
