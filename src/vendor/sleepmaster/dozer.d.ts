/** What a night is worth: the app's own scoring. */
export interface Night { total: number; band: 'Restored' | 'Rested' | 'Groggy' | 'Drained'; blurb: string; aim: number; shield: number; rares: number }
export interface Totals { kills: number; gold: number; best: number; trips: number }
export interface Now { doing: string; stage: number; zone: string; hp: number; maxHP: number; strike: { key: number; hero: boolean; amount: number; crit: boolean } | null }
export interface Scene {
  w: number;
  h: number;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  resize(w: number, h: number): void;
  dress(look: { world?: number; hour?: number; pet?: number; home?: number; tucked?: boolean }): void;
  day(day: number, t: number, clock: number): void;
  home(doing: number, before: number, t: number, clock: number): void;
}
export interface Game {
  /** `cells`: quarter hours from 10 pm. 0 up, 1 awake, 2 REM, 3 core, 4 deep. */
  score(cells: number[]): Night;
  /** The day he has after the night last scored. */
  plan(zone: number, seed: number, hours?: number): number;
  drop(day: number): void;
  totals(day: number): Totals;
  /** When something next happens in his day. 0 is the start of a fight. */
  moment(day: number, what: number, from?: number): number;
  now(day: number, t: number, world: number): Now;
  feed(day: number, t: number, world: number, count?: number): Array<{ id: number; text: string }>;
  scene(canvas: HTMLCanvasElement, w: number, h: number): Scene;
  picture(what: number, index: number, world: number): ImageData;
}
export function wake(source: Response | Promise<Response> | BufferSource): Promise<Game>;
export const PIC: Record<string, number>;
