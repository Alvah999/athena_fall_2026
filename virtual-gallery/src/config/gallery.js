/**
 * Physical dimensions of The Long Gallery, in metres.
 *
 * The visitor begins in a painted Van Gogh room on the +z side, passes through
 * wooden doors at z = 0, and enters a circular hall centred on (0, -16). After
 * the last painting the route leaves the rotunda through a second doorway and
 * returns to the opening room, closing a seamless lap. All route and camera
 * maths in the gallery are expressed against these numbers so the architecture
 * and the walkthrough cannot drift apart.
 */

/** The Van Gogh room the visitor starts and ends in. */
export const ROOM = Object.freeze({
  width: 10.4,
  /** Back wall, behind the starting camera. */
  backZ: 11.8,
  height: 4.6,
  /** The camera starts here, 9.2 metres from the doors. */
  startZ: 9.2,
  /** Inner face of the front wall that holds the main doors. */
  frontZ: 0.16,
  /** Camera z when the door swing begins / ends. */
  approachZ: 1.9,
  doorZ: 1.05,
  /** Camera z just inside the hall, where the circular route is joined. */
  thresholdZ: -3.4,
  /** Main doorway opening. */
  door: Object.freeze({ width: 3.0, height: 3.0 }),
  /** Second doorway, on the +x side of the front wall, into the rotunda. */
  returnDoor: Object.freeze({ x: 3.3, width: 1.5, height: 2.6 }),
})

/** The round hall. */
export const ROTUNDA = Object.freeze({
  /** World z of the rotunda's centre. */
  centerZ: -16,
  /** Interior wall radius. The wall passes through (0, 0, 0). */
  radius: 16,
  wallHeight: 8.6,
  /** Centreline of the circular walking route. */
  ringRadius: 12.9,
  /** Face radius at which the five perimeter paintings hang. */
  paintingRadius: 15.88,
  /** Half-width of the doorway gap in the curved wall (3 m opening). */
  doorwayHalfAngle: 0.09375,
  /**
   * Second doorway back into the opening room, east of the main entrance.
   * The route crosses the wall here on its way out of the rotunda.
   */
  returnDoor: Object.freeze({ angle: 0.2, halfAngle: 0.046875 }),
  /** Dedicated end alcove for Salvator Mundi. */
  alcove: Object.freeze({
    /** Route angle of the niche; a little west of the entrance. */
    angle: -0.52,
    /** Angular half-width of the wall opening. */
    halfAngle: 0.1245,
    depth: 1.9,
    height: 4.0,
    /**
     * Face radius of the painting, measured from the rotunda centre. This sits
     * just proud of the back-wall dado so the canvas and its label stay clear
     * of the oak below.
     */
    paintingRadius: 17.7,
  }),
  /** Short radial screen that keeps the alcove hidden from the entrance. */
  partition: Object.freeze({
    angle: -0.24,
    innerRadius: 12.2,
    outerRadius: 15.85,
    height: 3.6,
    thickness: 0.22,
  }),
})

/** First-person player tuning. */
export const PLAYER = Object.freeze({
  speed: 1.6,
  radius: 0.35,
  maxDelta: 0.05,
})

/** Doorway and wooden double doors at the rotunda threshold. */
export const ENTRANCE = Object.freeze({
  width: 3.0,
  height: 3.0,
  facadeDepth: 0.3,
  doorLeafWidth: 1.47,
  doorLeafHeight: 2.96,
  doorThickness: 0.07,
  /** Leaves swing into the hall by a little over 90 degrees. */
  doorOpenAngle: Math.PI * 0.56,
})

/** Camera setup. It starts inside the opening room, facing the doors. */
export const CAMERA = Object.freeze({
  start: [0, 1.6, ROOM.startZ],
  // Supplying a rotation stops R3F aiming the default camera at the origin
  // (which would start the player facing back at the entrance wall).
  rotation: [0, 0, 0],
  fov: 68,
  near: 0.05,
  far: 220,
})

