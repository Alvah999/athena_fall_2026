export {};

declare global {
  interface Window {
    /** Capture-mode hook used by screenshot tests to settle the world. */
    __journeySetProgress?: (progress: number) => void;
    /** Read-only renderer telemetry sampled by the QA performance probe. */
    __journeyStats?: {
      fps: number;
      drawCalls: number;
      triangles: number;
      geometries: number;
      textures: number;
      updatedAt: string;
    };
  }
}
