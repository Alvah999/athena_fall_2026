/**
 * Shared, memoized studio materials, canvases and small geometry helpers.
 * Canvas textures are drawn once and cached; nothing here touches the DOM at
 * module scope, so the module stays safe during server rendering.
 */

import * as THREE from "three";
import { PALETTE } from "@/world/config";
import {
  clothTexture,
  cobbleTexture,
  knitTexture,
  leatherTexture,
  plasterTexture,
  roofTexture,
  woodTexture,
} from "@/world/assets/proceduralTextures";
import { seeded } from "@/world/lib/geometry";
import { BOOK_COLORS } from "@/world/hobbies/shared";

/** Floor level inside the cottage (village-local). */
export const STUDIO_FLOOR_Y = 0.26;
/** Eave height, measured from the ground, not from the floor. */
export const STUDIO_EAVE_Y = 2.52;
/** Ridge height. */
export const STUDIO_RIDGE_Y = 3.32;
/** Ridge line runs east-west at this z. */
export const STUDIO_RIDGE_Z = 12.58;
/** Seat surface of the desk chair, used by the character seating contract. */
export const STUDIO_SEAT: [number, number, number] = [-30.45, 0.71, 12.42];
/** Interior floor rectangle (inside the plaster). */
export const STUDIO_FLOOR = {
  minX: -32.42,
  maxX: -26.87,
  minZ: 11.12,
  maxZ: 14.16,
} as const;
/** Wall centre lines. */
export const STUDIO_WALLS = {
  southZ: 11.0,
  northZ: 14.28,
  westX: -32.52,
  eastX: -26.78,
  thickness: 0.24,
} as const;

function standard(
  color: string,
  options: Partial<THREE.MeshStandardMaterialParameters> = {},
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.86, ...options });
}

function canvas(size: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const element = document.createElement("canvas");
  element.width = size;
  element.height = size;
  const ctx = element.getContext("2d");
  if (!ctx) return null;
  draw(ctx);
  return element;
}

function toTexture(element: HTMLCanvasElement | null): THREE.CanvasTexture | null {
  if (!element) return null;
  const texture = new THREE.CanvasTexture(element);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 2;
  return texture;
}

let SCREEN_TEXTURE: THREE.CanvasTexture | null | undefined;
let BLUEPRINT_TEXTURE: THREE.CanvasTexture | null | undefined;
let GLOBE_TEXTURE: THREE.CanvasTexture | null | undefined;

