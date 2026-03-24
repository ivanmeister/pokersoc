import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const VALID_EMOJIS = ['❤️', '👏', '🔥', '😂', '🤯', '♠️']
const VALID_PARENT_TYPES = ['post', 'tournament', 'comment'] as const
type ParentType = (typeof VALID_PARENT_TYPES)[number]

interface ReactionBody {
  parentType: ParentType
  parentId: string
  emoji: string
}

function validateBody(body: unknown): body is ReactionBody {
  if (!body || typeof body !== 'object') return false
  const b = body as Record<string, unknown>
  return (
    typeof b.parentId === 'string' &&
    b.parentId.length > 0 &&
    typeof b.emoji === 'string' &&
    VALID_EMOJIS.includes(b.emoji) &&
    typeof b.parentType === 'string' &&
    (VALID_PARENT_TYPES as readonly string[]).includes(b.parentType)
  )
}

export async function POST(request: NextRequest) {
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

    if (!validateBody(body)) {
      return NextResponse.json(
        { error: 'Invalid request body. parentType, parentId, and a valid emoji are required.' },
        { status: 400 }
      )
    }

    const { parentType, parentId, emoji } = body

    // Upsert — ignore duplicates via unique constraint
    const { data: reaction, error: insertError } = await supabase
      .from('reactions')
      .insert({
        user_id: user.id,
        parent_type: parentType,
        parent_id: parentId,
        emoji,
      })
      .select()
      .single()

    if (insertError) {
      // Unique constraint violation: already reacted
      if (insertError.code === '23505') {
        return NextResponse.json(
          { error: 'You have already reacted with this emoji.' },
          { status: 409 }
        )
      }
      throw insertError
    }

    return NextResponse.json({ reaction }, { status: 201 })
  } catch (error) {
    console.error('POST /api/reactions error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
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

    if (!validateBody(body)) {
      return NextResponse.json(
        { error: 'Invalid request body. parentType, parentId, and a valid emoji are required.' },
        { status: 400 }
      )
    }

    const { parentType, parentId, emoji } = body

    const { error: deleteError } = await supabase
      .from('reactions')
      .delete()
      .eq('user_id', user.id)
      .eq('parent_type', parentType)
      .eq('parent_id', parentId)
      .eq('emoji', emoji)

    if (deleteError) throw deleteError

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/reactions error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
