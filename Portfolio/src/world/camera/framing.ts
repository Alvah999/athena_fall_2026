/**
 * Scene-specific cinematic framing helpers.
 *
 * Poses are derived from world-space subject bounds (centre + extent) plus
 * azimuth/elevation so stop holds and Places focus share one vocabulary:
 * readable façades, full roofs, safe margins, no nadir roof shots.
 */

import { BOOK } from "@/world/config";

export type FramedPose = {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
};

const DEG = Math.PI / 180;
/** Authoring aspect for desktop fill fractions (1440×900). */
const DESKTOP_ASPECT = 1440 / 900;

export type SubjectBounds = {
  /** World-space centre of the subject (usually mid-façade). */
  center: [number, number, number];
  /** Approximate axis-aligned extent [width, height, depth] in metres. */
  size: [number, number, number];
  /** Building yaw in radians — local +Z is the façade front. */
  yaw: number;
};

export type FrameOptions = {
  /** Horizontal offset from pure front, degrees (20–35 for project doors). */
  azimuthDeg: number;
  /** Elevation above the ground plane, degrees (25–45 typical). */
  elevationDeg: number;
  /** Fraction of horizontal frame the subject should occupy (0.45–0.65). */
  fill: number;
  fov: number;
  /** Horizontal safety pad baked into fill (default 0.1 → ~10% margins). */
  margin?: number;
  aspect?: number;
};

/**
 * Distance that places `subjectWidth` at `fill` of the horizontal frame,
 * accounting for vertical FOV and aspect.
 */
export function distanceForFill(
  subjectWidth: number,
  fovDeg: number,
  fill: number,
  aspect = DESKTOP_ASPECT,
): number {
  const vFov = fovDeg * DEG;
  const halfVisible = Math.tan(vFov / 2) * aspect;
  const effectiveFill = Math.max(0.2, Math.min(0.85, fill));
  return subjectWidth / (2 * halfVisible * effectiveFill);
}

/**
 * Front-¾ camera for a building or cottage: entire roof + façade readable,
 * with authored azimuth/elevation so we never drop into a nadir roof shot.
 */
export function frameSubject(
  subject: SubjectBounds,
  options: FrameOptions,
): FramedPose {
  const {
    azimuthDeg,
    elevationDeg,
    fill,
    fov,
    margin = 0.1,
    aspect = DESKTOP_ASPECT,
  } = options;
  const [cx, cy, cz] = subject.center;
  const [w, h, d] = subject.size;

  // ¾ view projects roughly the larger plan dimension plus sign clearance.
  const planSpan = Math.max(w, d) * 1.15 + Math.min(w, d) * 0.45;
  const subjectWidth = planSpan * (1 + margin);
  const dist = distanceForFill(subjectWidth, fov, fill, aspect);

  const elev = elevationDeg * DEG;
  const azim = azimuthDeg * DEG;
  // Local +Z is the façade; rotate into world with yaw.
  const fx = Math.sin(subject.yaw);
  const fz = Math.cos(subject.yaw);
  const rx = Math.cos(subject.yaw);
  const rz = -Math.sin(subject.yaw);

  const groundDist = dist * Math.cos(elev);
  const height = Math.max(h * 0.55, dist * Math.sin(elev));
  const forward = groundDist * Math.cos(azim);
  const side = groundDist * Math.sin(azim);

  // Stand in front of the façade (not behind / above the roof ridge).
  const position: [number, number, number] = [
    cx + fx * forward + rx * side,
    cy - h * 0.35 + height,
    cz + fz * forward + rz * side,
  ];

  // Aim at mid-façade / door height so signs stay readable.
  const target: [number, number, number] = [
    cx + fx * 0.35,
    cy + h * 0.02,
    cz + fz * 0.35,
  ];

  return { position, target, fov };
}

/** Kingdom ground Y for landmark centres authored in page-local XZ. */
export function villageGroundY(): number {
  return BOOK.villageY;
}

/**
 * Landmark stop / Places focus from page-local position + yaw.
 * Size includes roof + hanging sign clearance.
 */
export function frameLandmark(args: {
  position: [number, number];
  yaw: number;
  width: number;
  depth: number;
  wallHeight: number;
  roofHeight: number;
  azimuthDeg: number;
  elevationDeg?: number;
  fill?: number;
  fov?: number;
}): FramedPose {
  const ground = villageGroundY();
  const totalH = args.wallHeight + args.roofHeight + 0.6;
  const centerY = ground + totalH * 0.42;
  return frameSubject(
    {
      center: [args.position[0], centerY, args.position[1]],
      size: [args.width + 2.2, totalH, args.depth + 1.6],
      yaw: args.yaw,
    },
    {
      azimuthDeg: args.azimuthDeg,
      elevationDeg: args.elevationDeg ?? 28,
      fill: args.fill ?? 0.56,
      fov: args.fov ?? 44,
      margin: 0.1,
    },
  );
}
