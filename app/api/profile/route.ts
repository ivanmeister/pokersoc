import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { display_name, bio, avatar_url } = body

    // Validate fields
    if (display_name !== undefined && display_name !== null) {
      if (typeof display_name !== 'string') {
        return NextResponse.json({ error: 'display_name must be a string' }, { status: 400 })
      }
      if (display_name.length > 50) {
        return NextResponse.json(
          { error: 'display_name must be 50 characters or fewer' },
          { status: 400 }
        )
      }
    }

    if (bio !== undefined && bio !== null) {
      if (typeof bio !== 'string') {
        return NextResponse.json({ error: 'bio must be a string' }, { status: 400 })
      }
      if (bio.length > 300) {
        return NextResponse.json(
          { error: 'bio must be 300 characters or fewer' },
          { status: 400 }
        )
      }
    }

    if (avatar_url !== undefined && avatar_url !== null) {
      if (typeof avatar_url !== 'string') {
        return NextResponse.json({ error: 'avatar_url must be a string' }, { status: 400 })
      }
    }

    const updatePayload: Record<string, unknown> = { updated_at: new Date().toISOString() }

    if ('display_name' in body) updatePayload.display_name = display_name ?? null
    if ('bio' in body) updatePayload.bio = bio ?? null
    if ('avatar_url' in body) updatePayload.avatar_url = avatar_url ?? null

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const profilesTable = (supabase as any).from('profiles')
    const { data: profile, error: updateError } = await profilesTable
      .update(updatePayload)
      .eq('id', user.id)
      .select()
      .single()

    if (updateError) throw updateError

    return NextResponse.json({ profile })
  } catch (error) {
    console.error('PATCH /api/profile error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
