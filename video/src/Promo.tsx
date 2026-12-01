import React from 'react'
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Audio } from '@remotion/media'
import { beat } from './common'
import { Card, Dials, End, Hook, Logo, Money, Orbit, Pod, Problem } from './scenes'

// Scenes in beats (8 beats ≈ 3.9 s at 123 BPM): each cut lands on a bar.
const PLAN: [React.FC<{ len: number }>, number][] = [
  [Hook, 8],
  [Problem, 8],
  [Logo, 8],
  [Dials, 16],
  [Orbit, 12],
  [Money, 12],
  [Pod, 8],
  [Card, 8],
  [End, 12]
]

export const PROMO_FRAMES = beat(PLAN.reduce((a, [, b]) => a + b, 0))

const WHOOSH = 'https://remotion.media/whoosh.wav'

export const Promo: React.FC = () => {
  const f = useCurrentFrame()
  let at = 0
  const cuts: number[] = []
  const scenes = PLAN.map(([S, beats], i) => {
    const from = beat(at)
    const len = beat(at + beats) - from
    at += beats
    if (i > 0) cuts.push(from)
    return (
      <Sequence key={i} from={from} durationInFrames={len}>
        <S len={len} />
      </Sequence>
    )
  })
  const fadeOut = interpolate(f, [PROMO_FRAMES - 45, PROMO_FRAMES], [0.55, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill style={{ background: '#070b16' }}>
      {scenes}
      {/* music trimmed so its first beat is frame 0 */}
      <Audio src={staticFile('music.mp3')} trimBefore={23} volume={fadeOut} />
      {cuts.map((c) => (
        <Sequence key={c} from={c - 6} durationInFrames={30}>
          <Audio src={WHOOSH} volume={0.35} />
        </Sequence>
      ))}
      {/* the ×29 lands, a session is closed, a task is launched */}
      <Sequence from={beat(6)} durationInFrames={40}>
        <Audio src="https://remotion.media/ding.wav" volume={0.4} />
      </Sequence>
      {[2.5, 3.3, 5.3].map((b) => (
        <Sequence key={b} from={beat(8 + 8 + 8 + 16 + 12 + 12 + b)} durationInFrames={15}>
          <Audio src="https://remotion.media/mouse-click.wav" volume={0.6} />
        </Sequence>
      ))}
    </AbsoluteFill>
  )
}
