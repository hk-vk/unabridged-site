// Authentic modern Android flagship frame (matte dark bezel, punch-hole camera,
// Android status bar, and gesture navigation pill).
import type { CSSProperties, ReactNode } from 'react';
import { Icon, UI } from './kit';

interface AndroidFrameProps {
  width: number;
  height: number;
  /** Light glyphs when over a dark player field; dark glyphs when over a light page. */
  lightStatus?: boolean;
  showHomeIndicator?: boolean;
  time?: string;
  children: ReactNode;
  style?: CSSProperties;
  className?: string;
}

export default function AndroidFrame({
  width,
  height,
  lightStatus = true,
  showHomeIndicator = true,
  time = '9:32',
  children,
  style,
  className,
}: AndroidFrameProps) {
  const bezel = 9;
  const outerR = 44;
  const innerR = outerR - bezel;
  const statusColor = lightStatus ? 'rgba(255,255,255,0.92)' : 'rgba(36,30,43,0.88)';
  const indicatorColor = lightStatus ? 'rgba(255,255,255,0.55)' : 'rgba(36,30,43,0.28)';

  return (
    <div
      className={className}
      style={{
        position: 'relative',
        width,
        height,
        borderRadius: outerR,
        padding: bezel,
        background: 'linear-gradient(155deg, #2B2A30 0%, #151418 52%, #232229 100%)',
        boxShadow:
          'inset 0 0 0 1px rgba(255,255,255,0.16), inset 0 1px 1px rgba(255,255,255,0.22), 0 0 0 0.5px rgba(0,0,0,0.45), 0 18px 40px rgba(0,0,0,0.34), 0 42px 84px rgba(0,0,0,0.38)',
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {/* Side hardware buttons (subtle volume + power) */}
      <span
        aria-hidden="true"
        style={{
          position: 'absolute', right: -2.5, top: 126, width: 2.5, height: 64,
          borderRadius: '0 2px 2px 0', background: 'linear-gradient(180deg, #3A3842, #1D1C22)',
        }}
      />
      <span
        aria-hidden="true"
        style={{
          position: 'absolute', right: -2.5, top: 210, width: 2.5, height: 36,
          borderRadius: '0 2px 2px 0', background: 'linear-gradient(180deg, #3A3842, #1D1C22)',
        }}
      />

      {/* Screen viewport */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          borderRadius: innerR,
          overflow: 'hidden',
          background: '#16151A',
          fontFamily: UI,
        }}
      >
        {children}

        {/* Android Status Bar + Punch-hole Camera */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            height: 36,
            padding: '0 22px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            color: statusColor,
            fontSize: 12.5,
            fontWeight: 600,
            fontVariantNumeric: 'tabular-nums',
            pointerEvents: 'none',
            zIndex: 20,
            transition: 'color 260ms ease',
          }}
        >
          <span>{time}</span>
          {/* Centered punch-hole camera */}
          <span
            style={{
              position: 'absolute',
              left: '50%',
              top: 10,
              transform: 'translateX(-50%)',
              width: 13,
              height: 13,
              borderRadius: '50%',
              background: '#09090B',
              boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,0.08), inset 0 2px 3px rgba(60,80,120,0.28)',
            }}
          />
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <svg viewBox="0 0 14 10" width="13" height="10" fill="currentColor" aria-hidden="true">
              <rect x="0" y="6.5" width="2.3" height="3.5" rx="0.7" />
              <rect x="3.5" y="4.5" width="2.3" height="5.5" rx="0.7" />
              <rect x="7" y="2.2" width="2.3" height="7.8" rx="0.7" />
              <rect x="10.5" y="0" width="2.3" height="10" rx="0.7" />
            </svg>
            <Icon name="wifi" size={13} color={statusColor} />
            <Icon name="battery" size={16} color={statusColor} />
          </span>
        </div>

        {/* Bottom Android gesture pill */}
        {showHomeIndicator && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: '50%',
              bottom: 7,
              transform: 'translateX(-50%)',
              width: 108,
              height: 4,
              borderRadius: 999,
              background: indicatorColor,
              pointerEvents: 'none',
              zIndex: 20,
              transition: 'background-color 260ms ease',
            }}
          />
        )}
      </div>
    </div>
  );
}
