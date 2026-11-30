import { useLayoutEffect, useRef, useState } from 'react';
import { BOOKS, UI, ON, Scaled, cover, spokenAt, useOnScreen, usePlayClock, TRANSCRIPTS } from './kit';

const LANGS = [
  { key: 'en', book: BOOKS[0] },
  { key: 'hi', book: BOOKS[2] },
  { key: 'es', book: BOOKS[1] },
] as const;

/** Read along in the book's own language, styled like the Now Playing transcript. Click a line to go to it. */
export default function ReadAlong() {
  const [ref, onScreen] = useOnScreen<HTMLDivElement>();
  const [lang, setLang] = useState(0);
  const [t] = usePlayClock(onScreen, 10);
  const [base, setBase] = useState({ line: 1, at: 0 });
  const { key, book } = LANGS[lang];
  const tr = TRANSCRIPTS[key];
  const line = spokenAt(tr.lines, t - base.at, base.line).line;
  const rows = useRef<(HTMLButtonElement | null)[]>([]);
  const [y, setY] = useState(0);
  useLayoutEffect(() => {
    const el = rows.current[line];
    if (el) setY(Math.max(0, el.offsetTop - 60));
  }, [line, key]);

  return (
    <div ref={ref}>
      <Scaled width={420} height={470}>
        <div
         
          style={{
            position: 'absolute', inset: 0, borderRadius: 14, overflow: 'hidden', color: ON.on, fontFamily: UI,
            background: `linear-gradient(180deg, ${book.p.field}, ${book.p.deep})`,
            boxShadow: '0 0 0 0.5px rgba(0,0,0,0.25), 0 10px 24px rgba(0,0,0,0.18), 0 28px 56px rgba(0,0,0,0.2)',
          }}
        >
          <div style={{ position: 'absolute', left: 20, right: 20, top: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
            <img key={book.id} src={cover(book.id)} alt="" className="fade-in" style={{ width: 44, height: 44, borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.3)' }} />
            <div role="radiogroup" aria-label="Language" style={{ marginLeft: 'auto', display: 'flex', padding: 2, gap: 2, borderRadius: 9, background: ON.track }}>
              {LANGS.map((l, i) => (
                <button
                  key={l.key}
                  type="button"
                  role="radio"
                  aria-checked={i === lang}
                  onClick={() => {
                    setLang(i);
                    setBase({ line: 1, at: t });
                  }}
                  style={{ height: 28, padding: '0 10px', borderRadius: 7, fontSize: 13, fontWeight: 500, background: i === lang ? 'rgba(243,238,242,0.22)' : 'transparent', color: i === lang ? ON.on : ON.muted, transition: 'background-color 160ms ease, color 160ms ease' }}
                >
                  {TRANSCRIPTS[l.key].label}
                </button>
              ))}
            </div>
          </div>
          <div key={key} className="fade-in" style={{ position: 'absolute', left: 12, right: 16, top: 84, bottom: 0, overflow: 'hidden', WebkitMaskImage: 'linear-gradient(180deg, transparent, #000 12%, #000 70%, transparent)', maskImage: 'linear-gradient(180deg, transparent, #000 12%, #000 70%, transparent)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, transform: `translateY(${-y}px)`, transition: 'transform 600ms cubic-bezier(0.19, 1, 0.22, 1)' }}>
              {tr.lines.map((text, i) => (
                <button
                  key={i}
                  ref={(el) => {
                    rows.current[i] = el;
                  }}
                  type="button"
                  onClick={() => setBase({ line: i, at: t })}
                  className="ra-line"
                  style={{ padding: '4px 8px', borderRadius: 8, textAlign: 'left', fontFamily: tr.font, fontSize: 19, lineHeight: 1.4, color: i === line ? ON.on : ON.muted, transition: 'color 300ms ease, background-color 120ms ease' }}
                >
                  {text}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Scaled>
    </div>
  );
}
