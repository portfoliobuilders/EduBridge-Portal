/**
 * Parsing for the "Import UAE Public Holidays" dialog.
 * Pure (no I/O) so the preview shown to the owner and the rows actually
 * imported come from the same logic.
 */

export interface ParsedHoliday {
  line: number
  date: string
  name: string
  half_day: boolean
}

export interface HolidayParseResult {
  /** New rows that will be imported. */
  toImport: ParsedHoliday[]
  /** Rows whose date already has a holiday saved (skipped). */
  existing: ParsedHoliday[]
  /** Rows repeated within the pasted text (skipped). */
  duplicates: ParsedHoliday[]
  /** 1-based line numbers that could not be read. */
  invalidLines: number[]
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function isRealDate(iso: string): boolean {
  if (!DATE_RE.test(iso)) return false
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

export function parseHolidayCsv(text: string, existingDates: Iterable<string>): HolidayParseResult {
  const existingSet = new Set(existingDates)
  const seen = new Set<string>()
  const result: HolidayParseResult = { toImport: [], existing: [], duplicates: [], invalidLines: [] }

  text.split('\n').forEach((raw, idx) => {
    const lineText = raw.trim()
    if (!lineText) return
    const line = idx + 1
    const comma = lineText.indexOf(',')
    if (comma === -1) {
      result.invalidLines.push(line)
      return
    }
    const date = lineText.slice(0, comma).trim()
    const name = lineText.slice(comma + 1).trim()
    if (!isRealDate(date) || !name) {
      result.invalidLines.push(line)
      return
    }
    const row: ParsedHoliday = { line, date, name, half_day: /\bhalf[\s-]?day\b/i.test(name) }
    if (existingSet.has(date)) result.existing.push(row)
    else if (seen.has(date)) result.duplicates.push(row)
    else {
      seen.add(date)
      result.toImport.push(row)
    }
  })

  return result
}

/**
 * Official UAE public holidays. Islamic dates depend on moon sighting and can
 * shift by a day — the dialog tells the owner to check the official announcement.
 */
export const UAE_HOLIDAY_PRESETS: Record<string, string[]> = {
  '2026': [
    `2026-01-01, New Year's Day`,
    `2026-03-20, Eid al-Fitr (Day 1)`,
    `2026-03-21, Eid al-Fitr (Day 2)`,
    `2026-03-22, Eid al-Fitr (Day 3)`,
    `2026-05-26, Arafat Day`,
    `2026-05-27, Eid al-Adha (Day 1)`,
    `2026-05-28, Eid al-Adha (Day 2)`,
    `2026-05-29, Eid al-Adha (Day 3)`,
    `2026-06-16, Islamic New Year`,
    `2026-08-25, Prophet Muhammad's Birthday`,
    `2026-12-01, Commemoration Day`,
    `2026-12-02, UAE National Day`,
    `2026-12-03, UAE National Day Holiday`,
  ],
  '2027': [
    `2027-01-01, New Year's Day`,
    `2027-03-09, Eid al-Fitr (Day 1)`,
    `2027-03-10, Eid al-Fitr (Day 2)`,
    `2027-03-11, Eid al-Fitr (Day 3)`,
    `2027-05-16, Arafat Day`,
    `2027-05-17, Eid al-Adha (Day 1)`,
    `2027-05-18, Eid al-Adha (Day 2)`,
    `2027-05-19, Eid al-Adha (Day 3)`,
    `2027-06-06, Islamic New Year`,
    `2027-08-15, Prophet Muhammad's Birthday`,
    `2027-12-01, Commemoration Day`,
    `2027-12-02, UAE National Day`,
    `2027-12-03, UAE National Day Holiday`,
  ],
}

/** Latest preset year that is not already in the past (falls back to the newest preset). */
export function defaultPresetYear(todayIso: string): string {
  const years = Object.keys(UAE_HOLIDAY_PRESETS).sort()
  const thisYear = todayIso.slice(0, 4)
  // In December the coming year is what owners plan for.
  const month = Number(todayIso.slice(5, 7))
  const target = month === 12 ? String(Number(thisYear) + 1) : thisYear
  return years.includes(target) ? target : years[years.length - 1]
}
