import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AdminControlPanel } from '@/components/admin/AdminControlPanel'
import { StartTournamentButton } from '@/components/admin/StartTournamentButton'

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
  if (!tournament) return { title: 'Control | PokerSoc' }
  return { title: `Control: ${tournament.title} | PokerSoc` }
}

export default async function TournamentControlPage({ params }: PageProps) {
  const { id } = await params
  const supabase = await createClient()

  // Admin guard
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') redirect('/feed')

  const { data: tournament } = await supabase
    .from('tournaments')
    .select('*')
    .eq('id', id)
    .single()

  if (!tournament) notFound()

  const [liveStateRes, blindStructuresRes, registrationsRes] = await Promise.all([
    supabase
      .from('live_tournament_state')
      .select('*')
      .eq('tournament_id', id)
      .single(),
    supabase
      .from('blind_structures')
      .select('*')
      .eq('tournament_id', id)
      .order('level_number', { ascending: true }),
    supabase
      .from('tournament_registrations')
      .select('user_id, status, profiles(id, username, display_name, avatar_url)')
      .eq('tournament_id', id)
      .eq('status', 'registered'),
  ])

  const liveState = liveStateRes.data
  const blinds = blindStructuresRes.data ?? []

  type RegWithProfile = {
    user_id: string
    status: string
    profiles: { id: string; username: string; display_name: string | null; avatar_url: string | null } | null
  }
  const rawRegs = (registrationsRes.data ?? []) as unknown as RegWithProfile[]
  const participants = rawRegs
    .filter((r) => r.profiles)
    .map((r) => r.profiles!)
    .sort((a, b) => (a.display_name ?? a.username).localeCompare(b.display_name ?? b.username))

  return (
    <div className="min-h-full bg-gray-50">
      <div className="mx-auto max-w-5xl px-4 py-8">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Tournament Control</h1>
            <p className="text-gray-500 mt-0.5">{tournament.title}</p>
          </div>
          {tournament.status === 'live' && (
            <a
              href={`/live/${tournament.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold bg-red-600 hover:bg-red-700 text-white transition-colors"
            >
              <span className="inline-block h-2 w-2 rounded-full bg-white animate-pulse" />
              Open Projector View
            </a>
          )}
        </div>

        {tournament.status !== 'live' && !liveState ? (
          <div className="flex flex-col items-center gap-6 py-16">
            <p className="text-gray-600 text-lg text-center">
              This tournament is{' '}
              <span className="font-semibold text-gray-900 capitalize">{tournament.status}</span>.
              Start it to enable live controls.
            </p>
            <StartTournamentButton tournamentId={tournament.id} />
          </div>
        ) : liveState ? (
          <AdminControlPanel
            tournament={tournament}
            initialState={liveState}
            blinds={blinds}
            participants={participants}
          />
        ) : (
          <div className="flex flex-col items-center gap-6 py-16">
            <p className="text-gray-600 text-lg">Tournament is live but no state found.</p>
            <StartTournamentButton tournamentId={tournament.id} />
          </div>
        )}
      </div>
    </div>
  )
}
