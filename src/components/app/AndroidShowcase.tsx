// Android Showcase: two whole, uncropped Android phones side by side on dawn.jpg —
// Android Home (left) and Android Full Player / Read Along (right), live-synced together
// using the square Standard Ebooks classic paintings from public/covers/square/.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import {
  BOOK,
  ON,
  Icon,
  PlayIcon,
  Scaled,
  asset,
  clock,
  spokenAt,
  useOnScreen,
  usePlayClock,
} from './kit';
import AndroidFrame from './AndroidFrame';

interface ClassicBook {
  id: string;
  title: string;
  author: string;
  chapter: string;
  pct: number;
  left: number;
  elapsed: number;
  bookLeft: string;
  field: string;
  deep: string;
  glow: string;
  panel: string;
  cardLight: string;
  cardDeepLight: string;
  cardInk: string;
  cardButton: string;
  washLight: string;
}

const DECK: ClassicBook[] = [
  {
    id: 'treasure-island',
    title: 'Treasure Island',
    author: 'Robert Louis Stevenson',
    chapter: 'At the Admiral Benbow',
    pct: 14,
    left: 619,
    elapsed: 425,
    bookLeft: '6 hr 48 min left',
    field: '#1F2F49',
    deep: '#121C2E',
    glow: '#A8C8F5',
    panel: '#293B59',
    cardLight: '#DCE5F4',
    cardDeepLight: '#C9D7ED',
    cardInk: '#1A273D',
    cardButton: '#2A4A7A',
    washLight: '#E7EEF8',
  },
  {
    id: 'the-secret-garden',
    title: 'The Secret Garden',
    author: 'Frances Hodgson Burnett',
    chapter: 'The Key of the Garden',
    pct: 27,
    left: 539,
    elapsed: 373,
    bookLeft: '6 hr 12 min left',
    field: '#293B2C',
    deep: '#172319',
    glow: '#B8DFA6',
    panel: '#334836',
    cardLight: '#DFECD9',
    cardDeepLight: '#CBE0C2',
    cardInk: '#1E2D20',
    cardButton: '#396138',
    washLight: '#EAF2E6',
  },
  {
    id: 'wuthering-heights',
    title: 'Wuthering Heights',
    author: 'Emily Brontë',
    chapter: 'Chapter 16',
    pct: 48,
    left: 774,
    elapsed: 536,
    bookLeft: '7 hr 5 min left',
    field: '#25382F',
    deep: '#14211B',
    glow: '#AAD8C2',
    panel: '#2F463B',
    cardLight: '#D9EAE2',
    cardDeepLight: '#C5DDD1',
    cardInk: '#182921',
    cardButton: '#2E5C48',
    washLight: '#E5F1EB',
  },
];

const RECENT = [
  { id: 'pride-and-prejudice', title: 'Pride and Prejudice', author: 'Jane Austen' },
  { id: 'the-wind-in-the-willows', title: 'The Wind in the Willows', author: 'Kenneth Grahame' },
  { id: 'jane-eyre', title: 'Jane Eyre', author: 'Charlotte Brontë' },
];

const LINES: Record<string, string[]> = {
  'treasure-island': [
    'and repeat his orders to look out for',
    '“the seafaring man with one leg.”',
    'How that personage haunted my dreams,',
    'I need scarcely tell you.',
    'On stormy nights, when the wind shook',
    'the four corners of the house,',
    'and the surf roared along the cove',
    'and up the cliffs,',
    'I would see him in a thousand forms,',
    'and with a thousand diabolical expressions.',
  ],
  'the-secret-garden': [
    'She walked under one of the fairy-like grey arches',
    'between the trees and looked up at the sprays',
    'and tendrils which formed them.',
    'She wondered if they were all quite dead.',
    'Then she noticed a robin perched on a swaying branch',
    'singing a tiny winter song into the stillness.',
    'Beneath the ivy, an old iron key lay half buried',
    'in the newly turned earth beside the wall.',
  ],
  'wuthering-heights': [
    'The moor lay wide and quiet under the pale sky,',
    'and the wind moved softly through the heather.',
    'Far across the valley, a single window glowed',
    'through the gathering mist of the evening.',
    'She stood beside the stone gate listening,',
    'as the bells of Gimmerton drifted up the ridge.',
    'Nothing stirred along the narrow track,',
    'save the dry grass bending against the wall.',
  ],
};

