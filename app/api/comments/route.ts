import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const VALID_PARENT_TYPES = ['post', 'tournament'] as const
type ParentType = (typeof VALID_PARENT_TYPES)[number]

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
    const { parentType, parentId, content } = body

    if (
      !parentType ||
      !(VALID_PARENT_TYPES as readonly string[]).includes(parentType)
    ) {
      return NextResponse.json(
        { error: `parentType must be one of: ${VALID_PARENT_TYPES.join(', ')}` },
        { status: 400 }
      )
    }

    if (!parentId || typeof parentId !== 'string') {
      return NextResponse.json({ error: 'parentId is required' }, { status: 400 })
    }

    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      return NextResponse.json({ error: 'content is required' }, { status: 400 })
    }

    if (content.trim().length > 2000) {
      return NextResponse.json(
        { error: 'Comment must be 2000 characters or fewer' },
        { status: 400 }
      )
    }

    const { data: comment, error: insertError } = await supabase
      .from('comments')
      .insert({
        author_id: user.id,
        parent_type: parentType as ParentType,
        parent_id: parentId,
        content: content.trim(),
      })
      .select('*, profiles(*)')
      .single()

    if (insertError) throw insertError

    return NextResponse.json({ comment }, { status: 201 })
  } catch (error) {
    console.error('POST /api/comments error:', error)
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
    const { commentId } = body

    if (!commentId || typeof commentId !== 'string') {
      return NextResponse.json({ error: 'commentId is required' }, { status: 400 })
    }

    // Fetch the comment to check ownership
    const { data: comment, error: findError } = await supabase
      .from('comments')
      .select('id, author_id')
      .eq('id', commentId)
      .single()

    if (findError || !comment) {
      return NextResponse.json({ error: 'Comment not found' }, { status: 404 })
    }

    // Check user is the author or an admin
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    const isAdmin = profile?.role === 'admin'
    const isOwner = comment.author_id === user.id

    if (!isOwner && !isAdmin) {
      return NextResponse.json(
        { error: 'You do not have permission to delete this comment' },
        { status: 403 }
      )
    }

    const { error: deleteError } = await supabase
      .from('comments')
      .delete()
      .eq('id', commentId)

    if (deleteError) throw deleteError

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/comments error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
