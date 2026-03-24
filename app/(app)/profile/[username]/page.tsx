import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import ProfileHeader from '@/components/profile/ProfileHeader'
import StatsGrid from '@/components/profile/StatsGrid'
import TournamentHistory from '@/components/profile/TournamentHistory'
import ActivityFeed from '@/components/profile/ActivityFeed'
import type { Profile, TournamentResult, Tournament, LoyaltyStreak, LeaderboardSnapshot, Post, Comment } from '@/lib/database.types'

interface ProfilePageProps {
  params: Promise<{ username: string }>
}

export async function generateMetadata({ params }: ProfilePageProps) {
  const { username } = await params
  return {
    title: `@${username} | PokerSoc`,
  }
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const { username } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Fetch target profile
  const { data: profileData } = await supabase
    .from('profiles')
    .select('*')
    .eq('username', username)
    .single()

  const profile = profileData as Profile | null

  if (!profile) {
    notFound()
  }

  // Fetch related data in parallel
  const [streakRes, snapshotRes, resultsRes, postsRes, commentsRes] = await Promise.all([
    supabase
      .from('loyalty_streaks')
      .select('*')
      .eq('user_id', profile.id)
      .single(),
    supabase
      .from('leaderboard_snapshots')
      .select('*')
      .eq('user_id', profile.id)
      .single(),
    supabase
      .from('tournament_results')
      .select('*, tournaments(*)')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('posts')
      .select('*')
      .eq('author_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(10),
    supabase
      .from('comments')
      .select('*, posts(id, content)')
      .eq('author_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(10),
  ])

  const streak = (streakRes.data as LoyaltyStreak | null) ?? null
  const snapshot = (snapshotRes.data as LeaderboardSnapshot | null) ?? null

  type ResultWithTournament = TournamentResult & { tournaments: Tournament | Tournament[] }
  const rawResults = (resultsRes.data ?? []) as unknown as ResultWithTournament[]

  const results: (TournamentResult & { tournaments: Tournament })[] = rawResults.map((r) => ({
    ...r,
    tournaments: Array.isArray(r.tournaments) ? r.tournaments[0] : r.tournaments,
  }))

  const posts = (postsRes.data ?? []) as Post[]
  const comments = (commentsRes.data ?? []) as (Comment & { posts: { id: string; content: string } | null })[]

  const isOwnProfile = user?.id === profile.id

  return (
    <div className="min-h-full bg-gray-50 p-4 md:p-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <ProfileHeader profile={profile} streak={streak} isOwnProfile={isOwnProfile} />
        <StatsGrid snapshot={snapshot} />
        <TournamentHistory results={results} />
        <ActivityFeed posts={posts} comments={comments} />
      </div>
    </div>
  )
}
