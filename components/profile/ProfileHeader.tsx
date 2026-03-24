'use client'

import Link from 'next/link'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Settings, Flame, Shield } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Profile, LoyaltyStreak } from '@/lib/database.types'

interface ProfileHeaderProps {
  profile: Profile
  streak: LoyaltyStreak | null
  isOwnProfile: boolean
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

export default function ProfileHeader({ profile, streak, isOwnProfile }: ProfileHeaderProps) {
  const displayName = profile.display_name ?? profile.username
  const currentStreak = streak?.current_streak ?? 0

  return (
    <Card className="border-gray-200 bg-white shadow-sm">
      <CardContent className="p-6">
        <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center">
          {/* Avatar */}
          <div className="relative">
            <Avatar className="h-20 w-20 shrink-0">
              {profile.avatar_url && (
                <AvatarImage src={profile.avatar_url} alt={displayName} />
              )}
              <AvatarFallback className="bg-gray-200 text-gray-700 text-2xl font-semibold">
                {getInitials(profile)}
              </AvatarFallback>
            </Avatar>

            {currentStreak > 0 && (
              <div
                className="absolute -bottom-1 -right-1 flex items-center gap-0.5 rounded-full border border-orange-400 bg-orange-500 px-1.5 py-0.5 text-xs font-bold text-white shadow"
                title={`${currentStreak} tournament streak`}
              >
                <Flame className="h-3 w-3" />
                {currentStreak}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{displayName}</h1>

              {profile.role === 'admin' && (
                <Badge className="border-purple-300 bg-purple-100 text-purple-700 gap-1">
                  <Shield className="h-3 w-3" />
                  Admin
                </Badge>
              )}
            </div>

            <p className="text-gray-500 text-sm">@{profile.username}</p>

            {profile.bio && (
              <p className="text-gray-600 text-sm leading-relaxed max-w-lg">{profile.bio}</p>
            )}

            {streak && streak.longest_streak > 0 && (
              <p className="text-xs text-gray-500">
                Longest streak:{' '}
                <span className="text-orange-600 font-semibold">{streak.longest_streak}</span>{' '}
                tournaments
              </p>
            )}
          </div>

          {/* Edit button */}
          {isOwnProfile && (
            <div className="shrink-0">
              <Link
                href="/profile/settings"
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'sm' }),
                  'border-gray-300 bg-white text-gray-600 hover:bg-gray-100 hover:text-gray-900 gap-2'
                )}
              >
                <Settings className="h-3.5 w-3.5" />
                Edit Profile
              </Link>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
