import Link from 'next/link'
import Image from 'next/image'

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#F5F6F6] p-4">
      <div className="max-w-md w-full rounded-2xl border border-[#E4E7E7] bg-white p-8 text-center">
        <Image
          src="/brand/edubridge-logo-color.svg"
          alt="EduBridge Education"
          width={120}
          height={83}
          className="mx-auto h-12 w-auto"
        />
        <h1 className="mt-6 text-lg font-semibold text-[#0A0A0A]">Page not found</h1>
        <p className="mt-1 text-sm text-[#6B7272]">
          The link may be old, or the record may have been archived.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center justify-center h-11 px-5 rounded-xl bg-[#00A57E] hover:bg-[#00805F] text-white text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[#00A57E] focus-visible:ring-offset-2"
        >
          Go to Home
        </Link>
      </div>
    </main>
  )
}
