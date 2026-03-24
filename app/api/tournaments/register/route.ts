import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    // Validate authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { tournamentId } = body

    if (!tournamentId || typeof tournamentId !== 'string') {
      return NextResponse.json({ error: 'tournamentId is required' }, { status: 400 })
    }

    // Fetch the tournament to validate it exists and check capacity
    const { data: tournament, error: tournamentError } = await supabase
      .from('tournaments')
      .select('id, status, max_players')
      .eq('id', tournamentId)
      .single()

    if (tournamentError || !tournament) {
      return NextResponse.json({ error: 'Tournament not found' }, { status: 404 })
    }

    if (tournament.status !== 'upcoming') {
      return NextResponse.json(
        { error: 'Cannot register for a tournament that is not upcoming' },
        { status: 400 }
      )
    }

    // Check if already registered
    const { data: existing } = await supabase
      .from('tournament_registrations')
      .select('id, status')
      .eq('tournament_id', tournamentId)
      .eq('user_id', user.id)
      .single()

    if (existing && existing.status !== 'cancelled') {
      return NextResponse.json(
        { error: 'You are already registered for this tournament', registration: existing },
        { status: 409 }
      )
    }

    // Count current registered players
    const { count: registeredCount } = await supabase
      .from('tournament_registrations')
      .select('id', { count: 'exact', head: true })
      .eq('tournament_id', tournamentId)
      .eq('status', 'registered')

    const isFull =
      tournament.max_players !== null &&
      (registeredCount ?? 0) >= tournament.max_players

    const registrationStatus = isFull ? 'waitlisted' : 'registered'

    let registration

    if (existing && existing.status === 'cancelled') {
      // Re-activate cancelled registration
      const { data: updated, error: updateError } = await supabase
        .from('tournament_registrations')
        .update({ status: registrationStatus })
        .eq('id', existing.id)
        .select()
        .single()

      if (updateError) throw updateError
      registration = updated
    } else {
      // New registration
      const { data: inserted, error: insertError } = await supabase
        .from('tournament_registrations')
        .insert({
          tournament_id: tournamentId,
          user_id: user.id,
          status: registrationStatus,
        })
        .select()
        .single()

      if (insertError) throw insertError
      registration = inserted
    }

    return NextResponse.json({ registration }, { status: 201 })
  } catch (error) {
    console.error('POST /api/tournaments/register error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createClient()

    // Validate authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { tournamentId } = body

    if (!tournamentId || typeof tournamentId !== 'string') {
      return NextResponse.json({ error: 'tournamentId is required' }, { status: 400 })
    }

    // Find the registration
    const { data: registration, error: findError } = await supabase
      .from('tournament_registrations')
      .select('id, status')
      .eq('tournament_id', tournamentId)
      .eq('user_id', user.id)
      .single()

    if (findError || !registration) {
      return NextResponse.json({ error: 'Registration not found' }, { status: 404 })
    }

    if (registration.status === 'cancelled') {
      return NextResponse.json(
        { error: 'Registration is already cancelled' },
        { status: 400 }
      )
    }

    // Cancel the registration
    const { error: updateError } = await supabase
      .from('tournament_registrations')
      .update({ status: 'cancelled' })
      .eq('id', registration.id)

    if (updateError) throw updateError

    // If the user was registered (not waitlisted), promote first waitlisted user
    if (registration.status === 'registered') {
      const { data: nextWaitlisted } = await supabase
        .from('tournament_registrations')
        .select('id')
        .eq('tournament_id', tournamentId)
        .eq('status', 'waitlisted')
        .order('registered_at', { ascending: true })
        .limit(1)
        .single()

      if (nextWaitlisted) {
        await supabase
          .from('tournament_registrations')
          .update({ status: 'registered' })
          .eq('id', nextWaitlisted.id)
      }
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/tournaments/register error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
