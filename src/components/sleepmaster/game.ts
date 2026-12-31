import { useEffect, useState } from 'react';
import type { Game } from '../../vendor/sleepmaster/dozer';

/* Sleepmaster's own rules and drawing code, compiled from the app (public/sleepmaster/dozer.wasm.gz,
 * synced by scripts/sync-coming-apps.py). It is two megabytes, so it is only fetched when someone gets
 * near it, once, and shared by the section and the hero's phone. */

let game: Promise<Game> | null = null;

function load(): Promise<Game> {
  game ??= (async () => {
    const [{ wake }, res] = await Promise.all([import('../../vendor/sleepmaster/dozer'), fetch('/sleepmaster/dozer.wasm.gz')]);
    if (!res.ok) throw new Error(`Sleepmaster could not be loaded (${res.status}).`);
    const bytes = new Uint8Array(await res.arrayBuffer());
    // (A server that unpacks it on the way is fine too.)
    if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return wake(bytes);
    const unpacked = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return wake(await new Response(unpacked).arrayBuffer());
  })();
  game.catch(() => { game = null; });
  return game;
}

/** The game, once it is wanted and here. Without it the section keeps its painted room. */
export function useGame(wanted: boolean) {
  const [ready, setReady] = useState<Game | null>(null);
  useEffect(() => {
    if (!wanted || ready) return;
    let alive = true;
    load().then((g) => { if (alive) setReady(g); }, () => {});
    return () => { alive = false; };
  }, [wanted, ready]);
  return ready;
}

/** Nights to try, a cell for every quarter hour from 10 pm: 0 up, 1 awake, 2 REM, 3 core, 4 deep. */
export const CELLS = 40;
export const NIGHTS: Array<{ name: string; cells: number[] }> = [
  { name: 'Out cold', cells: '0033344443322333444332223332222332222000' },
  { name: 'New puppy', cells: '0001331133211331123321133113322113311000' },
  { name: 'Kids up at 3', cells: '0000333444332231103334332231122333220000' },
  { name: 'Doomscrolling', cells: '0000000000000003333444443322333322133220' },
].map((n) => ({ name: n.name, cells: [...n.cells].map(Number) }));
