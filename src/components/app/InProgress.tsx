import { useEffect, useState } from 'react';
import { APP, BOOKS, BOOK, UI, Icon, Lights, Scaled, cover } from './kit';

const ROWS = [
  { book: BOOKS[0], pct: 62 },
  { book: BOOKS[3], pct: 14 },
  { book: BOOKS[4], pct: 88 },
];

/** The In progress page (crates/app/src/views/browse.rs): cover, title, author, how far in, download and play. */
export default function InProgress() {
  const [dl, setDl] = useState<'idle' | 'loading' | 'done'>('idle');
  const [k, setK] = useState(0);
  useEffect(() => {
    if (dl !== 'loading') return;
    const start = performance.now();
    const id = setInterval(() => {
      const v = Math.min(1, (performance.now() - start) / 1600);
      setK(v);
      if (v >= 1) {
        setDl('done');
        clearInterval(id);
      }
    }, 30);
    return () => clearInterval(id);
  }, [dl]);

  return (
    <Scaled width={420} height={470}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: 14, background: '#fff', fontFamily: UI, color: APP.ink, overflow: 'hidden', boxShadow: '0 0 0 0.5px rgba(0,0,0,0.18), 0 10px 24px rgba(0,0,0,0.14), 0 28px 56px rgba(0,0,0,0.16)' }}>
        <Lights style={{ position: 'absolute', left: 18, top: 19 }} />
        <div style={{ position: 'absolute', left: 24, right: 24, top: 52 }}>
          <div style={{ fontSize: 17, fontWeight: 600 }}>In progress</div>
          <div style={{ marginTop: 4, fontSize: 13, color: APP.muted }}>3 titles</div>
          <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {ROWS.map((r, i) => (
              <div key={r.book.id} style={{ display: 'flex', alignItems: 'center', gap: 14, paddingBottom: 16, borderBottom: `1px solid ${APP.hair}` }}>
                <img src={cover(r.book.id)} alt="" style={{ width: 76, height: 76, borderRadius: 6, boxShadow: '0 0 0 0.5px rgba(0,0,0,0.1), 0 1px 2px rgba(36,30,43,0.12), 0 6px 14px rgba(36,30,43,0.14)' }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: BOOK, fontSize: 18, lineHeight: 1.15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.book.title}</div>
                  <div style={{ marginTop: 5, fontSize: 13, color: APP.muted }}>{r.book.author}</div>
                  <div style={{ marginTop: 5, fontSize: 13, color: APP.muted, fontVariantNumeric: 'tabular-nums' }}>{r.pct}% complete</div>
                </div>
                {i === 1 ? (
                  <button
                    type="button"
                    onClick={() => dl === 'idle' && setDl('loading')}
                    aria-label={dl === 'done' ? 'Downloaded' : 'Download'}
                    className="np-press light-icon"
                    style={{ width: 30, height: 30, borderRadius: 8, display: 'grid', placeItems: 'center', color: dl === 'done' ? APP.accent : APP.ink }}
                  >
                    {dl === 'loading' ? (
                      <svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true">
                        <circle cx="10" cy="10" r="7.5" fill="none" stroke={APP.hair} strokeWidth="2" />
                        <circle cx="10" cy="10" r="7.5" fill="none" stroke={APP.accent} strokeWidth="2" strokeLinecap="round" strokeDasharray={`${k * 47.1} 47.1`} transform="rotate(-90 10 10)" />
                      </svg>
                    ) : (
                      <Icon name={dl === 'done' ? 'folder' : 'download'} size={16} />
                    )}
                  </button>
                ) : (
                  <span style={{ width: 30, height: 30, display: 'grid', placeItems: 'center', color: APP.muted }}><Icon name="folder" size={16} /></span>
                )}
                <span style={{ width: 30, height: 30, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'linear-gradient(180deg, #443B4F, #241E2B)', color: '#fff' }}>
                  <Icon name="play" size={12} />
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Scaled>
  );
}