/** A warm little work-in-progress interface, not a real product screenshot. */
export function screenTexture(): THREE.CanvasTexture | null {
  if (SCREEN_TEXTURE !== undefined) return SCREEN_TEXTURE;
  SCREEN_TEXTURE = toTexture(
    canvas(512, (ctx) => {
      ctx.fillStyle = "#f3e9d6";
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = "#e4d2b6";
      ctx.fillRect(0, 0, 512, 52);
      ["#c76a8d", "#e4c273", "#9fb488"].forEach((color, index) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(30 + index * 24, 26, 8, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = "#d8c3a0";
      ctx.fillRect(30, 82, 128, 400);
      ctx.fillStyle = "#c9b28f";
      for (let index = 0; index < 7; index += 1) {
        ctx.fillRect(48, 112 + index * 42, 92 - (index % 3) * 16, 12);
      }
      ctx.fillStyle = "#fbf5e8";
      ctx.fillRect(182, 82, 300, 400);
      ctx.strokeStyle = "#cdbb9f";
      ctx.lineWidth = 2;
      ctx.strokeRect(182, 82, 300, 400);
      ctx.fillStyle = "#e9dcc6";
      ctx.fillRect(206, 116, 176, 22);
      for (let row = 0; row < 9; row += 1) {
        ctx.fillStyle = row % 4 === 0 ? "#c9a45e" : "#cdbfa9";
        ctx.fillRect(206, 164 + row * 30, 240 - (row % 3) * 44, 8);
      }
      ctx.fillStyle = "#b9d0c0";
      ctx.fillRect(206, 424, 86, 34);
      ctx.fillStyle = "#e8b7c8";
      ctx.fillRect(302, 424, 54, 34);
    }),
  );
  return SCREEN_TEXTURE;
}

/** Pencil-and-ruler plan sheet for the desk. */
export function blueprintTexture(): THREE.CanvasTexture | null {
  if (BLUEPRINT_TEXTURE !== undefined) return BLUEPRINT_TEXTURE;
  BLUEPRINT_TEXTURE = toTexture(
    canvas(512, (ctx) => {
      ctx.fillStyle = "#7f9fb2";
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = "rgba(242,238,219,0.22)";
      ctx.lineWidth = 1;
      for (let index = 0; index <= 512; index += 24) {
        ctx.beginPath();
        ctx.moveTo(index, 0);
        ctx.lineTo(index, 512);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, index);
        ctx.lineTo(512, index);
        ctx.stroke();
      }
      ctx.strokeStyle = "#f6efda";
      ctx.lineWidth = 4;
      ctx.strokeRect(64, 88, 384, 300);
      ctx.strokeRect(110, 138, 120, 92);
      ctx.strokeRect(262, 138, 138, 56);
      ctx.strokeRect(262, 214, 138, 120);
      ctx.strokeRect(110, 260, 120, 74);
      ctx.beginPath();
      ctx.arc(334, 184, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(246,239,218,0.75)";
      ctx.lineWidth = 2;
      for (let index = 0; index < 8; index += 1) {
        ctx.beginPath();
        ctx.moveTo(88 + index * 44, 414);
        ctx.lineTo(88 + index * 44, 446);
        ctx.stroke();
      }
    }),
  );
  return BLUEPRINT_TEXTURE;
}

/** Simple invented landmasses; deliberately not a real map. */
export function globeTexture(): THREE.CanvasTexture | null {
  if (GLOBE_TEXTURE !== undefined) return GLOBE_TEXTURE;
  GLOBE_TEXTURE = toTexture(
    canvas(512, (ctx) => {
      const random = seeded(77);
      ctx.fillStyle = "#9fbab8";
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = "#b9c99b";
      for (let index = 0; index < 24; index += 1) {
        const x = random() * 512;
        const y = 80 + random() * 352;
        const rx = 24 + random() * 60;
        const ry = 18 + random() * 42;
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "rgba(246,239,218,0.4)";
      ctx.lineWidth = 2;
      for (let index = 1; index < 6; index += 1) {
        ctx.beginPath();
        ctx.moveTo(0, index * 86);
        ctx.lineTo(512, index * 86);
        ctx.stroke();
      }
      for (let index = 1; index < 6; index += 1) {
        ctx.beginPath();
        ctx.moveTo(index * 86, 0);
        ctx.lineTo(index * 86, 512);
        ctx.stroke();
      }
    }),
  );
  return GLOBE_TEXTURE;
}

function buildMaterials() {
  return {
    plaster: standard(PALETTE.plaster, {
      map: plasterTexture(),
      roughness: 0.95,
    }),
    plasterWarm: standard("#e8d5b6", { roughness: 0.96 }),
    timber: standard("#5c3f2c", { roughness: 0.88 }),
    timberDark: standard("#463024", { roughness: 0.9 }),
    timberLight: standard("#8a6444", { roughness: 0.84 }),
    wood: standard(PALETTE.wood, { map: woodTexture(), roughness: 0.78 }),
    woodWarm: standard("#a4724e", { roughness: 0.82 }),
    woodPale: standard("#c39a6d", { roughness: 0.84 }),
    woodDark: standard("#4f3527", { roughness: 0.86 }),
    floor: standard("#b98a5e", { map: woodTexture(), roughness: 0.8 }),
    floorPale: standard("#c79b70", { map: woodTexture(), roughness: 0.82 }),
    stone: standard(PALETTE.cobble, { map: cobbleTexture(), roughness: 0.96 }),
    stoneShade: standard(PALETTE.cobbleShade, { roughness: 0.97 }),
    stoneLight: standard("#e0d2b4", { roughness: 0.94 }),
    roof: standard("#c98f7c", { map: roofTexture(), roughness: 0.9 }),
    iron: standard("#3c3340", { roughness: 0.6, metalness: 0.4 }),
    brass: standard("#c9a45e", { roughness: 0.32, metalness: 0.65 }),
    brassDeep: standard(PALETTE.goldDeep, { roughness: 0.45, metalness: 0.55 }),
    gold: standard(PALETTE.gold, { roughness: 0.4, metalness: 0.5 }),
    glassWarm: new THREE.MeshStandardMaterial({
      color: "#ffd9a0",
      emissive: "#ffb867",
      emissiveIntensity: 1.7,
      roughness: 0.35,
    }),
    glassCool: new THREE.MeshStandardMaterial({
      color: "#dfe9f2",
      emissive: "#bdd5e6",
      emissiveIntensity: 0.22,
      roughness: 0.2,
      transparent: true,
      opacity: 0.42,
    }),
    screen: standard("#f3e9d6", {
      map: screenTexture() ?? undefined,
      emissive: "#ffdca8",
      emissiveIntensity: 0.28,
      roughness: 0.5,
    }),
    blueprint: standard("#87a8bb", {
      map: blueprintTexture() ?? undefined,
      roughness: 0.9,
    }),
    globe: standard("#9fbab8", {
      map: globeTexture() ?? undefined,
      roughness: 0.55,
    }),
    page: standard(PALETTE.page, { roughness: 0.88 }),
    pageShade: standard(PALETTE.pageShade, { roughness: 0.9 }),
    ink: standard(PALETTE.ink, { roughness: 0.68 }),
    leather: standard(PALETTE.leather, {
      map: leatherTexture(),
      roughness: 0.7,
    }),
    leatherDeep: standard(PALETTE.leatherDeep, {
      map: leatherTexture(),
      roughness: 0.72,
    }),
    clothPink: standard(PALETTE.rose, {
      map: clothTexture(),
      roughness: 0.92,
    }),
    quilt: standard("#efd9c4", { map: knitTexture(), roughness: 0.95 }),
    rug: standard("#b67376", { map: knitTexture(), roughness: 0.98 }),
    rugCream: standard("#e9d6b8", { roughness: 0.98 }),
    ribbon: standard("#d77a9c", { roughness: 0.55 }),
    terracotta: standard("#c98063", { roughness: 0.9 }),
    leaf: standard("#7e9a63", { roughness: 0.9, flatShading: true }),
    leafDeep: standard("#5f7d4d", { roughness: 0.92, flatShading: true }),
    lavenderBloom: standard("#b9a3d4", { roughness: 0.8 }),
    lavenderStem: standard("#7e9566", { roughness: 0.95 }),
    rose: standard(PALETTE.rose, { roughness: 0.72 }),
    roseDeep: standard("#c76a8d", { roughness: 0.74 }),
    creamBloom: standard("#f3e6c8", { roughness: 0.72 }),
    goldBloom: standard("#e4c273", { roughness: 0.7 }),
    soil: standard("#5d4635", { roughness: 0.99 }),
    sketchInk: standard("#51413f", { roughness: 0.7 }),
    // White base used by instanced meshes with per-instance colours.
    white: standard("#ffffff", { roughness: 0.9 }),
    whiteFlat: standard("#ffffff", { roughness: 0.82, flatShading: true }),
  };
}

export type StudioMaterials = ReturnType<typeof buildMaterials>;

let MATERIAL_CACHE: StudioMaterials | null = null;

export function studioMaterials(): StudioMaterials {
  if (!MATERIAL_CACHE) MATERIAL_CACHE = buildMaterials();
  return MATERIAL_CACHE;
}

function buildGeometry() {
  const book = new THREE.BoxGeometry(1, 1, 1);
  const page = new THREE.BoxGeometry(1, 1, 1);
  const flowerStem = new THREE.CylinderGeometry(0.007, 0.011, 0.2, 4);
  flowerStem.translate(0, 0.1, 0);
  const flowerHead = new THREE.IcosahedronGeometry(0.045, 0);
  const leafBlob = new THREE.IcosahedronGeometry(0.1, 0);
  const lavenderSpike = new THREE.CapsuleGeometry(0.02, 0.08, 3, 5);
  const lavenderStem = new THREE.CylinderGeometry(0.005, 0.009, 0.36, 4);
  lavenderStem.translate(0, 0.18, 0);
  const roseBloom = new THREE.IcosahedronGeometry(0.055, 0);
  return {
    book,
    page,
    flowerStem,
    flowerHead,
    leafBlob,
    lavenderSpike,
    lavenderStem,
    roseBloom,
  };
}

export type StudioGeometry = ReturnType<typeof buildGeometry>;

let GEOMETRY_CACHE: StudioGeometry | null = null;

export function studioGeometry(): StudioGeometry {
  if (!GEOMETRY_CACHE) GEOMETRY_CACHE = buildGeometry();
  return GEOMETRY_CACHE;
}

export { BOOK_COLORS };
