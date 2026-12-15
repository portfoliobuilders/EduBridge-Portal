'use client'

import React, { useState, useEffect, useTransition } from 'react'
import {
  Download,
  Filter,
  Copy,
  Check,
  Loader2,
  AlertCircle,
  Ban,
  Wallet,
  FileSpreadsheet,
  Receipt,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatAED } from '@/lib/money'
import { formatDubaiDate, formatDubaiDateTime, getDubaiDateRange } from '@/lib/date'
import { toast } from 'sonner'
import {
  fetchCollectionsReportAction,
  fetchOutstandingReportAction,
  fetchDayEndReportAction,
  fetchVoidsReportAction,
  fetchVatSummaryReportAction,
} from '@/app/(app)/reports/actions'

interface FilterOptions {
  universities: Array<{ id: string; name: string }>
  courses: Array<{ id: string; name: string; university_id: string }>
  staffList: Array<{ id: string; full_name: string }>
  vatEnabled: boolean
}

interface CollectionsRow {
  id: string
  receipt_no: string
  paid_at: string
  student_id: string
  student_name: string
  student_code: string
  amount: number
  taxable_amount?: number
  vat_amount: number
  mode: string
  reference_no: string | null
  purpose: string
  purpose_note: string | null
  received_by: string
  received_by_name: string
  university_id: string | null
  university_name: string | null
  course_id: string | null
  course_name: string | null
}

interface OutstandingRow {
  enrollment_id: string
  student_id: string
  student_name: string
  student_code: string
  mobile: string | null
  university_name: string
  course_name: string
  total_payable: number
  total_paid: number
  balance: number
  admission_staff_id: string | null
  admission_staff_name: string | null
  days_since_last_payment: number | null
  last_payment_at: string | null
}

interface DayEndStaffSummary {
  staff_id: string
  staff_name: string
  cash_total: number
  cash_count: number
  card_total: number
  card_count: number
  link_total: number
  link_count: number
  bank_transfer_total: number
  bank_transfer_count: number
  total_collected: number
}

interface DayEndTotals {
  cash_total: number
  cash_count: number
  non_cash_total: number
  non_cash_count: number
  total_collected: number
  total_receipts: number
}

interface DayEndData {
  date: string
  staff_summary: DayEndStaffSummary[]
  totals: DayEndTotals
}

interface VoidsRow {
  id: string
  receipt_no: string
  paid_at: string
  student_name: string
  student_code: string
  amount: number
  received_by_name: string
  voided_by_name: string
  voided_at: string
  void_reason: string
}

interface VatMonthRow {
  month_num: number
  month_name: string
  taxable_amount: number
  vat_collected: number
  total_collected: number
  receipt_count: number
  by_treatment?: {
    exclusive?: { taxable: number; vat: number; total: number; count: number }
    inclusive?: { taxable: number; vat: number; total: number; count: number }
    none?: { taxable: number; total: number; count: number }
  }
}

type ReportTabId = 'collections' | 'outstanding' | 'dayend' | 'voids' | 'vat'

interface ReportTab {
  id: ReportTabId
  label: string
  icon: React.ComponentType<{ className?: string }>
  help: string
}

const FIELD_CLASS =
  'w-full h-11 text-sm border border-[#E4E7E7] rounded-xl px-3 bg-white text-[#0A0A0A] outline-none focus-visible:border-[#00A57E] focus-visible:ring-2 focus-visible:ring-[#00A57E]/25'
const FIELD_LABEL_CLASS = 'text-xs text-[#6B7272] font-medium'

