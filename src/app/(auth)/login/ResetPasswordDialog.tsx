'use client'

import React, { useState } from 'react'
import { ArrowLeft, KeyRound, Loader2, Mail, MailCheck } from 'lucide-react'
import { requestPasswordResetAction } from './actions'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

type Props = {
  /** Id of the sign-in email input, used to prefill the reset form. */
  loginEmailInputId: string
}

const primaryButton =
  'w-full min-h-[44px] h-11 bg-[#00A57E] hover:bg-[#00805F] text-white rounded-xl font-medium text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed'

export function ResetPasswordDialog({ loginEmailInputId }: Props) {
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)

  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    if (next) {
      // Carry over whatever was typed in the sign-in form.
      const loginInput = document.getElementById(loginEmailInputId) as HTMLInputElement | null
      setEmail(loginInput?.value.trim() ?? '')
    } else {
      setError(null)
      setSentTo(null)
      setPending(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = email.trim()
    if (!trimmed) return
    setPending(true)
    setError(null)
    try {
      const res = await requestPasswordResetAction(trimmed)
      if (res?.error) {
        setError(res.error)
      } else {
        setSentTo(trimmed)
      }
    } catch {
      // Usually a page left open across a deploy (stale server action) or a network drop.
      setError('Something went wrong. Refresh the page and try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger className="text-xs text-[#00A57E] hover:text-[#00805F] hover:underline font-medium rounded cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A57E] focus-visible:ring-offset-2">
        Forgot password?
      </DialogTrigger>

      <DialogContent className="sm:max-w-[420px]">
        {sentTo ? (
          <DialogBody className="px-6 pt-8 pb-6 sm:pt-10 flex flex-col items-center text-center space-y-0">
            <div className="h-14 w-14 rounded-full bg-[#E6F6F2] flex items-center justify-center mb-4">
              <MailCheck className="h-7 w-7 text-[#00A57E]" aria-hidden />
            </div>
            <DialogTitle className="text-lg sm:text-xl">Check your inbox</DialogTitle>
            <DialogDescription className="text-sm sm:text-sm mt-2 max-w-[320px]">
              If <span className="font-medium text-[#0A0A0A] break-all">{sentTo}</span> has a
              portal account, a reset link is on its way. It can take a minute — check spam too.
            </DialogDescription>
            <div className="w-full pt-6 space-y-2">
              <DialogClose className={primaryButton}>
                <ArrowLeft className="h-4 w-4" aria-hidden />
                Back to sign in
              </DialogClose>
              <button
                type="button"
                onClick={() => setSentTo(null)}
                className="w-full min-h-[44px] text-sm font-medium text-[#6B7272] hover:text-[#0A0A0A] rounded-xl cursor-pointer transition-colors"
              >
                Use a different email
              </button>
            </div>
          </DialogBody>
        ) : (
          <>
            <DialogHeader className="border-b-0 pt-6 pb-0 pr-14 gap-0">
              <div className="h-11 w-11 rounded-xl bg-[#E6F6F2] flex items-center justify-center mb-4">
                <KeyRound className="h-5 w-5 text-[#00A57E]" aria-hidden />
              </div>
              <DialogTitle className="text-lg sm:text-xl">Reset your password</DialogTitle>
              <DialogDescription className="text-sm sm:text-sm mt-1.5">
                Enter the email you sign in with and we’ll send you a secure link to choose a new
                password.
              </DialogDescription>
            </DialogHeader>

            <DialogBody className="px-6 pt-5 pb-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="reset-email" className="text-xs font-medium text-[#0A0A0A]">
                    Work email
                  </Label>
                  <div className="relative">
                    <Mail
                      className="w-4 h-4 text-[#6B7272] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden
                    />
                    <Input
                      id="reset-email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      autoFocus
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        if (error) setError(null)
                      }}
                      placeholder="name@edubridgeeducation.com"
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? 'reset-email-error' : undefined}
                      className="pl-9 text-sm rounded-xl h-11 border-[#E4E7E7] focus-visible:ring-[#00A57E]"
                    />
                  </div>
                  {error && (
                    <p id="reset-email-error" role="alert" className="text-xs text-[#C53030]">
                      {error}
                    </p>
                  )}
                </div>

                <button type="submit" disabled={pending || !email.trim()} className={primaryButton}>
                  {pending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                      <span>Sending link…</span>
                    </>
                  ) : (
                    'Send reset link'
                  )}
                </button>

                <DialogClose className="w-full min-h-[44px] text-sm font-medium text-[#6B7272] hover:text-[#0A0A0A] rounded-xl cursor-pointer transition-colors flex items-center justify-center gap-1.5">
                  <ArrowLeft className="h-4 w-4" aria-hidden />
                  Back to sign in
                </DialogClose>
              </form>
            </DialogBody>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
