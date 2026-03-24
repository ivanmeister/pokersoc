'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Radio } from 'lucide-react'

interface Props {
  tournamentId: string
}

export function StartTournamentButton({ tournamentId }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleStart() {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/live-state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tournament_id: tournamentId }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        toast.error(err.error ?? 'Failed to start tournament')
        return
      }
      toast.success('Tournament started!')
      router.refresh()
    } catch {
      toast.error('Network error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button
      size="lg"
      className="bg-green-600 hover:bg-green-500 text-white font-bold gap-2"
      onClick={handleStart}
      disabled={loading}
    >
      <Radio className="h-5 w-5" />
      {loading ? 'Starting...' : 'Start Tournament (Go Live)'}
    </Button>
  )
}
