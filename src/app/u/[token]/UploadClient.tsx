'use client'

import React, { useState, useRef } from 'react'
import {
  Camera,
  Upload,
  CheckCircle2,
  AlertCircle,
  FileText,
  Loader2,
  Lightbulb,
  PartyPopper,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { processFileForUpload, formatFileSize } from '@/lib/documents/client-compress'

interface DocumentTypeItem {
  id: string
  name: string
  slug: string
  helper_text: string | null
  display_order: number
}

interface UploadClientProps {
  token: string
  firstName: string
  requestedTypes: DocumentTypeItem[]
  /** Pre-formatted on the server in Asia/Dubai, so server and client render the same text. */
  expiresLabel: string
}

interface SessionUpload {
  id: string
  documentTypeId: string
  fileName: string
  previewUrl: string
  sizeFormatted: string
}

export function UploadClient({
  token,
  firstName,
  requestedTypes,
  expiresLabel,
}: UploadClientProps) {
  const [activeUploads, setActiveUploads] = useState<Record<string, boolean>>({})
  const [compressingState, setCompressingState] = useState<Record<string, string>>({})
  const [errorMessages, setErrorMessages] = useState<Record<string, string>>({})
  const [uploadedSession, setUploadedSession] = useState<SessionUpload[]>([])
  const [idProofChoices, setIdProofChoices] = useState<Record<string, 'aadhaar_masked' | 'passport'>>({})
  const [otherTitles, setOtherTitles] = useState<Record<string, string>>({})

  // File input refs for each card (camera and gallery)
  const cameraInputRefs = useRef<Record<string, HTMLInputElement | null>>({})
  const galleryInputRefs = useRef<Record<string, HTMLInputElement | null>>({})


  const handleFileSelected = async (docType: DocumentTypeItem, file: File) => {
    const typeId = docType.id
    setErrorMessages((prev) => ({ ...prev, [typeId]: '' }))
    setCompressingState((prev) => ({ ...prev, [typeId]: 'Preparing and compressing file...' }))

    try {
      const isPhoto = docType.slug === 'passport-size-photo'
      const processed = await processFileForUpload(file, isPhoto)

      // Show size reduction banner
      const beforeStr = formatFileSize(processed.originalSize)
      const afterStr = formatFileSize(processed.compressedSize)
      setCompressingState((prev) => ({
        ...prev,
        [typeId]: `Optimized: ${beforeStr} → ${afterStr}. Uploading...`,
      }))
      setActiveUploads((prev) => ({ ...prev, [typeId]: true }))

      // Prepare form data
      const formData = new FormData()
      formData.append('documentTypeId', typeId)
      formData.append('file', processed.file)

      if (docType.slug === 'id-proof-aadhaar-passport') {
        const choice = idProofChoices[typeId] || 'aadhaar_masked'
        formData.append('idProofKind', choice)
        formData.append('title', choice === 'passport' ? 'Passport Copy' : 'Masked Aadhaar')
      } else if (docType.slug === 'other') {
        const customTitle = otherTitles[typeId]?.trim() || 'Other Document'
        formData.append('title', customTitle)
      } else {
        formData.append('title', docType.name)
      }

      // POST to public endpoint
      const res = await fetch(`/api/public/uploads/${token}`, {
        method: 'POST',
        body: formData,
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Upload failed. Please try again.')
      }

      // Success
      setUploadedSession((prev) => [
        ...prev,
        {
          id: data.document.id,
          documentTypeId: typeId,
          fileName: processed.file.name,
          previewUrl: processed.previewUrl,
          sizeFormatted: afterStr,
        },
      ])
    } catch (err: unknown) {
      console.error('Upload error:', err)
      setErrorMessages((prev) => ({
        ...prev,
        [typeId]: err instanceof Error ? err.message : 'Upload failed. Please try again.',
      }))
    } finally {
      setActiveUploads((prev) => ({ ...prev, [typeId]: false }))
      setCompressingState((prev) => ({ ...prev, [typeId]: '' }))
    }
  }


  const doneCount = requestedTypes.filter((t) => uploadedSession.some((u) => u.documentTypeId === t.id)).length
  const total = requestedTypes.length
  const allDone = doneCount === total

  return (
    <div className="space-y-5">
      {/* Intro */}
      <section className="rounded-2xl border border-[#E4E7E7] bg-white p-5 shadow-xs sm:p-6">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[#0A0A0A]">Hi {firstName},</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#6B7272]">
          Please upload the {total === 1 ? 'document' : `${total} documents`} below. This link works until{' '}
          <span className="font-semibold text-[#0A0A0A]">{expiresLabel}</span>.
        </p>

        {/* Progress */}
        <div className="mt-5">
          <div className="flex items-baseline justify-between text-xs">
            <span className="font-semibold text-[#0A0A0A]">Your progress</span>
            <span className="tabular-nums text-[#6B7272]" aria-live="polite">
              {doneCount} of {total} uploaded
            </span>
          </div>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-[#E4E7E7]"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={doneCount}
            aria-label="Documents uploaded"
          >
            <div
              className="h-full rounded-full bg-[#00A57E] transition-[width] duration-500"
              style={{ width: `${total ? (doneCount / total) * 100 : 0}%` }}
            />
          </div>
        </div>

        {/* Tips */}
        <div className="mt-5 rounded-xl bg-[#E6F6F2] p-4">
          <p className="flex items-center gap-2 text-xs font-semibold text-[#00805F]">
            <Lightbulb className="h-4 w-4" aria-hidden />
            For a clear scan
          </p>
          <ul className="mt-2 space-y-1 pl-6 text-xs leading-relaxed text-[#00805F] list-disc marker:text-[#00A57E]">
            <li>Use good light and place the document flat</li>
            <li>Keep all 4 corners inside the photo</li>
            <li>PDFs must be under 2 MB</li>
          </ul>
        </div>
      </section>

      {allDone && (
        <section
          className="flex items-start gap-3 rounded-2xl border border-[#00A57E] bg-[#E6F6F2] p-4"
          role="status"
        >
          <PartyPopper className="mt-0.5 h-5 w-5 shrink-0 text-[#00805F]" aria-hidden />
          <div>
            <p className="text-sm font-semibold text-[#0A0A0A]">All documents received, thank you!</p>
            <p className="mt-0.5 text-xs text-[#00805F]">
              You can close this page. You can still add more files below until the link expires.
            </p>
          </div>
        </section>
      )}

      {/* Requested documents */}
      <ol className="space-y-4">
        {requestedTypes.map((docType, index) => {
          const typeId = docType.id
          const isUploading = activeUploads[typeId]
          const compressText = compressingState[typeId]
          const errorText = errorMessages[typeId]
          const sessionFiles = uploadedSession.filter((u) => u.documentTypeId === typeId)
          const isDone = sessionFiles.length > 0
          const isIdProof = docType.slug === 'id-proof-aadhaar-passport'
          const selectedIdProof = idProofChoices[typeId] || 'aadhaar_masked'
          const isOther = docType.slug === 'other'

          return (
            <li
              key={docType.id}
              className={cn(
                'rounded-2xl border bg-white p-4 shadow-xs transition-colors sm:p-5',
                isDone ? 'border-[#00A57E]' : 'border-[#E4E7E7]'
              )}
            >
              {/* Header: step number, name, status */}
              <div className="flex items-start gap-3">
                <span
                  aria-hidden
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums',
                    isDone ? 'bg-[#00A57E] text-white' : 'bg-[#F5F6F6] text-[#6B7272]'
                  )}
                >
                  {isDone ? <CheckCircle2 className="h-4 w-4" /> : index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <h2 className="text-base font-semibold leading-snug text-[#0A0A0A]">{docType.name}</h2>
                    <span
                      className={cn(
                        'shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                        isDone ? 'bg-[#E6F6F2] text-[#00805F]' : 'bg-[#F5F6F6] text-[#6B7272]'
                      )}
                    >
                      {isDone ? `Uploaded${sessionFiles.length > 1 ? ` (${sessionFiles.length})` : ''}` : 'Needed'}
                    </span>
                  </div>
                  {docType.helper_text && (
                    <p className="mt-1 text-xs leading-relaxed text-[#6B7272]">{docType.helper_text}</p>
                  )}
                </div>
              </div>

              <div className="mt-4 space-y-3">
                {/* ID proof choice */}
                {isIdProof && (
                  <div className="space-y-2">
                    <p id={`idkind-${typeId}`} className="text-xs font-semibold text-[#0A0A0A]">
                      Which ID are you uploading?
                    </p>
                    <div role="radiogroup" aria-labelledby={`idkind-${typeId}`} className="grid grid-cols-2 gap-2">
                      {(
                        [
                          ['aadhaar_masked', 'Masked Aadhaar'],
                          ['passport', 'Passport'],
                        ] as const
                      ).map(([value, label]) => {
                        const checked = selectedIdProof === value
                        return (
                          <button
                            key={value}
                            type="button"
                            role="radio"
                            aria-checked={checked}
                            disabled={isUploading}
                            onClick={() => setIdProofChoices((prev) => ({ ...prev, [typeId]: value }))}
                            className={cn(
                              'min-h-11 rounded-xl border px-3 text-sm font-medium transition-colors',
                              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A57E] focus-visible:ring-offset-1',
                              checked
                                ? 'border-[#00A57E] bg-[#E6F6F2] text-[#00805F]'
                                : 'border-[#E4E7E7] bg-white text-[#6B7272] hover:bg-[#F5F6F6]'
                            )}
                          >
                            {label}
                          </button>
                        )
                      })}
                    </div>
                    <p className="rounded-lg bg-[#B7791F]/10 p-3 text-xs leading-relaxed text-[#8A5A14]">
                      {selectedIdProof === 'aadhaar_masked' ? (
                        <>
                          Upload only the <strong>masked</strong> Aadhaar (last 4 digits visible), downloaded from
                          mAadhaar or myaadhaar.uidai.gov.in.
                        </>
                      ) : (
                        <>Upload the front and back pages of your passport.</>
                      )}
                    </p>
                  </div>
                )}

                {/* Title for "Other" */}
                {isOther && (
                  <div className="space-y-1.5">
                    <label htmlFor={`title-${typeId}`} className="text-xs font-semibold text-[#0A0A0A]">
                      What is this document?
                    </label>
                    <input
                      id={`title-${typeId}`}
                      type="text"
                      placeholder="e.g. Experience certificate, SOP, CV"
                      value={otherTitles[typeId] || ''}
                      disabled={isUploading}
                      onChange={(e) => setOtherTitles((prev) => ({ ...prev, [typeId]: e.target.value }))}
                      // 16px on phones so iOS doesn't zoom on focus
                      className="h-11 w-full rounded-xl border border-[#E4E7E7] px-3 text-base text-[#0A0A0A] placeholder:text-[#6B7272]/70 focus:border-[#00A57E] focus:outline-none focus:ring-2 focus:ring-[#00A57E]/20 sm:text-sm"
                    />
                  </div>
                )}

                {/* Hidden inputs */}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  ref={(el) => {
                    cameraInputRefs.current[typeId] = el
                  }}
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) handleFileSelected(docType, f)
                    e.target.value = ''
                  }}
                  disabled={isUploading}
                />
                <input
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,application/pdf,image/heic,image/heif"
                  className="hidden"
                  ref={(el) => {
                    galleryInputRefs.current[typeId] = el
                  }}
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) handleFileSelected(docType, f)
                    e.target.value = ''
                  }}
                  disabled={isUploading}
                />

                {/* Actions: side by side even at 375px (short labels) */}
                {isUploading ? (
                  <div
                    className="flex min-h-11 items-center gap-2 rounded-xl bg-[#E6F6F2] px-3 py-2.5 text-sm text-[#00805F]"
                    role="status"
                  >
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
                    <span>{compressText || 'Uploading…'}</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => cameraInputRefs.current[typeId]?.click()}
                      className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#00A57E] px-3 text-sm font-semibold text-[#00805F] transition-colors hover:bg-[#E6F6F2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A57E] focus-visible:ring-offset-1"
                    >
                      <Camera className="h-4 w-4" aria-hidden />
                      Take photo
                    </button>
                    <button
                      type="button"
                      onClick={() => galleryInputRefs.current[typeId]?.click()}
                      className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#00A57E] px-3 text-sm font-semibold text-white transition-colors hover:bg-[#00805F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A57E] focus-visible:ring-offset-1"
                    >
                      <Upload className="h-4 w-4" aria-hidden />
                      {isDone ? 'Add another' : 'Upload file'}
                    </button>
                  </div>
                )}

                {errorText && (
                  <div
                    className="flex items-start gap-2 rounded-xl border border-[#C53030]/30 bg-[#C53030]/5 p-3 text-sm text-[#C53030]"
                    role="alert"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                    <span className="leading-relaxed">{errorText}</span>
                  </div>
                )}

                {/* Files sent in this visit */}
                {isDone && (
                  <ul className="space-y-2 border-t border-[#E4E7E7] pt-3">
                    {sessionFiles.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center gap-3 rounded-xl border border-[#E4E7E7] bg-[#F5F6F6] p-2"
                      >
                        {item.previewUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.previewUrl}
                            alt=""
                            className="h-10 w-10 shrink-0 rounded-lg border border-[#E4E7E7] object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E4E7E7] bg-white text-[#6B7272]">
                            <FileText className="h-5 w-5" aria-hidden />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-[#0A0A0A]">{item.fileName}</p>
                          <p className="text-xs tabular-nums text-[#6B7272]">{item.sizeFormatted} · sent</p>
                        </div>
                        <CheckCircle2 className="mr-1 h-5 w-5 shrink-0 text-[#00A57E]" aria-label="Uploaded" />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
