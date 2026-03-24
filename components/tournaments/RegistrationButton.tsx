'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { UserPlus, UserMinus, Clock, Loader2 } from 'lucide-react'
import type { TournamentRegistration } from '@/lib/database.types'

interface RegistrationButtonProps {
  tournamentId: string
  userId: string
  currentRegistration: TournamentRegistration | null
  registrationCount: number
}

export default function RegistrationButton({
  tournamentId,
  userId,
  currentRegistration,
  registrationCount,
}: RegistrationButtonProps) {
  const [registration, setRegistration] = useState<TournamentRegistration | null>(
    currentRegistration
  )
  const [count, setCount] = useState(registrationCount)
  const [isPending, startTransition] = useTransition()

  const isRegistered = registration?.status === 'registered'
  const isWaitlisted = registration?.status === 'waitlisted'

  function handleRegister() {
    startTransition(async () => {
      // Optimistic update
      const optimisticReg: TournamentRegistration = {
        id: 'optimistic',
        tournament_id: tournamentId,
        user_id: userId,
        status: 'registered',
        registered_at: new Date().toISOString(),
      }
      setRegistration(optimisticReg)
      setCount((c) => c + 1)

      try {
        const res = await fetch('/api/tournaments/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tournamentId }),
        })

        if (!res.ok) {
          const body = await res.json().catch(() => ({}))
          throw new Error(body.error ?? 'Failed to register')
        }

        const data = await res.json()
        setRegistration(data.registration)
        if (data.registration.status === 'registered') {
          toast.success("You're registered!", {
            description: 'See you at the tables.',
          })
        } else {
          toast.success("You're on the waitlist", {
            description: "We'll notify you if a spot opens up.",
          })
        }
      } catch (err) {
        // Revert optimistic update
        setRegistration(currentRegistration)
        setCount(registrationCount)
        toast.error('Registration failed', {
          description: err instanceof Error ? err.message : 'Please try again.',
        })
      }
    })
  }

  function handleUnregister() {
    if (!registration) return

    const prevRegistration = registration
    const prevCount = count

    startTransition(async () => {
      // Optimistic update
      setRegistration(null)
      if (prevRegistration.status === 'registered') setCount((c) => Math.max(0, c - 1))

      try {
        const res = await fetch('/api/tournaments/register', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tournamentId }),
        })

        if (!res.ok) {
          const body = await res.json().catch(() => ({}))
          throw new Error(body.error ?? 'Failed to unregister')
        }

        toast.success('Unregistered', {
          description: 'Your registration has been cancelled.',
        })
      } catch (err) {
        // Revert
        setRegistration(prevRegistration)
        setCount(prevCount)
        toast.error('Unregistration failed', {
          description: err instanceof Error ? err.message : 'Please try again.',
        })
      }
    })
  }

  if (isRegistered) {
    return (
      <Button
        variant="outline"
        onClick={handleUnregister}
        disabled={isPending}
        className="gap-2 border-red-500/40 text-red-400 hover:bg-red-500/10 hover:text-red-300"
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <UserMinus className="h-4 w-4" />
        )}
        Unregister
      </Button>
    )
  }

  if (isWaitlisted) {
    return (
      <Button
        variant="outline"
        onClick={handleUnregister}
        disabled={isPending}
        className="gap-2 border-yellow-500/40 text-yellow-400 hover:bg-yellow-500/10 hover:text-yellow-300"
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Clock className="h-4 w-4" />
        )}
        Leave Waitlist
      </Button>
    )
  }

  return (
    <Button
      onClick={handleRegister}
      disabled={isPending}
      className="gap-2 bg-blue-600 hover:bg-blue-700 text-white"
    >
      {isPending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <UserPlus className="h-4 w-4" />
      )}
      Register
    </Button>
  )
}
