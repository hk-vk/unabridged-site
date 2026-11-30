import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { BOOKS, BOOK, UI, ON, Icon, Lights, Scaled, clock, cover, spokenAt, useOnScreen, useReducedMotion, usePlayClock, TRANSCRIPTS } from './kit';
import MiniPlayer from './MiniPlayer';
import { PlayIcon } from './kit';

const SPEEDS = [1, 1.2, 1.5, 2];
const book = BOOKS[0];
const lines = TRANSCRIPTS.en.lines;
const EASE = 'cubic-bezier(0.19, 1, 0.22, 1)';

// The window, laid out like crates/app/src/views/player.rs at a 1240 point wide window (not compact):
// cover 320, gap 64, a 944 column centred, a 52 header and a 112 dock.
const W = 1240, H = 780;
const COL = (W - 944) / 2;

/** Now Playing as the app draws it, working: play, speed, Read along, click a line to go to it. */
export default function NowPlaying() {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const m = matchMedia('(max-width: 639px)');
    const on = () => setPhone(m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  // A phone gets the mini player opened on read along, which is the app's own narrow layout.
  if (phone) {
    return (
      <div className="wall" style={{ backgroundImage: 'url(/wallpapers/sky.jpg)' }}>
        <div className="wall-in" style={{ padding: '28px 16px' }}>
          <MiniPlayer startOpen />
        </div>
      </div>
    );
  }
  return <Desktop />;
}

function Desktop() {
  const [ref, onScreen] = useOnScreen<HTMLDivElement>();
  const reduce = useReducedMotion();
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1.2);
  const [reading, setReading] = useState(false);
  const [touched, setTouched] = useState(false);
  const [t] = usePlayClock(onScreen && playing, 10);

  // The hero's mini player maximizes into this window and arrives on read along.
  useEffect(() => {
    const arrive = () => flushSync(() => {
      setTouched(true);
      setReading(true);
    });
    window.addEventListener('unabridged:read-along', arrive);
    return () => window.removeEventListener('unabridged:read-along', arrive);
  }, []);
  const [base, setBase] = useState({ line: 2, at: 0 });
  const spoken = spokenAt(lines, (t - base.at) * speed, base.line);

  // Read along opens by itself once, unless someone gets there first.
  useEffect(() => {
    if (touched || !onScreen || reduce) return;
    const id = setTimeout(() => setReading(true), 2800);
    return () => clearTimeout(id);
  }, [touched, onScreen, reduce]);

  const act = (fn: () => void) => () => {
    setTouched(true);
    fn();
  };
  const left = book.left - t * speed;
  const elapsed = 23 * 60 + 14 + t * speed;
  const fraction = elapsed / (elapsed + left);
  const p = book.p;
  const hour = 9, minute = 32 + Math.round(left / 60);

  const chip = (label: string | null, icon: string | null, state: 'on' | 'off' | 'selected', onClick: () => void) => (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={state === 'selected'}
      className="np-press"
      style={{
        height: 32, padding: label ? '0 12px' : '0 9px', borderRadius: 9, display: 'flex', alignItems: 'center', gap: 6,
        boxShadow: `inset 0 0 0 1px ${ON.track}`, background: state === 'selected' ? ON.track : 'transparent',
        color: state === 'off' ? ON.muted : ON.on, fontSize: 13, fontWeight: 500, transition: 'background-color 160ms ease, color 160ms ease',
      }}
    >
      {icon && <Icon name={icon} size={15} />}
      {label}
    </button>
  );

  return (
    <div ref={ref} className="wall" style={{ backgroundImage: 'url(/wallpapers/sky.jpg)' }}>
      <Scaled width={1400} height={900}>
        <MenuBar time={clock(left)} />
        <div className="rise" data-full-player style={{ position: 'absolute', left: 80, top: 66, width: W, height: H }}>
          <div
            style={{
              position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 14, color: ON.on, fontFamily: UI,
              background: `linear-gradient(180deg, ${p.field}, ${p.deep})`,
              boxShadow: '0 0 0 0.5px rgba(0,0,0,0.3), 0 12px 28px rgba(0,0,0,0.18), 0 40px 90px rgba(0,0,0,0.3)',
            }}
          >
            {/* Header: traffic lights, back to the library, the chapter picker centred, mini player on the right */}
            <Lights style={{ position: 'absolute', left: 20, top: 20 }} />
            <div style={{ position: 'absolute', left: 84, top: 0, height: 52, display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, color: ON.muted }}>
              <Icon name="arrow-left" size={14} />
              Library
            </div>
            <div style={{ position: 'absolute', left: 0, right: 0, top: 12, display: 'flex', justifyContent: 'center', gap: 6 }}>
              <div style={{ height: 28, padding: '0 10px', borderRadius: 7, background: ON.track, display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 500 }}>
                <Icon name="chapters" size={15} color={ON.muted} />
                {book.chapter}
                <span style={{ color: ON.muted }}>14 of 32</span>
              </div>
              <div style={{ width: 28, height: 28, borderRadius: 7, background: ON.track, display: 'grid', placeItems: 'center', opacity: reading ? 1 : 0, transition: 'opacity 200ms ease' }}>
                <Icon name="search" size={15} color={ON.muted} />
              </div>
            </div>
            <Icon name="pip" size={17} color={ON.muted} style={{ position: 'absolute', right: 26, top: 17 }} />

            {/* Closed: cover and the book's name side by side, centred */}
            <div className="swap" data-on={!reading} style={{ position: 'absolute', left: COL, top: 52, width: 944, height: 551, display: 'flex', alignItems: 'center', gap: 64 }}>
              <BookCover size={320} />
              <div style={{ width: 560 }}>
                <div style={{ fontFamily: BOOK, fontSize: 44, lineHeight: 1.05 }}>{book.title}</div>
                <Credits size={15} top={14} />
              </div>
            </div>

            {/* Read along: cover, title and credits on the left, the transcript filling the right */}
            <div className="swap" data-on={reading} style={{ position: 'absolute', left: COL, top: 80, width: 944, height: 523, display: 'flex', gap: 64 }}>
              <div style={{ width: 320, flex: 'none' }}>
                <BookCover size={320} />
                <div style={{ marginTop: 24, fontFamily: BOOK, fontSize: 24, lineHeight: 1.2 }}>{book.title}</div>
                <Credits size={14} top={6} />
              </div>
              <ReadAlongList line={spoken.line} onJump={(i) => act(() => setBase({ line: i, at: t }))()} />
            </div>

            {/* Progress: time in, when the chapter ends, time left in it */}
            <div style={{ position: 'absolute', left: COL, top: 628, width: 944 }}>
              <div style={{ position: 'relative', height: 4, borderRadius: 2, background: ON.track }}>
                <div style={{ position: 'absolute', inset: 0, width: `${fraction * 100}%`, borderRadius: 2, background: ON.on }} />
                <div style={{ position: 'absolute', left: `calc(${fraction * 100}% - 5px)`, top: -3, width: 10, height: 10, borderRadius: '50%', background: ON.on }} />
              </div>
              <div style={{ marginTop: 8, display: 'flex', gap: 14, fontSize: 12, color: ON.muted, fontVariantNumeric: 'tabular-nums' }}>
                <span>{clock(elapsed)}</span>
                <span style={{ flex: 1, textAlign: 'center' }}>
                  Chapter ends at {hour}:{String(minute % 60).padStart(2, '0')} PM · about 6 hours left in the book
                </span>
                <span>-{clock(left)}</span>
              </div>
            </div>

            {/* Dock: speed, sleep and read along; the transport; bookmark and volume */}
            <div style={{ position: 'absolute', left: COL, top: H - 112, width: 944, height: 112, display: 'flex', alignItems: 'center' }}>
              <div style={{ flex: 1, display: 'flex', gap: 10 }}>
                {chip(`${speed}×`, null, 'on', act(() => setSpeed((s) => SPEEDS[(SPEEDS.indexOf(s) + 1) % SPEEDS.length])))}
                {chip('Sleep', 'moon', 'off', () => {})}
                {chip('Read along', 'subtitle', reading ? 'selected' : 'off', act(() => setReading((v) => !v)))}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
                <button type="button" aria-label="Back 30 seconds" className="np-press" onClick={act(() => setBase((b) => ({ line: Math.max(0, spoken.line - 1), at: t })))}>
                  <Icon name="go-backward-30" size={32} />
                </button>
                <button
                  type="button"
                  onClick={act(() => setPlaying((v) => !v))}
                  aria-label={playing ? 'Pause' : 'Play'}
                  className="np-press"
                  style={{ width: 72, height: 72, borderRadius: '50%', display: 'grid', placeItems: 'center', background: `linear-gradient(180deg, #FFFFFF, ${p.button})`, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.6), 0 2px 4px rgba(0,0,0,0.2), 0 8px 18px rgba(0,0,0,0.28)' }}
                >
                  <PlayIcon playing={playing} size={26} color={p.deep} />
                </button>
                <button type="button" aria-label="Forward 30 seconds" className="np-press" onClick={act(() => setBase({ line: (spoken.line + 1) % lines.length, at: t }))}>
                  <Icon name="go-forward-30" size={32} />
                </button>
              </div>
              <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 18 }}>
                <div style={{ height: 32, borderRadius: 9, boxShadow: `inset 0 0 0 1px ${ON.track}`, display: 'flex', alignItems: 'center', fontFamily: BOOK, opacity: reading ? 1 : 0, transition: 'opacity 200ms ease' }}>
                  <span style={{ width: 30, textAlign: 'center', fontSize: 12 }}>A</span>
                  <span style={{ width: 1, height: '100%', background: ON.track }} />
                  <span style={{ width: 30, textAlign: 'center', fontSize: 16 }}>A</span>
                </div>
                <Icon name="bookmark-add" size={18} color={ON.muted} />
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Icon name="volume-low" size={18} color={ON.muted} />
                  <div style={{ width: 96, height: 4, borderRadius: 2, background: ON.track }}>
                    <div style={{ width: 66, height: 4, borderRadius: 2, background: ON.on }} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Scaled>
    </div>
  );
}

