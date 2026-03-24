import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

type Action = 'pause' | 'resume' | 'next_level' | 'prev_level' | 'add_time' | 'sub_time' | 'set_time' | 'add_rebuy' | 'reset_level'

async function getAdminUser(supabase: Awaited<ReturnType<typeof createClient>>) {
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

  if (profile?.role !== 'admin') return null

  return user
}

/** POST — start a tournament (creates live state, sets tournament to live) */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const adminUser = await getAdminUser(supabase)
    if (!adminUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { tournament_id } = body

    if (!tournament_id || typeof tournament_id !== 'string') {
      return NextResponse.json({ error: 'tournament_id is required' }, { status: 400 })
    }

    // Fetch first blind level
    const { data: firstBlind } = await supabase
      .from('blind_structures')
      .select('*')
      .eq('tournament_id', tournament_id)
      .order('level_number', { ascending: true })
      .limit(1)
      .single()

    // Fetch tournament buy_in
    const { data: tournament } = await supabase
      .from('tournaments')
      .select('buy_in')
      .eq('id', tournament_id)
      .single()

    // Count registered participants
    const { count: regCount } = await supabase
      .from('tournament_registrations')
      .select('id', { count: 'exact', head: true })
      .eq('tournament_id', tournament_id)
      .eq('status', 'registered')

    const playerCount = regCount ?? 0
    const buyIn = (tournament as { buy_in: number } | null)?.buy_in ?? 0
    const now = new Date().toISOString()

    // Upsert live state with real player count
    const { data: liveState, error: stateError } = await supabase
      .from('live_tournament_state')
      .upsert(
        {
          tournament_id,
          current_level: firstBlind?.level_number ?? 1,
          level_started_at: now,
          is_paused: false,
          paused_at: null,
          remaining_seconds: null,
          players_remaining: playerCount,
          total_entries: playerCount,
          total_chips: 0,
          rebuys: 0,
          updated_at: now,
        },
        { onConflict: 'tournament_id' }
      )
      .select()
      .single()

    if (stateError) {
      console.error('POST /api/admin/live-state upsert error:', stateError)
      return NextResponse.json({ error: stateError.message }, { status: 500 })
    }

    // Set tournament to live + auto-calculate prize pool
    const prizePool = buyIn > 0 ? playerCount * buyIn : null
    const { error: tournamentError } = await supabase
      .from('tournaments')
      .update({
        status: 'live',
        ...(prizePool !== null ? { prize_pool: prizePool } : {}),
        updated_at: now,
      })
      .eq('id', tournament_id)

    if (tournamentError) {
      console.error('POST /api/admin/live-state tournament update error:', tournamentError)
      return NextResponse.json({ error: tournamentError.message }, { status: 500 })
    }

    return NextResponse.json({ liveState }, { status: 201 })
  } catch (error) {
    console.error('POST /api/admin/live-state error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/** PATCH — update live state (actions + direct stat updates) */
export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createClient()
    const adminUser = await getAdminUser(supabase)
    if (!adminUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { tournament_id, action, remaining_seconds: manualSeconds, ...statFields } = body

    if (!tournament_id || typeof tournament_id !== 'string') {
      return NextResponse.json({ error: 'tournament_id is required' }, { status: 400 })
    }

    // Fetch current state
    const { data: currentState, error: fetchError } = await supabase
      .from('live_tournament_state')
      .select('*')
      .eq('tournament_id', tournament_id)
      .single()

    if (fetchError || !currentState) {
      return NextResponse.json({ error: 'Live state not found' }, { status: 404 })
    }

    const now = Date.now()
    const nowISO = new Date(now).toISOString()
    const updates: Record<string, unknown> = { updated_at: nowISO }

    if (action) {
      // Fetch current blind duration for time calculations
      const { data: currentBlind } = await supabase
        .from('blind_structures')
        .select('duration_minutes')
        .eq('tournament_id', tournament_id)
        .eq('level_number', currentState.current_level)
        .single()

      const durationSeconds = (currentBlind?.duration_minutes ?? 20) * 60
      const ADD_SECONDS = 5 * 60

      switch (action as Action) {
        case 'pause': {
          if (currentState.is_paused) break
          const elapsed = (now - new Date(currentState.level_started_at).getTime()) / 1000
          const remaining = Math.max(0, durationSeconds - elapsed)
          updates.is_paused = true
          updates.paused_at = nowISO
          updates.remaining_seconds = Math.round(remaining)
          break
        }

        case 'resume': {
          if (!currentState.is_paused) break
          const remaining = currentState.remaining_seconds ?? durationSeconds
          const alreadyElapsed = durationSeconds - remaining
          const newStartedAt = new Date(now - alreadyElapsed * 1000).toISOString()
          updates.is_paused = false
          updates.paused_at = null
          updates.remaining_seconds = null
          updates.level_started_at = newStartedAt
          break
        }

        case 'next_level': {
          updates.current_level = currentState.current_level + 1
          updates.level_started_at = nowISO
          updates.is_paused = false
          updates.paused_at = null
          updates.remaining_seconds = null
          break
        }

        case 'prev_level': {
          updates.current_level = Math.max(1, currentState.current_level - 1)
          updates.level_started_at = nowISO
          updates.is_paused = false
          updates.paused_at = null
          updates.remaining_seconds = null
          break
        }

        case 'add_time': {
          if (currentState.is_paused) {
            updates.remaining_seconds = (currentState.remaining_seconds ?? 0) + ADD_SECONDS
          } else {
            const startedAt = new Date(currentState.level_started_at).getTime()
            updates.level_started_at = new Date(startedAt + ADD_SECONDS * 1000).toISOString()
          }
          break
        }

        case 'sub_time': {
          if (currentState.is_paused) {
            updates.remaining_seconds = Math.max(0, (currentState.remaining_seconds ?? 0) - ADD_SECONDS)
          } else {
            const startedAt = new Date(currentState.level_started_at).getTime()
            updates.level_started_at = new Date(startedAt - ADD_SECONDS * 1000).toISOString()
          }
          break
        }

        case 'set_time': {
          const seconds = typeof manualSeconds === 'number' ? manualSeconds : parseInt(String(manualSeconds), 10)
          if (isNaN(seconds) || seconds < 0) {
            return NextResponse.json({ error: 'Invalid remaining_seconds' }, { status: 400 })
          }
          if (currentState.is_paused) {
            updates.remaining_seconds = seconds
          } else {
            const alreadyElapsed = durationSeconds - seconds
            updates.level_started_at = new Date(now - alreadyElapsed * 1000).toISOString()
          }
          break
        }

        case 'add_rebuy': {
          // Fetch tournament buy_in
          const { data: tournamentData } = await supabase
            .from('tournaments')
            .select('buy_in')
            .eq('id', tournament_id)
            .single()

          const { count: regCount } = await supabase
            .from('tournament_registrations')
            .select('id', { count: 'exact', head: true })
            .eq('tournament_id', tournament_id)
            .eq('status', 'registered')

          const currentRebuys = (currentState as Record<string, unknown>).rebuys as number ?? 0
          const newRebuys = currentRebuys + 1
          const playerCount = regCount ?? 0
          const buyIn = (tournamentData as { buy_in: number } | null)?.buy_in ?? 0
          const lateEntries = (currentState as Record<string, unknown>).late_entries as number ?? 0
          const newTotalEntries = playerCount + newRebuys
          const onTimeEntries = Math.max(0, newTotalEntries - newRebuys - lateEntries)

          updates.rebuys = newRebuys
          updates.total_entries = newTotalEntries
          updates.total_chips = (onTimeEntries * 27500) + (lateEntries * 25000) + (newRebuys * 25000)

          // Auto-update tournament prize pool
          if (buyIn > 0) {
            await supabase
              .from('tournaments')
              .update({ prize_pool: newTotalEntries * buyIn, updated_at: nowISO })
              .eq('id', tournament_id)
          }
          break
        }

        case 'reset_level': {
          updates.level_started_at = nowISO
          updates.is_paused = false
          updates.paused_at = null
          updates.remaining_seconds = null
          break
        }

        default:
          return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 })
      }
    }

    // Direct stat updates
    const allowedStatFields = ['players_remaining', 'total_entries', 'total_chips', 'late_entries'] as const
    for (const field of allowedStatFields) {
      if (field in statFields) {
        const val = Number(statFields[field])
        if (!isNaN(val) && val >= 0) {
          updates[field] = val
        }
      }
    }

    const { data: updated, error: updateError } = await supabase
      .from('live_tournament_state')
      .update(updates)
      .eq('tournament_id', tournament_id)
      .select()
      .single()

    if (updateError) {
      console.error('PATCH /api/admin/live-state update error:', updateError)
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    return NextResponse.json({ liveState: updated })
  } catch (error) {
    console.error('PATCH /api/admin/live-state error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
