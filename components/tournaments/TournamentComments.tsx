'use client'

import { useState, useTransition, useRef } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { MessageSquare, Trash2, Loader2, Send } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import type { Comment, Profile } from '@/lib/database.types'

type CommentWithProfile = Comment & { profiles: Profile }

interface TournamentCommentsProps {
  parentType: 'post' | 'tournament'
  parentId: string
  userId: string
  initialComments: CommentWithProfile[]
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

export default function TournamentComments({
  parentType,
  parentId,
  userId,
  initialComments,
}: TournamentCommentsProps) {
  const [comments, setComments] = useState<CommentWithProfile[]>(initialComments)
  const [inputValue, setInputValue] = useState('')
  const [isPending, startTransition] = useTransition()
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set())
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const canSubmit = inputValue.trim().length > 0 && inputValue.trim().length <= 2000

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!canSubmit || isPending) return

    const content = inputValue.trim()
    setInputValue('')

    startTransition(async () => {
      try {
        const res = await fetch('/api/comments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ parentType, parentId, content }),
        })

        if (!res.ok) {
          const body = await res.json().catch(() => ({}))
          throw new Error(body.error ?? 'Failed to post comment')
        }

        const data = await res.json()
        const newComment = data.comment as CommentWithProfile

        // Flatten profiles if nested array
        if (Array.isArray(newComment.profiles)) {
          newComment.profiles = newComment.profiles[0]
        }

        setComments((prev) => [...prev, newComment])
      } catch (err) {
        setInputValue(content)
        toast.error('Failed to post comment', {
          description: err instanceof Error ? err.message : 'Please try again.',
        })
      }
    })
  }

  function handleDelete(commentId: string) {
    setDeletingIds((prev) => new Set(prev).add(commentId))

    startTransition(async () => {
      try {
        const res = await fetch('/api/comments', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ commentId }),
        })

        if (!res.ok) {
          const body = await res.json().catch(() => ({}))
          throw new Error(body.error ?? 'Failed to delete comment')
        }

        setComments((prev) => prev.filter((c) => c.id !== commentId))
        toast.success('Comment deleted')
      } catch (err) {
        toast.error('Failed to delete comment', {
          description: err instanceof Error ? err.message : 'Please try again.',
        })
      } finally {
        setDeletingIds((prev) => {
          const next = new Set(prev)
          next.delete(commentId)
          return next
        })
      }
    })
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      if (canSubmit && !isPending) {
        handleSubmit(e as unknown as React.FormEvent)
      }
    }
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
      {/* Comment list */}
      <div className="divide-y divide-gray-100">
        {comments.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-10 text-gray-500 text-sm">
            <MessageSquare className="h-8 w-8 opacity-30" />
            <p>No comments yet. Be the first!</p>
          </div>
        ) : (
          comments.map((comment) => {
            const profile = comment.profiles
            const displayName = profile.display_name ?? profile.username
            const initials = getInitials(profile)
            const isOwn = comment.author_id === userId
            const isDeleting = deletingIds.has(comment.id)

            return (
              <div
                key={comment.id}
                className={cn(
                  'flex gap-3 px-4 py-4 transition-opacity',
                  isDeleting && 'opacity-40 pointer-events-none'
                )}
              >
                <Avatar size="sm" className="mt-0.5 shrink-0">
                  {profile.avatar_url && (
                    <AvatarImage src={profile.avatar_url} alt={displayName} />
                  )}
                  <AvatarFallback className="bg-gray-200 text-gray-600 text-xs">
                    {initials}
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="font-medium text-sm text-gray-900">{displayName}</span>
                    <span className="text-xs text-gray-500">@{profile.username}</span>
                    <span className="text-xs text-gray-400">
                      {formatDistanceToNow(new Date(comment.created_at), {
                        addSuffix: true,
                      })}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-gray-600 whitespace-pre-wrap break-words leading-relaxed">
                    {comment.content}
                  </p>
                </div>

                {isOwn && (
                  <button
                    onClick={() => handleDelete(comment.id)}
                    disabled={isDeleting || isPending}
                    title="Delete comment"
                    className="shrink-0 p-1 rounded text-gray-400 hover:text-red-400 hover:bg-red-400/10 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                  >
                    {isDeleting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* Input form */}
      <form
        onSubmit={handleSubmit}
        className="flex gap-3 border-t border-gray-200 px-4 py-4"
      >
        <Textarea
          ref={textareaRef}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Write a comment… (Ctrl+Enter to submit)"
          className="min-h-[64px] resize-none bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 focus-visible:border-gray-400 focus-visible:ring-gray-300/30"
          maxLength={2000}
          disabled={isPending}
        />

        <Button
          type="submit"
          disabled={!canSubmit || isPending}
          size="icon"
          className="shrink-0 self-end bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-40"
          title="Post comment"
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>
      </form>

      {inputValue.length > 1800 && (
        <p className="px-4 pb-3 text-xs text-right text-gray-500">
          {inputValue.length} / 2000
        </p>
      )}
    </div>
  )
}
