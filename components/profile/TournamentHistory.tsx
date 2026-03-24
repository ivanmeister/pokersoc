import Link from 'next/link'
import { format } from 'date-fns'
import { Card, CardContent } from '@/components/ui/card'
import { Trophy, Calendar } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { TournamentResult, Tournament } from '@/lib/database.types'

interface TournamentHistoryProps {
  results: (TournamentResult & { tournaments: Tournament })[]
}

function PositionBadge({ position }: { position: number | null }) {
  if (position === null) return <span className="text-gray-400">—</span>

  const color =
    position === 1
      ? 'text-amber-400 font-bold'
      : position === 2
      ? 'text-gray-600 font-semibold'
      : position === 3
      ? 'text-amber-700 font-semibold'
      : 'text-gray-500'

  const label =
    position === 1 ? '🥇 1st' : position === 2 ? '🥈 2nd' : position === 3 ? '🥉 3rd' : `${position}th`

  return <span className={cn('text-sm tabular-nums', color)}>{label}</span>
}

export default function TournamentHistory({ results }: TournamentHistoryProps) {
  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-900 mb-3">Tournament History</h2>

      {results.length === 0 ? (
        <Card className="border-gray-200 bg-gray-50">
          <CardContent className="flex flex-col items-center justify-center py-14 gap-3">
            <Calendar className="h-10 w-10 text-gray-400" />
            <p className="text-gray-600 font-medium">No tournaments yet</p>
            <p className="text-gray-500 text-sm">Results will appear here after playing.</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-gray-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                    Tournament
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide hidden sm:table-cell">
                    Date
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                    Position
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide hidden md:table-cell">
                    Prize
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                    Points
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {results.map((result) => {
                  const tournament = result.tournaments
                  return (
                    <tr
                      key={result.id}
                      className="bg-white hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <Link
                          href={`/tournaments/${tournament.id}`}
                          className="text-sm text-gray-900 hover:text-blue-600 transition-colors font-medium"
                        >
                          {tournament.title}
                        </Link>
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell">
                        <span className="text-sm text-gray-500">
                          {format(new Date(tournament.scheduled_at), 'dd MMM yyyy')}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <PositionBadge position={result.final_position} />
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        <span className="text-sm text-gray-700 tabular-nums">
                          {result.prize > 0 ? `£${result.prize.toFixed(2)}` : '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-1 text-sm text-blue-600 font-medium tabular-nums">
                          <Trophy className="h-3.5 w-3.5" />
                          {result.points_earned}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}
