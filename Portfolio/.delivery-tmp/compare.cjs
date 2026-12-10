/** Build reference-vs-implementation comparison sheets for delivery. */
const path = require("node:path");
const { createRequire } = require("node:module");
const REPO = "/Users/athena/Desktop/athena_fall_2026/Portfolio";
const req = createRequire(`${REPO}/package.json`);
const sharp = req("sharp");

const OUT = path.join(REPO, "docs/captures/delivery");
const REF = path.join(REPO, "references");
const CAP = path.join(REPO, "docs/captures");

const PAIRS = [
  { id: "01", title: "Closed enchanted book", ref: `${REF}/01-book/closed-enchanted-book.png`, impl: `${CAP}/desktop-000.png` },
  { id: "02", title: "Book opening — pop-up village", ref: `${REF}/02-book-opening/pop-up-village.png`, impl: `${CAP}/desktop-018.png` },
  { id: "03", title: "Street level — the avatar guides you", ref: `${REF}/03-world-transition/street-level-avatar.png`, impl: `${CAP}/desktop-035.png` },
  { id: "04", title: "Mini KHUSLEN — shipped GLB, front render", ref: `${REF}/04-mini-khuslen/mini-khuslen-authoritative.webp`, impl: `${OUT}/glb-render-idle-front.png`, note: "Blender Cycles render of the shipped public/models/mini-khuslen.glb (720x900), not a browser capture." },
  { id: "05a", title: "Guild, tailor, apothecary, cafe", ref: `${REF}/05-project-district/guild-tailor-apothecary-cafe.png`, impl: `${OUT}/delivery-p045.png` },
  { id: "05b", title: "Observatory, lodge, stable", ref: `${REF}/05-project-district/observatory-lodge-stable.png`, impl: `${OUT}/delivery-p052.png` },
  { id: "06", title: "Hobby garden", ref: `${REF}/06-hobby-district/library-chess-music-garden.png`, impl: `${CAP}/desktop-065.png` },
  { id: "07", title: "Inventor's cottage interior", ref: `${REF}/07-personal-studio/inventor-cottage.png`, impl: `${OUT}/implementation-studio-interior.png` },
  { id: "08", title: "Closing — aerial return to the book", ref: `${REF}/08-closing/aerial-return-to-book.png`, impl: `${CAP}/desktop-096.png` },
  { id: "09", title: "Parchment dialogue and compass UI", ref: `${REF}/09-ui-ux/parchment-dialogue-compass.png`, impl: `${CAP}/desktop-078.png` },
  { id: "10a", title: "Stone, flowers, sunlight", ref: `${REF}/10-lighting-materials/stone-flowers-sunlight.png`, impl: `${OUT}/delivery-p084.png` },
  { id: "10b", title: "Warm wood, brass, textile", ref: `${REF}/10-lighting-materials/warm-wood-brass-textile.png`, impl: `${CAP}/desktop-065.png` },
];

const PANEL_W = 620;
const PANEL_H = 640;
const GAP = 20;
const HEADER = 58;
const LABEL = 28;
const FOOT = 42;
const SHEET_W = PANEL_W * 2 + GAP * 3;
const SHEET_H = HEADER + LABEL + PANEL_H + FOOT;

const font = "Georgia, 'Iowan Old Style', 'Times New Roman', serif";
const sans = "-apple-system, 'Helvetica Neue', sans-serif";

function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function fit(file, maxW, maxH) {
  const img = sharp(file).rotate().flatten({ background: "#f6efe3" });
  const meta = await img.metadata();
  const scale = Math.min(maxW / meta.width, maxH / meta.height);
  const w = Math.max(1, Math.round(meta.width * scale));
  const h = Math.max(1, Math.round(meta.height * scale));
  const buffer = await img.resize(w, h, { fit: "fill" }).png().toBuffer();
  return { buffer, w, h };
}

(async () => {
  for (const pair of PAIRS) {
    const ref = await fit(pair.ref, PANEL_W, PANEL_H);
    const impl = await fit(pair.impl, PANEL_W, PANEL_H);

    const panel = (img) =>
      sharp({
        create: { width: PANEL_W, height: PANEL_H, channels: 3, background: "#efe4d1" },
      })
        .composite([
          { input: img.buffer, left: Math.round((PANEL_W - img.w) / 2), top: Math.round((PANEL_H - img.h) / 2) },
        ])
        .png()
        .toBuffer();

    const [refPanel, implPanel] = await Promise.all([panel(ref), panel(impl)]);

    const headerSvg = `
      <svg width="${SHEET_W}" height="${HEADER}" xmlns="http://www.w3.org/2000/svg">
        <text x="20" y="38" font-family="${font}" font-size="23" fill="#3b2c22">${esc(pair.id)} · ${esc(pair.title)} — reference vs implementation</text>
      </svg>`;
    const labelsSvg = `
      <svg width="${SHEET_W}" height="${LABEL}" xmlns="http://www.w3.org/2000/svg">
        <text x="20" y="20" font-family="${sans}" font-size="13" letter-spacing="2" fill="#8a6f52">REFERENCE</text>
        <text x="${PANEL_W + GAP * 2}" y="20" font-family="${sans}" font-size="13" letter-spacing="2" fill="#8a6f52">IMPLEMENTATION</text>
      </svg>`;
    const footSvg = `
      <svg width="${SHEET_W}" height="${FOOT}" xmlns="http://www.w3.org/2000/svg">
        <text x="20" y="22" font-family="${sans}" font-size="11" fill="#7a6a58">${esc(path.relative(REPO, pair.ref))}</text>
        <text x="${PANEL_W + GAP * 2}" y="22" font-family="${sans}" font-size="11" fill="#7a6a58">${esc(path.relative(REPO, pair.impl))}</text>
        <text x="20" y="37" font-family="${sans}" font-size="11" fill="#a08a72">${esc(pair.note || "Concept art is direction, not shipped geometry. Captures: headless Chrome, capture mode, 1440x900.")}</text>
      </svg>`;

    const outFile = `${OUT}/compare-${pair.id}.png`;
    await sharp({
      create: { width: SHEET_W, height: SHEET_H, channels: 3, background: "#f4ecdf" },
    })
      .composite([
        { input: Buffer.from(headerSvg), left: 0, top: 0 },
        { input: Buffer.from(labelsSvg), left: 0, top: HEADER },
        { input: refPanel, left: GAP, top: HEADER + LABEL },
        { input: implPanel, left: PANEL_W + GAP * 2, top: HEADER + LABEL },
        { input: Buffer.from(footSvg), left: 0, top: HEADER + LABEL + PANEL_H },
      ])
      .png({ compressionLevel: 9 })
      .toFile(outFile);
    console.log("wrote", path.relative(REPO, outFile));
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
