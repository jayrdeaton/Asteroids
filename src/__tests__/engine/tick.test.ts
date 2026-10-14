import { createAsteroid } from '@/engine/asteroids'
import { createInitialState } from '@/engine/createInitialState'
import { tickGame } from '@/engine/tick'
import type { AsteroidsGameState, ControlAction, HeldControls, Player, ShipState } from '@/engine/types'

const COLORS = { 1: '#ff0000', 2: '#00ff00' }
const BOARD_W = 800
const BOARD_H = 600

function held(overrides: Partial<Record<Player, ControlAction[]>> = {}): HeldControls {
  return {
    1: new Set(overrides[1] ?? []),
    2: new Set(overrides[2] ?? [])
  }
}

function baseShip(overrides: Partial<ShipState> = {}): ShipState {
  return {
    position: { x: 400, y: 300 },
    velocity: { x: 0, y: 0 },
    angle: 0,
    alive: true,
    lives: 3,
    invulnerableUntilTick: 0,
    fireCooldownUntilTick: 0,
    color: '#fff',
    ...overrides
  }
}

function stateWith(overrides: Partial<AsteroidsGameState>): AsteroidsGameState {
  return {
    mode: 'competitive',
    phase: 'playing',
    tick: 0,
    boardWidth: BOARD_W,
    boardHeight: BOARD_H,
    ships: { 1: baseShip(), 2: baseShip({ position: { x: 400, y: 100 } }) },
    asteroids: [],
    bullets: [],
    wave: 1,
    sharedLives: null,
    score: 0,
    outcome: null,
    ...overrides
  }
}

describe('tickGame — movement', () => {
  it('does not move a ship with no input', () => {
    const state = stateWith({})
    const next = tickGame(state, held(), 1)
    expect(next.ships[1].position).toEqual(state.ships[1].position)
  })

  it('rotates a ship clockwise/counterclockwise from held input', () => {
    const state = stateWith({})
    const cw = tickGame(state, held({ 1: ['rotateCW'] }), 1)
    const ccw = tickGame(state, held({ 1: ['rotateCCW'] }), 1)
    expect(cw.ships[1].angle).toBeGreaterThan(0)
    expect(ccw.ships[1].angle).toBeLessThan(0)
  })

  it('accelerates a ship in the direction it currently faces when thrust is held', () => {
    const state = stateWith({ ships: { 1: baseShip({ angle: 0 }), 2: baseShip({ position: { x: 100, y: 100 } }) } })
    const next = tickGame(state, held({ 1: ['thrust'] }), 1)
    // angle 0 faces screen "up" (-y)
    expect(next.ships[1].velocity.y).toBeLessThan(0)
    expect(next.ships[1].velocity.x).toBeCloseTo(0, 5)
  })

  it('never applies friction — velocity persists with no thrust held', () => {
    const state = stateWith({ ships: { 1: baseShip({ velocity: { x: 2, y: 0 } }), 2: baseShip({ position: { x: 100, y: 100 } }) } })
    const next = tickGame(state, held(), 1)
    expect(next.ships[1].velocity).toEqual({ x: 2, y: 0 })
  })

  it('wraps a ship around the board edge', () => {
    const state = stateWith({ ships: { 1: baseShip({ position: { x: BOARD_W - 1, y: 300 }, velocity: { x: 5, y: 0 } }), 2: baseShip() } })
    const next = tickGame(state, held(), 1)
    expect(next.ships[1].position.x).toBeLessThan(10)
  })
})

