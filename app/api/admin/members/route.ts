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

    // Verify requester is admin
    const { data: requesterProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    const rProfile = requesterProfile as { role: string } | null
    if (!rProfile || rProfile.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { targetUserId, role } = body

    if (!targetUserId || typeof targetUserId !== 'string') {
      return NextResponse.json({ error: 'targetUserId is required' }, { status: 400 })
    }

    if (role !== 'member' && role !== 'admin') {
      return NextResponse.json({ error: 'role must be "member" or "admin"' }, { status: 400 })
    }

    // Prevent changing own role
    if (targetUserId === user.id) {
      return NextResponse.json(
        { error: 'You cannot change your own role' },
        { status: 400 }
      )
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const profilesTable = (supabase as any).from('profiles')
    const { data: updatedProfile, error: updateError } = await profilesTable
      .update({ role, updated_at: new Date().toISOString() })
      .eq('id', targetUserId)
      .select()
      .single()

    if (updateError) throw updateError

    return NextResponse.json({ profile: updatedProfile })
  } catch (error) {
    console.error('PATCH /api/admin/members error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
