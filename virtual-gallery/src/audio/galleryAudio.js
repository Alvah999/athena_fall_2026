/**
 * Sound for The Long Gallery.
 *
 * Two sources feed one master bus:
 *
 *   - Original, synthesised layers built in the browser with the Web Audio
 *     API: a soft door creak / air / thud for the entrance, a low room tone
 *     split into vestibule, hall and final-alcove zones, and quiet footsteps
 *     scheduled only while the visitor is actually walking.
 *   - Gymnopedie No. 1 by Erik Satie, in the arrangement and performance by
 *     Kevin MacLeod (incompetech.com), played from
 *     /audio/gymnopedie-no-1.mp3 under the Creative Commons Attribution 3.0
 *     licence. It loops quietly beneath the room tone. Attribution is shown in
 *     the gallery; the licence and source verification are recorded in
 *     docs/audio-verification.md.
 *
 * The engine stays completely silent (and never creates an AudioContext)
 * until `setEnabled(true)` is called from a user gesture. The whole visit is
 * fully usable with sound off, and the preference is remembered in
 * localStorage.
 */

import { ROTUNDA } from '../config/gallery'

const ZONES = [
  { gain: 0.055, cutoff: 250 }, // stone vestibule
  { gain: 0.07, cutoff: 380 }, // round hall
  { gain: 0.045, cutoff: 620 }, // final alcove, slightly airier
]

const SOUND_KEY = 'gallery-sound'
const MUSIC_SOURCE = '/audio/gymnopedie-no-1.mp3'
/** Quiet against the room tone; the master bus is 0.8. */
const MUSIC_GAIN = 0.13
const MUSIC_PAUSE_DELAY_MS = 500

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

const smoothstep = (edge0, edge1, value) => {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

let context = null
let master = null
let zoneGains = []
let noiseBuffer = null
let musicEl = null
let musicGain = null
let musicPauseTimer = 0
let enabled = false
let walking = false
let nextStepAt = 0
let schedulerId = 0
let lastWeights = null

/** The saved preference; sound is on unless the visitor turned it off. */
function getSavedEnabled() {
  try {
    return window.localStorage.getItem(SOUND_KEY) !== 'off'
  } catch {
    return true
  }
}

function saveEnabled(next) {
  try {
    window.localStorage.setItem(SOUND_KEY, next ? 'on' : 'off')
  } catch {
    // A blocked storage quota must not break the visit.
  }
}

function buildNoiseBuffer(ctx) {
  const frames = Math.floor(ctx.sampleRate * 4)
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < frames; i += 1) {
    const white = Math.random() * 2 - 1
    last = (last + 0.015 * white) / 1.015
    data[i] = clamp(last * 4, -1, 1)
  }
  return buffer
}

function tickSteps() {
  if (!enabled || !walking || !context || context.state !== 'running') return
  const now = context.currentTime
  if (now < nextStepAt) return
  playFootstep(now)
  nextStepAt = now + 0.44 + Math.random() * 0.08
}

function playFootstep(when) {
  if (!noiseBuffer || !master) return

  const source = context.createBufferSource()
  source.buffer = noiseBuffer
  source.playbackRate.value = 0.9 + Math.random() * 0.2

  const filter = context.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 170 + Math.random() * 50
  filter.Q.value = 0.9

  const gain = context.createGain()
  gain.gain.setValueAtTime(0.0001, when)
  gain.gain.exponentialRampToValueAtTime(0.05, when + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.16)

  source.connect(filter)
  filter.connect(gain)
  gain.connect(master)
  source.start(when)
  source.stop(when + 0.2)

  const thump = context.createOscillator()
  thump.type = 'sine'
  thump.frequency.setValueAtTime(72, when)
  thump.frequency.exponentialRampToValueAtTime(48, when + 0.09)

  const thumpGain = context.createGain()
  thumpGain.gain.setValueAtTime(0.035, when)
  thumpGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.12)

  thump.connect(thumpGain)
  thumpGain.connect(master)
  thump.start(when)
  thump.stop(when + 0.14)
}

