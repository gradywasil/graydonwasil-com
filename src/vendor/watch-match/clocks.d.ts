/* Types for WMClocks (clocks.js, synced by scripts/sync-watch-match.py): the time layer drawn over
 * each face loop, in a 150 × 184 design space scaled to the canvas. */

export interface ClockTime { readonly date: Date }

export const WMClocks: {
  time(date: Date): ClockTime;
  draw(g: CanvasRenderingContext2D, w: number, h: number, id: string, t: ClockTime): void;
  /** Faces whose time is analog hands (they sweep, so they want every frame). */
  analog: Set<string>;
};
