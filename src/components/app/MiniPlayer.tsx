import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BOOKS, BOOK, UI, ON, Icon, Scaled, Words, clock, cover, spokenAt, useOnScreen, useReducedMotion, usePlayClock, TRANSCRIPTS, PlayIcon } from './kit';

const book = BOOKS[0];
const lines = TRANSCRIPTS.en.lines;

// crates/app/src/views/mini_player.rs: a 420 x 132 pill that opens to 470 tall on read along.
// The cover shrinks from 104 into a 44 chip beside the titles; the transcript fills the middle.
const WIDTH = 420, PILL = 132, OPEN = 470;
const INSET = 14, COVER_PILL = 104, COVER_CHIP = 44, TRANSPORT = 57;
const SHEET = 'cubic-bezier(0.32, 0.72, 0, 1)';
const T = `500ms ${SHEET}`;

/** Opens the full player further down the page: the mini player morphs into its window, like the app's maximize. */
function openFullPlayer(from: HTMLElement | null) {
  const to = document.querySelector<HTMLElement>('[data-full-player]');
  if (!from || !to) return;
  const reveal = to.closest('.reveal');
  const show = () => {
    // Skip the panel's own rise so the morph lands on a visible window.
    reveal?.querySelectorAll<HTMLElement>('.wall, .rise').forEach((el) => (el.style.transition = 'none'));
    reveal?.classList.add('in');
    to.scrollIntoView({ block: 'center', behavior: 'instant' });
    window.dispatchEvent(new Event('unabridged:read-along'));
  };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !document.startViewTransition) {
    show();
    return;
  }
  from.style.setProperty('view-transition-name', 'player');
  const vt = document.startViewTransition(() => {
    from.style.removeProperty('view-transition-name');
    to.style.setProperty('view-transition-name', 'player');
    show();
  });
  vt.finished.finally(() => to.style.removeProperty('view-transition-name'));
}

