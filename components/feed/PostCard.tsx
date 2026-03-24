'use client'

import { useState, useTransition } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Trash2, Loader2, MessageSquare, ChevronDown, ChevronUp, Spade } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import Link from 'next/link'
import ReactionBar from '@/components/shared/ReactionBar'
import TournamentComments from '@/components/tournaments/TournamentComments'
import type { Post, Profile, Comment } from '@/lib/database.types'

type PostWithProfile = Post & { profiles: Profile }

type CommentWithProfile = Comment & { profiles: Profile }

interface PostCardProps {
  post: PostWithProfile
  userId: string
  isAdmin: boolean
  initialReactions: { emoji: string; count: number; userReacted: boolean }[]
  initialComments: CommentWithProfile[]
  onDelete?: (postId: string) => void
}

function getInitials(profile: Profile): string {
  const name = profile.display_name ?? profile.username
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export default function PostCard({
  post,
  userId,
  isAdmin,
  initialReactions,
  initialComments,
  onDelete,
}: PostCardProps) {
  const [showComments, setShowComments] = useState(false)
  const [isDeleting, startDeleteTransition] = useTransition()

  const profile = post.profiles
  const displayName = profile.display_name ?? profile.username
  const initials = getInitials(profile)
  const isAuthor = post.author_id === userId
  const canDelete = isAuthor || isAdmin
  const isSocietyPost = post.post_type === 'society'
  const tags = (post as Post & { tags?: string[] }).tags ?? []

  function handleDelete() {
    if (!canDelete) return

    startDeleteTransition(async () => {
      try {
        const res = await fetch('/api/posts', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ postId: post.id }),
        })

        if (!res.ok) {
          const body = await res.json().catch(() => ({}))
          throw new Error(body.error ?? 'Failed to delete post')
        }

        toast.success('Post deleted')
        onDelete?.(post.id)
      } catch (err) {
        toast.error('Failed to delete post', {
          description: err instanceof Error ? err.message : 'Please try again.',
        })
      }
    })
  }

  return (
    <Card
      className={cn(
        'shadow-sm transition-opacity',
        isSocietyPost ? 'border-blue-200 bg-white' : 'border-gray-200 bg-white',
        isDeleting && 'opacity-40 pointer-events-none'
      )}
    >
      {/* Society announcement stripe */}
      {isSocietyPost && (
        <div className="h-1 w-full rounded-t-xl bg-gradient-to-r from-blue-500 to-blue-400" />
      )}

      <CardContent className="p-4 space-y-4">
        {/* Header */}
        <div className="flex items-start gap-3">
          {isSocietyPost ? (
            /* PokerSoc official avatar */
            <div className="h-9 w-9 shrink-0 flex items-center justify-center rounded-full bg-blue-600 mt-0.5">
              <Spade className="h-5 w-5 text-white" strokeWidth={2.5} />
            </div>
          ) : (
            <Link href={`/profile/${profile.username}`} className="shrink-0">
              <Avatar size="default" className="hover:opacity-80 transition-opacity cursor-pointer">
                {profile.avatar_url && (
                  <AvatarImage src={profile.avatar_url} alt={displayName} />
                )}
                <AvatarFallback className="bg-gray-200 text-gray-600 text-sm">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </Link>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {isSocietyPost ? (
                <>
                  <span className="font-semibold text-sm text-gray-900">PokerSoc</span>
                  <Badge className="border-blue-300 bg-blue-100 text-blue-700 text-[10px] px-1.5 py-0.5">
                    Official
                  </Badge>
                </>
              ) : (
                <>
                  <Link
                    href={`/profile/${profile.username}`}
                    className="font-semibold text-sm text-gray-900 hover:text-blue-600 transition-colors"
                  >
                    {displayName}
                  </Link>
                  <span className="text-xs text-gray-500">@{profile.username}</span>
                </>
              )}
              <span className="text-xs text-gray-400 ml-auto">
                {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
              </span>
            </div>
          </div>

          {canDelete && (
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              title="Delete post"
              className="shrink-0 p-1.5 rounded text-gray-400 hover:text-red-400 hover:bg-red-400/10 transition-colors disabled:opacity-40 disabled:pointer-events-none"
            >
              {isDeleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* Content */}
        <p className="text-gray-800 text-sm leading-relaxed whitespace-pre-wrap break-words">
          {post.content}
        </p>

        {/* Image */}
        {post.image_url && (
          <div className="rounded-lg overflow-hidden border border-gray-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.image_url}
              alt="Post image"
              className="w-full max-h-96 object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none'
              }}
            />
          </div>
        )}

        {/* Tags */}
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 text-[11px] text-gray-500"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Reactions */}
        <ReactionBar
          parentType="post"
          parentId={post.id}
          userId={userId}
          initialReactions={initialReactions}
        />

        {/* Comment toggle */}
        <button
          onClick={() => setShowComments((v) => !v)}
          className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-700 transition-colors"
        >
          <MessageSquare className="h-3.5 w-3.5" />
          {initialComments.length > 0
            ? `${initialComments.length} comment${initialComments.length === 1 ? '' : 's'}`
            : 'Add a comment'}
          {showComments ? (
            <ChevronUp className="h-3 w-3" />
          ) : (
            <ChevronDown className="h-3 w-3" />
          )}
        </button>

        {/* Comments section */}
        {showComments && (
          <TournamentComments
            parentType="post"
            parentId={post.id}
            userId={userId}
            initialComments={initialComments}
          />
        )}
      </CardContent>
    </Card>
  )
}
