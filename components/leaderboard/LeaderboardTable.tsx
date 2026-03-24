'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { Search, ArrowUpDown, ArrowUp, ArrowDown, Flame } from 'lucide-react'
import type { LeaderboardSnapshot, LoyaltyStreak, Profile } from '@/lib/database.types'

type LeaderboardEntry = LeaderboardSnapshot & {
  profiles: Profile
  loyalty_streaks: LoyaltyStreak | null
}

type SortKey = 'total_points' | 'tournaments_played' | 'wins' | 'top3_finishes' | 'avg_position'
type SortDir = 'asc' | 'desc'

interface LeaderboardTableProps {
  entries: LeaderboardEntry[]
}

function getInitials(profile: Profile): string {
  const name = profile.display_name ?? profile.username
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) return <span className="text-xl" title="1st">🥇</span>
  if (rank === 2) return <span className="text-xl" title="2nd">🥈</span>
  if (rank === 3) return <span className="text-xl" title="3rd">🥉</span>
  return (
    <span className="text-sm font-semibold text-gray-500 tabular-nums w-6 text-center">
      {rank}
    </span>
  )
}

export default function LeaderboardTable({ entries }: LeaderboardTableProps) {
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('total_points')
  const [sortDir, setSortDir] = useState<SortDir>('desc')

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      // avg_position: lower is better, so default asc; others default desc
      setSortDir(key === 'avg_position' ? 'asc' : 'desc')
    }
  }

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    return entries.filter((e) => {
      if (!q) return true
      const name = (e.profiles.display_name ?? e.profiles.username).toLowerCase()
      const username = e.profiles.username.toLowerCase()
      return name.includes(q) || username.includes(q)
    })
  }, [entries, search])

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      let aVal = a[sortKey] ?? (sortKey === 'avg_position' ? 9999 : 0)
      let bVal = b[sortKey] ?? (sortKey === 'avg_position' ? 9999 : 0)
      if (sortDir === 'asc') return (aVal as number) - (bVal as number)
      return (bVal as number) - (aVal as number)
    })
  }, [filtered, sortKey, sortDir])

  // Rank based on original total_points order (not filtered/sorted)
  const rankMap = useMemo(() => {
    const map = new Map<string, number>()
    entries.forEach((e, i) => map.set(e.id, i + 1))
    return map
  }, [entries])

  function SortIcon({ col }: { col: SortKey }) {
    if (sortKey !== col) return <ArrowUpDown className="h-3.5 w-3.5 text-gray-400" />
    if (sortDir === 'asc') return <ArrowUp className="h-3.5 w-3.5 text-blue-600" />
    return <ArrowDown className="h-3.5 w-3.5 text-blue-600" />
  }

  function SortHeader({
    col,
    children,
    className,
  }: {
    col: SortKey
    children: React.ReactNode
    className?: string
  }) {
    return (
      <th
        className={cn(
          'px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide cursor-pointer select-none whitespace-nowrap',
          'hover:text-gray-800 transition-colors',
          className
        )}
        onClick={() => handleSort(col)}
      >
        <div className="flex items-center gap-1">
          {children}
          <SortIcon col={col} />
        </div>
      </th>
    )
  }

  return (
    <div className="space-y-4">
      {/* Search — full width on mobile, capped on larger screens */}
      <div className="relative w-full sm:max-w-xs">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search players…"
          className="pl-9 bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 focus-visible:border-gray-400 focus-visible:ring-gray-300/30"
        />
      </div>

      {/* Table */}
      <div className="rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide w-12">
                  Rank
                </th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                  Player
                </th>
                <SortHeader col="total_points">Points</SortHeader>
                <SortHeader col="tournaments_played" className="hidden sm:table-cell">
                  Played
                </SortHeader>
                <SortHeader col="wins" className="hidden md:table-cell">
                  Wins
                </SortHeader>
                <SortHeader col="top3_finishes" className="hidden lg:table-cell">
                  Top 3
                </SortHeader>
                <SortHeader col="avg_position" className="hidden lg:table-cell">
                  Avg Pos
                </SortHeader>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide hidden sm:table-cell">
                  Streak
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-gray-500 text-sm">
                    No players found.
                  </td>
                </tr>
              ) : (
                sorted.map((entry) => {
                  const rank = rankMap.get(entry.id) ?? 0
                  const profile = entry.profiles
                  const displayName = profile.display_name ?? profile.username
                  const streak = entry.loyalty_streaks?.current_streak ?? 0
                  const avgPos = entry.avg_position

                  const rowBg =
                    rank === 1
                      ? 'bg-amber-500/8 hover:bg-amber-500/12'
                      : rank === 2
                      ? 'bg-gray-100/50 hover:bg-gray-100'
                      : rank === 3
                      ? 'bg-amber-700/8 hover:bg-amber-700/12'
                      : 'bg-white hover:bg-gray-50'

                  return (
                    <tr key={entry.id} className={cn('transition-colors', rowBg)}>
                      {/* Rank */}
                      <td className="px-3 py-3">
                        <div className="flex items-center justify-center w-8">
                          <RankBadge rank={rank} />
                        </div>
                      </td>

                      {/* Player */}
                      <td className="px-3 py-3">
                        <Link
                          href={`/profile/${profile.username}`}
                          className="flex items-center gap-2.5 group"
                        >
                          <Avatar size="sm" className="shrink-0">
                            {profile.avatar_url && (
                              <AvatarImage src={profile.avatar_url} alt={displayName} />
                            )}
                            <AvatarFallback className="bg-gray-200 text-gray-600 text-xs">
                              {getInitials(profile)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium text-gray-900 group-hover:text-blue-600 transition-colors">
                              {displayName}
                            </p>
                            <p className="text-xs text-gray-500">@{profile.username}</p>
                          </div>
                        </Link>
                      </td>

                      {/* Points */}
                      <td className="px-3 py-3">
                        <span className="text-sm font-semibold text-blue-600 tabular-nums">
                          {entry.total_points.toLocaleString()}
                        </span>
                      </td>

                      {/* Tournaments Played */}
                      <td className="px-3 py-3 hidden sm:table-cell">
                        <span className="text-sm text-gray-700 tabular-nums">
                          {entry.tournaments_played}
                        </span>
                      </td>

                      {/* Wins */}
                      <td className="px-3 py-3 hidden md:table-cell">
                        <span className="text-sm text-gray-700 tabular-nums">{entry.wins}</span>
                      </td>

                      {/* Top 3 */}
                      <td className="px-3 py-3 hidden lg:table-cell">
                        <span className="text-sm text-gray-700 tabular-nums">
                          {entry.top3_finishes}
                        </span>
                      </td>

                      {/* Avg Position */}
                      <td className="px-3 py-3 hidden lg:table-cell">
                        <span className="text-sm text-gray-700 tabular-nums">
                          {avgPos != null ? avgPos.toFixed(1) : '—'}
                        </span>
                      </td>

                      {/* Streak */}
                      <td className="px-3 py-3 hidden sm:table-cell">
                        {streak > 0 ? (
                          <span className="flex items-center gap-1 text-sm text-orange-400 font-medium">
                            <Flame className="h-3.5 w-3.5" />
                            {streak}
                          </span>
                        ) : (
                          <span className="text-sm text-gray-400">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {entries.length === 0 && (
        <p className="text-center text-gray-500 text-sm py-4">
          No leaderboard data yet. Play some tournaments!
        </p>
      )}
    </div>
  )
}
