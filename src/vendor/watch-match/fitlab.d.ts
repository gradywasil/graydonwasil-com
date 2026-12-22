/* Types for FitLab, Watch Match's own color engine (fitlab.js, synced by scripts/sync-watch-match.py). */

export interface OutfitColor { hex: string; name: string; weight: number }
export interface FaceColor {
  hex: string;
  name: string;
  match: number;
  /** 'Main color' (the hands) or 'Second color' (the seconds hand). */
  role: string;
  /** 'Spot on', 'Close match'... */
  fit: string;
  season: string;
  source: string;
  standard: boolean;
  alts: string[];
  fallback?: string;
}
export interface Fit {
  id: string;
  title: string;
  line: string;
  mode: string;
  note: string;
  score: number;
  outfit: OutfitColor[];
  faces: FaceColor[];
}
export interface FaceColors {
  main: string;
  second: string;
  /** The outfit's main colour, which the dial is cut from. */
  dial?: string;
  outfit?: string[];
  height?: number;
  date?: Date;
  timeOffset?: number;
}

export const FitLab: {
  version: string;
  /** Reads an image, video or canvas and returns the fit for its outfit. Throws if it finds no clothing colors. */
  analyze(source: CanvasImageSource, opts?: { mirror?: boolean; title?: string; id?: string }): Fit;
  fromOutfit(outfit: Array<{ hex: string; weight: number }>, opts?: { title?: string; id?: string }): Fit;
  drawDress(ctx: CanvasRenderingContext2D, size: number, o: FaceColors): void;
  drawMatrix(ctx: CanvasRenderingContext2D, w: number, h: number, o: FaceColors): void;
  catalog: Array<{ name: string; hex: string }>;
  catalogAll: Array<{ name: string; hex: string; standard: boolean; season: string; bandOnly: boolean }>;
  colorName(hex: string): string;
  modes: string[];
};
