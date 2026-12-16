import { describe, it, expect } from 'vitest'
import { parseHolidayCsv, defaultPresetYear } from './holidays-csv'

describe('parseHolidayCsv', () => {
  it('splits new, existing, duplicate and invalid rows', () => {
    const text = [
      '2027-01-01, New Year\'s Day',
      '',
      '2027-12-02, UAE National Day',
      '2027-12-02, UAE National Day again',
      'not a line',
      '2027-02-30, Impossible date',
      '2027-03-01,',
      '2027-04-01, Office half day',
    ].join('\n')

    const r = parseHolidayCsv(text, ['2027-01-01'])
    expect(r.toImport.map((h) => h.date)).toEqual(['2027-12-02', '2027-04-01'])
    expect(r.existing.map((h) => h.line)).toEqual([1])
    expect(r.duplicates.map((h) => h.line)).toEqual([4])
    expect(r.invalidLines).toEqual([5, 6, 7])
    expect(r.toImport[1].half_day).toBe(true)
    expect(r.toImport[0].half_day).toBe(false)
  })

  it('keeps commas inside the holiday name', () => {
    const r = parseHolidayCsv('2027-06-06, Islamic New Year, 1449 AH', [])
    expect(r.toImport[0].name).toBe('Islamic New Year, 1449 AH')
  })
})

describe('defaultPresetYear', () => {
  it('picks next year in December', () => {
    expect(defaultPresetYear('2026-12-16')).toBe('2027')
  })
  it('picks the current year otherwise', () => {
    expect(defaultPresetYear('2026-05-01')).toBe('2026')
  })
  it('falls back to the newest preset', () => {
    expect(defaultPresetYear('2030-03-01')).toBe('2027')
  })
})
