#!/usr/bin/env node
/**
 * Standalone frame-time probe for the running dev preview.
 *
 * Loads the normal (non-capture) journey at `/?quality=high`, moves the scroll
 * progress to the middle of the experience, warms up, then samples
 * requestAnimationFrame intervals for a fixed window. Long tasks and
 * long-animation frames are observed from before app scripts run.
 *
 * Important limitation: rAF cadence measures the compositor's frame delivery,
 * not the WebGL renderer's internal draw rate. Renderer draw calls/triangles
 * come from `window.__journeyStats`, a read-only snapshot published by
 * `src/components/scene/SketchbookCanvas.tsx`. The probe reports the sample
 * when present and falls back to a clearly labelled "unavailable" note when
 * the hook is missing (e.g. a build predating it).
 *
 * Usage:
 *   node tools/perf-probe.mjs
 *   node tools/perf-probe.mjs --base http://127.0.0.1:3100 \
 *     --out docs/captures/qa --duration 6000 --warmup 2000
 *
 * Writes `qa-perf.json` and `qa-perf-p050.png`. Exits non-zero when the scene
 * never mounts, no frames are sampled, or the page throws.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const args = process.argv.slice(2);
function arg(name, fallback) {
  const index = args.indexOf(`--${name}`);
  return index === -1 ? fallback : args[index + 1];
}

const base = arg("base", "http://127.0.0.1:3100").replace(/\/+$/, "");
const outDir = path.resolve(arg("out", "docs/captures/qa"));
const durationMs = Number(arg("duration", 6000));
const warmupMs = Number(arg("warmup", 2000));
const targetProgress = Number(arg("progress", 0.5));

await mkdir(outDir, { recursive: true });

const pageErrors = [];
const consoleErrors = [];

const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
});
// Install observers before any application script runs.
await context.addInitScript(() => {
  window.__qaLongTasks = [];
  window.__qaLongAnimationFrames = [];
  window.__qaFrameTimes = [];
  window.__qaSampling = false;
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        window.__qaLongTasks.push({
          startTime: entry.startTime,
          duration: entry.duration,
          name: entry.name,
        });
      }
    }).observe({ entryTypes: ["longtask"] });
  } catch {
    // longtask unsupported
  }
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        window.__qaLongAnimationFrames.push({
          startTime: entry.startTime,
          duration: entry.duration,
          blockingDuration: entry.blockingDuration ?? null,
          renderStart: entry.renderStart ?? null,
        });
      }
    }).observe({ entryTypes: ["long-animation-frame"] });
  } catch {
    // LoAF unsupported
  }
});

const page = await context.newPage();
page.on("pageerror", (error) => pageErrors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") consoleErrors.push(message.text());
});

const result = {
  generatedAt: new Date().toISOString(),
  baseUrl: base,
  url: `${base}/?quality=high`,
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  durationMs,
  warmupMs,
  targetProgress,
};

let fatalError = null;

try {
  await page.goto(result.url, {
    waitUntil: "networkidle",
    timeout: 60_000,
  });
  await page.waitForSelector('[data-testid="scene-canvas"] canvas', {
    timeout: 20_000,
  });
  await page.waitForTimeout(1000);
  await page.evaluate(async () => {
    await document.fonts.ready;
    return true;
  });

  // Move the journey to the middle. The stage exposes damped `data-progress`.
  const move = await page.evaluate(async (target) => {
    const track = document.querySelector(".journey");
    const stage = document.querySelector('[data-testid="journey-stage"]');
    if (!(track instanceof HTMLElement) || !(stage instanceof HTMLElement)) {
      return { ok: false, reason: "journey track or stage missing" };
    }

    const hook = typeof window.__journeySetProgress === "function";
    if (hook) {
      window.__journeySetProgress(target);
    } else {
      const top = track.getBoundingClientRect().top + window.scrollY;
      const total = Math.max(1, track.offsetHeight - window.innerHeight);
      const html = document.documentElement;
      const previous = html.style.scrollBehavior;
      html.style.scrollBehavior = "auto";
      window.scrollTo(0, top + total * target);
      html.style.scrollBehavior = previous;
    }

    const start = performance.now();
    while (performance.now() - start < 10_000) {
      const progress = Number(stage.getAttribute("data-progress") ?? "0");
      if (Math.abs(progress - target) < 0.01) {
        return { ok: true, hook, progress, elapsedMs: performance.now() - start };
      }
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    return {
      ok: false,
      hook,
      reason: "progress did not settle",
      progress: Number(stage.getAttribute("data-progress") ?? "0"),
    };
  }, targetProgress);
  result.progressMove = move;

  if (!move.ok) {
    throw new Error(
      `Could not reach p=${targetProgress}: ${move.reason ?? "unknown"} (last ${move.progress})`,
    );
  }

  // Warm up without recording.
  await page.waitForTimeout(warmupMs);

  // Reset observers and start the sampler.
  await page.evaluate(() => {
    window.__qaLongTasks.length = 0;
    window.__qaLongAnimationFrames.length = 0;
    window.__qaFrameTimes.length = 0;
    window.__qaSampling = true;
    let last = performance.now();
    const tick = (now) => {
      if (!window.__qaSampling) return;
      window.__qaFrameTimes.push(now - last);
      last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  await page.waitForTimeout(durationMs);

  const sample = await page.evaluate(() => {
    window.__qaSampling = false;
    const canvas = document.querySelector(
      '[data-testid="scene-canvas"] canvas',
    );
    let webgl = null;
    if (canvas instanceof HTMLCanvasElement) {
      const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
      if (gl) {
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        webgl = {
          vendor: ext
            ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL)
            : gl.getParameter(gl.VENDOR),
          renderer: ext
            ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
            : gl.getParameter(gl.RENDERER),
          version: gl.getParameter(gl.VERSION),
        };
      }
    }
    const rect = canvas?.getBoundingClientRect();
    const memory = performance.memory
      ? {
          usedJSHeapSize: performance.memory.usedJSHeapSize,
          totalJSHeapSize: performance.memory.totalJSHeapSize,
          jsHeapSizeLimit: performance.memory.jsHeapSizeLimit,
        }
      : null;
    return {
      frames: window.__qaFrameTimes.slice(),
      longTasks: window.__qaLongTasks.slice(),
      longAnimationFrames: window.__qaLongAnimationFrames.slice(),
      stats: window.__journeyStats ?? null,
      hook: typeof window.__journeySetProgress === "function",
      visibility: document.visibilityState,
      devicePixelRatio: window.devicePixelRatio,
      canvas: canvas
        ? {
            pixelWidth: canvas.width,
            pixelHeight: canvas.height,
            cssWidth: rect?.width ?? null,
            cssHeight: rect?.height ?? null,
          }
        : null,
      webgl,
      memory,
      progress: Number(
        document
          .querySelector('[data-testid="journey-stage"]')
          ?.getAttribute("data-progress") ?? "0",
      ),
    };
  });

  // Dev-only Next.js overlay badge must not pollute QA artifacts.
  await page.addStyleTag({
    content: "nextjs-portal{display:none !important}",
  });

  await page.screenshot({
    path: path.join(outDir, "qa-perf-p050.png"),
    animations: "disabled",
    caret: "hide",
  });

  const frames = sample.frames.filter(
    (value) => Number.isFinite(value) && value > 0,
  );
  if (frames.length === 0) throw new Error("No animation frames were sampled");

  const sorted = [...frames].sort((a, b) => a - b);
  const total = frames.reduce((sum, value) => sum + value, 0);
  const averageFrameMs = total / frames.length;
  const averageFps = 1000 / averageFrameMs;
  const percentile = (fraction) => {
    const index = Math.min(
      sorted.length - 1,
      Math.max(0, Math.ceil(sorted.length * fraction) - 1),
    );
    return sorted[index];
  };
  const slowestCount = Math.max(1, Math.ceil(sorted.length * 0.01));
  // `sorted` is ascending, so the slowest intervals are at the end.
  const slowestAverage =
    sorted.slice(-slowestCount).reduce((sum, value) => sum + value, 0) /
    slowestCount;

  const longTasks = sample.longTasks;
  const totalBlockingTime = longTasks.reduce(
    (sum, task) => sum + Math.max(0, task.duration - 50),
    0,
  );
  const longAnimationFrames = sample.longAnimationFrames;
  const totalLoafBlocking = longAnimationFrames.reduce(
    (sum, frame) => sum + (frame.blockingDuration ?? 0),
    0,
  );

  result.measured = {
    sampledFrames: frames.length,
    sampledWallMs: total,
    averageFrameMs,
    averageFps,
    onePercentLowFps: 1000 / slowestAverage,
    onePercentLowFrameMs: slowestAverage,
    slowestFrameMs: sorted[sorted.length - 1],
    p95FrameMs: percentile(0.95),
    p99FrameMs: percentile(0.99),
    framesOver33ms: frames.filter((value) => value > 33.4).length,
    framesOver50ms: frames.filter((value) => value > 50).length,
    longTaskCount: longTasks.length,
    longestTaskMs: longTasks.reduce(
      (max, task) => Math.max(max, task.duration),
      0,
    ),
    totalBlockingTimeMs: totalBlockingTime,
    longAnimationFrameCount: longAnimationFrames.length,
    totalLoafBlockingMs: totalLoafBlocking,
    definition:
      "1% low = 1000 / mean of the slowest 1% of sampled rAF intervals; FPS is rAF cadence, not renderer draw rate",
  };
  result.environment = {
    webgl: sample.webgl,
    canvas: sample.canvas,
    devicePixelRatio: sample.devicePixelRatio,
    visibility: sample.visibility,
    progress: sample.progress,
    captureHookAvailable: sample.hook,
    memory: sample.memory,
  };

  if (sample.stats) {
    result.rendererTelemetry = {
      available: true,
      stats: sample.stats,
    };
  } else {
    result.rendererTelemetry = {
      available: false,
      reason:
        "window.__journeyStats is declared in src/types/window.d.ts but is not populated at runtime; renderer draw calls, triangles, geometries and textures cannot be measured.",
      recommendedPatch:
        "Owner: orchestrator. In WorldScene, sample renderer.info at most once per second (inside useFrame with a timer) and publish read-only values: window.__journeyStats = { fps: <rAF-derived>, drawCalls: gl.info.render.calls, triangles: gl.info.render.triangles, geometries: gl.info.memory.geometries, textures: gl.info.memory.textures, updatedAt: new Date().toISOString() }. Expose no mutators and keep it behind the existing dev/capture conditions if preferred.",
    };
  }

  result.consoleErrors = [...new Set(consoleErrors)];
  result.pageErrors = [...new Set(pageErrors)];
} catch (error) {
  fatalError = error instanceof Error ? error.message : String(error);
  result.fatalError = fatalError;
  result.consoleErrors = [...new Set(consoleErrors)];
  result.pageErrors = [...new Set(pageErrors)];
} finally {
  await context.close();
  await browser.close();
}

const failed =
  Boolean(fatalError) ||
  !result.measured ||
  pageErrors.length > 0;

result.summary = {
  pass: !failed,
  failureReasons: [
    ...(fatalError ? [fatalError] : []),
    ...(result.measured ? [] : ["no frame measurement was produced"]),
    ...(pageErrors.length
      ? [`${pageErrors.length} page error(s): ${pageErrors.join(" | ")}`]
      : []),
  ],
};

await writeFile(
  path.join(outDir, "qa-perf.json"),
  `${JSON.stringify(result, null, 2)}\n`,
  "utf8",
);

const lines = [
  "Beyond the Sketchbook — performance probe",
  `Generated: ${result.generatedAt}`,
  `URL: ${result.url}`,
  `Viewport: 1440x900 @1x, quality=high, target p=${targetProgress}`,
  `Renderer: ${result.environment?.webgl ? `${result.environment.webgl.renderer} / ${result.environment.webgl.vendor}` : "unknown"}`,
  `Canvas: ${result.environment?.canvas ? `${result.environment.canvas.pixelWidth}x${result.environment.canvas.pixelHeight} backing, ${result.environment.canvas.cssWidth}x${result.environment.canvas.cssHeight} CSS` : "unknown"}`,
  `Page visibility: ${result.environment?.visibility ?? "unknown"}; DPR ${result.environment?.devicePixelRatio ?? "unknown"}`,
  "",
];
if (result.measured) {
  const measured = result.measured;
  lines.push(
    `Average: ${measured.averageFps.toFixed(1)} FPS (${measured.averageFrameMs.toFixed(2)} ms/frame)`,
    `1% low: ${measured.onePercentLowFps.toFixed(1)} FPS (${measured.onePercentLowFrameMs.toFixed(2)} ms mean of slowest 1%)`,
    `p95 frame: ${measured.p95FrameMs.toFixed(2)} ms; p99: ${measured.p99FrameMs.toFixed(2)} ms; worst: ${measured.slowestFrameMs.toFixed(2)} ms`,
    `Frames >33.4 ms: ${measured.framesOver33ms}; >50 ms: ${measured.framesOver50ms}`,
    `Long tasks: ${measured.longTaskCount} (longest ${measured.longestTaskMs.toFixed(0)} ms, total blocking ${measured.totalBlockingTimeMs.toFixed(0)} ms)`,
    `Long animation frames: ${measured.longAnimationFrameCount} (blocking ${measured.totalLoafBlockingMs.toFixed(0)} ms)`,
    `Sampled ${measured.sampledFrames} frames over ${(measured.sampledWallMs / 1000).toFixed(2)} s after ${warmupMs} ms warmup`,
  );
} else {
  lines.push("No measurement produced.");
}
lines.push(
  "",
  result.rendererTelemetry?.available
    ? `Renderer telemetry: available (${JSON.stringify(result.rendererTelemetry.stats)})`
    : "Renderer telemetry: UNAVAILABLE — window.__journeyStats is typed but not populated; draw calls/triangles cannot be reported. A read-only hook patch is recommended for the orchestrator (see qa-perf.json).",
  `Console errors: ${result.consoleErrors?.length ?? 0}`,
  `Page errors: ${result.pageErrors?.length ?? 0}`,
  "",
  `Overall: ${result.summary.pass ? "PASS (measurement captured)" : "FAIL"}`,
  ...result.summary.failureReasons.map((reason) => `- ${reason}`),
);

console.log(lines.join("\n"));
console.log(`\nArtifacts: ${outDir}`);
process.exitCode = failed ? 1 : 0;
