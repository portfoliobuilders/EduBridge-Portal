import React from 'react'
import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import { Clock, Lock, MessageCircle, Mail } from 'lucide-react'
import { createAdminClient } from '@/lib/supabase/admin'
import { formatDubaiDate } from '@/lib/date'
import { UploadClient } from './UploadClient'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Upload Documents | EduBridge Education',
  description: 'Secure document upload portal for EduBridge Education candidates.',
  robots: {
    index: false,
    follow: false,
  },
}

interface PageProps {
  params: Promise<{ token: string }>
}

interface Contact {
  name: string
  phone: string
  email: string
}

const FALLBACK_CONTACT: Contact = {
  name: 'EduBridge Education',
  phone: '+971 58 107 3898',
  email: 'info@edubridgeeducation.com',
}

/** Business identity comes from company_settings (owner-editable), never hard-coded in the UI. */
async function getContact(admin: ReturnType<typeof createAdminClient>): Promise<Contact> {
  const { data } = await admin.from('company_settings').select('name, phone, email').limit(1).maybeSingle()
  return {
    name: data?.name || FALLBACK_CONTACT.name,
    phone: data?.phone || FALLBACK_CONTACT.phone,
    email: data?.email || FALLBACK_CONTACT.email,
  }
}

function whatsappHref(phone: string) {
  return `https://wa.me/${phone.replace(/\D/g, '')}`
}

/** Header + footer shared by every state of the public upload page. */
function PublicShell({ contact, children }: { contact: Contact; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[#F5F6F6] flex flex-col">
      <header className="sticky top-0 z-10 border-b border-[#E4E7E7] bg-white">
        {/* Same max width as <main> so logo and badge line up with the cards below. */}
        <div className="mx-auto flex h-16 w-full max-w-xl items-center justify-between px-4 sm:px-6">
          <Image
            src="/brand/edubridge-logo-color.svg"
            alt={contact.name}
            width={120}
            height={32}
            priority
            className="h-8 w-auto"
          />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F6F2] px-3 py-1.5 text-xs font-semibold text-[#00805F]">
            <Lock className="h-3.5 w-3.5" aria-hidden />
            Secure upload
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>

      <footer className="border-t border-[#E4E7E7] bg-white">
        <div className="mx-auto w-full max-w-xl space-y-3 px-4 py-6 text-center sm:px-6">
          <p className="text-xs text-[#6B7272]">Need help? Contact {contact.name}</p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <a
              href={whatsappHref(contact.phone)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#E4E7E7] px-4 text-sm font-medium text-[#0A0A0A] transition-colors hover:border-[#CCEDE5] hover:bg-[#E6F6F2]"
            >
              <MessageCircle className="h-4 w-4 text-[#00A57E]" aria-hidden />
              WhatsApp
            </a>
            <a
              href={`mailto:${contact.email}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#E4E7E7] px-4 text-sm font-medium text-[#0A0A0A] transition-colors hover:border-[#CCEDE5] hover:bg-[#E6F6F2]"
            >
              <Mail className="h-4 w-4 text-[#00A57E]" aria-hidden />
              Email
            </a>
          </div>
          <p className="text-[11px] leading-relaxed text-[#6B7272]">
            © {new Date().getFullYear()} {contact.name}. Your documents are stored securely and only seen by our
            admissions team.
          </p>
        </div>
      </footer>
    </div>
  )
}

function LinkUnavailable({ contact }: { contact: Contact }) {
  return (
    <PublicShell contact={contact}>
      <div className="rounded-2xl border border-[#E4E7E7] bg-white p-6 text-center shadow-xs sm:p-8">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#B7791F]/10">
          <Clock className="h-6 w-6 text-[#B7791F]" aria-hidden />
        </div>
        <h1 className="font-display text-xl font-semibold text-[#0A0A0A]">This upload link has expired</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-[#6B7272]">
          Links stay open for a limited time to keep your documents safe. Ask {contact.name} to send you a new
          link.
        </p>
        <a
          href={whatsappHref(contact.phone)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#00A57E] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#00805F]"
        >
          <MessageCircle className="h-4 w-4" aria-hidden />
          Request a new link on WhatsApp
        </a>
      </div>
    </PublicShell>
  )
}

export default async function PublicUploadPage({ params }: PageProps) {
  const { token } = await params
  const admin = createAdminClient()
  const contact = await getContact(admin)

  if (!token || token.length !== 64) {
    return <LinkUnavailable contact={contact} />
  }

  // 1. Fetch link
  const { data: link, error: linkErr } = await admin
    .from('document_upload_links')
    .select('id, student_id, requested_types, expires_at, revoked_at')
    .eq('token', token)
    .maybeSingle()

  const now = new Date()
  if (linkErr || !link || link.revoked_at || new Date(link.expires_at) <= now) {
    return <LinkUnavailable contact={contact} />
  }

  // 2. Fetch candidate's FIRST NAME ONLY
  const { data: student, error: studentErr } = await admin
    .from('students')
    .select('full_name')
    .eq('id', link.student_id)
    .single()

  if (studentErr || !student) {
    notFound()
  }

  const firstName = student.full_name.trim().split(/\s+/)[0] || 'Candidate'

  // 3. Fetch requested document types only
  const { data: types, error: typesErr } = await admin
    .from('document_types')
    .select('id, name, slug, helper_text, display_order')
    .in('id', link.requested_types)
    .eq('is_active', true)
    .order('display_order')

  if (typesErr || !types || types.length === 0) {
    notFound()
  }

  return (
    <PublicShell contact={contact}>
      <UploadClient
        token={token}
        firstName={firstName}
        requestedTypes={types}
        expiresLabel={formatDubaiDate(link.expires_at, 'd MMM yyyy')}
      />
    </PublicShell>
  )
}
