import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import ResultsEntryForm from '@/components/admin/ResultsEntryForm'
import type { Profile, Tournament, TournamentResult } from '@/lib/database.types'

interface ResultsPageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: ResultsPageProps) {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('tournaments').select('title').eq('id', id).single()
  const title = (data as { title: string } | null)?.title
  return {
    title: title ? `Results: ${title} | PokerSoc Admin` : 'Enter Results | PokerSoc Admin',
  }
}

export default async function ResultsPage({ params }: ResultsPageProps) {
  const { id } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profileData } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const profile = profileData as { role: string } | null
  if (!profile || profile.role !== 'admin') redirect('/')

  const { data: tournamentData } = await supabase
    .from('tournaments')
    .select('*')
    .eq('id', id)
    .single()

  const tournament = tournamentData as Tournament | null
  if (!tournament) notFound()

  // Fetch registered players with profiles
  const { data: registrationsData } = await supabase
    .from('tournament_registrations')
    .select('user_id, profiles(*)')
    .eq('tournament_id', id)
    .eq('status', 'registered')

  const rawRegistrations = (registrationsData ?? []) as unknown as {
    user_id: string
    profiles: Profile | Profile[]
  }[]

  const registrationsWithProfiles = rawRegistrations.map((r) => ({
    user_id: r.user_id,
    profiles: (Array.isArray(r.profiles) ? r.profiles[0] : r.profiles) as Profile,
  }))

  // Fetch existing results if any
  const { data: existingResultsData } = await supabase
    .from('tournament_results')
    .select('*')
    .eq('tournament_id', id)

  const existingResults = (existingResultsData ?? []) as TournamentResult[]

  return (
    <div className="min-h-full bg-gray-50 p-4 md:p-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Enter Results</h1>
          <p className="mt-1 text-gray-500 truncate">{tournament.title}</p>
        </div>

        <ResultsEntryForm
          tournamentId={id}
          registrations={registrationsWithProfiles}
          existingResults={existingResults}
          tournamentStatus={tournament.status}
        />
      </div>
    </div>
  )
}
