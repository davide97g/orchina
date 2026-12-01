import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { loadFont as loadFredoka } from '@remotion/google-fonts/Fredoka'
import { loadFont as loadFigtree } from '@remotion/google-fonts/Figtree'

export const { fontFamily: DISPLAY } = loadFredoka('normal', { weights: ['500', '600', '700'], subsets: ['latin'] })
export const { fontFamily: BODY } = loadFigtree('normal', { weights: ['400', '500', '600', '700'], subsets: ['latin'] })

export const C = {
  sea: '#070b16',
  deep: '#0c1324',
  panel: '#111a2e',
  card: '#16181e',
  line: '#262934',
  foam: '#eef2f8',
  mist: '#9aa6bd',
  claude: '#D97757',
  claudeLight: '#ec8a6a',
  gold: '#f5b941',
  mint: '#9be7d8',
  ice: '#e9ecf1',
  cursor: '#aeb6c4',
  green: '#4fd1a0',
  red: '#ff6b6b'
}

// Beat grid of music.mp3 (123 BPM), trimmed so beat 0 lands on frame 0.
export const BEAT = 14.517
export const beat = (n: number) => Math.round(n * BEAT)

export const EASE = Easing.bezier(0.16, 1, 0.3, 1)
export const EASE_IN = Easing.bezier(0.7, 0, 0.84, 0)

export const img = (name: string) => staticFile(`img/${name}`)

/** 0 → 1 from `start` over `dur` frames, eased. */
export function useIn(start: number, dur = 18, easing = EASE) {
  const f = useCurrentFrame()
  return interpolate(f, [start, start + dur], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing })
}

/** A springy pop from `start`. */
export function usePop(start: number, damping = 12) {
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  return spring({ frame: f - start, fps, config: { damping, stiffness: 170, mass: 0.7 } })
}

/** Deep-sea backdrop: gradient, slow light rays, bubbles rising. */
export const Sea: React.FC<{ glow?: string }> = ({ glow = 'rgba(217,119,87,.14)' }) => {
  const f = useCurrentFrame()
  const { width, height } = useVideoConfig()
  return (
    <AbsoluteFill style={{ background: `radial-gradient(110% 80% at 50% -10%, #17305a 0%, ${C.sea} 62%), ${C.sea}` }}>
      <AbsoluteFill style={{ background: `radial-gradient(60% 55% at 85% 70%, ${glow}, transparent 70%)` }} />
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            top: -200,
            left: 200 + i * 430,
            width: 140,
            height: height * 1.6,
            background: 'linear-gradient(180deg, rgba(155,231,216,.10), transparent 70%)',
            rotate: `${18 + i * 3}deg`,
            opacity: 0.5 + 0.5 * Math.sin(f / 40 + i)
          }}
        />
      ))}
      {Array.from({ length: 26 }).map((_, i) => {
        const x = random(`bx${i}`) * width
        const size = 6 + random(`bs${i}`) * 18
        const speed = 0.6 + random(`bv${i}`) * 1.4
        const y = height + 40 - ((f * speed + random(`by${i}`) * height * 1.3) % (height * 1.3))
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x + Math.sin(f / 30 + i) * 14,
              top: y,
              width: size,
              height: size,
              borderRadius: '50%',
              border: '2px solid rgba(238,242,248,.28)',
              background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,.35), transparent 60%)'
            }}
          />
        )
      })}
    </AbsoluteFill>
  )
}

/** A kawaii orca cutout that bobs gently. */
export const Orca: React.FC<{ src: string; size: number; style?: React.CSSProperties; phase?: number }> = ({ src, size, style, phase = 0 }) => {
  const f = useCurrentFrame()
  return (
    <Img
      src={img(src)}
      style={{
        width: size,
        height: size,
        filter: 'drop-shadow(0 24px 30px rgba(0,0,0,.45)) drop-shadow(0 0 18px rgba(255,255,255,.10))',
        translate: `0px ${Math.sin(f / 14 + phase) * 10}px`,
        ...style
      }}
    />
  )
}

export const Headline: React.FC<{ children: React.ReactNode; start?: number; size?: number; style?: React.CSSProperties }> = ({ children, start = 0, size = 96, style }) => {
  const t = useIn(start, 20)
  return (
    <div
      style={{
        fontFamily: DISPLAY,
        fontWeight: 700,
        fontSize: size,
        lineHeight: 1.02,
        letterSpacing: '-0.01em',
        color: C.foam,
        opacity: t,
        translate: `0px ${interpolate(t, [0, 1], [40, 0])}px`,
        filter: `blur(${interpolate(t, [0, 1], [8, 0])}px)`,
        ...style
      }}
    >
      {children}
    </div>
  )
}

export const Chip: React.FC<{ color: string; children: React.ReactNode; size?: number; style?: React.CSSProperties }> = ({ color, children, size = 30, style }) => (
  <span
    style={{
      fontFamily: BODY,
      fontWeight: 700,
      fontSize: size,
      letterSpacing: '.05em',
      padding: `${size * 0.18}px ${size * 0.6}px`,
      borderRadius: 999,
      color,
      background: `color-mix(in srgb, ${color} 18%, transparent)`,
      border: `2px solid color-mix(in srgb, ${color} 40%, transparent)`,
      whiteSpace: 'nowrap',
      ...style
    }}
  >
    {children}
  </span>
)

/** A usage ring: track, elapsed tint, used arc with glow, forecast dash, the "now" hand. */
export const Ring: React.FC<{ size: number; used: number; elapsed: number; color: string; forecast?: number; stroke?: number; outer?: number }> = ({ size, used, elapsed, color, forecast, stroke = 28, outer }) => {
  const r = (size - stroke) / 2 - 30
  const c = 2 * Math.PI * r
  const ro = r + stroke / 2 + 22
  const co = 2 * Math.PI * ro
  const hand = -90 + elapsed * 360
  const arc = (frac: number, rad: number, circ: number) => `${Math.max(0, frac) * circ} ${circ}`
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ overflow: 'visible' }}>
      <defs>
        <filter id={`glow-${color}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="7" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
        {outer != null && (
          <>
            <circle cx={size / 2} cy={size / 2} r={ro} fill="none" stroke={C.line} strokeWidth={8} />
            <circle cx={size / 2} cy={size / 2} r={ro} fill="none" stroke={color} strokeWidth={8} strokeLinecap="round" strokeDasharray={arc(outer, ro, co)} filter={`url(#glow-${color})`} />
          </>
        )}
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={C.line} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeOpacity={0.15} strokeWidth={stroke} strokeDasharray={arc(elapsed, r, c)} />
        {forecast != null && forecast > used && (
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeOpacity={0.45} strokeWidth={stroke} strokeDasharray={`${(Math.min(1, forecast) - used) * c} ${c}`} strokeDashoffset={-used * c} />
        )}
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={arc(used, r, c)} filter={`url(#glow-${color})`} />
      </g>
      <g transform={`rotate(${hand} ${size / 2} ${size / 2})`}>
        <polygon points={`${size / 2 + r + stroke / 2 + 6},${size / 2} ${size / 2 + r + stroke / 2 + 26},${size / 2 - 9} ${size / 2 + r + stroke / 2 + 26},${size / 2 + 9}`} fill={C.foam} />
      </g>
    </svg>
  )
}