const shiftDate = (isoDate: string, days: number) => {
  const d = new Date(`${isoDate}T12:00:00+04:00`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

interface ReportsClientProps {
  filterOptions: FilterOptions
  userRole: string
  userId: string
  initialTab?: 'collections' | 'outstanding' | 'dayend' | 'voids' | 'vat'
}

export function ReportsClient({
  filterOptions,
  userRole,
  userId,
  initialTab = 'collections',
}: ReportsClientProps) {
  const isOwner = userRole === 'super_admin' || userRole === 'admin' || userRole === 'owner'

  // Plain-English tab names + one-line explainers. "Cancelled receipts" (voids) is an
  // owner/admin audit view only; staff cannot cancel receipts. The SQL RPCs still scope
  // data by role regardless of what the UI shows.
  const reportTabs: ReportTab[] = [
    {
      id: 'collections',
      label: 'Collections',
      icon: Receipt,
      help: 'Every receipt issued in the selected dates, with mode and purpose.',
    },
    {
      id: 'outstanding',
      label: 'Balances due',
      icon: AlertCircle,
      help: 'Candidates who still owe fees, largest balance first.',
    },
    {
      id: 'dayend',
      label: 'Daily cash close',
      icon: Wallet,
      help: isOwner
        ? 'What each staff member collected on one day. Count the cash handed over against the “Cash to hand over” figure.'
        : 'What you collected on one day. Count your cash against “Cash to hand over” before handing it in.',
    },
    ...(isOwner
      ? [
          {
            id: 'voids' as const,
            label: 'Cancelled receipts',
            icon: Ban,
            help: 'Receipts cancelled by an owner, with the reason. Cancelled receipts are not counted in any total.',
          },
        ]
      : []),
    ...(filterOptions.vatEnabled
      ? [
          {
            id: 'vat' as const,
            label: 'VAT summary',
            icon: FileSpreadsheet,
            help: 'Taxable amount and VAT collected per month, for your VAT return.',
          },
        ]
      : []),
  ]

  const [activeTab, setActiveTabState] = useState<ReportTabId>(() =>
    reportTabs.some((t) => t.id === initialTab) ? initialTab : 'collections'
  )
  const activeTabMeta = reportTabs.find((t) => t.id === activeTab) ?? reportTabs[0]

  // Keep ?tab= in the URL so a report can be bookmarked / shared
  const setActiveTab = (tab: ReportTabId) => {
    setActiveTabState(tab)
    const url = new URL(window.location.href)
    url.searchParams.set('tab', tab)
    window.history.replaceState(null, '', url.toString())
  }

  // Filters state
  const defaultToday = getDubaiDateRange('today')
  const defaultMonth = getDubaiDateRange('month')

  const [dateFrom, setDateFrom] = useState(defaultMonth.from.slice(0, 10))
  const [dateTo, setDateTo] = useState(defaultToday.to.slice(0, 10))
  const [selectedStaff, setSelectedStaff] = useState<string>(isOwner ? '' : userId)
  const [selectedMode, setSelectedMode] = useState<string>('')
  const [selectedPurpose, setSelectedPurpose] = useState<string>('')
  const [selectedUni, setSelectedUni] = useState<string>('')
  const [selectedCourse, setSelectedCourse] = useState<string>('')

  // Day-end date
  const [dayEndDate, setDayEndDate] = useState(defaultToday.from.slice(0, 10))

  // VAT year
  const [vatYear, setVatYear] = useState(new Date().getFullYear())

  // Report data states
  const [collectionsData, setCollectionsData] = useState<{
    totals?: { total_amount?: number; total_vat?: number; count?: number }
    rows?: CollectionsRow[]
  } | null>(null)
  const [outstandingData, setOutstandingData] = useState<{
    totals?: {
      total_balance?: number
      total_payable?: number
      total_paid?: number
      count?: number
    }
    rows?: OutstandingRow[]
  } | null>(null)
  const [dayEndData, setDayEndData] = useState<DayEndData | null>(null)
  const [voidsData, setVoidsData] = useState<{
    totals?: { total_voided_amount?: number; count?: number }
    rows?: VoidsRow[]
  } | null>(null)
  const [vatData, setVatData] = useState<{
    totals?: {
      total_taxable?: number
      total_vat?: number
      total_revenue?: number
      receipt_count?: number
    }
    rows?: VatMonthRow[]
  } | null>(null)

  // Outstanding sorting
  const [outstandingSort, setOutstandingSort] = useState<'balance' | 'days' | 'name'>('balance')
  const [copiedReminder, setCopiedReminder] = useState(false)

  const [isPending, startTransition] = useTransition()

  // Load data for active tab
  const loadTabReport = (tab = activeTab) => {
    startTransition(async () => {
      const staffParam = isOwner ? selectedStaff || null : userId

      if (tab === 'collections') {
        const fromIso = `${dateFrom}T00:00:00+04:00`
        const toIso = `${dateTo}T23:59:59.999+04:00`
        const res = await fetchCollectionsReportAction({
          from: fromIso,
          to: toIso,
          staffId: staffParam,
          mode: selectedMode || null,
          purpose: selectedPurpose || null,
          universityId: selectedUni || null,
          courseId: selectedCourse || null,
        })
        if (res.success && res.data) {
          setCollectionsData(res.data as unknown as {
            totals?: { total_amount?: number; total_vat?: number; count?: number }
            rows?: CollectionsRow[]
          })
        }
      } else if (tab === 'outstanding') {
        const res = await fetchOutstandingReportAction({
          staffId: staffParam,
          universityId: selectedUni || null,
          courseId: selectedCourse || null,
          minBalance: 0,
        })
        if (res.success && res.data) {
          setOutstandingData(res.data as unknown as {
            totals?: {
              total_balance?: number
              total_payable?: number
              total_paid?: number
              count?: number
            }
            rows?: OutstandingRow[]
          })
        }
      } else if (tab === 'dayend') {
        const res = await fetchDayEndReportAction({
          date: dayEndDate,
          staffId: staffParam,
        })
        if (res.success && res.data) {
          setDayEndData(res.data as unknown as DayEndData)
        }
      } else if (tab === 'voids') {
        const fromIso = `${dateFrom}T00:00:00+04:00`
        const toIso = `${dateTo}T23:59:59.999+04:00`
        const res = await fetchVoidsReportAction({
          from: fromIso,
          to: toIso,
          staffId: staffParam,
        })
        if (res.success && res.data) {
          setVoidsData(res.data as unknown as {
            totals?: { total_voided_amount?: number; count?: number }
            rows?: VoidsRow[]
          })
        }
      } else if (tab === 'vat') {
        const res = await fetchVatSummaryReportAction({ year: vatYear })
        if (res.success && res.data) {
          setVatData(res.data as unknown as {
            totals?: {
              total_taxable?: number
              total_vat?: number
              total_revenue?: number
              receipt_count?: number
            }
            rows?: VatMonthRow[]
          })
        }
      }
    })
  }

  useEffect(() => {
    loadTabReport(activeTab)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab])

  // Filter courses based on selected university
  const filteredCourses = selectedUni
    ? filterOptions.courses.filter((c) => c.university_id === selectedUni)
    : filterOptions.courses

  // CSV export URL builder
  const getCsvExportUrl = () => {
    const params = new URLSearchParams()
    params.set('type', activeTab)

    if (activeTab === 'collections') {
      params.set('from', `${dateFrom}T00:00:00+04:00`)
      params.set('to', `${dateTo}T23:59:59.999+04:00`)
      if (selectedStaff) params.set('staff_id', selectedStaff)
      if (selectedMode) params.set('mode', selectedMode)
      if (selectedPurpose) params.set('purpose', selectedPurpose)
      if (selectedUni) params.set('university_id', selectedUni)
      if (selectedCourse) params.set('course_id', selectedCourse)
    } else if (activeTab === 'outstanding') {
      if (selectedStaff) params.set('staff_id', selectedStaff)
      if (selectedUni) params.set('university_id', selectedUni)
      if (selectedCourse) params.set('course_id', selectedCourse)
    } else if (activeTab === 'dayend') {
      params.set('date', dayEndDate)
      if (selectedStaff) params.set('staff_id', selectedStaff)
    } else if (activeTab === 'voids') {
      params.set('from', `${dateFrom}T00:00:00+04:00`)
      params.set('to', `${dateTo}T23:59:59.999+04:00`)
      if (selectedStaff) params.set('staff_id', selectedStaff)
    } else if (activeTab === 'vat') {
      params.set('year', String(vatYear))
    }

    return `/api/reports/export?${params.toString()}`
  }

  // Copy reminder list for outstanding candidates
  const handleCopyReminderList = () => {
    const rows = outstandingData?.rows || []
    if (rows.length === 0) {
      toast.info('No outstanding candidates to copy')
      return
    }

    const textLines = rows.map((r, i) => {
      const lastPay = r.last_payment_at
        ? `${r.days_since_last_payment}d ago`
        : 'Never'
      return `${i + 1}. ${r.student_name} (${r.student_code}) - Balance: ${formatAED(r.balance)} - Mobile: ${r.mobile || 'N/A'} - Last Paid: ${lastPay}`
    })

    const fullText = `EDUBRIDGE OUTSTANDING REMINDER LIST (${new Date().toLocaleDateString()}):\n\n` + textLines.join('\n')
    navigator.clipboard.writeText(fullText)
    setCopiedReminder(true)
    toast.success(`Copied ${rows.length} candidate reminder details to clipboard!`)
    setTimeout(() => setCopiedReminder(false), 2500)
  }

  // Sorted outstanding rows
  const sortedOutstandingRows = React.useMemo(() => {
    const list = [...(outstandingData?.rows || [])]
    if (outstandingSort === 'balance') {
      return list.sort((a, b) => Number(b.balance) - Number(a.balance))
    }
    if (outstandingSort === 'days') {
      return list.sort(
        (a, b) =>
          Number(b.days_since_last_payment || 9999) -
          Number(a.days_since_last_payment || 9999)
      )
    }
    if (outstandingSort === 'name') {
      return list.sort((a, b) => a.student_name.localeCompare(b.student_name))
    }
    return list
  }, [outstandingData, outstandingSort])

  return (
    <div className="space-y-6">
      {/* Report tabs + one-line explainer */}
      <div className="bg-white rounded-2xl border border-[#E4E7E7] shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2">
          <div
            role="tablist"
            aria-label="Report type"
            className="flex items-center gap-1 overflow-x-auto no-scrollbar text-sm font-medium -mx-0.5 px-0.5"
          >
            {reportTabs.map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`h-10 px-3.5 rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-[#00A57E] focus-visible:ring-offset-1 ${
                    isActive
                      ? 'bg-[#00A57E] text-white font-semibold'
                      : 'text-[#6B7272] hover:text-[#0A0A0A] hover:bg-[#F5F6F6]'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>

          <a
            href={getCsvExportUrl()}
            download
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl border border-[#E4E7E7] bg-white text-sm font-medium text-[#0A0A0A] hover:bg-[#F5F6F6] shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-[#00A57E]"
          >
            <Download className="w-4 h-4 text-[#00A57E]" aria-hidden="true" />
            Export CSV
          </a>
        </div>
        <p className="px-4 py-2.5 border-t border-[#E4E7E7] text-sm text-[#6B7272] leading-relaxed">
          <span className="font-semibold text-[#0A0A0A]">{activeTabMeta.label}:</span> {activeTabMeta.help}
        </p>
      </div>

      {/* Filter Toolbar (Adaptive by Tab) */}
      <Card className="border-[#E4E7E7] rounded-2xl shadow-xs">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0A0A0A]">
            <Filter className="w-4 h-4 text-[#00A57E]" aria-hidden="true" />
            <span>Filters</span>
            {!isOwner && activeTab !== 'vat' && (
              <span className="text-xs font-medium text-[#00805F] bg-[#E6F6F2] border border-[#CCEDE5] rounded-full px-2.5 py-0.5">
                Showing your receipts only
              </span>
            )}
            {isPending && (
              <span className="text-xs text-[#00805F] flex items-center gap-1.5 font-normal ml-auto" role="status">
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                Loading…
              </span>
            )}
          </div>

          <form
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3 items-end"
            onSubmit={(e) => {
              e.preventDefault()
              loadTabReport()
            }}
          >
            {/* Date Filters for Collections and Voids */}
            {(activeTab === 'collections' || activeTab === 'voids') && (
              <>
                <div className="space-y-1.5 min-w-0">
                  <label className={FIELD_LABEL_CLASS}>From</label>
                  <Input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className={FIELD_CLASS}
                  />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <label className={FIELD_LABEL_CLASS}>To</label>
                  <Input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className={FIELD_CLASS}
                  />
                </div>
              </>
            )}

            {/* Date Picker for Day-End Cash */}
            {activeTab === 'dayend' && (
              <div className="space-y-1.5 min-w-0 sm:col-span-2 lg:col-span-2">
                <label htmlFor="dayend-date" className={FIELD_LABEL_CLASS}>Day</label>
                <div className="flex items-center gap-2">
                  <Input
                    id="dayend-date"
                    type="date"
                    value={dayEndDate}
                    max={defaultToday.from.slice(0, 10)}
                    onChange={(e) => setDayEndDate(e.target.value)}
                    className={FIELD_CLASS}
                  />
                  {[
                    { label: 'Today', value: defaultToday.from.slice(0, 10) },
                    { label: 'Yesterday', value: shiftDate(defaultToday.from.slice(0, 10), -1) },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => setDayEndDate(chip.value)}
                      aria-pressed={dayEndDate === chip.value}
                      className={`h-11 px-3 rounded-xl border text-sm font-medium whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-[#00A57E] ${
                        dayEndDate === chip.value
                          ? 'border-[#00A57E] bg-[#E6F6F2] text-[#00805F]'
                          : 'border-[#E4E7E7] bg-white text-[#0A0A0A] hover:bg-[#F5F6F6]'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Year Selector for VAT Summary */}
            {activeTab === 'vat' && (
              <div className="space-y-1.5 min-w-0">
                <label className={FIELD_LABEL_CLASS}>Tax year</label>
                <select
                  value={vatYear}
                  onChange={(e) => setVatYear(parseInt(e.target.value, 10))}
                  className={FIELD_CLASS}
                >
                  {[2024, 2025, 2026, 2027].map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Staff Filter (Owner can choose; Staff forced to self) */}
            {activeTab !== 'vat' && isOwner && (
              <div className="space-y-1.5 min-w-0">
                <label className={FIELD_LABEL_CLASS}>Staff member</label>
                {isOwner ? (
                  <select
                    value={selectedStaff}
                    onChange={(e) => setSelectedStaff(e.target.value)}
                    className={FIELD_CLASS}
                  >
                    <option value="">All staff</option>
                    {filterOptions.staffList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.full_name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    disabled
                    value={filterOptions.staffList.find((s) => s.id === userId)?.full_name || 'My Activity'}
                    className="w-full h-9 text-xs border border-[#E4E7E7] rounded-xl px-2.5 bg-gray-100 text-[#6B7272] cursor-not-allowed"
                  />
                )}
              </div>
            )}

            {/* Mode & Purpose Filters (Collections only) */}
            {activeTab === 'collections' && (
              <>
                <div className="space-y-1.5 min-w-0">
                  <label className={FIELD_LABEL_CLASS}>Payment mode</label>
                  <select
                    value={selectedMode}
                    onChange={(e) => setSelectedMode(e.target.value)}
                    className={FIELD_CLASS}
                  >
                    <option value="">All modes</option>
                    <option value="cash">Cash</option>
                    <option value="card">Card</option>
                    <option value="link">Payment Link</option>
                    <option value="bank_transfer">Bank Transfer</option>
                  </select>
                </div>

                <div className="space-y-1.5 min-w-0">
                  <label className={FIELD_LABEL_CLASS}>Purpose</label>
                  <select
                    value={selectedPurpose}
                    onChange={(e) => setSelectedPurpose(e.target.value)}
                    className={FIELD_CLASS}
                  >
                    <option value="">All purposes</option>
                    <option value="admission">Admission</option>
                    <option value="repayment">Repayment</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </>
            )}

            {/* University & Course Filters (Collections and Outstanding) */}
            {(activeTab === 'collections' || activeTab === 'outstanding') && (
              <>
                <div className="space-y-1.5 min-w-0">
                  <label className={FIELD_LABEL_CLASS}>University</label>
                  <select
                    value={selectedUni}
                    onChange={(e) => {
                      setSelectedUni(e.target.value)
                      setSelectedCourse('')
                    }}
                    className={FIELD_CLASS}
                  >
                    <option value="">All universities</option>
                    {filterOptions.universities.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5 min-w-0">
                  <label className={FIELD_LABEL_CLASS}>Course</label>
                  <select
                    value={selectedCourse}
                    onChange={(e) => setSelectedCourse(e.target.value)}
                    className={FIELD_CLASS}
                  >
                    <option value="">All courses</option>
                    {filteredCourses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}
            <div className="flex sm:justify-end lg:col-start-auto">
              <Button
                type="submit"
                disabled={isPending}
                className="w-full sm:w-auto bg-[#00A57E] hover:bg-[#00805F] text-white rounded-xl h-11 px-5 text-sm font-semibold"
              >
                Show report
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* TAB 1: COLLECTIONS REPORT */}
      {activeTab === 'collections' && (
        <div className="space-y-4">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white p-4 rounded-2xl border border-[#E4E7E7] shadow-xs">
              <span className="text-[11px] font-semibold text-[#6B7272] uppercase tracking-wider">
                Total Collections
              </span>
              <div className="text-xl font-bold font-mono text-[#00A57E] mt-1 tabular-nums">
                {formatAED(collectionsData?.totals?.total_amount || 0)}
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-[#E4E7E7] shadow-xs">
              <span className="text-[11px] font-semibold text-[#6B7272] uppercase tracking-wider">
                Receipts Count
              </span>
              <div className="text-xl font-bold font-mono text-[#0A0A0A] mt-1 tabular-nums">
                {collectionsData?.totals?.count || 0}
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-[#E4E7E7] shadow-xs">
              <span className="text-[11px] font-semibold text-[#6B7272] uppercase tracking-wider">
                VAT Collected
              </span>
              <div className="text-xl font-bold font-mono text-[#0A0A0A] mt-1 tabular-nums">
                {formatAED(collectionsData?.totals?.total_vat || 0)}
              </div>
            </div>
          </div>

          {/* Table */}
          <Card className="border-[#E4E7E7] rounded-2xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F5F6F6] text-[#6B7272] border-b border-[#E4E7E7] uppercase font-semibold tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Receipt No</th>
                    <th className="py-3 px-4">Date & Time</th>
                    <th className="py-3 px-4">Candidate</th>
                    <th className="py-3 px-4">Mode & Ref</th>
                    <th className="py-3 px-4">Purpose</th>
                    <th className="py-3 px-4">Received By</th>
                    <th className="py-3 px-4 text-right">Taxable</th>
                    <th className="py-3 px-4 text-right">VAT</th>
                    <th className="py-3 px-4 text-right">Total Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7E7] font-mono tabular-nums">
                  {collectionsData?.rows && collectionsData.rows.length > 0 ? (
                    collectionsData.rows.map((r: CollectionsRow) => (
                      <tr key={r.id} className="hover:bg-[#F5F6F6]/40 transition">
                        <td className="py-3 px-4 font-semibold text-[#0A0A0A]">
                          <a href={`/receipts/${r.id}`} className="hover:text-[#00A57E]">
                            {r.receipt_no}
                          </a>
                        </td>
                        <td className="py-3 px-4 text-[#6B7272] font-sans">
                          {formatDubaiDateTime(r.paid_at)}
                        </td>
                        <td className="py-3 px-4 font-sans text-[#0A0A0A]">
                          <div className="font-medium">{r.student_name}</div>
                          <div className="text-[11px] text-[#6B7272] font-mono">{r.student_code}</div>
                        </td>
                        <td className="py-3 px-4 font-sans text-[#0A0A0A] capitalize">
                          <div>{r.mode}</div>
                        </td>
                        <td className="py-3 px-4 font-sans text-[#6B7272] capitalize">
                          {r.purpose}
                          {r.purpose_note ? ` (${r.purpose_note})` : ''}
                        </td>
                        <td className="py-3 px-4 font-sans text-[#6B7272]">
                          {r.received_by_name || 'Staff'}
                        </td>
                        <td className="py-3 px-4 text-right text-[#0A0A0A]">
                          {formatAED(Number(r.taxable_amount != null ? r.taxable_amount : Number(r.amount) - Number(r.vat_amount || 0)))}
                        </td>
                        <td className="py-3 px-4 text-right text-[#6B7272]">
                          {formatAED(Number(r.vat_amount || 0))}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-[#00A57E]">
                          {formatAED(Number(r.amount))}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-muted-foreground font-sans">
                        No collections match the specified filter criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 2: OUTSTANDING BALANCES REPORT */}
      {activeTab === 'outstanding' && (
        <div className="space-y-4">
          {/* Summary and Quick Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-[#E4E7E7] shadow-xs">
            <div>
              <div className="text-xs text-[#6B7272] uppercase font-semibold">Total Outstanding Balance</div>
              <div className="text-2xl font-bold font-mono text-amber-700 mt-0.5 tabular-nums">
                {formatAED(outstandingData?.totals?.total_balance || 0)}
              </div>
              <div className="text-xs text-[#6B7272] mt-0.5">
                Across {outstandingData?.totals?.count || 0} active candidate ledgers
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center bg-[#F5F6F6] p-1 rounded-xl text-xs">
                <button
                  onClick={() => setOutstandingSort('balance')}
                  className={`px-2.5 py-1 rounded-lg ${outstandingSort === 'balance' ? 'bg-white font-semibold text-[#0A0A0A]' : 'text-[#6B7272]'
                    }`}
                >
                  Highest Balance
                </button>
                <button
                  onClick={() => setOutstandingSort('days')}
                  className={`px-2.5 py-1 rounded-lg ${outstandingSort === 'days' ? 'bg-white font-semibold text-[#0A0A0A]' : 'text-[#6B7272]'
                    }`}
                >
                  Days Inactive
                </button>
                <button
                  onClick={() => setOutstandingSort('name')}
                  className={`px-2.5 py-1 rounded-lg ${outstandingSort === 'name' ? 'bg-white font-semibold text-[#0A0A0A]' : 'text-[#6B7272]'
                    }`}
                >
                  Name
                </button>
              </div>

              <Button
                onClick={handleCopyReminderList}
                className="bg-[#00A57E] hover:bg-[#00805F] text-white rounded-xl text-xs h-9 gap-1.5 shadow-xs"
              >
                {copiedReminder ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copy Reminder List</span>
              </Button>
            </div>
          </div>

          {/* Outstanding Table */}
          <Card className="border-[#E4E7E7] rounded-2xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F5F6F6] text-[#6B7272] border-b border-[#E4E7E7] uppercase font-semibold tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Candidate</th>
                    <th className="py-3 px-4">University & Course</th>
                    <th className="py-3 px-4">Admission Staff</th>
                    <th className="py-3 px-4 text-right">Payable</th>
                    <th className="py-3 px-4 text-right">Paid</th>
                    <th className="py-3 px-4 text-right">Balance Due</th>
                    <th className="py-3 px-4 text-center">Days Inactive</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7E7] font-mono tabular-nums">
                  {sortedOutstandingRows.length > 0 ? (
                    sortedOutstandingRows.map((r: OutstandingRow) => (
                      <tr key={r.enrollment_id} className="hover:bg-[#F5F6F6]/40 transition">
                        <td className="py-3 px-4 font-sans text-[#0A0A0A]">
                          <a
                            href={`/candidates/${r.student_id}`}
                            className="font-medium hover:text-[#00A57E]"
                          >
                            {r.student_name}
                          </a>
                          <div className="text-[11px] text-[#6B7272] font-mono">
                            {r.student_code} · {r.mobile}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-sans text-[#0A0A0A]">
                          <div className="font-medium">{r.course_name}</div>
                          <div className="text-[11px] text-[#6B7272]">{r.university_name}</div>
                        </td>
                        <td className="py-3 px-4 font-sans text-[#6B7272]">
                          {r.admission_staff_name || 'Staff'}
                        </td>
                        <td className="py-3 px-4 text-right text-[#0A0A0A]">
                          {formatAED(Number(r.total_payable))}
                        </td>
                        <td className="py-3 px-4 text-right text-[#00A57E]">
                          {formatAED(Number(r.total_paid))}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-amber-700">
                          {formatAED(Number(r.balance))}
                        </td>
                        <td className="py-3 px-4 text-center font-sans text-[#6B7272]">
                          <span className="inline-block px-2 py-0.5 rounded-full text-[11px] bg-amber-50 text-amber-800 font-medium">
                            {r.days_since_last_payment} days
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-muted-foreground font-sans">
                        All enrolled candidates are fully settled! No outstanding balances.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 3: DAY-END CASH REPORT */}
      {activeTab === 'dayend' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <SummaryCard
              label="Cash to hand over"
              value={formatAED(dayEndData?.totals?.cash_total || 0)}
              note={`${dayEndData?.totals?.cash_count || 0} cash receipts`}
              emphasis
            />
            <SummaryCard
              label="Card, link & bank"
              value={formatAED(dayEndData?.totals?.non_cash_total || 0)}
              note={`${dayEndData?.totals?.non_cash_count || 0} receipts — already in the bank`}
            />
            <SummaryCard
              label="Total collected"
              value={formatAED(dayEndData?.totals?.total_collected || 0)}
              note={`${dayEndData?.totals?.total_receipts || 0} receipts on ${formatDubaiDate(dayEndDate)}`}
            />
          </div>

          <Card className="border-[#E4E7E7] rounded-2xl shadow-xs overflow-hidden">
            <CardHeader className="border-b border-[#E4E7E7] py-3.5 px-4">
              <CardTitle className="text-sm font-semibold text-[#0A0A0A]">
                {isOwner ? 'By staff member' : 'Your collection'} · {formatDubaiDate(dayEndDate)}
              </CardTitle>
            </CardHeader>
            {dayEndData?.staff_summary && dayEndData.staff_summary.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="bg-[#F5F6F6] text-[#6B7272] border-b border-[#E4E7E7] text-xs font-semibold">
                    <tr>
                      <th scope="col" className="py-3 px-4">Staff member</th>
                      <th scope="col" className="py-3 px-4 text-right">Cash to hand over</th>
                      <th scope="col" className="py-3 px-4 text-right">Card</th>
                      <th scope="col" className="py-3 px-4 text-right">Payment link</th>
                      <th scope="col" className="py-3 px-4 text-right">Bank transfer</th>
                      <th scope="col" className="py-3 px-4 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E7E7] tabular-nums">
                    {dayEndData.staff_summary.map((s: DayEndStaffSummary) => (
                      <tr key={s.staff_id} className="hover:bg-[#F5F6F6]/60 transition-colors">
                        <td className="py-3 px-4 font-medium text-[#0A0A0A]">{s.staff_name}</td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <span className="font-semibold text-[#0A0A0A]">{formatAED(Number(s.cash_total))}</span>
                          <span className="block text-xs text-[#6B7272]">{s.cash_count} receipts</span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap text-[#0A0A0A]">{formatAED(Number(s.card_total))}</td>
                        <td className="py-3 px-4 text-right whitespace-nowrap text-[#0A0A0A]">{formatAED(Number(s.link_total))}</td>
                        <td className="py-3 px-4 text-right whitespace-nowrap text-[#0A0A0A]">{formatAED(Number(s.bank_transfer_total))}</td>
                        <td className="py-3 px-4 text-right whitespace-nowrap font-semibold text-[#00805F]">
                          {formatAED(Number(s.total_collected))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyReport
                title={`No receipts on ${formatDubaiDate(dayEndDate)}`}
                body="Nothing was collected on this day. Pick another day above to see its cash close."
              />
            )}
          </Card>
        </div>
      )}

      {/* TAB 4: VOIDS REPORT */}
      {activeTab === 'voids' && isOwner && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SummaryCard
              label="Cancelled receipts"
              value={String(voidsData?.totals?.count || 0)}
              note="In the selected dates"
            />
            <SummaryCard
              label="Amount cancelled"
              value={formatAED(voidsData?.totals?.total_voided_amount || 0)}
              note="Already excluded from collections and balances"
            />
          </div>

          <Card className="border-[#E4E7E7] rounded-2xl shadow-xs overflow-hidden">
            {voidsData?.rows && voidsData.rows.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead className="bg-[#F5F6F6] text-[#6B7272] border-b border-[#E4E7E7] text-xs font-semibold">
                    <tr>
                      <th scope="col" className="py-3 px-4">Receipt</th>
                      <th scope="col" className="py-3 px-4">Candidate</th>
                      <th scope="col" className="py-3 px-4 text-right">Amount</th>
                      <th scope="col" className="py-3 px-4">Issued by</th>
                      <th scope="col" className="py-3 px-4">Cancelled by</th>
                      <th scope="col" className="py-3 px-4">Cancelled on</th>
                      <th scope="col" className="py-3 px-4 w-[28%]">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E7E7] align-top">
                    {voidsData.rows.map((r: VoidsRow) => (
                      <tr key={r.id} className="hover:bg-[#F5F6F6]/60 transition-colors">
                        <td className="py-3 px-4 whitespace-nowrap">
                          <a
                            href={`/receipts/${r.id}`}
                            className="font-mono text-sm font-semibold text-[#0A0A0A] hover:text-[#00805F] hover:underline rounded outline-none focus-visible:ring-2 focus-visible:ring-[#00A57E]"
                          >
                            {r.receipt_no}
                          </a>
                          <span className="ml-2 text-[10px] font-semibold uppercase tracking-wide text-[#C53030] bg-[#C53030]/10 rounded px-1.5 py-0.5">
                            Void
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[#0A0A0A]">
                          <div className="font-medium">{r.student_name}</div>
                          <div className="text-xs text-[#6B7272] font-mono">{r.student_code}</div>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap tabular-nums text-[#6B7272] line-through decoration-[#C53030]/60">
                          {formatAED(Number(r.amount))}
                        </td>
                        <td className="py-3 px-4 text-[#6B7272]">{r.received_by_name || '—'}</td>
                        <td className="py-3 px-4 text-[#0A0A0A] font-medium">{r.voided_by_name || '—'}</td>
                        <td className="py-3 px-4 text-[#6B7272] whitespace-nowrap">
                          {r.voided_at ? formatDubaiDateTime(r.voided_at) : '—'}
                        </td>
                        <td className="py-3 px-4 text-[#0A0A0A] break-words">{r.void_reason || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyReport
                title="No cancelled receipts"
                body="No receipts were cancelled in these dates. That’s good — nothing to review."
              />
            )}
          </Card>
        </div>
      )}

      {/* TAB 5: VAT SUMMARY REPORT */}
      {activeTab === 'vat' && filterOptions.vatEnabled && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white p-4 rounded-2xl border border-[#E4E7E7] shadow-xs">
              <span className="text-[11px] font-semibold text-[#6B7272] uppercase tracking-wider">
                Total Taxable Base ({vatYear})
              </span>
              <div className="text-xl font-bold font-mono text-[#0A0A0A] mt-1 tabular-nums">
                {formatAED(vatData?.totals?.total_taxable || 0)}
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-[#E4E7E7] shadow-xs">
              <span className="text-[11px] font-semibold text-[#6B7272] uppercase tracking-wider">
                Total VAT Collected (5%)
              </span>
              <div className="text-xl font-bold font-mono text-[#00A57E] mt-1 tabular-nums">
                {formatAED(vatData?.totals?.total_vat || 0)}
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-[#E4E7E7] shadow-xs">
              <span className="text-[11px] font-semibold text-[#6B7272] uppercase tracking-wider">
                Total Gross Revenue
              </span>
              <div className="text-xl font-bold font-mono text-[#0A0A0A] mt-1 tabular-nums">
                {formatAED(vatData?.totals?.total_revenue || 0)}
              </div>
            </div>
          </div>

          <Card className="border-[#E4E7E7] rounded-2xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F5F6F6] text-[#6B7272] border-b border-[#E4E7E7] uppercase font-semibold tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Month</th>
                    <th className="py-3 px-4 text-right">Taxable Amount</th>
                    <th className="py-3 px-4 text-right">VAT Collected (5%)</th>
                    <th className="py-3 px-4 text-right">Total Revenue</th>
                    <th className="py-3 px-4 text-center">Treatment Breakdown (Excl / Incl / None)</th>
                    <th className="py-3 px-4 text-center">Receipts Count</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7E7] font-mono tabular-nums">
                  {vatData?.rows && vatData.rows.length > 0 ? (
                    vatData.rows.map((m: VatMonthRow) => (
                      <tr key={m.month_num} className="hover:bg-[#F5F6F6]/40 transition">
                        <td className="py-3 px-4 font-sans font-medium text-[#0A0A0A]">
                          {m.month_name}
                        </td>
                        <td className="py-3 px-4 text-right text-[#0A0A0A]">
                          {formatAED(Number(m.taxable_amount))}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-[#00A57E]">
                          {formatAED(Number(m.vat_collected))}
                        </td>
                        <td className="py-3 px-4 text-right text-[#0A0A0A]">
                          {formatAED(Number(m.total_collected))}
                        </td>
                        <td className="py-3 px-4 text-center font-sans text-[11px] text-[#6B7272]">
                          {m.by_treatment ? (
                            <span title={`Exclusive: ${m.by_treatment.exclusive?.count || 0} (${formatAED(m.by_treatment.exclusive?.vat || 0)} VAT), Inclusive: ${m.by_treatment.inclusive?.count || 0} (${formatAED(m.by_treatment.inclusive?.vat || 0)} VAT), None: ${m.by_treatment.none?.count || 0}`}>
                              Excl: {m.by_treatment.exclusive?.count || 0} · Incl: {m.by_treatment.inclusive?.count || 0} · None: {m.by_treatment.none?.count || 0}
                            </span>
                          ) : '—'}
                        </td>
                        <td className="py-3 px-4 text-center text-[#6B7272] font-sans">
                          {m.receipt_count}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-muted-foreground font-sans">
                        No VAT data available for {vatYear}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}

function SummaryCard({
  label,
  value,
  note,
  emphasis = false,
}: {
  label: string
  value: string
  note?: string
  emphasis?: boolean
}) {
  return (
    <div
      className={`p-4 rounded-2xl border shadow-xs min-w-0 ${
        emphasis ? 'bg-[#E6F6F2] border-[#CCEDE5]' : 'bg-white border-[#E4E7E7]'
      }`}
    >
      <span className="text-xs font-semibold text-[#6B7272]">{label}</span>
      <div
        className={`text-xl xl:text-2xl font-semibold mt-1 tabular-nums break-words leading-tight ${
          emphasis ? 'text-[#00805F]' : 'text-[#0A0A0A]'
        }`}
      >
        {value}
      </div>
      {note && <p className="text-xs text-[#6B7272] mt-1">{note}</p>}
    </div>
  )
}

function EmptyReport({ title, body }: { title: string; body: string }) {
  return (
    <div className="py-10 px-6 text-center">
      <p className="text-sm font-semibold text-[#0A0A0A]">{title}</p>
      <p className="mt-1 text-sm text-[#6B7272] max-w-md mx-auto">{body}</p>
    </div>
  )
}
