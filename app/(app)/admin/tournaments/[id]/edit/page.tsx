import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import TournamentForm from '@/components/admin/TournamentForm'
import type { Tournament } from '@/lib/database.types'

interface EditTournamentPageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: EditTournamentPageProps) {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('tournaments').select('title').eq('id', id).single()
  const title = (data as { title: string } | null)?.title
  return { title: title ? `Edit ${title} | PokerSoc Admin` : 'Edit Tournament | PokerSoc Admin' }
}

export default async function EditTournamentPage({ params }: EditTournamentPageProps) {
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

  return (
    <div className="min-h-full bg-gray-50 p-4 md:p-8">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Edit Tournament</h1>
          <p className="mt-1 text-gray-500 truncate">{tournament.title}</p>
        </div>

        <TournamentForm userId={user.id} tournament={tournament} />
      </div>
    </div>
  )
}
