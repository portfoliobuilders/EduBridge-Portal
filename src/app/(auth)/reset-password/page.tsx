'use client'

import { useActionState, useEffect, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { Check, Eye, EyeOff, X } from 'lucide-react'
import { resetPasswordAction } from './actions'
import { createClient } from '@/lib/supabase/client'

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-xl bg-[#00A57E] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#00805F] disabled:opacity-60"
    >
      {pending ? 'Saving…' : 'Set new password'}
    </button>
  )
}

const inputClass =
  'w-full rounded-xl border border-[#E4E7E7] pl-4 pr-12 py-3 text-sm text-[#0A0A0A] placeholder-[#6B7272] focus:border-[#00A57E] focus:outline-none focus:ring-2 focus:ring-[#00A57E]/20'

function PasswordField({
  id,
  label,
  value,
  onChange,
  visible,
  onToggle,
  placeholder,
  error,
  describedBy,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  visible: boolean
  onToggle: () => void
  placeholder: string
  error?: string
  describedBy?: string
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-[#0A0A0A]">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={visible ? 'text' : 'password'}
          required
          minLength={8}
          autoComplete="new-password"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={inputClass}
          placeholder={placeholder}
          aria-describedby={describedBy}
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute right-1 top-1/2 -translate-y-1/2 h-11 w-11 flex items-center justify-center rounded-lg text-[#6B7272] hover:text-[#0A0A0A] cursor-pointer"
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}

export default function ResetPasswordPage() {
  const [state, formAction] = useActionState(resetPasswordAction, null)
  // Controlled so typed values survive a failed submit (React resets form actions).
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  // One toggle for both fields: when checking for typos you want to compare them.
  const [visible, setVisible] = useState(false)
  const toggle = () => setVisible((v) => !v)
  const longEnough = password.length >= 8
  const matches = confirm.length > 0 && password === confirm

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash) {
      const hash = window.location.hash.substring(1)
      const params = new URLSearchParams(hash)
      const accessToken = params.get('access_token')
      const refreshToken = params.get('refresh_token')

      if (accessToken) {
        const supabase = createClient()
        supabase.auth
          .setSession({
            access_token: accessToken,
            refresh_token: refreshToken || '',
          })
          .then(() => {
            // Clean up hash from URL without reload
            window.history.replaceState(null, '', window.location.pathname)
          })
      }
    }
  }, [])

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5F6F6] px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm">
        {/* Logo */}
        <div className="mb-6 flex justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/edubridge-logo-color.svg"
            alt="EduBridge Education"
            className="h-10 w-auto"
          />
        </div>

        <h1 className="mb-1 text-center text-xl font-semibold text-[#0A0A0A]">
          Set new password
        </h1>
        <p className="mb-6 text-center text-sm text-[#6B7272]">
          Choose a password with at least 8 characters.
        </p>

        {state?.error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {state.error}
          </div>
        )}

        <form action={formAction} className="space-y-4">
          <PasswordField
            id="password"
            label="New password"
            value={password}
            onChange={setPassword}
            visible={visible}
            onToggle={toggle}
            placeholder="At least 8 characters"
            error={state?.fieldErrors?.password?.[0]}
          />

          <PasswordField
            id="confirm"
            label="Confirm password"
            value={confirm}
            onChange={setConfirm}
            visible={visible}
            onToggle={toggle}
            placeholder="Repeat your new password"
            error={state?.fieldErrors?.confirm?.[0]}
            describedBy="password-checks"
          />

          <ul id="password-checks" className="space-y-1 text-xs" aria-live="polite">
            <li className={`flex items-center gap-1.5 ${longEnough ? 'text-[#00805F]' : 'text-[#6B7272]'}`}>
              {longEnough ? <Check className="h-3.5 w-3.5" /> : <span className="h-3.5 w-3.5 inline-block" />}
              At least 8 characters
            </li>
            {confirm.length > 0 && (
              <li className={`flex items-center gap-1.5 ${matches ? 'text-[#00805F]' : 'text-red-600'}`}>
                {matches ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                {matches ? 'Passwords match' : 'Passwords don’t match yet'}
              </li>
            )}
          </ul>

          <SubmitButton />
        </form>
      </div>
    </div>
  )
}
