'use client'

import { useState, useTransition, useEffect, useCallback } from 'react'
import { Loader2, Inbox } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import PostCard from './PostCard'
import type { Post, Profile, Comment } from '@/lib/database.types'

type CommentWithProfile = Comment & { profiles: Profile }

type PostWithDetails = Post & {
  profiles: Profile
  reactions: { emoji: string; count: number; userReacted: boolean }[]
  comments: CommentWithProfile[]
  tags?: string[]
}

type FilterType = 'all' | 'community' | 'society'

interface FeedListProps {
  initialPosts: PostWithDetails[]
  userId: string
  isAdmin: boolean
}

export default function FeedList({ initialPosts, userId, isAdmin }: FeedListProps) {
  const [posts, setPosts] = useState<PostWithDetails[]>(initialPosts)
  const [offset, setOffset] = useState(initialPosts.length)
  const [hasMore, setHasMore] = useState(initialPosts.length === 20)
  const [isPending, startTransition] = useTransition()
  const [filterType, setFilterType] = useState<FilterType>('all')
  const [filterTag, setFilterTag] = useState<string | null>(null)
  const [isFiltering, setIsFiltering] = useState(false)

  // Collect unique tags from all loaded posts
  const usedTags = [...new Set(posts.flatMap((p) => p.tags ?? []))]

  // Refetch when filter changes
  useEffect(() => {
    if (filterType === 'all' && filterTag === null) {
      setPosts(initialPosts)
      setOffset(initialPosts.length)
      setHasMore(initialPosts.length === 20)
      return
    }

    setIsFiltering(true)
    const params = new URLSearchParams({ offset: '0', limit: '20' })
    if (filterType !== 'all') params.set('post_type', filterType)
    if (filterTag) params.set('tag', filterTag)

    fetch(`/api/posts?${params}`)
      .then((r) => r.json())
      .then((data) => {
        const newPosts: PostWithDetails[] = data.posts ?? []
        setPosts(newPosts)
        setOffset(newPosts.length)
        setHasMore(newPosts.length === 20)
      })
      .catch(() => toast.error('Failed to filter posts'))
      .finally(() => setIsFiltering(false))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterType, filterTag])

  function handleDelete(postId: string) {
    setPosts((prev) => prev.filter((p) => p.id !== postId))
  }

  const buildLoadMoreUrl = useCallback(() => {
    const params = new URLSearchParams({ offset: String(offset), limit: '20' })
    if (filterType !== 'all') params.set('post_type', filterType)
    if (filterTag) params.set('tag', filterTag)
    return `/api/posts?${params}`
  }, [offset, filterType, filterTag])

  function loadMore() {
    startTransition(async () => {
      try {
        const res = await fetch(buildLoadMoreUrl())
        if (!res.ok) throw new Error('Failed to load more posts')

        const data = await res.json()
        const newPosts: PostWithDetails[] = data.posts ?? []

        setPosts((prev) => [...prev, ...newPosts])
        setOffset((prev) => prev + newPosts.length)
        setHasMore(newPosts.length === 20)
      } catch (err) {
        toast.error('Failed to load more posts', {
          description: err instanceof Error ? err.message : 'Please try again.',
        })
      }
    })
  }

  function selectTag(tag: string) {
    setFilterTag((prev) => (prev === tag ? null : tag))
  }

  return (
    <div className="space-y-4">
      {/* Filter controls */}
      <div className="space-y-2">
        {/* Post type toggle */}
        <div className="flex items-center gap-1 rounded-lg bg-gray-100 p-1 w-fit">
          {([['all', 'All'], ['community', 'Community'], ['society', 'Announcements']] as [FilterType, string][]).map(
            ([value, label]) => (
              <button
                key={value}
                onClick={() => setFilterType(value)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                  filterType === value
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {label}
              </button>
            )
          )}
        </div>

        {/* Tag chips — only show when tags exist */}
        {usedTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {usedTags.map((tag) => (
              <button
                key={tag}
                onClick={() => selectTag(tag)}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-all ${
                  filterTag === tag
                    ? 'border-blue-500 bg-blue-100 text-blue-700'
                    : 'border-gray-200 bg-white text-gray-500 hover:border-gray-300 hover:text-gray-700'
                }`}
              >
                #{tag}
              </button>
            ))}
            {filterTag && (
              <button
                onClick={() => setFilterTag(null)}
                className="rounded-full border border-gray-200 bg-white px-2.5 py-0.5 text-[11px] text-gray-400 hover:text-gray-600 transition-all"
              >
                Clear tag ✕
              </button>
            )}
          </div>
        )}
      </div>

      {/* Loading state when filter is applied */}
      {isFiltering && (
        <div className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
        </div>
      )}

      {/* Empty state */}
      {!isFiltering && posts.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 py-20 text-center gap-3">
          <Inbox className="h-10 w-10 text-gray-400" />
          <p className="text-gray-600 font-medium">No posts found.</p>
          <p className="text-gray-500 text-sm">
            {filterType !== 'all' || filterTag
              ? 'Try clearing your filters.'
              : 'Be the first to share something!'}
          </p>
        </div>
      )}

      {/* Posts */}
      {!isFiltering && posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          userId={userId}
          isAdmin={isAdmin}
          initialReactions={post.reactions}
          initialComments={post.comments}
          onDelete={handleDelete}
        />
      ))}

      {!isFiltering && hasMore && (
        <div className="flex justify-center pt-2 pb-4">
          <Button
            variant="outline"
            onClick={loadMore}
            disabled={isPending}
            className="border-gray-300 bg-white text-gray-600 hover:bg-gray-100 hover:text-gray-900 gap-2"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : null}
            Load more posts
          </Button>
        </div>
      )}
    </div>
  )
}
