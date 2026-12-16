import { useId, type CSSProperties } from 'react';
import type { Fit } from '../../vendor/watch-match/fitlab';

/* A sample outfit laid flat, the way a fit is photographed for a lookbook: the top, the trousers
 * and the shoes, each in the outfit's own colours from Watch Match's data (the main colour on
 * top, the second on the trousers, the third, if there is one, on the shoes). This is the picture
 * the app's engine is shown reading; a scanned photo takes its place when the visitor gives one. */

const SHOES = '#2a2a2e';

export function FlatLay({ fit, className }: { fit: Fit; className?: string }) {
  const [top, bottom, shoes] = fit.outfit;
  const id = useId().replace(/:/g, '');
  const v = (hex: string | undefined, fallback: string) => ({ '--c': hex ?? fallback }) as CSSProperties;
  return (
    <svg className={`wm-lay ${className ?? ''}`} viewBox="0 0 200 280" aria-hidden="true">
      <defs>
        {/* Fabric falls into shade toward its edges. */}
        <linearGradient id={`${id}-fold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.22" />
        </linearGradient>
        <filter id={`${id}-drop`} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#3b2f22" floodOpacity="0.28" />
        </filter>
      </defs>

      {/* The top: an overshirt, collar, placket, pockets and cuffs. */}
      <g className="wm-garment" style={v(top?.hex, '#1e3056')} filter={`url(#${id}-drop)`}>
        <path className="wm-cloth" d="M74 10 C86 17 114 17 126 10 L162 24 L190 92 L168 101 L148 58 L150 122 L50 122 L52 58 L32 101 L10 92 L38 24 Z" />
        <path className="wm-fold" fill={`url(#${id}-fold)`} d="M74 10 C86 17 114 17 126 10 L162 24 L190 92 L168 101 L148 58 L150 122 L50 122 L52 58 L32 101 L10 92 L38 24 Z" />
        <path className="wm-seam" d="M80 12 L100 33 L120 12 M100 33 V121 M60 42 h22 v18 h-22 z M118 42 h22 v18 h-22 z M60 48 h22 M118 48 h22 M14 84 l20 8 M186 84 l-20 8 M52 58 L38 24 M148 58 L162 24" />
        {[48, 66, 84, 102].map((y) => <circle key={y} className="wm-button-dot" cx="104" cy={y} r="1.6" />)}
      </g>

      {/* The trousers: waistband, fly and creases. */}
      <g className="wm-garment" style={v(bottom?.hex, '#e6dec8')} filter={`url(#${id}-drop)`}>
        <path className="wm-cloth" d="M60 128 H140 L150 224 H111 L100 158 L89 224 H50 Z" />
        <path className="wm-fold" fill={`url(#${id}-fold)`} d="M60 128 H140 L150 224 H111 L100 158 L89 224 H50 Z" />
        <path className="wm-seam" d="M60 138 H140 M100 138 V158 M74 140 L70 222 M126 140 L130 222 M66 138 q10 10 22 2 M134 138 q-10 10 -22 2" />
      </g>

      {/* The shoes: a pair of sneakers with white soles. */}
      <g className="wm-garment" style={v(shoes?.hex, SHOES)} filter={`url(#${id}-drop)`}>
        {[0, 1].map((side) => (
          <g key={side} transform={side ? 'translate(200 0) scale(-1 1)' : undefined}>
            <path className="wm-cloth" d="M46 262 C46 250 56 244 68 242 L80 236 C87 233 93 239 95 248 L97 262 Z" />
            <path className="wm-fold" fill={`url(#${id}-fold)`} d="M46 262 C46 250 56 244 68 242 L80 236 C87 233 93 239 95 248 L97 262 Z" />
            <path className="wm-sole" d="M45 261 H98 V265 Q98 270 92 270 H51 Q45 270 45 265 Z" />
            <path className="wm-seam" d="M70 242 l6 6 M76 239 l6 6 M82 237 l5 6" />
          </g>
        ))}
      </g>
    </svg>
  );
}
