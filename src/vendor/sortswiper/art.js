/* The camera roll. Every "photo" on the page is drawn here as an SVG and used as an image,
   so nothing is stock, nothing is anyone's, and there is nothing to download. */
/* Copied from sortswiper.arrangedgodly.com by scripts/sync-coming-apps.py. Do not edit here. */
export const ART = (() => {
  const svg = (w, h, body) => ({ w, h, src: 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 2}" height="${h * 2}">${body}</svg>`) });
  const sys = `font-family="ui-rounded,'SF Pro Rounded',system-ui,-apple-system,'Segoe UI',sans-serif"`;
  const mono = `font-family="ui-monospace,Menlo,Consolas,monospace"`;

  /* One sunset, many tries. `k` runs 0 to 8 as the sun goes down. */
  const SKIES = [
    ['#7ec8ff', '#ffd78a', '#ffb05c', '#2f7fb8'], ['#6fb4f7', '#ffcf7d', '#ff9f57', '#2b74b0'], ['#8a9cf5', '#ffc27a', '#ff8a5c', '#3466ab'],
    ['#8f86ee', '#ffb06e', '#ff7462', '#3c579f'], ['#9270e2', '#ff9a6b', '#ff5f6d', '#3f4a94'], ['#8a5bd0', '#ff8470', '#f04d77', '#3c3e88'],
    ['#7446ba', '#f96d7a', '#d83f82', '#35327a'], ['#5a379f', '#dc5686', '#b03586', '#2c286a'], ['#42297f', '#b04488', '#862f80', '#221f57'],
  ];
  const sunset = (k = 4) => {
    const [a, b, c, sea] = SKIES[k];
    const y = 78 + k * 11;
    const glints = [0, 1, 2, 3, 4].map((i) => `<rect x="${70 + i * 5 + (k * 7) % 9}" y="${174 + i * 14}" width="${64 - i * 9}" height="5" rx="2.5" fill="#fff3c4" opacity="${0.95 - i * 0.14}"/>`).join('');
    const boat = k % 3 === 1 ? `<path d="M${30 + k * 6} 164h26l-5 8H${35 + k * 6}zM${43 + k * 6} 140v22h-13z" fill="#fffaff"/>` : '';
    const gull = k % 3 === 2 ? `<path d="M38 52q8-8 14 0q6-8 14 0M62 36q6-6 10 0q5-6 10 0" fill="none" stroke="#fffaff" stroke-width="3.4" stroke-linecap="round"/>` : '';
    return svg(200, 250, `<rect width="200" height="250" fill="${a}"/><path d="M0 66q50-16 100-4t100-6v194H0z" fill="${b}"/><path d="M0 112q60-14 110 0t90-4v142H0z" fill="${c}"/>
      <circle cx="104" cy="${y}" r="33" fill="#fff3c4"/><rect y="164" width="200" height="86" fill="${sea}"/>${glints}${boat}${gull}
      <path d="M0 250v-26q34-14 62 2t52 24z" fill="#1b1330" opacity=".85"/>`);
  };

  const loaf = svg(200, 200, `<rect width="200" height="200" fill="#ff8fc4"/><path d="M0 146h200v54H0z" fill="#7b3ff2"/><path d="M0 146h200v9H0z" fill="#5a22cf"/>
    <path d="M34 164q-6-66 34-82l4-34 26 22h22l26-22 4 34q36 18 30 82z" fill="#ffa53d"/>
    <path d="M78 60l-1 18 14-9zM140 60l1 18-14-9z" fill="#ff7f9f"/>
    <path d="M100 70v17M109 68v21M118 70v17" stroke="#c9620d" stroke-width="6" stroke-linecap="round"/>
    <path d="M38 124h15M37 139h18M165 124h15M164 139h17" stroke="#c9620d" stroke-width="6" stroke-linecap="round"/>
    <path d="M79 102q8 7 16 0M123 102q8 7 16 0" fill="none" stroke="#1b1330" stroke-width="5" stroke-linecap="round"/>
    <path d="M103 111h12l-6 7z" fill="#1b1330"/><path d="M109 118q-5 8-12 4M109 118q5 8 12 4" fill="none" stroke="#1b1330" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="86" cy="164" rx="17" ry="9" fill="#ffd79c"/><ellipse cx="130" cy="164" rx="17" ry="9" fill="#ffd79c"/>`);

  const box = svg(200, 220, `<rect width="200" height="220" fill="#7ff0d6"/><rect y="172" width="200" height="48" fill="#2ec4ac"/>
    <path d="M46 116q0-52 26-54l2-26 22 18h16l22-18 2 26q24 4 24 54z" fill="#1b1330"/>
    <circle cx="82" cy="88" r="13" fill="#fff27a"/><circle cx="126" cy="88" r="13" fill="#fff27a"/><rect x="79" y="78" width="6" height="21" rx="3" fill="#1b1330"/><rect x="123" y="78" width="6" height="21" rx="3" fill="#1b1330"/>
    <path d="M100 100h8l-4 5z" fill="#ff8fc4"/>
    <path d="M26 112h152v86H26z" fill="#d79a55"/><path d="M26 112h152v13H26z" fill="#b87c3b"/><path d="M8 100l18 12v18L2 116zM196 100l-18 12v18l24-14z" fill="#e8b273"/>
    <rect x="86" y="112" width="30" height="86" fill="#efc690" opacity=".7"/>
    <ellipse cx="66" cy="114" rx="14" ry="9" fill="#1b1330"/><ellipse cx="142" cy="114" rx="14" ry="9" fill="#1b1330"/>`);

  const zoomies = svg(250, 190, `<rect width="250" height="190" fill="#b9acff"/><rect y="138" width="250" height="52" fill="#8f7cf5"/>
    <g opacity=".9"><path d="M8 84h96v11H8zM0 104h112v9H0zM20 122h84v8H20z" fill="#fffaff" opacity=".65"/>
    <path d="M62 124q2-42 52-42h64l10-20 14 16q26 4 28 24q-6 16-30 16q-4 14-14 16l22 18-12 7-32-20h-44l-34 22-10-9z" fill="#5c5570"/>
    <path d="M70 108q-40 6-52-18" fill="none" stroke="#5c5570" stroke-width="13" stroke-linecap="round"/></g>
    <circle cx="207" cy="94" r="6" fill="#fff27a"/><path d="M228 100h16M226 107l15 5" stroke="#fffaff" stroke-width="3" stroke-linecap="round"/>`);

  const ramen = svg(200, 200, `<rect width="200" height="200" fill="#46e9ca"/><path d="M0 0h200v40H0zM0 80h200v40H0zM0 160h200v40H0z" fill="#31d4b7"/>
    <circle cx="96" cy="108" r="79" fill="#e2384d"/><circle cx="96" cy="108" r="67" fill="#fffaff"/><circle cx="96" cy="108" r="61" fill="#f3a93c"/>
    <g fill="none" stroke="#ffe39a" stroke-width="6" stroke-linecap="round"><path d="M52 116q22-26 44 0t44 0M50 130q22-26 44 0t46 0M58 144q20-24 38 0t38 0"/></g>
    <circle cx="72" cy="86" r="21" fill="#fffaff"/><circle cx="72" cy="86" r="11" fill="#ff8a1f"/><circle cx="118" cy="74" r="16" fill="#fffaff"/><circle cx="118" cy="74" r="8" fill="#ff8a1f"/>
    <path d="M128 92l32-8 6 34-30 8z" fill="#1c5c3c"/><g fill="#38b26b"><circle cx="98" cy="102" r="5"/><circle cx="110" cy="112" r="4"/><circle cx="86" cy="116" r="4"/><circle cx="104" cy="160" r="4"/></g>
    <path d="M196 20L112 128M208 38L122 134" stroke="#7a3b12" stroke-width="7" stroke-linecap="round"/>`);

  const latte = svg(200, 200, `<rect width="200" height="200" fill="#ffb643"/><path d="M0 130L130 0h40L0 170zM60 200L200 60v40L100 200z" fill="#ffa21f"/>
    <circle cx="96" cy="104" r="76" fill="#fffaff"/><circle cx="96" cy="104" r="64" fill="#e8e0f5"/><path d="M150 86q42-10 40 18t-42 18" fill="none" stroke="#fffaff" stroke-width="14"/>
    <circle cx="96" cy="104" r="52" fill="#8a4b20"/><path d="M96 142c-46-28-40-62-18-62 12 0 18 11 18 11s6-11 18-11c22 0 28 34-18 62z" fill="#fff0d8"/><path d="M96 126c-22-14-20-31-9-31 6 0 9 6 9 6s3-6 9-6c11 0 13 17-9 31z" fill="#c98a52"/>`);

  const receipt = svg(180, 250, `<rect width="180" height="250" fill="#3b2a78"/><path d="M0 60h180M0 130h180M0 200h180" stroke="#4a3692" stroke-width="16"/>
    <path d="M34 18h114l-2 206-11-9-11 9-11-9-11 9-11-9-11 9-11-9-11 9-11-9-10 9z" fill="#fffaff"/>
    <g ${mono} fill="#1b1330" font-weight="700"><text x="91" y="48" font-size="15" text-anchor="middle">CORNER CAFE</text><g font-size="10"><text x="46" y="80">Latte</text><text x="136" y="80" text-anchor="end">4.50</text><text x="48" y="100">Cortado</text><text x="136" y="100" text-anchor="end">4.00</text><text x="48" y="120">Muffin</text><text x="136" y="120" text-anchor="end">3.75</text></g><text x="46" y="156" font-size="13">TOTAL</text><text x="136" y="156" font-size="13" text-anchor="end">12.25</text></g>
    <path d="M48 132h88" stroke="#1b1330" stroke-width="2" stroke-dasharray="5 4"/><path d="M50 172v24M55 172v24M62 172v24M66 172v24M74 172v24M81 172v24M85 172v24M93 172v24M99 172v24M104 172v24M112 172v24M117 172v24M124 172v24M131 172v24" stroke="#1b1330" stroke-width="3"/>`);

  const parking = svg(200, 250, `<rect width="200" height="250" fill="#8d95a8"/><path d="M0 0h200v46H0z" fill="#5d6478"/><path d="M0 196h200v54H0z" fill="#444a5c"/><path d="M18 250l28-54h10l-22 54zM166 250l-22-54h10l28 54z" fill="#fffaff"/>
    <rect x="20" y="15" width="58" height="9" rx="4" fill="#fffbd6"/><rect x="122" y="15" width="58" height="9" rx="4" fill="#fffbd6"/>
    <rect x="54" y="30" width="92" height="186" fill="#d7dbe6"/><rect x="54" y="64" width="92" height="92" fill="#ffc31f"/>
    <text x="100" y="128" ${sys} font-weight="900" font-size="58" text-anchor="middle" fill="#1b1330">B2</text><text x="100" y="184" ${sys} font-weight="800" font-size="20" text-anchor="middle" fill="#1b1330">ROW 14</text>`);

  const wifi = svg(200, 200, `<rect width="200" height="200" fill="#a6dfff"/><path d="M0 0h200v200H0z" fill="none" stroke="#84cdf6" stroke-width="26"/>
    <g transform="rotate(-5 100 100)"><rect x="32" y="34" width="136" height="136" fill="#fff27a"/><path d="M32 150h112l24 20H32z" fill="#f2df4d"/><rect x="76" y="20" width="50" height="22" fill="#ff8fc4" opacity=".85"/>
    <g fill="#1b1330" font-family="'Marker Felt','Bradley Hand','Comic Sans MS',cursive" font-weight="700" text-anchor="middle"><text x="100" y="82" font-size="25">wifi!!</text><text x="100" y="112" font-size="20">guest</text><text x="100" y="140" font-size="22">mango-42</text></g></g>`);

  const thumb = svg(200, 250, `<defs><filter id="b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="11"/></filter></defs><rect width="200" height="250" fill="#5bb8f0"/><g filter="url(#b)"><rect y="150" width="200" height="120" fill="#5fbf5a"/><circle cx="46" cy="52" r="28" fill="#fff3c4"/>
    <ellipse cx="146" cy="142" rx="104" ry="126" fill="#f29a86" transform="rotate(-24 146 142)"/><ellipse cx="166" cy="112" rx="60" ry="80" fill="#ffc2b0" transform="rotate(-24 166 112)"/></g>`);

  const peaks = svg(250, 190, `<rect width="250" height="190" fill="#38217f"/><circle cx="186" cy="48" r="24" fill="#fff3c4"/><circle cx="196" cy="42" r="22" fill="#38217f"/>
    <g fill="#fffaff"><circle cx="34" cy="30" r="2.6"/><circle cx="84" cy="18" r="2"/><circle cx="128" cy="40" r="2.6"/><circle cx="60" cy="56" r="1.8"/><circle cx="232" cy="84" r="2"/></g>
    <path d="M-10 190L72 70l84 120z" fill="#7b5cf0"/><path d="M72 70l-25 37 13 8 12-10 13 12 13-9z" fill="#fffaff"/><path d="M92 190l78-98 96 98z" fill="#5b38d6"/><path d="M170 92l-22 28 14 8 10-9 11 11 14-9z" fill="#fffaff"/>
    <path d="M0 190v-24l16-26 14 22 12-28 18 34 14-20 16 26 14-18 14 20 18-30 16 28 14-22 16 24 16-28 18 26 14-18v34z" fill="#1b1330"/>`);

  const pocket = svg(200, 250, `<defs><filter id="p" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="13"/></filter></defs><rect width="200" height="250" fill="#120c22"/><path d="M-20 -10L88 -20 26 270H-30z" fill="#6b4a3c" opacity=".5" filter="url(#p)"/><path d="M150-20l70 0v90z" fill="#ffb27a" filter="url(#p)"/>`);

  const boarding = svg(250, 180, `<rect width="250" height="180" fill="#ff8a5c"/><path d="M0 90L90 0h50L0 140zM110 180L250 40v50l-90 90z" fill="#ff7443"/>
    <g transform="rotate(-4 125 90)"><rect x="18" y="38" width="214" height="104" rx="12" fill="#fffaff"/><path d="M18 50a12 12 0 0 1 12-12h190a12 12 0 0 1 12 12v12H18z" fill="#6632ef"/>
    <g ${sys} fill="#1b1330"><text x="32" y="98" font-size="26" font-weight="900">SEA</text><text x="118" y="98" font-size="26" font-weight="900">LIS</text><text x="32" y="122" font-size="11" font-weight="700">GATE 14   SEAT 23A</text></g><path d="M92 89h16m-6-6 6 6-6 6" stroke="#6632ef" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M176 62v80" stroke="#c9bdf0" stroke-width="2" stroke-dasharray="4 5"/><path d="M188 74v56M193 74v56M199 74v56M203 74v56M209 74v56M215 74v56M219 74v56" stroke="#1b1330" stroke-width="3"/></g>`);

  const chat = svg(170, 250, `<rect width="170" height="250" fill="#fffaff"/><rect width="170" height="42" fill="#ece6fb"/><circle cx="85" cy="20" r="12" fill="#ff8fc4"/>
    <g ${sys} font-size="12.5" font-weight="600"><rect x="12" y="56" width="104" height="30" rx="15" fill="#e4e0ee"/><text x="24" y="76" fill="#1b1330">did u park ok</text><rect x="70" y="96" width="88" height="30" rx="15" fill="#6632ef"/><text x="82" y="116" fill="#fffaff">somewhere</text><rect x="12" y="136" width="82" height="30" rx="15" fill="#e4e0ee"/><text x="24" y="156" fill="#1b1330">send a pic</text><rect x="58" y="176" width="100" height="30" rx="15" fill="#6632ef"/><text x="70" y="196" fill="#fffaff">I have 11,000</text></g><rect x="12" y="220" width="146" height="18" rx="9" fill="none" stroke="#d3cbe6" stroke-width="2"/>`);

  const gig = svg(200, 250, `<rect width="200" height="250" fill="#1f0f52"/><path d="M40 0l-60 210h96zM100 0l-40 220h84zM162 0l-34 210h104z" fill="#ff5fa8" opacity=".5"/><path d="M70 0L10 230h60zM136 0l10 230h64z" fill="#46e9ca" opacity=".45"/>
    <g fill="#120c22"><path d="M0 250v-46q16-18 34 0 4-22 24-22t24 24q12-18 30 0 6-24 26-22t22 26q16-18 40-4v44z"/><path d="M36 214l-8-52 9-3 12 48zM126 208l10-58 10 2-6 58z"/><circle cx="32" cy="156" r="9"/><circle cx="141" cy="146" r="9"/></g>
    <circle cx="100" cy="112" r="28" fill="#fffaff"/><path d="M92 98l24 14-24 14z" fill="#6632ef"/><rect x="138" y="12" width="50" height="22" rx="11" fill="#120c22"/><text x="163" y="28" ${sys} font-weight="800" font-size="13" text-anchor="middle" fill="#fffaff">4:12</text>`);

  const photo = (id, label, art, fit) => ({ id, label, fit, ...art });
  const roll = {
    sunset: photo('sunset', 'a sunset', sunset(4), 'Trips'),
    sunset2: photo('sunset2', 'the same sunset', sunset(5), 'Trips'),
    sunset3: photo('sunset3', 'the same sunset again', sunset(2), 'Trips'),
    loaf: photo('loaf', 'a cat, loafing', loaf, 'Cats'),
    box: photo('box', 'a cat in a box', box, 'Cats'),
    zoomies: photo('zoomies', 'a blurry running cat', zoomies, 'Cats'),
    ramen: photo('ramen', 'a bowl of ramen', ramen, 'Food'),
    latte: photo('latte', 'a latte', latte, 'Food'),
    receipt: photo('receipt', 'a cafe receipt', receipt, 'Papers'),
    parking: photo('parking', 'a photo of where the car is', parking, 'Papers'),
    wifi: photo('wifi', 'a wifi password on a sticky note', wifi, 'Papers'),
    boarding: photo('boarding', 'a boarding pass', boarding, 'Trips'),
    peaks: photo('peaks', 'mountains at night', peaks, 'Trips'),
    thumb: photo('thumb', 'a photo of a thumb', thumb, 'Trash'),
    pocket: photo('pocket', 'the inside of a pocket', pocket, 'Trash'),
    chat: photo('chat', 'a screenshot of a chat', chat, 'Trash'),
    gig: photo('gig', 'a four minute concert video', gig, 'Trash'),
  };
  return { roll, sunsets: SKIES.map((_, i) => photo(`dusk${i}`, `sunset ${i + 1} of 9`, sunset(i), 'Sunsets')) };
})();
