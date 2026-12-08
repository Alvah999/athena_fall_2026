/**
 * Cheap capability probe, run once before mounting the R3F Canvas.
 * Returns false when a context cannot be created (older browsers,
 * disabled hardware acceleration, blocklisted GPUs, etc.).
 */
export function isWebGLAvailable() {
  if (typeof window === 'undefined') return false

  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    )
  } catch {
    return false
  }
}
