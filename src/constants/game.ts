import type { AsteroidTier } from '@/engine/types'

// All speed/accel constants are "per nominal 60fps frame" (dt ≈ 1 for one such frame, per
// @tastic/core's computeClampedDt convention) — tick.ts multiplies every one of these by dt.

export const ROTATION_SPEED = 0.075 // radians/frame (~4.3 rad/s)
export const THRUST_ACCEL = 0.12
export const MAX_SHIP_SPEED = 6
export const SHIP_RADIUS = 12
export const BULLET_RADIUS = 2
export const BULLET_SPEED = 9
export const BULLET_TTL_TICKS = 60
export const MAX_BULLETS_PER_SHIP = 4
export const FIRE_COOLDOWN_TICKS = 12
export const RESPAWN_INVULNERABLE_TICKS = 120

export const STARTING_LIVES = 3
export const STARTING_SHARED_LIVES = 5

export const ASTEROID_RADII: Record<AsteroidTier, number> = { large: 46, medium: 26, small: 13 }
// Classic arcade convention: smaller asteroids are worth more, since they're harder to hit
export const ASTEROID_SCORE: Record<AsteroidTier, number> = { large: 20, medium: 50, small: 100 }
export const ASTEROID_SPEED_RANGE: Record<AsteroidTier, [number, number]> = {
  large: [0.4, 1.2],
  medium: [0.8, 2.0],
  small: [1.4, 3.0]
}
export const ASTEROID_BOUNCE_RESTITUTION = 0.9
export const BASE_WAVE_ASTEROID_COUNT = 4
export const MIN_SPAWN_DISTANCE_FROM_SHIPS = 140
export const MAX_SPAWN_ATTEMPTS = 20
export const WAVE_SPEED_SCALE_PER_WAVE = 0.15
