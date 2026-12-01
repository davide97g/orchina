import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion'
import { BODY, C, Chip, DISPLAY, EASE, EASE_IN, Headline, Orca, Ring, Sea, beat, img, useIn, usePop } from './common'

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

/** Every scene leaves with a quick zoom-blur so cuts feel carried, not chopped. */
const Exit: React.FC<{ len: number; children: React.ReactNode }> = ({ len, children }) => {
  const f = useCurrentFrame()
  const t = interpolate(f, [len - 8, len], [0, 1], { ...clamp, easing: EASE_IN })
  return <AbsoluteFill style={{ scale: 1 + t * 0.08, opacity: 1 - t * 0.9, filter: `blur(${t * 10}px)` }}>{children}</AbsoluteFill>
}

// ---------------------------------------------------------------------------------------------
// 1. Hook: "Your subscription is worth ×29"
export const Hook: React.FC<{ len: number }> = ({ len }) => {
  const f = useCurrentFrame()
  const count = interpolate(f, [beat(2), beat(6)], [1, 29], { ...clamp, easing: Easing.bezier(0.3, 0, 0.2, 1) })
  const punch = interpolate(f, [beat(6), beat(6) + 5, beat(6) + 14], [1, 1.12, 1], clamp)
  const orca = usePop(beat(5))
  return (
    <Exit len={len}>
      <Sea />
      <AbsoluteFill style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 60, padding: '0 160px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Headline start={0} size={84} style={{ color: C.mist, fontWeight: 600 }}>
            Your AI subscription
            <br />
            is worth
          </Headline>
          <div
            style={{
              fontFamily: DISPLAY,
              fontWeight: 700,
              fontSize: 380,
              lineHeight: 0.9,
              letterSpacing: '-0.03em',
              background: `linear-gradient(90deg, ${C.claude}, ${C.gold})`,
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
              opacity: useIn(beat(2) - 4, 10),
              scale: punch,
              transformOrigin: 'left center',
              fontVariantNumeric: 'tabular-nums'
            }}
          >
            ×{Math.round(count)}
          </div>
          <Headline start={beat(6)} size={48} style={{ color: C.foam, fontFamily: BODY, fontWeight: 600 }}>
            in API usage. Last month.
          </Headline>
        </div>
        <div style={{ scale: orca, rotate: `${interpolate(orca, [0, 1], [-20, 0])}deg` }}>
          <Orca src="claude-hungry.png" size={560} />
        </div>
      </AbsoluteFill>
    </Exit>
  )
}

// ---------------------------------------------------------------------------------------------
// 2. The problem: unused tokens vanish when the window resets
export const Problem: React.FC<{ len: number }> = ({ len }) => {
  const f = useCurrentFrame()
  const used = interpolate(f, [0, beat(3)], [0, 0.55], { ...clamp, easing: EASE })
  const elapsed = interpolate(f, [0, beat(7)], [0.05, 1], clamp)
  const vanish = interpolate(f, [beat(4), beat(7)], [0, 1], clamp)
  const panic = usePop(beat(4))
  return (
    <Exit len={len}>
      <Sea glow="rgba(255,107,107,.12)" />
      <AbsoluteFill style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 90 }}>
        <div style={{ position: 'relative', width: 620, height: 620 }}>
          <Ring size={620} used={used} elapsed={elapsed} color={C.claude} />
          {/* the unused part breaks into tokens that drift off */}
          {Array.from({ length: 34 }).map((_, i) => {
            const a = (-90 + (0.55 + (0.45 * i) / 34) * 360) * (Math.PI / 180)
            const r = 245
            const d = vanish * (80 + random(`d${i}`) * 260)
            const x = 310 + Math.cos(a) * (r + d) + (random(`x${i}`) - 0.5) * d
            const y = 310 + Math.sin(a) * (r + d) - vanish * random(`y${i}`) * 140
            return (
              <div key={i} style={{ position: 'absolute', left: x - 9, top: y - 9, width: 18, height: 18, borderRadius: '50%', background: C.mist, opacity: vanish > 0 ? 1 - vanish : 0 }} />
            )
          })}
          <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ scale: panic }}>
              <Orca src="claude-panic.png" size={260} />
            </div>
          </AbsoluteFill>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 26, maxWidth: 760 }}>
          <Headline size={96}>Unused tokens vanish every 5 hours.</Headline>
          <Headline start={beat(4)} size={48} style={{ fontFamily: BODY, fontWeight: 500, color: C.mist }}>
            Run too fast and you hit the wall mid-task. Too slow and you pay for nothing.
          </Headline>
        </div>
      </AbsoluteFill>
    </Exit>
  )
}

