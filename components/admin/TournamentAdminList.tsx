'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Edit, ClipboardList, Clapperboard, Trash2, Layers, Loader2, X, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import type { Tournament } from '@/lib/database.types'

function StatusBadge({ status }: { status: Tournament['status'] }) {
  const map: Record<Tournament['status'], string> = {
    upcoming: 'border-blue-500/50 bg-blue-500/15 text-blue-300',
    live: 'border-red-500/50 bg-red-500/15 text-red-300',
    completed: 'border-gray-300 bg-gray-100 text-gray-500',
    cancelled: 'border-gray-200 bg-gray-50 text-gray-400',
  }
  return (
    <Badge className={map[status]}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  )
}

interface Props {
  tournaments: Tournament[]
}

export default function TournamentAdminList({ tournaments: initialTournaments }: Props) {
  const router = useRouter()
  const [tournaments, setTournaments] = useState<Tournament[]>(initialTournaments)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  async function handleDelete(id: string) {
    setDeletingId(id)
    try {
      const res = await fetch('/api/admin/tournaments', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error ?? 'Failed to delete tournament')
      }

      setTournaments((prev) => prev.filter((t) => t.id !== id))
      setConfirmDeleteId(null)
      toast.success('Tournament deleted')
      router.refresh()
    } catch (err) {
      toast.error('Failed to delete tournament', {
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    } finally {
      setDeletingId(null)
    }
  }

  if (tournaments.length === 0) {
    return (
      <Card className="border-gray-200 bg-gray-50">
        <CardContent className="py-12 text-center text-gray-400">
          No tournaments yet.{' '}
          <Link href="/admin/tournaments/new" className="text-blue-600 hover:underline">
            Create one
          </Link>
          .
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-2">
      {tournaments.map((tournament) => {
        const isConfirming = confirmDeleteId === tournament.id
        const isDeleting = deletingId === tournament.id

        return (
          <Card
            key={tournament.id}
            className="border-gray-200 bg-white shadow-sm transition-colors"
          >
            <CardContent className="p-4">
              {isConfirming ? (
                /* Confirm delete inline */
                <div className="flex items-center gap-3 flex-wrap">
                  <AlertTriangle className="h-4 w-4 text-red-500 shrink-0" />
                  <p className="text-sm text-gray-700 flex-1 min-w-0">
                    Delete <span className="font-semibold">{tournament.title}</span>? This cannot be undone.
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleDelete(tournament.id)}
                      disabled={isDeleting}
                      className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium bg-red-600 hover:bg-red-700 text-white transition-colors disabled:opacity-50"
                    >
                      {isDeleting ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Trash2 className="h-3 w-3" />
                      )}
                      Delete
                    </button>
                    <button
                      onClick={() => setConfirmDeleteId(null)}
                      disabled={isDeleting}
                      className="inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium border border-gray-300 bg-white text-gray-600 hover:bg-gray-100 transition-colors"
                    >
                      <X className="h-3 w-3" />
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-gray-900 truncate">
                        {tournament.title}
                      </span>
                      <StatusBadge status={tournament.status} />
                    </div>
                    <p className="text-xs text-gray-500">
                      {format(new Date(tournament.scheduled_at), 'EEE d MMM yyyy, HH:mm')}
                      {tournament.location && ` · ${tournament.location}`}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {/* Blind structure — upcoming only */}
                    {tournament.status === 'upcoming' && (
                      <Link
                        href={`/admin/tournaments/${tournament.id}/blind-structure`}
                        title="Edit blind structure"
                        className="inline-flex items-center justify-center h-8 w-8 rounded-md text-gray-500 hover:text-purple-700 hover:bg-purple-50 transition-colors"
                      >
                        <Layers className="h-3.5 w-3.5" />
                      </Link>
                    )}

                    <Link
                      href={`/admin/tournaments/${tournament.id}/edit`}
                      title="Edit tournament"
                      className="inline-flex items-center justify-center h-8 w-8 rounded-md text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors"
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </Link>

                    {(tournament.status === 'live' || tournament.status === 'upcoming') && (
                      <Link
                        href={`/admin/tournaments/${tournament.id}/control`}
                        title="Control panel"
                        className="inline-flex items-center justify-center h-8 w-8 rounded-md text-red-500 hover:text-red-700 hover:bg-red-50 transition-colors"
                      >
                        <Clapperboard className="h-3.5 w-3.5" />
                      </Link>
                    )}

                    {(tournament.status === 'live' || tournament.status === 'completed') && (
                      <Link
                        href={`/admin/tournaments/${tournament.id}/results`}
                        title="Enter results"
                        className="inline-flex items-center justify-center h-8 w-8 rounded-md text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors"
                      >
                        <ClipboardList className="h-3.5 w-3.5" />
                      </Link>
                    )}

                    {/* Delete — not for live */}
                    {tournament.status !== 'live' && (
                      <button
                        onClick={() => setConfirmDeleteId(tournament.id)}
                        title="Delete tournament"
                        className="inline-flex items-center justify-center h-8 w-8 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
