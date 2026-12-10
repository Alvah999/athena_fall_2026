"use client";

import { useState } from "react";
import MiniKhuslenGlb from "@/world/character/MiniKhuslenGlb";
import {
  MiniKhuslenProcedural,
  type MiniKhuslenProps,
} from "@/world/character/MiniKhuslen";

export type AvatarKind = "glb" | "procedural";

/**
 * Validated in-app: the Blender GLB reads closer to the reference than the
 * procedural stand-in, so it is the default. Procedural remains the
 * load-failure fallback inside MiniKhuslenGlb.
 */
export const DEFAULT_AVATAR: AvatarKind = "glb";

/** `?avatar=procedural` flips the comparison capture; anything else is GLB. */
export function readAvatarKind(search: string): AvatarKind {
  return new URLSearchParams(search).get("avatar") === "procedural"
    ? "procedural"
    : "glb";
}

/**
 * Drop-in replacement for the old MiniKhuslen render. The canvas is
 * client-only (`ssr: false`), so reading the query string during the first
 * render cannot desync hydration.
 */
export default function MiniKhuslenAvatar(props: MiniKhuslenProps) {
  const [kind] = useState<AvatarKind>(() =>
    typeof window === "undefined"
      ? DEFAULT_AVATAR
      : readAvatarKind(window.location.search),
  );

  return kind === "procedural" ? (
    <MiniKhuslenProcedural {...props} />
  ) : (
    <MiniKhuslenGlb {...props} />
  );
}
