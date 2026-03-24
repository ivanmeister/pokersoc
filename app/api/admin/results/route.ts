import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

async function assertAdmin(supabase: Awaited<ReturnType<typeof createClient>>) {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const p = profile as { role: string } | null
  if (!p || p.role !== 'admin') return null

  return user
}

interface ResultPayload {
  user_id: string
  final_position: number | null
  prize: number
  points_earned: number
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const user = await assertAdmin(supabase)

    if (!user) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { tournamentId, results } = body

    if (!tournamentId || typeof tournamentId !== 'string') {
      return NextResponse.json({ error: 'tournamentId is required' }, { status: 400 })
    }

    if (!Array.isArray(results) || results.length === 0) {
      return NextResponse.json({ error: 'results array is required' }, { status: 400 })
    }

    // Validate each result entry
    for (const r of results as ResultPayload[]) {
      if (!r.user_id || typeof r.user_id !== 'string') {
        return NextResponse.json({ error: 'Each result must have a user_id' }, { status: 400 })
      }
    }

    // Upsert all tournament results
    const upsertPayload = (results as ResultPayload[]).map((r) => ({
      tournament_id: tournamentId,
      user_id: r.user_id,
      final_position: r.final_position,
      prize: r.prize ?? 0,
      points_earned: r.points_earned ?? 0,
    }))

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const resultsTable = (supabase as any).from('tournament_results')
    const { error: upsertError } = await resultsTable.upsert(upsertPayload, {
      onConflict: 'tournament_id,user_id',
    })

    if (upsertError) throw upsertError

    // Mark tournament as completed
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tournamentsTable = (supabase as any).from('tournaments')
    const { error: updateError } = await tournamentsTable
      .update({ status: 'completed', updated_at: new Date().toISOString() })
      .eq('id', tournamentId)

    if (updateError) throw updateError

    // Attempt to call refresh leaderboard RPC if it exists (no-op if not)
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any).rpc('refresh_leaderboard_for_tournament', {
        p_tournament_id: tournamentId,
      })
    } catch {
      // RPC may not exist yet; leaderboard can be refreshed via other means
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('POST /api/admin/results error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
