'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { ImageIcon, Loader2, Send, ChevronDown, ChevronUp, Spade } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import type { Profile } from '@/lib/database.types'

interface PostComposerProps {
  userId: string
  userProfile: Profile
  isAdmin: boolean
}

const SUGGESTED_TAGS = ['announcement', 'tournament', 'results', 'general', 'question', 'achievement']

function getInitials(profile: Profile): string {
  const name = profile.display_name ?? profile.username
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export default function PostComposer({ userId, userProfile, isAdmin }: PostComposerProps) {
  const router = useRouter()
  const [content, setContent] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [postType, setPostType] = useState<'community' | 'society'>('community')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [showExtras, setShowExtras] = useState(false)
  const [isPending, startTransition] = useTransition()

  const displayName = userProfile.display_name ?? userProfile.username
  const initials = getInitials(userProfile)
  const charsLeft = 500 - content.length
  const canSubmit = content.trim().length > 0 && content.length <= 500
  const isSocietyMode = postType === 'society'

  function toggleTag(tag: string) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    )
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!canSubmit || isPending) return

    startTransition(async () => {
      try {
        const res = await fetch('/api/posts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            content: content.trim(),
            image_url: imageUrl.trim() || null,
            post_type: postType,
            tags: selectedTags,
          }),
        })

        if (!res.ok) {
          const body = await res.json().catch(() => ({}))
          throw new Error(body.error ?? 'Failed to create post')
        }

        setContent('')
        setImageUrl('')
        setPostType('community')
        setSelectedTags([])
        setShowExtras(false)
        toast.success('Post published!')
        router.refresh()
      } catch (err) {
        toast.error('Failed to publish post', {
          description: err instanceof Error ? err.message : 'Please try again.',
        })
      }
    })
  }

  return (
    <Card className={cn('shadow-sm transition-colors', isSocietyMode ? 'border-blue-300 bg-blue-50/40' : 'border-gray-200 bg-white')}>
      <CardContent className="p-4">
        {/* Society posting banner */}
        {isSocietyMode && (
          <div className="flex items-center gap-2 mb-3 rounded-lg border border-blue-200 bg-blue-100 px-3 py-2">
            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 shrink-0">
              <Spade className="h-3 w-3 text-white" strokeWidth={2.5} />
            </div>
            <p className="text-xs font-semibold text-blue-800">Posting as PokerSoc — this will appear as an official society announcement</p>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="flex gap-3">
            {/* Avatar: show PokerSoc logo when posting as society */}
            {isSocietyMode ? (
              <div className="h-9 w-9 shrink-0 mt-0.5 flex items-center justify-center rounded-full bg-blue-600">
                <Spade className="h-5 w-5 text-white" strokeWidth={2.5} />
              </div>
            ) : (
              <Avatar size="default" className="shrink-0 mt-0.5">
                {userProfile.avatar_url && (
                  <AvatarImage src={userProfile.avatar_url} alt={displayName} />
                )}
                <AvatarFallback className="bg-gray-200 text-gray-600 text-sm">
                  {initials}
                </AvatarFallback>
              </Avatar>
            )}

            <div className="flex-1 min-w-0 space-y-3">
              <div className="flex items-center gap-2 mb-1">
                {isSocietyMode ? (
                  <>
                    <span className="text-sm font-medium text-blue-900">PokerSoc</span>
                    <span className="text-xs text-blue-600">Official</span>
                  </>
                ) : (
                  <>
                    <span className="text-sm font-medium text-gray-900">{displayName}</span>
                    <span className="text-xs text-gray-500">@{userProfile.username}</span>
                  </>
                )}
              </div>

              <Textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={isSocietyMode ? 'Write a society announcement…' : 'Share something with the society…'}
                className={cn(
                  'min-h-[80px] resize-none text-gray-900 placeholder:text-gray-400',
                  isSocietyMode
                    ? 'bg-white border-blue-300 focus-visible:border-blue-400 focus-visible:ring-blue-300/30'
                    : 'bg-white border-gray-300 focus-visible:border-gray-400 focus-visible:ring-gray-300/30'
                )}
                maxLength={500}
                disabled={isPending}
              />

              {content.length > 400 && (
                <p className={cn(
                  'text-xs text-right',
                  charsLeft < 50 ? 'text-red-400' : 'text-gray-500'
                )}>
                  {charsLeft} characters remaining
                </p>
              )}

              {/* Extras toggle */}
              <button
                type="button"
                onClick={() => setShowExtras((v) => !v)}
                className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 transition-colors"
              >
                {showExtras ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                {showExtras ? 'Hide options' : 'Add image / tags / post type'}
              </button>

              {showExtras && (
                <div className="space-y-3 pt-1">
                  {/* Image URL */}
                  <div className="space-y-1.5">
                    <Label className="text-xs text-gray-500 flex items-center gap-1.5">
                      <ImageIcon className="h-3 w-3" />
                      Image URL (optional)
                    </Label>
                    <Input
                      type="url"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="https://example.com/image.jpg"
                      className="bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 text-sm focus-visible:border-gray-400 focus-visible:ring-gray-300/30"
                      disabled={isPending}
                    />
                  </div>

                  {/* Tags */}
                  <div className="space-y-1.5">
                    <Label className="text-xs text-gray-500">Tags</Label>
                    <div className="flex flex-wrap gap-1.5">
                      {SUGGESTED_TAGS.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleTag(tag)}
                          className={cn(
                            'px-2.5 py-1 rounded-full text-xs border transition-all',
                            selectedTags.includes(tag)
                              ? 'border-blue-500 bg-blue-100 text-blue-700 font-medium'
                              : 'border-gray-300 bg-gray-50 text-gray-500 hover:border-gray-400 hover:text-gray-700'
                          )}
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Post Type (admin only) */}
                  {isAdmin && (
                    <div className="space-y-1.5">
                      <Label className="text-xs text-gray-500">Post Type</Label>
                      <div className="flex gap-2">
                        {(['community', 'society'] as const).map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => setPostType(type)}
                            className={cn(
                              'px-3 py-1.5 rounded-full text-xs font-medium border transition-all',
                              postType === type
                                ? type === 'society'
                                  ? 'border-blue-500 bg-blue-100 text-blue-700'
                                  : 'border-gray-500 bg-gray-200 text-gray-700'
                                : 'border-gray-300 bg-gray-100 text-gray-500 hover:border-gray-400'
                            )}
                          >
                            {type === 'society' ? '🏛 Society Post' : '💬 Community Post'}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end pt-1">
                <Button
                  type="submit"
                  disabled={!canSubmit || isPending}
                  size="sm"
                  className={cn(
                    'text-white disabled:opacity-40 gap-2',
                    isSocietyMode ? 'bg-blue-600 hover:bg-blue-700' : 'bg-blue-600 hover:bg-blue-700'
                  )}
                >
                  {isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  {isSocietyMode ? 'Announce' : 'Post'}
                </Button>
              </div>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
