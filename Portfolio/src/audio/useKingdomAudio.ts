"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { smoothstep } from "@/lib/motion";

/**
 * Optional, synthesized kingdom ambience. Nothing is loaded from disk or the
 * network: wind, pad, chimes and the ending campfire crackle are all generated
 * with the WebAudio API.
 *
 * Sound is muted by default. The context is never created during render, on
 * mount, or as a side effect of restoring a stored preference: it is created
 * only from the explicit toggle, or from a one-time pointerdown/keydown when
 * the visitor had already enabled sound earlier in this browser session.
 */

const STORAGE_KEY = "kh_sound_v1";
const MASTER_LEVEL = 0.12;
const CHIME_NOTES: readonly number[] = [440, 523.25, 659.25, 783.99, 880];

type AudioContextConstructor = typeof AudioContext;

type AudioEngine = {
  context: AudioContext;
  master: GainNode;
  chimeBus: GainNode;
  crackleGain: GainNode;
  chimeTick: number | null;
  crackleTick: number | null;
  nodes: AudioNode[];
  sources: AudioScheduledSourceNode[];
  voices: Set<OscillatorNode>;
};

function getAudioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === "undefined") return null;
  const legacy = window as Window & {
    webkitAudioContext?: AudioContextConstructor;
  };
  const constructor = window.AudioContext ?? legacy.webkitAudioContext;
  return typeof constructor === "function" ? constructor : null;
}

function readStoredEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) === "on";
  } catch {
    return false;
  }
}

function writeStoredEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, enabled ? "on" : "off");
  } catch {
    // Private-mode storage can be unavailable; sound still works this page.
  }
}

/** The stage owns the canonical progress attribute; the ending is p ≥ .9. */
function readEndingProgress(): number {
  if (typeof document === "undefined") return 0;
  const stage = document.querySelector<HTMLElement>("[data-progress]");
  if (!stage) return 0;
  const raw = Number.parseFloat(stage.dataset.progress ?? "0");
  if (!Number.isFinite(raw)) return 0;
  return Math.min(1, Math.max(0, raw));
}

/** Loop-safe, gently smoothed noise. The seam is crossfaded, not gated. */
function createWindBuffer(context: AudioContext): AudioBuffer {
  const seconds = 2.4;
  const length = Math.floor(context.sampleRate * seconds);
  const fadeLength = Math.floor(context.sampleRate * 0.25);
  const source = context.createBuffer(
    1,
    length + fadeLength,
    context.sampleRate,
  );
  const sourceData = source.getChannelData(0);
  let smoothed = 0;
  for (let i = 0; i < sourceData.length; i += 1) {
    smoothed =
      smoothed * 0.96 + (Math.random() * 2 - 1) * 0.04;
    sourceData[i] = smoothed * 3.2;
  }
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = sourceData[i];
  for (let i = 0; i < fadeLength; i += 1) {
    const mix = i / fadeLength;
    data[i] = sourceData[i] * mix + sourceData[length + i] * (1 - mix);
  }
  return buffer;
}

/** Sparse synthetic pops for the fire. Tiny fades keep the loop seamless. */
function createCrackleBuffer(context: AudioContext): AudioBuffer {
  const seconds = 4;
  const length = Math.floor(context.sampleRate * seconds);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * 0.01;
  }
  let cursor = Math.floor(context.sampleRate * 0.12);
  while (cursor < length - 1024) {
    cursor += Math.floor(
      context.sampleRate * (0.035 + Math.random() * 0.22),
    );
    if (cursor >= length - 1024) break;
    const burst = Math.max(
      12,
      Math.floor(context.sampleRate * (0.002 + Math.random() * 0.009)),
    );
    const amplitude = 0.18 + Math.random() * 0.55;
    for (let j = 0; j < burst && cursor + j < length; j += 1) {
      const decay = Math.exp(-j / Math.max(1, burst * 0.3));
      data[cursor + j] += (Math.random() * 2 - 1) * amplitude * decay;
    }
  }
  const fade = Math.max(1, Math.floor(context.sampleRate * 0.02));
  for (let i = 0; i < fade; i += 1) {
    const mix = i / fade;
    data[i] *= mix;
    data[length - 1 - i] *= mix;
  }
  return buffer;
}

