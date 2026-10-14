import { wrap } from '@/engine/wrap'

describe('wrap', () => {
  it('leaves an in-range value untouched', () => {
    expect(wrap(50, 0, 100)).toBe(50)
  })

  it('wraps a value past the max back to the min side', () => {
    expect(wrap(110, 0, 100)).toBe(10)
  })

  it('wraps a negative value back from the max side', () => {
    expect(wrap(-10, 0, 100)).toBe(90)
  })

  it('wraps a value overshooting by more than one full range', () => {
    expect(wrap(250, 0, 100)).toBe(50)
    expect(wrap(-250, 0, 100)).toBe(50)
  })

  it('treats the exact max boundary as wrapping to min', () => {
    expect(wrap(100, 0, 100)).toBe(0)
  })

  it('works with a non-zero min', () => {
    expect(wrap(15, 20, 120)).toBe(115)
    expect(wrap(130, 20, 120)).toBe(30)
  })
})
