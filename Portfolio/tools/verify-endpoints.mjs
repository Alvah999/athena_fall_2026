#!/usr/bin/env node
/**
 * Standalone endpoint + forward/reverse parity verifier.
 *
 * Opens the running dev preview at `/?capture=1&quality=high`, which exposes
 * `window.__journeySetProgress(p)` and disables ambient motion. Screenshots are
 * taken at p=0, p=1, p=0 again (same page, no reload) and at nine checkpoints
 * in a forward pass and again in a reverse pass.
 *
 * PNG comparison is dependency-free: the PNG buffers are turned into data URLs
 * and decoded in a blank browser page with a 2D canvas. No pngjs/pixelmatch.
 *
 * Usage:
 *   node tools/verify-endpoints.mjs
 *   node tools/verify-endpoints.mjs --base http://127.0.0.1:3100 \
 *     --out docs/captures/qa --width 1440 --height 900 --settle 320
 *
 * Outputs `qa-*.png`, `qa-endpoints.json` and `qa-endpoints-summary.txt`
 * under `docs/captures/qa/`. Exits non-zero when an endpoint/parity comparison
 * fails, or when the page throws, logs a console error, or falls back from
 * WebGL.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const args = process.argv.slice(2);
function arg(name, fallback) {
  const index = args.indexOf(`--${name}`);
  return index === -1 ? fallback : args[index + 1];
}

const base = arg("base", "http://127.0.0.1:3100").replace(/\/+$/, "");
const outDir = path.resolve(arg("out", "docs/captures/qa"));
const width = Number(arg("width", 1440));
const height = Number(arg("height", 900));
const settleMs = Number(arg("settle", 320));

/** Endpoint threshold: ambient off and DPR forced to 1 in capture mode. */
const MAX_PCT_DIFF = 0.15;
const MAX_MEAN_DELTA = 1.0;
/** Forward and reverse checkpoints (endpoints are verified separately). */
const CHECKPOINTS = [0.08, 0.18, 0.28, 0.35, 0.5, 0.65, 0.78, 0.9, 0.96];

const pad = (value) => String(Math.round(value * 100)).padStart(3, "0");

await mkdir(outDir, { recursive: true });

const consoleErrors = [];
const pageErrors = [];
const failedRequests = [];

/**
 * The dev server's HMR WebSocket currently answers the upgrade with an invalid
 * HTTP response, so the browser logs a handshake error on every load. That is
 * infrastructure noise, not an application error: record it, but do not fail
 * the run on it. Every other console error is treated as a failure.
 */
function isInfrastructureConsoleError(text) {
  return (
    text.includes("/_next/hmr") &&
    text.includes("WebSocket connection") &&
    text.includes("failed")
  );
}
const comparisons = [];
const screenshots = {};

const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: 1,
  reducedMotion: "no-preference",
});
const page = await context.newPage();
const diffPage = await context.newPage();

page.on("pageerror", (error) => pageErrors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") consoleErrors.push(message.text());
});
page.on("requestfailed", (request) => {
  failedRequests.push({
    url: request.url(),
    failure: request.failure()?.errorText ?? "unknown",
  });
});

const runtime = {
  url: `${base}/?capture=1&quality=high`,
  canvasFound: false,
  fallbackFound: false,
  hookAvailable: false,
  webgl: null,
};

let fatalError = null;

async function setProgress(progress) {
  await page.evaluate(
    (value) => window.__journeySetProgress?.(value),
    progress,
  );
  // Let React commit the HUD update and the renderer draw two frames.
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      }),
  );
  await page.waitForTimeout(settleMs);
}

async function screenshot(name) {
  const file = path.join(outDir, `qa-${name}.png`);
  await page.screenshot({
    path: file,
    animations: "disabled",
    caret: "hide",
  });
  const key = name;
  screenshots[key] = path.basename(file);
  return file;
}

