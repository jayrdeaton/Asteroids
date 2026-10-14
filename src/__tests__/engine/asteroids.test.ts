import { createAsteroid, seededRandom, spawnWaveAsteroids, splitAsteroid } from '@/engine/asteroids'

describe('seededRandom', () => {
  it('is deterministic for a given seed', () => {
    const a = seededRandom(42)
    const b = seededRandom(42)
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
  })

  it('produces different sequences for different seeds', () => {
    const a = seededRandom(1)
    const b = seededRandom(2)
    expect(a()).not.toBe(b())
  })
})

describe('splitAsteroid', () => {
  it('splits a large asteroid into 2 mediums', () => {
    const large = createAsteroid('large', { x: 100, y: 100 }, { x: 1, y: 0 }, 'a1', 1)
    const children = splitAsteroid(large, 2)
    expect(children).toHaveLength(2)
    expect(children.every((c) => c.tier === 'medium')).toBe(true)
  })

  it('splits a medium asteroid into 2 smalls', () => {
    const medium = createAsteroid('medium', { x: 100, y: 100 }, { x: 1, y: 0 }, 'a1', 1)
    const children = splitAsteroid(medium, 2)
    expect(children).toHaveLength(2)
    expect(children.every((c) => c.tier === 'small')).toBe(true)
  })

  it('destroys a small asteroid entirely (no children)', () => {
    const small = createAsteroid('small', { x: 100, y: 100 }, { x: 1, y: 0 }, 'a1', 1)
    expect(splitAsteroid(small, 2)).toEqual([])
  })

  it('children move faster than the parent', () => {
    const parent = createAsteroid('large', { x: 100, y: 100 }, { x: 1, y: 0 }, 'a1', 1)
    const parentSpeed = Math.hypot(parent.velocity.x, parent.velocity.y)
    const children = splitAsteroid(parent, 2)
    for (const child of children) {
      expect(Math.hypot(child.velocity.x, child.velocity.y)).toBeGreaterThan(parentSpeed)
    }
  })

  it('gives children unique, derived ids', () => {
    const parent = createAsteroid('large', { x: 100, y: 100 }, { x: 1, y: 0 }, 'parent-1', 1)
    const [c1, c2] = splitAsteroid(parent, 2)
    expect(c1.id).not.toBe(c2.id)
    expect(c1.id.startsWith('parent-1')).toBe(true)
  })
})

describe('spawnWaveAsteroids', () => {
  it('spawns the baseline count for wave 1', () => {
    const asteroids = spawnWaveAsteroids(1, 800, 600, [], 1)
    expect(asteroids).toHaveLength(4)
    expect(asteroids.every((a) => a.tier === 'large')).toBe(true)
  })

  it('spawns more asteroids on later waves', () => {
    const wave1 = spawnWaveAsteroids(1, 800, 600, [], 1)
    const wave3 = spawnWaveAsteroids(3, 800, 600, [], 1)
    expect(wave3.length).toBeGreaterThan(wave1.length)
  })

  it('keeps spawn positions within the board bounds', () => {
    const asteroids = spawnWaveAsteroids(1, 800, 600, [{ x: 400, y: 300 }], 7)
    for (const a of asteroids) {
      expect(a.position.x).toBeGreaterThanOrEqual(0)
      expect(a.position.x).toBeLessThanOrEqual(800)
      expect(a.position.y).toBeGreaterThanOrEqual(0)
      expect(a.position.y).toBeLessThanOrEqual(600)
    }
  })

  it('rejection-samples away from an avoid point when there is room to do so', () => {
    // A tiny min-distance relative to a large board gives rejection sampling plenty of room to
    // succeed within MAX_SPAWN_ATTEMPTS, so this should hold reliably rather than flake.
    const avoid = [{ x: 400, y: 300 }]
    const asteroids = spawnWaveAsteroids(1, 4000, 3000, avoid, 7)
    for (const a of asteroids) {
      expect(Math.hypot(a.position.x - avoid[0].x, a.position.y - avoid[0].y)).toBeGreaterThanOrEqual(140)
    }
  })

  it('is deterministic for a given seed', () => {
    const a = spawnWaveAsteroids(2, 800, 600, [], 5)
    const b = spawnWaveAsteroids(2, 800, 600, [], 5)
    expect(a).toEqual(b)
  })
})
