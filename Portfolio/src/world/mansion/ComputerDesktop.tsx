"use client";

/**
 * The study monitor on the mansion desk.
 *
 * Prop contract (chosen deliberately): `{ progressRef }` rather than a numeric
 * `progress` prop. The screen brightens inside `useFrame` by reading the shared
 * mutable progress box, so the mansion never has to re-render React state on
 * every scroll frame.
 *
 * The screen is a procedural canvas texture only -- no external images, fonts,
 * or network requests. The copy is limited to the programme name, the three
 * content tabs, and a fictional clock; nothing here invents personal facts.
 * `document` is only touched lazily (and only when available), so this module
 * is safe to import during server rendering.
 */

import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { smoothstep } from "@/lib/motion";
import { mergeParts, type GeometryPart } from "@/world/lib/geometry";
import type { ProgressRef } from "@/types/journey";

const SCREEN_WIDTH = 0.92;
const SCREEN_HEIGHT = 0.56;
const FONT_STACK = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

let CACHED_SCREEN: THREE.CanvasTexture | null | undefined;

function rounded(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

function drawWindowChip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  title: string,
  accent: string,
): void {
  // Soft drop shadow.
  ctx.save();
  ctx.shadowColor = "rgba(26, 18, 38, 0.35)";
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = "#f7eeda";
  rounded(ctx, x, y, width, height, 16);
  ctx.restore();

  // Header band.
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(x, y, width, 38, [16, 16, 0, 0]);
  ctx.fill();

  // Traffic-light dots.
  const dots = ["#e8a0b9", "#e4c273", "#a8b99b"];
  for (let i = 0; i < dots.length; i += 1) {
    ctx.beginPath();
    ctx.arc(x + 18 + i * 16, y + 19, 5, 0, Math.PI * 2);
    ctx.fillStyle = dots[i];
    ctx.fill();
  }

  // Window title.
  ctx.fillStyle = "#fff8ea";
  ctx.font = `700 24px ${FONT_STACK}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(title, x + 74, y + 20);

  // A small ornamental icon and three placeholder rules. No extra copy.
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.22;
  ctx.beginPath();
  ctx.arc(x + 42, y + 88, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.fillStyle = "#5f4b62";
  ctx.globalAlpha = 0.28;
  rounded(ctx, x + 82, y + 66, width - 118, 13, 6);
  rounded(ctx, x + 82, y + 94, width - 150, 12, 6);
  rounded(ctx, x + 82, y + 120, width - 178, 12, 6);
  ctx.globalAlpha = 1;

  // A soft inner border.
  ctx.strokeStyle = "rgba(95, 75, 98, 0.16)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x + 1, y + 1, width - 2, height - 2, 15);
  ctx.stroke();
}

function drawDesktopCanvas(): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;

  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 480;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Night-lavender desktop wash.
  const background = ctx.createLinearGradient(0, 0, 0, canvas.height);
  background.addColorStop(0, "#2f2746");
  background.addColorStop(0.55, "#4a3a5f");
  background.addColorStop(1, "#6a5178");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // A warm lamp bloom from the upper middle.
  const bloom = ctx.createRadialGradient(390, 120, 30, 390, 120, 360);
  bloom.addColorStop(0, "rgba(255, 216, 166, 0.24)");
  bloom.addColorStop(1, "rgba(255, 216, 166, 0)");
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // A quiet field of stars.
  ctx.fillStyle = "rgba(245, 232, 211, 0.55)";
  for (let i = 0; i < 46; i += 1) {
    const x = (i * 137.5 + 29) % canvas.width;
    const y = (i * 71.3 + 23) % 400;
    const radius = i % 5 === 0 ? 2.2 : 1.1;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Three open windows: About, Skills, Work.
  drawWindowChip(ctx, 48, 92, 306, 164, "About", "#8a6fae");
  drawWindowChip(ctx, 390, 72, 326, 178, "Skills", "#c76a8d");
  drawWindowChip(ctx, 252, 278, 386, 148, "Work", "#7e9a63");

  // Taskbar.
  const bar = ctx.createLinearGradient(0, 432, 0, 480);
  bar.addColorStop(0, "rgba(38, 29, 52, 0.94)");
  bar.addColorStop(1, "rgba(26, 19, 36, 0.98)");
  ctx.fillStyle = bar;
  ctx.fillRect(0, 432, canvas.width, 48);
  ctx.fillStyle = "rgba(245, 232, 211, 0.14)";
  ctx.fillRect(0, 432, canvas.width, 1.5);

  // Start chip.
  ctx.fillStyle = "#c5a363";
  rounded(ctx, 16, 440, 156, 32, 9);
  ctx.fillStyle = "#2a2138";
  ctx.font = `700 19px ${FONT_STACK}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("KHUSLEN.exe", 28, 457);

  // Clock.
  ctx.fillStyle = "#f5e8d3";
  ctx.font = `600 20px ${FONT_STACK}`;
  ctx.textAlign = "right";
  ctx.fillText("21:41", 748, 457);
  ctx.textAlign = "left";

  // Cursor: a tiny arrow with a dark outline.
  ctx.beginPath();
  ctx.moveTo(574, 344);
  ctx.lineTo(574, 378);
  ctx.lineTo(583, 369);
  ctx.lineTo(590, 384);
  ctx.lineTo(598, 380);
  ctx.lineTo(591, 366);
  ctx.lineTo(604, 365);
  ctx.closePath();
  ctx.fillStyle = "#fdf7ea";
  ctx.fill();
  ctx.strokeStyle = "#2a2138";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  return canvas;
}

