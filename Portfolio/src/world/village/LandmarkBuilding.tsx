"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { Landmark, LandmarkKind } from "@/data/landmarks";
import { PALETTE } from "@/world/config";
import {
  gableInfillGeometry,
  mergeParts,
  roofSlopesGeometry,
} from "@/world/lib/geometry";
import { buildingFoldAt } from "@/world/timeline";
import {
  plasterTexture,
  roofTexture,
  signTexture,
} from "@/world/assets/proceduralTextures";
import type { ProgressRef } from "@/types/journey";

type Spec = {
  width: number;
  depth: number;
  height: number;
  roofHeight: number;
  ridge: "x" | "z";
};

const SPECS: Record<LandmarkKind, Spec> = {
  guild: { width: 5.6, depth: 4.8, height: 3.5, roofHeight: 1.9, ridge: "x" },
  tailor: { width: 3.5, depth: 3.1, height: 2.6, roofHeight: 1.35, ridge: "z" },
  apothecary: { width: 3.3, depth: 3.0, height: 2.7, roofHeight: 1.5, ridge: "z" },
  cafe: { width: 3.9, depth: 3.3, height: 2.7, roofHeight: 1.45, ridge: "z" },
  lodge: { width: 6.0, depth: 4.0, height: 2.9, roofHeight: 2.0, ridge: "x" },
  observatory: { width: 3.6, depth: 3.2, height: 2.3, roofHeight: 1.2, ridge: "z" },
  stable: { width: 4.8, depth: 3.5, height: 2.5, roofHeight: 1.5, ridge: "x" },
};

type BatchKey =
  | "wall"
  | "roof"
  | "accent"
  | "trim"
  | "white"
  | "darkWood"
  | "window"
  | "stone"
  | "gold"
  | "cloth"
  | "blossom"
  | "leaf"
  | "hay"
  | "smoke"
  | "water";

type BatchMap = Partial<Record<BatchKey, THREE.BufferGeometry>>;
type Rot = [number, number, number];

const BASE = 0.3;

/**
 * Imperative batching kit. Every material becomes one merged geometry, so a
 * whole timber-framed façade costs a draw call per material instead of one per
 * plank.
 */
function createBatcher() {
  const parts = new Map<
    BatchKey,
    { geometry: THREE.BufferGeometry; matrix?: THREE.Matrix4 }[]
  >();
  const euler = new THREE.Euler();

  const add = (
    key: BatchKey,
    geometry: THREE.BufferGeometry,
    x = 0,
    y = 0,
    z = 0,
    rot?: Rot,
  ) => {
    let matrix: THREE.Matrix4 | undefined;
    if (rot) {
      matrix = new THREE.Matrix4().makeRotationFromEuler(
        euler.set(rot[0], rot[1], rot[2], "YXZ"),
      );
    } else {
      matrix = new THREE.Matrix4();
    }
    matrix.setPosition(x, y, z);
    const list = parts.get(key);
    if (list) list.push({ geometry, matrix });
    else parts.set(key, [{ geometry, matrix }]);
  };

  const box = (
    key: BatchKey,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    rot?: Rot,
  ) => add(key, new THREE.BoxGeometry(w, h, d), x, y, z, rot);

  const cylinder = (
    key: BatchKey,
    rTop: number,
    rBottom: number,
    h: number,
    segments: number,
    x: number,
    y: number,
    z: number,
    rot?: Rot,
  ) =>
    add(
      key,
      new THREE.CylinderGeometry(rTop, rBottom, h, segments, 1, false),
      x,
      y,
      z,
      rot,
    );

  const sphere = (
    key: BatchKey,
    radius: number,
    x: number,
    y: number,
    z: number,
    widthSegments = 12,
    heightSegments = 8,
  ) =>
    add(
      key,
      new THREE.SphereGeometry(radius, widthSegments, heightSegments),
      x,
      y,
      z,
    );

  const circle = (
    key: BatchKey,
    radius: number,
    x: number,
    y: number,
    z: number,
    half = false,
  ) =>
    add(
      key,
      new THREE.CircleGeometry(radius, 20, 0, half ? Math.PI : Math.PI * 2),
      x,
      y,
      z,
    );

  const torus = (
    key: BatchKey,
    radius: number,
    tube: number,
    x: number,
    y: number,
    z: number,
    rot?: Rot,
    half = false,
  ) =>
    add(
      key,
      new THREE.TorusGeometry(radius, tube, 6, 20, half ? Math.PI : Math.PI * 2),
      x,
      y,
      z,
      rot,
    );

  const finish = (): BatchMap => {
    const built: BatchMap = {};
    parts.forEach((value, key) => {
      if (value.length > 0) built[key] = mergeParts(value);
    });
    return built;
  };

  return { add, box, cylinder, sphere, circle, torus, finish };
}