/**
 * Compare two PNG files in a blank page's canvas and return per-pixel stats.
 * `diffPixels` counts any pixel with at least one channel different. The same
 * pixel is also counted at a >2 channel tolerance so anti-aliasing noise can be
 * judged separately; pass/fail uses the strict count, matching the contract.
 */
async function compare(aFile, bFile, meta = {}) {
  const [a, b] = await Promise.all([
    readFile(aFile),
    readFile(bFile),
  ]);

  const stats = await diffPage.evaluate(
    async ({ aBase64, bBase64 }) => {
      function load(source) {
        return new Promise((resolve, reject) => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.onerror = () => reject(new Error("PNG decode failed"));
          image.src = `data:image/png;base64,${source}`;
        });
      }

      const [imageA, imageB] = await Promise.all([
        load(aBase64),
        load(bBase64),
      ]);

      if (
        imageA.width !== imageB.width ||
        imageA.height !== imageB.height
      ) {
        return {
          sizeMismatch: true,
          widthA: imageA.width,
          heightA: imageA.height,
          widthB: imageB.width,
          heightB: imageB.height,
        };
      }

      const w = imageA.width;
      const h = imageA.height;
      const canvasA = document.createElement("canvas");
      const canvasB = document.createElement("canvas");
      canvasA.width = canvasB.width = w;
      canvasA.height = canvasB.height = h;
      const contextA = canvasA.getContext("2d", { willReadFrequently: true });
      const contextB = canvasB.getContext("2d", { willReadFrequently: true });
      if (!contextA || !contextB) {
        throw new Error("2D canvas unavailable");
      }
      contextA.drawImage(imageA, 0, 0);
      contextB.drawImage(imageB, 0, 0);
      const dataA = contextA.getImageData(0, 0, w, h).data;
      const dataB = contextB.getImageData(0, 0, w, h).data;

      const totalPixels = w * h;
      let diffPixels = 0;
      let diffPixelsOver2 = 0;
      let sumDelta = 0;
      let maxDelta = 0;

      for (let i = 0; i < dataA.length; i += 4) {
        const dr = Math.abs(dataA[i] - dataB[i]);
        const dg = Math.abs(dataA[i + 1] - dataB[i + 1]);
        const db = Math.abs(dataA[i + 2] - dataB[i + 2]);
        const pixelMax = Math.max(dr, dg, db);
        sumDelta += dr + dg + db;
        if (pixelMax > maxDelta) maxDelta = pixelMax;
        if (pixelMax > 0) diffPixels += 1;
        if (pixelMax > 2) diffPixelsOver2 += 1;
      }

      return {
        sizeMismatch: false,
        width: w,
        height: h,
        totalPixels,
        diffPixels,
        diffPixelsOver2,
        pctDiff: (diffPixels / totalPixels) * 100,
        pctDiffOver2: (diffPixelsOver2 / totalPixels) * 100,
        meanDelta: sumDelta / (totalPixels * 3),
        maxDelta,
      };
    },
    {
      aBase64: a.toString("base64"),
      bBase64: b.toString("base64"),
    },
  );

  const pass =
    !stats.sizeMismatch &&
    stats.pctDiff !== undefined &&
    stats.pctDiff <= MAX_PCT_DIFF &&
    stats.meanDelta < MAX_MEAN_DELTA;

  const record = {
    ...meta,
    a: path.basename(aFile),
    b: path.basename(bFile),
    ...stats,
    pass,
  };
  comparisons.push(record);
  return record;
}