export default function MiniPlayer({ startOpen = false, autoOpen = false, expand = false }: { startOpen?: boolean; autoOpen?: boolean; expand?: boolean }) {
  const card = useRef<HTMLDivElement>(null);
  const [ref, onScreen] = useOnScreen<HTMLDivElement>();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(startOpen);
  const [touched, setTouched] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [t] = usePlayClock(onScreen && playing, 24);
  const [base, setBase] = useState({ line: 1, at: 0 });
  const spoken = spokenAt(lines, t - base.at, base.line);

  useEffect(() => {
    if (!autoOpen || touched || !onScreen || reduce) return;
    const id = setTimeout(() => setOpen(true), 1600);
    return () => clearTimeout(id);
  }, [autoOpen, touched, onScreen, reduce]);

  const left = book.left - t;
  const fraction = 0.62 + t / 1400;
  const k = open ? 1 : 0;
  const lerp = (a: number, b: number) => a + (b - a) * k;
  const coverSize = lerp(COVER_PILL, COVER_CHIP);
  const extras = open ? 0 : 1;
  const iconButton = (name: string, label: string, onClick?: () => void, on = false, size = 13) => (
    <button type="button" aria-label={label} onClick={onClick} className="mini-icon" style={{ width: 22, height: 22, borderRadius: 6, display: 'grid', placeItems: 'center', color: on ? ON.on : ON.muted }}>
      <Icon name={name} size={size} />
    </button>
  );

  return (
    <div ref={ref} style={{ width: '100%', maxWidth: WIDTH * 1.25, marginInline: 'auto' }}>
      <Scaled width={WIDTH} height={OPEN}>
        <div
          ref={card}
          style={{
            position: 'absolute', left: 0, top: 0, width: WIDTH, height: lerp(PILL, OPEN), borderRadius: 16, overflow: 'hidden',
            fontFamily: UI, color: ON.on, transition: `height ${T}`,
            background: `linear-gradient(180deg, ${book.p.field}, ${open ? book.p.deep : book.p.field})`,
            boxShadow: '0 0 0 0.5px rgba(0,0,0,0.25), 0 1px 2px rgba(0,0,0,0.12), 0 10px 24px rgba(0,0,0,0.22), 0 28px 56px rgba(0,0,0,0.22)',
          }}
        >
          <div
            style={{
              position: 'absolute', left: 10, right: 10, top: INSET + COVER_CHIP + 2, bottom: INSET + TRANSPORT + 4,
              opacity: open ? 1 : 0, transform: open ? 'none' : 'translateY(10px)',
              transition: open ? `opacity 300ms ease 180ms, transform ${T} 120ms` : 'opacity 150ms ease, transform 150ms ease',
              pointerEvents: open ? 'auto' : 'none',
            }}
          >
            <MiniList line={spoken.line} fill={spoken.fill} onJump={(i) => setBase({ line: i, at: t })} />
          </div>

          <img
            src={cover(book.id)}
            alt=""
            style={{ position: 'absolute', left: INSET, top: INSET, width: coverSize, height: coverSize, borderRadius: 8, boxShadow: '0 0 0 0.5px rgba(255,255,255,0.1), 0 4px 12px rgba(0,0,0,0.3)', transition: `width ${T}, height ${T}` }}
          />

          <div style={{ position: 'absolute', left: INSET + coverSize + lerp(16, 12), right: INSET, top: lerp(INSET, INSET + 4), display: 'flex', alignItems: 'flex-start', gap: 8, transition: `left ${T}, top ${T}` }}>
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <div style={{ fontFamily: BOOK, fontSize: 15, lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{book.title}</div>
              <div style={{ fontSize: 12, color: ON.muted }}>{book.chapter}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              {iconButton('subtitle', open ? 'Hide read along' : 'Read along', () => {
                setTouched(true);
                setOpen((v) => !v);
              }, open)}
              <span style={{ opacity: expand ? 1 : extras, transition: 'opacity 150ms ease' }}>{iconButton('maximize', 'Open full player', expand ? () => openFullPlayer(card.current) : undefined)}</span>
              {iconButton('cancel', 'Close mini player')}
            </div>
          </div>

          <div style={{ position: 'absolute', left: lerp(INSET + COVER_PILL + 16, 18), right: lerp(INSET, 18), bottom: INSET, display: 'flex', flexDirection: 'column', gap: 11, transition: `left ${T}, right ${T}` }}>
            <div style={{ position: 'relative', height: 4, borderRadius: 2, background: ON.track }}>
              <div style={{ position: 'absolute', inset: 0, width: `${fraction * 100}%`, borderRadius: 2, background: ON.on }} />
              <div style={{ position: 'absolute', left: `calc(${fraction * 100}% - 5px)`, top: -3, width: 10, height: 10, borderRadius: '50%', background: ON.on }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <div style={{ width: 70, fontSize: 12, color: ON.muted, fontVariantNumeric: 'tabular-nums', opacity: extras, transition: 'opacity 150ms ease' }}>{clock(left)} left</div>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                <span style={{ opacity: extras, transition: 'opacity 150ms ease' }}>{iconButton('previous', 'Previous chapter', undefined, false, 15)}</span>
                <button type="button" aria-label="Back 30 seconds" className="np-press" onClick={() => setBase({ line: Math.max(0, spoken.line - 1), at: t })}>
                  <Icon name="go-backward-30" size={21} />
                </button>
                <button
                  type="button"
                  aria-label={playing ? 'Pause' : 'Play'}
                  onClick={() => setPlaying((v) => !v)}
                  className="np-press"
                  style={{ width: 36, height: 36, borderRadius: '50%', display: 'grid', placeItems: 'center', background: `linear-gradient(180deg, #fff, ${book.p.button})`, boxShadow: '0 1px 2px rgba(0,0,0,0.2), 0 4px 10px rgba(0,0,0,0.22)' }}
                >
                  <PlayIcon playing={playing} size={15} color={book.p.deep} />
                </button>
                <button type="button" aria-label="Forward 30 seconds" className="np-press" onClick={() => setBase({ line: (spoken.line + 1) % lines.length, at: t })}>
                  <Icon name="go-forward-30" size={21} />
                </button>
                <span style={{ opacity: extras, transition: 'opacity 150ms ease' }}>{iconButton('next', 'Next chapter', undefined, false, 15)}</span>
              </div>
              <div style={{ width: 70, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 500, color: ON.muted, opacity: extras, transition: 'opacity 150ms ease' }}>
                <Icon name="moon" size={14} />
                1.2×
              </div>
            </div>
          </div>
        </div>
      </Scaled>
    </div>
  );
}

/** The mini player's transcript: the spoken line fills word by word, heard lines fall back, far lines recede. */
function MiniList({ line, fill, onJump }: { line: number; fill: number; onJump: (i: number) => void }) {
  const rows = useRef<(HTMLButtonElement | null)[]>([]);
  const [y, setY] = useState(0);
  useLayoutEffect(() => {
    const el = rows.current[line];
    if (el) setY(Math.max(0, el.offsetTop - 110));
  }, [line]);
  const heard = 'rgba(243,238,242,0.37)';
  return (
    <div style={{ height: '100%', overflow: 'hidden', WebkitMaskImage: 'linear-gradient(180deg, transparent, #000 16%, #000 78%, transparent)', maskImage: 'linear-gradient(180deg, transparent, #000 16%, #000 78%, transparent)' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 40, transform: `translateY(${-y}px)`, transition: 'transform 600ms cubic-bezier(0.19, 1, 0.22, 1)' }}>
        {lines.map((text, i) => (
          <button
            key={i}
            ref={(el) => {
              rows.current[i] = el;
            }}
            type="button"
            onClick={() => onJump(i)}
            className="ra-line"
            style={{
              padding: '3px 8px', borderRadius: 8, textAlign: 'left', fontFamily: BOOK, fontSize: 18, lineHeight: 1.38,
              color: i < line ? heard : ON.muted, opacity: i > line + 2 ? 0.6 : 1, transition: 'color 300ms ease, opacity 300ms ease',
            }}
          >
            <span>{i === line ? <Words text={text} fill={fill} dim="rgba(243,238,242,0.79)" lit={ON.on} /> : text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
