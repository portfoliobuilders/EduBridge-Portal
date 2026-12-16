'use client'

import React, { useState } from 'react'
import { Mail, Loader2, Send, Check } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogBody,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import type { EmailSendResult } from '@/lib/email/send-email'

interface SendEmailModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  defaultEmail?: string | null
  guardianEmail?: string | null
  candidateName: string
  guardianName?: string | null
  onSend: (email: string) => Promise<EmailSendResult>
}

function SendEmailForm({
  onClose,
  defaultEmail,
  guardianEmail,
  candidateName,
  guardianName,
  onSend,
}: {
  onClose: () => void
  defaultEmail?: string | null
  guardianEmail?: string | null
  candidateName: string
  guardianName?: string | null
  onSend: (email: string) => Promise<EmailSendResult>
}) {
  const [email, setEmail] = useState(defaultEmail || guardianEmail || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSend = async () => {
    const trimmed = email.trim()
    if (!trimmed) {
      setError('Enter an email address')
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(trimmed)) {
      setError('That doesn’t look like a valid email address')
      return
    }

    setLoading(true)
    try {
      const res = await onSend(trimmed)
      if (res.fallbackMailto && res.mailtoUrl) {
        toast.info(res.message || 'Attachment unavailable — sending link via email client')
        window.location.href = res.mailtoUrl
        onClose()
      } else if (res.success) {
        toast.success(res.message || 'Email sent successfully with PDF attached!')
        onClose()
      } else {
        toast.error(res.error || 'Failed to send email')
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error sending email'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  const recipients = [
    defaultEmail ? { key: 'candidate', role: 'Candidate', name: candidateName, email: defaultEmail } : null,
    guardianEmail
      ? { key: 'guardian', role: 'Guardian', name: guardianName || 'Guardian', email: guardianEmail }
      : null,
  ].filter((r): r is { key: string; role: string; name: string; email: string } => r !== null)

  return (
    <>
      <DialogBody>
        {/* Saved recipients */}
        {recipients.length > 0 && (
          <div className="space-y-2">
            <p id="recipient-quick-label" className="text-xs font-semibold text-[#0A0A0A]">
              Send to
            </p>
            <div
              role="radiogroup"
              aria-labelledby="recipient-quick-label"
              className={cn('grid gap-2', recipients.length > 1 && 'sm:grid-cols-2')}
            >
              {recipients.map((r) => {
                const selected = email.trim().toLowerCase() === r.email.toLowerCase()
                return (
                  <button
                    key={r.key}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={loading}
                    onClick={() => {
                      setEmail(r.email)
                      setError(null)
                    }}
                    className={cn(
                      'flex min-h-11 w-full min-w-0 items-start gap-3 rounded-xl border p-3 text-left transition-colors',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A57E] focus-visible:ring-offset-1',
                      selected
                        ? 'border-[#00A57E] bg-[#E6F6F2]'
                        : 'border-[#E4E7E7] bg-white hover:border-[#CCEDE5] hover:bg-[#F5F6F6]'
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                        selected ? 'border-[#00A57E] bg-[#00A57E]' : 'border-[#6B7272]/50 bg-white'
                      )}
                    >
                      {selected && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11px] font-semibold uppercase tracking-wide text-[#6B7272]">
                        {r.role}
                      </span>
                      <span className="block truncate text-sm font-medium text-[#0A0A0A]">{r.name}</span>
                      <span className="block truncate text-xs text-[#6B7272]">{r.email}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Email input */}
        <div className="space-y-1.5">
          <Label htmlFor="recipientEmail" className="text-xs font-semibold text-[#0A0A0A]">
            {recipients.length > 0 ? 'Or type another email' : 'Recipient email'}
          </Label>
          <Input
            id="recipientEmail"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              setError(null)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                void handleSend()
              }
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'recipientEmail-error' : undefined}
            // 16px on phones so iOS doesn't zoom the page on focus
            className={cn(
              'h-11 rounded-xl border-[#E4E7E7] text-base sm:text-sm',
              error && 'border-[#C53030] focus-visible:ring-[#C53030]/30'
            )}
            disabled={loading}
          />
          {error && (
            <p id="recipientEmail-error" className="text-xs text-[#C53030]">
              {error}
            </p>
          )}
        </div>

        {/* What gets sent */}
        <ul className="space-y-1.5 rounded-xl border border-[#E4E7E7] bg-[#F5F6F6] p-3 text-xs text-[#6B7272]">
          {[
            'Branded EduBridge Education email with letterhead',
            'Official PDF attached',
            'Link for online verification',
          ].map((line) => (
            <li key={line} className="flex items-start gap-2">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00A57E]" aria-hidden />
              {line}
            </li>
          ))}
        </ul>
      </DialogBody>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={loading}
          className="h-11 rounded-xl border-[#E4E7E7] px-5 text-sm"
        >
          Cancel
        </Button>
        <Button
          type="button"
          onClick={handleSend}
          disabled={loading || !email.trim()}
          className="h-11 rounded-xl bg-[#00A57E] px-5 text-sm font-semibold text-white hover:bg-[#00805F]"
        >
          {loading ? (
            <>
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden />
              Sending…
            </>
          ) : (
            <>
              <Send className="mr-1.5 h-4 w-4" aria-hidden />
              Send email
            </>
          )}
        </Button>
      </DialogFooter>
    </>
  )
}

export function SendEmailModal({
  open,
  onOpenChange,
  title,
  description,
  defaultEmail,
  guardianEmail,
  candidateName,
  guardianName,
  onSend,
}: SendEmailModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader className="pr-14">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F6F2] text-[#00A57E]">
              <Mail className="h-5 w-5" aria-hidden />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-base font-semibold text-[#0A0A0A]">
                {title}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {description}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {open && (
          <SendEmailForm
            key={`${defaultEmail || ''}-${guardianEmail || ''}`}
            onClose={() => onOpenChange(false)}
            defaultEmail={defaultEmail}
            guardianEmail={guardianEmail}
            candidateName={candidateName}
            guardianName={guardianName}
            onSend={onSend}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
