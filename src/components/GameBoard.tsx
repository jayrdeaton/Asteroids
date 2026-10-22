import { Canvas, Circle, Group, Path, Skia, type SkPath } from '@shopify/react-native-skia'
import { useMemo } from 'react'

import Starfield from '@/components/Starfield'
import { BULLET_RADIUS, SHIP_RADIUS } from '@/constants/game'
import { seededRandom } from '@/engine/asteroids'
import type { AsteroidsGameState, AsteroidState, ShipState } from '@/engine/types'

export interface GameBoardProps {
  state: AsteroidsGameState
  width: number
  height: number
  seed?: number
}

function asteroidPath(radius: number, polygonSeed: number): SkPath {
  const rand = seededRandom(polygonSeed)
  const points = 10
  const path = Skia.PathBuilder.Make()
  for (let i = 0; i <= points; i += 1) {
    const angle = (i / points) * Math.PI * 2
    const r = radius * (0.72 + rand() * 0.32)
    const x = Math.cos(angle) * r
    const y = Math.sin(angle) * r
    if (i === 0) path.moveTo(x, y)
    else path.lineTo(x, y)
  }
  path.close()
  return path.detach()
}

function AsteroidShape({ asteroid }: { asteroid: AsteroidState }) {
  const path = useMemo(() => asteroidPath(asteroid.radius, asteroid.polygonSeed), [asteroid.radius, asteroid.polygonSeed])

  return (
    <Group transform={[{ translateX: asteroid.position.x }, { translateY: asteroid.position.y }, { rotate: asteroid.spinAngle }]}>
      <Path path={path} color='#87868f' style='fill' />
      <Path path={path} color='#c7c6ce' style='stroke' strokeWidth={1.5} />
    </Group>
  )
}

function shipPath(radius: number): SkPath {
  const path = Skia.PathBuilder.Make()
  path.moveTo(0, -radius)
  path.lineTo(radius * 0.7, radius * 0.8)
  path.lineTo(0, radius * 0.4)
  path.lineTo(-radius * 0.7, radius * 0.8)
  path.close()
  return path.detach()
}

function ShipShape({ ship, tick }: { ship: ShipState; tick: number }) {
  const path = useMemo(() => shipPath(SHIP_RADIUS), [])

  if (!ship.alive) return null

  const blinking = tick < ship.invulnerableUntilTick
  const opacity = blinking && Math.floor(tick / 4) % 2 === 0 ? 0.3 : 1

  return (
    <Group transform={[{ translateX: ship.position.x }, { translateY: ship.position.y }, { rotate: ship.angle }]} opacity={opacity}>
      <Path path={path} color={ship.color} style='fill' />
    </Group>
  )
}

// The single shared gameplay canvas — one fixed orientation, both ships and all asteroids always
// visible to both players (see the plan's "shared board, split zones" decision). Only the HUD
// overlay, not this board, ever counter-rotates for the far player.
//
// Starfield is composed directly here (not as a separate SpaceBackground + second SkiaGate) —
// mounting two simultaneous SkiaGate/WithSkiaWeb instances on one screen was observed to crash on
// web during development; keeping one instance per screen sidesteps it regardless of root cause.
//
// Canvas's `style` MUST be a single flat object, never an array (e.g. `[styles.fill, {width,
// height}]`) — on web, an array here throws "Failed to set an indexed property [0] on
// CSSStyleDeclaration" from deep inside Skia's own Canvas implementation (confirmed via extensive
// bisection: identical content, only the array-vs-object style shape differed between a crashing
// and a working repro). Width/height are folded into the object below instead.
export default function GameBoard({ state, width, height, seed }: GameBoardProps) {
  return (
    <Canvas style={{ position: 'absolute', left: 0, top: 0, width, height }} pointerEvents='none'>
      <Starfield width={width} height={height} seed={seed} />

      {state.asteroids.map((asteroid) => (
        <AsteroidShape key={asteroid.id} asteroid={asteroid} />
      ))}
      {state.bullets.map((bullet) => (
        <Circle key={bullet.id} cx={bullet.position.x} cy={bullet.position.y} r={BULLET_RADIUS} color='#ffe066' />
      ))}
      <ShipShape ship={state.ships[1]} tick={state.tick} />
      <ShipShape ship={state.ships[2]} tick={state.tick} />
    </Canvas>
  )
}
