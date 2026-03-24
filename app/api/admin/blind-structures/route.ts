import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

interface BlindLevel {
  level_number: number
  small_blind: number
  big_blind: number
  ante: number
  duration_minutes: number
  is_break?: boolean
}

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

/** POST — replace all blind levels for a tournament */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const adminUser = await getAdminUser(supabase)
    if (!adminUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { tournament_id, levels } = body

    if (!tournament_id || typeof tournament_id !== 'string') {
      return NextResponse.json({ error: 'tournament_id is required' }, { status: 400 })
    }

    if (!Array.isArray(levels) || levels.length === 0) {
      return NextResponse.json({ error: 'levels must be a non-empty array' }, { status: 400 })
    }

    // Validate each level
    for (const level of levels as BlindLevel[]) {
      if (
        typeof level.level_number !== 'number' ||
        typeof level.small_blind !== 'number' ||
        typeof level.big_blind !== 'number' ||
        typeof level.ante !== 'number' ||
        typeof level.duration_minutes !== 'number'
      ) {
        return NextResponse.json(
          { error: 'Each level must have level_number, small_blind, big_blind, ante, and duration_minutes as numbers' },
          { status: 400 }
        )
      }
    }

    // Verify tournament exists
    const { data: tournament, error: tournamentError } = await supabase
      .from('tournaments')
      .select('id')
      .eq('id', tournament_id)
      .single()

    if (tournamentError || !tournament) {
      return NextResponse.json({ error: 'Tournament not found' }, { status: 404 })
    }

    // Delete existing blind structures
    const { error: deleteError } = await supabase
      .from('blind_structures')
      .delete()
      .eq('tournament_id', tournament_id)

    if (deleteError) {
      console.error('POST /api/admin/blind-structures delete error:', deleteError)
      return NextResponse.json({ error: deleteError.message }, { status: 500 })
    }

    // Insert new blind structures
    const inserts = (levels as BlindLevel[]).map((level) => ({
      tournament_id,
      level_number: level.level_number,
      small_blind: level.small_blind,
      big_blind: level.big_blind,
      ante: level.ante ?? 0,
      duration_minutes: level.duration_minutes ?? 20,
      is_break: level.is_break ?? false,
    }))

    const { data: blinds, error: insertError } = await supabase
      .from('blind_structures')
      .insert(inserts)
      .select()
      .order('level_number', { ascending: true })

    if (insertError) {
      console.error('POST /api/admin/blind-structures insert error:', insertError)
      return NextResponse.json({ error: insertError.message }, { status: 500 })
    }

    return NextResponse.json({ blinds }, { status: 200 })
  } catch (error) {
    console.error('POST /api/admin/blind-structures error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