describe('tickGame — shooting and asteroid splitting', () => {
  it('destroys a small asteroid hit by a bullet and scores it, with no children', () => {
    // A decoy asteroid keeps the field non-empty after the hit, so this doesn't also trigger the
    // "field cleared" auto-replenish branch (covered separately under tickGame — waves below).
    const target = createAsteroid('small', { x: 400, y: 200 }, { x: 0, y: 0 }, 'target', 1)
    const decoy = createAsteroid('large', { x: 50, y: 50 }, { x: 0, y: 0 }, 'decoy', 9)
    const bullet = { id: 'b1', ownerId: 1 as Player, position: { x: 400, y: 200 }, velocity: { x: 0, y: 0 }, expiresAtTick: 100 }
    const state = stateWith({ asteroids: [target, decoy], bullets: [bullet] })
    const next = tickGame(state, held(), 1)
    expect(next.asteroids.map((a) => a.id)).toEqual(['decoy'])
    expect(next.score).toBe(100)
  })

  it('splits a large asteroid into 2 mediums when hit', () => {
    const asteroid = createAsteroid('large', { x: 400, y: 200 }, { x: 0, y: 0 }, 'a1', 1)
    const bullet = { id: 'b1', ownerId: 1 as Player, position: { x: 400, y: 200 }, velocity: { x: 0, y: 0 }, expiresAtTick: 100 }
    const state = stateWith({ asteroids: [asteroid], bullets: [bullet] })
    const next = tickGame(state, held(), 1)
    expect(next.asteroids).toHaveLength(2)
    expect(next.asteroids.every((a) => a.tier === 'medium')).toBe(true)
    expect(next.score).toBe(20)
  })

  it('consumes the bullet on a hit so it cannot also hit something else', () => {
    const asteroid = createAsteroid('small', { x: 400, y: 200 }, { x: 0, y: 0 }, 'a1', 1)
    const bullet = { id: 'b1', ownerId: 1 as Player, position: { x: 400, y: 200 }, velocity: { x: 0, y: 0 }, expiresAtTick: 100 }
    const state = stateWith({ asteroids: [asteroid], bullets: [bullet] })
    const next = tickGame(state, held(), 1)
    expect(next.bullets).toHaveLength(0)
  })

  it('expires a bullet once its TTL is reached, without hitting anything', () => {
    const bullet = { id: 'b1', ownerId: 1 as Player, position: { x: 10, y: 10 }, velocity: { x: 0, y: 0 }, expiresAtTick: 1 }
    const state = stateWith({ bullets: [bullet], tick: 0 })
    const next = tickGame(state, held(), 1)
    expect(next.bullets).toHaveLength(0)
  })

  it('caps the number of simultaneous bullets per ship', () => {
    const many = Array.from({ length: 4 }, (_, i) => ({ id: `b${i}`, ownerId: 1 as Player, position: { x: 0, y: 0 }, velocity: { x: 0, y: 0 }, expiresAtTick: 1000 }))
    const state = stateWith({ bullets: many, ships: { 1: baseShip({ fireCooldownUntilTick: 0 }), 2: baseShip() } })
    const next = tickGame(state, held({ 1: ['fire'] }), 1)
    expect(next.bullets).toHaveLength(4)
  })

  it('respects the fire cooldown', () => {
    const state = stateWith({ ships: { 1: baseShip({ fireCooldownUntilTick: 50 }), 2: baseShip() } })
    const next = tickGame(state, held({ 1: ['fire'] }), 1)
    expect(next.bullets).toHaveLength(0)
  })
})

describe('tickGame — ship vs asteroid hazard', () => {
  it('costs the ship a life and leaves the asteroid untouched (classic ramming behavior)', () => {
    const asteroid = createAsteroid('large', { x: 400, y: 300 }, { x: 0, y: 0 }, 'a1', 1)
    const state = stateWith({ asteroids: [asteroid], ships: { 1: baseShip({ position: { x: 400, y: 300 }, lives: 3 }), 2: baseShip() } })
    const next = tickGame(state, held(), 1)
    expect(next.ships[1].lives).toBe(2)
    expect(next.asteroids).toHaveLength(1)
    expect(next.asteroids[0].tier).toBe('large')
  })

  it('grants brief invulnerability on respawn', () => {
    const asteroid = createAsteroid('large', { x: 400, y: 300 }, { x: 0, y: 0 }, 'a1', 1)
    const state = stateWith({ asteroids: [asteroid], ships: { 1: baseShip({ position: { x: 400, y: 300 } }), 2: baseShip() } })
    const next = tickGame(state, held(), 1)
    expect(next.ships[1].invulnerableUntilTick).toBeGreaterThan(next.tick)
  })

  it('ignores hazards while invulnerable', () => {
    const asteroid = createAsteroid('large', { x: 400, y: 300 }, { x: 0, y: 0 }, 'a1', 1)
    const state = stateWith({ asteroids: [asteroid], ships: { 1: baseShip({ position: { x: 400, y: 300 }, invulnerableUntilTick: 100 }), 2: baseShip() } })
    const next = tickGame(state, held(), 1)
    expect(next.ships[1].lives).toBe(3)
  })
})

describe('tickGame — mode gating', () => {
  it('Competitive: ship-vs-ship collision damages both ships', () => {
    const state = stateWith({
      mode: 'competitive',
      ships: { 1: baseShip({ position: { x: 400, y: 300 } }), 2: baseShip({ position: { x: 405, y: 300 } }) }
    })
    const next = tickGame(state, held(), 1)
    expect(next.ships[1].lives).toBe(2)
    expect(next.ships[2].lives).toBe(2)
  })

  it('Cooperative: ship-vs-ship collision never damages either ship', () => {
    const state = stateWith({
      mode: 'cooperative',
      sharedLives: 5,
      ships: { 1: baseShip({ position: { x: 400, y: 300 } }), 2: baseShip({ position: { x: 405, y: 300 } }) }
    })
    const next = tickGame(state, held(), 1)
    expect(next.sharedLives).toBe(5)
  })

  it('Competitive: cross-player bullets damage the other ship', () => {
    const bullet = { id: 'b1', ownerId: 1 as Player, position: { x: 400, y: 100 }, velocity: { x: 0, y: 0 }, expiresAtTick: 100 }
    const state = stateWith({ mode: 'competitive', bullets: [bullet], ships: { 1: baseShip(), 2: baseShip({ position: { x: 400, y: 100 }, lives: 3 }) } })
    const next = tickGame(state, held(), 1)
    expect(next.ships[2].lives).toBe(2)
  })

  it('Cooperative: cross-player bullets pass through harmlessly (no friendly fire)', () => {
    const bullet = { id: 'b1', ownerId: 1 as Player, position: { x: 400, y: 100 }, velocity: { x: 0, y: 0 }, expiresAtTick: 100 }
    const state = stateWith({ mode: 'cooperative', sharedLives: 5, bullets: [bullet], ships: { 1: baseShip(), 2: baseShip({ position: { x: 400, y: 100 } }) } })
    const next = tickGame(state, held(), 1)
    expect(next.sharedLives).toBe(5)
    expect(next.bullets).toHaveLength(1)
  })

  it('Cooperative: a ship-vs-asteroid hit drains the shared pool, not a per-ship count', () => {
    const asteroid = createAsteroid('large', { x: 400, y: 300 }, { x: 0, y: 0 }, 'a1', 1)
    const state = stateWith({ mode: 'cooperative', sharedLives: 5, asteroids: [asteroid], ships: { 1: baseShip({ position: { x: 400, y: 300 } }), 2: baseShip({ position: { x: 50, y: 50 } }) } })
    const next = tickGame(state, held(), 1)
    expect(next.sharedLives).toBe(4)
  })
})

