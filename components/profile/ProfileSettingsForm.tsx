'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Loader2, Save, ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { Profile } from '@/lib/database.types'

interface ProfileSettingsFormProps {
  profile: Profile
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

export default function ProfileSettingsForm({ profile }: ProfileSettingsFormProps) {
  const router = useRouter()
  const [displayName, setDisplayName] = useState(profile.display_name ?? '')
  const [bio, setBio] = useState(profile.bio ?? '')
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url ?? '')
  const [isPending, startTransition] = useTransition()

  const previewAvatar = avatarUrl.trim() || null

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (displayName.trim().length > 50) {
      toast.error('Display name must be 50 characters or fewer')
      return
    }

    if (bio.trim().length > 300) {
      toast.error('Bio must be 300 characters or fewer')
      return
    }

    startTransition(async () => {
      try {
        const res = await fetch('/api/profile', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            display_name: displayName.trim() || null,
            bio: bio.trim() || null,
            avatar_url: avatarUrl.trim() || null,
          }),
        })

        if (!res.ok) {
          const body = await res.json().catch(() => ({}))
          throw new Error(body.error ?? 'Failed to update profile')
        }

        toast.success('Profile updated!')
        router.push(`/profile/${profile.username}`)
        router.refresh()
      } catch (err) {
        toast.error('Failed to update profile', {
          description: err instanceof Error ? err.message : 'Please try again.',
        })
      }
    })
  }

  return (
    <Card className="border-gray-200 bg-white shadow-sm">
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Avatar preview */}
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16 shrink-0">
              {previewAvatar && <AvatarImage src={previewAvatar} alt="Avatar preview" />}
              <AvatarFallback className="bg-gray-200 text-gray-700 text-lg font-semibold">
                {getInitials({ ...profile, display_name: displayName || profile.display_name })}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <Label htmlFor="avatar_url" className="text-gray-700 text-sm font-medium">
                Avatar URL
              </Label>
              <Input
                id="avatar_url"
                type="url"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://example.com/avatar.jpg"
                className="mt-1.5 bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 focus-visible:border-gray-400 focus-visible:ring-gray-300/30"
                disabled={isPending}
              />
            </div>
          </div>

          {/* Display name */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="display_name" className="text-gray-700 text-sm font-medium">
                Display Name
              </Label>
              <span className="text-xs text-gray-500">{displayName.length}/50</span>
            </div>
            <Input
              id="display_name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={profile.username}
              maxLength={50}
              className="bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 focus-visible:border-gray-400 focus-visible:ring-gray-300/30"
              disabled={isPending}
            />
          </div>

          {/* Username (read-only) */}
          <div className="space-y-1.5">
            <Label className="text-gray-700 text-sm font-medium">Username</Label>
            <Input
              value={`@${profile.username}`}
              readOnly
              className="bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed"
            />
            <p className="text-xs text-gray-400">Username cannot be changed.</p>
          </div>

          {/* Bio */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="bio" className="text-gray-700 text-sm font-medium">
                Bio
              </Label>
              <span className="text-xs text-gray-500">{bio.length}/300</span>
            </div>
            <Textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell the society about yourself…"
              maxLength={300}
              rows={3}
              className="resize-none bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 focus-visible:border-gray-400 focus-visible:ring-gray-300/30"
              disabled={isPending}
            />
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-2">
            <Button
              type="submit"
              disabled={isPending}
              className="bg-blue-600 hover:bg-blue-700 text-white gap-2 disabled:opacity-40"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Changes
            </Button>

            <Link
              href={`/profile/${profile.username}`}
              aria-disabled={isPending}
              className={cn(
                buttonVariants({ variant: 'ghost' }),
                'text-gray-500 hover:text-gray-800 gap-2',
                isPending && 'pointer-events-none opacity-50'
              )}
            >
              <ArrowLeft className="h-4 w-4" />
              Cancel
            </Link>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
