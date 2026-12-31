export interface Shot {
  id: string;
  label: string;
  /** The folder it belongs in: Trips, Cats, Food, Papers or Trash. */
  fit: string;
  w: number;
  h: number;
  /** The picture, as a data URI. */
  src: string;
}
export const ART: { roll: Record<string, Shot>; sunsets: Shot[] };
