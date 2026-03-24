'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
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
import type { Tournament } from '@/lib/database.types'

interface TournamentFormProps {
  userId: string
  tournament?: Tournament
}

function toLocalDatetimeValue(isoString: string): string {
  // Convert ISO string to local datetime-local input value
  const d = new Date(isoString)
  return format(d, "yyyy-MM-dd'T'HH:mm")
}

export default function TournamentForm({ userId, tournament }: TournamentFormProps) {
  const router = useRouter()
  const isEditing = !!tournament

  const [title, setTitle] = useState(tournament?.title ?? '')
  const [description, setDescription] = useState(tournament?.description ?? '')
  const [scheduledAt, setScheduledAt] = useState(
    tournament?.scheduled_at ? toLocalDatetimeValue(tournament.scheduled_at) : ''
  )
  const [location, setLocation] = useState(tournament?.location ?? '')
  const [buyIn, setBuyIn] = useState(tournament?.buy_in?.toString() ?? '0')
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!title.trim()) {
      toast.error('Title is required')
      return
    }

    if (!scheduledAt) {
      toast.error('Scheduled date and time is required')
      return
    }

    const parsedBuyIn = parseFloat(buyIn)
    if (isNaN(parsedBuyIn) || parsedBuyIn < 0) {
      toast.error('Buy-in must be a valid non-negative number')
      return
    }

    startTransition(async () => {
      try {
        const payload = {
          id: tournament?.id,
          title: title.trim(),
          description: description.trim() || null,
          scheduled_at: new Date(scheduledAt).toISOString(),
          location: location.trim() || null,
          buy_in: parsedBuyIn,
        }

        const res = await fetch('/api/admin/tournaments', {
          method: isEditing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })

        if (!res.ok) {
          const body = await res.json().catch(() => ({}))
          throw new Error(body.error ?? 'Failed to save tournament')
        }

        const data = await res.json()
        const tournamentId = data.tournament?.id ?? tournament?.id

        toast.success(isEditing ? 'Tournament updated!' : 'Tournament created!')
        router.push(`/admin/tournaments/${tournamentId}/blind-structure`)
        router.refresh()
      } catch (err) {
        toast.error('Failed to save tournament', {
          description: err instanceof Error ? err.message : 'Please try again.',
        })
      }
    })
  }

  return (
    <Card className="border-gray-200 bg-white shadow-sm">
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="title" className="text-gray-700 text-sm font-medium">
              Title <span className="text-red-400">*</span>
            </Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Friday Night Poker"
              maxLength={100}
              required
              className="bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 focus-visible:border-gray-400 focus-visible:ring-gray-300/30"
              disabled={isPending}
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="description" className="text-gray-700 text-sm font-medium">
              Description
            </Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Details about this tournament…"
              maxLength={1000}
              rows={3}
              className="resize-none bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 focus-visible:border-gray-400 focus-visible:ring-gray-300/30"
              disabled={isPending}
            />
          </div>

          {/* Date and Time */}
          <div className="space-y-1.5">
            <Label htmlFor="scheduled_at" className="text-gray-700 text-sm font-medium">
              Date & Time <span className="text-red-400">*</span>
            </Label>
            <Input
              id="scheduled_at"
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              required
              className="bg-white border-gray-300 text-gray-900 focus-visible:border-gray-400 focus-visible:ring-gray-300/30"
              disabled={isPending}
            />
          </div>

          {/* Location */}
          <div className="space-y-1.5">
            <Label htmlFor="location" className="text-gray-700 text-sm font-medium">
              Location
            </Label>
            <Input
              id="location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Student Union Room 4"
              maxLength={200}
              className="bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 focus-visible:border-gray-400 focus-visible:ring-gray-300/30"
              disabled={isPending}
            />
          </div>

          {/* Buy-In */}
          <div className="space-y-1.5">
            <Label htmlFor="buy_in" className="text-gray-700 text-sm font-medium">
              Buy-In (£)
            </Label>
            <Input
              id="buy_in"
              type="number"
              min="0"
              step="0.01"
              value={buyIn}
              onChange={(e) => setBuyIn(e.target.value)}
              placeholder="0"
              className="bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 focus-visible:border-gray-400 focus-visible:ring-gray-300/30"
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
              {isEditing ? 'Update Tournament' : 'Create Tournament'}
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
        </form>
      </CardContent>
    </Card>
  )
}
