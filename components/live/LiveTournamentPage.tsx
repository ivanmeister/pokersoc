'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Tournament, LiveTournamentState, BlindStructure } from '@/lib/database.types'
import { TournamentClock } from './TournamentClock'
import { BlindDisplay } from './BlindDisplay'
import { StatsBar } from './StatsBar'

interface Props {
  tournament: Tournament
  initialState: LiveTournamentState
  blinds: BlindStructure[]
}

function formatCurrency(amount: number): string {
  return `£${amount.toLocaleString('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
}

// Standard poker payout percentages per number of places paid
const PAYOUT_PERCENTAGES: Record<number, number[]> = {
  1: [100],
  2: [65, 35],
  3: [50, 30, 20],
  4: [42, 26, 18, 14],
  5: [36, 22, 17, 14, 11],
  6: [31, 19, 16, 13, 11, 10],
  7: [28, 18, 14, 12, 11, 9, 8],
  8: [26, 17, 13, 11, 10, 9, 8, 6],
  9: [24, 16, 12, 10, 9, 8, 7, 7, 7],
  10: [22, 15, 11, 10, 9, 8, 7, 7, 6, 5],
}

const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th']

function getPrizeBreakdown(prizePool: number, placesPaid: number): { place: string; amount: number }[] {
  const pcts = PAYOUT_PERCENTAGES[Math.min(placesPaid, 10)] ?? PAYOUT_PERCENTAGES[3]
  return pcts.slice(0, placesPaid).map((pct, i) => ({
    place: ORDINALS[i] ?? `${i + 1}th`,
    amount: Math.round((prizePool * pct) / 100),
  }))
}

export function LiveTournamentPage({ tournament, initialState, blinds }: Props) {
  const [state, setState] = useState<LiveTournamentState>(initialState)
  const [tournamentData, setTournamentData] = useState<Tournament>(tournament)

  useEffect(() => {
    const supabase = createClient()

    const stateChannel = supabase
      .channel(`live_tournament_state:${tournament.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'live_tournament_state', filter: `tournament_id=eq.${tournament.id}` },
        (payload) => {
          if (payload.new && typeof payload.new === 'object') {
            setState(payload.new as LiveTournamentState)
          }
        }
      )
      .subscribe()

    const tournamentChannel = supabase
      .channel(`tournaments:${tournament.id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'tournaments', filter: `id=eq.${tournament.id}` },
        (payload) => {
          if (payload.new && typeof payload.new === 'object') {
            setTournamentData(payload.new as Tournament)
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(stateChannel)
      supabase.removeChannel(tournamentChannel)
    }
  }, [tournament.id])

  const currentBlind = blinds.find((b) => b.level_number === state.current_level)
  const isBreak = currentBlind?.is_break ?? false
  const avgStack = state.players_remaining > 0
    ? Math.round(state.total_chips / state.players_remaining)
    : 0

  // Prize breakdown — use manually set prize_places array, or fall back to percentage calculation
  const prizePool = tournamentData.prize_pool ?? (tournamentData.buy_in > 0 ? tournamentData.buy_in * state.total_entries : null)
  const placesPaid = tournamentData.places_paid
  const manualPrizePlaces = tournamentData.prize_places as number[] | null
  const prizeBreakdown = (() => {
    if (manualPrizePlaces && manualPrizePlaces.length > 0) {
      return manualPrizePlaces.map((amount, i) => ({ place: ORDINALS[i] ?? `${i + 1}th`, amount }))
    }
    if (prizePool && prizePool > 0 && placesPaid && placesPaid > 0) {
      return getPrizeBreakdown(prizePool, placesPaid)
    }
    return null
  })()

  // Next break level after current
  const nextBreakLevel = blinds.find((b) => b.is_break && b.level_number > state.current_level)
  const nextBreakIn = nextBreakLevel && !isBreak
    ? nextBreakLevel.level_number - state.current_level
    : null

  const rebuys = (state as Record<string, unknown>).rebuys as number ?? 0

  // Next paid place indicator
  const nextPaidInfo = (() => {
    if (!prizeBreakdown || prizeBreakdown.length === 0 || state.players_remaining <= 0) return null
    const paid = prizeBreakdown.length
    if (state.players_remaining > paid) {
      // On the bubble — the last paid place is the target
      const last = prizeBreakdown[paid - 1]
      const toGo = state.players_remaining - paid
      return {
        label: toGo === 1 ? 'Bubble!' : `${toGo} from money`,
        sublabel: `Next paid: ${last.place} · ${formatCurrency(last.amount)}`,
        color: 'text-amber-400',
        bgColor: 'bg-amber-500/10 border-amber-500/30',
      }
    } else {
      // All remaining players are in the money
      const idx = Math.min(state.players_remaining - 1, prizeBreakdown.length - 1)
      const current = prizeBreakdown[idx]
      return {
        label: 'In the money!',
        sublabel: `Lowest paid: ${current.place} · ${formatCurrency(current.amount)}`,
        color: 'text-emerald-400',
        bgColor: 'bg-emerald-500/10 border-emerald-500/30',
      }
    }
  })()

  return (
    <div className="min-h-screen bg-[#060d1a] text-white flex flex-col overflow-hidden select-none">
      {/* Top bar */}
      <header className="flex items-center justify-between px-4 md:px-10 pt-3 pb-1 md:pt-6 md:pb-2 shrink-0">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1 text-xs font-bold uppercase tracking-widest">
            <span className="inline-block h-2 w-2 rounded-full bg-white animate-pulse" />
            LIVE
          </span>
          {isBreak && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 border border-amber-500/40 px-3 py-1 text-xs font-bold uppercase tracking-widest text-amber-400">
              ☕ BREAK
            </span>
          )}
          {state.is_paused && !isBreak && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-yellow-500/20 border border-yellow-500/40 px-3 py-1 text-xs font-bold uppercase tracking-widest text-yellow-400">
              ⏸ PAUSED
            </span>
          )}
        </div>
        <h1 className="text-base md:text-2xl font-bold text-white tracking-tight text-center flex-1 px-2 truncate">
          {tournament.title}
        </h1>
        {/* Total prize pool top-right */}
        {prizePool && prizePool > 0 ? (
          <div className="text-right shrink-0">
            <div className="text-[10px] md:text-xs uppercase tracking-widest text-slate-500 mb-0.5">Prize Pool</div>
            <div className="text-base md:text-xl font-bold text-emerald-400">{formatCurrency(prizePool)}</div>
            {placesPaid && <div className="text-[10px] md:text-xs text-slate-500">{placesPaid} place{placesPaid > 1 ? 's' : ''} paid</div>}
          </div>
        ) : (
          <div className="w-12 md:w-20" />
        )}
      </header>

      {/* Middle: prize panel left + clock center */}
      <div className="flex-1 flex min-h-0">
        {/* Prize breakdown - left panel (desktop only) */}
        {prizeBreakdown ? (
          <aside className="hidden lg:flex flex-col w-44 xl:w-52 px-5 pt-10 shrink-0">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-3">Payouts</p>
            <div className="space-y-1.5">
              {prizeBreakdown.map(({ place, amount }, i) => (
                <div
                  key={place}
                  className="flex items-center justify-between gap-2"
                >
                  <span className={`text-xs font-semibold tabular-nums ${i === 0 ? 'text-yellow-400' : i === 1 ? 'text-slate-300' : i === 2 ? 'text-amber-600' : 'text-slate-500'}`}>
                    {place}
                  </span>
                  <span className={`text-sm font-bold tabular-nums ${i === 0 ? 'text-yellow-300' : i === 1 ? 'text-slate-200' : i === 2 ? 'text-amber-500' : 'text-slate-400'}`}>
                    {formatCurrency(amount)}
                  </span>
                </div>
              ))}
            </div>
          </aside>
        ) : (
          <div className="hidden lg:block w-44 xl:w-52 shrink-0" />
        )}

        {/* Main clock area */}
        <main className="flex-1 flex flex-col items-center justify-center gap-6 px-4">
          <TournamentClock
            state={state}
            durationMinutes={currentBlind?.duration_minutes ?? 20}
            isBreak={isBreak}
          />
          <BlindDisplay blind={currentBlind} level={state.current_level} />
        </main>

        {/* Spacer to mirror left panel and keep clock centered */}
        <div className="hidden lg:block w-44 xl:w-52 shrink-0" />
      </div>

      {/* Bottom stats */}
      <footer className="shrink-0 px-3 md:px-10 pb-3 pt-2 md:pb-8 md:pt-4 space-y-2 md:space-y-3">
        {nextPaidInfo && (
          <div className={`flex items-center justify-center gap-2 md:gap-3 rounded-xl border px-3 py-2 md:px-5 md:py-2.5 flex-wrap ${nextPaidInfo.bgColor}`}>
            <span className={`text-xs md:text-sm font-bold uppercase tracking-widest ${nextPaidInfo.color}`}>
              {nextPaidInfo.label}
            </span>
            <span className="text-slate-500 hidden sm:inline">·</span>
            <span className="text-xs md:text-sm text-slate-300">{nextPaidInfo.sublabel}</span>
          </div>
        )}
        <StatsBar
          playersRemaining={state.players_remaining}
          totalEntries={state.total_entries}
          avgStack={avgStack}
          rebuys={rebuys}
          nextBreakIn={nextBreakIn}
        />
      </footer>
    </div>
  )
}
