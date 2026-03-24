'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import type { LiveTournamentState } from '@/lib/database.types'

interface Props {
  state: LiveTournamentState
  durationMinutes: number
  compact?: boolean
  isBreak?: boolean
}

function formatTime(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds))
  const minutes = Math.floor(clamped / 60)
  const seconds = clamped % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function TournamentClock({ state, durationMinutes, compact = false, isBreak = false }: Props) {
  const [displaySeconds, setDisplaySeconds] = useState<number>(0)
  const rafRef = useRef<number | null>(null)

  const computeTimeLeft = useCallback((): number => {
    const totalSeconds = durationMinutes * 60
    if (state.is_paused) {
      return state.remaining_seconds ?? 0
    }
    const elapsed = (Date.now() - new Date(state.level_started_at).getTime()) / 1000
    return totalSeconds - elapsed
  }, [state, durationMinutes])

  useEffect(() => {
    const tick = () => {
      const timeLeft = computeTimeLeft()
      setDisplaySeconds(timeLeft <= 0 ? 0 : timeLeft)
      if (timeLeft > 0) {
        rafRef.current = requestAnimationFrame(tick)
      }
    }
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(tick)
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }
  }, [computeTimeLeft])

  const totalSeconds = durationMinutes * 60
  const fraction = totalSeconds > 0 ? displaySeconds / totalSeconds : 0
  const isTimesUp = displaySeconds <= 0

  let colorClass: string
  if (isBreak) {
    colorClass = isTimesUp ? 'text-red-500' : 'text-amber-400'
  } else if (state.is_paused) {
    colorClass = 'text-yellow-400'
  } else if (isTimesUp) {
    colorClass = 'text-red-500'
  } else if (fraction > 0.25) {
    colorClass = 'text-white'
  } else if (fraction > 0.1) {
    colorClass = 'text-yellow-400'
  } else {
    colorClass = 'text-red-400'
  }

  if (compact) {
    return (
      <div className={`font-mono font-bold text-4xl tabular-nums ${colorClass}`}>
        {isTimesUp ? 'TIME!' : formatTime(displaySeconds)}
      </div>
    )
  }

  return (
    <div className={`font-mono font-bold tabular-nums leading-none text-center text-[5rem] sm:text-8xl md:text-[10rem] lg:text-[12rem] ${colorClass}`}>
      {isTimesUp ? 'TIME!' : formatTime(displaySeconds)}
    </div>
  )
}
