import type { Vec2 } from '@tastic/core/math'

import { ASTEROID_RADII, ASTEROID_SPEED_RANGE, BASE_WAVE_ASTEROID_COUNT, MAX_SPAWN_ATTEMPTS, MIN_SPAWN_DISTANCE_FROM_SHIPS, WAVE_SPEED_SCALE_PER_WAVE } from '@/constants/game'
import type { AsteroidState, AsteroidTier } from '@/engine/types'

// Mulberry32 seeded PRNG, ported from SpaceBackground.tsx (originally HexFleet's) — deterministic
// asteroid shapes/spawns from a seed rather than Math.random(), so tests can assert exact output.
export function seededRandom(seed: number) {
  let s = seed | 0
  return function random() {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function randomVelocity(rand: () => number, speedRange: [number, number]): Vec2 {
  const angle = rand() * Math.PI * 2
  const speed = speedRange[0] + rand() * (speedRange[1] - speedRange[0])
  return { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed }
}

// `id` and `polygonSeed` are supplied by the caller (not derived from module-level mutable state),
// so every function in this file stays a pure, deterministic function of its inputs — trivially
// testable, and safe to call from tick.ts without worrying about cross-call ordering.
export function createAsteroid(tier: AsteroidTier, position: Vec2, velocity: Vec2, id: string, polygonSeed: number): AsteroidState {
  const rand = seededRandom(polygonSeed)
  return {
    id,
    position,
    velocity,
    radius: ASTEROID_RADII[tier],
    tier,
    spinAngle: 0,
    spinRate: (rand() - 0.5) * 0.05,
    polygonSeed
  }
}

// Spawns a fresh baseline field of large asteroids for the given wave, rejection-sampling each
// position away from `avoid` (ship spawn points) so a new/respawned ship doesn't start on top of
// one. `seed` must be unique per call within a game (tick.ts derives it from the tick counter) —
// every id/polygonSeed this function hands out is derived from it plus the wave/index, so two calls
// with the same seed would collide; the caller owns uniqueness, not this module.
export function spawnWaveAsteroids(wave: number, boardWidth: number, boardHeight: number, avoid: Vec2[], seed: number): AsteroidState[] {
  const rand = seededRandom(seed)
  const count = BASE_WAVE_ASTEROID_COUNT + (wave - 1) * 2
  const asteroids: AsteroidState[] = []

  for (let i = 0; i < count; i += 1) {
    let position: Vec2 = { x: 0, y: 0 }
    for (let attempt = 0; attempt < MAX_SPAWN_ATTEMPTS; attempt += 1) {
      position = { x: rand() * boardWidth, y: rand() * boardHeight }
      const tooClose = avoid.some((p) => Math.hypot(p.x - position.x, p.y - position.y) < MIN_SPAWN_DISTANCE_FROM_SHIPS)
      if (!tooClose) break
    }
    const [minSpeed, maxSpeed] = ASTEROID_SPEED_RANGE.large
    const speedScale = 1 + (wave - 1) * WAVE_SPEED_SCALE_PER_WAVE
    const velocity = randomVelocity(rand, [minSpeed * speedScale, maxSpeed * speedScale])
    asteroids.push(createAsteroid('large', position, velocity, `ast-w${wave}-${i}-${seed}`, seed + i + 1))
  }

  return asteroids
}

const CHILD_TIER: Record<AsteroidTier, AsteroidTier | null> = { large: 'medium', medium: 'small', small: null }

// large -> 2 medium -> 2 small -> destroyed (returns []). Children inherit the parent's heading,
// fanned out by a random offset, and move faster than the parent — classic arcade convention.
export function splitAsteroid(asteroid: AsteroidState, splitSeed: number): AsteroidState[] {
  const childTier = CHILD_TIER[asteroid.tier]
  if (!childTier) return []

  const rand = seededRandom(splitSeed)
  const baseAngle = Math.atan2(asteroid.velocity.y, asteroid.velocity.x)
  const speed = Math.hypot(asteroid.velocity.x, asteroid.velocity.y) * 1.4 + 0.5

  return [0, 1].map((i) => {
    const angleOffset = (rand() * 0.6 + 0.3) * (i === 0 ? 1 : -1)
    const angle = baseAngle + angleOffset
    const velocity: Vec2 = { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed }
    return createAsteroid(childTier, asteroid.position, velocity, `${asteroid.id}-${i}`, splitSeed + i + 1)
  })
}