function ensureContext() {
  if (context) return context
  const AudioContextClass =
    window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) return null

  context = new AudioContextClass()
  noiseBuffer = buildNoiseBuffer(context)

  const compressor = context.createDynamicsCompressor()
  compressor.threshold.value = -20
  compressor.knee.value = 18
  compressor.ratio.value = 4
  compressor.attack.value = 0.02
  compressor.release.value = 0.35

  master = context.createGain()
  master.gain.value = 0
  master.connect(compressor)
  compressor.connect(context.destination)

  zoneGains = ZONES.map((zone) => {
    const source = context.createBufferSource()
    source.buffer = noiseBuffer
    source.loop = true

    const filter = context.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = zone.cutoff
    filter.Q.value = 0.4

    const gain = context.createGain()
    gain.gain.value = 0

    source.connect(filter)
    filter.connect(gain)
    gain.connect(master)
    source.start()
    return gain
  })

  // The classical recording shares the master bus, so muting one fades both.
  try {
    musicEl = new Audio(MUSIC_SOURCE)
    musicEl.loop = true
    musicEl.preload = 'auto'
    const source = context.createMediaElementSource(musicEl)
    musicGain = context.createGain()
    musicGain.gain.value = 0
    source.connect(musicGain)
    musicGain.connect(master)
  } catch {
    // Very old browsers can refuse MediaElementSource; the synthesised room
    // tone still works on its own.
    musicEl = null
    musicGain = null
  }

  schedulerId = window.setInterval(tickSteps, 70)
  return context
}

function pauseMusicSoon() {
  window.clearTimeout(musicPauseTimer)
  if (!musicEl) return
  musicPauseTimer = window.setTimeout(() => {
    musicEl?.pause()
  }, MUSIC_PAUSE_DELAY_MS)
}

/** Creates/resumes audio from a user gesture and fades the bed in or out. */
function setEnabled(next) {
  enabled = Boolean(next)
  saveEnabled(enabled)

  if (!enabled) {
    walking = false
    if (context && master) {
      const now = context.currentTime
      master.gain.setTargetAtTime(0, now, 0.12)
      if (musicGain) musicGain.gain.setTargetAtTime(0, now, 0.12)
    }
    pauseMusicSoon()
    return
  }

  const ctx = ensureContext()
  if (!ctx) return
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  lastWeights = null

  window.clearTimeout(musicPauseTimer)
  const now = ctx.currentTime
  master.gain.setTargetAtTime(0.8, now, 0.25)

  if (musicEl && musicGain) {
    musicGain.gain.setTargetAtTime(MUSIC_GAIN, now, 0.4)
    const playing = musicEl.play()
    if (playing && typeof playing.catch === 'function') {
      playing.catch(() => {
        // Autoplay was refused; the next gesture will try again.
      })
    }
  }
}

/** Called every frame by PlayerRig; footsteps only sound while moving. */
function setWalking(active) {
  if (active === walking) return
  walking = active
  if (active && context) nextStepAt = context.currentTime + 0.08
}

/**
 * Crossfades the room tone between the vestibule, the round hall and the
 * final alcove using the live camera position. The alcove is selected by
 * angular distance from the niche, so it opens up on the last approach.
 */
function updateZone(position) {
  if (!enabled || !context || zoneGains.length === 0 || !position) return

  const z = position.z
  const vestibule = smoothstep(0.2, 1.4, z)

  const rawAngle = Math.atan2(position.x, z - ROTUNDA.centerZ)
  const difference = rawAngle - ROTUNDA.alcove.angle
  const angularDistance = Math.abs(
    Math.atan2(Math.sin(difference), Math.cos(difference)),
  )
  const alcove =
    (1 - smoothstep(0.12, 0.5, angularDistance)) * (1 - vestibule)
  const hall = Math.max(0, 1 - vestibule - alcove)

  const weights = [vestibule, hall, alcove]

  if (
    lastWeights &&
    weights.every(
      (weight, index) => Math.abs(weight - lastWeights[index]) < 0.01,
    )
  ) {
    return
  }
  lastWeights = weights

  const now = context.currentTime
  zoneGains.forEach((gain, index) => {
    gain.gain.setTargetAtTime(
      weights[index] * ZONES[index].gain,
      now,
      0.5,
    )
  })
}

