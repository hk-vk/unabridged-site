// Shared pieces for the code-drawn app: the app's own tokens (docs/design-spec.md in the app repo), sample books,
// icons, a scaler that draws a fixed canvas at any width, and a clock that only runs while it is on screen.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const asset = (path: string) => `${BASE}${path}`;

export const UI = '"Allo", ui-sans-serif, system-ui, sans-serif';
export const BOOK = '"Literata", Georgia, serif';
export const PIXEL = '"Geist Pixel", ui-monospace, Menlo, monospace';

export const APP = {
  ink: '#241E2B',
  muted: '#6B6475',
  hair: 'rgba(36,30,43,0.10)',
  fill: 'rgba(36,30,43,0.06)',
  accent: '#D63F25',
  accentTop: '#EC5A3C',
  accentDeep: '#9E2A14',
  tint: '#FCEBE6',
};

/** A cover's player colours: the field, its deeper bottom, and the light play button's bottom. */
export type Pal = { field: string; deep: string; button: string };
const pal = (field: string, deep: string, button = '#DCD5E3'): Pal => ({ field, deep, button });

export type Book = { id: string; title: string; author: string; narrator: string; chapter: string; p: Pal; left: number; elapsed: number };
export const BOOKS: Book[] = [
  { id: 'long-winter-light', title: 'Long Winter Light', author: 'Mara Ellison', narrator: 'Tom Avery', chapter: 'Snowline', p: pal('#232A44', '#161B2E'), left: 537, elapsed: 1394 },
  { id: 'lakes-of-august', title: 'The Lakes of August', author: 'Elin Marsh', narrator: 'Ada Price', chapter: 'Boathouse', p: pal('#443027', '#271B16', '#E3DCD9'), left: 1204, elapsed: 812 },
  { id: 'weight-of-rivers', title: 'नदियों का बोझ', author: 'Anjali Verma', narrator: 'Rohan Mehta', chapter: 'Monsoon', p: pal('#3B2817', '#231609', '#E3D6CB'), left: 750, elapsed: 2462 },
  { id: 'lantern-keepers', title: 'The Lantern Keepers', author: 'Nora Quill', narrator: 'Sam Okafor', chapter: 'The Headland', p: pal('#2B403E', '#182523', '#D9E3E2'), left: 1840, elapsed: 305 },
  { id: 'small-hours', title: 'Small Hours', author: 'Ivo Brandt', narrator: 'Lena Fox', chapter: 'Night Bus', p: pal('#4A2A2C', '#2A1719', '#E6D6D8'), left: 962, elapsed: 3021 },
  { id: 'quiet-engine', title: 'The Quiet Engine', author: 'Sefa Lind', narrator: 'Max Hale', chapter: 'Pistons', p: pal('#2B3640', '#181F25', '#D9DEE3'), left: 2210, elapsed: 140 },
];
export const cover = (id: string) => asset(`covers/${id}.jpg`);

/** m:ss from seconds. */
export const clock = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Text and track colours over a cover field. */
export const ON = {
  on: '#F3EEF2',
  muted: 'rgba(243,238,242,0.66)',
  heard: 'rgba(243,238,242,0.42)',
  track: 'rgba(243,238,242,0.18)',
};

export function Icon({ name, size = 16, color = 'currentColor', style }: { name: string; size?: number; color?: string; style?: CSSProperties }) {
  const url = `url(${asset(`icons/${name}.svg`)})`;
  return (
    <span
      aria-hidden="true"
      style={{
        display: 'inline-block', flex: 'none', width: size, height: size, background: color,
        WebkitMask: `${url} center / contain no-repeat`, mask: `${url} center / contain no-repeat`, ...style,
      }}
    />
  );
}

export const Lights = ({ size = 12, gap = 8, style }: { size?: number; gap?: number; style?: CSSProperties }) => (
  <div style={{ display: 'flex', gap, ...style }} aria-hidden="true">
    {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => (
      <span key={c} style={{ width: size, height: size, borderRadius: '50%', background: c, boxShadow: 'inset 0 0 0 0.5px rgba(0,0,0,0.12)' }} />
    ))}
  </div>
);

/** True while the element is on screen, so off-screen visuals don't keep animating. */
export function useOnScreen<T extends Element>() {
  const ref = useRef<T>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: '80px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, on] as const;
}

export function useReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const m = matchMedia('(prefers-reduced-motion: reduce)');
    setReduce(m.matches);
    const on = () => setReduce(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return reduce;
}

