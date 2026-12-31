# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The site now leads with people who might use or play what Graydon makes, while still serving people who might work with him:

- iPhone and Android users, and players, who arrive from his app and game sites, or who want to try Morse, Kilopixel, or a game right now.
- Hiring managers, engineering leads, and potential clients looking for evidence that he ships complete, polished products.
- Developer peers and makers who want to see what he has built lately.

The shared visitor job: get a quick, memorable sense of what Graydon makes, try something, and know where to go next (the App Store or Google Play, a game, or the contact form).

## Product Purpose

The site is a fun, interactive advertisement for Graydon's apps and games and for Graydon himself. It should make visitors smile, give them something to play with within seconds, and put his iOS and Android apps front and centre, with neither platform favoured. Side projects stay visible but compact.

A successful visit ends with someone getting Cufflink, Kilopixel or Morse (or joining a beta), looking into an app that is on its way, playing a game, opening one of the app sites, or sending a message.

## Positioning

Graydon builds software you'll want to play with. The case for his work is the work itself, presented so you can touch it: a phone in the hero whose apps and games open, run and restyle the page around them, a Morse signal you can send, a pixel camera you can point at yourself, a groovebox you can roll and swing, a reel of games you can spin. Gurpy, his pixel-art mascot, is the site's mark and an occasional face over a section's edge.

Morse and Kilopixel are his first two apps. As of 10 November 2026 Kilopixel and Morse are both live on the App Store; both are in Google Play closed testing. BitBounce, his music studio, moved out of the experiments drawer and into the apps on 10 November 2026: a TestFlight public beta for iPhone and iPad opens 11 November, with the Android rebuild still to come. bitbounce.app is now the app's marketing site; the original web app lives at old.bitbounce.app, and the section follows the new app's branding, not the old one. RhymePage is a web app with Android in the works.

## Operating Context

Visitors arrive on desktop or mobile and scroll one page with anchored sections (`#top`, `#cufflink`, `#kilopixel`, `#morse`, `#wristfob`, `#watch-match`, `#sortswiper`, `#sleepmaster`, `#psycho-split`, `#bitbounce`, `#rhymepage`, `#couch-os`, `#games`, `#carts`, `#more`, `#hello`). A link can also name one thing in a section: `#games/<game id>` puts that game up in the arcade and `#carts/<cartridge id>` stands that cartridge in the console; picking either on the page writes its link into the address. `#cartridges`, the section's old name, still works and becomes `#carts`. Old deck URLs (`/games`, `/projects/*`, `/experiments`, `/about`, `/contact`) redirect to the matching section. `/links/` is a separate link-in-bio page for social profiles: people arriving from a bio want to find one thing fast, so it is a directory (shelves and a find box) that still carries the site's sky, worlds and sparks.

The site does not require an account. A visitor can contact Graydon through the contact form; when no form endpoint is configured, the site hands the prepared message to the visitor's email client instead of claiming it was delivered.

## Capabilities and Constraints