try {
  await page.goto(runtime.url, {
    waitUntil: "networkidle",
    timeout: 60_000,
  });
  await page.waitForFunction(
    () => typeof window.__journeySetProgress === "function",
    undefined,
    { timeout: 20_000 },
  );
  runtime.hookAvailable = true;
  await page.waitForSelector('[data-testid="scene-canvas"] canvas', {
    timeout: 20_000,
  });
  runtime.canvasFound = true;
  await page.evaluate(async () => {
    await document.fonts.ready;
    return true;
  });
  await page.waitForTimeout(800);

  runtime.fallbackFound =
    (await page.locator('[data-testid="scene-fallback"]').count()) > 0;

  runtime.webgl = await page.evaluate(() => {
    const canvas = document.querySelector(
      '[data-testid="scene-canvas"] canvas',
    );
    if (!(canvas instanceof HTMLCanvasElement)) return null;
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!gl) return null;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    return {
      vendor: ext
        ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL)
        : gl.getParameter(gl.VENDOR),
      renderer: ext
        ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
        : gl.getParameter(gl.RENDERER),
      version: gl.getParameter(gl.VERSION),
    };
  });

  // The HUD deliberately carries chapter-specific copy and controls, so scene
  // parity is measured with the overlay hidden (same convention as the clean
  // captures). CSS animation is frozen for deterministic screenshots.
  await page.addStyleTag({
    content: [
      ".journey-hud{display:none !important}",
      // Dev-only Next.js overlay badge must not pollute QA artifacts.
      "nextjs-portal{display:none !important}",
      "*{animation:none !important;transition:none !important;caret-color:transparent !important}",
    ].join("\n"),
  });

  await diffPage.goto("about:blank");

  // Endpoint sequence, same page, no reload.
  await setProgress(0);
  const p0Start = await screenshot("endpoint-p0-start");

  await setProgress(1);
  const p1 = await screenshot("endpoint-p1");

  await setProgress(0);
  const p0Return = await screenshot("endpoint-p0-return");

  // Forward pass.
  const forward = {};
  for (const progress of CHECKPOINTS) {
    await setProgress(progress);
    forward[progress] = await screenshot(`fwd-${pad(progress)}`);
  }

  // Reverse pass, same page, from p=1 down.
  await setProgress(1);
  const reverse = {};
  for (const progress of [...CHECKPOINTS].reverse()) {
    await setProgress(progress);
    reverse[progress] = await screenshot(`rev-${pad(progress)}`);
  }

  await setProgress(0);
  const p0Reverse = await screenshot("endpoint-p0-reverse");

  await compare(p0Start, p1, {
    id: "endpoint-p0-vs-p1",
    kind: "endpoint",
    note: "p=0 and p=1 must be numerically identical (HUD hidden)",
  });
  await compare(p0Start, p0Return, {
    id: "endpoint-p0-vs-p0-return",
    kind: "endpoint",
    note: "p=0 after visiting p=1, same page and no reload",
  });
  await compare(p0Start, p0Reverse, {
    id: "endpoint-p0-vs-p0-after-reverse",
    kind: "endpoint",
    note: "p=0 after the full reverse pass",
  });

  for (const progress of CHECKPOINTS) {
    await compare(forward[progress], reverse[progress], {
      id: `checkpoint-${pad(progress)}`,
      kind: "checkpoint",
      progress,
      note: "forward pass vs reverse pass at the same p",
    });
  }
} catch (error) {
  fatalError = error instanceof Error ? error.message : String(error);
  // Keep visual evidence of whatever state the page reached before failing.
  try {
    if (!page.isClosed()) {
      await page.screenshot({
        path: path.join(outDir, "qa-endpoints-failure.png"),
        animations: "disabled",
        caret: "hide",
      });
    }
  } catch {
    // The page may already be gone; the JSON report still records the error.
  }
} finally {
  await context.close();
  await browser.close();
}

const endpointComparisons = comparisons.filter(
  (comparison) => comparison.kind === "endpoint",
);
const checkpointComparisons = comparisons.filter(
  (comparison) => comparison.kind === "checkpoint",
);
const failedComparisons = comparisons.filter((comparison) => !comparison.pass);
const uniquePageErrors = [...new Set(pageErrors)];
const uniqueConsoleErrors = [...new Set(consoleErrors)];
const infrastructureConsoleErrors = uniqueConsoleErrors.filter(
  isInfrastructureConsoleError,
);
const applicationConsoleErrors = uniqueConsoleErrors.filter(
  (text) => !isInfrastructureConsoleError(text),
);
const failureReasons = [];

