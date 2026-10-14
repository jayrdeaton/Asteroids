// Screen-wraparound helper. No equivalent exists in @tastic/physics — confirmed by reading
// boundary.ts directly, which only has bounce/reflect functions (reflectAxis,
// reflectCircleInRoundedRect), nothing that wraps a continuous position around a torus.
export function wrap(value: number, min: number, max: number): number {
  'worklet'
  const range = max - min
  return ((((value - min) % range) + range) % range) + min
}
