/* The host this site lives on (Cloudflare's static assets) sends a film whole or not at all, never in
 * pieces, and Safari has been known to refuse one served like that. So a film a section depends on is
 * fetched whole and played from memory, which works everywhere. Each is fetched once and kept for the
 * visit. */

const films = new Map<string, Promise<string>>();

/** An address the film at `url` can be played from. */
export function filmUrl(url: string): Promise<string> {
  let film = films.get(url);
  if (!film) {
    film = fetch(url).then(async (res) => {
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      return URL.createObjectURL(await res.blob());
    });
    film.catch(() => films.delete(url));
    films.set(url, film);
  }
  return film;
}
