import { createClient } from '@/lib/supabase/server'
import LeaderboardTable from '@/components/leaderboard/LeaderboardTable'
import { Card, CardContent } from '@/components/ui/card'
import { Trophy } from 'lucide-react'
import { PointsInfoCollapsible } from '@/components/leaderboard/PointsInfoCollapsible'
import type { LeaderboardSnapshot, LoyaltyStreak, Profile } from '@/lib/database.types'

export const metadata = {
  title: 'Leaderboard | PokerSoc',
  description: 'See who is topping the PokerSoc rankings',
}

export type LeaderboardEntry = LeaderboardSnapshot & {
  profiles: Profile
  loyalty_streaks: LoyaltyStreak | null
}

export default async function LeaderboardPage() {
  const supabase = await createClient()

  const { data: snapshotsData } = await supabase
    .from('leaderboard_snapshots')
    .select('*, profiles(*)')
    .order('total_points', { ascending: false })

  const snapshots = (snapshotsData ?? []) as unknown as (LeaderboardSnapshot & { profiles: Profile | Profile[] })[]

  const { data: streaksData } = await supabase
    .from('loyalty_streaks')
    .select('*')

  const streaks = (streaksData ?? []) as LoyaltyStreak[]
  const streakMap = new Map<string, LoyaltyStreak>()
  for (const streak of streaks) {
    streakMap.set(streak.user_id, streak)
  }

  const entries: LeaderboardEntry[] = snapshots.map((snapshot) => ({
    ...snapshot,
    profiles: Array.isArray(snapshot.profiles) ? snapshot.profiles[0] : snapshot.profiles,
    loyalty_streaks: streakMap.get(snapshot.user_id) ?? null,
  }))

  return (
    <div className="min-h-full bg-gray-50 p-3 md:p-8">
      <div className="mx-auto max-w-6xl space-y-5 md:space-y-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">Leaderboard</h1>
          <p className="mt-1 text-gray-500 text-sm md:text-base">
            Season rankings based on points earned across all tournaments.
          </p>
        </div>

        {/* Cash Prizes */}
        <Card className="border-amber-200 bg-amber-50 shadow-sm">
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center gap-2 mb-3">
              <Trophy className="h-4 w-4 md:h-5 md:w-5 text-amber-600" />
              <h2 className="text-base md:text-lg font-semibold text-amber-900">End-of-Season Cash Prizes</h2>
            </div>
            <p className="text-xs md:text-sm text-amber-800 mb-3">
              At the end of each season, the top three players receive cash prizes from the prize pool funded by tournament buy-ins.
            </p>
            <div className="grid grid-cols-3 gap-2 md:gap-3">
              <div className="flex items-center gap-2 md:gap-3 rounded-xl border border-amber-300 bg-white px-3 py-2.5 md:px-4 md:py-3 shadow-sm">
                <div className="flex h-8 w-8 md:h-10 md:w-10 shrink-0 items-center justify-center rounded-full bg-yellow-400 text-base md:text-lg font-bold text-white shadow">
                  🥇
                </div>
                <div>
                  <p className="text-[10px] md:text-xs font-semibold uppercase tracking-wide text-gray-500">1st</p>
                  <p className="text-lg md:text-2xl font-bold text-gray-900">£50</p>
                </div>
              </div>
              <div className="flex items-center gap-2 md:gap-3 rounded-xl border border-amber-300 bg-white px-3 py-2.5 md:px-4 md:py-3 shadow-sm">
                <div className="flex h-8 w-8 md:h-10 md:w-10 shrink-0 items-center justify-center rounded-full bg-gray-400 text-base md:text-lg font-bold text-white shadow">
                  🥈
                </div>
                <div>
                  <p className="text-[10px] md:text-xs font-semibold uppercase tracking-wide text-gray-500">2nd</p>
                  <p className="text-lg md:text-2xl font-bold text-gray-900">£30</p>
                </div>
              </div>
              <div className="flex items-center gap-2 md:gap-3 rounded-xl border border-amber-300 bg-white px-3 py-2.5 md:px-4 md:py-3 shadow-sm">
                <div className="flex h-8 w-8 md:h-10 md:w-10 shrink-0 items-center justify-center rounded-full bg-orange-400 text-base md:text-lg font-bold text-white shadow">
                  🥉
                </div>
                <div>
                  <p className="text-[10px] md:text-xs font-semibold uppercase tracking-wide text-gray-500">3rd</p>
                  <p className="text-lg md:text-2xl font-bold text-gray-900">£20</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* How Points Are Calculated — collapsible */}
        <PointsInfoCollapsible />

        <LeaderboardTable entries={entries} />
      </div>
    </div>
  )
}
