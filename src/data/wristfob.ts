import type { FobIcon } from '../vendor/wristfob/icons';

/* The places on the demo watch, from wristfob.arrangedgodly.com. Every code is made up. */

export interface FobKey { label: string; icon: FobIcon; code: string; lit?: boolean }
export interface FobPlace {
  name: string;
  icon: FobIcon;
  /** The key that opens the door on show. */
  door: string;
  /** What is behind it. */
  sign: { icon: FobIcon; words: string };
  keys: FobKey[];
}

export const PLACES: FobPlace[] = [
  {
    name: 'Oak Street', icon: 'bank', door: 'Back door', sign: { icon: 'coffee', words: 'Morning!' },
    keys: [
      { label: 'Vault', icon: 'vault', code: '4821#' }, { label: 'Alarm', icon: 'bell', code: '61148', lit: true },
      { label: 'Break room', icon: 'coffee', code: '2570' }, { label: 'Back door', icon: 'door', code: '9036' },
    ],
  },
  {
    name: 'Riverside', icon: 'buildings', door: 'Side door', sign: { icon: 'money', words: 'Payday.' },
    keys: [
      { label: 'Side door', icon: 'door', code: '4408', lit: true }, { label: 'ATM room', icon: 'money', code: '7359*' },
      { label: 'Vault', icon: 'vault', code: '1960#' }, { label: 'Alarm', icon: 'bell', code: '33071' },
    ],
  },
  {
    name: 'Home', icon: 'house', door: 'Garage', sign: { icon: 'house', words: 'You’re home.' },
    keys: [
      { label: 'Garage', icon: 'garage', code: '5526' }, { label: 'Lockbox', icon: 'key', code: '9074' },
      { label: 'Guest Wi-Fi', icon: 'wifi-high', code: 'plumtree' }, { label: 'Alarm', icon: 'bell', code: '80215', lit: true },
    ],
  },
];
