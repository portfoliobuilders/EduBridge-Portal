'use client'

import React, { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import {
  Phone,
  MessageCircle,
  MoreVertical,
  ExternalLink,
  Upload,
  Copy,
  CreditCard,
  ChevronLeft,
  ChevronRight,
  Download,
  Users,
  UserPlus,
  RotateCcw,
} from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { CandidateAvatar } from '@/components/CandidateAvatar'
import { BalancePill } from '@/components/BalancePill'
import { WhatsAppReminderDialog } from '@/components/candidates/WhatsAppReminderDialog'
import { formatPhoneNumber, cleanPhoneForWhatsApp } from '@/lib/phone'
import { formatAED } from '@/lib/money'
import { formatDubaiDateTime, formatRelativeTime } from '@/lib/date'
import { cn } from '@/lib/utils'
import type { Database } from '@/types/database'

export type StudentDirectoryRow = Database['public']['Views']['student_directory_view']['Row']

interface StudentsListTableProps {
  students: StudentDirectoryRow[]
  totalCount: number
  currentPage: number
  pageSize: number
  hasActiveFilters?: boolean
  onAddCandidate?: () => void
}

/**
 * Quote a CSV cell and neutralise spreadsheet formulas (CSV injection): a leading
 * = @ tab/CR, or + / - not followed by a digit, gets a ' prefix. "+971 50…" phone
 * numbers and negative amounts are left untouched.
 */
const csvCell = (val: string | null | undefined): string => {
  let str = val ?? ''
  if (/^[=@\t\r]/.test(str) || /^[+-](?![\d\s])/.test(str)) str = `'${str}`
  return `"${str.replace(/"/g, '""')}"`
}

const FOCUS_RING =
  'outline-none focus-visible:ring-2 focus-visible:ring-[#00A57E] focus-visible:ring-offset-1'
const TH_CLASS = 'font-semibold text-xs text-[#0A0A0A] py-3 pr-4 whitespace-nowrap'
const CHECKBOX_CLASS =
  'w-4 h-4 rounded border-[#E4E7E7] accent-[#00A57E] cursor-pointer align-middle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00A57E]'
const ICON_LINK_CLASS = cn(
  'inline-flex items-center justify-center w-7 h-7 rounded-md text-[#6B7272] hover:text-[#00805F] hover:bg-[#E6F6F2] transition-colors shrink-0',
  FOCUS_RING
)
const MOBILE_ICON_BTN_CLASS = cn(
  'h-11 w-11 flex items-center justify-center rounded-xl border border-[#E4E7E7] text-[#6B7272] hover:text-[#00805F] hover:border-[#00A57E]',
  FOCUS_RING
)

export function StudentsListTable({
  students,
  totalCount,
  currentPage,
  pageSize,
  hasActiveFilters = false,
  onAddCandidate,
}: StudentsListTableProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  // Selected row IDs for bulk actions
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [whatsAppModalOpen, setWhatsAppModalOpen] = useState(false)

  const totalPages = Math.ceil(totalCount / pageSize) || 1

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', newPage.toString())
    router.push(`/candidates?${params.toString()}`)
  }

  const handlePageSizeChange = (newSize: string | null) => {
    if (!newSize) return
    const params = new URLSearchParams(searchParams.toString())
    params.set('pageSize', newSize)
    params.set('page', '1')
    router.push(`/candidates?${params.toString()}`)
  }

  // Row selection helpers
  const isAllSelected =
    students.length > 0 && students.every((s) => s.id && selectedIds.includes(s.id))

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const allCurrentIds = students.map((s) => s.id).filter((id): id is string => Boolean(id))
      setSelectedIds((prev) => Array.from(new Set([...prev, ...allCurrentIds])))
    } else {
      const currentSet = new Set(students.map((s) => s.id).filter(Boolean))
      setSelectedIds((prev) => prev.filter((id) => !currentSet.has(id)))
    }
  }

  const selectedStudents = students.filter((s): s is StudentDirectoryRow & { id: string } =>
    Boolean(s.id && selectedIds.includes(s.id))
  )

  // Copy candidate code
  const handleCopyCode = (code: string | null, e?: React.MouseEvent) => {
    e?.stopPropagation()
    if (!code) return
    navigator.clipboard.writeText(code)
    toast.success(`Candidate code ${code} copied to clipboard`)
  }

  // Export selected to CSV
  const handleExportSelectedCsv = () => {
    if (selectedStudents.length === 0) return

    const headers = [
      'Candidate Code',
      'Full Name',
      'Mobile',
      'WhatsApp',
      'Email',
      'Status',
      'Total Net Fee (AED)',
      'Total Paid (AED)',
      'Total Balance (AED)',
      'University',
      'Course',
    ]

    const rows = selectedStudents.map((s) => [
      csvCell(s.student_code),
      csvCell(s.full_name),
      csvCell(s.mobile),
      csvCell(s.whatsapp),
      csvCell(s.email),
      csvCell(s.candidate_status),
      s.total_net_fee ?? 0,
      s.total_paid ?? 0,
      s.total_balance ?? 0,
      csvCell(s.university_names),
      csvCell(s.course_names),
    ])

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n')

    // Blob instead of an encodeURI'd data: URI — encodeURI leaves '#' raw, which the
    // browser treats as a fragment and silently truncates the file (e.g. "Flat #4").
    // BOM so Excel opens UTF-8 (Arabic names) correctly.
    const url = URL.createObjectURL(new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `EduBridge_Candidates_Selection_${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    toast.success(`Exported ${selectedStudents.length} candidates to CSV`)
  }

  const renderRowMenu = (id: string, code: string | null, name: string) => (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className={cn('h-9 w-9 rounded-lg text-[#6B7272] hover:text-[#0A0A0A] hover:bg-[#F5F6F6]', FOCUS_RING)}
            aria-label={`More actions for ${name}`}
          />
        }
      >
        <MoreVertical className="w-4 h-4" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="bg-white border-[#E4E7E7] rounded-xl shadow-lg w-52 p-1 text-sm">
        <DropdownMenuItem onClick={() => router.push(`/candidates/${id}`)} className="cursor-pointer gap-2 py-2">
          <ExternalLink className="w-4 h-4 text-[#6B7272]" aria-hidden="true" />
          Open profile
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleCopyCode(code)} className="cursor-pointer gap-2 py-2">
          <Copy className="w-4 h-4 text-[#6B7272]" aria-hidden="true" />
          Copy candidate code
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => router.push(`/receipts/new?studentId=${id}`)}
          className="cursor-pointer gap-2 py-2"
        >
          <CreditCard className="w-4 h-4 text-[#6B7272]" aria-hidden="true" />
          Record payment
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => router.push(`/candidates/${id}?tab=documents`)}
          className="cursor-pointer gap-2 py-2"
        >
          <Upload className="w-4 h-4 text-[#6B7272]" aria-hidden="true" />
          Request documents
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )

  // Row navigation handler
  const handleRowClick = (studentId: string, e?: React.MouseEvent) => {
    if (e) {
      const target = e.target as HTMLElement
      if (
        target?.closest('input[type="checkbox"]') ||
        target?.closest('button') ||
        target?.closest('a')
      ) {
        return
      }
    }
    router.push(`/candidates/${studentId}`)
  }

  // Empty / No Results states
  if (students.length === 0) {
    if (hasActiveFilters) {
      return (
        <div className="rounded-[14px] border border-dashed border-[#E4E7E7] bg-white p-12 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F5F6F6] text-[#6B7272]">
            <Users className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-bold text-[#0A0A0A]">
            No matching candidates found
          </h3>
          <p className="mt-1 text-xs text-[#6B7272] max-w-sm mx-auto">
            Try adjusting your search terms, changing the university/course filter, or switching status tabs.
          </p>
          <div className="mt-5">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push('/candidates')}
              className="rounded-xl border-[#E4E7E7] text-xs font-semibold gap-1.5 h-10 px-4"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear all filters
            </Button>
          </div>
        </div>
      )
    }

    return (
      <div className="rounded-[14px] border border-dashed border-[#E4E7E7] bg-white p-12 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E6F6F2] text-[#00A57E]">
          <Users className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-base font-bold text-[#0A0A0A]">
          No candidates yet
        </h3>
        <p className="mt-1 text-xs text-[#6B7272] max-w-sm mx-auto">
          Admit candidates to partner universities, configure installment packages, and issue instant receipts.
        </p>
        {onAddCandidate && (
          <div className="mt-5">
            <Button
              type="button"
              onClick={onAddCandidate}
              className="bg-[#00A57E] hover:bg-[#00805F] text-white rounded-xl text-xs font-semibold gap-1.5 h-10 px-5 shadow-sm"
            >
              <UserPlus className="w-4 h-4" />
              Add your first candidate
            </Button>
          </div>
        )}
      </div>
    )
  }

  // Pagination calculation
  const startItem = (currentPage - 1) * pageSize + 1
  const endItem = Math.min(currentPage * pageSize, totalCount)

  return (
    <div className="space-y-4">
      {/* --------------------------------------------------------------------- */}
      {/* DESKTOP TABLE VIEW (>=1024px)                                         */}
      {/* Column budget: fixed widths on th (table-fixed). Candidate + Program  */}
      {/* share the remaining space. Contact gets its own column only at 2xl;   */}
      {/* below that it folds into the Candidate cell so nothing clips.         */}
      {/* --------------------------------------------------------------------- */}
      <div className="hidden lg:block rounded-[14px] bg-white border border-[#E4E7E7] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <Table className="table-fixed w-full min-w-[880px]">
            <TableHeader className="bg-[#F5F6F6] border-b border-[#E4E7E7]">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-12 pl-4 pr-2 py-3">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={(e) => handleSelectAll(e.target.checked)}
                    className={CHECKBOX_CLASS}
                    aria-label="Select all candidates on this page"
                  />
                </TableHead>
                <TableHead className={cn(TH_CLASS, 'pl-2')}>Candidate</TableHead>
                <TableHead className={cn(TH_CLASS, 'hidden 2xl:table-cell w-[200px]')}>Contact</TableHead>
                <TableHead className={TH_CLASS}>Program</TableHead>
                <TableHead className={cn(TH_CLASS, 'w-[184px]')}>Payment</TableHead>
                <TableHead className={cn(TH_CLASS, 'w-[160px]')}>Balance</TableHead>
                <TableHead
                  className={cn(
                    TH_CLASS,
                    'w-[128px] text-right pr-4 sticky right-0 z-20 bg-[#F5F6F6] shadow-[-6px_0_8px_-6px_rgba(0,0,0,0.08)] xl:shadow-none'
                  )}
                >
                  <span className="sr-only">Row </span>Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.map((c) => {
                if (!c.id) return null
                const studentId = c.id
                const candidateName = c.full_name || 'Candidate'
                const isSelected = selectedIds.includes(studentId)
                const netFee = Number(c.total_net_fee || 0)
                const paid = Number(c.total_paid || 0)
                const balance = Number(c.total_balance || 0)
                const pct = netFee > 0 ? Math.min(100, Math.round((paid / netFee) * 100)) : 0
                const activeTotal = c.total_doc_types_count ?? 7
                const docsRatio = `${c.verified_docs_count || 0}/${activeTotal}`
                const cleanPhone = cleanPhoneForWhatsApp(c.whatsapp || c.mobile)
                const phoneLabel = formatPhoneNumber(c.mobile)
                const lastPaidTitle = c.last_payment_at
                  ? `Last payment: ${formatDubaiDateTime(c.last_payment_at)}`
                  : 'No payments yet'

                const contactLinks = (
                  <>
                    {c.mobile && (
                      <a
                        href={`tel:${c.mobile}`}
                        title={`Call ${phoneLabel}`}
                        aria-label={`Call ${candidateName}`}
                        className={ICON_LINK_CLASS}
                      >
                        <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                    {cleanPhone && (
                      <a
                        href={`https://wa.me/${cleanPhone}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Chat on WhatsApp"
                        aria-label={`WhatsApp ${candidateName}`}
                        className={ICON_LINK_CLASS}
                      >
                        <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </>
                )

                return (
                  <TableRow
                    key={studentId}
                    tabIndex={0}
                    role="link"
                    aria-label={`View ${candidateName}`}
                    onClick={(e) => handleRowClick(studentId, e)}
                    onKeyDown={(e) => {
                      const target = e.target as HTMLElement
                      if (target?.closest('input') || target?.closest('button') || target?.closest('a')) {
                        return
                      }
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        handleRowClick(studentId)
                      }
                    }}
                    className={cn(
                      'cursor-pointer border-b border-[#E4E7E7]/70 last:border-b-0 transition-colors group outline-none',
                      'focus-visible:bg-[#E6F6F2]/50 focus-visible:shadow-[inset_3px_0_0_#00A57E]',
                      isSelected ? 'bg-[#E6F6F2]/40' : 'hover:bg-[#F5F6F6]/80'
                    )}
                  >
                    {/* 1. Checkbox */}
                    <TableCell className="pl-4 pr-2 py-3.5 align-middle" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => e.stopPropagation()}
                        onChange={() => {
                          setSelectedIds((prev) =>
                            prev.includes(studentId) ? prev.filter((item) => item !== studentId) : [...prev, studentId]
                          )
                        }}
                        className={CHECKBOX_CLASS}
                        aria-label={`Select ${candidateName}`}
                      />
                    </TableCell>

                    {/* 2. Candidate (+ contact line below 2xl) */}
                    <TableCell className="py-3.5 pl-2 pr-4 align-middle">
                      <div className="flex items-center gap-3 min-w-0">
                        <CandidateAvatar name={candidateName} code={c.student_code} size="md" className="shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div
                            className="font-semibold text-sm text-[#0A0A0A] group-hover:text-[#00805F] transition-colors truncate"
                            title={candidateName}
                          >
                            {candidateName}
                          </div>
                          <div className="flex items-center gap-1.5 mt-1 min-w-0">
                            <span className="font-mono text-xs text-[#6B7272] shrink-0">{c.student_code}</span>
                            <span
                              className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-[#F5F6F6] text-[#6B7272] border border-[#E4E7E7] shrink-0 tabular-nums"
                              title={`Verified documents: ${c.verified_docs_count || 0} of ${activeTotal} active types`}
                            >
                              Docs {docsRatio}
                            </span>
                            {c.enrollment_count && c.enrollment_count > 1 ? (
                              <span
                                className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-[#E6F6F2] text-[#00805F] border border-[#CCEDE5] min-w-0 truncate"
                                title={`${c.enrollment_count} programs`}
                              >
                                {c.enrollment_count} programs
                              </span>
                            ) : null}
                          </div>
                          {/* Contact fallback for <1536px */}
                          <div className="2xl:hidden flex items-center gap-0.5 mt-1 min-w-0" onClick={(e) => e.stopPropagation()}>
                            <span className="text-xs text-[#6B7272] tabular-nums truncate mr-0.5" title={c.email || phoneLabel}>
                              {phoneLabel}
                            </span>
                            {contactLinks}
                          </div>
                        </div>
                      </div>
                    </TableCell>

                    {/* 3. Contact (2xl only) */}
                    <TableCell className="hidden 2xl:table-cell py-3.5 pr-4 align-middle" onClick={(e) => e.stopPropagation()}>
                      <div className="min-w-0">
                        <div className="flex items-center gap-0.5 min-w-0">
                          <span className="text-xs text-[#0A0A0A] font-medium tabular-nums truncate mr-0.5" title={phoneLabel}>
                            {phoneLabel}
                          </span>
                          {contactLinks}
                        </div>
                        {c.email && (
                          <div className="text-xs text-[#6B7272] truncate mt-0.5" title={c.email}>
                            {c.email}
                          </div>
                        )}
                      </div>
                    </TableCell>

                    {/* 4. Program (truncated with title) */}
                    <TableCell className="py-3.5 pr-4 align-middle">
                      <div className="min-w-0">
                        <div
                          className="font-medium text-sm text-[#0A0A0A] truncate"
                          title={c.university_names || 'No university'}
                        >
                          {c.university_names || '—'}
                        </div>
                        <div className="text-xs text-[#6B7272] truncate mt-0.5" title={c.course_names || 'No course'}>
                          {c.course_names || '—'}
                        </div>
                      </div>
                    </TableCell>

                    {/* 5. Payment: paid / fee / last payment, never truncated */}
                    <TableCell className="py-3.5 pr-4 align-middle">
                      <div className="space-y-1 tabular-nums whitespace-nowrap">
                        <div className="flex items-baseline justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#0A0A0A]">{formatAED(paid)}</span>
                          <span className="text-[11px] font-medium text-[#6B7272]">{pct}%</span>
                        </div>
                        <div
                          className="w-full h-1.5 rounded-full bg-[#E4E7E7] overflow-hidden"
                          role="progressbar"
                          aria-valuenow={pct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${pct}% of fee paid`}
                        >
                          <div className="h-full bg-[#00A57E] rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                        <div className="text-[11px] text-[#6B7272]">of {formatAED(netFee)}</div>
                        <div className="text-[11px] text-[#6B7272]" title={lastPaidTitle}>
                          {c.last_payment_at ? `Last paid ${formatRelativeTime(c.last_payment_at)}` : 'No payments yet'}
                        </div>
                      </div>
                    </TableCell>

                    {/* 6. Balance: amount + status pill on separate lines */}
                    <TableCell className="py-3.5 pr-4 align-middle">
                      <div className="flex flex-col items-start gap-1.5">
                        {balance > 0 && (
                          <span className="text-sm font-semibold text-[#0A0A0A] tabular-nums whitespace-nowrap">
                            {formatAED(balance)}
                          </span>
                        )}
                        <BalancePill status={c.candidate_status} balance={c.total_balance} showAmount={false} />
                      </div>
                    </TableCell>

                    {/* 7. Actions (sticky right when the table scrolls) */}
                    <TableCell
                      className={cn(
                        'py-3.5 pl-2 pr-4 align-middle sticky right-0 z-10 transition-colors shadow-[-6px_0_8px_-6px_rgba(0,0,0,0.08)] xl:shadow-none',
                        isSelected ? 'bg-[#EDF8F5]' : 'bg-white group-hover:bg-[#F8F9F9]'
                      )}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => router.push(`/receipts/new?studentId=${c.id}`)}
                          className={cn(
                            'h-9 px-3 rounded-lg border-[#CCEDE5] bg-white text-xs font-semibold text-[#00805F] gap-1.5',
                            'hover:bg-[#E6F6F2] hover:text-[#00805F] hover:border-[#00A57E]',
                            FOCUS_RING
                          )}
                          aria-label={`Record payment for ${candidateName}`}
                        >
                          <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
                          Pay
                        </Button>
                        {renderRowMenu(c.id, c.student_code, candidateName)}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* MOBILE / TABLET CARD VIEW (<1024px)                                   */}
      {/* --------------------------------------------------------------------- */}
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:hidden gap-3" aria-label="Candidates">
        {students.map((c) => {
          if (!c.id) return null
          const studentId = c.id
          const candidateName = c.full_name || 'Candidate'
          const isSelected = selectedIds.includes(studentId)
          const netFee = Number(c.total_net_fee || 0)
          const paid = Number(c.total_paid || 0)
          const balance = Number(c.total_balance || 0)
          const pct = netFee > 0 ? Math.min(100, Math.round((paid / netFee) * 100)) : 0
          const cleanPhone = cleanPhoneForWhatsApp(c.whatsapp || c.mobile)

          return (
            <li
              key={studentId}
              tabIndex={0}
              role="link"
              aria-label={`View ${candidateName}`}
              onClick={(e) => handleRowClick(studentId, e)}
              onKeyDown={(e) => {
                const target = e.target as HTMLElement
                if (target?.closest('input') || target?.closest('button') || target?.closest('a')) return
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  handleRowClick(studentId)
                }
              }}
              className={cn(
                'rounded-[14px] bg-white border p-4 flex flex-col gap-3 transition-colors cursor-pointer shadow-xs active:bg-[#F5F6F6]/60 outline-none',
                'focus-visible:ring-2 focus-visible:ring-[#00A57E] focus-visible:ring-offset-2',
                isSelected ? 'border-[#00A57E] ring-1 ring-[#00A57E]' : 'border-[#E4E7E7]'
              )}
            >
              {/* Header: avatar, name, code, status pill */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <CandidateAvatar name={candidateName} code={c.student_code} size="md" className="shrink-0" />
                  <div className="min-w-0">
                    <span className="font-semibold text-[15px] leading-tight text-[#0A0A0A] block truncate" title={candidateName}>
                      {candidateName}
                    </span>
                    <span className="font-mono text-xs text-[#6B7272] block mt-0.5">{c.student_code}</span>
                  </div>
                </div>
                <BalancePill status={c.candidate_status} balance={c.total_balance} showAmount={false} className="shrink-0" />
              </div>

              {/* Program */}
              <div className="text-xs bg-[#F5F6F6] px-3 py-2.5 rounded-xl space-y-0.5 min-w-0">
                <div className="font-semibold text-sm text-[#0A0A0A] truncate" title={c.university_names || undefined}>
                  {c.university_names || 'No program assigned'}
                </div>
                {c.course_names && (
                  <div className="text-xs text-[#6B7272] truncate" title={c.course_names}>
                    {c.course_names}
                  </div>
                )}
              </div>

              {/* Money summary: three labelled figures, full width, no truncation */}
              <div className="space-y-2">
                <dl className="grid grid-cols-3 gap-2 tabular-nums">
                  <div className="min-w-0">
                    <dt className="text-[11px] text-[#6B7272]">Paid</dt>
                    <dd className="text-xs font-semibold text-[#0A0A0A] break-words">{formatAED(paid)}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-[11px] text-[#6B7272]">Net fee</dt>
                    <dd className="text-xs font-medium text-[#0A0A0A] break-words">{formatAED(netFee)}</dd>
                  </div>
                  <div className="min-w-0 text-right">
                    <dt className="text-[11px] text-[#6B7272]">Balance</dt>
                    <dd
                      className={cn(
                        'text-xs font-semibold break-words',
                        balance > 0 ? 'text-[#B7791F]' : 'text-[#00805F]'
                      )}
                    >
                      {formatAED(balance)}
                    </dd>
                  </div>
                </dl>
                <div
                  className="w-full h-1.5 rounded-full bg-[#E4E7E7] overflow-hidden"
                  role="progressbar"
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${pct}% of fee paid`}
                >
                  <div className="h-full bg-[#00A57E] rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>

              {/* Footer: last payment + 44px actions */}
              <div
                className="flex items-center justify-between gap-2 pt-3 border-t border-[#E4E7E7]/70"
                onClick={(e) => e.stopPropagation()}
              >
                <span
                  className="text-xs text-[#6B7272] min-w-0 truncate"
                  title={c.last_payment_at ? formatDubaiDateTime(c.last_payment_at) : undefined}
                >
                  {c.last_payment_at ? `Last paid ${formatRelativeTime(c.last_payment_at)}` : 'No payments yet'}
                </span>

                <div className="flex items-center gap-2 shrink-0">
                  {c.mobile && (
                    <a
                      href={`tel:${c.mobile}`}
                      aria-label={`Call ${candidateName}`}
                      className={MOBILE_ICON_BTN_CLASS}
                    >
                      <Phone className="w-4 h-4" aria-hidden="true" />
                    </a>
                  )}
                  {cleanPhone && (
                    <a
                      href={`https://wa.me/${cleanPhone}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`WhatsApp ${candidateName}`}
                      className={MOBILE_ICON_BTN_CLASS}
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    </a>
                  )}
                  <Button
                    type="button"
                    onClick={() => router.push(`/receipts/new?studentId=${studentId}`)}
                    className={cn(
                      'h-11 px-4 rounded-xl bg-[#00A57E] hover:bg-[#00805F] text-white text-sm font-semibold gap-1.5',
                      FOCUS_RING
                    )}
                    aria-label={`Record payment for ${candidateName}`}
                  >
                    <CreditCard className="w-4 h-4" aria-hidden="true" />
                    Pay
                  </Button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      {/* --------------------------------------------------------------------- */}
      {/* BULK SELECTION ACTION BAR (Floating at bottom when rows are selected) */}
      {/* --------------------------------------------------------------------- */}
      {selectedIds.length > 0 && (
        <div className="fixed bottom-16 lg:bottom-6 inset-x-4 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-40 bg-[#0A0A0A] text-white px-4 py-3 rounded-2xl shadow-xl flex flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:max-w-xl sm:w-max border border-white/10 animate-in fade-in slide-in-from-bottom-4 duration-200">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[#00A57E] text-white text-xs font-bold flex items-center justify-center">
              {selectedIds.length}
            </span>
            <span className="text-xs font-semibold text-white/90">
              {selectedIds.length === 1 ? 'candidate selected' : 'candidates selected'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleExportSelectedCsv}
              className="bg-white/10 hover:bg-white/20 border-white/20 text-white rounded-xl text-xs h-10 px-3"
            >
              <Download className="w-3.5 h-3.5 mr-1" />
              Export CSV
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={() => setWhatsAppModalOpen(true)}
              className="bg-[#00A57E] hover:bg-[#00805F] text-white rounded-xl text-xs font-semibold h-10 px-3"
            >
              <MessageCircle className="w-3.5 h-3.5 mr-1" />
              Send WhatsApp reminders
            </Button>

            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-xs text-white/70 hover:text-white px-2 h-10 rounded-lg focus-visible:outline-2 focus-visible:outline-white"
            >
              Clear selection
            </button>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* PAGINATION BAR                                                        */}
      {/* --------------------------------------------------------------------- */}
      <nav aria-label="Pagination" className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1 text-xs text-[#6B7272]">
        <div className="flex items-center gap-3">
          <span>
            Showing <strong className="font-semibold text-[#0A0A0A] tabular-nums">{startItem}–{endItem}</strong> of{' '}
            <strong className="font-semibold text-[#0A0A0A] tabular-nums">{totalCount}</strong> candidates
          </span>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px]">Rows:</span>
            <Select
              value={pageSize.toString()}
              onValueChange={handlePageSizeChange}
            >
              <SelectTrigger className="h-11 sm:h-9 w-20 rounded-lg border-[#E4E7E7] bg-white text-xs" aria-label="Rows per page">
                <SelectValue placeholder={pageSize.toString()} />
              </SelectTrigger>
              <SelectContent className="bg-white border-[#E4E7E7] rounded-xl shadow-lg">
                <SelectItem value="25" className="text-xs">25</SelectItem>
                <SelectItem value="50" className="text-xs">50</SelectItem>
                <SelectItem value="100" className="text-xs">100</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage <= 1}
            onClick={() => handlePageChange(currentPage - 1)}
            className="h-11 sm:h-9 px-3 rounded-lg border-[#E4E7E7] bg-white text-xs font-semibold disabled:opacity-50"
          >
            <ChevronLeft className="w-3.5 h-3.5 mr-0.5" />
            Prev
          </Button>

          <span className="px-2 font-medium text-[#0A0A0A] tabular-nums">
            {currentPage} of {totalPages}
          </span>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage >= totalPages}
            onClick={() => handlePageChange(currentPage + 1)}
            className="h-11 sm:h-9 px-3 rounded-lg border-[#E4E7E7] bg-white text-xs font-semibold disabled:opacity-50"
          >
            Next
            <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
          </Button>
        </div>
      </nav>

      {/* WhatsApp Reminder Review Dialog */}
      <WhatsAppReminderDialog
        open={whatsAppModalOpen}
        onOpenChange={setWhatsAppModalOpen}
        candidates={selectedStudents}
      />
    </div>
  )
}