/** Original bronze-door sequence: creak, moving air, then the leaves settle. */
function playEntrance() {
  if (!enabled) return
  const ctx = ensureContext()
  if (!ctx) return
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})

  const now = ctx.currentTime + 0.02

  // Air moving through the widening doorway.
  const air = ctx.createBufferSource()
  air.buffer = noiseBuffer
  const airFilter = ctx.createBiquadFilter()
  airFilter.type = 'lowpass'
  airFilter.frequency.setValueAtTime(260, now)
  airFilter.frequency.exponentialRampToValueAtTime(1500, now + 1.1)
  airFilter.frequency.exponentialRampToValueAtTime(380, now + 2.6)
  const airGain = ctx.createGain()
  airGain.gain.setValueAtTime(0.0001, now)
  airGain.gain.exponentialRampToValueAtTime(0.05, now + 0.5)
  airGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.7)
  air.connect(airFilter)
  airFilter.connect(airGain)
  airGain.connect(master)
  air.start(now)
  air.stop(now + 2.8)

  // Hinge creak: two slightly detuned low saws through a resonant band.
  ;[0, 7].forEach((detune, index) => {
    const creak = ctx.createOscillator()
    creak.type = 'sawtooth'
    creak.frequency.setValueAtTime(82 - index * 6, now)
    creak.frequency.linearRampToValueAtTime(58 - index * 4, now + 1.7)
    creak.detune.value = detune

    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.setValueAtTime(240, now)
    band.frequency.linearRampToValueAtTime(360, now + 0.8)
    band.frequency.linearRampToValueAtTime(190, now + 1.7)
    band.Q.value = 7

    const creakGain = ctx.createGain()
    creakGain.gain.setValueAtTime(0.0001, now)
    creakGain.gain.exponentialRampToValueAtTime(
      index === 0 ? 0.028 : 0.016,
      now + 0.35,
    )
    creakGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8)

    creak.connect(band)
    band.connect(creakGain)
    creakGain.connect(master)
    creak.start(now)
    creak.stop(now + 1.9)
  })

  // The leaves settle against their stops.
  const thud = ctx.createOscillator()
  thud.type = 'sine'
  thud.frequency.setValueAtTime(64, now + 1.85)
  thud.frequency.exponentialRampToValueAtTime(40, now + 2.15)
  const thudGain = ctx.createGain()
  thudGain.gain.setValueAtTime(0.0001, now + 1.85)
  thudGain.gain.exponentialRampToValueAtTime(0.16, now + 1.89)
  thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.5)
  thud.connect(thudGain)
  thudGain.connect(master)
  thud.start(now + 1.85)
  thud.stop(now + 2.55)
}

function dispose() {
  window.clearTimeout(musicPauseTimer)
  if (schedulerId) {
    window.clearInterval(schedulerId)
    schedulerId = 0
  }
  enabled = false
  walking = false
  if (musicEl) {
    musicEl.pause()
    musicEl.removeAttribute('src')
    musicEl.load()
  }
  musicEl = null
  musicGain = null
  if (context) {
    const closing = context
    closing.close().catch(() => {})
  }
  context = null
  master = null
  zoneGains = []
  noiseBuffer = null
  lastWeights = null
}

export const galleryAudio = {
  getSavedEnabled,
  setEnabled,
  setWalking,
  updateZone,
  playEntrance,
  dispose,
}