/** One timber-framed cottage shell plus a kind-specific silhouette. */
function buildLandmark(kind: LandmarkKind): BatchMap {
  const spec = SPECS[kind];
  const { width: w, depth: d, height: h, roofHeight: rh, ridge } = spec;
  const b = createBatcher();
  const { box, cylinder, sphere, circle, torus, add } = b;
  const frontZ = d / 2;
  const wallTop = BASE + h;
  const roofBase = wallTop;

  // Stone footing and a pair of shallow stone steps.
  box("stone", w + 0.4, 0.3, d + 0.4, 0, 0.15, 0);
  box("stone", w + 0.55, 0.07, d + 0.55, 0, 0.035, 0);
  box("stone", 1.8, 0.15, 0.6, 0, 0.075, frontZ + 0.58);
  box("stone", 1.55, 0.15, 0.5, 0, 0.225, frontZ + 0.32);

  // Hanging shop sign posts, board and brass rails. Baking them into the same
  // per-material batches as the shell removes eight extra meshes per landmark;
  // only the textured sign face stays a separate, hover-lit mesh.
  const signX = w / 2 + 0.9;
  const signZ = d / 2 + 0.78;
  box("darkWood", 0.09, 2.1, 0.09, signX - 0.95, 1.05, signZ);
  box("darkWood", 0.09, 2.1, 0.09, signX + 0.95, 1.05, signZ);
  sphere("gold", 0.065, signX - 0.95, 2.13, signZ, 8, 6);
  sphere("gold", 0.065, signX + 0.95, 2.13, signZ, 8, 6);
  box("darkWood", 2.5, 0.9, 0.12, signX, 1.9, signZ);
  box("gold", 2.62, 0.05, 0.14, signX, 2.37, signZ);
  box("gold", 2.62, 0.045, 0.14, signX, 1.43, signZ);

  if (kind === "observatory") {
    buildObservatory();
  } else {
    // Plaster wall block.
    box("wall", w, h, d, 0, BASE + h / 2, 0);

    // Deep shingled roof. The slopes overhang the walls; the gable ends are
    // filled with plaster rather than the flat prism the old kit used.
    if (ridge === "z") {
      add("roof", roofSlopesGeometry(w, d, rh, 0.85, 0.85), 0, roofBase, 0);
      add("wall", gableInfillGeometry(w - 0.04, rh), 0, roofBase, d / 2 + 0.005);
      add("wall", gableInfillGeometry(w - 0.04, rh), 0, roofBase, -d / 2 - 0.005, [
        0,
        Math.PI,
        0,
      ]);
      box("darkWood", 0.14, 0.13, d + 1.4, 0, roofBase + rh, 0);
      gableTimber(0, roofBase, frontZ + 0.06, w, rh, 1);
    } else {
      add("roof", roofSlopesGeometry(d, w, rh, 0.85, 0.85), 0, roofBase, 0, [
        0,
        Math.PI / 2,
        0,
      ]);
      box("darkWood", w + 1.4, 0.13, 0.14, 0, roofBase + rh, 0);
    }

    // Timber corner posts, sill/top plates, studs and diagonal braces.
    const post = 0.15;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        box(
          "darkWood",
          post,
          h,
          post,
          sx * (w / 2 - 0.08),
          BASE + h / 2,
          sz * (d / 2 - 0.08),
        );
      }
      box(
        "darkWood",
        0.1,
        h * 0.92,
        0.09,
        sx * (w / 2 - 0.36),
        BASE + h / 2,
        frontZ + 0.02,
      );
    }
    box("darkWood", w + 0.16, 0.14, 0.12, 0, BASE + 0.1, frontZ + 0.015);
    box("darkWood", w + 0.2, 0.16, 0.13, 0, wallTop - 0.09, frontZ + 0.015);
    box(
      "darkWood",
      0.09,
      h * 0.5,
      0.07,
      -w * 0.24,
      BASE + h * 0.27,
      frontZ + 0.03,
      [0, 0, 0.74],
    );
    box(
      "darkWood",
      0.09,
      h * 0.5,
      0.07,
      w * 0.24,
      BASE + h * 0.27,
      frontZ + 0.03,
      [0, 0, -0.74],
    );

    sideFacade();

    // Kind-specific volumes and façade furniture.
    if (kind === "guild") {
      box("trim", 0.95, 0.75, 0.95, 0, roofBase + rh + 0.35, -0.1);
      box("trim", 1.15, 0.1, 1.15, 0, roofBase + rh + 0.74, -0.1);
      cylinder("accent", 0.75, 0.82, 0.75, 4, 0, roofBase + rh + 1.15, -0.1, [
        0,
        Math.PI / 4,
        0,
      ]);
      sphere("gold", 0.12, 0, roofBase + rh + 1.58, -0.1, 8, 6);
      for (const sx of [-1, 1]) {
        box("gold", 0.5, 0.05, 0.05, sx * 1.75, BASE + 2.62, frontZ + 0.16);
        add(
          "cloth",
          new THREE.PlaneGeometry(0.48, 1.25),
          sx * 1.75,
          BASE + 2.0,
          frontZ + 0.16,
        );
      }
      addWindow(-2.0, BASE + 1.0, 0.7, 1.6, frontZ + 0.01);
      addWindow(2.0, BASE + 1.0, 0.7, 1.6, frontZ + 0.01);
      addWindow(-1.05, BASE + 1.15, 0.58, 1.25, frontZ + 0.01);
      addWindow(1.05, BASE + 1.15, 0.58, 1.25, frontZ + 0.01);
      addDoor(1.35, 2.05);
      dormer(-1.1);
      dormer(1.1);
      chimney(-w * 0.28, 1.35);
      smoke();
    } else if (kind === "tailor") {
      addWindow(-1.12, BASE + 1.0, 0.66, 1.05, frontZ + 0.01);
      addWindow(1.12, BASE + 1.0, 0.66, 1.05, frontZ + 0.01);
      addDoor(0.92, 1.68);
      atticWindow(0, roofBase + 0.28, 0.32);
      awning(BASE + 1.96, w - 0.15, 0.85, 7);
      cylinder("darkWood", 0.04, 0.05, 0.7, 6, -1.25, BASE + 0.35, frontZ + 0.62);
      cylinder("white", 0.28, 0.16, 0.85, 10, -1.25, BASE + 1.05, frontZ + 0.62);
      sphere("white", 0.12, -1.25, BASE + 1.55, frontZ + 0.62, 8, 6);
      torus("accent", 0.2, 0.07, 1.3, BASE + 0.55, frontZ + 0.62);
      box("accent", 0.28, 0.22, 0.28, 1.32, BASE + 0.11, frontZ + 0.55);
      chimney(w * 0.27, 1.0);
    } else if (kind === "apothecary") {
      addWindow(-1.02, BASE + 1.05, 0.6, 1.0, frontZ + 0.01);
      addWindow(1.02, BASE + 1.05, 0.6, 1.0, frontZ + 0.01);
      addDoor(0.9, 1.66);
      atticWindow(0, roofBase + 0.24, 0.26);
      box("darkWood", 0.06, 0.06, 0.7, -w / 2 - 0.3, BASE + 2.25, frontZ + 0.1);
      box("gold", 0.05, 0.28, 0.05, -w / 2 - 0.62, BASE + 2.1, frontZ + 0.4);
      torus("gold", 0.32, 0.05, -w / 2 - 0.62, BASE + 1.85, frontZ + 0.4);
      circle("accent", 0.29, -w / 2 - 0.62, BASE + 1.85, frontZ + 0.4);
      circle("window", 0.17, -w / 2 - 0.62, BASE + 1.85, frontZ + 0.42);
      for (const sx of [-1, 1]) {
        cylinder(
          "window",
          0.07,
          0.08,
          0.2,
          8,
          sx * (w / 2 - 0.38),
          BASE + 0.42,
          frontZ + 0.2,
        );
        cylinder(
          "trim",
          0.085,
          0.085,
          0.05,
          8,
          sx * (w / 2 - 0.38),
          BASE + 0.55,
          frontZ + 0.2,
        );
        sphere(
          "leaf",
          0.12,
          sx * (w / 2 - 0.38),
          BASE + 0.62,
          frontZ + 0.2,
          7,
          5,
        );
      }
      box("darkWood", 0.38, 0.3, 0.32, w / 2 - 0.55, BASE + 0.16, frontZ + 0.4);
      box("hay", 0.3, 0.2, 0.26, -w / 2 + 0.5, BASE + 0.11, frontZ + 0.36);
      chimney(-w * 0.26, 1.2);
    } else if (kind === "cafe") {
      addWindow(-1.2, BASE + 1.05, 0.7, 1.1, frontZ + 0.01);
      addWindow(1.2, BASE + 1.05, 0.7, 1.1, frontZ + 0.01);
      addDoor(0.98, 1.7);
      atticWindow(0, roofBase + 0.28, 0.34);
      awning(BASE + 2.02, w - 0.1, 1.0, 8);
      for (let i = 0; i < 5; i += 1) {
        sphere(
          "window",
          0.055,
          -w / 2 + 0.45 + i * ((w - 0.9) / 4),
          BASE + 2.42,
          frontZ + 0.31,
          6,
          4,
        );
      }
      cylinder("darkWood", 0.06, 0.08, 0.65, 7, 1.15, BASE + 0.33, frontZ + 0.85);
      cylinder("trim", 0.52, 0.52, 0.07, 16, 1.15, BASE + 0.68, frontZ + 0.85);
      for (const sx of [-0.62, 0.62]) {
        cylinder(
          "darkWood",
          0.12,
          0.15,
          0.32,
          8,
          1.15 + sx,
          BASE + 0.16,
          frontZ + 0.85 + (sx > 0 ? 0.35 : -0.35),
        );
        cylinder(
          "accent",
          0.15,
          0.16,
          0.06,
          10,
          1.15 + sx,
          BASE + 0.34,
          frontZ + 0.85 + (sx > 0 ? 0.35 : -0.35),
        );
      }
      cylinder("trim", 0.07, 0.06, 0.16, 8, 1.15, BASE + 0.78, frontZ + 0.85);
      chimney(w * 0.27, 1.25);
      smoke();
    } else if (kind === "lodge") {
      addWindow(-2.05, BASE + 1.05, 0.8, 1.2, frontZ + 0.01);
      addWindow(2.05, BASE + 1.05, 0.8, 1.2, frontZ + 0.01);
      addWindow(-1.0, BASE + 1.1, 0.62, 1.0, frontZ + 0.01);
      addWindow(1.0, BASE + 1.1, 0.62, 1.0, frontZ + 0.01);
      addDoor(1.2, 1.9);
      dormer(-1.5);
      dormer(1.5);
      chimney(-w * 0.3, 1.5);
      chimney(w * 0.28, 1.3);
      smoke();
      for (const sx of [-1, 1]) {
        box(
          "darkWood",
          0.14,
          2.15,
          0.14,
          sx * (w / 2 - 0.5),
          BASE + 1.07,
          frontZ + 1.05,
        );
      }
      box("darkWood", w - 0.8, 0.16, 1.3, 0, BASE + 2.14, frontZ + 0.55);
      box("darkWood", w - 0.9, 0.1, 1.2, 0, BASE + 2.22, frontZ + 0.55, [
        -0.12,
        0,
        0,
      ]);
      box("trim", 2.2, 0.1, 0.42, -1.8, BASE + 0.48, frontZ + 0.9);
      for (const sx of [-2.65, -0.95]) {
        box("darkWood", 0.09, 0.38, 0.09, sx, BASE + 0.28, frontZ + 0.9);
      }
      box("darkWood", 0.12, 0.42, 0.12, -1.8, BASE + 0.24, frontZ + 1.12);
      for (const sx of [-2.2, 2.2]) {
        box("gold", 0.04, 0.04, 0.3, sx, BASE + 2.02, frontZ + 0.98);
        sphere("window", 0.1, sx, BASE + 1.92, frontZ + 1.12, 8, 6);
        cylinder("darkWood", 0.11, 0.11, 0.05, 8, sx, BASE + 1.98, frontZ + 1.12);
      }
    } else if (kind === "stable") {
      const doorW = 2.0;
      const doorH = 1.85;
      box("darkWood", doorW, doorH, 0.08, 0, BASE + doorH / 2, frontZ + 0.03);
      box("hay", doorW - 0.28, doorH - 0.3, 0.06, 0, BASE + doorH / 2 - 0.05, frontZ + 0.08);
      box("darkWood", 0.14, doorH, 0.12, -(doorW / 2 + 0.05), BASE + doorH / 2, frontZ + 0.06);
      box("darkWood", 0.14, doorH, 0.12, doorW / 2 + 0.05, BASE + doorH / 2, frontZ + 0.06);
      box("trim", doorW + 0.4, 0.14, 0.14, 0, BASE + doorH + 0.02, frontZ + 0.06);
      box("darkWood", 0.1, doorH * 1.1, 0.08, 0, BASE + doorH / 2, frontZ + 0.14, [0, 0, 0.72]);
      box("darkWood", 0.1, doorH * 1.1, 0.08, 0, BASE + doorH / 2, frontZ + 0.14, [0, 0, -0.72]);
      box("darkWood", 0.8, 0.7, 0.08, 0, BASE + h - 0.55, frontZ + 0.02);
      box("hay", 0.66, 0.55, 0.06, 0, BASE + h - 0.55, frontZ + 0.06);
      addWindow(-1.85, BASE + 0.95, 0.5, 0.8, frontZ + 0.01, false);
      addWindow(1.85, BASE + 0.95, 0.5, 0.8, frontZ + 0.01, false);
      for (const [x, z, s] of [
        [-2.35, frontZ + 0.55, 1],
        [2.35, frontZ + 0.6, 0.9],
      ]) {
        box("hay", 0.55 * s, 0.42 * s, 0.5 * s, x, BASE + 0.21 * s, z);
        box("darkWood", 0.58 * s, 0.05, 0.53 * s, x, BASE + 0.2 * s, z);
      }
      box("darkWood", 1.2, 0.36, 0.42, -1.35, BASE + 0.2, frontZ + 1.1);
      box("water", 1.05, 0.04, 0.3, -1.35, BASE + 0.36, frontZ + 1.1);
      cylinder("darkWood", 0.22, 0.24, 0.5, 10, 1.5, BASE + 0.25, frontZ + 1.05);
      box("accent", 0.48, 0.05, 0.48, 1.5, BASE + 0.4, frontZ + 1.05);
      for (const sx of [-1, 1]) {
        for (let i = 0; i < 3; i += 1) {
          box(
            "darkWood",
            0.09,
            0.6,
            0.09,
            sx * (w / 2 + 0.55 + i * 0.65),
            BASE + 0.3,
            frontZ + 0.2,
          );
        }
        box("darkWood", 1.55, 0.08, 0.07, sx * (w / 2 + 1.2), BASE + 0.45, frontZ + 0.2);
        box("darkWood", 1.55, 0.07, 0.07, sx * (w / 2 + 1.2), BASE + 0.22, frontZ + 0.2);
      }
      box("gold", 0.04, 0.55, 0.04, 0.5, roofBase + rh + 0.27, 0);
      box("gold", 0.5, 0.04, 0.04, 0.5, roofBase + rh + 0.45, 0);
      sphere("gold", 0.07, 0.5, roofBase + rh + 0.55, 0, 6, 5);
      chimney(-w * 0.24, 1.1);
    }
  }

  // ---------------------------------------------------------------------
  // Shared façade helpers (hoisted so every kind branch above can call them).

  function addDoor(doorWidth: number, doorHeight: number) {
    const r = doorWidth / 2;
    const rectH = doorHeight - r;
    box("darkWood", doorWidth, rectH, 0.09, 0, BASE + rectH / 2, frontZ + 0.045);
    circle("darkWood", r, 0, BASE + rectH, frontZ + 0.065, true);
    box(
      "trim",
      0.1,
      rectH + 0.06,
      0.15,
      -(doorWidth / 2 + 0.04),
      BASE + rectH / 2,
      frontZ + 0.03,
    );
    box(
      "trim",
      0.1,
      rectH + 0.06,
      0.15,
      doorWidth / 2 + 0.04,
      BASE + rectH / 2,
      frontZ + 0.03,
    );
    torus("trim", r + 0.035, 0.055, 0, BASE + rectH, frontZ + 0.055, undefined, true);
    for (const sx of [-0.28, 0, 0.28]) {
      box(
        "darkWood",
        0.025,
        rectH * 0.85,
        0.02,
        sx * doorWidth,
        BASE + rectH * 0.5,
        frontZ + 0.095,
      );
    }
    sphere(
      "gold",
      0.055,
      doorWidth * 0.3,
      BASE + Math.min(0.95, rectH * 0.55),
      frontZ + 0.12,
      7,
      5,
    );
    box("gold", 0.05, 0.05, 0.26, doorWidth / 2 + 0.28, BASE + doorHeight + 0.06, frontZ + 0.13);
    sphere(
      "window",
      0.1,
      doorWidth / 2 + 0.28,
      BASE + doorHeight - 0.02,
      frontZ + 0.27,
      8,
      6,
    );
    cylinder(
      "darkWood",
      0.13,
      0.13,
      0.04,
      8,
      doorWidth / 2 + 0.28,
      BASE + doorHeight + 0.08,
      frontZ + 0.27,
    );
  }

  function atticWindow(x: number, y: number, radius: number) {
    circle("window", radius, x, y, frontZ + 0.055);
    torus("gold", radius + 0.035, 0.035, x, y, frontZ + 0.06);
    box("darkWood", radius * 2, 0.035, 0.04, x, y, frontZ + 0.075);
    box("darkWood", 0.035, radius * 2, 0.04, x, y, frontZ + 0.075);
  }

  function addWindow(
    x: number,
    baseY: number,
    windowWidth: number,
    windowHeight: number,
    z: number,
    flowers = true,
  ) {
    const r = windowWidth / 2;
    const rectH = windowHeight - r;
    box("window", windowWidth, rectH, 0.06, x, baseY + rectH / 2, z + 0.02);
    circle("window", r, x, baseY + rectH, z + 0.05, true);
    box(
      "trim",
      0.08,
      rectH + 0.06,
      0.12,
      x - (windowWidth / 2 + 0.045),
      baseY + rectH / 2,
      z + 0.03,
    );
    box(
      "trim",
      0.08,
      rectH + 0.06,
      0.12,
      x + (windowWidth / 2 + 0.045),
      baseY + rectH / 2,
      z + 0.03,
    );
    torus("gold", r + 0.035, 0.04, x, baseY + rectH, z + 0.055, undefined, true);
    box("trim", windowWidth + 0.3, 0.09, 0.18, x, baseY - 0.06, z + 0.08);
    box("darkWood", 0.035, rectH * 0.9, 0.035, x, baseY + rectH * 0.45, z + 0.075);
    box("darkWood", windowWidth * 0.98, 0.035, 0.035, x, baseY + rectH * 0.55, z + 0.075);
    if (flowers) {
      box("accent", windowWidth + 0.2, 0.16, 0.22, x, baseY - 0.2, z + 0.12);
      for (let i = 0; i < 4; i += 1) {
        const px = x - windowWidth * 0.34 + (windowWidth * 0.68 * i) / 3;
        sphere("blossom", 0.07, px, baseY - 0.1, z + 0.19, 6, 5);
        sphere("leaf", 0.06, px + 0.06, baseY - 0.15, z + 0.17, 5, 4);
      }
    }
  }

  /**
   * Side elevations are visible whenever the camera walks past a building.
   * Without plates, studs and a warm side window they read as blank coloured
   * slabs, so each shell gets a simple timber-framed side bay.
   */
  function sideFacade() {
    const sideX = w / 2 + 0.012;
    for (const sx of [-1, 1]) {
      box("darkWood", 0.1, 0.13, d + 0.1, sx * (w / 2 + 0.008), BASE + 0.1, 0);
      box("darkWood", 0.1, 0.14, d + 0.12, sx * (w / 2 + 0.008), BASE + h - 0.1, 0);
      for (const sz of [-1, 1]) {
        box(
          "darkWood",
          0.09,
          h * 0.9,
          0.09,
          sx * (w / 2 + 0.006),
          BASE + h / 2,
          sz * d * 0.4,
        );
      }
      for (const sz of [-1, 1]) {
        const z = sz * d * 0.22;
        const paneW = 0.62;
        const paneH = 0.82;
        const y = BASE + 1.18;
        box("window", 0.04, paneH, paneW, sx * sideX, y, z);
        box("darkWood", 0.04, paneH, 0.03, sx * (sideX + 0.024), y, z);
        box("darkWood", 0.04, 0.03, paneW, sx * (sideX + 0.024), y, z);
        box(
          "trim",
          0.09,
          0.07,
          paneW + 0.18,
          sx * (sideX + 0.02),
          y + paneH / 2 + 0.03,
          z,
        );
        box(
          "trim",
          0.09,
          0.07,
          paneW + 0.18,
          sx * (sideX + 0.02),
          y - paneH / 2 - 0.03,
          z,
        );
        box(
          "trim",
          0.09,
          paneH + 0.16,
          0.07,
          sx * (sideX + 0.02),
          y,
          z - paneW / 2 - 0.03,
        );
        box(
          "trim",
          0.09,
          paneH + 0.16,
          0.07,
          sx * (sideX + 0.02),
          y,
          z + paneW / 2 + 0.03,
        );
        box(
          "trim",
          0.16,
          0.07,
          paneW + 0.3,
          sx * (sideX + 0.05),
          y - paneH / 2 - 0.08,
          z,
        );
        if (sz > 0) {
          box(
            "accent",
            0.2,
            0.16,
            paneW + 0.16,
            sx * (sideX + 0.07),
            y - paneH / 2 - 0.2,
            z,
          );
          for (let i = 0; i < 3; i += 1) {
            sphere(
              "blossom",
              0.06,
              sx * (sideX + 0.18),
              y - paneH / 2 - 0.08,
              z - paneW * 0.3 + i * paneW * 0.3,
              6,
              5,
            );
          }
        }
      }
    }
  }

  function gableTimber(
    x: number,
    baseY: number,
    z: number,
    span: number,
    rise: number,
    facing: number,
  ) {
    box("darkWood", 0.1, rise, 0.08, x, baseY + rise / 2, z);
    for (const sx of [-1, 1]) {
      const angle = Math.atan2(rise, span / 2) * (facing > 0 ? sx : -sx);
      // Keep the braces strictly inside the triangular gable: their centres
      // sit on the true rafter midpoints and the length is trimmed slightly so
      // no timber pokes through the roof when seen from a low street angle.
      box(
        "darkWood",
        0.09,
        Math.hypot(span / 2, rise) - 0.16,
        0.07,
        x + (sx * span) / 4,
        baseY + rise / 2,
        z,
        [0, 0, angle],
      );
    }
    // The collar spans the gable at 28% of the rise, where the triangle is
    // already narrower than the wall.
    box("darkWood", span * 0.64, 0.09, 0.07, x, baseY + rise * 0.28, z);
  }

  function awning(y: number, span: number, depth: number, slats: number) {
    const slat = span / slats;
    for (let i = 0; i < slats; i += 1) {
      const x = -span / 2 + slat * (i + 0.5);
      box(
        i % 2 === 0 ? "accent" : "white",
        slat * 0.96,
        0.05,
        depth,
        x,
        y,
        frontZ + 0.45,
        [-0.48, 0, 0],
      );
    }
    for (let i = 0; i < slats; i += 1) {
      const x = -span / 2 + slat * (i + 0.5);
      box(
        i % 2 === 0 ? "white" : "accent",
        slat * 0.9,
        0.18,
        0.04,
        x,
        y - 0.33,
        frontZ + 0.83,
      );
    }
    for (const sx of [-1, 1]) {
      box("gold", 0.04, 0.04, depth * 0.9, sx * (span / 2), y - 0.02, frontZ + 0.45);
    }
  }

  function dormer(x: number) {
    const reach = d / 2 + 0.85;
    const t = 0.36;
    const slopeZ = reach * (1 - t);
    const slopeY = roofBase + rh * t;
    box("wall", 0.95, 0.62, 0.72, x, slopeY + 0.28, slopeZ + 0.12);
    box("trim", 0.2, 0.55, 0.6, x - 0.45, slopeY + 0.26, slopeZ + 0.12);
    box("trim", 0.2, 0.55, 0.6, x + 0.45, slopeY + 0.26, slopeZ + 0.12);
    add(
      "roof",
      roofSlopesGeometry(0.95, 0.72, 0.33, 0.13, 0.13),
      x,
      slopeY + 0.58,
      slopeZ + 0.12,
    );
    circle("window", 0.17, x, slopeY + 0.36, slopeZ + 0.49);
    torus("gold", 0.2, 0.03, x, slopeY + 0.36, slopeZ + 0.5);
  }

  function chimney(x: number, height: number) {
    // Chimneys sit on the back slope; raise the stack so the stone shaft and
    // its cap stay visible above the ridge instead of reading as a floating
    // coloured slab behind the roof.
    const stack = height + 0.55;
    const y = roofBase + rh * 0.62 + stack / 2 - 0.2;
    box("stone", 0.52, stack, 0.52, x, y, -d * 0.18);
    box("stone", 0.7, 0.12, 0.7, x, y + stack / 2, -d * 0.18);
    box("accent", 0.58, 0.12, 0.58, x, y + stack / 2 + 0.1, -d * 0.18);
  }

  function smoke() {
    for (let i = 0; i < 3; i += 1) {
      sphere(
        "smoke",
        0.2 + i * 0.07,
        0.24 + i * 0.13,
        roofBase + rh + 1.0 + i * 0.34,
        -d * 0.18,
        7,
        5,
      );
    }
  }

  function buildObservatory() {
    // Stone drum, plaster lantern stage, lilac dome and brass telescope.
    cylinder("stone", 1.62, 1.72, 0.5, 20, 0, 0.25, 0);
    cylinder("stone", 1.32, 1.48, 3.15, 20, 0, BASE + 1.6, 0);
    torus("trim", 1.48, 0.07, 0, BASE + 3.18, 0);
    cylinder("wall", 1.5, 1.36, 1.15, 20, 0, BASE + 3.75, 0);
    torus("accent", 1.5, 0.08, 0, BASE + 4.32, 0);
    add(
      "roof",
      new THREE.SphereGeometry(1.68, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      0,
      BASE + 4.32,
      0,
    );
    torus("gold", 1.66, 0.045, 0, BASE + 4.34, 0);
    torus("gold", 1.62, 0.035, 0, BASE + 4.36, 0, [Math.PI / 2, 0, 0]);
    torus("gold", 1.62, 0.035, 0, BASE + 4.36, 0, [0, 0, Math.PI / 2]);
    sphere("gold", 0.13, 0, BASE + 6.12, 0, 8, 6);
    box("gold", 0.035, 0.45, 0.035, 0, BASE + 5.95, 0);
    cylinder("darkWood", 0.13, 0.2, 1.3, 10, 0.72, BASE + 5.0, 0.72, [0.85, 0, -0.6]);
    cylinder("gold", 0.225, 0.225, 0.12, 10, 1.12, BASE + 5.34, 1.0, [0.85, 0, -0.6]);
    cylinder("gold", 0.145, 0.145, 0.1, 10, 0.44, BASE + 4.78, 0.53, [0.85, 0, -0.6]);
    // Round entry annex with an arched door.
    box("wall", 2.1, 1.9, 1.1, 0, BASE + 0.95, d / 2 + 0.15);
    add(
      "roof",
      roofSlopesGeometry(2.1, 1.1, 0.5, 0.25, 0.25),
      0,
      BASE + 1.9,
      d / 2 + 0.15,
    );
    addDoorAt(0, BASE, d / 2 + 0.73, 0.88, 1.55);
    // Tall arched slit windows around the drum.
    for (const [x, y] of [
      [-0.55, BASE + 1.4],
      [0.55, BASE + 1.4],
      [0, BASE + 2.45],
    ]) {
      const z = Math.sqrt(Math.max(0.1, 1.48 * 1.48 - x * x));
      box("window", 0.3, 0.75, 0.05, x, y, z + 0.06);
      circle("window", 0.15, x, y + 0.38, z + 0.08, true);
      box("trim", 0.06, 0.78, 0.06, x - 0.19, y, z + 0.08);
      box("trim", 0.06, 0.78, 0.06, x + 0.19, y, z + 0.08);
    }
    box("stone", 1.5, 0.14, 0.5, 0, 0.07, d / 2 + 1.25);
    box("stone", 1.3, 0.14, 0.4, 0, 0.21, d / 2 + 1.02);
    box("gold", 0.04, 0.8, 0.04, 0, BASE + 6.5, 0);
    add("cloth", new THREE.PlaneGeometry(0.55, 0.32), 0.29, BASE + 6.72, 0);
    box("gold", 0.05, 0.05, 0.25, 0.62, BASE + 1.55, d / 2 + 0.62);
    sphere("window", 0.09, 0.62, BASE + 1.45, d / 2 + 0.76, 8, 6);
  }

  /** Observatory annex doors sit at a separate depth. */
  function addDoorAt(
    x: number,
    base: number,
    z: number,
    doorWidth: number,
    doorHeight: number,
  ) {
    const r = doorWidth / 2;
    const rectH = doorHeight - r;
    box("darkWood", doorWidth, rectH, 0.08, x, base + rectH / 2, z);
    circle("darkWood", r, x, base + rectH, z + 0.02, true);
    torus("trim", r + 0.035, 0.05, x, base + rectH, z + 0.015, undefined, true);
    box(
      "trim",
      0.08,
      rectH + 0.05,
      0.12,
      x - (doorWidth / 2 + 0.04),
      base + rectH / 2,
      z - 0.01,
    );
    box(
      "trim",
      0.08,
      rectH + 0.05,
      0.12,
      x + (doorWidth / 2 + 0.04),
      base + rectH / 2,
      z - 0.01,
    );
    sphere("gold", 0.05, x + doorWidth * 0.28, base + rectH * 0.55, z + 0.07, 7, 5);
  }

  return b.finish();
}