const BookCover = ({ size }: { size: number }) => (
  <img
    src={cover(book.id)}
    alt=""
    style={{ width: size, height: size, flex: 'none', borderRadius: 8, display: 'block', boxShadow: '0 0 0 0.5px rgba(255,255,255,0.1), 0 2px 4px rgba(0,0,0,0.22), 0 24px 48px rgba(0,0,0,0.34)' }}
  />
);

const Credits = ({ size, top }: { size: number; top: number }) => (
  <div style={{ marginTop: top, display: 'flex', flexWrap: 'wrap', columnGap: 18, rowGap: 4, fontSize: size }}>
    <span><span style={{ color: ON.muted }}>By</span> {book.author}</span>
    <span><span style={{ color: ON.muted }}>Read by</span> {book.narrator}</span>
  </div>
);

/** The transcript in Now Playing: whole lines, the spoken one bright, the list gliding to keep it in view
 * and fading toward the progress row below it. */
function ReadAlongList({ line, onJump }: { line: number; onJump: (i: number) => void }) {
  const rows = useRef<(HTMLButtonElement | null)[]>([]);
  const [y, setY] = useState(0);
  useLayoutEffect(() => {
    const el = rows.current[line];
    if (el) setY(Math.max(0, el.offsetTop - 96));
  }, [line]);
  return (
    <div style={{ flex: 1, minWidth: 0, marginLeft: -8, overflow: 'hidden', WebkitMaskImage: 'linear-gradient(180deg, transparent, #000 10%, #000 72%, transparent)', maskImage: 'linear-gradient(180deg, transparent, #000 10%, #000 72%, transparent)' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, transform: `translateY(${-y}px)`, transition: `transform 600ms ${EASE}` }}>
        {lines.map((text, i) => (
          <button
            key={i}
            ref={(el) => {
              rows.current[i] = el;
            }}
            type="button"
            onClick={() => onJump(i)}
            className="ra-line"
            style={{ padding: '4px 8px', borderRadius: 8, textAlign: 'left', fontFamily: BOOK, fontSize: 19, lineHeight: 1.4, color: i === line ? ON.on : ON.muted, transition: 'color 300ms ease, background-color 120ms ease' }}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

function MenuBar({ time }: { time: string }) {
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 30, display: 'flex', alignItems: 'center', gap: 22, padding: '0 18px', fontFamily: UI, fontSize: 14, color: '#1d1a22', background: 'rgba(255,255,255,0.4)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' }}>
      <b style={{ fontWeight: 600 }}>Unabridged</b>
      <span>File</span>
      <span>Edit</span>
      <span>View</span>
      <span>Window</span>
      <span style={{ flex: 1 }} />
      <span style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '2px 8px', borderRadius: 6, background: 'rgba(36,30,43,0.08)' }}>
        <Icon name="headphones" size={15} />
        <span style={{ fontFamily: '"Geist Pixel", monospace', fontSize: 15, fontVariantNumeric: 'tabular-nums' }}>{time}</span>
      </span>
      <Icon name="wifi" size={16} />
      <Icon name="battery" size={18} />
      <span>Tue 9:32 PM</span>
    </div>
  );
}