// ---------------------------------------------------------------------------------------------
// 3. Logo reveal
export const Logo: React.FC<{ len: number }> = ({ len }) => {
  const f = useCurrentFrame()
  const { width } = useVideoConfig()
  const word = 'Orchina'
  return (
    <Exit len={len}>
      <Sea glow="rgba(155,231,216,.12)" />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const t = interpolate(f, [i * 3, 40 + i * 3], [0, 1], { ...clamp, easing: EASE })
        const tx = interpolate(t, [0, 1], [-300, 360 + i * 205])
        const ty = 300 + Math.sin(f / 9 + i) * 18 + (i % 2) * 30
        return <Orca key={i} src={`pod-${i}.png`} size={150} style={{ position: 'absolute', left: tx, top: ty - 230, opacity: t }} phase={i} />
      })}
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 18, paddingTop: 180 }}>
        <div style={{ display: 'flex', fontFamily: DISPLAY, fontWeight: 700, fontSize: 240, letterSpacing: '-0.02em', color: C.foam }}>
          {word.split('').map((ch, i) => {
            const p = usePop(beat(1) + i * 2, 10)
            return (
              <span key={i} style={{ display: 'inline-block', scale: p, translate: `0px ${interpolate(p, [0, 1], [60, 0])}px` }}>
                {ch}
              </span>
            )
          })}
        </div>
        <Headline start={beat(3)} size={56} style={{ fontFamily: BODY, fontWeight: 600, color: C.mist }}>
          Kawaii usage dials for <span style={{ color: C.foam }}>Orca</span>
        </Headline>
      </AbsoluteFill>
      <div style={{ position: 'absolute', width, top: 0 }} />
    </Exit>
  )
}

// ---------------------------------------------------------------------------------------------
// 4. Three dials with verdicts
const DIALS = [
  { name: 'Claude', logo: 'claude.svg', badge: '#f4ede4', color: C.claude, mascot: 'claude-content.png', used: 0.58, elapsed: 0.62, forecast: 0.94, outer: 0.41, verdict: 'ON PACE', vColor: C.green },
  { name: 'Codex', logo: 'codex.svg', badge: '#ffffff', color: C.ice, mascot: 'codex-hungry.png', used: 0.17, elapsed: 0.32, forecast: 0.53, outer: 0.23, verdict: 'PUSH', vColor: C.gold },
  { name: 'Cursor', logo: 'cursor.svg', badge: '#ffffff', color: C.cursor, mascot: 'cursor-panic.png', used: 0.81, elapsed: 0.55, forecast: 1, outer: undefined, verdict: 'SLOW DOWN', vColor: C.red }
]

export const Dials: React.FC<{ len: number }> = ({ len }) => {
  const f = useCurrentFrame()
  return (
    <Exit len={len}>
      <Sea />
      <AbsoluteFill style={{ flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 40 }}>
        <Headline size={88}>Every window. One glance.</Headline>
        <div style={{ display: 'flex', gap: 44 }}>
          {DIALS.map((d, i) => {
            const enter = usePop(beat(1) + i * 5, 14)
            const fill = interpolate(f, [beat(2) + i * 5, beat(5) + i * 5], [0, 1], { ...clamp, easing: EASE })
            const chip = usePop(beat(5) + i * beat(1), 9)
            return (
              <div
                key={d.name}
                style={{
                  width: 500,
                  padding: '28px 28px 34px',
                  borderRadius: 28,
                  background: C.card,
                  border: `2px solid ${C.line}`,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 14,
                  opacity: enter,
                  translate: `0px ${interpolate(enter, [0, 1], [120, 0])}px`
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontFamily: BODY, fontWeight: 700, fontSize: 34, color: C.foam }}>
                  <Img src={img(d.logo)} style={{ width: 40, height: 40, padding: 5, borderRadius: '50%', background: d.badge }} />
                  {d.name}
                </div>
                <div style={{ position: 'relative', width: 400, height: 400 }}>
                  <Ring size={400} used={d.used * fill} elapsed={d.elapsed * Math.min(1, fill * 1.4)} forecast={fill > 0.95 ? d.forecast : undefined} outer={d.outer != null ? d.outer * fill : undefined} color={d.color} stroke={24} />
                  <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
                    <Orca src={d.mascot} size={170} phase={i} />
                  </AbsoluteFill>
                </div>
                <div style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: 76, color: C.foam, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{Math.round(d.used * fill * 100)}%</div>
                <div style={{ scale: chip, height: 52 }}>
                  <Chip color={d.vColor}>{d.verdict}</Chip>
                </div>
              </div>
            )
          })}
        </div>
      </AbsoluteFill>
    </Exit>
  )
}