const PAGE = {
  light: {
    page: '#FFFFFF',
    ink: '#241E2B',
    soft: '#665F70',
    accent: '#9E2A14',
    accentPill: 'rgba(158, 42, 20, 0.13)',
    glass: 'rgba(250, 250, 250, 0.78)',
  },
  dark: {
    page: '#1B1A1F',
    ink: '#ECEBF0',
    soft: '#A9A7B3',
    accent: '#FF8A6B',
    accentPill: 'rgba(255, 138, 107, 0.17)',
    glass: 'rgba(52, 50, 60, 0.70)',
  },
};

const SPEEDS = [1, 1.2, 1.5, 2];
const EASE = 'cubic-bezier(0.19, 1, 0.22, 1)';
const SHEET = 'cubic-bezier(0.32, 0.72, 0, 1)';
const coverUrl = (id: string) => asset(`covers/square/${id}.jpg`);

function glassRim(dark: boolean, radius: number): CSSProperties {
  const a = dark ? 0.44 : 0.9;
  return {
    position: 'absolute',
    inset: 0,
    borderRadius: radius,
    padding: 0.75,
    background: `linear-gradient(135deg, rgba(255,255,255,${a}), rgba(255,255,255,${a * 0.14}) 38%, rgba(255,255,255,${a * 0.14}) 62%, rgba(255,255,255,${a}))`,
    WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
    WebkitMaskComposite: 'xor',
    mask: 'linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)',
    pointerEvents: 'none',
  };
}

function useSiteDark() {
  const [dark, setDark] = useState(false);
  useLayoutEffect(() => {
    const root = document.documentElement;
    const sync = () => setDark(root.dataset.theme === 'dark');
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    return () => mo.disconnect();
  }, []);
  return dark;
}

