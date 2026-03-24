import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Trophy } from 'lucide-react'
import type { TournamentResult, Profile } from '@/lib/database.types'
import { cn } from '@/lib/utils'

interface ResultsTableProps {
  results: Array<TournamentResult & { profiles: Profile }>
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

function PositionBadge({ position }: { position: number | null }) {
  if (position === 1) return <span className="text-xl" title="1st place">🥇</span>
  if (position === 2) return <span className="text-xl" title="2nd place">🥈</span>
  if (position === 3) return <span className="text-xl" title="3rd place">🥉</span>
  return (
    <span className="font-mono text-sm text-gray-500">
      {position !== null ? `#${position}` : '—'}
    </span>
  )
}

export default function ResultsTable({ results }: ResultsTableProps) {
  if (results.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 py-10 gap-2 text-gray-400 text-sm">
        <Trophy className="h-8 w-8 opacity-30" />
        <p>No results recorded yet.</p>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="border-gray-200 hover:bg-transparent">
            <TableHead className="text-gray-500 font-medium w-20">Position</TableHead>
            <TableHead className="text-gray-500 font-medium">Player</TableHead>
            <TableHead className="text-gray-500 font-medium text-right">Prize</TableHead>
            <TableHead className="text-gray-500 font-medium text-right">Points</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {results.map((result) => {
            const profile = result.profiles
            const displayName = profile.display_name ?? profile.username
            const initials = getInitials(profile)
            const isTop3 = result.final_position !== null && result.final_position <= 3

            return (
              <TableRow
                key={result.id}
                className={cn(
                  'border-gray-200 transition-colors',
                  isTop3
                    ? 'bg-yellow-500/5 hover:bg-yellow-500/10'
                    : 'hover:bg-gray-50'
                )}
              >
                <TableCell>
                  <PositionBadge position={result.final_position} />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <Avatar size="sm">
                      {profile.avatar_url && (
                        <AvatarImage
                          src={profile.avatar_url}
                          alt={displayName}
                        />
                      )}
                      <AvatarFallback className="bg-gray-200 text-gray-600 text-xs">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className={cn('font-medium text-sm', isTop3 ? 'text-gray-900' : 'text-gray-700')}>
                        {displayName}
                      </p>
                      <p className="text-xs text-gray-500">@{profile.username}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  {result.prize > 0 ? (
                    <span className="font-medium text-blue-600">
                      £{result.prize.toFixed(2)}
                    </span>
                  ) : (
                    <span className="text-gray-400">—</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  {result.points_earned > 0 ? (
                    <span className="font-medium text-blue-400">
                      +{result.points_earned}
                    </span>
                  ) : (
                    <span className="text-gray-400">0</span>
                  )}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