// ---------------------------------------------------------------------------------------------
// 5. Sessions in orbit, subagents as a pod
export const Orbit: React.FC<{ len: number }> = ({ len }) => {
  const f = useCurrentFrame()
  const R = 330
  const sessions = [0, 1, 2].map((i) => ({ ang: (f / 70) + (i * Math.PI * 2) / 3, src: `pod-${[1, 4, 2][i]}.png` }))
  const lead = sessions[0]
  const lx = 520 + Math.cos(lead.ang) * R
  const ly = 540 + Math.sin(lead.ang) * R
  const tip = usePop(beat(3), 13)
  return (
    <Exit len={len}>
      <Sea glow="rgba(217,119,87,.18)" />
      <div style={{ position: 'absolute', left: 520 - 260, top: 540 - 260 }}>
        <Ring size={520} used={0.62} elapsed={0.66} forecast={0.95} color={C.claude} stroke={24} outer={0.43} />
      </div>
      <Orca src="claude-content.png" size={220} style={{ position: 'absolute', left: 520 - 110, top: 540 - 120 }} />
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <circle cx={520} cy={540} r={R} fill="none" stroke="rgba(238,242,248,.14)" strokeWidth={3} strokeDasharray="4 16" />
      </svg>
      {sessions.map((s, i) => {
        const x = 520 + Math.cos(s.ang) * R
        const y = 540 + Math.sin(s.ang) * R
        return (
          <React.Fragment key={i}>
            <Orca src={s.src} size={150} style={{ position: 'absolute', left: x - 75, top: y - 75 }} phase={i} />
            {i === 0 &&
              [0, 1, 2].map((j) => {
                const a = f / 9 + (j * Math.PI * 2) / 3
                const appear = usePop(beat(1) + j * 6, 12)
                return <Orca key={j} src={`pod-${[0, 3, 5][j]}.png`} size={62} style={{ position: 'absolute', left: x - 31 + Math.cos(a) * 105, top: y - 31 + Math.sin(a) * 80, scale: appear }} phase={j} />
              })}
          </React.Fragment>
        )
      })}
      {/* hover card that follows the lead session */}
      <div
        style={{
          position: 'absolute',
          left: Math.min(1000, lx + 120),
          top: ly - 150,
          scale: tip,
          transformOrigin: 'left center',
          width: 420,
          padding: '20px 24px',
          borderRadius: 18,
          background: '#1b1e26',
          border: `2px solid ${C.line}`,
          boxShadow: '0 30px 60px rgba(0,0,0,.5)',
          fontFamily: BODY,
          color: C.foam,
          display: 'flex',
          flexDirection: 'column',
          gap: 6
        }}
      >
        <b style={{ fontSize: 30 }}>Checkout redesign</b>
        <span style={{ fontSize: 22, color: C.mist }}>webshop · main</span>
        <span style={{ fontSize: 22, color: C.mist }}>
          <span style={{ color: C.green }}>working · 23 min</span> · $41.20 · context 58%
        </span>
        <span style={{ fontSize: 22, color: C.mist }}>3 subagents: review, explore, tests</span>
      </div>
      <AbsoluteFill style={{ alignItems: 'flex-end', justifyContent: 'center', paddingRight: 140 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22, width: 640 }}>
          <Headline size={96}>Your agents, in orbit.</Headline>
          <Headline start={beat(2)} size={44} style={{ fontFamily: BODY, fontWeight: 500, color: C.mist }}>
            Sessions swim around their dial. Subagents follow in a little pod. Click one to jump there.
          </Headline>
        </div>
      </AbsoluteFill>
    </Exit>
  )
}

