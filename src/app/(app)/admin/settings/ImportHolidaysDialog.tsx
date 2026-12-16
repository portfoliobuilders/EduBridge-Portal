'use client'

import React, { useMemo, useState } from 'react'
import { AlertTriangle, CalendarCheck2, Info } from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { parseHolidayCsv, UAE_HOLIDAY_PRESETS } from '@/lib/holidays-csv'
import { saveHolidayAction } from '@/app/(app)/admin/attendance/actions'
import type { HolidayItem } from './SettingsClient'

interface ImportHolidaysDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialYear: string
  existingHolidays: HolidayItem[]
  onImported: (items: HolidayItem[]) => void
}

const PRESET_YEARS = Object.keys(UAE_HOLIDAY_PRESETS).sort()

function presetText(year: string) {
  return (UAE_HOLIDAY_PRESETS[year] ?? []).join('\n')
}

export function ImportHolidaysDialog({
  open,
  onOpenChange,
  initialYear,
  existingHolidays,
  onImported,
}: ImportHolidaysDialogProps) {
  const [year, setYear] = useState(initialYear)
  // One draft per year, so switching years never throws away edits.
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)

  const text = drafts[year] ?? presetText(year)
  const edited = drafts[year] !== undefined && drafts[year] !== presetText(year)
  const importing = progress !== null

  const parsed = useMemo(
    () => parseHolidayCsv(text, existingHolidays.map((h) => h.date)),
    [text, existingHolidays]
  )
  const skipped = parsed.existing.length + parsed.duplicates.length

  const handleOpenChange = (next: boolean) => {
    if (importing) return
    if (!next) setDrafts({})
    onOpenChange(next)
  }

  const handleImport = async () => {
    const rows = parsed.toImport
    if (rows.length === 0) return
    setProgress({ done: 0, total: rows.length })
    const added: HolidayItem[] = []
    const failed: string[] = []

    for (const row of rows) {
      const res = await saveHolidayAction({ date: row.date, name: row.name, half_day: row.half_day })
      if (res.success && res.id) {
        added.push({ id: res.id, date: row.date, name: row.name, half_day: row.half_day })
      } else {
        failed.push(row.date)
      }
      setProgress({ done: added.length + failed.length, total: rows.length })
    }
    setProgress(null)

    if (added.length > 0) onImported(added)

    if (failed.length === 0) {
      toast.success(
        `Imported ${added.length} holiday${added.length === 1 ? '' : 's'}` +
          (skipped ? ` · ${skipped} already on the calendar` : '')
      )
      setDrafts({})
      onOpenChange(false)
    } else {
      // Keep the dialog open; successful rows now count as "already added".
      toast.error(
        `${failed.length} holiday${failed.length === 1 ? '' : 's'} could not be saved (${failed.join(', ')}). ` +
          (added.length ? `${added.length} imported.` : 'Nothing was imported.')
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent variant="wide">
        <DialogHeader className="pr-14">
          <DialogTitle>Import UAE public holidays</DialogTitle>
          <DialogDescription className="text-xs">
            Pre-filled with the official list. Edit any line before importing — one holiday per line as{' '}
            <span className="font-mono text-[#0A0A0A]">YYYY-MM-DD, Name</span>.
          </DialogDescription>
        </DialogHeader>

        <DialogBody>
          {/* Year */}
          <div className="space-y-2">
            <Label id="holiday-year-label" className="text-xs font-semibold">
              Year
            </Label>
            <div
              role="radiogroup"
              aria-labelledby="holiday-year-label"
              className="inline-flex rounded-xl border border-[#E4E7E7] bg-[#F5F6F6] p-1"
            >
              {PRESET_YEARS.map((yr) => {
                const active = yr === year
                return (
                  <button
                    key={yr}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={importing}
                    onClick={() => setYear(yr)}
                    className={cn(
                      'min-h-11 min-w-20 rounded-lg px-4 text-sm font-medium tabular-nums transition-colors',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A57E] focus-visible:ring-offset-1',
                      active
                        ? 'bg-white text-[#00805F] shadow-xs ring-1 ring-[#CCEDE5]'
                        : 'text-[#6B7272] hover:text-[#0A0A0A]'
                    )}
                  >
                    {yr}
                  </button>
                )
              })}
            </div>
          </div>

          {/* List */}
          <div className="space-y-2">
            <div className="flex items-end justify-between gap-3">
              <Label htmlFor="holiday-csv" className="text-xs font-semibold">
                Holidays
              </Label>
              {edited && (
                <button
                  type="button"
                  disabled={importing}
                  onClick={() => setDrafts((d) => ({ ...d, [year]: presetText(year) }))}
                  className="min-h-11 px-1 text-xs font-semibold text-[#00A57E] hover:text-[#00805F]"
                >
                  Reset to official list
                </button>
              )}
            </div>
            <Textarea
              id="holiday-csv"
              value={text}
              disabled={importing}
              onChange={(e) => setDrafts((d) => ({ ...d, [year]: e.target.value }))}
              rows={10}
              spellCheck={false}
              aria-describedby="holiday-csv-summary"
              className="font-mono text-xs leading-6 rounded-xl max-h-[40vh] resize-y bg-[#F5F6F6]/60"
              placeholder={`${year}-01-01, New Year's Day\n${year}-12-02, UAE National Day`}
            />

            {/* Live summary of what will happen */}
            <div id="holiday-csv-summary" aria-live="polite" className="flex flex-wrap gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F6F2] px-2.5 py-1 font-medium text-[#00805F]">
                <CalendarCheck2 className="h-3.5 w-3.5" aria-hidden />
                <span className="tabular-nums">{parsed.toImport.length}</span> to import
              </span>
              {skipped > 0 && (
                <span className="inline-flex items-center rounded-full bg-[#F5F6F6] px-2.5 py-1 font-medium text-[#6B7272]">
                  <span className="tabular-nums mr-1">{skipped}</span> already added — will be skipped
                </span>
              )}
              {parsed.invalidLines.length > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B7791F]/10 px-2.5 py-1 font-medium text-[#B7791F]">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                  {parsed.invalidLines.length === 1 ? 'Line' : 'Lines'} {parsed.invalidLines.join(', ')} not
                  readable
                </span>
              )}
            </div>
          </div>

          <p className="flex gap-2 rounded-xl border border-[#E4E7E7] bg-white p-3 text-xs text-[#6B7272]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00A57E]" aria-hidden />
            Islamic holiday dates depend on moon sighting and can move by a day. Check them against the official
            UAE announcement before importing.
          </p>
        </DialogBody>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={importing}
            onClick={() => handleOpenChange(false)}
            className="rounded-xl text-sm h-11 px-5"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleImport}
            disabled={importing || parsed.toImport.length === 0}
            className="rounded-xl text-sm h-11 px-5 font-semibold tabular-nums"
          >
            {progress
              ? `Importing ${progress.done} of ${progress.total}…`
              : parsed.toImport.length === 0
                ? 'Nothing to import'
                : `Import ${parsed.toImport.length} holiday${parsed.toImport.length === 1 ? '' : 's'}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
