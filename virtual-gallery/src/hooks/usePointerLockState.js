import { useEffect, useState } from 'react'

/**
 * Tracks whether the document currently owns the pointer lock. The browser
 * releases the lock on Esc, so this is the single source of truth for the
 * start overlay, the centre dot, and whether walking is allowed.
 */
export function usePointerLockState() {
  const [locked, setLocked] = useState(
    () =>
      typeof document !== 'undefined' && document.pointerLockElement !== null,
  )

  useEffect(() => {
    const sync = () => setLocked(document.pointerLockElement !== null)

    sync()
    document.addEventListener('pointerlockchange', sync)
    return () => document.removeEventListener('pointerlockchange', sync)
  }, [])

  return locked
}