// ---------------------------------------------------------------------------------------------
// 6. Tokenmaxxing: what the plan is really worth
const BARS = [0.62, 0.38, 0.41, 0.48, 0.3, 0.66, 1, 0.92, 0.55, 0.47, 0.08, 0.7, 0.71, 0.22]

export const Money: React.FC<{ len: number }> = ({ len }) => {
  const f = useCurrentFrame()
  const v = interpolate(f, [beat(1), beat(5)], [0, 5270], { ...clamp, easing: Easing.bezier(0.25, 0.1, 0.25, 1) })
  const p = interpolate(f, [beat(5), beat(9)], [0, 6948], { ...clamp, easing: Easing.bezier(0.25, 0.1, 0.25, 1) })
  const t1 = usePop(beat(1), 14)
  const t2 = usePop(beat(5), 14)
  const x1 = usePop(beat(5) - 2, 8)
  const x2 = usePop(beat(9) - 2, 8)
  const fmt = (n: number) => '$' + Math.round(n).toLocaleString('en-US')
  const tile = (scale: number, hot: boolean) => ({
    width: 620,
    padding: '34px 40px',
    borderRadius: 26,
    border: `2px solid ${hot ? 'rgba(217,119,87,.55)' : C.line}`,
    background: hot ? 'rgba(217,119,87,.14)' : C.card,
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 6,
    scale,
    opacity: scale
  })
  return (
    <Exit len={len}>
      <Sea glow="rgba(245,185,65,.14)" />
      <AbsoluteFill style={{ flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 46 }}>
        <Headline size={88}>What your plan is really worth</Headline>
        <div style={{ display: 'flex', gap: 40 }}>
          <div style={tile(t1, true)}>
            <span style={{ fontFamily: BODY, fontWeight: 600, fontSize: 30, color: C.mist }}>Last 30 days, at API prices</span>
            <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 140, lineHeight: 1, color: C.claudeLight, fontVariantNumeric: 'tabular-nums' }}>{fmt(v)}</span>
            <span style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: 52, color: C.gold, scale: x1, transformOrigin: 'left center' }}>×29 the subscription</span>
          </div>
          <div style={tile(t2, false)}>
            <span style={{ fontFamily: BODY, fontWeight: 600, fontSize: 30, color: C.mist }}>At this pace</span>
            <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 140, lineHeight: 1, color: C.foam, fontVariantNumeric: 'tabular-nums' }}>{fmt(p)}</span>
            <span style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: 52, color: C.gold, scale: x2, transformOrigin: 'left center' }}>×38 the subscription</span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 150, width: 1280 }}>
          {BARS.map((b, i) => {
            const g = interpolate(f, [beat(2) + i * 2, beat(4) + i * 2], [0, 1], { ...clamp, easing: EASE })
            return <div key={i} style={{ flex: 1, height: `${Math.max(3, b * 100 * g)}%`, borderRadius: 10, background: `linear-gradient(180deg, ${C.claudeLight}, ${C.claude})`, boxShadow: 'inset 0 6px 0 rgba(233,236,241,.85)' }} />
          })}
        </div>
      </AbsoluteFill>
    </Exit>
  )
}

// ---------------------------------------------------------------------------------------------
// 7. Close the forgotten, launch the waiting
const ROWS = [
  { dot: C.green, name: 'webshop · main', meta: '$41.20 · context 58%', st: 'working · 23 min', stc: C.green },
  { dot: C.red, name: 'api · fix/rate-limits', meta: '$18.50 · context 87%', st: 'needs you · 3 min', stc: C.red },
  { dot: '#7cc4ff', name: 'docs-site · main', meta: '$6.10 · context 19%', st: 'done · 18 min', stc: '#7cc4ff' },
  { dot: 'transparent', name: 'game-jam · main', meta: '$22.40 · context 44%', st: 'forgotten · 3 d 4 h', stc: '#9aa0ae', stale: true }
]

