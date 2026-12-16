import React from 'react'
import type { Metadata } from 'next'
import { requireUser } from '@/lib/auth'
import { getLeaderboardAction } from './actions'
import { LeaderboardClient } from './LeaderboardClient'
import { LiveSalesFeedPanel } from '@/components/sales-feed/SalesFeed'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Staff Leaderboard',
}

export default async function LeaderboardPage() {
  const { profile } = await requireUser()
  const { data, error, showAedToStaff } = await getLeaderboardAction({
    period: 'this_month',
    metric: 'admissions',
  })

  return (
    <div className="space-y-6">
      <LeaderboardClient
        initialEntries={data}
        initialError={error}
        initialPeriod="this_month"
        initialMetric="admissions"
        showAedToStaff={showAedToStaff}
        viewerRole={profile.role}
        viewerId={profile.id}
      />
      <LiveSalesFeedPanel userId={profile.id} />
    </div>
  )
}
