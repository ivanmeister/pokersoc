'use client'

import Link from 'next/link'
import { format } from 'date-fns'
import { MapPin, Calendar, Users, PoundSterling } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import type { Tournament } from '@/lib/database.types'
import { cn } from '@/lib/utils'

interface TournamentCardProps {
  tournament: Tournament
  registrationCount: number
}

const STATUS_CONFIG = {
  upcoming: {
    label: 'Upcoming',
    className: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  },
  live: {
    label: 'Live',
    className: 'bg-red-500/20 text-red-400 border-red-500/30',
  },
  completed: {
    label: 'Completed',
    className: 'bg-gray-200 text-gray-500 border-gray-300',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-gray-100 text-gray-400 border-gray-200',
  },
} as const

export default function TournamentCard({
  tournament,
  registrationCount,
}: TournamentCardProps) {
  const statusConfig = STATUS_CONFIG[tournament.status]
  const isLive = tournament.status === 'live'

  return (
    <Link href={`/tournaments/${tournament.id}`} className="block group">
      <Card className="overflow-hidden border-gray-200 bg-white shadow-sm transition-all duration-200 hover:border-gray-300 hover:shadow-md group-hover:ring-1 group-hover:ring-gray-300">
        {/* Cover image / gradient banner */}
        <div className="relative h-36 w-full overflow-hidden">
          {tournament.cover_image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={tournament.cover_image_url}
              alt={tournament.title}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-blue-900 via-blue-800 to-navy-900 flex items-center justify-center">
              <span className="text-5xl select-none opacity-30">♠</span>
            </div>
          )}

          {/* Status badge overlay */}
          <div className="absolute top-2 right-2">
            {isLive ? (
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium',
                  statusConfig.className
                )}
              >
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
                </span>
                {statusConfig.label}
              </span>
            ) : (
              <span
                className={cn(
                  'inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium',
                  statusConfig.className
                )}
              >
                {statusConfig.label}
              </span>
            )}
          </div>
        </div>

        <CardContent className="flex flex-col gap-3 p-4">
          {/* Title */}
          <h3 className="font-semibold text-gray-900 line-clamp-1 text-base leading-snug">
            {tournament.title}
          </h3>

          {/* Meta info */}
          <div className="flex flex-col gap-1.5 text-xs text-gray-600">
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-gray-500" />
              <span>{format(new Date(tournament.scheduled_at), 'EEE, MMM d yyyy · h:mm a')}</span>
            </div>

            {tournament.location && (
              <div className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-gray-500" />
                <span className="line-clamp-1">{tournament.location}</span>
              </div>
            )}
          </div>

          {/* Footer row: buy-in + player count */}
          <div className="flex items-center justify-between pt-1 border-t border-gray-200">
            <div className="flex items-center gap-1 text-sm font-medium text-blue-600">
              <PoundSterling className="h-3.5 w-3.5" />
              <span>
                {tournament.buy_in === 0
                  ? 'Free'
                  : `${tournament.buy_in.toFixed(2)}`}
              </span>
            </div>

            <div className="flex items-center gap-1 text-xs text-gray-500">
              <Users className="h-3.5 w-3.5" />
              <span>{registrationCount} players</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
