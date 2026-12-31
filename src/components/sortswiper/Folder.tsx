import type { CSSProperties, ReactNode } from 'react';
import type { Shot } from '../../vendor/sortswiper/art';
import type { FolderIcon, FolderSpec } from './folders';

/* A SortSwiper folder, as the app draws it: a back with its tab, whatever is in it peeking out of the
 * top, and a front that tips open when something is held over it. */

const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.3, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const ICONS: Record<FolderIcon, ReactNode> = {
  plane: <path fill="currentColor" d="M21.5 2.6c-1.3-1.3-3.2-.9-4.3.2L14 6 4.8 3.8 3 5.6l7.6 3.9-3.5 3.7-3-.5L2.7 14l4.2 2.5 2.5 4.2 1.4-1.4-.5-3 3.7-3.5 3.9 7.6 1.8-1.8L17.5 10l3.7-3.2c1.2-1.1 1.5-3 .3-4.2z" />,
  paw: (
    <g fill="currentColor">
      <ellipse cx="5" cy="11" rx="2.3" ry="3" /><ellipse cx="9.4" cy="6" rx="2.3" ry="3.2" /><ellipse cx="14.6" cy="6" rx="2.3" ry="3.2" /><ellipse cx="19" cy="11" rx="2.3" ry="3" />
      <path d="M12 11.5c3.4 0 6 3.4 6 6 0 2-1.6 3-3.2 3-1.2 0-1.8-.6-2.8-.6s-1.6.6-2.8.6C7.6 20.5 6 19.5 6 17.5c0-2.6 2.6-6 6-6z" />
    </g>
  ),
  bowl: <g {...line}><path fill="currentColor" d="M2.5 12h19c0 4-2.6 6.5-5.500 7.600V21H8v-1.400C5.100 18.500 2.500 16 2.500 12z" /><path d="M8 8.500C6.500 7 9.500 5.500 8 3.500M12.500 8.500c-1.500-1.500 1.500-3 0-5M17 8.500c-1.500-1.500 1.500-3 0-5" /></g>,
  doc: <path fill="currentColor" fillRule="evenodd" d="M6 2h8l5.500 5.500V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm1.700 9.300a1.200 1.200 0 0 0 0 2.400h8a1.200 1.200 0 0 0 0-2.400zm0 4.700a1.200 1.200 0 0 0 0 2.400h5a1.200 1.200 0 0 0 0-2.400z" />,
  trash: <path {...line} d="M3.500 6.500h17M9 6.500V3.500h6v3M6 6.500l1 14h10l1-14M10.200 10.500l.3 6.500M13.800 10.500l-.3 6.500" />,
};

export function Folder({ spec, holding, open, onPress }: {
  spec: FolderSpec;
  /** What has been put in it, oldest first. */
  holding: Shot[];
  open?: boolean;
  onPress?: () => void;
}) {
  const Tag = onPress ? 'button' : 'span';
  const n = holding.length;
  return (
    <Tag
      className="ss-folder"
      data-folder={spec.name}
      data-over={open || undefined}
      style={{ '--c': spec.colour } as CSSProperties}
      {...(onPress && { type: 'button' as const, onClick: onPress, 'aria-label': `File it in ${spec.name}${n ? `, ${n} in it` : ''}` })}
    >
      <span className="ss-back" />
      <span className="ss-papers">{holding.slice(-3).map((s, i) => <img key={s.id} src={s.src} alt="" draggable={false} style={{ '--i': i } as CSSProperties} />)}</span>
      <span className="ss-front">
        <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[spec.icon]}</svg>
        <b>{spec.name}</b>
        {n > 0 && <i key={n} className="ss-count" aria-hidden="true">{n}</i>}
      </span>
    </Tag>
  );
}
