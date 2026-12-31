import { ART, type Shot } from '../../vendor/sortswiper/art';

/** The camera roll on the table, bottom of the pile first. */
export const ROLL: Shot[] = ['sunset', 'pocket', 'ramen', 'peaks', 'receipt', 'box', 'boarding', 'latte', 'thumb', 'wifi', 'loaf', 'zoomies'].map((id) => ART.roll[id]);

export type FolderIcon = 'plane' | 'paw' | 'bowl' | 'doc' | 'trash';
export interface FolderSpec { name: string; colour: string; icon: FolderIcon }
export const FOLDERS: FolderSpec[] = [
  { name: 'Trips', colour: '#aba1ff', icon: 'plane' },
  { name: 'Cats', colour: '#ff8cc4', icon: 'paw' },
  { name: 'Food', colour: '#4ddec9', icon: 'bowl' },
  { name: 'Papers', colour: '#ffb443', icon: 'doc' },
  { name: 'Trash', colour: '#ff7a83', icon: 'trash' },
];
