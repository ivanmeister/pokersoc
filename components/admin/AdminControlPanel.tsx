'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import type { Tournament, LiveTournamentState, BlindStructure } from '@/lib/database.types'
import { TournamentClock } from '@/components/live/TournamentClock'
import { BlindDisplay } from '@/components/live/BlindDisplay'
import { LiveBlindEditor } from '@/components/admin/LiveBlindEditor'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Plus,
  Minus,
  Clock,
  Users,
  Layers,
  Hash,
  Trophy,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'

interface Participant {
  id: string
  username: string
  display_name: string | null
  avatar_url: string | null
}

interface Props {
  tournament: Tournament
  initialState: LiveTournamentState
  blinds: BlindStructure[]
  participants: Participant[]
}

type Action = 'pause' | 'resume' | 'next_level' | 'prev_level' | 'add_time' | 'sub_time' | 'set_time' | 'add_rebuy'

const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th']

export function AdminControlPanel({ tournament, initialState, blinds: initialBlinds, participants }: Props) {
  const [state, setState] = useState<LiveTournamentState>(initialState)
  const [tournamentData, setTournamentData] = useState<Tournament>(tournament)
  const [blinds, setBlinds] = useState<BlindStructure[]>(initialBlinds)
  const [loading, setLoading] = useState<string | null>(null)
  const [rebuyingId, setRebuyingId] = useState<string | null>(null)
  const [showBlindEditor, setShowBlindEditor] = useState(false)

  // Manual stat fields
  const [manualSeconds, setManualSeconds] = useState('')
  const [playersInput, setPlayersInput] = useState(String(initialState.players_remaining))
  const [chipsInput, setChipsInput] = useState(String(initialState.total_chips))
  const [entriesInput, setEntriesInput] = useState(String(initialState.total_entries))

  // Prize pool: derived from live state (updates immediately on rebuy via state subscription)
  const [prizePoolOverride, setPrizePoolOverride] = useState('')
  const autoPrizePool = tournament.buy_in > 0 && state.total_entries > 0
    ? state.total_entries * tournament.buy_in
    : (tournamentData.prize_pool ?? null)

  // Prize places: array of per-place prize amounts
  const initialPrizePlaces = (tournament.prize_places ?? []) as number[]
  const initialPlacesPaid = tournament.places_paid ?? initialPrizePlaces.length
  const [placesPaid, setPlacesPaid] = useState(initialPlacesPaid > 0 ? initialPlacesPaid : 3)
  const [prizeAmounts, setPrizeAmounts] = useState<number[]>(() => {
    const arr = Array(initialPlacesPaid > 0 ? initialPlacesPaid : 3).fill(0)
    for (let i = 0; i < Math.min(initialPrizePlaces.length, arr.length); i++) arr[i] = initialPrizePlaces[i]
    return arr
  })

  // Sync stat inputs on realtime
  useEffect(() => {
    setPlayersInput(String(state.players_remaining))
    setChipsInput(String(state.total_chips))
    setEntriesInput(String(state.total_entries))
  }, [state.players_remaining, state.total_chips, state.total_entries])

  // Realtime subscriptions — live state + tournament (for prize pool updates)
  useEffect(() => {
    const supabase = createClient()
    const stateChannel = supabase
      .channel(`admin_live_state:${tournament.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'live_tournament_state', filter: `tournament_id=eq.${tournament.id}` },
        (payload) => { if (payload.new && typeof payload.new === 'object') setState(payload.new as LiveTournamentState) }
      )
      .subscribe()
    const tournamentChannel = supabase
      .channel(`admin_tournament:${tournament.id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'tournaments', filter: `id=eq.${tournament.id}` },
        (payload) => { if (payload.new && typeof payload.new === 'object') setTournamentData(payload.new as Tournament) }
      )
      .subscribe()
    return () => {
      supabase.removeChannel(stateChannel)
      supabase.removeChannel(tournamentChannel)
    }
  }, [tournament.id])

  function adjustPlacesPaid(count: number) {
    const n = Math.max(1, count)
    setPlacesPaid(n)
    setPrizeAmounts((prev) => {
      const next = Array(n).fill(0)
      for (let i = 0; i < Math.min(prev.length, n); i++) next[i] = prev[i]
      return next
    })
  }

  async function callAction(action: Action) {
    setLoading(action)
    try {
      const res = await fetch('/api/admin/live-state', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tournament_id: tournament.id, action }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        toast.error(err.error ?? `Action "${action}" failed`)
      }
    } catch {
      toast.error('Network error')
    } finally {
      setLoading(null)
    }
  }

  async function handleAddRebuy(participant: Participant) {
    setRebuyingId(participant.id)
    try {
      const res = await fetch('/api/admin/live-state', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tournament_id: tournament.id, action: 'add_rebuy' }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        toast.error(err.error ?? 'Failed to add rebuy')
      } else {
        toast.success(`Rebuy added for ${participant.display_name ?? participant.username}`)
      }
    } catch {
      toast.error('Network error')
    } finally {
      setRebuyingId(null)
    }
  }

  async function handleSetTime() {
    const seconds = parseInt(manualSeconds, 10)
    if (isNaN(seconds) || seconds < 0) { toast.error('Enter a valid number of seconds'); return }
    setLoading('set_time')
    try {
      const res = await fetch('/api/admin/live-state', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tournament_id: tournament.id, action: 'set_time', remaining_seconds: seconds }),
      })
      if (!res.ok) { const err = await res.json().catch(() => ({})); toast.error(err.error ?? 'Failed') }
      else { toast.success('Time updated'); setManualSeconds('') }
    } catch { toast.error('Network error') }
    finally { setLoading(null) }
  }

  async function handleStatUpdate(field: 'players_remaining' | 'total_chips' | 'total_entries', rawValue: string) {
    const value = parseInt(rawValue, 10)
    if (isNaN(value) || value < 0) { toast.error('Enter a valid number'); return }
    setLoading(field)
    try {
      const res = await fetch('/api/admin/live-state', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tournament_id: tournament.id, [field]: value }),
      })
      if (!res.ok) { const err = await res.json().catch(() => ({})); toast.error(err.error ?? 'Update failed') }
      else toast.success('Updated')
    } catch { toast.error('Network error') }
    finally { setLoading(null) }
  }

  async function handleSavePrizes() {
    if (prizeAmounts.some((a) => isNaN(a) || a < 0)) { toast.error('All prize amounts must be valid numbers'); return }
    const perPlaceSum = prizeAmounts.reduce((s, a) => s + (a || 0), 0)
    // Use manual override if set, otherwise use per-place sum (or existing auto pool)
    let finalPool = perPlaceSum
    if (prizePoolOverride !== '') {
      const overrideVal = parseFloat(prizePoolOverride)
      if (!isNaN(overrideVal) && overrideVal >= 0) finalPool = overrideVal
    }
    setLoading('prizes')
    try {
      const res = await fetch('/api/admin/tournaments', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: tournamentData.id,
          title: tournamentData.title,
          description: tournamentData.description,
          scheduled_at: tournamentData.scheduled_at,
          location: tournamentData.location,
          max_players: tournamentData.max_players,
          buy_in: tournamentData.buy_in,
          places_paid: placesPaid,
          prize_pool: finalPool > 0 ? finalPool : autoPrizePool,
          prize_places: prizeAmounts,
        }),
      })
      if (!res.ok) { const e = await res.json().catch(() => ({})); toast.error(e.error ?? 'Failed') }
      else { toast.success('Prize breakdown saved — projector updated live'); setPrizePoolOverride('') }
    } catch { toast.error('Network error') }
    finally { setLoading(null) }
  }

  async function handleOverridePrizePool() {
    const val = parseFloat(prizePoolOverride)
    if (isNaN(val) || val < 0) { toast.error('Enter a valid prize pool amount'); return }
    setLoading('prize_pool_override')
    try {
      const res = await fetch('/api/admin/tournaments', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: tournamentData.id,
          title: tournamentData.title,
          description: tournamentData.description,
          scheduled_at: tournamentData.scheduled_at,
          location: tournamentData.location,
          max_players: tournamentData.max_players,
          buy_in: tournamentData.buy_in,
          prize_pool: val,
        }),
      })
      if (!res.ok) { const e = await res.json().catch(() => ({})); toast.error(e.error ?? 'Failed') }
      else { toast.success('Prize pool updated'); setPrizePoolOverride('') }
    } catch { toast.error('Network error') }
    finally { setLoading(null) }
  }

  const currentBlind = blinds.find((b) => b.level_number === state.current_level)
  const isBreak = currentBlind?.is_break ?? false
  const isPaused = state.is_paused
  const isLoading = (key: string) => loading === key
  const rebuys = (state as Record<string, unknown>).rebuys as number ?? 0
  const totalPrize = prizeAmounts.reduce((s, a) => s + (a || 0), 0)

  return (
    <div className="space-y-6">
      {/* Live preview */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm p-6">
        <h2 className="text-sm uppercase tracking-widest text-gray-500 mb-4">Live Preview</h2>
        <div className="flex flex-col items-center gap-4 py-8 rounded-xl" style={{ background: '#0f172a' }}>
          <TournamentClock state={state} durationMinutes={currentBlind?.duration_minutes ?? 20} compact />
          <BlindDisplay blind={currentBlind} level={state.current_level} />
        </div>
        <div className="mt-3 flex items-center justify-center gap-2 flex-wrap">
          {isPaused ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 bg-amber-50 border border-amber-200 rounded-full px-3 py-1">
              <Pause className="h-3 w-3" /> PAUSED
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-full px-3 py-1">
              <Play className="h-3 w-3" /> RUNNING
            </span>
          )}
          {isBreak && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-3 py-1">
              ☕ BREAK
            </span>
          )}
          {rebuys > 0 && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-700 bg-purple-50 border border-purple-200 rounded-full px-3 py-1">
              <RefreshCw className="h-3 w-3" /> {rebuys} rebuy{rebuys !== 1 ? 's' : ''}
            </span>
          )}
        </div>
      </div>

      {/* Primary controls */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm p-6 space-y-4">
        <h2 className="text-sm uppercase tracking-widest text-gray-500">Controls</h2>
        <div>
          {isPaused ? (
            <Button size="lg" className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold text-lg h-14 gap-3" onClick={() => callAction('resume')} disabled={isLoading('resume')}>
              <Play className="h-6 w-6" />{isLoading('resume') ? 'Resuming...' : 'Resume'}
            </Button>
          ) : (
            <Button size="lg" className="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold text-lg h-14 gap-3" onClick={() => callAction('pause')} disabled={isLoading('pause')}>
              <Pause className="h-6 w-6" />{isLoading('pause') ? 'Pausing...' : 'Pause'}
            </Button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" size="lg" className="border-gray-300 text-gray-700 hover:bg-gray-100 font-semibold gap-2" onClick={() => callAction('prev_level')} disabled={isLoading('prev_level') || state.current_level <= 1}>
            <SkipBack className="h-5 w-5" /> Prev Level
          </Button>
          <Button variant="outline" size="lg" className="border-gray-300 text-gray-700 hover:bg-gray-100 font-semibold gap-2" onClick={() => callAction('next_level')} disabled={isLoading('next_level')}>
            Next Level <SkipForward className="h-5 w-5" />
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" size="lg" className="border-gray-300 text-gray-700 hover:bg-gray-100 font-semibold gap-2" onClick={() => callAction('sub_time')} disabled={isLoading('sub_time')}>
            <Minus className="h-4 w-4" /> &minus;5 min
          </Button>
          <Button variant="outline" size="lg" className="border-gray-300 text-gray-700 hover:bg-gray-100 font-semibold gap-2" onClick={() => callAction('add_time')} disabled={isLoading('add_time')}>
            <Plus className="h-4 w-4" /> +5 min
          </Button>
        </div>
        <div className="flex gap-2 items-end">
          <div className="flex-1 space-y-1.5">
            <Label className="text-gray-500 text-xs uppercase tracking-widest">Set Remaining (seconds)</Label>
            <Input type="number" min="0" placeholder="e.g. 300" value={manualSeconds} onChange={(e) => setManualSeconds(e.target.value)} className="bg-white border-gray-300 text-gray-900" />
          </div>
          <Button variant="outline" className="border-gray-300 text-gray-700 hover:bg-gray-100 gap-2 shrink-0" onClick={handleSetTime} disabled={isLoading('set_time')}>
            <Clock className="h-4 w-4" /> Set
          </Button>
        </div>
      </div>

      {/* Blind Structure Editor */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm p-6 space-y-4">
        <button
          className="w-full flex items-center justify-between"
          onClick={() => setShowBlindEditor((v) => !v)}
        >
          <h2 className="text-sm uppercase tracking-widest text-gray-500">Blind Structure</h2>
          {showBlindEditor ? <ChevronUp className="h-4 w-4 text-gray-400" /> : <ChevronDown className="h-4 w-4 text-gray-400" />}
        </button>
        {!showBlindEditor && (
          <p className="text-xs text-gray-400">
            {blinds.length} level{blinds.length !== 1 ? 's' : ''} · Currently on level {state.current_level}
            {currentBlind && !isBreak ? ` (${currentBlind.small_blind}/${currentBlind.big_blind})` : isBreak ? ' (Break)' : ''}
          </p>
        )}
        {showBlindEditor && (
          <LiveBlindEditor
            tournamentId={tournament.id}
            initialBlinds={blinds}
            onSaved={(newBlinds) => setBlinds(newBlinds)}
          />
        )}
      </div>

      {/* Live Stats */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm p-6 space-y-4">
        <h2 className="text-sm uppercase tracking-widest text-gray-500">Live Stats</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label className="text-gray-500 text-xs uppercase tracking-widest flex items-center gap-1.5"><Users className="h-3 w-3" /> Players Remaining</Label>
            <div className="flex gap-2">
              <Input type="number" min="0" value={playersInput} onChange={(e) => setPlayersInput(e.target.value)} className="bg-white border-gray-300 text-gray-900" />
              <Button variant="outline" size="sm" className="border-gray-300 text-gray-700 hover:bg-gray-100 shrink-0" onClick={() => handleStatUpdate('players_remaining', playersInput)} disabled={isLoading('players_remaining')}>Save</Button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-gray-500 text-xs uppercase tracking-widest flex items-center gap-1.5"><Layers className="h-3 w-3" /> Total Chips</Label>
            <div className="flex gap-2">
              <Input type="number" min="0" value={chipsInput} onChange={(e) => setChipsInput(e.target.value)} className="bg-white border-gray-300 text-gray-900" />
              <Button variant="outline" size="sm" className="border-gray-300 text-gray-700 hover:bg-gray-100 shrink-0" onClick={() => handleStatUpdate('total_chips', chipsInput)} disabled={isLoading('total_chips')}>Save</Button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-gray-500 text-xs uppercase tracking-widest flex items-center gap-1.5"><Hash className="h-3 w-3" /> Total Entries</Label>
            <div className="flex gap-2">
              <Input type="number" min="0" value={entriesInput} onChange={(e) => setEntriesInput(e.target.value)} className="bg-white border-gray-300 text-gray-900" />
              <Button variant="outline" size="sm" className="border-gray-300 text-gray-700 hover:bg-gray-100 shrink-0" onClick={() => handleStatUpdate('total_entries', entriesInput)} disabled={isLoading('total_entries')}>Save</Button>
            </div>
          </div>
        </div>
      </div>

      {/* Prize Breakdown */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm uppercase tracking-widest text-gray-500 flex items-center gap-2">
            <Trophy className="h-3.5 w-3.5" /> Prize Breakdown
          </h2>
        </div>

        {/* Auto-calculated prize pool display */}
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-emerald-700 font-medium uppercase tracking-widest">Current Prize Pool</p>
              <p className="text-2xl font-bold text-emerald-700 mt-0.5">
                {autoPrizePool != null && autoPrizePool > 0 ? `£${autoPrizePool.toFixed(2)}` : '£0'}
              </p>
              <p className="text-[11px] text-emerald-600 mt-0.5">
                {state.total_entries} entries × £{tournament.buy_in.toFixed(2)} buy-in · updates on each re-buy
              </p>
            </div>
          </div>
        </div>

        {/* Manual prize pool override */}
        <div className="space-y-1.5">
          <Label className="text-gray-500 text-xs uppercase tracking-widest">Override Prize Pool (if needed)</Label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">£</span>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={prizePoolOverride}
                onChange={(e) => setPrizePoolOverride(e.target.value)}
                placeholder={autoPrizePool != null ? autoPrizePool.toFixed(2) : '0.00'}
                className="pl-7 bg-white border-gray-300 text-gray-900"
              />
            </div>
            <Button
              variant="outline"
              className="border-gray-300 text-gray-700 hover:bg-gray-100 shrink-0"
              onClick={handleOverridePrizePool}
              disabled={isLoading('prize_pool_override') || prizePoolOverride === ''}
            >
              {isLoading('prize_pool_override') ? 'Saving…' : 'Override'}
            </Button>
          </div>
        </div>

        <div className="border-t border-gray-100 pt-3 space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-gray-500 text-xs uppercase tracking-widest">Places Paid</Label>
            {totalPrize > 0 && (
              <span className="text-xs font-semibold text-emerald-600">£{totalPrize.toFixed(2)} per-place sum</span>
            )}
          </div>
          <Input
            type="number"
            min="1"
            max="10"
            value={placesPaid}
            onChange={(e) => adjustPlacesPaid(parseInt(e.target.value, 10) || 1)}
            className="bg-white border-gray-300 text-gray-900 max-w-[100px]"
          />
        </div>

        <div className="space-y-2">
          {prizeAmounts.map((amount, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className={`w-8 text-sm font-semibold tabular-nums shrink-0 ${i === 0 ? 'text-yellow-600' : i === 1 ? 'text-gray-500' : i === 2 ? 'text-amber-600' : 'text-gray-400'}`}>
                {ORDINALS[i]}
              </span>
              <div className="relative flex-1 max-w-[160px]">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">£</span>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount || ''}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value) || 0
                    setPrizeAmounts((prev) => { const n = [...prev]; n[i] = v; return n })
                  }}
                  placeholder="0.00"
                  className="pl-7 bg-white border-gray-300 text-gray-900"
                />
              </div>
            </div>
          ))}
        </div>
        <Button
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-2"
          onClick={handleSavePrizes}
          disabled={isLoading('prizes')}
        >
          <Trophy className="h-4 w-4" />
          {isLoading('prizes') ? 'Saving…' : 'Save & Push to Projector'}
        </Button>
        <p className="text-xs text-gray-400 text-center">Changes appear on the projector immediately via Realtime.</p>
      </div>

      {/* Re-buys */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm uppercase tracking-widest text-gray-500 flex items-center gap-2">
            <RefreshCw className="h-3.5 w-3.5" /> Re-buys
          </h2>
          <span className="text-xs text-gray-400">{participants.length} registered · {rebuys} rebuy{rebuys !== 1 ? 's' : ''}</span>
        </div>
        {participants.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">No registered participants.</p>
        ) : (
          <div className="divide-y divide-gray-100 -mx-6 px-6">
            {participants.map((p) => {
              const displayName = p.display_name ?? p.username
              const initials = displayName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
              const isProcessing = rebuyingId === p.id
              return (
                <div key={p.id} className="flex items-center gap-3 py-2.5">
                  <Avatar size="sm" className="shrink-0">
                    {p.avatar_url && <AvatarImage src={p.avatar_url} alt={displayName} />}
                    <AvatarFallback className="bg-gray-200 text-gray-600 text-xs">{initials}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{displayName}</p>
                    <p className="text-xs text-gray-500">@{p.username}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-purple-300 text-purple-700 hover:bg-purple-50 gap-1.5 text-xs h-7 px-2.5 shrink-0"
                    onClick={() => handleAddRebuy(p)}
                    disabled={isProcessing || !!rebuyingId}
                  >
                    <RefreshCw className={`h-3 w-3 ${isProcessing ? 'animate-spin' : ''}`} />
                    Re-buy
                  </Button>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
