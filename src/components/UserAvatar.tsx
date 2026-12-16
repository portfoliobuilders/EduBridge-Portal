'use client'

import React, { useState } from 'react'
import Image from 'next/image'
import { LottieSvg } from 'lottie-react'
import { cn } from '@/lib/utils'

export type AvatarGender = 'male' | 'female' | 'other' | string | null | undefined

export interface UserAvatarProps {
  name: string
  avatarUrl?: string | null
  gender?: AvatarGender
  size?: number
  className?: string
  textClassName?: string
}

export function UserAvatar({
  name,
  avatarUrl,
  gender,
  size = 36,
  className,
  textClassName,
}: UserAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  const showImage = Boolean(avatarUrl) && failedUrl !== avatarUrl
  const normalizedGender = gender === 'male' || gender === 'female' ? gender : null
  const initial = (name?.trim()?.[0] || '?').toUpperCase()

  return (
    <div
      style={{ width: size, height: size }}
      className={cn(
        'rounded-full bg-[#00A57E] text-white flex items-center justify-center font-bold overflow-hidden shrink-0 select-none',
        className
      )}
    >
      {showImage ? (
        <Image
          src={avatarUrl!}
          alt={name || 'User avatar'}
          width={size}
          height={size}
          className="w-full h-full object-cover"
          onError={() => setFailedUrl(avatarUrl ?? null)}
        />
      ) : normalizedGender ? (
        <LottieSvg
          src={`/avatars/${normalizedGender}.json`}
          loop
          autoplay
          className="w-full h-full"
          aria-label={`${name || 'User'} avatar`}
        />
      ) : (
        <span className={textClassName}>{initial}</span>
      )}
    </div>
  )
}