- COUCH·OS (`#couch-os`, after RhymePage, before Games): Graydon's next major project, a living-room arcade console that runs in a TV's browser with phones as wireless controllers (couch-os.arrangedgodly.com). It is game-related but bigger than a game, so it sits at the seam: the end of the projects and the top of the games, and first in the top bar's Games folder. Its section is a TV that channel-surfs its real twelve-title library.
- Cartridges (`#carts`, right after Games, before More): the Game Boy Color games Graydon makes for the ModRetro Chromatic (MIMIC, Run Forever, Pocket Typist, NumDrop, Storybox), played from their real ROMs in a handheld. Keyboard on desktop, on-screen buttons on a phone. They are works in progress and the page says so. Sync them with `python scripts/sync-chromatic.py`.
- Lead with apps and games. Cufflink comes first, then Kilopixel (with the fullest showcase: its real engine on sample photos or the visitor's own camera, its six app themes worn by the whole section, a GIF it made), then Morse, then Watch Match and the four that are not out yet (Wristfob before it, then SortSwiper, Sleepmaster and Psycho Split after), each playable in a section of its own, then BitBounce (a playable one-bar groovebox with Dice, Swing, Tempo, Sound and Clear keys), then RhymePage, then COUCH·OS, then the games (Brain Splitter spotlight, all twelve games on a spin reel, both game hubs).
- Keep VOXCHAIN, CarsDB, Arranged Godly, and the 16 experiments in one compact section; do not bring back per-project story pages without a new decision.
- App Store and Google Play buttons always appear as an equal pair (an app with no Android version shows the App Store alone), driven by the store states in `src/data/site.ts`. An app in review, or not yet submitted (`soon`), shows "Coming soon"; an app that is in no store yet links that button to its own site, here and on `/links/`; a beta links to the tester opt-in. Do not use Apple's or Google's official badges until they link to a public listing.
- Interactions must have a purpose. The hero phone's home screen navigates the apps and games, the Morse sender demos Morse, the Kilopixel viewfinder, the BitBounce grid and RhymePage rehearse demo those apps, and the reel and splash show each game in its own branding. Whatever is opened on the hero phone runs there and colours the sky around it. The visitor's camera is used only when they press "You", stays in the browser, and switches off when the viewfinder leaves the screen.
- The tone is semi-professional with fun baked in: this is also Graydon's portfolio.
- Game branding comes from the Gurpy Games data (`arcade-ad/research/games.json`) via `scripts/sync-games.py`; do not hand-edit `src/data/games.json`. A game that is not in that catalog yet (Magic Gunden, mg.arrangedgodly.com) has a folder of its own under `scripts/local-games/`, in the same shape, which the script adds after the catalog's games.
- Support desktop and mobile, keyboard access, visible focus, and reduced-motion preferences. The site has a single dark-first presentation; there is no light-theme toggle.
- Remain deployable as a static client-rendered site; the host must return `index.html` for unknown paths.
- Keep contact delivery honest: use the configured endpoint when present, report rejected requests, retain the visitor's message on failure, and provide the email-client fallback.
- Do not fabricate clients, testimonials, download counts, ratings, store availability, or project capabilities.

## Brand Commitments

The product is Graydon Wasil's personal site and speaks in his first-person voice. Gurpy appears but does not speak. The writing is short, candid, specific, and funny when it is true. It foregrounds the problem he noticed, the behavior he built, and the implementation decision that mattered.

Personal details and humor are welcome when they are true and help the visitor understand the person behind the work. Meaningful technical language such as TypeScript, REST APIs, Web Audio, authentication, local storage, latency, and game loops should remain when it adds evidence. The voice must not drift into detached resume language, generic agency copy, inflated promotion, or invented proof.

## Evidence on Hand

- App, game, and side-project links in `src/data/site.ts`; experiments in `src/data/experiments.ts`.
- Real art from Graydon's own projects in `src/assets/fun/`: Gurpy, Brain Splitter, game thumbnails, and side-project marks. Kilopixel's sample photos, app screenshots and GIF in `src/assets/kilopixel/`, and a snapshot of its engine in `src/vendor/kilopixel/`.
- App icons in `src/assets/current-work/`, experiment thumbnails in `src/assets/experiments/`, and a real portrait at `src/assets/fun/graydon.webp`.

No testimonials, client roster, download counts, ratings, or quantified outcomes are on hand. Do not imply that this evidence exists unless it is supplied and verified.

## Product Principles

1. Let people touch it. Every product section has something to play with within one click.
2. Apps and games first; everything else stays compact.
3. Make the next step obvious: join the beta, play a game, open the app site, or say hi.
4. Be funny, never fake. Humour comes from true details and from Gurpy turning up, not invented proof.
5. Preserve truthful behavior, accessibility, responsive usability, and browser performance as the site evolves.

## Accessibility & Inclusion

The current product supports keyboard navigation, visible focus treatment, touch-sized controls on coarse pointers, semantic labels and live regions, reduced-motion behavior, and responsive layouts. Motion that communicates state should retain a gentler alternative under reduced motion; nonessential perpetual motion should stop.

No formal accessibility conformance target has been established. Future work should preserve the accessibility behavior already present and record a specific standard here only after it is deliberately adopted and verified.