/**
 * The closed scroll route.
 *
 * Progress is one unbounded number. The route wraps through a full lap from the
 * opening room, around the rotunda and back to the room, so moving forward past
 * 1 continues into the next lap and moving backward below 0 crosses the seam in
 * reverse. The fractional part selects the pose, which is identical at 0 and 1.
 *
 * The boundary values are cumulative fractions of the 115.4746 m lap; the
 * stage lengths themselves live in utils/route.js.
 */
export const SCROLL = Object.freeze({
  eyeHeight: 1.6,
  /** Progress per pixel of wheel delta. */
  wheelGain: 0.00026,
  /** Exponential approach rate (per second) toward the scroll target. */
  damping: 5,
  /** Keyboard step lengths, in progress units. */
  keyStep: 0.02,
  pageStep: 0.08,
  boundaries: Object.freeze({
    /** Camera has reached the closed doors. */
    approachEnd: 0.063218,
    /** Doors have begun to open at the threshold. */
    doorsEnd: 0.070579,
    /** Camera has crossed the threshold into the hall. */
    thresholdEnd: 0.109115,
    /** Camera has joined the circular walking ring (the landing point). */
    landing: 0.14003,
    /** Camera has completed the circuit of side paintings. */
    circuitEnd: 0.700829,
    /** Camera is at its closest approach to Salvator Mundi. */
    salvatorStop: 0.752789,
    /** The stepped retreat from the alcove is complete. */
    retreatEnd: 0.772011,
    /** The outbound arc along the eastern wall is complete. */
    exitArcEnd: 0.830731,
    /** The route crosses the rotunda wall at the second doorway. */
    exitDoorEnd: 0.872582,
    /** The visitor has stepped through into the room-side connector. */
    connectorEnd: 0.879337,
    /** The walk back through the opening room is complete. */
    roomReturnEnd: 0.95511,
  }),
  /** Where "skip" and returning visitors begin: inside the round hall. */
  landing: 0.14003,
  /** Fractional progress at each side painting's closest approach. */
  stops: Object.freeze([0.226049, 0.329942, 0.433836, 0.537729, 0.641622]),
  /** Fractional progress at the Salvator Mundi alcove. */
  salvatorStop: 0.752789,
  /** Look this far ahead along the route, in progress units (~3.5 m). */
  lookAhead: 0.03,
  /** Half-width of the window around a stop where the look eases onto art. */
  focusWindow: 0.03,
  /** Cursor glance limits, in radians, and its easing rate. */
  glance: Object.freeze({
    yaw: (12 * Math.PI) / 180,
    pitch: (6 * Math.PI) / 180,
    damping: 6,
  }),
  /** Drag-to-look limits, in radians, and its easing rate. */
  drag: Object.freeze({
    yaw: (75 * Math.PI) / 180,
    pitch: (26 * Math.PI) / 180,
    damping: 8,
  }),
  /** Progress the reduced-motion entrance settles at. */
  reducedEntrance: 0.14003,
  /** Main door swing: open on approach, close once the visitor is inside. */
  doorStart: 0.06,
  doorEnd: 0.072,
  closeStart: 0.1,
  closeEnd: 0.112,
  /** Second doorway swing, on the way back into the room. */
  returnDoorStart: 0.862,
  returnDoorEnd: 0.87,
  returnCloseStart: 0.879,
  returnCloseEnd: 0.887,
  /** Automatic tour scheduling. */
  tour: Object.freeze({
    /** Progress per second at full speed. */
    speed: 0.012,
    /** Distance before a stop at which the tour starts to slow. */
    slowRadius: 0.036,
    /** Seconds held at each painting. */
    dwell: 4.2,
    /** Length of the GSAP glide when the visitor chooses to resume. */
    resumeDuration: 1.25,
  }),
})

/** Crosshair inspection (WASD mode) and click inspection (scroll mode). */
export const INSPECT = Object.freeze({
  reach: 8,
  clickGuardMs: 350,
  /** GSAP move that frames the painting behind its catalogue panel. */
  focusDuration: 0.95,
  /** GSAP move that returns the visitor to their parked view. */
  returnDuration: 0.9,
})
