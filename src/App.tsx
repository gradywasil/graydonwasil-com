import { useEffect, useLayoutEffect, useState } from 'react';
import gurpySrc from './assets/fun/gurpy.png';
import { BitBounceLaunch } from './components/BitBounceLaunch';
import { Cartridges } from './components/Cartridges';
import { CouchOS } from './components/CouchOS';
import { GamesArcade } from './components/GamesArcade';
import { GurpyPeek } from './components/GurpyPeek';
import { Hello } from './components/Hello';
import { Hero } from './components/Hero';
import { HeroLab } from './components/hero/HeroLab';
import { readHeroVariant, writeHeroVariant, type HeroVariant } from './components/hero/variants';
import { IntroVideo } from './components/IntroVideo';
import { KilopixelLaunch } from './components/KilopixelLaunch';
import { MoreWork } from './components/MoreWork';
import { MorseLaunch } from './components/MorseLaunch';
import { RhymePageCard } from './components/RhymePageCard';
import { TopBar } from './components/TopBar';
import { WatchMatchLaunch } from './components/WatchMatchLaunch';
import { CufflinkLaunch } from './components/CufflinkLaunch';
import { PsychoSplitLaunch } from './components/PsychoSplitLaunch';
import { SleepmasterLaunch } from './components/SleepmasterLaunch';
import { SortSwiperLaunch } from './components/SortSwiperLaunch';
import { WristfobLaunch } from './components/WristfobLaunch';
import { CARTRIDGES } from './data/cartridges';
import { GAMES } from './data/games';
import { GITHUB, EMAIL } from './data/site';
import { initJuice } from './lib/juice';
import { usePrefersReducedMotion } from './lib/usePrefersReducedMotion';

interface Drop { id: number; left: number; delay: number; size: number; spin: number; }

/** Type "gurpy" anywhere outside a text field. */
function useGurpyRain(enabled: boolean) {
  const [drops, setDrops] = useState<Drop[]>([]);
  useEffect(() => {
    if (!enabled) return;
    let typed = '';
    let batch = 0;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.key.length !== 1) return;
      typed = (typed + e.key.toLowerCase()).slice(-5);
      if (typed !== 'gurpy') return;
      typed = '';
      const base = ++batch * 100;
      setDrops((d) => [...d, ...Array.from({ length: 28 }, (_, i) => ({
        id: base + i,
        left: Math.random() * 100,
        delay: Math.random() * 1.4,
        size: 32 + Math.random() * 56,
        spin: Math.random() * 720 - 360,
      }))]);
      window.setTimeout(() => setDrops((d) => d.filter((x) => x.id < base || x.id >= base + 100)), 4600);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled]);
  return drops;
}

/** Where a link points: a section, and sometimes one thing in it (`#games/numdrop`, `#carts/storybox`).
 *  `#cartridges`, the old name of the cartridges section, still works. */
function readHash() {
  const [section = '', id] = decodeURIComponent(window.location.hash.slice(1)).split('/');
  return { section: section === 'cartridges' ? 'carts' : section, id };
}

/** Say where the page is (`#games/numdrop`) without going there again or adding to the history. */
function mark(hash: string) {
  if (window.location.hash !== hash) history.replaceState(history.state, '', hash);
}