/** Seconds of play time, advancing only while `running`. Ticks at `fps`. */
export function usePlayClock(running: boolean, fps = 30) {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      setT((v) => v + (now - last) / 1000);
      last = now;
    }, 1000 / fps);
    return () => clearInterval(id);
  }, [running, fps]);
  return [t, setT] as const;
}

/** Draws a fixed `width` x `height` canvas scaled to fit its box's width. */
export function Scaled({ width, height, children, className, style }: { width: number; height: number; children: ReactNode; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setK(el.getBoundingClientRect().width / width);
    const ro = new ResizeObserver(([e]) => setK(e.contentRect.width / width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div ref={ref} className={className} style={{ position: 'relative', width: '100%', aspectRatio: `${width} / ${height}`, ...style }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width, height, zoom: k || 1, visibility: k ? 'visible' : 'hidden' }}>
        {children}
      </div>
    </div>
  );
}

/** One line of a transcript, its words lighting up as `fill` goes from 0 to 1. */
export function Words({ text, fill, dim, lit }: { text: string; fill: number; dim: string; lit: string }) {
  const reached = fill * text.length;
  let c = 0;
  return (
    <>
      {text.split(' ').map((w, i, all) => {
        const first = c;
        c += w.length + 1;
        return (
          <span key={i} style={{ color: reached >= first + w.length * 0.5 ? lit : dim, transition: 'color 160ms ease' }}>
            {w}
            {i < all.length - 1 ? ' ' : ''}
          </span>
        );
      })}
    </>
  );
}

export const TRANSCRIPTS: Record<string, { label: string; font: string; lines: string[] }> = {
  en: {
    label: 'English',
    font: BOOK,
    lines: [
      'The snow had stopped by the ridge,',
      'and the valley below lay blue.',
      'The station lamps were already lit.',
      'Now the light was going fast.',
      'She had promised to be back by dark.',
      'The path down was a thin grey line,',
      'and still she did not hurry.',
      'Somewhere below, a dog barked twice.',
      'Then the first lamp went out.',
      'She stopped and listened to the quiet.',
      'The wind had dropped with the light,',
      'and the snow on the pines held still.',
      'Far off, the last train left the station.',
      'Its windows moved along the valley floor,',
      'small and gold, and then were gone.',
      'She pulled her scarf up and went on.',
      'By the bridge, someone had left a lantern.',
    ],
  },
  hi: {
    label: 'हिन्दी',
    font: '"Noto Serif Devanagari", "Kohinoor Devanagari", "Devanagari MT", serif',
    lines: [
      'रात भर बारिश होती रही।',
      'नदी किनारों तक भर आई।',
      'माँ दीया लेकर आँगन में खड़ी थी।',
      'वह अब तक नहीं लौटा था।',
      'दूर कहीं नाव की आवाज़ आई।',
      'वह धीरे से सीढ़ियाँ उतरी।',
      'पानी में दीये की लौ काँप उठी।',
    ],
  },
  es: {
    label: 'Español',
    font: BOOK,
    lines: [
      'Salieron del embarcadero después de cenar.',
      'Los remos golpearon una vez el muelle,',
      'y la tarde se quedó muy quieta.',
      'La barca pasó despacio entre los juncos,',
      'y el agua tomó el color del vidrio.',
      'Nadie habló durante mucho tiempo.',
      'Luego alguien se rio,',
      'y el lago les devolvió la risa.',
    ],
  },
};

/** How long a line takes to narrate, by its length. */
export const lineSeconds = (text: string) => 1.4 + text.length * 0.07;

/** Which line is being spoken at `t` seconds, and how far through it, looping over the lines. */
export function spokenAt(lines: string[], t: number, from = 0) {
  const total = lines.reduce((s, l) => s + lineSeconds(l), 0);
  let rest = ((t % total) + total) % total;
  for (let n = 0; n < lines.length; n++) {
    const i = (from + n) % lines.length;
    const d = lineSeconds(lines[i]);
    if (rest < d) return { line: i, fill: rest / d };
    rest -= d;
  }
  return { line: from, fill: 0 };
}

/** Play and pause cross-fade with scale and blur rather than swapping. */
export function PlayIcon({ playing, size, color }: { playing: boolean; size: number; color: string }) {
  return (
    <span style={{ position: 'relative', width: size, height: size, color }}>
      <span className="icon-swap" data-on={playing}><Icon name="pause" size={size} /></span>
      <span className="icon-swap" data-on={!playing}><Icon name="play" size={size} /></span>
    </span>
  );
}

