import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import TournamentForm from '@/components/admin/TournamentForm'

export const metadata = {
  title: 'New Tournament | PokerSoc Admin',
}

export default async function NewTournamentPage() {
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

  return (
    <div className="min-h-full bg-gray-50 p-4 md:p-8">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">New Tournament</h1>
          <p className="mt-1 text-gray-500">Fill in the details to schedule a tournament.</p>
        </div>

        <TournamentForm userId={user.id} />
      </div>
    </div>
  )
}
