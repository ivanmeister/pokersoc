'use client'

import { useState, useTransition } from 'react'
import { cn } from '@/lib/utils'

interface ReactionItem {
  emoji: string
  count: number
  userReacted: boolean
}

interface ReactionBarProps {
  parentType: 'post' | 'tournament' | 'comment'
  parentId: string
  userId: string
  initialReactions: ReactionItem[]
}

const EMOJI_OPTIONS = ['❤️', '👏', '🔥', '😂', '🤯', '♠️']

export default function ReactionBar({ parentType, parentId, userId, initialReactions }: ReactionBarProps) {
  const [reactions, setReactions] = useState<ReactionItem[]>(() => {
    const map = new Map(initialReactions.map((r) => [r.emoji, r]))
    return EMOJI_OPTIONS.map((emoji) => map.get(emoji) ?? { emoji, count: 0, userReacted: false })
  })
  const [isPending, startTransition] = useTransition()

  function handleToggle(emoji: string) {
    const current = reactions.find((r) => r.emoji === emoji)
    if (!current) return
    const wasReacted = current.userReacted

    setReactions((prev) =>
      prev.map((r) =>
        r.emoji === emoji
          ? { ...r, userReacted: !wasReacted, count: wasReacted ? Math.max(0, r.count - 1) : r.count + 1 }
          : r
      )
    )

    startTransition(async () => {
      try {
        const res = await fetch('/api/reactions', {
          method: wasReacted ? 'DELETE' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ parentType, parentId, emoji }),
        })
        if (!res.ok) throw new Error()
      } catch {
        setReactions((prev) =>
          prev.map((r) =>
            r.emoji === emoji
              ? { ...r, userReacted: wasReacted, count: wasReacted ? r.count + 1 : Math.max(0, r.count - 1) }
              : r
          )
        )
      }
    })
  }

  return (
    <div className="flex flex-wrap gap-1.5" aria-label="Reactions">
      {reactions.map(({ emoji, count, userReacted }) => (
        <button
          key={emoji}
          onClick={() => handleToggle(emoji)}
          disabled={isPending}
          title={userReacted ? `Remove ${emoji}` : `React with ${emoji}`}
          className={cn(
            'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-sm transition-all select-none',
            'disabled:pointer-events-none disabled:opacity-60',
            userReacted
              ? 'border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100'
              : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50'
          )}
          aria-pressed={userReacted}
        >
          <span className="leading-none">{emoji}</span>
          {count > 0 && (
            <span className={cn('text-xs font-semibold tabular-nums', userReacted ? 'text-blue-700' : 'text-gray-500')}>
              {count}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}