if (fatalError) failureReasons.push(`fatal: ${fatalError}`);
if (!runtime.canvasFound) failureReasons.push("scene canvas was not found");
if (runtime.fallbackFound) failureReasons.push("scene rendered the fallback");
if (!runtime.hookAvailable) failureReasons.push("capture hook was not exposed");
if (uniquePageErrors.length) {
  failureReasons.push(`${uniquePageErrors.length} page error(s)`);
}
if (applicationConsoleErrors.length) {
  failureReasons.push(
    `${applicationConsoleErrors.length} application console error(s)`,
  );
}
if (failedComparisons.length) {
  failureReasons.push(
    `${failedComparisons.length}/${comparisons.length} comparison(s) exceeded the threshold`,
  );
}

const passed = failureReasons.length === 0;
const generatedAt = new Date().toISOString();
const result = {
  generatedAt,
  baseUrl: base,
  url: runtime.url,
  viewport: { width, height },
  deviceScaleFactor: 1,
  hudHidden: true,
  settleMs,
  thresholds: {
    maxPctDiff: MAX_PCT_DIFF,
    maxMeanDelta: MAX_MEAN_DELTA,
    note: "strict per-pixel count; mean is over RGB channels of every pixel",
  },
  runtime,
  consoleErrors: uniqueConsoleErrors,
  applicationConsoleErrors,
  infrastructureConsoleErrors,
  pageErrors: uniquePageErrors,
  failedRequests,
  screenshots,
  comparisons,
  summary: {
    endpoints: endpointComparisons.length,
    checkpoints: checkpointComparisons.length,
    failed: failedComparisons.length,
    pass: passed,
    failureReasons,
  },
};

await writeFile(
  path.join(outDir, "qa-endpoints.json"),
  `${JSON.stringify(result, null, 2)}\n`,
  "utf8",
);

function formatComparison(comparison) {
  if (comparison.sizeMismatch) {
    return `${comparison.id}: SIZE MISMATCH ${comparison.widthA}x${comparison.heightA} vs ${comparison.widthB}x${comparison.heightB} — FAIL`;
  }
  const status = comparison.pass ? "PASS" : "FAIL";
  return `${comparison.id}: ${comparison.pctDiff.toFixed(4)}% pixels differ (${comparison.diffPixels}/${comparison.totalPixels}), mean Δ ${comparison.meanDelta.toFixed(4)}, max Δ ${comparison.maxDelta}, >2Δ ${comparison.pctDiffOver2.toFixed(4)}% — ${status}`;
}

const lines = [
  "Beyond the Sketchbook — endpoint + parity verification",
  `Generated: ${generatedAt}`,
  `URL: ${runtime.url}`,
  `Viewport: ${width}x${height} @1x (HUD hidden, animations frozen)`,
  `Renderer: ${runtime.webgl ? `${runtime.webgl.renderer} / ${runtime.webgl.vendor}` : "unknown"}`,
  `Threshold: ≤${MAX_PCT_DIFF}% pixels differing and mean channel Δ < ${MAX_MEAN_DELTA}`,
  "",
  "Endpoints",
  ...endpointComparisons.map(formatComparison),
  "",
  "Forward vs reverse checkpoints",
  ...checkpointComparisons.map(formatComparison),
  "",
  `Application console errors: ${applicationConsoleErrors.length}`,
  `Infrastructure console errors (HMR websocket, not a failure): ${infrastructureConsoleErrors.length}`,
  `Page errors: ${uniquePageErrors.length}`,
  `Failed requests: ${failedRequests.length}`,
  "",
  `Overall: ${passed ? "PASS" : "FAIL"}`,
  ...failureReasons.map((reason) => `- ${reason}`),
];

await writeFile(
  path.join(outDir, "qa-endpoints-summary.txt"),
  `${lines.join("\n")}\n`,
  "utf8",
);

console.log(lines.join("\n"));
console.log(`\nArtifacts: ${outDir}`);
process.exitCode = passed ? 0 : 1;