function createEngine(context: AudioContext): AudioEngine {
  const master = context.createGain();
  master.gain.value = 0;
  master.connect(context.destination);

  const nodes: AudioNode[] = [master];
  const sources: AudioScheduledSourceNode[] = [];
  const voices = new Set<OscillatorNode>();

  // Wind bed: a loop of soft noise, lowpassed and slowly breathed by an LFO.
  const windSource = context.createBufferSource();
  windSource.buffer = createWindBuffer(context);
  windSource.loop = true;
  const windFilter = context.createBiquadFilter();
  windFilter.type = "lowpass";
  windFilter.frequency.value = 430;
  windFilter.Q.value = 0.55;
  const windGain = context.createGain();
  windGain.gain.value = 0.18;
  windSource.connect(windFilter);
  windFilter.connect(windGain);
  windGain.connect(master);
  windSource.start();
  sources.push(windSource);
  nodes.push(windSource, windFilter, windGain);

  const windLfo = context.createOscillator();
  windLfo.type = "sine";
  windLfo.frequency.value = 0.08;
  const windLfoGain = context.createGain();
  windLfoGain.gain.value = 140;
  windLfo.connect(windLfoGain);
  windLfoGain.connect(windFilter.frequency);
  windLfo.start();
  sources.push(windLfo);
  nodes.push(windLfo, windLfoGain);

  // Soft pad: three detuned voices through one lowpass, under a slow filter
  // drift so the chord never feels like a frozen test tone.
  const padFilter = context.createBiquadFilter();
  padFilter.type = "lowpass";
  padFilter.frequency.value = 640;
  padFilter.Q.value = 0.5;
  const padGain = context.createGain();
  padGain.gain.value = 0.05;
  padFilter.connect(padGain);
  padGain.connect(master);
  nodes.push(padFilter, padGain);

  const padVoices: ReadonlyArray<readonly [number, OscillatorType, number]> = [
    [110, "sine", -6],
    [164.81, "triangle", 5],
    [220, "sine", 9],
  ];
  for (let i = 0; i < padVoices.length; i += 1) {
    const [frequency, type, detune] = padVoices[i];
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    oscillator.detune.value = detune;
    oscillator.connect(padFilter);
    oscillator.start();
    sources.push(oscillator);
    nodes.push(oscillator);
  }

  const padLfo = context.createOscillator();
  padLfo.type = "sine";
  padLfo.frequency.value = 0.05;
  const padLfoGain = context.createGain();
  padLfoGain.gain.value = 150;
  padLfo.connect(padLfoGain);
  padLfoGain.connect(padFilter.frequency);
  padLfo.start();
  sources.push(padLfo);
  nodes.push(padLfo, padLfoGain);

  // Chimes share one small echo; each pluck is a short sine voice.
  const chimeBus = context.createGain();
  chimeBus.gain.value = 0.9;
  chimeBus.connect(master);
  const chimeDelay = context.createDelay(0.6);
  chimeDelay.delayTime.value = 0.27;
  const chimeFeedback = context.createGain();
  chimeFeedback.gain.value = 0.2;
  const chimeWet = context.createGain();
  chimeWet.gain.value = 0.3;
  chimeBus.connect(chimeDelay);
  chimeDelay.connect(chimeFeedback);
  chimeFeedback.connect(chimeDelay);
  chimeDelay.connect(chimeWet);
  chimeWet.connect(master);
  nodes.push(chimeBus, chimeDelay, chimeFeedback, chimeWet);

  // Crackle bed: silent until the progress poll sees the ending campfire.
  const crackleSource = context.createBufferSource();
  crackleSource.buffer = createCrackleBuffer(context);
  crackleSource.loop = true;
  const crackleFilter = context.createBiquadFilter();
  crackleFilter.type = "bandpass";
  crackleFilter.frequency.value = 1100;
  crackleFilter.Q.value = 0.7;
  const crackleGain = context.createGain();
  crackleGain.gain.value = 0;
  crackleSource.connect(crackleFilter);
  crackleFilter.connect(crackleGain);
  crackleGain.connect(master);
  crackleSource.start();
  sources.push(crackleSource);
  nodes.push(crackleSource, crackleFilter, crackleGain);

  return {
    context,
    master,
    chimeBus,
    crackleGain,
    chimeTick: null,
    crackleTick: null,
    nodes,
    sources,
    voices,
  };
}

