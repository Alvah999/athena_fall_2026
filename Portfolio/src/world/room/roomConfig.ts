/**
 * Bedroom layout shared by the room set and the seated avatar. Human scale:
 * 1 unit = 1 metre. Kept in a tiny module so the avatar does not import the
 * whole room component (and its textures) just for the seat coordinates.
 */
export const ROOM = {
  half: 4.6,
  height: 2.95,
  back: -4.6,
  deskTopY: 0.86,
  deskCenterZ: -2.35,
  deskWidth: 2.7,
  deskDepth: 2.0,
  /** Top of the closed book's page block. */
  bookTopY: 1.0,
  bookWidth: 1.5,
  bookDepth: 1.9,
  bookCenterZ: -2.25,
  /** Hip position of the seated pose, on the book's front-left corner. */
  seatX: -0.5,
  seatZ: -1.52,
  seatHipY: 1.08,
} as const;
