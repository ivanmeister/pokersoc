import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { Post, Profile, Reaction, Comment } from '@/lib/database.types'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const offset = parseInt(searchParams.get('offset') ?? '0', 10)
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '20', 10), 50)
    const postTypeFilter = searchParams.get('post_type')
    const tagFilter = searchParams.get('tag')

    // Fetch posts with author profiles, applying optional filters
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let query = (supabase as any)
      .from('posts')
      .select('*, profiles(*)')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (postTypeFilter && ['community', 'society'].includes(postTypeFilter)) {
      query = query.eq('post_type', postTypeFilter)
    }
    if (tagFilter) {
      query = query.contains('tags', [tagFilter])
    }

    const { data: rawPosts, error: postsError } = await query

    if (postsError) throw postsError

    const posts = (rawPosts ?? []) as unknown as (Post & { profiles: Profile | Profile[] })[]
    const postIds = posts.map((p) => p.id)

    const reactionsMap: Record<string, { emoji: string; count: number; userReacted: boolean }[]> = {}
    const commentsCountMap: Record<string, number> = {}
    const commentsFullMap: Record<string, (Comment & { profiles: Profile })[]> = {}

    if (postIds.length > 0) {
      const { data: reactionsData } = await supabase
        .from('reactions')
        .select('*')
        .eq('parent_type', 'post')
        .in('parent_id', postIds)

      const reactions = (reactionsData ?? []) as Reaction[]

      for (const reaction of reactions) {
        if (!reactionsMap[reaction.parent_id]) {
          reactionsMap[reaction.parent_id] = []
        }
        const existing = reactionsMap[reaction.parent_id].find((r) => r.emoji === reaction.emoji)
        if (existing) {
          existing.count++
          if (reaction.user_id === user.id) existing.userReacted = true
        } else {
          reactionsMap[reaction.parent_id].push({
            emoji: reaction.emoji,
            count: 1,
            userReacted: reaction.user_id === user.id,
          })
        }
      }

      const { data: commentsData } = await supabase
        .from('comments')
        .select('*, profiles(*)')
        .eq('parent_type', 'post')
        .in('parent_id', postIds)
        .order('created_at', { ascending: true })

      const comments = (commentsData ?? []).map((c: Record<string, unknown>) => ({
        ...c,
        profiles: Array.isArray(c.profiles) ? c.profiles[0] : c.profiles,
      })) as (Comment & { profiles: Profile; parent_id: string })[]

      for (const row of comments) {
        commentsCountMap[row.parent_id] = (commentsCountMap[row.parent_id] ?? 0) + 1
        if (!commentsFullMap[row.parent_id]) commentsFullMap[row.parent_id] = []
        commentsFullMap[row.parent_id].push(row)
      }
    }

    const postsWithDetails = posts.map((post) => ({
      ...post,
      profiles: Array.isArray(post.profiles) ? post.profiles[0] : post.profiles,
      reactions: reactionsMap[post.id] ?? [],
      comments: commentsFullMap[post.id] ?? [],
      commentsCount: commentsCountMap[post.id] ?? 0,
    }))

    return NextResponse.json({ posts: postsWithDetails })
  } catch (error) {
    console.error('GET /api/posts error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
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
    const { content, image_url, post_type, tags } = body

    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      return NextResponse.json({ error: 'Content is required' }, { status: 400 })
    }

    if (content.trim().length > 500) {
      return NextResponse.json({ error: 'Content must be 500 characters or fewer' }, { status: 400 })
    }

    const validPostTypes = ['community', 'society']
    const resolvedPostType = validPostTypes.includes(post_type) ? post_type : 'community'

    // Only admins can post society posts
    if (resolvedPostType === 'society') {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()

      const profile = profileData as { role: string } | null

      if (!profile || profile.role !== 'admin') {
        return NextResponse.json(
          { error: 'Only admins can post Society posts' },
          { status: 403 }
        )
      }
    }

    const validTags = Array.isArray(tags)
      ? (tags as unknown[]).filter((t): t is string => typeof t === 'string' && t.length > 0).slice(0, 5)
      : []

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const postsTable = (supabase as any).from('posts')
    const { data: post, error: insertError } = await postsTable
      .insert({
        author_id: user.id,
        content: content.trim(),
        image_url: image_url ?? null,
        post_type: resolvedPostType,
        tags: validTags,
      })
      .select('*, profiles(*)')
      .single()

    if (insertError) throw insertError

    return NextResponse.json({ post }, { status: 201 })
  } catch (error) {
    console.error('POST /api/posts error:', error)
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
    const { postId } = body

    if (!postId || typeof postId !== 'string') {
      return NextResponse.json({ error: 'postId is required' }, { status: 400 })
    }

    const { data: postData, error: findError } = await supabase
      .from('posts')
      .select('id, author_id')
      .eq('id', postId)
      .single()

    const post = postData as { id: string; author_id: string } | null

    if (findError || !post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 })
    }

    const { data: profileData } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    const profile = profileData as { role: string } | null

    const isAdmin = profile?.role === 'admin'
    const isOwner = post.author_id === user.id

    if (!isOwner && !isAdmin) {
      return NextResponse.json(
        { error: 'You do not have permission to delete this post' },
        { status: 403 }
      )
    }

    const { error: deleteError } = await supabase.from('posts').delete().eq('id', postId)

    if (deleteError) throw deleteError

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/posts error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