function screenTexture(): THREE.CanvasTexture | null {
  if (CACHED_SCREEN !== undefined) return CACHED_SCREEN;
  const canvas = drawDesktopCanvas();
  if (!canvas) {
    CACHED_SCREEN = null;
    return null;
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  CACHED_SCREEN = texture;
  return texture;
}

function monitorFrame(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [
    {
      geometry: new THREE.BoxGeometry(0.46, 0.035, 0.28),
      matrix: new THREE.Matrix4().makeTranslation(0, 0.0175, 0),
    },
    {
      geometry: new THREE.BoxGeometry(0.075, 0.24, 0.075),
      matrix: new THREE.Matrix4().makeTranslation(0, 0.145, 0),
    },
    {
      geometry: new THREE.BoxGeometry(1.0, 0.62, 0.07),
      matrix: new THREE.Matrix4().makeTranslation(0, 0.53, 0),
    },
    // Camera dot above the screen.
    {
      geometry: new THREE.BoxGeometry(0.022, 0.022, 0.012),
      matrix: new THREE.Matrix4().makeTranslation(0, 0.805, 0.043),
    },
  ];
  return mergeParts(parts);
}

export default function ComputerDesktop({
  progressRef,
}: {
  progressRef: ProgressRef;
}) {
  const texture = useMemo(() => screenTexture(), []);

  const frameMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#2b2330",
        roughness: 0.38,
        metalness: 0.22,
      }),
    [],
  );

  const screenMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#f7eeda",
        map: texture,
        emissive: new THREE.Color("#ffd9a8"),
        emissiveMap: texture,
        emissiveIntensity: 0.55,
        roughness: 0.36,
        metalness: 0,
        toneMapped: false,
      }),
    [texture],
  );

  const frameGeometry = useMemo(() => monitorFrame(), []);

  useFrame(() => {
    const p = progressRef.current;
    // Brighten for the study beat at .86-.92, then settle slightly at campfire.
    const focus = smoothstep(0.8, 0.87, p);
    const settle = smoothstep(0.94, 1, p);
    const night = smoothstep(0.9, 0.96, p);
    screenMaterial.emissiveIntensity =
      0.32 + focus * 1.3 - settle * 0.22 + night * 0.18;
  });

  return (
    <group name="mansion-computer-desktop">
      <mesh
        geometry={frameGeometry}
        material={frameMaterial}
        castShadow={false}
        receiveShadow={false}
      />
      <mesh
        position={[0, 0.53, 0.041]}
        material={screenMaterial}
        castShadow={false}
        receiveShadow={false}
      >
        <planeGeometry args={[SCREEN_WIDTH, SCREEN_HEIGHT]} />
      </mesh>
    </group>
  );
}
