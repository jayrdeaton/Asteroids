import { STARTING_LIVES, STARTING_SHARED_LIVES } from '@/constants/game'
import { spawnWaveAsteroids } from '@/engine/asteroids'
import { shipHomePosition } from '@/engine/ships'
import type { AsteroidsGameState, GameMode, Player, ShipState } from '@/engine/types'

// A fresh ship at match start gets the same brief invulnerability a respawn would, so spawning
// directly on top of a just-generated asteroid isn't an instant, unavoidable death.
const RESPAWN_GRACE_TICKS = 90

function createShip(player: Player, boardWidth: number, boardHeight: number, color: string): ShipState {
  return {
    position: shipHomePosition(player, boardWidth, boardHeight),
    velocity: { x: 0, y: 0 },
    angle: 0,
    alive: true,
    lives: STARTING_LIVES,
    invulnerableUntilTick: RESPAWN_GRACE_TICKS,
    fireCooldownUntilTick: 0,
    color
  }
}

export function createInitialState(mode: GameMode, boardWidth: number, boardHeight: number, colors: Record<Player, string>): AsteroidsGameState {
  const ships: Record<Player, ShipState> = {
    1: createShip(1, boardWidth, boardHeight, colors[1]),
    2: createShip(2, boardWidth, boardHeight, colors[2])
  }

  const asteroids = spawnWaveAsteroids(1, boardWidth, boardHeight, [ships[1].position, ships[2].position], 1)

  return {
    mode,
    phase: 'playing',
    tick: 0,
    boardWidth,
    boardHeight,
    ships,
    asteroids,
    bullets: [],
    wave: 1,
    sharedLives: mode === 'cooperative' ? STARTING_SHARED_LIVES : null,
    score: 0,
    outcome: null
  }
}
