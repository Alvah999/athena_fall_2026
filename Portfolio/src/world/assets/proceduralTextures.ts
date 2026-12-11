/**
 * Hand-painted-looking textures generated at runtime on a 2D canvas.
 *
 * Everything is procedural and original: no external image files, no CDN.
 * Results are memoized per key, so repeated scene mounts reuse the bitmaps.
 */

import * as THREE from "three";
import { PALETTE, SIGN_FONT } from "@/world/config";

const CACHE = new Map<string, THREE.CanvasTexture>();

function hasDom(): boolean {
  return typeof document !== "undefined";
}

function canvas2d(
  width: number,
  height: number,
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (!hasDom()) return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  return { canvas, ctx };
}

function toTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function getCached(key: string, build: () => THREE.CanvasTexture | null): THREE.Texture | null {
  if (!hasDom()) return null;
  const found = CACHE.get(key);
  if (found) return found;
  const built = build();
  if (built) CACHE.set(key, built);
  return built;
}

/** Small deterministic PRNG so every mount paints the same texture. */
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function speckle(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  count: number,
  rand: () => number,
  colors: string[],
  maxRadius = 2,
  alpha = 0.11,
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  for (let i = 0; i < count; i += 1) {
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    const r = 0.4 + rand() * maxRadius;
    ctx.beginPath();
    ctx.arc(rand() * width, rand() * height, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Canvas gradients interpolate in premultiplied space, so fading a colour to
 * `rgba(255,255,255,0)` lightens its rim and paints pale halos around every
 * blob. Fade to the same hue at zero alpha instead.
 */
function sameHueAlpha(color: string, alpha: number): string {
  if (color.startsWith("rgb")) {
    const parts = color
      .slice(color.indexOf("(") + 1, color.indexOf(")"))
      .split(",")
      .map((part) => Number(part.trim()));
    return `rgba(${parts[0]},${parts[1]},${parts[2]},${alpha})`;
  }
  const hex = color.replace("#", "");
  const full =
    hex.length === 3
      ? hex
          .split("")
          .map((char) => char + char)
          .join("")
      : hex;
  const value = Number.parseInt(full, 16);
  return `rgba(${(value >> 16) & 255},${(value >> 8) & 255},${value & 255},${alpha})`;
}

function wash(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  rand: () => number,
  colors: string[],
  blobs: number,
  radius: number,
): void {
  ctx.save();
  for (let i = 0; i < blobs; i += 1) {
    const x = rand() * width;
    const y = rand() * height;
    const r = radius * (0.5 + rand());
    const gradient = ctx.createRadialGradient(x, y, 1, x, y, r);
    const color = colors[Math.floor(rand() * colors.length)];
    gradient.addColorStop(0, sameHueAlpha(color, 1));
    gradient.addColorStop(1, sameHueAlpha(color, 0));
    ctx.fillStyle = gradient;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
}

/** Cream paper with fibres and faint foxing. */
export function paperTexture(): THREE.Texture | null {
  return getCached("paper", () => {
    const made = canvas2d(512, 512);
    if (!made) return null;
    const { canvas, ctx } = made;
    const rand = seeded(11);
    ctx.fillStyle = PALETTE.page;
    ctx.fillRect(0, 0, 512, 512);
    wash(ctx, 512, 512, rand, ["#efe2c8", "#fbf4e4", "#e8d9bd"], 26, 120);
    speckle(ctx, 512, 512, 1400, rand, ["#d9c9a8", "#c9b591", "#fff8ea"], 1.2, 0.16);
    ctx.strokeStyle = "rgba(160,138,102,0.13)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 90; i += 1) {
      const y = rand() * 512;
      const x = rand() * 512;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + 20, y + 2, x + 40, y - 2, x + 60, y + 1);
      ctx.stroke();
    }
    return toTexture(canvas);
  });
}

/**
 * The open spread's cream page: faint paper grain and a gilded botanical
 * border. The meadow is inset over the centre, so only this painted margin
 * shows — exactly like the printed page in the reference.
 */
export function pageBorderTexture(): THREE.Texture | null {
  return getCached("page-border-v1", () => {
    const made = canvas2d(1024, 700);
    if (!made) return null;
    const { canvas, ctx } = made;
    const rand = seeded(211);
    const W = 1024;
    const H = 700;
    ctx.fillStyle = "#f7edda";
    ctx.fillRect(0, 0, W, H);
    wash(ctx, W, H, rand, ["#f2e4cc", "#fcf5e7", "#eddfc5", "#f5e9d4"], 30, 150);
    speckle(ctx, W, H, 2800, rand, ["#ddceb0", "#cbb895", "#fff8ea"], 1.1, 0.13);
    // Long, faint paper fibres.
    ctx.strokeStyle = "rgba(158,134,98,0.10)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 260; i += 1) {
      const x = rand() * W;
      const y = rand() * H;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + 18, y + 2, x + 34, y - 2, x + 56 + rand() * 40, y + 1);
      ctx.stroke();
    }
    // Faint foxing at the extreme margins only.
    ctx.save();
    for (let i = 0; i < 70; i += 1) {
      const edge = Math.floor(rand() * 4);
      const x = edge < 2 ? rand() * W : edge === 2 ? rand() * 40 : W - rand() * 40;
      const y = edge >= 2 ? rand() * H : edge === 0 ? rand() * 36 : H - rand() * 36;
      ctx.globalAlpha = 0.05 + rand() * 0.06;
      ctx.fillStyle = "#b99463";
      ctx.beginPath();
      ctx.arc(x, y, 1 + rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const gold = "#b8945a";
    const goldDeep = "#98753f";
    // Double gilt rule.
    ctx.strokeStyle = goldDeep;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(13, 13, W - 26, H - 26);
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(43, 43, W - 86, H - 86);
    ctx.globalAlpha = 1;

    // Botanical vine running inside the band on all four edges.
    const leaf = (x: number, y: number, angle: number, size: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = gold;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.ellipse(size * 0.5, 0, size, size * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    const drawVine = (
      horizontal: boolean,
      from: number,
      to: number,
      fixed: number,
    ) => {
      ctx.save();
      ctx.strokeStyle = gold;
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      for (let t = from; t <= to; t += 2) {
        const wave = Math.sin((t - from) / 18) * 3.2;
        const x = horizontal ? t : fixed + wave;
        const y = horizontal ? fixed + wave : t;
        if (t === from) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
      for (let t = from + 10; t <= to - 10; t += 17) {
        const wave = Math.sin((t - from) / 18) * 3.2;
        const x = horizontal ? t : fixed + wave;
        const y = horizontal ? fixed + wave : t;
        const ang = horizontal
          ? (Math.floor((t - from) / 17) % 2 === 0 ? -0.5 : 0.5) + (horizontal ? 0 : 1.57)
          : Math.floor((t - from) / 17) % 2 === 0
            ? 1.05
            : 2.1;
        leaf(x, y, ang, 5.4);
        if (Math.floor((t - from) / 17) % 3 === 0) {
          ctx.fillStyle = "#c9a363";
          ctx.beginPath();
          ctx.arc(x, y, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };
    drawVine(true, 88, W - 88, 28);
    drawVine(true, 88, W - 88, H - 28);
    drawVine(false, 88, H - 88, 28);
    drawVine(false, 88, H - 88, W - 28);

    // Corner flourishes: curled stems and leaflets turning into the page.
    const corner = (cx: number, cy: number, sx: number, sy: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sx, sy);
      ctx.strokeStyle = gold;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 1.5;
      // two quarter-arcs hugging the corner
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 27, 0, Math.PI / 2);
      ctx.stroke();
      // diagonal sprig
      ctx.beginPath();
      ctx.moveTo(9, 9);
      ctx.quadraticCurveTo(30, 20, 46, 16);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(9, 9);
      ctx.quadraticCurveTo(20, 30, 16, 46);
      ctx.stroke();
      leaf(27, 16, -0.35, 7);
      leaf(18, 26, 1.1, 7);
      leaf(40, 15.5, -0.2, 5.5);
      leaf(16, 39, 1.35, 5.5);
      ctx.fillStyle = "#c7a365";
      ctx.beginPath();
      ctx.arc(9, 9, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(47, 15, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(15, 47, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    corner(62, 62, 1, 1);
    corner(W - 62, 62, -1, 1);
    corner(62, H - 62, 1, -1);
    corner(W - 62, H - 62, -1, -1);

    return toTexture(canvas);
  });
}

/**
 * Calm painted ground for the horizon skirt. Low contrast so it never
 * competes with the page meadow or shows a tile seam through the haze.
 */
export function fieldTexture(): THREE.Texture | null {
  return getCached("field-v1", () => {
    const made = canvas2d(512, 512);
    if (!made) return null;
    const { canvas, ctx } = made;
    const rand = seeded(307);
    ctx.fillStyle = "#c3cfa2";
    ctx.fillRect(0, 0, 512, 512);
    wash(ctx, 512, 512, rand, ["#c9d4aa", "#b7c495", "#d2dbaf", "#afbd8e"], 32, 120);
    // Painted hedgerow / field divisions, very soft.
    ctx.strokeStyle = "rgba(118,136,92,0.18)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i += 1) {
      const y = rand() * 512;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(150, y + 20, 330, y - 24, 512, y + 8);
      ctx.stroke();
    }
    speckle(ctx, 512, 512, 900, rand, ["#9caf7d", "#d9e0b7", "#f0e7c9"], 1.5, 0.12);
    return toTexture(canvas);
  });
}

/** Lavender leather grain. */
export function leatherTexture(): THREE.Texture | null {
  return getCached("leather", () => {
    const made = canvas2d(512, 512);
    if (!made) return null;
    const { canvas, ctx } = made;
    const rand = seeded(29);
    ctx.fillStyle = PALETTE.leather;
    ctx.fillRect(0, 0, 512, 512);
    wash(ctx, 512, 512, rand, ["#5c3c79", "#7d5a9d", "#513368"], 34, 90);
    speckle(ctx, 512, 512, 2600, rand, ["#4a2c60", "#8a68a8", "#5a3a74"], 1.6, 0.2);
    ctx.globalAlpha = 0.15;
    for (let i = 0; i < 260; i += 1) {
      ctx.strokeStyle = rand() > 0.5 ? "#3f2454" : "#8d6bab";
      ctx.lineWidth = 0.8;
      const x = rand() * 512;
      const y = rand() * 512;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + rand() * 8 - 4, y + rand() * 8 - 4);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    return toTexture(canvas);
  });
}

/**
 * Warm walnut desk surface. Low-contrast, fine grain with plank seams: the
 * previous version painted 280 px soft blobs and was tiled 22×15, which read
 * as a huge repeating wallpaper rather than wood.
 */
export function woodTexture(): THREE.Texture | null {
  return getCached("wood", () => {
    const made = canvas2d(512, 512);
    if (!made) return null;
    const { canvas, ctx } = made;
    const rand = seeded(47);
    ctx.fillStyle = "#8a6244";
    ctx.fillRect(0, 0, 512, 512);
    // Very soft, small tonal variation only.
    wash(ctx, 512, 512, rand, ["#946b4c", "#7d573c", "#9a7150"], 18, 60);
    // Fine grain running along the desk length (u).
    for (let i = 0; i < 120; i += 1) {
      const y = rand() * 512;
      ctx.strokeStyle = `rgba(${52 + rand() * 22},${33 + rand() * 16},${18 + rand() * 12},${0.05 + rand() * 0.09})`;
      ctx.lineWidth = 0.5 + rand() * 1.1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(
        150,
        y + rand() * 6 - 3,
        330,
        y + rand() * 8 - 4,
        512,
        y + rand() * 5 - 2,
      );
      ctx.stroke();
    }
    // Plank seams every quarter tile, with a lit edge below each.
    for (let plank = 0; plank < 4; plank += 1) {
      const y = plank * 128 + 12;
      ctx.strokeStyle = "rgba(46,28,16,0.38)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
      ctx.strokeStyle = "rgba(200,160,120,0.18)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y + 1.6);
      ctx.lineTo(512, y + 1.6);
      ctx.stroke();
    }
    speckle(ctx, 512, 512, 420, rand, ["#5a3a24", "#a47c56"], 0.9, 0.1);
    return toTexture(canvas);
  });
}

/** Warm plaster walls with soft mottling. */
export function plasterTexture(): THREE.Texture | null {
  return getCached("plaster", () => {
    const made = canvas2d(256, 256);
    if (!made) return null;
    const { canvas, ctx } = made;
    const rand = seeded(61);
    ctx.fillStyle = PALETTE.plaster;
    ctx.fillRect(0, 0, 256, 256);
    wash(ctx, 256, 256, rand, ["#e6d7bd", "#f8efdd", "#dccbac"], 16, 70);
    speckle(ctx, 256, 256, 600, rand, ["#cdb995", "#fbf4e4"], 1, 0.12);
    return toTexture(canvas);
  });
}

/**
 * Small irregular setts in cream mortar — the reference lane is warm grey
 * stone, not huge tan ellipses. One tile spans the lane width, so a 15×15
 * grid gives palm-sized cobbles.
 */
export function cobbleTexture(): THREE.Texture | null {
  return getCached("cobble-v8", () => {
    const made = canvas2d(512, 512);
    if (!made) return null;
    const { canvas, ctx } = made;
    const rand = seeded(83);
    // One tile spans one lane width (see ribbonGeometry). The reference lane is
    // a soft field of pale flagstones with thin joints: stones sit close to the
    // mortar value. Darker, isolated blobs read as polka dots at street level.
    ctx.fillStyle = "#e2d4b9";
    ctx.fillRect(0, 0, 512, 512);
    wash(ctx, 512, 512, rand, ["#dccdb2", "#e9dcc3", "#d7c8ad"], 20, 70);
    const cells = 11;
    const size = 512 / cells;
    const colors = ["#d7c7ab", "#d0c0a4", "#dbcbb0", "#d3c3a7", "#cdbda1"];
    for (let row = 0; row < cells + 1; row += 1) {
      for (let col = 0; col < cells + 1; col += 1) {
        const jitterX = (rand() - 0.5) * 4;
        const jitterY = (rand() - 0.5) * 3;
        const x = col * size + (row % 2 ? size / 2 : 0) - size / 2 + jitterX;
        const y = row * size + jitterY;
        const w = size - 2.2 - rand() * 1.8;
        const h = size - 2.2 - rand() * 1.8;
        const r = Math.min(w, h) * (0.2 + rand() * 0.12);
        const path = () => {
          ctx.beginPath();
          // Soft-cornered flagstone: nearly fills its cell so the joints stay
          // hairline, with every corner radius nudged independently.
          ctx.moveTo(x + r * 0.9, y);
          ctx.lineTo(x + w - r * 1.1, y);
          ctx.quadraticCurveTo(x + w, y, x + w, y + r);
          ctx.lineTo(x + w, y + h - r * 1.05);
          ctx.quadraticCurveTo(x + w, y + h, x + w - r * 0.95, y + h);
          ctx.lineTo(x + r * 1.05, y + h);
          ctx.quadraticCurveTo(x, y + h, x, y + h - r * 0.9);
          ctx.lineTo(x, y + r * 1.1);
          ctx.quadraticCurveTo(x, y, x + r * 0.9, y);
          ctx.closePath();
        };
        ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
        path();
        ctx.fill();
        const volume = ctx.createLinearGradient(x, y, x, y + h);
        volume.addColorStop(0, "rgba(255,249,233,0.07)");
        volume.addColorStop(0.6, "rgba(255,249,233,0)");
        volume.addColorStop(1, "rgba(120,100,76,0.05)");
        ctx.fillStyle = volume;
        path();
        ctx.fill();
      }
    }
    speckle(ctx, 512, 512, 700, rand, ["#a08c6f", "#f7ecd5", "#a3b07f"], 1.4, 0.06);
    return toTexture(canvas);
  });
}

/** Clay roof tiles. */
/**
 * Roof shingles.
 *
 * Deliberately near-white: every landmark tints this map with its own roof
 * colour, so a brown map multiplied the pastel roof colours down to near
 * black. The map now supplies only the shingle value and grout lines.
 */
export function roofTexture(): THREE.Texture | null {
  return getCached("roof-v4", () => {
    const made = canvas2d(512, 512);
    if (!made) return null;
    const { canvas, ctx } = made;
    const rand = seeded(97);
    ctx.fillStyle = "#efe5da";
    ctx.fillRect(0, 0, 512, 512);
    const cell = 42;
    for (let row = 0; row < 13; row += 1) {
      for (let col = 0; col < 13; col += 1) {
        const x = col * cell + (row % 2 ? cell / 2 : 0);
        const y = row * cell;
        const colors = ["#f6ede3", "#eadfd3", "#fbf5ee", "#e2d5c8", "#f0e5d8"];
        ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
        ctx.beginPath();
        ctx.roundRect(x, y, cell - 2, cell + 2, [1, 1, 13, 13]);
        ctx.fill();
        // Soft shadow under the rounded course, and a faint highlight on top.
        ctx.fillStyle = "rgba(92,64,50,0.24)";
        ctx.beginPath();
        ctx.roundRect(x + 1, y + cell - 2, cell - 4, 5, [0, 0, 6, 6]);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,252,246,0.5)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 3, y + 2);
        ctx.lineTo(x + cell - 5, y + 2);
        ctx.stroke();
        ctx.strokeStyle = "rgba(86,58,44,0.2)";
        ctx.beginPath();
        ctx.roundRect(x, y, cell - 2, cell + 2, [1, 1, 13, 13]);
        ctx.stroke();
      }
    }
    speckle(ctx, 512, 512, 700, rand, ["#d8c8b8", "#fff9f0", "#c9b6a4"], 1.2, 0.1);
    return toTexture(canvas);
  });
}

/**
 * Painted meadow for the open spread.
 *
 * The ground repeats across the page, so every large stroke is painted with
 * wrapped copies near the canvas edges. Without that the repeated tile shows a
 * hard seam as a checkerboard, which reads as a tiled texture instead of paint.
 */
export function meadowTexture(): THREE.Texture | null {
  return getCached("meadow-v3", () => {
    const S = 1024;
    const made = canvas2d(S, S);
    if (!made) return null;
    const { canvas, ctx } = made;
    const rand = seeded(137);

    // Warm, sunlit base — the reference meadow is yellow-green, not grey-green.
    ctx.fillStyle = "#b8c994";
    ctx.fillRect(0, 0, S, S);

    const tileWash = (
      colors: string[],
      blobs: number,
      radius: number,
      alpha: number,
    ) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      for (let i = 0; i < blobs; i += 1) {
        const x = rand() * S;
        const y = rand() * S;
        const r = radius * (0.5 + rand());
        const color = colors[Math.floor(rand() * colors.length)];
        const xs = [0];
        if (x - r < 0) xs.push(S);
        if (x + r > S) xs.push(-S);
        const ys = [0];
        if (y - r < 0) ys.push(S);
        if (y + r > S) ys.push(-S);
        for (const ox of xs) {
          for (const oy of ys) {
            const px = x + ox;
            const py = y + oy;
            const gradient = ctx.createRadialGradient(px, py, 1, px, py, r);
            gradient.addColorStop(0, sameHueAlpha(color, 1));
            gradient.addColorStop(1, sameHueAlpha(color, 0));
            ctx.fillStyle = gradient;
            ctx.fillRect(px - r, py - r, r * 2, r * 2);
          }
        }
      }
      ctx.restore();
    };

    // Broad tonal variation, deep shade, then low warm pools of sunlight.
    tileWash(["#c2d09b", "#ccdaa6", "#a9bf86", "#d8e0b0"], 40, 210, 0.45);
    tileWash(["#9cb47a", "#a6bd83"], 16, 170, 0.22);
    tileWash(["rgba(255,244,206,0.9)"], 18, 250, 0.24);

    // Fine grain: clipped blade strokes and speckle instead of noise.
    speckle(ctx, S, S, 2200, rand, ["#8ea46f", "#d4dda8", "#f3e8c6", "#edccd4"], 1.8, 0.12);
    ctx.save();
    ctx.strokeStyle = "rgba(108,138,84,0.16)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 700; i += 1) {
      const x = rand() * S;
      const y = rand() * S;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() - 0.5) * 2, y - 2 - rand() * 3);
      ctx.stroke();
    }
    ctx.restore();

    // Tiny painted flowers, wrapped so the border stays populated.
    for (let i = 0; i < 150; i += 1) {
      const x = rand() * S;
      const y = rand() * S;
      const r = 1.4 + rand() * 1.3;
      const petal = rand() > 0.5 ? "#f2d6df" : "#f7edda";
      const xs = [0];
      if (x - r < 0) xs.push(S);
      if (x + r > S) xs.push(-S);
      const ys = [0];
      if (y - r < 0) ys.push(S);
      if (y + r > S) ys.push(-S);
      for (const ox of xs) {
        for (const oy of ys) {
          ctx.fillStyle = petal;
          ctx.beginPath();
          ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#c9a25a";
          ctx.beginPath();
          ctx.arc(x + ox, y + oy, 0.75, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    return toTexture(canvas);
  });
}

/**
 * Dusk-pastel sky: dusty blue overhead, blush and lilac cloud banks, a low
 * honey sun glow. The sphere samples this directly, so it has to read as a
 * painted backdrop rather than a flat gradient.
 */
export function skyTexture(): THREE.Texture | null {
  return getCached("sky-v2", () => {
    const made = canvas2d(1024, 512);
    if (!made) return null;
    const { canvas, ctx } = made;
    const rand = seeded(151);
    const gradient = ctx.createLinearGradient(0, 0, 0, 512);
    gradient.addColorStop(0, "#aebfe0");
    gradient.addColorStop(0.35, "#c9c9e4");
    gradient.addColorStop(0.62, "#e8d2e0");
    gradient.addColorStop(0.82, "#f6dcc8");
    gradient.addColorStop(1, "#fbe8d4");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1024, 512);

    // Warm sun glow just above the horizon line.
    const sun = ctx.createRadialGradient(690, 360, 10, 690, 360, 210);
    sun.addColorStop(0, "rgba(255,244,214,0.85)");
    sun.addColorStop(0.35, "rgba(255,224,178,0.38)");
    sun.addColorStop(1, "rgba(255,214,170,0)");
    ctx.fillStyle = sun;
    ctx.fillRect(380, 100, 620, 440);

    const puff = (
      x: number,
      y: number,
      rx: number,
      ry: number,
      inner: string,
      outer: string,
      alpha: number,
    ) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      const cloud = ctx.createRadialGradient(x, y, 2, x, y, rx);
      cloud.addColorStop(0, inner);
      cloud.addColorStop(0.55, inner);
      cloud.addColorStop(1, outer);
      ctx.fillStyle = cloud;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // Layered banks: lilac high, blush and cream lower, every bank a cluster
    // of overlapping puffs so the silhouette is soft and uneven.
    for (let i = 0; i < 12; i += 1) {
      const x = -80 + i * 100 + rand() * 60;
      const y = 90 + rand() * 100;
      const rx = 90 + rand() * 90;
      const ry = 16 + rand() * 18;
      puff(x, y, rx, ry, "rgba(226,213,239,0.95)", "rgba(226,213,239,0)", 0.55);
      puff(x + rx * 0.35, y + 6, rx * 0.7, ry * 0.85, "rgba(243,231,246,0.9)", "rgba(243,231,246,0)", 0.45);
    }
    for (let i = 0; i < 16; i += 1) {
      const x = rand() * 1140 - 60;
      const y = 210 + rand() * 130;
      const rx = 70 + rand() * 120;
      const ry = 13 + rand() * 20;
      const inner =
        rand() > 0.5 ? "rgba(251,218,227,0.95)" : "rgba(255,242,230,0.95)";
      puff(x, y, rx, ry, inner, "rgba(255,238,230,0)", 0.55);
      puff(x + rx * 0.4, y - 9, rx * 0.6, ry * 0.8, "rgba(255,248,238,0.9)", "rgba(255,248,238,0)", 0.5);
    }
    // A few taller cumulus heads near the horizon.
    for (let i = 0; i < 7; i += 1) {
      const x = rand() * 1024;
      const y = 300 + rand() * 90;
      const rx = 60 + rand() * 80;
      puff(x, y, rx, rx * 0.32, "rgba(255,244,233,0.95)", "rgba(255,240,228,0)", 0.5);
      puff(x - rx * 0.3, y - 12, rx * 0.55, rx * 0.26, "rgba(255,250,242,0.9)", "rgba(255,250,242,0)", 0.45);
    }
    // Soft horizon haze keeps the hill line from cutting hard against the sky.
    const haze = ctx.createLinearGradient(0, 380, 0, 512);
    haze.addColorStop(0, "rgba(250,225,204,0)");
    haze.addColorStop(1, "rgba(250,225,204,0.7)");
    ctx.fillStyle = haze;
    ctx.fillRect(0, 380, 1024, 132);
    return toTexture(canvas);
  });
}

/** Front cover: lavender leather, gold botanicals, embossed title. */
export function coverTexture(): THREE.Texture | null {
  return getCached("cover-v2", () => {
    // Portrait sheet matching the cover face's 21.5 x 29.5 proportions, so
    // the lettering and frame are never stretched by the plane mapping.
    const W = 768;
    const H = 1056;
    const made = canvas2d(W, H);
    if (!made) return null;
    const { canvas, ctx } = made;
    const rand = seeded(173);
    ctx.fillStyle = "#7d59a2";
    ctx.fillRect(0, 0, W, H);
    wash(ctx, W, H, rand, ["#6a478f", "#8d68b3", "#5d3c80"], 34, 190);
    speckle(ctx, W, H, 2600, rand, ["#5a3a7c", "#9773bb"], 1.8, 0.14);

    const gold = "#d9b46c";
    const goldSoft = "rgba(217,180,108,0.62)";
    ctx.strokeStyle = gold;
    ctx.lineWidth = 5;
    ctx.strokeRect(44, 44, W - 88, H - 88);
    ctx.strokeStyle = goldSoft;
    ctx.lineWidth = 2;
    ctx.strokeRect(64, 64, W - 128, H - 128);

    // Floral sprigs scattered through the field, as on the reference cover.
    const sprig = (x: number, y: number, scale: number, angle: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(scale, scale);
      ctx.strokeStyle = "rgba(217,180,108,0.65)";
      ctx.fillStyle = "rgba(217,180,108,0.78)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(10, -30, 4, -62);
      ctx.stroke();
      for (let i = 1; i <= 4; i += 1) {
        const t = i / 5;
        ctx.beginPath();
        ctx.ellipse(6 * t + 7, -46 * t, 9, 4, -0.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(-2 * t - 6, -34 * t, 8, 3.6, 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(4, -68, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    const clusters: Array<[number, number, number, number]> = [
      [118, 210, 1, -0.5],
      [660, 250, 0.9, 0.6],
      [150, 760, 0.85, 0.3],
      [620, 880, 1.05, -0.4],
      [380, 120, 0.6, 0.1],
      [390, 940, 0.7, 2.9],
    ];
    for (const [x, y, s, a] of clusters) sprig(x, y, s, a);

    // Botanical corners: curling stems with leaves and berries.
    const corner = (cx: number, cy: number, sx: number, sy: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sx, sy);
      ctx.strokeStyle = gold;
      ctx.fillStyle = gold;
      ctx.lineWidth = 3.4;
      for (let b = 0; b < 3; b += 1) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(62, 10 + b * 15, 108, 58 + b * 20, 86 + b * 24, 136 + b * 24);
        ctx.stroke();
        for (let i = 1; i <= 5; i += 1) {
          const t = i / 6;
          const x = 62 * t * 1.2;
          const y = 18 * t + 108 * t * t;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(-0.6 + i * 0.28);
          ctx.beginPath();
          ctx.ellipse(0, 0, 15, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.beginPath();
      ctx.arc(174, 36, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(158, 60, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    corner(96, 96, 1, 1);
    corner(W - 96, 96, -1, 1);
    corner(96, H - 96, 1, -1);
    corner(W - 96, H - 96, -1, -1);

    // Central oval frame holding the title.
    const cx = W / 2;
    const cy = 468;
    ctx.strokeStyle = goldSoft;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 236, 292, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cy, 222, 278, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#f7e9c4";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `600 52px ${SIGN_FONT}`;
    ctx.fillText("KHUSLEN'S", cx, 408);
    ctx.font = `600 58px ${SIGN_FONT}`;
    ctx.fillText("KINGDOM", cx, 492);
    ctx.font = `500 22px ${SIGN_FONT}`;
    ctx.fillText("· A STORY OF HER OWN ·", cx, 552);

    // Crescent moon and scattered stars below the frame.
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, 640, 30, 0.35, Math.PI * 1.75);
    ctx.stroke();
    const star = (x: number, y: number, r: number) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        const rr = i % 2 ? r * 0.35 : r;
        const px = x + Math.cos(a) * rr;
        const py = y + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = gold;
      ctx.fill();
    };
    star(cx, 692, 11);
    star(cx - 74, 682, 5.5);
    star(cx + 78, 680, 6.5);

    ctx.fillStyle = "rgba(217,180,108,0.95)";
    ctx.font = `500 22px ${SIGN_FONT}`;
    ctx.letterSpacing = "10px";
    ctx.fillText("KHUSLEN", cx, 806);
    return toTexture(canvas);
  });
}

/** Inside of the front cover / left page: a gold botanical map. */
export function mapTexture(): THREE.Texture | null {
  return getCached("map", () => {
    const made = canvas2d(1024, 1024);
    if (!made) return null;
    const { canvas, ctx } = made;
    const rand = seeded(197);
    ctx.fillStyle = "#f4ead4";
    ctx.fillRect(0, 0, 1024, 1024);
    wash(ctx, 1024, 1024, rand, ["#e9dabe", "#fbf2dd", "#e2d0ae"], 34, 160);
    speckle(ctx, 1024, 1024, 1500, rand, ["#cdb98f", "#fff7e6"], 1.4, 0.2);

    const gold = "rgba(160,124,64,0.75)";
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.strokeRect(54, 54, 916, 916);
    ctx.lineWidth = 1.4;
    ctx.strokeRect(72, 72, 880, 880);

    // Winding river.
    ctx.strokeStyle = "rgba(126,160,176,0.55)";
    ctx.lineWidth = 16;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(120, 780);
    ctx.bezierCurveTo(280, 700, 240, 560, 420, 520);
    ctx.bezierCurveTo(600, 480, 660, 640, 850, 600);
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.strokeStyle = "rgba(160,196,208,0.6)";
    ctx.stroke();

    // Dashed walking route.
    ctx.setLineDash([14, 12]);
    ctx.strokeStyle = "rgba(120,84,64,0.6)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(180, 860);
    ctx.bezierCurveTo(240, 700, 420, 720, 480, 560);
    ctx.bezierCurveTo(540, 420, 700, 430, 780, 300);
    ctx.stroke();
    ctx.setLineDash([]);

    // Compass rose.
    ctx.save();
    ctx.translate(820, 830);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 ? 34 : 58;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(120,84,64,0.8)";
    ctx.font = `600 22px ${SIGN_FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("N", 0, -78);
    ctx.restore();

    // Tiny hills and trees.
    const ink = "rgba(113,98,70,0.5)";
    for (let i = 0; i < 14; i += 1) {
      const x = 120 + rand() * 780;
      const y = 130 + rand() * 640;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x - 16, y);
      ctx.quadraticCurveTo(x, y - 20, x + 16, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 8, y);
      ctx.quadraticCurveTo(x, y - 12, x + 8, y);
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(120,84,64,0.85)";
    ctx.textAlign = "center";
    ctx.font = `italic 500 34px ${SIGN_FONT}`;
    ctx.fillText("here be small wonders", 512, 940);
    return toTexture(canvas);
  });
}

/**
 * Soft-focus study interior behind the desk: warm plum walls, shelves in
 * shadow and a few candle bokeh. Only ever seen out of focus behind the book.
 */
export function studyTexture(): THREE.Texture | null {
  return getCached("study", () => {
    const W = 1024;
    const H = 512;
    const made = canvas2d(W, H);
    if (!made) return null;
    const { canvas, ctx } = made;
    const rand = seeded(233);

    const base = ctx.createLinearGradient(0, 0, 0, H);
    base.addColorStop(0, "#2e2233");
    base.addColorStop(0.55, "#4a3140");
    base.addColorStop(1, "#6b4636");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);

    // Shadowy shelves on either side, suggested rather than drawn.
    ctx.fillStyle = "rgba(20,14,22,0.45)";
    ctx.fillRect(0, H * 0.18, W * 0.3, H * 0.6);
    ctx.fillRect(W * 0.72, H * 0.14, W * 0.28, H * 0.64);
    for (let row = 0; row < 3; row += 1) {
      const y = H * 0.24 + row * H * 0.16;
      for (let i = 0; i < 18; i += 1) {
        const w = 9 + rand() * 16;
        const h = 34 + rand() * 26;
        ctx.fillStyle = `rgba(${40 + rand() * 40},${28 + rand() * 26},${34 + rand() * 30},0.5)`;
        const x = rand() < 0.5 ? rand() * W * 0.26 : W * 0.74 + rand() * W * 0.24;
        ctx.fillRect(x, y - h, w, h);
      }
    }

    // Warm candle bokeh.
    const bokeh = (x: number, y: number, r: number, color: string) => {
      const g = ctx.createRadialGradient(x, y, 1, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, "rgba(255,200,120,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    bokeh(W * 0.12, H * 0.34, 90, "rgba(255,214,150,0.55)");
    bokeh(W * 0.86, H * 0.28, 70, "rgba(255,206,140,0.5)");
    bokeh(W * 0.62, H * 0.16, 54, "rgba(255,222,170,0.35)");
    bokeh(W * 0.32, H * 0.2, 40, "rgba(255,220,170,0.28)");
    bokeh(W * 0.5, H * 0.82, 140, "rgba(255,196,130,0.22)");

    // Fine grain so the gradient does not band.
    speckle(ctx, W, H, 2200, rand, ["#ffd9a0", "#1a1016"], 1.6, 0.05);
    return toTexture(canvas);
  });
}

/** Painted shop sign. */
export function signTexture(
  text: string,
  options: { background?: string; ink?: string; accent?: string; sub?: string } = {},
): THREE.Texture | null {
  const key = `sign:${text}:${options.background ?? ""}:${options.ink ?? ""}:${
    options.accent ?? ""
  }:${options.sub ?? ""}`;
  return getCached(key, () => {
    const made = canvas2d(512, 160);
    if (!made) return null;
    const { canvas, ctx } = made;
    const rand = seeded(text.length * 37 + 5);
    ctx.fillStyle = options.background ?? "#f3e6cc";
    ctx.fillRect(0, 0, 512, 160);
    wash(ctx, 512, 160, rand, ["#e8d7b6", "#fbf3e1"], 8, 60);
    ctx.strokeStyle = options.accent ?? "#a57f3f";
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, 492, 140);
    ctx.strokeStyle = "rgba(165,127,63,0.5)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(20, 20, 472, 120);
    ctx.fillStyle = options.ink ?? "#3a2b3f";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let size = 54;
    ctx.font = `600 ${size}px ${SIGN_FONT}`;
    while (ctx.measureText(text).width > 440 && size > 22) {
      size -= 2;
      ctx.font = `600 ${size}px ${SIGN_FONT}`;
    }
    ctx.fillText(text, 256, options.sub ? 66 : 82);
    if (options.sub) {
      ctx.font = `500 24px ${SIGN_FONT}`;
      ctx.fillStyle = "rgba(90,70,60,0.8)";
      ctx.fillText(options.sub, 256, 116);
    }
    return toTexture(canvas);
  });
}

/** Chunky knit for the cardigan. */
export function knitTexture(): THREE.Texture | null {
  return getCached("knit", () => {
    const made = canvas2d(128, 128);
    if (!made) return null;
    const { canvas, ctx } = made;
    ctx.fillStyle = "#d98aa4";
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "rgba(150,80,104,0.35)";
    ctx.lineWidth = 3;
    for (let x = 0; x < 128; x += 12) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 128);
      ctx.stroke();
    }
    for (let y = 0; y < 128; y += 8) {
      ctx.strokeStyle = "rgba(255,220,230,0.25)";
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y);
      ctx.stroke();
    }
    return toTexture(canvas);
  });
}

/** Soft cloth for the pleated skirt. */
export function clothTexture(): THREE.Texture | null {
  return getCached("cloth", () => {
    const made = canvas2d(128, 128);
    if (!made) return null;
    const { canvas, ctx } = made;
    ctx.fillStyle = "#e8a0b9";
    ctx.fillRect(0, 0, 128, 128);
    for (let x = 0; x < 128; x += 16) {
      const g = ctx.createLinearGradient(x, 0, x + 16, 0);
      g.addColorStop(0, "rgba(160,90,116,0.28)");
      g.addColorStop(0.5, "rgba(255,220,232,0.18)");
      g.addColorStop(1, "rgba(160,90,116,0.28)");
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 16, 128);
    }
    return toTexture(canvas);
  });
}

/** Disposes every cached texture (hot reload / unmount safety). */
export function disposeTextures(): void {
  for (const texture of CACHE.values()) texture.dispose();
  CACHE.clear();
}
