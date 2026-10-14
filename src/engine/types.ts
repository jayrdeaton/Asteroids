import type { Vec2 } from '@tastic/core/math'

export type Player = 1 | 2
export type GameMode = 'competitive' | 'cooperative'
export type AsteroidTier = 'large' | 'medium' | 'small'
export type ControlAction = 'rotateCW' | 'rotateCCW' | 'thrust' | 'fire'

export interface ShipState {
  position: Vec2
  velocity: Vec2
  // Radians. 0 = facing screen "up" (-y); increases clockwise. See direction() in ships.ts.
  angle: number
  alive: boolean
  lives: number
  invulnerableUntilTick: number
  fireCooldownUntilTick: number
  color: string
}

export interface AsteroidState {
  id: string
  position: Vec2
  velocity: Vec2
  radius: number
  tier: AsteroidTier
  spinAngle: number
  spinRate: number
  // Seeds the jagged polygon silhouette the renderer derives from this asteroid — kept stable for
  // the asteroid's lifetime so its shape doesn't change frame to frame.
  polygonSeed: number
}

export interface BulletState {
  id: string
  ownerId: Player
  position: Vec2
  velocity: Vec2
  expiresAtTick: number
}

export type MatchOutcome = { type: 'win'; winner: Player } | { type: 'draw' } | { type: 'gameOver' } | null

export interface AsteroidsGameState {
  mode: GameMode
  phase: 'playing' | 'roundOver'
  tick: number
  boardWidth: number
  boardHeight: number
  ships: Record<Player, ShipState>
  asteroids: AsteroidState[]
  bullets: BulletState[]
  // Cooperative only — advances each time the field is cleared. Unused (stays 1) in Competitive.
  wave: number
  // Cooperative only — the shared pool both ships draw from. Null in Competitive, where each ship
  // tracks its own `lives` instead.
  sharedLives: number | null
  score: number
  outcome: MatchOutcome
}

export type HeldControls = Record<Player, Set<ControlAction>>