type Props = {
  landmark: Landmark;
  index: number;
  progressRef: ProgressRef;
  selected?: boolean;
  onSelect?: (id: Landmark["id"]) => void;
};

/**
 * One landmark: a merged, timber-framed storybook cottage kit plus a
 * kind-specific silhouette. The whole group folds flat into the page on exit.
 */
export default function LandmarkBuilding({
  landmark,
  index,
  progressRef,
  selected = false,
  onSelect,
}: Props) {
  const spec = SPECS[landmark.kind];
  const group = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const hoveredRef = useRef(false);
  hoveredRef.current = hovered;

  const geometries = useMemo(() => buildLandmark(landmark.kind), [landmark.kind]);

  const materials = useMemo(() => {
    const plaster = plasterTexture();
    const roof = roofTexture();
    const sign = signTexture(landmark.name, {
      background: "#f3e6cc",
      ink: PALETTE.graphite,
      accent: "#a57f3f",
      sub: landmark.shortName.toUpperCase(),
    });
    return {
      // Roof slopes and gable infills are single-surface geometry. At street
      // level the camera can sit below an eave, which back-face culled the
      // slope and left shingle courses floating against the sky.
      wall: new THREE.MeshStandardMaterial({
        color: landmark.wall,
        map: plaster ?? undefined,
        roughness: 0.9,
        side: THREE.DoubleSide,
      }),
      roof: new THREE.MeshStandardMaterial({
        color: landmark.roof,
        map: roof ?? undefined,
        roughness: 0.82,
        side: THREE.DoubleSide,
      }),
      accent: new THREE.MeshStandardMaterial({
        color: landmark.accent,
        roughness: 0.62,
      }),
      trim: new THREE.MeshStandardMaterial({ color: "#f0e3c9", roughness: 0.8 }),
      white: new THREE.MeshStandardMaterial({ color: "#f7eedc", roughness: 0.85 }),
      darkWood: new THREE.MeshStandardMaterial({ color: "#4c3223", roughness: 0.86 }),
      window: new THREE.MeshStandardMaterial({
        color: "#ffe6b8",
        emissive: "#ffb968",
        emissiveIntensity: 1.3,
        roughness: 0.5,
        side: THREE.DoubleSide,
      }),
      stone: new THREE.MeshStandardMaterial({ color: "#b6a48c", roughness: 0.96 }),
      gold: new THREE.MeshStandardMaterial({
        color: "#c9a45f",
        metalness: 0.35,
        roughness: 0.36,
        emissive: "#4a3517",
        emissiveIntensity: 0.3,
      }),
      cloth: new THREE.MeshStandardMaterial({
        color: landmark.accent,
        roughness: 0.8,
        side: THREE.DoubleSide,
      }),
      blossom: new THREE.MeshStandardMaterial({ color: "#e8a0b9", roughness: 0.72 }),
      leaf: new THREE.MeshStandardMaterial({ color: "#7f9767", roughness: 0.9 }),
      hay: new THREE.MeshStandardMaterial({ color: "#c9a75c", roughness: 0.96 }),
      smoke: new THREE.MeshStandardMaterial({
        color: "#f7efe4",
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        roughness: 1,
      }),
      water: new THREE.MeshStandardMaterial({
        color: "#a9c9c4",
        roughness: 0.26,
        metalness: 0.08,
        transparent: true,
        opacity: 0.85,
      }),
      sign: new THREE.MeshStandardMaterial({
        map: sign ?? undefined,
        color: "#ffffff",
        roughness: 0.7,
        emissive: "#3a2b18",
        emissiveIntensity: 0.24,
        side: THREE.DoubleSide,
      }),
    };
  }, [landmark.wall, landmark.roof, landmark.accent, landmark.name, landmark.shortName]);

  useEffect(
    () => () => {
      Object.values(geometries).forEach((geometry) => geometry?.dispose());
      Object.values(materials).forEach((material) => material.dispose());
    },
    [geometries, materials],
  );

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const p = progressRef.current;
    if (group.current) {
      const fold = buildingFoldAt(p, index);
      // Once a landmark is nearly flat its whole shell is only a few
      // centimetres thick and shares depth with the near-coplanar page and
      // meadow layers. That read as stepped, half-transparent roof planes just
      // before the cover closed. By this point the building has already sunk
      // out of sight, so retire it before the z-fighting can start.
      group.current.visible = fold > 0.04;
      group.current.scale.y = Math.max(0.0001, fold);
    }
    const glow = selected || hoveredRef.current ? 2.05 : 1.25;
    materials.window.emissiveIntensity = THREE.MathUtils.damp(
      materials.window.emissiveIntensity,
      glow,
      2.2,
      delta,
    );
    materials.sign.emissiveIntensity = THREE.MathUtils.damp(
      materials.sign.emissiveIntensity,
      hoveredRef.current ? 0.6 : 0.24,
      3,
      delta,
    );
    void state;
  });

  const signPosition: [number, number, number] = [
    spec.width / 2 + 0.9,
    0,
    spec.depth / 2 + 0.78,
  ];

  return (
    <group
      ref={group}
      position={[landmark.position[0], 0, landmark.position[1]]}
      rotation={[0, landmark.rotation, 0]}
    >
      {Object.entries(geometries).map(([key, geometry]) => (
        <mesh
          key={key}
          geometry={geometry}
          material={materials[key as keyof typeof materials]}
          // Shadows come from the structural silhouettes. Tiny fittings (gold
          // finials, cloth, blossoms, leaves, hay, trim) still read in the
          // main pass, but their shadow-map submissions were ~7 calls per
          // landmark for shadows a few centimetres across.
          castShadow={
            key === "wall" ||
            key === "roof" ||
            key === "stone"
          }
          receiveShadow={key === "wall" || key === "stone" || key === "roof"}
        />
      ))}

      {/* Hanging shop sign face. Its posts and rails are baked into the shell
          batches above; the textured face keeps its own material so hover can
          lift its emissive glow. */}
      <group position={signPosition}>
        <mesh position={[0, 1.9, 0.07]} material={materials.sign}>
          <planeGeometry args={[2.18, 0.66]} />
        </mesh>
      </group>

      {/* Invisible hit target over the whole building. The renderer skips it,
          but the raycaster does not test object visibility, so pointer events
          still resolve. */}
      <mesh
        visible={false}
        position={[0, (spec.height + spec.roofHeight) / 2 + 0.4, 0]}
        onClick={(event) => {
          event.stopPropagation();
          onSelect?.(landmark.id);
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = "";
        }}
      >
        <boxGeometry
          args={[spec.width + 2.4, spec.height + spec.roofHeight + 1.6, spec.depth + 2.4]}
        />
        <meshBasicMaterial
          transparent
          opacity={0}
          depthWrite={false}
          colorWrite={false}
        />
      </mesh>
    </group>
  );
}
