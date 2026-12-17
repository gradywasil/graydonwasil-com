/** The right edge of each ticket is a tiny animated landscape. */
export function Postcard({ id }: { id: string }) {
  return (
    <svg className="ln-scene" viewBox="0 0 112 48" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#fff6ca" d="M18 14h1v1h-1zM42 6h1v1h-1zM77 3h1v1h-1zM99 11h1v1h-1zM33 20h1v1h-1zM63 13h1v1h-1zM52 21h1v1h-1z"/>
      {id === 'morse' ? (
        <>
          <path fill="#ffcb86" d="M47 10h6v2h2v6h-2v2h-6v-2h-2v-6h2z"/>
          <path fill="#513d65" d="M0 33h32v-3h7v-2h8v2h8v-2h4v-4h8v3h5v5h40v16H0z"/>
          <path fill="#1d3058" d="M0 33h112v15H0z"/>
          <path className="ln-tide" fill="#ffb573" d="M40 34h14v1H40zm6 3h11v1H46zm-9 3h12v1H37zm13 2h7v1h-7zm-8 3h11v1H42z"/>
          <path className="ln-beam" fill="#ffed99" d="M86 13 12 2v24l74-12z"/>
          <path fill="#ffefc3" d="M84 16h7v9h1v7h1v6H82v-6h1v-7h1z"/>
          <path fill="#da494a" d="M84 21h7v5h-7zm-1 10h9v5h-9zM82 11V9h2V7h2V5h3v2h2v2h2v2z"/>
          <path fill="#171b39" d="M81 11h13v1h-2v4h2v2H81v-2h2v-4h-2zM87 27h2v3h-2zM62 48v-4h6v-3h7v-3h6v-2h15v2h6v2h10v8z"/>
          <path fill="#fff9af" d="M85 12h5v4h-5z"/>
        </>
      ) : id === 'kilopixel' ? (
        <>
          <path fill="#ffe393" d="M74 8h10v2h4v4h2v10h-2v4h-4v2H74v-2h-4v-4h-2V14h2v-4h4z"/>
          <path className="ln-cloud" fill="#fff4d7" d="M47 14h6v-2h4v-2h7v2h3v2h5v2H47zm43 6h7v-3h8v2h4v2H90z"/>
          <path fill="#985283" d="M6 48V35h25v-4h10v-4h8v-5h6v-3h5v5h6v4h7v4h8v-3h8v-4h6v-4h5v5h5v3h7v19z"/>
          <path fill="#ffc9b4" d="M41 27h8v-5h6v-3h5v5h6v4h-7v-3h-6v3h-4v3h-8z"/>
          <path fill="#442d65" d="M28 48v-5h12v-4h11v-3h9v-4h7v-3h6v4h6v3h13v-4h10v-3h10v19z"/>
          <path fill="#161b39" d="M50 48v-3h17v-3h10v-3h8v-3h27v12zM95 39v-5h-3v-2h2v-3h2v-4h2v4h2v3h2v2h-3v5z"/>
          <path className="ln-lens" fill="none" stroke="white" d="M68 13V7h6m16 0h6v6m0 16v6h-6m-16 0h-6v-6"/>
        </>
      ) : id === 'bitbounce' ? (
        <>
          <path fill="#ffce66" d="M72 6h12v2h4v3h3v4H65v-4h3V8h4zm-8 11h28v3H64zm1 5h26v3H65zm3 5h20v2H68z"/>
          <path fill="#742679" d="M0 48V32h37v-6h6v-8h4v12h9v-9h6v5h7v8h13v-8h9V16h5V9h2v7h3v10h11v22z"/>
          {[19, 31, 23, 14, 21, 10, 15, 26, 19, 34, 24].map((h, i) => (
            <g key={i} className="ln-tower" style={{ animationDelay: `-${i * 173}ms` }}>
              <rect x={36 + i * 7} y={48 - h} width="7" height={h} fill={i % 2 ? '#151233' : '#32205d'} />
              <path stroke={i % 2 ? '#72fafa' : '#ff8ac0'} strokeWidth="2" strokeDasharray="2 2" d={`M${38 + i * 7} ${50 - h}v${h - 5}`} />
            </g>
          ))}
        </>
      ) : (
        <>
          <path fill="#ffefb9" d="M83 6v4h-3v8h3v3h8v-2h3v4h-3v2H79v-2h-3v-3h-2V10h3V7z"/>
          <path fill="#33778a" d="M0 48V37h34v-5h8v-2h7v-5h8v-3h5v4h6v4h7v4h12v-3h6v-5h9v-5h10v27z"/>
          <path fill="#133e4e" d="M12 48v-4h23v-5h12v-5h12v-3h6v4h9v4h15v-3h10v-3h13v15z"/>
          <path fill="#101d34" d="M56 48v-3h20v-3h11v-2h9v-3h16v11zM98 38v-5h-3v-3h2v-3h2v-5h2v5h2v3h2v3h-3v5z"/>
          <path className="ln-notes" fill="#b8ffb6" d="M59 11h8v3h-6v8h-5v-4h3zm19 20h7v2h-5v6h-4v-3h2zm18-17h6v2h-4v6h-4v-3h2z"/>
        </>
      )}
    </svg>
  );
}