function App() {
  const still = usePrefersReducedMotion();
  const drops = useGurpyRain(!still);
  const [gameId, setGameId] = useState('brain-splitter');
  /** The cartridge in the console, which the top bar wears while you are there. */
  const [cartId, setCartId] = useState(CARTRIDGES[0].id);
  const [watching, setWatching] = useState(false);

  // Links into the page: a section, a game up in the arcade, a cartridge in the console.
  useEffect(() => {
    const follow = (smooth: boolean) => {
      const { section, id } = readHash();
      if (!section) return;
      if (section === 'games' && GAMES.some((g) => g.id === id)) setGameId(id);
      if (section === 'carts' && CARTRIDGES.some((c) => c.id === id)) setCartId(id);
      if (window.location.hash.startsWith('#cartridges')) mark(`#carts${id ? `/${id}` : ''}`);
      // (Hash targets render after React mounts, so the first jump waits for them.)
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const el = document.getElementById(section);
        if (!el) return;
        el.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant' });
        // Art loading in along a long way can move the section while the page glides to it; land on it anyway.
        if (smooth) window.addEventListener('scrollend', () => el.scrollIntoView({ behavior: 'instant' }), { once: true });
      }));
    };
    follow(false);
    const onHash = () => follow(true);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  /** Picking a game or a cartridge puts it in the address, so the link can be passed on. */
  const pickGame = (id: string) => { setGameId(id); mark(`#games/${id}`); };
  const pickCart = (id: string) => { setCartId(id); mark(`#carts/${id}`); };
  const watch = () => setWatching(true);

  // The hero stage is being tried several ways; `?hero=2` opens one directly.
  const [hero, setHero] = useState<HeroVariant>(readHeroVariant);
  const tryHero = (next: HeroVariant) => {
    setHero(next);
    writeHeroVariant(next);
    window.scrollTo({ top: 0 });
  };

  // The top bar marks the world you are in.
  const [here, setHere] = useState('');
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setHere(e.target.id);
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main > [id]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  /** What is open in the hero's phone: its tab lights up too. */
  const [staged, setStaged] = useState<string | null>(null);

  // Sparks and leaning buttons, everywhere, unless motion is reduced.
  // (Layout effect: pieces are marked before the first paint, so nothing blinks on load.)
  useLayoutEffect(() => (still ? undefined : initJuice()), [still]);

  return (
    <>
      <a className="skip" href="#watch-match">Skip to the apps</a>
      <TopBar still={still} here={here} staged={hero === 'home' ? staged : null} gameId={gameId} cartId={cartId} />

      <main>
        <Hero still={still} variant={hero} onPickGame={setGameId} onWatch={watch} onStage={setStaged} />
        {/* The apps in their running order (APP_ITEMS in src/data/site.ts). */}
        <WatchMatchLaunch still={still} />
        <CufflinkLaunch still={still} />
        <KilopixelLaunch still={still} />
        <MorseLaunch />
        <WristfobLaunch still={still} />
        <SortSwiperLaunch still={still} />
        <SleepmasterLaunch still={still} />
        <PsychoSplitLaunch still={still} />
        <BitBounceLaunch />
        <section className="world world-rp" id="rhymepage" aria-labelledby="rp-title">
          <RhymePageCard />
        </section>
        <CouchOS still={still} />
        <GamesArcade still={still} gameId={gameId} onPick={pickGame} />
        <Cartridges id={cartId} onPick={pickCart} />
        <MoreWork />
        <Hello onWatch={watch} />
      </main>

      <footer className="footer">
        <img src={gurpySrc} alt="" width="28" height="28" />
        <p>Made by Graydon, supervised by Gurpy. &copy; {new Date().getFullYear()}</p>
        <p className="footer-links">
          <a href={`mailto:${EMAIL}`}>Email</a>
          <a href={GITHUB} target="_blank" rel="noopener noreferrer">GitHub</a>
          <a href="https://gg.arrangedgodly.com/" target="_blank" rel="noopener noreferrer">Gurpy Games</a>
        </p>
      </footer>

      {!still && <GurpyPeek />}
      {import.meta.env.DEV && <HeroLab variant={hero} onChange={tryHero} />}
      <IntroVideo open={watching} onClose={() => setWatching(false)} />

      {drops.length > 0 && (
        <div className="rain" aria-hidden="true">
          {drops.map((d) => (
            <img
              key={d.id}
              src={gurpySrc}
              alt=""
              style={{
                left: `${d.left}%`, width: d.size, height: d.size,
                animationDelay: `${d.delay}s`,
                ['--spin' as string]: `${d.spin}deg`,
              }}
            />
          ))}
        </div>
      )}
    </>
  );
}

export default App;
