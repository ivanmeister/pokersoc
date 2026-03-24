import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import PostComposer from '@/components/feed/PostComposer'
import FeedList from '@/components/feed/FeedList'
import type { Post, Profile, Comment, Reaction } from '@/lib/database.types'

export const metadata = {
  title: 'Feed | PokerSoc',
  description: 'Community and society posts',
}

export type PostWithDetails = Post & {
  profiles: Profile
  reactions: { emoji: string; count: number; userReacted: boolean }[]
  comments: (Comment & { profiles: Profile })[]
}

export default async function FeedPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profileData } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  const profile = profileData as Profile | null

  if (!profile) {
    redirect('/login')
  }

  // Fetch recent posts with author profiles
  const { data: rawPosts } = await supabase
    .from('posts')
    .select('*, profiles(*)')
    .order('created_at', { ascending: false })
    .limit(20)

  const posts = (rawPosts ?? []) as unknown as (Post & { profiles: Profile | Profile[] })[]

  // Collect post IDs
  const postIds = posts.map((p) => p.id)

  const reactionsMap: Record<string, { emoji: string; count: number; userReacted: boolean }[]> = {}
  const commentsMap: Record<string, Comment[]> = {}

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
    })) as (Comment & { profiles: Profile })[]

    for (const comment of comments) {
      if (!commentsMap[comment.parent_id]) {
        commentsMap[comment.parent_id] = []
      }
      commentsMap[comment.parent_id].push(comment)
    }
  }

  const postsWithDetails: PostWithDetails[] = posts.map((post) => ({
    ...post,
    profiles: Array.isArray(post.profiles) ? post.profiles[0] : post.profiles,
    reactions: reactionsMap[post.id] ?? [],
    comments: commentsMap[post.id] ?? [],
  }))

  const isAdmin = profile.role === 'admin'

  return (
    <div className="min-h-full bg-gray-50 p-3 md:p-8">
      <div className="mx-auto max-w-2xl">
        <div className="mb-4 md:mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">Feed</h1>
          <p className="mt-1 text-gray-500 text-sm md:text-base">What&apos;s happening in the society</p>
        </div>

        <div className="space-y-4">
          <PostComposer userId={user.id} userProfile={profile} isAdmin={isAdmin} />
          <FeedList
            initialPosts={postsWithDetails}
            userId={user.id}
            isAdmin={isAdmin}
          />
        </div>
      </div>
    </div>
  )
}
