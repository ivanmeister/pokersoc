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

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const user = await assertAdmin(supabase)

    if (!user) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { title, description, scheduled_at, location, max_players, buy_in } = body

    if (!title || typeof title !== 'string' || title.trim().length === 0) {
      return NextResponse.json({ error: 'title is required' }, { status: 400 })
    }

    if (!scheduled_at) {
      return NextResponse.json({ error: 'scheduled_at is required' }, { status: 400 })
    }

    const parsedBuyIn = typeof buy_in === 'number' ? buy_in : parseFloat(buy_in ?? '0')
    if (isNaN(parsedBuyIn) || parsedBuyIn < 0) {
      return NextResponse.json({ error: 'buy_in must be a non-negative number' }, { status: 400 })
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tournamentsTable = (supabase as any).from('tournaments')
    const { data: tournament, error: insertError } = await tournamentsTable
      .insert({
        created_by: user.id,
        title: title.trim(),
        description: description?.trim() ?? null,
        scheduled_at,
        location: location?.trim() ?? null,
        max_players: max_players ?? null,
        buy_in: parsedBuyIn,
        status: 'upcoming',
      })
      .select()
      .single()

    if (insertError) throw insertError

    return NextResponse.json({ tournament }, { status: 201 })
  } catch (error) {
    console.error('POST /api/admin/tournaments error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createClient()
    const user = await assertAdmin(supabase)

    if (!user) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { id } = body

    if (!id || typeof id !== 'string') {
      return NextResponse.json({ error: 'id is required' }, { status: 400 })
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tournamentsTable = (supabase as any).from('tournaments')
    const { data: existing } = await tournamentsTable.select('status').eq('id', id).single()

    if (!existing) {
      return NextResponse.json({ error: 'Tournament not found' }, { status: 404 })
    }

    if (existing.status === 'live') {
      return NextResponse.json({ error: 'Cannot delete a live tournament' }, { status: 409 })
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error: deleteError } = await (supabase as any).from('tournaments').delete().eq('id', id)

    if (deleteError) throw deleteError

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/admin/tournaments error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createClient()
    const user = await assertAdmin(supabase)

    if (!user) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { id, title, description, scheduled_at, location, max_players, buy_in, prize_pool, places_paid, prize_places } = body

    if (!id || typeof id !== 'string') {
      return NextResponse.json({ error: 'id is required' }, { status: 400 })
    }

    if (!title || typeof title !== 'string' || title.trim().length === 0) {
      return NextResponse.json({ error: 'title is required' }, { status: 400 })
    }

    const parsedBuyIn = typeof buy_in === 'number' ? buy_in : parseFloat(buy_in ?? '0')
    if (isNaN(parsedBuyIn) || parsedBuyIn < 0) {
      return NextResponse.json({ error: 'buy_in must be a non-negative number' }, { status: 400 })
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tournamentsTablePatch = (supabase as any).from('tournaments')
    const updatePayload: Record<string, unknown> = {
      title: title.trim(),
      description: description?.trim() ?? null,
      scheduled_at,
      location: location?.trim() ?? null,
      max_players: max_players ?? null,
      buy_in: parsedBuyIn,
      updated_at: new Date().toISOString(),
    }
    if (prize_pool !== undefined) updatePayload.prize_pool = prize_pool
    if (places_paid !== undefined) updatePayload.places_paid = places_paid
    if (prize_places !== undefined) updatePayload.prize_places = prize_places

    const { data: tournament, error: updateError } = await tournamentsTablePatch
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single()

    if (updateError) throw updateError

    return NextResponse.json({ tournament })
  } catch (error) {
    console.error('PATCH /api/admin/tournaments error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
