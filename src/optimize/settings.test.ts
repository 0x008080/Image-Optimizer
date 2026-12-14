import { describe, expect, it } from 'vitest'
import { fitWithin, formatBytes, outputName, parseLimit, percentChange, uniqueNames } from './settings'

describe('fitWithin', () => {
  it('keeps the size when there are no limits', () => {
    expect(fitWithin(4000, 3000, null, null)).toEqual({ width: 4000, height: 3000 })
  })
  it('never scales up', () => {
    expect(fitWithin(800, 600, 1920, 1080)).toEqual({ width: 800, height: 600 })
  })
  it('scales by the tighter limit and keeps the aspect ratio', () => {
    expect(fitWithin(4000, 3000, 1920, null)).toEqual({ width: 1920, height: 1440 })
    expect(fitWithin(4000, 3000, 1920, 1080)).toEqual({ width: 1440, height: 1080 })
    expect(fitWithin(1000, 4000, 1920, 1000)).toEqual({ width: 250, height: 1000 })
  })
  it('never returns a zero dimension', () => {
    expect(fitWithin(10000, 1, 100, null)).toEqual({ width: 100, height: 1 })
  })
})

describe('outputName', () => {
  it('swaps the extension', () => {
    expect(outputName('photo.PNG', 'webp')).toBe('photo.webp')
    expect(outputName('holiday.photo.jpeg', 'jpeg')).toBe('holiday.photo.jpg')
  })
  it('handles names without an extension or starting with a dot', () => {
    expect(outputName('scan', 'avif')).toBe('scan.avif')
    expect(outputName('.hidden', 'png')).toBe('.hidden.png')
  })
})

describe('uniqueNames', () => {
  it('numbers duplicates, ignoring case', () => {
    expect(uniqueNames(['a.webp', 'b.webp', 'A.webp', 'a.webp'])).toEqual([
      'a.webp',
      'b.webp',
      'A (2).webp',
      'a (3).webp',
    ])
  })
  it('skips numbers that are already taken', () => {
    expect(uniqueNames(['a (2).webp', 'a.webp', 'a.webp'])).toEqual(['a (2).webp', 'a.webp', 'a (3).webp'])
  })
})

describe('formatBytes', () => {
  it('picks a sensible unit and precision', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(1536)).toBe('1.5 KB')
    expect(formatBytes(300 * 1024)).toBe('300 KB')
    expect(formatBytes(2.5 * 1024 * 1024)).toBe('2.50 MB')
    expect(formatBytes(25 * 1024 * 1024)).toBe('25.0 MB')
  })
})

describe('percentChange', () => {
  it('is negative for savings and positive for growth', () => {
    expect(percentChange(1000, 250)).toBe(-75)
    expect(percentChange(1000, 1100)).toBe(10)
    expect(percentChange(0, 10)).toBe(0)
  })
})

describe('parseLimit', () => {
  it('treats blank, zero and junk as no limit', () => {
    expect(parseLimit('')).toBeNull()
    expect(parseLimit('  ')).toBeNull()
    expect(parseLimit('0')).toBeNull()
    expect(parseLimit('abc')).toBeNull()
    expect(parseLimit('1920')).toBe(1920)
    expect(parseLimit('1920.7')).toBe(1920)
  })
})
