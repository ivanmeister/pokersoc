import { notFound } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Button } from '@/components/ui/button'
import TournamentHeader from '@/components/tournaments/TournamentHeader'
import RegistrationButton from '@/components/tournaments/RegistrationButton'
import AttendeesList from '@/components/tournaments/AttendeesList'
import BlindStructureTable from '@/components/tournaments/BlindStructureTable'
import ResultsTable from '@/components/tournaments/ResultsTable'
import TournamentComments from '@/components/tournaments/TournamentComments'
import ReactionBar from '@/components/shared/ReactionBar'
import { Radio } from 'lucide-react'

interface PageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params
  const supabase = await createClient()
  const { data: tournament } = await supabase
    .from('tournaments')
    .select('title, description')
    .eq('id', id)
    .single()

  if (!tournament) return { title: 'Tournament | PokerSoc' }

  return {
    title: `${tournament.title} | PokerSoc`,
    description: tournament.description ?? undefined,
  }
}

export default async function TournamentDetailPage({ params }: PageProps) {
  const { id } = await params
  const supabase = await createClient()

  // Get current user
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Fetch tournament
  const { data: tournament } = await supabase
    .from('tournaments')
    .select('*')
    .eq('id', id)
    .single()

  if (!tournament) notFound()

  // Fetch registrations with profiles
  const { data: registrations } = await supabase
    .from('tournament_registrations')
    .select('id, tournament_id, user_id, status, registered_at, profiles(username, display_name, avatar_url)')
    .eq('tournament_id', id)
    .eq('status', 'registered')
    .order('registered_at', { ascending: true })

  // Fetch blind structures
  const { data: blindStructures } = await supabase
    .from('blind_structures')
    .select('*')
    .eq('tournament_id', id)
    .order('level_number', { ascending: true })

  // Fetch results with profiles (for completed tournaments)
  const { data: results } = await supabase
    .from('tournament_results')
    .select('*, profiles(*)')
    .eq('tournament_id', id)
    .order('final_position', { ascending: true })

  // Fetch comments with author profiles
  const { data: comments } = await supabase
    .from('comments')
    .select('*, profiles(*)')
    .eq('parent_type', 'tournament')
    .eq('parent_id', id)
    .order('created_at', { ascending: true })

  // Fetch reactions for this tournament
  const { data: reactionRows } = await supabase
    .from('reactions')
    .select('emoji, user_id')
    .eq('parent_type', 'tournament')
    .eq('parent_id', id)

  // Current user's registration
  const currentRegistration = user
    ? (registrations ?? []).find((r) => r.user_id === user.id) ?? null
    : null

  // Build reaction summary
  const EMOJIS = ['❤️', '👏', '🔥', '😂', '🤯', '♠️']
  const reactionMap: Record<string, { count: number; userReacted: boolean }> = {}
  for (const emoji of EMOJIS) {
    reactionMap[emoji] = { count: 0, userReacted: false }
  }
  if (reactionRows) {
    for (const row of reactionRows) {
      if (reactionMap[row.emoji]) {
        reactionMap[row.emoji].count++
        if (user && row.user_id === user.id) {
          reactionMap[row.emoji].userReacted = true
        }
      }
    }
  }
  const initialReactions = EMOJIS.map((emoji) => ({
    emoji,
    count: reactionMap[emoji].count,
    userReacted: reactionMap[emoji].userReacted,
  }))

  // Fetch live state for current level (if live)
  let currentLevel: number | undefined
  if (tournament.status === 'live') {
    const { data: liveState } = await supabase
      .from('live_tournament_state')
      .select('current_level')
      .eq('tournament_id', id)
      .single()
    currentLevel = liveState?.current_level
  }

  const registrationCount = (registrations ?? []).length

  const safeRegistrations = (registrations ?? []).map((r) => ({
    ...r,
    profiles: Array.isArray(r.profiles) ? r.profiles[0] : r.profiles,
  })) as Array<{
    user_id: string
    profiles: { username: string; display_name: string | null; avatar_url: string | null }
  }>

  const safeResults = (results ?? []).map((r) => ({
    ...r,
    profiles: Array.isArray(r.profiles) ? r.profiles[0] : r.profiles,
  }))

  const safeComments = (comments ?? []).map((c) => ({
    ...c,
    profiles: Array.isArray(c.profiles) ? c.profiles[0] : c.profiles,
  }))

  return (
    <div className="min-h-full bg-white">
      {/* Header Banner */}
      <TournamentHeader tournament={tournament} />

      <div className="mx-auto max-w-4xl px-4 py-8 space-y-8">
        {/* Action row */}
        <div className="flex flex-wrap items-center gap-3">
          {user && (
            <RegistrationButton
              tournamentId={tournament.id}
              userId={user.id}
              currentRegistration={
                currentRegistration
                  ? {
                      id: currentRegistration.id,
                      tournament_id: currentRegistration.tournament_id,
                      user_id: currentRegistration.user_id,
                      status: currentRegistration.status,
                      registered_at: currentRegistration.registered_at,
                    }
                  : null
              }
              registrationCount={registrationCount}
            />
          )}

          {tournament.status === 'live' && (
            <Link
              href={`/live/${tournament.id}`}
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 transition-colors"
            >
              <Radio className="h-4 w-4" />
              Watch Live
            </Link>
          )}
        </div>

        {/* Reactions */}
        {user && (
          <ReactionBar
            parentType="tournament"
            parentId={tournament.id}
            userId={user.id}
            initialReactions={initialReactions}
          />
        )}

        {/* Attendees */}
        {safeRegistrations.length > 0 && (
          <section>
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              Registered Players
            </h2>
            <AttendeesList registrations={safeRegistrations} />
          </section>
        )}

        {/* Results (completed tournaments) */}
        {tournament.status === 'completed' && safeResults.length > 0 && (
          <section>
            <h2 className="mb-4 text-lg font-semibold text-gray-900">Results</h2>
            <ResultsTable results={safeResults as Parameters<typeof ResultsTable>[0]['results']} />
          </section>
        )}

        {/* Blind Structure */}
        {(blindStructures ?? []).length > 0 && (
          <section>
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              Blind Structure
            </h2>
            <BlindStructureTable
              blinds={blindStructures ?? []}
              currentLevel={currentLevel}
            />
          </section>
        )}

        {/* Comments */}
        {user && (
          <section>
            <h2 className="mb-4 text-lg font-semibold text-gray-900">Comments</h2>
            <TournamentComments
              parentType="tournament"
              parentId={tournament.id}
              userId={user.id}
              initialComments={safeComments as Parameters<typeof TournamentComments>[0]['initialComments']}
            />
          </section>
        )}
      </div>
    </div>
  )
}