export default function AndroidShowcase() {
  const [phone, setPhone] = useState(false);
  const [mobileTab, setMobileTab] = useState<'home' | 'player'>('home');
  const [ref, onScreen] = useOnScreen<HTMLDivElement>();
  const dark = useSiteDark();

  const [bookIdx, setBookIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1.2);
  const [reading, setReading] = useState(false);
  const [t] = usePlayClock(onScreen && playing, 12);
  const [base, setBase] = useState({ line: 2, at: 0 });

  useEffect(() => {
    const m = matchMedia('(max-width: 639px)');
    const on = () => setPhone(m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);

  const book = DECK[bookIdx];
  const lines = LINES[book.id] ?? LINES['treasure-island'];
  const spoken = spokenAt(lines, (t - base.at) * speed, base.line);
  const left = Math.max(12, book.left - t * speed);
  const elapsed = book.elapsed + t * speed;
  const fraction = Math.min(0.96, elapsed / (elapsed + left));

  const pickBook = (idx: number) => {
    setBookIdx(idx);
    setBase({ line: 2, at: t });
  };

  if (phone) {
    return (
      <div ref={ref} className="wall" style={{ backgroundImage: `url(${asset('wallpapers/dawn.jpg')})` }}>
        <div className="wall-in rise" style={{ padding: '22px 16px 26px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          <div className="android-mobile-switch" role="tablist" aria-label="Android screen">
            <button type="button" role="tab" aria-selected={mobileTab === 'home'} onClick={() => setMobileTab('home')}>Home</button>
            <button type="button" role="tab" aria-selected={mobileTab === 'player'} onClick={() => setMobileTab('player')}>Player</button>
          </div>
          <div style={{ width: '100%', maxWidth: 320 }}>
            <Scaled width={356} height={760}>
              {mobileTab === 'home' ? (
                <HomePhone
                  dark={dark}
                  book={book}
                  bookIdx={bookIdx}
                  playing={playing}
                  t={t}
                  onPickBook={pickBook}
                  onTogglePlay={() => setPlaying((v) => !v)}
                  onOpenPlayer={() => setMobileTab('player')}
                />
              ) : (
                <PlayerPhone
                  book={book}
                  lines={lines}
                  spokenLine={spoken.line}
                  playing={playing}
                  speed={speed}
                  reading={reading}
                  elapsed={elapsed}
                  left={left}
                  fraction={fraction}
                  onTogglePlay={() => setPlaying((v) => !v)}
                  onToggleReading={() => setReading((v) => !v)}
                  onCycleSpeed={() => setSpeed((s) => SPEEDS[(SPEEDS.indexOf(s) + 1) % SPEEDS.length])}
                  onJumpLine={(i) => setBase({ line: i, at: t })}
                  onSkipBack={() => setBase({ line: Math.max(0, spoken.line - 1), at: t })}
                  onSkipFwd={() => setBase({ line: (spoken.line + 1) % lines.length, at: t })}
                  onClose={() => setMobileTab('home')}
                />
              )}
            </Scaled>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div ref={ref} className="wall" style={{ backgroundImage: `url(${asset('wallpapers/dawn.jpg')})` }}>
      <Scaled width={1400} height={880}>
        {/* Two whole, uncropped Android phones centered cleanly side by side */}
        <div className="rise" style={{ position: 'absolute', left: 288, top: 60, width: 356, height: 760 }}>
          <HomePhone
            dark={dark}
            book={book}
            bookIdx={bookIdx}
            playing={playing}
            t={t}
            onPickBook={pickBook}
            onTogglePlay={() => setPlaying((v) => !v)}
            onOpenPlayer={() => setReading(false)}
          />
        </div>
        <div className="rise" style={{ position: 'absolute', left: 756, top: 60, width: 356, height: 760 }}>
          <PlayerPhone
            book={book}
            lines={lines}
            spokenLine={spoken.line}
            playing={playing}
            speed={speed}
            reading={reading}
            elapsed={elapsed}
            left={left}
            fraction={fraction}
            onTogglePlay={() => setPlaying((v) => !v)}
            onToggleReading={() => setReading((v) => !v)}
            onCycleSpeed={() => setSpeed((s) => SPEEDS[(SPEEDS.indexOf(s) + 1) % SPEEDS.length])}
            onJumpLine={(i) => setBase({ line: i, at: t })}
            onSkipBack={() => setBase({ line: Math.max(0, spoken.line - 1), at: t })}
            onSkipFwd={() => setBase({ line: (spoken.line + 1) % lines.length, at: t })}
          />
        </div>
      </Scaled>
    </div>
  );
}

function HomePhone({
  dark,
  book,
  bookIdx,
  playing,
  t,
  onPickBook,
  onTogglePlay,
  onOpenPlayer,
}: {
  dark: boolean;
  book: ClassicBook;
  bookIdx: number;
  playing: boolean;
  t: number;
  onPickBook: (idx: number) => void;
  onTogglePlay: () => void;
  onOpenPlayer: () => void;
}) {
  const page = dark ? PAGE.dark : PAGE.light;

  return (
    <AndroidFrame width={356} height={760} lightStatus={dark} showHomeIndicator={true}>
      <div style={{ position: 'absolute', inset: 0, background: page.page, color: page.ink, transition: 'background-color 260ms ease, color 260ms ease' }}>
        {/* Ambience.kt cover-tinted wash behind top of Home */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            height: 290,
            background: dark
              ? `linear-gradient(180deg, ${book.field}BB 0%, ${book.field}50 42%, transparent 100%)`
              : `linear-gradient(180deg, ${book.washLight} 0%, ${book.washLight}CC 36%, transparent 100%)`,
            transition: 'background 480ms ease',
            pointerEvents: 'none',
          }}
        />

        {/* Header: Home + glass account button */}
        <div style={{ position: 'relative', padding: '44px 16px 10px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 27, fontWeight: 600, letterSpacing: '-0.025em', lineHeight: 1.1 }}>Home</div>
          <div style={{ position: 'relative', width: 40, height: 40, borderRadius: '50%', display: 'grid', placeItems: 'center', background: page.glass, backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', boxShadow: dark ? '0 8px 20px rgba(0,0,0,0.36)' : '0 6px 18px rgba(36,30,43,0.12)' }}>
            <span style={glassRim(dark, 20)} />
            <Icon name="user-circle" size={19} color={page.ink} />
          </div>
        </div>

        {/* Continue listening */}
        <div style={{ position: 'relative', padding: '2px 20px 10px', fontSize: 15, fontWeight: 600 }}>Continue listening</div>

        {/* Horizontal BookCard deck (BookCard.kt) */}
        <div style={{ position: 'relative', height: 322, overflow: 'hidden' }}>
          <div style={{ display: 'flex', gap: 12, paddingLeft: 20, transform: `translateX(${-bookIdx * 270}px)`, transition: 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
            {DECK.map((item, idx) => {
              const isFront = idx === bookIdx;
              const bg = dark
                ? `linear-gradient(180deg, ${item.field} 40%, ${item.deep} 100%)`
                : `linear-gradient(180deg, ${item.cardLight} 40%, ${item.cardDeepLight} 100%)`;
              const textInk = dark ? '#F3EEF2' : item.cardInk;
              const subInk = dark ? 'rgba(243,238,242,0.82)' : `${item.cardInk}C8`;
              const btnBg = dark ? item.glow : item.cardButton;
              const btnIcon = dark ? item.deep : '#FFFFFF';
              const trackBg = dark ? 'rgba(255,255,255,0.24)' : 'rgba(36,30,43,0.14)';

              return (
                <div
                  key={item.id}
                  onClick={() => (isFront ? onOpenPlayer() : onPickBook(idx))}
                  style={{
                    position: 'relative',
                    width: 258,
                    height: 312,
                    flex: 'none',
                    borderRadius: 30,
                    overflow: 'hidden',
                    background: bg,
                    cursor: 'pointer',
                    transform: isFront ? 'scale(1)' : 'scale(0.95)',
                    opacity: isFront ? 1 : 0.9,
                    transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease',
                    boxShadow: dark
                      ? 'inset 0 0 0 1px rgba(255,255,255,0.13), 0 14px 28px rgba(10,8,16,0.44)'
                      : 'inset 0 0 0 1px rgba(0,0,0,0.06), 0 12px 26px rgba(20,12,32,0.14)',
                  }}
                >
                  <img src={coverUrl(item.id)} alt="" style={{ position: 'absolute', left: -6, top: 0, width: 270, height: 248, objectFit: 'cover' }} />
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: dark
                        ? `linear-gradient(180deg, transparent 36%, ${item.field}DD 66%, ${item.deep} 100%)`
                        : `linear-gradient(180deg, transparent 36%, ${item.cardLight}F2 66%, ${item.cardDeepLight} 100%)`,
                    }}
                  />
                  <div style={{ position: 'absolute', left: 18, right: 18, bottom: 18 }}>
                    <div style={{ paddingRight: 60 }}>
                      <div style={{ fontFamily: BOOK, fontSize: 19, lineHeight: 1.15, color: textInk, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.title}</div>
                      <div style={{ marginTop: 4, fontSize: 12.5, color: subInk, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.author}</div>
                    </div>
                    <div style={{ marginTop: 12, height: 4, borderRadius: 99, background: trackBg, overflow: 'hidden' }}>
                      <div style={{ width: `${item.pct}%`, height: '100%', borderRadius: 99, background: btnBg }} />
                    </div>
                    <div style={{ marginTop: 7, fontSize: 11.5, fontWeight: 500, color: subInk, fontVariantNumeric: 'tabular-nums' }}>{item.bookLeft}</div>
                  </div>
                  <button
                    type="button"
                    aria-label={isFront && playing ? `Pause ${item.title}` : `Play ${item.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isFront) onPickBook(idx);
                      else onTogglePlay();
                    }}
                    className="np-press"
                    style={{ position: 'absolute', right: 18, bottom: 58, width: 52, height: 52, borderRadius: '50%', display: 'grid', placeItems: 'center', background: btnBg, boxShadow: '0 4px 14px rgba(0,0,0,0.22)' }}
                  >
                    <PlayIcon playing={isFront && playing} size={20} color={btnIcon} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Added recently */}
        <div style={{ padding: '14px 20px 10px', fontSize: 15, fontWeight: 600 }}>Added recently</div>
        <div style={{ display: 'flex', gap: 11, padding: '0 20px' }}>
          {RECENT.map((b) => (
            <div key={b.id} style={{ width: 98, flex: 'none' }}>
              <img src={coverUrl(b.id)} alt="" style={{ width: 98, height: 98, borderRadius: 14, objectFit: 'cover', display: 'block', boxShadow: dark ? '0 0 0 1px rgba(255,255,255,0.08)' : '0 0 0 1px rgba(0,0,0,0.07)' }} />
              <div style={{ marginTop: 6, fontSize: 12, fontWeight: 500, color: page.ink, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{b.title}</div>
              <div style={{ fontSize: 11, color: page.soft, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{b.author}</div>
            </div>
          ))}
        </div>

        {/* Bottom fade scrim */}
        <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 186, background: `linear-gradient(180deg, transparent 0%, ${page.page}BC 46%, ${page.page} 86%)`, pointerEvents: 'none', zIndex: 7 }} />

        {/* Floating liquid-glass Docked Mini Player */}
        <div
          role="button"
          tabIndex={0}
          aria-label="Open player"
          onClick={onOpenPlayer}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onOpenPlayer()}
          style={{
            position: 'absolute',
            left: 14,
            right: 14,
            bottom: 92,
            height: 54,
            borderRadius: 999,
            padding: '0 10px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            cursor: 'pointer',
            background: dark ? `${book.field}DF` : `${book.cardLight}EB`,
            color: dark ? '#F3EEF2' : book.cardInk,
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            boxShadow: dark ? '0 10px 26px rgba(0,0,0,0.44)' : '0 8px 22px rgba(20,12,32,0.14)',
            transition: 'background-color 360ms ease, color 360ms ease',
            zIndex: 10,
          }}
        >
          <span style={glassRim(dark, 999)} />
          <img src={coverUrl(book.id)} alt="" style={{ width: 36, height: 36, borderRadius: 10, objectFit: 'cover', flex: 'none' }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: BOOK, fontSize: 13.5, lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{book.title}</div>
            <div style={{ fontSize: 11, opacity: 0.76, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{book.chapter}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 2.5, height: 16 }} aria-hidden="true">
            {[0, 1, 2, 3].map((bar) => {
              const h = playing ? 4.5 + Math.abs(Math.sin(t * 4.2 + bar * 1.4)) * 10 : 4;
              return <span key={bar} style={{ width: 2.5, height: h, borderRadius: 99, background: dark ? book.glow : book.cardButton, transition: 'height 120ms ease' }} />;
            })}
          </div>
          <button type="button" aria-label={playing ? 'Pause' : 'Play'} onClick={(e) => { e.stopPropagation(); onTogglePlay(); }} className="np-press" style={{ width: 32, height: 32, display: 'grid', placeItems: 'center', color: 'currentColor' }}>
            <PlayIcon playing={playing} size={17} color="currentColor" />
          </button>
        </div>

        {/* Floating liquid-glass Bottom Dock */}
        <div style={{ position: 'absolute', left: 14, right: 14, bottom: 26, height: 54, display: 'flex', alignItems: 'center', gap: 10, zIndex: 10 }}>
          <div style={{ position: 'relative', flex: 1, height: 54, padding: 4, borderRadius: 999, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', background: page.glass, backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', boxShadow: dark ? '0 10px 26px rgba(0,0,0,0.4)' : '0 8px 24px rgba(36,30,43,0.14)' }}>
            <span style={glassRim(dark, 999)} />
            {(
              [
                { label: 'Home', icon: 'layers', selected: true },
                { label: 'Library', icon: 'library', selected: false },
                { label: 'Explore', icon: 'compass', selected: false },
              ] as const
            ).map((item) => (
              <div key={item.label} style={{ height: '100%', borderRadius: 999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, background: item.selected ? page.accentPill : 'transparent', color: item.selected ? page.accent : page.ink }}>
                <Icon name={item.icon} size={17} />
                <span style={{ fontSize: 10, fontWeight: item.selected ? 600 : 500, lineHeight: 1 }}>{item.label}</span>
              </div>
            ))}
          </div>
          <div style={{ position: 'relative', width: 54, height: 54, borderRadius: '50%', display: 'grid', placeItems: 'center', background: page.glass, backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', boxShadow: dark ? '0 10px 26px rgba(0,0,0,0.4)' : '0 8px 24px rgba(36,30,43,0.14)', color: page.ink }}>
            <span style={glassRim(dark, 999)} />
            <Icon name="search" size={19} />
          </div>
        </div>
      </div>
    </AndroidFrame>
  );
}

function PlayerPhone({
  book,
  lines,
  spokenLine,
  playing,
  speed,
  reading,
  elapsed,
  left,
  fraction,
  onTogglePlay,
  onToggleReading,
  onCycleSpeed,
  onJumpLine,
  onSkipBack,
  onSkipFwd,
  onClose,
}: {
  book: ClassicBook;
  lines: string[];
  spokenLine: number;
  playing: boolean;
  speed: number;
  reading: boolean;
  elapsed: number;
  left: number;
  fraction: number;
  onTogglePlay: () => void;
  onToggleReading: () => void;
  onCycleSpeed: () => void;
  onJumpLine: (i: number) => void;
  onSkipBack: () => void;
  onSkipFwd: () => void;
  onClose?: () => void;
}) {
  const rows = useRef<(HTMLButtonElement | null)[]>([]);
  const [y, setY] = useState(0);
  useLayoutEffect(() => {
    const el = rows.current[spokenLine];
    if (el) setY(Math.max(0, el.offsetTop - 92));
  }, [spokenLine, book.id]);

  return (
    <AndroidFrame width={356} height={760} lightStatus={true} showHomeIndicator={true}>
      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${book.field} 0%, ${book.deep} 100%)`, color: ON.on, transition: 'background 500ms ease' }}>
        <div
          style={{
            position: 'absolute',
            left: reading ? 18 : 0,
            top: reading ? 44 : 38,
            width: reading ? 46 : 338,
            height: reading ? 46 : 326,
            borderRadius: reading ? 10 : 0,
            overflow: 'hidden',
            boxShadow: reading ? '0 4px 12px rgba(0,0,0,0.32)' : 'none',
            transition: `all 460ms ${SHEET}`,
            zIndex: 2,
          }}
        >
          <img key={book.id} src={coverUrl(book.id)} alt="" className="fade-in" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          <div style={{ position: 'absolute', inset: 0, opacity: reading ? 0 : 1, transition: 'opacity 260ms ease', background: `linear-gradient(180deg, rgba(0,0,0,0.42) 0%, transparent 26%, transparent 62%, ${book.field} 100%)` }} />
        </div>

        {/* Top icons */}
        <div style={{ position: 'absolute', left: 12, right: 12, top: 40, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'space-between', zIndex: 8 }}>
          <button type="button" aria-label="Close player" onClick={onClose} className="np-press" style={{ width: 36, height: 36, display: 'grid', placeItems: 'center', opacity: reading ? 0 : 1, pointerEvents: reading || !onClose ? 'none' : 'auto' }}>
            <Icon name="chevron-down" size={20} color="#fff" />
          </button>
          {reading ? (
            <button type="button" aria-label="Close read along" onClick={onToggleReading} className="np-press" style={{ width: 36, height: 36, display: 'grid', placeItems: 'center' }}>
              <Icon name="chevron-down" size={20} color={ON.on} />
            </button>
          ) : (
            <span style={{ width: 36, height: 36, display: 'grid', placeItems: 'center' }}><Icon name="more" size={19} color="#fff" /></span>
          )}
        </div>

        {/* Title & Author */}
        <div style={{ position: 'absolute', left: reading ? 74 : 22, right: reading ? 54 : 22, top: reading ? 47 : 342, zIndex: 5, transition: `all 460ms ${SHEET}` }}>
          <div style={{ fontFamily: BOOK, fontSize: reading ? 16 : 25, lineHeight: 1.18, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{book.title}</div>
          <div style={{ marginTop: reading ? 2 : 6, fontSize: reading ? 12.5 : 14, color: 'rgba(243,238,242,0.8)' }}>By {book.author}</div>
        </div>

        {/* Read Along rounded sheet */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 106,
            bottom: 156,
            borderRadius: '24px 24px 0 0',
            background: book.panel,
            transform: reading ? 'translateY(0)' : 'translateY(115%)',
            opacity: reading ? 1 : 0,
            transition: `transform 460ms ${SHEET}, opacity 280ms ease`,
            overflow: 'hidden',
            zIndex: 4,
            pointerEvents: reading ? 'auto' : 'none',
          }}
        >
          <div style={{ position: 'absolute', inset: '14px 14px 16px', overflow: 'hidden', WebkitMaskImage: 'linear-gradient(180deg, transparent, #000 14%, #000 76%, transparent)', maskImage: 'linear-gradient(180deg, transparent, #000 14%, #000 76%, transparent)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 24, transform: `translateY(${-y}px)`, transition: `transform 580ms ${EASE}` }}>
              {lines.map((text, i) => (
                <button key={i} ref={(el) => { rows.current[i] = el; }} type="button" onClick={() => onJumpLine(i)} className="ra-line" style={{ padding: '4px 8px', borderRadius: 8, textAlign: 'left', fontFamily: BOOK, fontSize: 16.5, lineHeight: 1.42, color: i === spokenLine ? '#FFFFFF' : i < spokenLine ? 'rgba(243,238,242,0.40)' : 'rgba(243,238,242,0.68)' }}>
                  {text}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Scrubber */}
        <div style={{ position: 'absolute', left: 22, right: 22, bottom: reading ? 104 : 220, zIndex: 6, transition: `bottom 460ms ${SHEET}` }}>
          <div style={{ position: 'relative', height: 4, borderRadius: 99, background: 'rgba(255,255,255,0.22)' }}>
            <div style={{ position: 'absolute', inset: 0, width: `${fraction * 100}%`, borderRadius: 99, background: book.glow }} />
            <div style={{ position: 'absolute', left: `calc(${fraction * 100}% - 5px)`, top: -3, width: 10, height: 10, borderRadius: '50%', background: '#fff' }} />
          </div>
          <div style={{ marginTop: 7, display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'rgba(243,238,242,0.72)', fontVariantNumeric: 'tabular-nums' }}>
            <span>{clock(elapsed)}</span>
            <span>{book.chapter}</span>
            <span>-{clock(left)}</span>
          </div>
        </div>

        {/* 5-button Android Transport */}
        <div style={{ position: 'absolute', left: 16, right: 16, bottom: reading ? 32 : 118, display: 'flex', alignItems: 'center', justifyContent: 'space-between', transform: reading ? 'scale(0.88)' : 'scale(1)', zIndex: 6, transition: `bottom 460ms ${SHEET}, transform 460ms ${SHEET}` }}>
          <span style={{ width: 38, height: 38, display: 'grid', placeItems: 'center', color: 'rgba(243,238,242,0.72)' }}><Icon name="previous" size={18} /></span>
          <button type="button" aria-label="Back 30 seconds" className="np-press" onClick={onSkipBack} style={{ width: 44, height: 44, display: 'grid', placeItems: 'center' }}><Icon name="go-backward-30" size={26} /></button>
          <button type="button" aria-label={playing ? 'Pause' : 'Play'} onClick={onTogglePlay} className="np-press" style={{ width: 68, height: 68, borderRadius: '50%', display: 'grid', placeItems: 'center', background: book.glow, boxShadow: '0 4px 16px rgba(0,0,0,0.28)' }}>
            <PlayIcon playing={playing} size={26} color={book.deep} />
          </button>
          <button type="button" aria-label="Forward 30 seconds" className="np-press" onClick={onSkipFwd} style={{ width: 44, height: 44, display: 'grid', placeItems: 'center' }}><Icon name="go-forward-30" size={26} /></button>
          <span style={{ width: 38, height: 38, display: 'grid', placeItems: 'center', color: 'rgba(243,238,242,0.72)' }}><Icon name="next" size={18} /></span>
        </div>

        {/* Bottom 4 tools */}
        <div style={{ position: 'absolute', left: 18, right: 18, bottom: 46, height: 44, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', alignItems: 'center', opacity: reading ? 0 : 1, pointerEvents: reading ? 'none' : 'auto', transition: 'opacity 200ms ease', zIndex: 6 }}>
          <button type="button" onClick={onCycleSpeed} className="np-press" style={{ height: 40, display: 'grid', placeItems: 'center', fontSize: 14, fontWeight: 600, color: 'rgba(243,238,242,0.88)' }}>{speed}×</button>
          <span style={{ height: 40, display: 'grid', placeItems: 'center', color: 'rgba(243,238,242,0.82)' }}><Icon name="moon" size={20} /></span>
          <span style={{ height: 40, display: 'grid', placeItems: 'center', color: 'rgba(243,238,242,0.82)' }}><Icon name="chapters" size={20} /></span>
          <button type="button" aria-label="Read along" onClick={onToggleReading} className="np-press" style={{ height: 40, display: 'grid', placeItems: 'center', color: '#FFFFFF' }}><Icon name="subtitle" size={21} /></button>
        </div>
      </div>
    </AndroidFrame>
  );
}
