import { createClient } from '@/lib/supabase/server'
import { LiveTournamentPage } from '@/components/live/LiveTournamentPage'

interface PageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params
  const supabase = await createClient()
  const { data: tournament } = await supabase
    .from('tournaments')
    .select('title')
    .eq('id', id)
    .single()

  if (!tournament) return { title: 'Live Tournament | PokerSoc' }
  return { title: `LIVE: ${tournament.title} | PokerSoc` }
}

export default async function LivePage({ params }: PageProps) {
  const { id } = await params
  const supabase = await createClient()

  const { data: tournament } = await supabase
    .from('tournaments')
    .select('*')
    .eq('id', id)
    .single()

  if (!tournament) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <p className="text-white text-2xl font-mono">Tournament not found.</p>
      </div>
    )
  }

  if (tournament.status !== 'live') {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center gap-4">
        <p className="text-white text-2xl font-mono font-bold">{tournament.title}</p>
        <p className="text-slate-400 text-lg font-mono">
          {tournament.status === 'upcoming'
            ? 'Tournament has not started yet.'
            : tournament.status === 'completed'
            ? 'Tournament has ended.'
            : 'Tournament is not currently live.'}
        </p>
      </div>
    )
  }

  const { data: liveState } = await supabase
    .from('live_tournament_state')
    .select('*')
    .eq('tournament_id', id)
    .single()

  if (!liveState) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <p className="text-white text-2xl font-mono">Live state not available.</p>
      </div>
    )
  }

  const { data: blindStructures } = await supabase
    .from('blind_structures')
    .select('*')
    .eq('tournament_id', id)
    .order('level_number', { ascending: true })

  return (
    <LiveTournamentPage
      tournament={tournament}
      initialState={liveState}
      blinds={blindStructures ?? []}
    />
  )
}
