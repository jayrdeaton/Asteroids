import type { Transforms3d } from '@shopify/react-native-skia'
import { Circle, Fill, Group } from '@shopify/react-native-skia'
import { useEffect, useMemo } from 'react'
import { Easing, useDerivedValue, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'

interface Props {
  width: number
  height: number
  seed?: number
}

interface StarDef {
  x: number
  y: number
  r: number
  color: string
}

// Ported from HexFleet's SpaceBackground.tsx — Mulberry32 seeded PRNG, deterministic star fields per seed
function seededRandom(seed: number) {
  let s = seed | 0
  return function () {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function generateStars(width: number, height: number, count: number, radiusRange: [number, number], opacityRange: [number, number], seed: number, palette: [number, number, number][]): StarDef[] {
  const rand = seededRandom(seed)
  return Array.from({ length: count }, () => {
    const x = rand() * width
    const y = rand() * height
    const r = radiusRange[0] + rand() * (radiusRange[1] - radiusRange[0])
    const alpha = opacityRange[0] + rand() * (opacityRange[1] - opacityRange[0])
    const [red, green, blue] = palette[Math.floor(rand() * palette.length)]
    return { x, y, r, color: `rgba(${red},${green},${blue},${alpha.toFixed(2)})` }
  })
}

// Color palettes per star layer
const PALETTE_TINY: [number, number, number][] = [
  [220, 230, 255],
  [255, 255, 255],
  [200, 220, 255]
]
const PALETTE_MED: [number, number, number][] = [
  [255, 255, 255],
  [220, 230, 255],
  [255, 250, 230]
]
const PALETTE_BRIGHT: [number, number, number][] = [
  [255, 255, 255],
  [180, 210, 255],
  [255, 245, 200],
  [255, 255, 220]
]

// Decorative starfield content — Fill + 3 drifting star layers, ported from HexFleet's
// SpaceBackground.tsx with the dormant fog/farground image system stripped out (that branch never
// fired in HexFleet either, since its MAPS config array was always empty in production).
//
// Deliberately NOT wrapped in its own <Canvas> — mounting two independent SkiaGate/WithSkiaWeb
// instances on the same screen crashes on web ("Failed to set an indexed property [0] on
// CSSStyleDeclaration", confirmed via bisection down to two bare <SkiaGate> calls with zero other
// content). SpaceBackground.tsx wraps this in its own Canvas for screens with nothing else Skia
// related (e.g. the title screen); GameBoard.tsx composes it directly inside its own single Canvas
// alongside the game entities, so /game only ever mounts one Skia host.
export default function Starfield({ width, height, seed = 0 }: Props) {
  const stars1 = useMemo(() => generateStars(width, height, 100, [0.5, 1.0], [0.12, 0.38], seed * 1, PALETTE_TINY), [width, height, seed])
  const stars2 = useMemo(() => generateStars(width, height, 40, [1.0, 2.0], [0.28, 0.58], seed * 3, PALETTE_MED), [width, height, seed])
  const stars3 = useMemo(() => generateStars(width, height, 12, [1.5, 3.0], [0.6, 1.0], seed * 7, PALETTE_BRIGHT), [width, height, seed])

  // Star oscillation driver — t goes 0→1 over 120s, repeating
  const t = useSharedValue(0)

  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 120_000, easing: Easing.linear }), -1)
  }, [t])

  // Each star layer oscillates at a different frequency and amplitude
  const star1Transform = useDerivedValue<Transforms3d>(() => [{ translateX: Math.sin(t.value * Math.PI * 2) * 15 }, { translateY: Math.sin(t.value * Math.PI * 2 + 0.8) * 8 }])
  const star2Transform = useDerivedValue<Transforms3d>(() => [{ translateX: Math.sin(t.value * Math.PI * 2 * 1.3 + 0.5) * 25 }, { translateY: Math.sin(t.value * Math.PI * 2 * 1.3 + 1.3) * 12 }])
  const star3Transform = useDerivedValue<Transforms3d>(() => [{ translateX: Math.sin(t.value * Math.PI * 2 * 1.8 + 1.0) * 40 }, { translateY: Math.sin(t.value * Math.PI * 2 * 1.8 + 2.1) * 20 }])

  return (
    <>
      <Fill color='#070d18' />

      {/* Star layer 1 — tiny, dim, barely drifting */}
      <Group transform={star1Transform}>
        {stars1.map((s, i) => (
          <Circle key={i} cx={s.x} cy={s.y} r={s.r} color={s.color} />
        ))}
      </Group>

      {/* Star layer 2 — medium brightness, moderate drift */}
      <Group transform={star2Transform}>
        {stars2.map((s, i) => (
          <Circle key={i} cx={s.x} cy={s.y} r={s.r} color={s.color} />
        ))}
      </Group>

      {/* Star layer 3 — bright, sparse, most visible motion */}
      <Group transform={star3Transform}>
        {stars3.map((s, i) => (
          <Circle key={i} cx={s.x} cy={s.y} r={s.r} color={s.color} />
        ))}
      </Group>
    </>
  )
}