function rampMaster(
  engine: AudioEngine,
  target: number,
  seconds: number,
): void {
  const now = engine.context.currentTime;
  const gain = engine.master.gain;
  gain.cancelScheduledValues(now);
  gain.setValueAtTime(gain.value, now);
  gain.linearRampToValueAtTime(target, now + Math.max(0.01, seconds));
}

function playChime(engine: AudioEngine): void {
  if (engine.context.state !== "running") return;
  const now = engine.context.currentTime + 0.04;
  const oscillator = engine.context.createOscillator();
  oscillator.type = "sine";
  const note = CHIME_NOTES[Math.floor(Math.random() * CHIME_NOTES.length)];
  oscillator.frequency.setValueAtTime(note, now);
  const gain = engine.context.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.05, now + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);
  oscillator.connect(gain);
  gain.connect(engine.chimeBus);
  engine.voices.add(oscillator);
  oscillator.onended = () => {
    engine.voices.delete(oscillator);
    try {
      oscillator.disconnect();
    } catch {
      // Already disconnected during teardown.
    }
    try {
      gain.disconnect();
    } catch {
      // Already disconnected during teardown.
    }
  };
  oscillator.start(now);
  oscillator.stop(now + 2.0);
}

function startChimeInterval(engine: AudioEngine): void {
  if (engine.chimeTick !== null) return;
  if (typeof window === "undefined") return;
  engine.chimeTick = window.setInterval(() => {
    if (engine.context.state !== "running") return;
    if (Math.random() < 0.7) playChime(engine);
  }, 5200);
}

function updateCrackle(engine: AudioEngine): void {
  const presence = smoothstep(0.9, 0.96, readEndingProgress());
  const now = engine.context.currentTime;
  engine.crackleGain.gain.setTargetAtTime(
    presence * 0.12,
    now,
    0.3,
  );
}

function startCrackleInterval(engine: AudioEngine): void {
  if (engine.crackleTick !== null) return;
  if (typeof window === "undefined") return;
  const tick = () => {
    if (engine.context.state !== "running") return;
    updateCrackle(engine);
  };
  tick();
  engine.crackleTick = window.setInterval(tick, 260);
}

