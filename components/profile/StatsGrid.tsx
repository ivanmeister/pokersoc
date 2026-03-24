import { Card, CardContent } from '@/components/ui/card'
import { Trophy, Calendar, Crown, Medal } from 'lucide-react'
import type { LeaderboardSnapshot } from '@/lib/database.types'

interface StatsGridProps {
  snapshot: LeaderboardSnapshot | null
}

interface StatCardProps {
  label: string
  value: string | number
  icon: React.ReactNode
  textColor: string
  bgColor: string
}

function StatCard({ label, value, icon, textColor, bgColor }: StatCardProps) {
  return (
    <Card className="border-gray-200 bg-white shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
            <p className={`text-3xl font-bold tabular-nums ${textColor}`}>{value}</p>
          </div>
          <div className={`rounded-lg p-2.5 ${bgColor}`}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function StatsGrid({ snapshot }: StatsGridProps) {
  const stats = [
    {
      label: 'Total Points',
      value: snapshot ? snapshot.total_points.toLocaleString() : '0',
      icon: <Trophy className="h-5 w-5 text-blue-600" />,
      textColor: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      label: 'Tournaments Played',
      value: snapshot?.tournaments_played ?? 0,
      icon: <Calendar className="h-5 w-5 text-blue-500" />,
      textColor: 'text-blue-400',
      bgColor: 'bg-blue-50',
    },
    {
      label: 'Wins',
      value: snapshot?.wins ?? 0,
      icon: <Crown className="h-5 w-5 text-amber-500" />,
      textColor: 'text-amber-400',
      bgColor: 'bg-amber-50',
    },
    {
      label: 'Top 3 Finishes',
      value: snapshot?.top3_finishes ?? 0,
      icon: <Medal className="h-5 w-5 text-purple-500" />,
      textColor: 'text-purple-400',
      bgColor: 'bg-purple-50',
    },
  ]

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-900 mb-3">Statistics</h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((stat) => (
          <StatCard key={stat.label} label={stat.label} value={stat.value} icon={stat.icon} textColor={stat.textColor} bgColor={stat.bgColor} />
        ))}
      </div>
    </div>
  )
}