describe('tickGame — end conditions', () => {
  it('Competitive: reducing one ship to 0 lives ends the match with the other ship winning', () => {
    const asteroid = createAsteroid('large', { x: 400, y: 300 }, { x: 0, y: 0 }, 'a1', 1)
    const state = stateWith({ asteroids: [asteroid], ships: { 1: baseShip({ position: { x: 400, y: 300 }, lives: 1 }), 2: baseShip() } })
    const next = tickGame(state, held(), 1)
    expect(next.phase).toBe('roundOver')
    expect(next.outcome).toEqual({ type: 'win', winner: 2 })
  })

  it('Competitive: both ships hitting 0 lives the same tick is a draw', () => {
    const state = stateWith({
      ships: { 1: baseShip({ position: { x: 400, y: 300 }, lives: 1 }), 2: baseShip({ position: { x: 405, y: 300 }, lives: 1 }) }
    })
    const next = tickGame(state, held(), 1)
    expect(next.phase).toBe('roundOver')
    expect(next.outcome).toEqual({ type: 'draw' })
  })

  it('Cooperative: the shared pool hitting 0 ends the run with no winner', () => {
    const asteroid = createAsteroid('large', { x: 400, y: 300 }, { x: 0, y: 0 }, 'a1', 1)
    const state = stateWith({ mode: 'cooperative', sharedLives: 1, asteroids: [asteroid], ships: { 1: baseShip({ position: { x: 400, y: 300 } }), 2: baseShip() } })
    const next = tickGame(state, held(), 1)
    expect(next.phase).toBe('roundOver')
    expect(next.outcome).toEqual({ type: 'gameOver' })
  })

  it('a game already in roundOver phase does not keep ticking', () => {
    const state = stateWith({ phase: 'roundOver', outcome: { type: 'win', winner: 1 } })
    const next = tickGame(state, held(), 1)
    expect(next).toBe(state)
  })
})

describe('tickGame — waves', () => {
  it('Cooperative: clearing the field advances the wave and spawns more asteroids', () => {
    const asteroid = createAsteroid('small', { x: 400, y: 200 }, { x: 0, y: 0 }, 'a1', 1)
    const bullet = { id: 'b1', ownerId: 1 as Player, position: { x: 400, y: 200 }, velocity: { x: 0, y: 0 }, expiresAtTick: 100 }
    const state = stateWith({ mode: 'cooperative', sharedLives: 5, wave: 1, asteroids: [asteroid], bullets: [bullet] })
    const next = tickGame(state, held(), 1)
    expect(next.wave).toBe(2)
    expect(next.asteroids.length).toBeGreaterThan(0)
  })

  it('Competitive: clearing the field replenishes without advancing a wave counter', () => {
    const asteroid = createAsteroid('small', { x: 400, y: 200 }, { x: 0, y: 0 }, 'a1', 1)
    const bullet = { id: 'b1', ownerId: 1 as Player, position: { x: 400, y: 200 }, velocity: { x: 0, y: 0 }, expiresAtTick: 100 }
    const state = stateWith({ mode: 'competitive', wave: 1, asteroids: [asteroid], bullets: [bullet] })
    const next = tickGame(state, held(), 1)
    expect(next.wave).toBe(1)
    expect(next.asteroids.length).toBeGreaterThan(0)
  })
})

describe('tickGame — full match via createInitialState', () => {
  it('starts with a playable field and no outcome', () => {
    const state = createInitialState('competitive', BOARD_W, BOARD_H, COLORS)
    expect(state.phase).toBe('playing')
    expect(state.asteroids.length).toBeGreaterThan(0)
    expect(state.outcome).toBeNull()
  })

  it('ticks forward without throwing across many frames with mixed input', () => {
    let state = createInitialState('cooperative', BOARD_W, BOARD_H, COLORS)
    const input = held({ 1: ['thrust', 'rotateCW', 'fire'], 2: ['thrust', 'rotateCCW', 'fire'] })
    for (let i = 0; i < 300 && state.phase === 'playing'; i += 1) {
      state = tickGame(state, input, 1)
    }
    expect(state.tick).toBeGreaterThan(0)
  })
})
