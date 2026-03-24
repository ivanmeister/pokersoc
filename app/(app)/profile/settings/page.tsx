import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import ProfileSettingsForm from '@/components/profile/ProfileSettingsForm'
import type { Profile } from '@/lib/database.types'

export const metadata = {
  title: 'Edit Profile | PokerSoc',
}

export default async function ProfileSettingsPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profileData } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  const profile = profileData as Profile | null

  if (!profile) {
    redirect('/login')
  }

  return (
    <div className="min-h-full bg-gray-50 p-4 md:p-8">
      <div className="mx-auto max-w-lg">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Edit Profile</h1>
          <p className="mt-1 text-gray-500">Update your display name, bio, and avatar.</p>
        </div>

        <ProfileSettingsForm profile={profile} />
      </div>
    </div>
  )
}
