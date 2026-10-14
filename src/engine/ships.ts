import { add, scale, type Vec2 } from '@tastic/core/math'
import { clampSpeed } from '@tastic/physics'

import { MAX_SHIP_SPEED, RESPAWN_INVULNERABLE_TICKS, ROTATION_SPEED, THRUST_ACCEL } from '@/constants/game'
import type { ControlAction, Player, ShipState } from '@/engine/types'

// angle 0 = up (-y), increasing clockwise on screen — see ShipState.angle's own doc comment.
export function direction(angle: number): Vec2 {
  return { x: Math.sin(angle), y: -Math.cos(angle) }
}

// Per-tick rotation/thrust integration for one ship. Deliberately never calls @tastic/physics'
// applyFriction — authentic Asteroids drift is frictionless once thrust stops.
export function integrateShip(ship: ShipState, held: Set<ControlAction>, dt: number): ShipState {
  if (!ship.alive) return ship

  let angle = ship.angle
  if (held.has('rotateCW')) angle += ROTATION_SPEED * dt
  if (held.has('rotateCCW')) angle -= ROTATION_SPEED * dt

  let velocity = ship.velocity
  if (held.has('thrust')) {
    velocity = clampSpeed(add(velocity, scale(direction(angle), THRUST_ACCEL * dt)), MAX_SHIP_SPEED)
  }

  const position = add(ship.position, scale(velocity, dt))

  return { ...ship, angle, position, velocity }
}

// Fixed per-player spawn point: P1 toward the physical bottom half, P2 toward the top — matches
// each player's own control-zone half (see ShipControls.tsx), so a fresh/respawned ship starts on
// its own side of the shared board.
export function shipHomePosition(player: Player, boardWidth: number, boardHeight: number): Vec2 {
  return player === 1 ? { x: boardWidth / 2, y: boardHeight * 0.75 } : { x: boardWidth / 2, y: boardHeight * 0.25 }
}

export function respawnShip(ship: ShipState, player: Player, boardWidth: number, boardHeight: number, tick: number): ShipState {
  return {
    ...ship,
    position: shipHomePosition(player, boardWidth, boardHeight),
    velocity: { x: 0, y: 0 },
    angle: 0,
    invulnerableUntilTick: tick + RESPAWN_INVULNERABLE_TICKS
  }
}
