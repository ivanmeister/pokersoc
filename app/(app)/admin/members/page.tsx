import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import MemberTable from '@/components/admin/MemberTable'
import type { Profile } from '@/lib/database.types'

export const metadata = {
  title: 'Members | PokerSoc Admin',
}

export default async function MembersPage() {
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

  const { data: membersData } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false })

  const members = (membersData ?? []) as Profile[]

  return (
    <div className="min-h-full bg-gray-50 p-4 md:p-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Members</h1>
          <p className="mt-1 text-gray-500">
            Manage society members and admin permissions.
          </p>
        </div>

        <MemberTable members={members} currentUserId={user.id} />
      </div>
    </div>
  )
}
