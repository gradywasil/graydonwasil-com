import type { Fit } from '../../vendor/watch-match/fitlab';

/** Where each garment of a flat lay sits, top to bottom, as a share of the picture's height: the scan's tags line up with them. */
export const GARMENT_Y = [0.25, 0.62, 0.89];

/** The colours a face is drawn in from a fit: the two matched face colours, and the outfit's own. */
export const colorsOf = (fit: Fit) => ({
  main: fit.faces[0]?.hex ?? '#ff9500',
  second: fit.faces[1]?.hex ?? fit.faces[0]?.hex ?? '#e5ddd0',
  dial: fit.outfit[0]?.hex ?? '#1e3056',
  outfit: fit.outfit.map((o) => o.hex),
});
