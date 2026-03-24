import { createClient } from '@/lib/supabase/server'
import type { Tournament } from '@/lib/database.types'
import { TournamentsView } from '@/components/tournaments/TournamentsView'

export const metadata = {
  title: 'Tournaments | PokerSoc',
  description: 'Browse upcoming, live, and completed poker tournaments',
}

export default async function TournamentsPage() {
  const supabase = await createClient()

  const { data: tournaments, error } = await supabase
    .from('tournaments')
    .select('*')
    .order('scheduled_at', { ascending: false })

  if (error) {
    console.error('Error fetching tournaments:', error)
  }

  const allTournaments: Tournament[] = tournaments ?? []

  // Fetch registration counts for all tournaments
  const tournamentIds = allTournaments.map((t) => t.id)
  const registrationCounts: Record<string, number> = {}

  if (tournamentIds.length > 0) {
    const { data: regData } = await supabase
      .from('tournament_registrations')
      .select('tournament_id')
      .in('tournament_id', tournamentIds)
      .eq('status', 'registered')

    if (regData) {
      for (const row of regData) {
        registrationCounts[row.tournament_id] =
          (registrationCounts[row.tournament_id] ?? 0) + 1
      }
    }
  }

  const upcoming = allTournaments.filter((t) => t.status === 'upcoming')
  const live = allTournaments.filter((t) => t.status === 'live')
  const completed = allTournaments.filter(
    (t) => t.status === 'completed' || t.status === 'cancelled'
  )

  return (
    <div className="min-h-full bg-gray-50 p-4 md:p-8">
      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Tournaments</h1>
          <p className="mt-1 text-gray-500">
            Register for upcoming events and track results.
          </p>
        </div>

        <TournamentsView
          upcoming={upcoming}
          live={live}
          completed={completed}
          all={allTournaments}
          registrationCounts={registrationCounts}
        />
      </div>
    </div>
  )
}
