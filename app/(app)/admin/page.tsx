import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Users,
  Trophy,
  Radio,
  PlusCircle,
} from 'lucide-react'
import type { Profile, Tournament } from '@/lib/database.types'
import TournamentAdminList from '@/components/admin/TournamentAdminList'

export const metadata = {
  title: 'Admin | PokerSoc',
}

export default async function AdminPage() {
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

  // Fetch quick stats in parallel
  const [membersRes, tournamentsRes, recentMembersRes] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('tournaments').select('*').order('scheduled_at', { ascending: false }),
    supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5),
  ])

  const totalMembers = membersRes.count ?? 0
  const tournaments = (tournamentsRes.data ?? []) as Tournament[]
  const recentMembers = (recentMembersRes.data ?? []) as Profile[]

  const upcomingCount = tournaments.filter((t) => t.status === 'upcoming').length
  const liveCount = tournaments.filter((t) => t.status === 'live').length

  return (
    <div className="min-h-full bg-gray-50 p-4 md:p-8">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Admin Dashboard</h1>
            <p className="mt-1 text-gray-500">Manage tournaments, members, and society content.</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Link
              href="/admin/tournaments/new"
              className="inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white transition-colors"
            >
              <PlusCircle className="h-4 w-4" />
              New Tournament
            </Link>
            <Link
              href="/admin/members"
              className="inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium border border-gray-300 bg-white text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors"
            >
              <Users className="h-4 w-4" />
              View Members
            </Link>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="border-gray-200 bg-white shadow-sm">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="rounded-lg p-2.5 bg-blue-500/15">
                <Users className="h-6 w-6 text-blue-400" />
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Total Members</p>
                <p className="text-3xl font-bold text-blue-400 tabular-nums">{totalMembers}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-gray-200 bg-white shadow-sm">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="rounded-lg p-2.5 bg-amber-500/15">
                <Trophy className="h-6 w-6 text-amber-400" />
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Upcoming</p>
                <p className="text-3xl font-bold text-amber-400 tabular-nums">{upcomingCount}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-gray-200 bg-white shadow-sm">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="rounded-lg p-2.5 bg-red-500/15">
                <Radio className="h-6 w-6 text-red-400" />
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Live Now</p>
                <p className="text-3xl font-bold text-red-400 tabular-nums">{liveCount}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Tournament List */}
          <div className="lg:col-span-2 space-y-3">
            <h2 className="text-lg font-semibold text-gray-900">All Tournaments</h2>
            <TournamentAdminList tournaments={tournaments} />
          </div>

          {/* Recent Members */}
          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-gray-900">Recent Members</h2>
            <Card className="border-gray-200 bg-white shadow-sm">
              <CardContent className="p-0">
                {recentMembers.length === 0 ? (
                  <p className="py-8 text-center text-gray-400 text-sm">No members yet.</p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {recentMembers.map((member) => {
                      const displayName = member.display_name ?? member.username
                      const initials = displayName
                        .split(' ')
                        .map((n: string) => n[0])
                        .join('')
                        .toUpperCase()
                        .slice(0, 2)
                      return (
                        <div key={member.id} className="flex items-center gap-3 px-4 py-3">
                          <Avatar size="sm" className="shrink-0">
                            {member.avatar_url && (
                              <AvatarImage src={member.avatar_url} alt={displayName} />
                            )}
                            <AvatarFallback className="bg-gray-200 text-gray-600 text-xs">
                              {initials}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">{displayName}</p>
                            <p className="text-xs text-gray-500 truncate">@{member.username}</p>
                          </div>
                          {member.role === 'admin' && (
                            <Badge className="border-purple-500/40 bg-purple-500/15 text-purple-300 text-[10px]">
                              Admin
                            </Badge>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