export function useKingdomAudio(): {
  supported: boolean;
  enabled: boolean;
  toggle: () => void;
  started: boolean;
} {
  const engineRef = useRef<AudioEngine | null>(null);
  const enabledRef = useRef(false);
  const gestureCleanupRef = useRef<(() => void) | null>(null);
  const suspendTimerRef = useRef<number | null>(null);
  const [supported, setSupported] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [started, setStarted] = useState(false);

  const startAudio = useCallback((): boolean => {
    if (!enabledRef.current) return false;
    const Constructor = getAudioContextConstructor();
    if (!Constructor) return false;

    if (suspendTimerRef.current !== null) {
      window.clearTimeout(suspendTimerRef.current);
      suspendTimerRef.current = null;
    }

    let engine = engineRef.current;
    if (!engine) {
      let created: AudioContext | null = null;
      try {
        created = new Constructor();
        engine = createEngine(created);
      } catch {
        if (created) {
          void created.close().catch(() => {});
        }
        return false;
      }
      engineRef.current = engine;
      setStarted(true);
    }

    if (engine.context.state === "suspended") {
      void engine.context.resume().catch(() => {});
    }
    rampMaster(engine, MASTER_LEVEL, 1.8);
    startChimeInterval(engine);
    startCrackleInterval(engine);
    return true;
  }, []);

  const stopAudio = useCallback((): void => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.chimeTick !== null) {
      window.clearInterval(engine.chimeTick);
      engine.chimeTick = null;
    }
    if (engine.crackleTick !== null) {
      window.clearInterval(engine.crackleTick);
      engine.crackleTick = null;
    }
    rampMaster(engine, 0, 0.4);
    if (suspendTimerRef.current !== null) {
      window.clearTimeout(suspendTimerRef.current);
    }
    suspendTimerRef.current = window.setTimeout(() => {
      suspendTimerRef.current = null;
      if (enabledRef.current) return;
      const current = engineRef.current;
      if (!current) return;
      void current.context.suspend().catch(() => {});
    }, 520);
  }, []);

  const toggle = useCallback((): void => {
    if (!getAudioContextConstructor()) {
      setSupported(false);
      return;
    }
    const removeGesture = gestureCleanupRef.current;
    if (removeGesture) {
      removeGesture();
      gestureCleanupRef.current = null;
    }

    const next = !enabledRef.current;
    enabledRef.current = next;
    setEnabled(next);
    writeStoredEnabled(next);

    if (next) {
      if (!startAudio()) {
        enabledRef.current = false;
        setEnabled(false);
        writeStoredEnabled(false);
      }
    } else {
      stopAudio();
    }
  }, [startAudio, stopAudio]);

  useEffect(() => {
    const Constructor = getAudioContextConstructor();
    setSupported(Constructor !== null);
    if (!Constructor) return;
    if (!readStoredEnabled()) return;

    enabledRef.current = true;
    setEnabled(true);

    const removeListeners = () => {
      window.removeEventListener("pointerdown", onGesture);
      window.removeEventListener("keydown", onGesture);
      if (gestureCleanupRef.current === removeListeners) {
        gestureCleanupRef.current = null;
      }
    };

    const onGesture = (event: Event) => {
      if (!enabledRef.current) return;
      if (
        event.target instanceof Element &&
        event.target.closest(".sound-toggle")
      ) {
        return;
      }
      removeListeners();
      if (!startAudio()) {
        enabledRef.current = false;
        setEnabled(false);
        writeStoredEnabled(false);
      }
    };

    gestureCleanupRef.current = removeListeners;
    window.addEventListener("pointerdown", onGesture, { passive: true });
    window.addEventListener("keydown", onGesture);
    return removeListeners;
  }, [startAudio]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const onVisibilityChange = () => {
      const engine = engineRef.current;
      if (!engine) return;
      if (document.hidden) {
        void engine.context.suspend().catch(() => {});
      } else if (enabledRef.current) {
        void engine.context.resume().catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);

  useEffect(() => {
    return () => {
      const removeGesture = gestureCleanupRef.current;
      if (removeGesture) {
        removeGesture();
        gestureCleanupRef.current = null;
      }
      if (suspendTimerRef.current !== null) {
        window.clearTimeout(suspendTimerRef.current);
        suspendTimerRef.current = null;
      }
      const engine = engineRef.current;
      engineRef.current = null;
      enabledRef.current = false;
      if (!engine) return;

      if (engine.chimeTick !== null) window.clearInterval(engine.chimeTick);
      if (engine.crackleTick !== null) {
        window.clearInterval(engine.crackleTick);
      }
      engine.voices.forEach((voice) => {
        try {
          voice.stop();
        } catch {
          // Already stopped.
        }
      });
      engine.voices.clear();
      engine.sources.forEach((source) => {
        try {
          source.stop();
        } catch {
          // Already stopped.
        }
      });
      engine.nodes.forEach((node) => {
        try {
          node.disconnect();
        } catch {
          // Already disconnected.
        }
      });
      void engine.context.close().catch(() => {});
    };
  }, []);

  return { supported, enabled, toggle, started };
}
