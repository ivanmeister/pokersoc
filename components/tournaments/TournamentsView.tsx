'use client'

import { useState } from 'react'
import { LayoutGrid, CalendarDays } from 'lucide-react'
import type { Tournament } from '@/lib/database.types'
import TournamentCard from './TournamentCard'
import { TournamentCalendarView } from './TournamentCalendarView'

interface Props {
  upcoming: Tournament[]
  live: Tournament[]
  completed: Tournament[]
  all: Tournament[]
  registrationCounts: Record<string, number>
}

type Tab = 'upcoming' | 'live' | 'completed'
type ViewMode = 'list' | 'calendar'

const TABS: { value: Tab; label: string }[] = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'live', label: 'Live' },
  { value: 'completed', label: 'Completed' },
]

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 py-16 text-center">
      <p className="text-gray-400">{message}</p>
    </div>
  )
}

export function TournamentsView({ upcoming, live, completed, all, registrationCounts }: Props) {
  const [tab, setTab] = useState<Tab>('upcoming')
  const [viewMode, setViewMode] = useState<ViewMode>('list')

  const tabTournaments: Record<Tab, Tournament[]> = { upcoming, live, completed }
  const tabEmpty: Record<Tab, string> = {
    upcoming: 'No upcoming tournaments scheduled yet.',
    live: 'No tournaments are currently live.',
    completed: 'No completed tournaments yet.',
  }

  return (
    <div className="space-y-6">
      {/* Tab bar + view toggle */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        {/* Tabs */}
        <div className="flex items-center gap-0.5 bg-gray-100 rounded-lg p-1 flex-1 sm:flex-none">
          {TABS.map(({ value, label }) => {
            const count = tabTournaments[value].length
            const isActive = tab === value
            return (
              <button
                key={value}
                onClick={() => setTab(value)}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors flex-1 sm:flex-none justify-center sm:justify-start ${
                  isActive ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {label}
                {count > 0 && (
                  <span
                    className={`text-xs rounded-full px-1.5 py-0.5 font-medium ${
                      value === 'live' && count > 0
                        ? 'bg-red-500/20 text-red-500'
                        : isActive
                        ? 'bg-blue-500/15 text-blue-600'
                        : 'bg-gray-200 text-gray-500'
                    }`}
                  >
                    {value === 'live' ? (
                      <span className="flex items-center gap-1">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
                          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-red-500" />
                        </span>
                        {count}
                      </span>
                    ) : count}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* View mode toggle */}
        <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setViewMode('list')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              viewMode === 'list' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            List
          </button>
          <button
            onClick={() => setViewMode('calendar')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              viewMode === 'calendar' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            Calendar
          </button>
        </div>
      </div>

      {viewMode === 'list' ? (
        <>
          {tabTournaments[tab].length === 0 ? (
            <EmptyState message={tabEmpty[tab]} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {tabTournaments[tab].map((tournament) => (
                <TournamentCard
                  key={tournament.id}
                  tournament={tournament}
                  registrationCount={registrationCounts[tournament.id] ?? 0}
                />
              ))}
            </div>
          )}
        </>
      ) : (
        <TournamentCalendarView tournaments={all} registrationCounts={registrationCounts} />
      )}
    </div>
  )
}