export const Pod: React.FC<{ len: number }> = ({ len }) => {
  const f = useCurrentFrame()
  // pointer path: to the trash, click twice, to Launch, click
  // where the pointer's tip must land (measured on a still), minus the tip's offset in the SVG
  const trash = { x: 1680 - 9, y: 597 - 5 }
  const launch = { x: 1638 - 9, y: 751 - 5 }
  const px = interpolate(f, [beat(1), beat(2), beat(4), beat(5)], [1700, trash.x, trash.x, launch.x], { ...clamp, easing: EASE })
  const py = interpolate(f, [beat(1), beat(2), beat(4), beat(5)], [980, trash.y, trash.y, launch.y], { ...clamp, easing: EASE })
  const armed = f >= beat(2.5)
  const gone = interpolate(f, [beat(3.4), beat(4)], [1, 0], { ...clamp, easing: EASE_IN })
  const launched = f >= beat(5.4)
  const newRow = usePop(beat(5.6), 12)
  const press = (at: number) => interpolate(f, [at, at + 3, at + 7], [1, 0.82, 1], clamp)
  const ps = press(beat(2.5)) * press(beat(3.3)) * press(beat(5.3))
  return (
    <Exit len={len}>
      <Sea />
      <AbsoluteFill style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 70, padding: '0 120px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22, width: 620 }}>
          <Headline size={92}>Close the forgotten.</Headline>
          <Headline start={beat(4)} size={92} style={{ color: C.gold }}>
            Launch the waiting.
          </Headline>
        </div>
        <div style={{ width: 860, display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div style={{ padding: '26px 30px', borderRadius: 24, background: C.card, border: `2px solid ${C.line}`, display: 'flex', flexDirection: 'column', gap: 16, fontFamily: BODY }}>
            <span style={{ fontWeight: 600, fontSize: 26, color: C.mist }}>Pod · 2 working · 1 forgotten</span>
            {launched && (
              <Row dot={C.green} name="webshop · reserve" meta="Add the missing cart tests" st="working · now" stc={C.green} style={{ scale: newRow, opacity: newRow }} />
            )}
            {ROWS.map((r, i) =>
              r.stale ? (
                <div key={i} style={{ opacity: gone, height: 74 * gone, overflow: 'hidden' }}>
                  <Row {...r} trash armed={armed} />
                </div>
              ) : (
                <Row key={i} {...r} />
              )
            )}
          </div>
          <div style={{ padding: '24px 30px', borderRadius: 24, background: C.card, border: `2px solid ${launched ? C.line : 'rgba(245,185,65,.7)'}`, boxShadow: launched ? 'none' : '0 0 40px -10px rgba(245,185,65,.6)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontFamily: BODY }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontWeight: 600, fontSize: 22, color: C.gold }}>Reserve · the window resets in 40 min with room left</span>
              <span style={{ fontWeight: 700, fontSize: 30, color: C.foam, opacity: launched ? 0.4 : 1 }}>Add the missing cart tests</span>
            </div>
            <span style={{ fontWeight: 800, fontSize: 26, padding: '8px 22px', borderRadius: 999, background: C.gold, color: '#241a05' }}>{launched ? 'Started' : 'Launch'}</span>
          </div>
        </div>
      </AbsoluteFill>
      {/* pointer */}
      <svg width={54} height={54} viewBox="0 0 24 24" style={{ position: 'absolute', left: px, top: py, scale: ps, filter: 'drop-shadow(0 6px 10px rgba(0,0,0,.5))' }}>
        <path d="M4 2l15 10-7 1 4 8-3 1-4-8-5 5z" fill="#fff" stroke="#111" strokeWidth={1.2} />
      </svg>
    </Exit>
  )
}

const Row: React.FC<{ dot: string; name: string; meta: string; st: string; stc: string; stale?: boolean; trash?: boolean; armed?: boolean; style?: React.CSSProperties }> = ({ dot, name, meta, st, stc, stale, trash, armed, style }) => (
  <div style={{ display: 'grid', gridTemplateColumns: '18px 1fr auto', alignItems: 'center', gap: 18, height: 58, ...style }}>
    <span style={{ width: 18, height: 18, borderRadius: '50%', background: dot, boxShadow: stale ? `inset 0 0 0 3px #7cc4ff` : 'none' }} />
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <span style={{ fontSize: 28, fontWeight: 600, color: stale ? C.mist : C.foam }}>{name}</span>
      <span style={{ fontSize: 20, color: C.mist }}>{meta}</span>
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <Chip color={stc} size={20}>
        {st}
      </Chip>
      {trash && (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: armed ? '6px 14px' : '6px 9px', borderRadius: 999, border: `2px solid ${armed ? C.red : C.line}`, background: armed ? C.red : 'transparent', color: armed ? '#fff' : C.mist, fontSize: 20, fontWeight: 700 }}>
          <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 6h18" />
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
            <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          </svg>
          {armed ? 'Sure?' : ''}
        </span>
      )}
    </div>
  </div>
)

// ---------------------------------------------------------------------------------------------
// 8. The trading card
export const Card: React.FC<{ len: number }> = ({ len }) => {
  const f = useCurrentFrame()
  const flip = interpolate(f, [0, beat(3)], [-100, 6], { ...clamp, easing: EASE })
  const settle = interpolate(f, [beat(3), beat(7)], [6, -4], { ...clamp, easing: Easing.inOut(Easing.sin) })
  const ry = f < beat(3) ? flip : settle
  const shine = interpolate(f, [beat(2), beat(5)], [-60, 160], clamp)
  return (
    <Exit len={len}>
      <Sea glow="rgba(245,185,65,.18)" />
      <AbsoluteFill style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 110 }}>
        <div style={{ perspective: 1800 }}>
          <div style={{ width: 640, height: 800, borderRadius: 34, overflow: 'hidden', position: 'relative', transform: `rotateY(${ry}deg) rotateZ(-3deg)`, boxShadow: '0 60px 120px -30px rgba(0,0,0,.85)' }}>
            <Img src={img('card.jpg')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(115deg, transparent ${shine - 30}%, rgba(255,255,255,.38) ${shine - 8}%, rgba(155,231,216,.25) ${shine}%, transparent ${shine + 20}%)`, mixBlendMode: 'screen' }} />
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24, width: 700 }}>
          <Headline size={100}>Then show it off.</Headline>
          <Headline start={beat(2)} size={44} style={{ fontFamily: BODY, fontWeight: 500, color: C.mist }}>
            One click draws your usage as a collectible card. Your multiplier is the HP. Your price never shows.
          </Headline>
        </div>
      </AbsoluteFill>
    </Exit>
  )
}

// ---------------------------------------------------------------------------------------------
// 9. End card
export const End: React.FC<{ len: number }> = ({ len }) => {
  const f = useCurrentFrame()
  const cmd = 'orca plugin install davide97g/orchina'
  const typed = Math.round(interpolate(f, [beat(2), beat(5)], [0, cmd.length], clamp))
  const logo = usePop(0, 11)
  const out = interpolate(f, [len - 20, len], [1, 0], clamp)
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <Sea glow="rgba(155,231,216,.14)" />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const x = ((f * (2 + (i % 3)) + i * 340) % 2300) - 200
        return <Orca key={i} src={`pod-${i}.png`} size={110} style={{ position: 'absolute', left: x, top: 880 + (i % 2) * 60, opacity: 0.85 }} phase={i} />
      })}
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 34, paddingBottom: 120 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 30, scale: logo }}>
          <Orca src="pod-4.png" size={170} />
          <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 190, color: C.foam, letterSpacing: '-0.02em' }}>Orchina</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '22px 34px', borderRadius: 22, background: 'rgba(10,16,32,.85)', border: `2px solid ${C.line}`, fontFamily: '"JetBrains Mono", ui-monospace, Menlo, monospace', fontSize: 44, color: C.foam, opacity: useIn(beat(1.5), 10) }}>
          <span style={{ color: C.mist }}>$</span>
          <span>
            {cmd.slice(0, typed)}
            <span style={{ opacity: Math.floor(f / 8) % 2 ? 1 : 0 }}>▍</span>
          </span>
        </div>
        <Headline start={beat(5)} size={56} style={{ fontFamily: BODY, fontWeight: 700, color: C.gold }}>
          orchina.davideghiotto.it
        </Headline>
        <div style={{ display: 'flex', gap: 16, opacity: useIn(beat(6), 12) }}>
          <Chip color={C.mint}>Free</Chip>
          <Chip color={C.mint}>Open source</Chip>
          <Chip color={C.mint}>Runs locally</Chip>
          <Chip color={C.mint}>Claude · Codex · Cursor</Chip>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
