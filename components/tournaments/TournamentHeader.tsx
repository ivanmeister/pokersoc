'use client'

import { format } from 'date-fns'
import { MapPin, Calendar, PoundSterling } from 'lucide-react'
import type { Tournament } from '@/lib/database.types'
import { cn } from '@/lib/utils'

interface TournamentHeaderProps {
  tournament: Tournament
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

export default function TournamentHeader({ tournament }: TournamentHeaderProps) {
  const statusConfig = STATUS_CONFIG[tournament.status]
  const isLive = tournament.status === 'live'

  return (
    <div className="relative w-full overflow-hidden">
      {/* Banner image or gradient */}
      <div className="relative h-56 md:h-72 w-full">
        {tournament.cover_image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={tournament.cover_image_url}
            alt={tournament.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-blue-900 via-blue-800 to-blue-950 flex items-center justify-center">
            <span className="text-[120px] select-none opacity-10">♠</span>
          </div>
        )}

        {/* Gradient overlay for text readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/60 to-transparent" />

        {/* Status badge */}
        <div className="absolute top-4 right-4">
          {isLive ? (
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium',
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
                'inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium',
                statusConfig.className
              )}
            >
              {statusConfig.label}
            </span>
          )}
        </div>

        {/* Title content overlaid at bottom */}
        <div className="absolute bottom-0 left-0 right-0 px-4 pb-6 md:px-8">
          <h1 className="text-2xl md:text-4xl font-bold text-white tracking-tight drop-shadow-lg">
            {tournament.title}
          </h1>
        </div>
      </div>

      {/* Details section */}
      <div className="bg-white px-4 pb-6 pt-5 md:px-8 border-b border-gray-200 space-y-4">
        {tournament.description && (
          <p className="text-gray-600 leading-relaxed max-w-2xl text-sm">
            {tournament.description}
          </p>
        )}

        <div className="flex flex-wrap gap-x-6 gap-y-2.5 text-sm text-gray-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-gray-400 shrink-0" />
            <span>
              {format(new Date(tournament.scheduled_at), "EEEE, MMMM d yyyy 'at' h:mm a")}
            </span>
          </div>

          {tournament.location && (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-gray-400 shrink-0" />
              <span>{tournament.location}</span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <PoundSterling className="h-4 w-4 text-gray-400 shrink-0" />
            <span className="text-blue-600 font-medium">
              {tournament.buy_in === 0
                ? 'Free Entry'
                : `${tournament.buy_in.toFixed(2)} Buy-in`}
            </span>
          </div>
        </div>

        {/* Starting stack info */}
        <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3">
          <div className="flex items-start gap-3">
            <span className="text-lg leading-none mt-0.5 shrink-0">🃏</span>
            <div>
              <p className="text-sm font-semibold text-blue-900">Starting Stack: 25,000 chips</p>
              <p className="text-xs text-blue-700 mt-1 leading-relaxed">
                Arrive and be seated <span className="font-semibold">before 6:30 pm</span> (30 minutes after the 6:00 pm start) to receive a{' '}
                <span className="font-semibold">10% chip bonus</span> — an extra 2,500 chips on top of your starting stack.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
