/* Cufflink's demo data. The four things said into the watch, each with what the iPhone writes for
 * every cleanup style the app has (CufflinkKit's CleanupStyle: Off, Tidy, Message, Email, List).
 * The first is the oat-milk sample from cufflink.arrangedgodly.com; the others are written the same
 * way, by hand, to show what each style does. "Off" is what speech recognition heard, filler and all. */

export type CleanupStyle = 'off' | 'tidy' | 'message' | 'email' | 'list';

export const STYLES: Array<{ id: CleanupStyle; name: string }> = [
  { id: 'off', name: 'Off' },
  { id: 'tidy', name: 'Tidy' },
  { id: 'message', name: 'Message' },
  { id: 'email', name: 'Email' },
  { id: 'list', name: 'List' },
];

export interface Phrase {
  id: string;
  /** A short name for its pill. */
  short: string;
  /** How long it took to say, as the app shows it. */
  secs: number;
  text: Record<CleanupStyle, string>;
}

export const PHRASES: Phrase[] = [
  {
    id: 'milk', short: 'Oat milk', secs: 9,
    text: {
      off: 'um so can you uh grab oat milk on the way home and also call the dentist about like moving thursday',
      tidy: 'Can you grab oat milk on the way home? Also, call the dentist about moving Thursday.',
      message: "Grab oat milk on the way home? And can you call the dentist to move Thursday's appointment?",
      email: "Hi,\n\nCould you pick up oat milk on your way home? Also, please call the dentist to move Thursday's appointment.\n\nThanks",
      list: '- Grab oat milk on the way home\n- Call the dentist about moving Thursday',
    },
  },
  {
    id: 'late', short: 'Running late', secs: 5,
    text: {
      off: 'running like ten minutes late uh save me a seat',
      tidy: 'Running ten minutes late. Save me a seat!',
      message: 'Running 10 min late, save me a seat!',
      email: "Hi,\n\nI'm running about ten minutes late. Could you save me a seat?\n\nThanks",
      list: '- Running ten minutes late\n- Save me a seat',
    },
  },
  {
    id: 'cabin', short: 'The cabin', secs: 7,
    text: {
      off: "ok so i booked the cabin for march um sam's in and uh we still need a car",
      tidy: "I booked the cabin for March. Sam's in, and we still need a car.",
      message: "Cabin's booked for March! Sam's in. We still need a car.",
      email: "Hi,\n\nI've booked the cabin for March, and Sam is coming. We still need to sort out a car.\n\nThanks",
      list: '- Cabin booked for March\n- Sam is in\n- Still need a car',
    },
  },
  {
    id: 'idea', short: 'An idea', secs: 8,
    text: {
      off: 'idea for the app you know what if the island uh turned green when the text is ready',
      tidy: 'Idea for the app: what if the island turned green when the text is ready?',
      message: 'App idea: the island turns green when the text is ready?',
      email: "Hi,\n\nAn idea for the app: what if the Dynamic Island turned green when the text is ready?\n\nThanks",
      list: '- App idea\n- Island turns green when the text is ready',
    },
  },
];

/** What the Dynamic Island shows, in the app's own tints (its Live Activity's `Stage.tint`):
 *  red while you talk, blue while the iPhone writes, mint with Copy when the text is ready. */
export type Stage = 'idle' | 'rec' | 'write' | 'ready';
export const STAGE_COLOR: Record<Stage, string> = {
  idle: '#0a8f63', rec: '#ff453a', write: '#3d9bff', ready: '#3cf2a8',
};

/** The app's own colours, from its site and its Brand.swift. */
export const MINT = '#3cf2a8';
export const EMERALD = '#0a8f63';

/** A transcript's length, the way the app shows it: 0:09. */
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** A rough Tidy for words nobody wrote a style for (the visitor's own): a capital and a full stop.
 *  The real cleanup runs on the iPhone with Apple Intelligence. */
export function tidyUp(said: string) {
  const t = said.trim().replace(/\s+/g, ' ').replace(/\b(um+|uh+|erm)\b,?\s*/gi, '').trim();
  if (!t) return t;
  const s = t[0].toUpperCase() + t.slice(1);
  return /[.!?]$/.test(s) ? s : `${s}.`;
}
