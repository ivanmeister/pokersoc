'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Loader2, Save, ArrowLeft, Trophy } from 'lucide-react'
import { toast } from 'sonner'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { Profile, TournamentResult } from '@/lib/database.types'

interface Registration {
  user_id: string
  profiles: Profile
}

interface ResultEntry {
  user_id: string
  final_position: string
  prize: string
  points_earned: string
}

interface ResultsEntryFormProps {
  tournamentId: string
  registrations: Registration[]
  existingResults: TournamentResult[]
  tournamentStatus: string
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

export default function ResultsEntryForm({
  tournamentId,
  registrations,
  existingResults,
  tournamentStatus,
}: ResultsEntryFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  // Pre-fill with existing results if available
  const [entries, setEntries] = useState<ResultEntry[]>(() =>
    registrations.map((reg) => {
      const existing = existingResults.find((r) => r.user_id === reg.user_id)
      return {
        user_id: reg.user_id,
        final_position: existing?.final_position?.toString() ?? '',
        prize: existing?.prize?.toString() ?? '0',
        points_earned: existing?.points_earned?.toString() ?? '0',
      }
    })
  )

  function updateEntry(userId: string, field: keyof Omit<ResultEntry, 'user_id'>, value: string) {
    setEntries((prev) =>
      prev.map((e) => (e.user_id === userId ? { ...e, [field]: value } : e))
    )
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    // Validate that provided positions are unique and positive integers
    const positions = entries
      .map((e) => e.final_position.trim())
      .filter((p) => p !== '')
      .map(Number)

    for (const pos of positions) {
      if (!Number.isInteger(pos) || pos < 1) {
        toast.error('Positions must be positive integers')
        return
      }
    }

    const uniquePositions = new Set(positions)
    if (uniquePositions.size !== positions.length) {
      toast.error('Each position must be unique')
      return
    }

    startTransition(async () => {
      try {
        const payload = entries.map((e) => ({
          user_id: e.user_id,
          final_position: e.final_position.trim() ? parseInt(e.final_position, 10) : null,
          prize: parseFloat(e.prize) || 0,
          points_earned: parseInt(e.points_earned, 10) || 0,
        }))

        const res = await fetch('/api/admin/results', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tournamentId, results: payload }),
        })

        if (!res.ok) {
          const body = await res.json().catch(() => ({}))
          throw new Error(body.error ?? 'Failed to save results')
        }

        toast.success('Results saved! Tournament marked as completed.')
        router.push('/admin')
        router.refresh()
      } catch (err) {
        toast.error('Failed to save results', {
          description: err instanceof Error ? err.message : 'Please try again.',
        })
      }
    })
  }

  if (registrations.length === 0) {
    return (
      <Card className="border-gray-200 bg-white shadow-sm">
        <CardContent className="py-14 text-center space-y-3">
          <Trophy className="h-10 w-10 text-gray-400 mx-auto" />
          <p className="text-gray-600">No registered players found for this tournament.</p>
          <Link
            href="/admin"
            className={cn(buttonVariants({ variant: 'ghost' }), 'text-gray-500 hover:text-gray-900 gap-2')}
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Admin
          </Link>
        </CardContent>
      </Card>
    )
  }

  return (
    <form onSubmit={handleSubmit}>
      <Card className="border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                  Player
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                  Position
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                  Prize (£)
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                  Points
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {entries.map((entry, idx) => {
                const reg = registrations.find((r) => r.user_id === entry.user_id)!
                const profile = reg.profiles
                const displayName = profile.display_name ?? profile.username

                const pos = entry.final_position.trim() ? parseInt(entry.final_position, 10) : null
                const isTop3 = pos !== null && pos <= 3

                return (
                  <tr
                    key={entry.user_id}
                    className={cn(
                      'transition-colors',
                      isTop3 ? 'bg-amber-500/5' : 'bg-white'
                    )}
                  >
                    {/* Player */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar size="sm" className="shrink-0">
                          {profile.avatar_url && (
                            <AvatarImage src={profile.avatar_url} alt={displayName} />
                          )}
                          <AvatarFallback className="bg-gray-200 text-gray-600 text-xs">
                            {getInitials(profile)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{displayName}</p>
                          <p className="text-xs text-gray-500">@{profile.username}</p>
                        </div>
                      </div>
                    </td>

                    {/* Position */}
                    <td className="px-4 py-3">
                      <Input
                        type="number"
                        min="1"
                        value={entry.final_position}
                        onChange={(e) =>
                          updateEntry(entry.user_id, 'final_position', e.target.value)
                        }
                        placeholder="—"
                        className="w-20 bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 text-sm focus-visible:border-gray-400 focus-visible:ring-gray-300/30"
                        disabled={isPending}
                      />
                    </td>

                    {/* Prize */}
                    <td className="px-4 py-3">
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={entry.prize}
                        onChange={(e) => updateEntry(entry.user_id, 'prize', e.target.value)}
                        placeholder="0"
                        className="w-28 bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 text-sm focus-visible:border-gray-400 focus-visible:ring-gray-300/30"
                        disabled={isPending}
                      />
                    </td>

                    {/* Points */}
                    <td className="px-4 py-3">
                      <Input
                        type="number"
                        min="0"
                        value={entry.points_earned}
                        onChange={(e) =>
                          updateEntry(entry.user_id, 'points_earned', e.target.value)
                        }
                        placeholder="0"
                        className="w-24 bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 text-sm focus-visible:border-gray-400 focus-visible:ring-gray-300/30"
                        disabled={isPending}
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="flex items-center gap-3 mt-4">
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
          Save Results & Complete Tournament
        </Button>

        <Link
          href="/admin"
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

      <p className="mt-3 text-xs text-gray-500">
        Saving results will mark this tournament as <strong className="text-gray-700">completed</strong> and
        update the leaderboard.
      </p>
    </form>
  )
}
