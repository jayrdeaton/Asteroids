import { add, scale } from '@tastic/core/math'
import { circleVsCircle } from '@tastic/physics'

import { BULLET_SPEED, BULLET_TTL_TICKS, FIRE_COOLDOWN_TICKS, MAX_BULLETS_PER_SHIP, SHIP_RADIUS } from '@/constants/game'
import { spawnWaveAsteroids, splitAsteroid } from '@/engine/asteroids'
import { bounceAsteroids, bulletHitsAsteroid, bulletHitsShip, shipHitsAsteroid, shipHitsShip } from '@/engine/collisions'
import { direction, integrateShip, respawnShip } from '@/engine/ships'
import type { AsteroidsGameState, AsteroidState, BulletState, HeldControls, Player, ShipState } from '@/engine/types'
import { wrap } from '@/engine/wrap'

const OTHER_PLAYER: Record<Player, Player> = { 1: 2, 2: 1 }
const PLAYERS: Player[] = [1, 2]

const ASTEROID_SCORE = { large: 20, medium: 50, small: 100 } as const

function wrapPosition(v: { x: number; y: number }, boardWidth: number, boardHeight: number) {
  return { x: wrap(v.x, 0, boardWidth), y: wrap(v.y, 0, boardHeight) }
}

// tickGame(state, held, dt): the single per-frame pipeline, ordered per the plan: integrate
// movement -> wrap edges -> collision detection/resolution (mode-gated) -> asteroid-split-on-hit ->
// life/score bookkeeping (mode-gated) -> cleanup. Pure: never mutates `state` itself, only local
// scratch copies, so the same (state, held, dt) always produces the same output.
export function tickGame(state: AsteroidsGameState, held: HeldControls, dt: number): AsteroidsGameState {
  if (state.phase !== 'playing') return state

  const tick = state.tick + 1
  const { boardWidth, boardHeight, mode } = state

  // 1. Integrate movement (ship rotate/thrust, then everyone's position by their own velocity)
  const ships: Record<Player, ShipState> = {
    1: integrateShip(state.ships[1], held[1], dt),
    2: integrateShip(state.ships[2], held[2], dt)
  }
  let asteroids: AsteroidState[] = state.asteroids.map((a) => ({ ...a, position: add(a.position, scale(a.velocity, dt)), spinAngle: a.spinAngle + a.spinRate * dt }))
  let bullets: BulletState[] = state.bullets.map((b) => ({ ...b, position: add(b.position, scale(b.velocity, dt)) }))

  // Firing — checked here (not in integrateShip) since it creates a new entity rather than
  // mutating the ship's own motion. A freshly-fired bullet is included in this same tick's
  // collision pass below, so a point-blank shot registers immediately rather than one frame late.
  for (const player of PLAYERS) {
    const ship = ships[player]
    if (!ship.alive || !held[player].has('fire') || tick < ship.fireCooldownUntilTick) continue
    const ownBullets = bullets.filter((b) => b.ownerId === player).length
    if (ownBullets >= MAX_BULLETS_PER_SHIP) continue

    const dir = direction(ship.angle)
    bullets = [
      ...bullets,
      {
        id: `bullet-${tick}-${player}`,
        ownerId: player,
        position: add(ship.position, scale(dir, SHIP_RADIUS + 2)),
        velocity: add(ship.velocity, scale(dir, BULLET_SPEED)),
        expiresAtTick: tick + BULLET_TTL_TICKS
      }
    ]
    ships[player] = { ...ship, fireCooldownUntilTick: tick + FIRE_COOLDOWN_TICKS }
  }

  // 2. Wrap edges — every entity lives on a torus, bullets included (so a shot that would have hit
  // a since-wrapped asteroid still can, rather than sailing off into never-rendered coordinates).
  ships[1] = { ...ships[1], position: wrapPosition(ships[1].position, boardWidth, boardHeight) }
  ships[2] = { ...ships[2], position: wrapPosition(ships[2].position, boardWidth, boardHeight) }
  asteroids = asteroids.map((a) => ({ ...a, position: wrapPosition(a.position, boardWidth, boardHeight) }))
  bullets = bullets.map((b) => ({ ...b, position: wrapPosition(b.position, boardWidth, boardHeight) }))

  // 3. Collision detection/resolution (mode-gated) + asteroid-split-on-hit
  const consumedBulletIds = new Set<string>()
  const destroyedAsteroidIds = new Set<string>()
  const spawnedFromSplits: AsteroidState[] = []
  const hazardHits = new Set<Player>()
  let scoreGain = 0

  // Bullet vs asteroid — always checked, both modes
  for (const bullet of bullets) {
    if (consumedBulletIds.has(bullet.id)) continue
    for (const asteroid of asteroids) {
      if (destroyedAsteroidIds.has(asteroid.id)) continue
      if (!bulletHitsAsteroid(bullet, asteroid)) continue
      consumedBulletIds.add(bullet.id)
      destroyedAsteroidIds.add(asteroid.id)
      scoreGain += ASTEROID_SCORE[asteroid.tier]
      spawnedFromSplits.push(...splitAsteroid(asteroid, tick * 97 + spawnedFromSplits.length + 1))
      break
    }
  }

  // Bullet vs ship — Competitive only; Cooperative has no friendly fire, so a teammate's bullet
  // simply passes through (recommended in the plan; the locked decision only named ship-to-ship
  // collisions explicitly, but extending "never damage each other" to bullets too is the
  // consistent reading — worth Jay's confirmation on first playtest).
  if (mode === 'competitive') {
    for (const bullet of bullets) {
      if (consumedBulletIds.has(bullet.id)) continue
      const targetPlayer = OTHER_PLAYER[bullet.ownerId]
      const target = ships[targetPlayer]
      if (!target.alive || tick < target.invulnerableUntilTick) continue
      if (!bulletHitsShip(bullet, target, SHIP_RADIUS)) continue
      consumedBulletIds.add(bullet.id)
      hazardHits.add(targetPlayer)
    }
  }

  // Ship vs ship — Competitive only, skipped entirely in Cooperative (never damage each other).
  // Each ship's own invulnerability protects only that ship, not both parties in the pair.
  if (mode === 'competitive' && ships[1].alive && ships[2].alive && shipHitsShip(ships[1], ships[2], SHIP_RADIUS)) {
    if (tick >= ships[1].invulnerableUntilTick) hazardHits.add(1)
    if (tick >= ships[2].invulnerableUntilTick) hazardHits.add(2)
  }

  // Ship vs asteroid — always checked, both modes (asteroids are a shared hazard regardless of
  // mode). Classic-Asteroids behavior: ramming an asteroid costs the ship a life but leaves the
  // asteroid itself untouched — only a bullet hit destroys/splits one.
  for (const player of PLAYERS) {
    const ship = ships[player]
    if (!ship.alive || tick < ship.invulnerableUntilTick) continue
    for (const asteroid of asteroids) {
      if (destroyedAsteroidIds.has(asteroid.id)) continue
      if (shipHitsAsteroid(ship, SHIP_RADIUS, asteroid)) {
        hazardHits.add(player)
        break
      }
    }
  }

  // Remove destroyed asteroids/consumed bullets, add split children
  asteroids = asteroids.filter((a) => !destroyedAsteroidIds.has(a.id)).concat(spawnedFromSplits)
  bullets = bullets.filter((b) => !consumedBulletIds.has(b.id))

  // Asteroid vs asteroid — elastic bounce, cosmetic only, both modes. O(n^2) over a small field.
  for (let i = 0; i < asteroids.length; i += 1) {
    for (let j = i + 1; j < asteroids.length; j += 1) {
      if (!circleVsCircle({ position: asteroids[i].position, radius: asteroids[i].radius }, { position: asteroids[j].position, radius: asteroids[j].radius }).hit) continue
      const bounced = bounceAsteroids(asteroids[i], asteroids[j])
      asteroids[i] = bounced.a
      asteroids[j] = bounced.b
    }
  }

  // 4. Life/score bookkeeping (mode-gated) — apply at most one hazard hit per ship this tick
  let sharedLives = state.sharedLives
  for (const player of hazardHits) {
    const ship = ships[player]
    if (mode === 'competitive') {
      const lives = ship.lives - 1
      ships[player] = lives > 0 ? respawnShip({ ...ship, lives }, player, boardWidth, boardHeight, tick) : { ...ship, lives: 0, alive: false }
    } else {
      sharedLives = Math.max(0, (sharedLives ?? 0) - 1)
      ships[player] = sharedLives > 0 ? respawnShip(ship, player, boardWidth, boardHeight, tick) : { ...ship, alive: false }
    }
  }

  const score = state.score + scoreGain
  let wave = state.wave

  // Field cleared: Cooperative advances to a harder wave; Competitive just replenishes the same
  // baseline field so a cleared arena doesn't stall a PvP match (a judgment call — the locked
  // decisions didn't specify Competitive's empty-field behavior). Skipped if the shared pool ran
  // out this same tick — the run is over, don't spawn a wave nobody can play.
  const coopGameOver = mode === 'cooperative' && sharedLives === 0
  if (asteroids.length === 0 && !coopGameOver) {
    if (mode === 'cooperative') {
      wave += 1
      asteroids = spawnWaveAsteroids(wave, boardWidth, boardHeight, [ships[1].position, ships[2].position], tick)
    } else {
      asteroids = spawnWaveAsteroids(1, boardWidth, boardHeight, [ships[1].position, ships[2].position], tick)
    }
  }

  // 5. Outcome check
  // Widened explicitly — `state.phase` was narrowed to the literal 'playing' by the early-return
  // guard at the top of this function, so an inferred `let phase = state.phase` would reject the
  // 'roundOver' assignments below.
  let phase: AsteroidsGameState['phase'] = state.phase
  let outcome = state.outcome
  if (mode === 'competitive') {
    const p1Dead = !ships[1].alive
    const p2Dead = !ships[2].alive
    if (p1Dead || p2Dead) {
      phase = 'roundOver'
      outcome = p1Dead && p2Dead ? { type: 'draw' } : { type: 'win', winner: p1Dead ? 2 : 1 }
    }
  } else if (sharedLives === 0) {
    phase = 'roundOver'
    outcome = { type: 'gameOver' }
  }

  // 6. Cleanup — drop expired bullets last
  bullets = bullets.filter((b) => b.expiresAtTick > tick)

  return { ...state, tick, ships, asteroids, bullets, wave, sharedLives, score, phase, outcome }
}
