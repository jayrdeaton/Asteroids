import { circleVsCircle, resolveCircleCollision } from '@tastic/physics'

import { ASTEROID_BOUNCE_RESTITUTION, BULLET_RADIUS } from '@/constants/game'
import type { AsteroidState, BulletState, ShipState } from '@/engine/types'

export function bulletHitsAsteroid(bullet: BulletState, asteroid: AsteroidState): boolean {
  return circleVsCircle({ position: bullet.position, radius: BULLET_RADIUS }, { position: asteroid.position, radius: asteroid.radius }).hit
}

export function bulletHitsShip(bullet: BulletState, ship: ShipState, shipRadius: number): boolean {
  return circleVsCircle({ position: bullet.position, radius: BULLET_RADIUS }, { position: ship.position, radius: shipRadius }).hit
}

export function shipHitsAsteroid(ship: ShipState, shipRadius: number, asteroid: AsteroidState): boolean {
  return circleVsCircle({ position: ship.position, radius: shipRadius }, { position: asteroid.position, radius: asteroid.radius }).hit
}

export function shipHitsShip(a: ShipState, b: ShipState, shipRadius: number): boolean {
  return circleVsCircle({ position: a.position, radius: shipRadius }, { position: b.position, radius: shipRadius }).hit
}

// Elastic, momentum-conserving bounce — asteroid-vs-asteroid only, purely cosmetic. Ship-involved
// collisions deliberately don't get this treatment; see tick.ts for why (a hazard hit leading to
// respawn shouldn't also get a physics deflection the instant before).
export function bounceAsteroids(a: AsteroidState, b: AsteroidState): { a: AsteroidState; b: AsteroidState } {
  const result = resolveCircleCollision({ position: a.position, velocity: a.velocity }, { position: b.position, velocity: b.velocity }, a.radius + b.radius, ASTEROID_BOUNCE_RESTITUTION)
  return {
    a: { ...a, position: result.a.position, velocity: result.a.velocity },
    b: { ...b, position: result.b.position, velocity: result.b.velocity }
  }
}
