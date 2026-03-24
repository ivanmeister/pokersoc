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
  Trophy,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Timer,
  Pencil,
  X,
  Check,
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

type Action = 'pause' | 'resume' | 'next_level' | 'prev_level' | 'add_time' | 'sub_time' | 'set_time' | 'add_rebuy' | 'reset_level'
type StatField = 'players_remaining' | 'total_entries' | 'late_entries'

const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th']

const ON_TIME_STACK = 27500   // first entry, arrived by 6:30pm
const LATE_STACK = 25000      // first entry, arrived after 6:30pm
const REBUY_STACK = 25000     // always

function computeTotalChips(totalEntries: number, rebuys: number, lateEntries: number): number {
  const onTime = Math.max(0, totalEntries - rebuys - lateEntries)
  return (onTime * ON_TIME_STACK) + (lateEntries * LATE_STACK) + (rebuys * REBUY_STACK)
}

function formatChips(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`
  return value.toLocaleString()
}

export function AdminControlPanel({ tournament, initialState, blinds: initialBlinds, participants }: Props) {
  const [state, setState] = useState<LiveTournamentState>(initialState)
  const [tournamentData, setTournamentData] = useState<Tournament>(tournament)
  const [blinds, setBlinds] = useState<BlindStructure[]>(initialBlinds)
  const [loading, setLoading] = useState<string | null>(null)
  const [rebuyingId, setRebuyingId] = useState<string | null>(null)
  const [showBlindEditor, setShowBlindEditor] = useState(false)

  // Edit mode — one field at a time
  const [editField, setEditField] = useState<StatField | null>(null)
  const [editValue, setEditValue] = useState('')

  // Clock set-time
  const [manualSeconds, setManualSeconds] = useState('')

  // Prize pool
  const [prizePoolOverride, setPrizePoolOverride] = useState('')
  const autoPrizePool = tournament.buy_in > 0 && state.total_entries > 0
    ? state.total_entries * tournament.buy_in
    : (tournamentData.prize_pool ?? null)

  // Prize places
  const initialPrizePlaces = (tournament.prize_places ?? []) as number[]
  const initialPlacesPaid = tournament.places_paid ?? initialPrizePlaces.length
  const [placesPaid, setPlacesPaid] = useState(initialPlacesPaid > 0 ? initialPlacesPaid : 3)
  const [prizeAmounts, setPrizeAmounts] = useState<number[]>(() => {
    const arr = Array(initialPlacesPaid > 0 ? initialPlacesPaid : 3).fill(0)
    for (let i = 0; i < Math.min(initialPrizePlaces.length, arr.length); i++) arr[i] = initialPrizePlaces[i]
    return arr
  })

  // Realtime subscriptions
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
      } else {
        const data = await res.json()
        if (data.liveState) setState(data.liveState)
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
        const data = await res.json()
        if (data.liveState) setState(data.liveState)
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
      else {
        const data = await res.json()
        if (data.liveState) setState(data.liveState)
        toast.success('Time updated'); setManualSeconds('')
      }
    } catch { toast.error('Network error') }
    finally { setLoading(null) }
  }

  // Patch one or more stat fields, auto-computing chips when entries change
  async function patchStats(updates: Record<string, number>) {
    const loadKey = Object.keys(updates).join('_')
    setLoading(loadKey)
    try {
      const res = await fetch('/api/admin/live-state', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tournament_id: tournament.id, ...updates }),
      })
      if (!res.ok) { const err = await res.json().catch(() => ({})); toast.error(err.error ?? 'Update failed') }
      else {
        const data = await res.json()
        if (data.liveState) setState(data.liveState)
        toast.success('Updated')
      }
    } catch { toast.error('Network error') }
    finally { setLoading(null) }
  }

  function handleQuickAdjust(field: StatField, delta: number) {
    const currentVal =
      field === 'players_remaining' ? state.players_remaining
      : field === 'total_entries' ? state.total_entries
      : lateEntries
    const newVal = Math.max(0, currentVal + delta)
    if (newVal === currentVal) return

    const updates: Record<string, number> = { [field]: newVal }
    if (field === 'total_entries') {
      updates.total_chips = computeTotalChips(newVal, rebuys, lateEntries)
    } else if (field === 'late_entries') {
      updates.total_chips = computeTotalChips(state.total_entries, rebuys, newVal)
    }
    patchStats(updates)
  }

  async function handleSaveEdit() {
    if (!editField) return
    const value = parseInt(editValue, 10)
    if (isNaN(value) || value < 0) { toast.error('Enter a valid number'); return }
    const updates: Record<string, number> = { [editField]: value }
    if (editField === 'total_entries') {
      updates.total_chips = computeTotalChips(value, rebuys, lateEntries)
    } else if (editField === 'late_entries') {
      updates.total_chips = computeTotalChips(state.total_entries, rebuys, value)
    }
    await patchStats(updates)
    setEditField(null)
  }

  async function handleSavePrizes() {
    if (prizeAmounts.some((a) => isNaN(a) || a < 0)) { toast.error('All prize amounts must be valid numbers'); return }
    const perPlaceSum = prizeAmounts.reduce((s, a) => s + (a || 0), 0)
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
  const isLoading = (key: string) => loading === key || loading?.includes(key)
  const rebuys = state.rebuys ?? 0
  const lateEntries = state.late_entries ?? 0
  const onTimeEntries = Math.max(0, state.total_entries - rebuys - lateEntries)
  const totalChips = computeTotalChips(state.total_entries, rebuys, lateEntries)
  const avgStack = state.players_remaining > 0 ? Math.round(totalChips / state.players_remaining) : 0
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
        <div className="grid grid-cols-3 gap-3">
          <Button variant="outline" size="lg" className="border-gray-300 text-gray-700 hover:bg-gray-100 font-semibold gap-2" onClick={() => callAction('sub_time')} disabled={isLoading('sub_time')}>
            <Minus className="h-4 w-4" /> &minus;5 min
          </Button>
          <Button variant="outline" size="lg" className="border-gray-300 text-gray-700 hover:bg-gray-100 font-semibold gap-2" onClick={() => callAction('add_time')} disabled={isLoading('add_time')}>
            <Plus className="h-4 w-4" /> +5 min
          </Button>
          <Button variant="outline" size="lg" className="border-orange-300 text-orange-700 hover:bg-orange-50 font-semibold gap-2" onClick={() => callAction('reset_level')} disabled={isLoading('reset_level')} title="Reset clock to full level duration">
            <RotateCcw className="h-4 w-4" /> Reset
          </Button>
        </div>
        <div className="flex gap-2 items-end">
          <div className="flex-1 space-y-1.5">
            <Label className="text-gray-500 text-xs uppercase tracking-widest flex items-center gap-1.5">
              <Timer className="h-3 w-3" /> Set Remaining (seconds)
            </Label>
            <Input type="number" min="0" placeholder="e.g. 300" value={manualSeconds} onChange={(e) => setManualSeconds(e.target.value)} className="bg-white border-gray-300 text-gray-900" />
          </div>
          <Button variant="outline" className="border-gray-300 text-gray-700 hover:bg-gray-100 gap-2 shrink-0" onClick={handleSetTime} disabled={isLoading('set_time')}>
            <Clock className="h-4 w-4" /> Set
          </Button>
        </div>
      </div>

      {/* Blind Structure Editor */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm p-6 space-y-4">
        <button className="w-full flex items-center justify-between" onClick={() => setShowBlindEditor((v) => !v)}>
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
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm p-6 space-y-5">
        <h2 className="text-sm uppercase tracking-widest text-gray-500">Live Stats</h2>

        {/* Stat tiles — read-only by default with +/- and edit button */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Players Remaining */}
          <StatTile
            label="Players Remaining"
            value={state.players_remaining}
            isEditing={editField === 'players_remaining'}
            editValue={editValue}
            onEditValue={setEditValue}
            onStartEdit={() => { setEditField('players_remaining'); setEditValue(String(state.players_remaining)) }}
            onCancelEdit={() => setEditField(null)}
            onSaveEdit={handleSaveEdit}
            onDecrement={() => handleQuickAdjust('players_remaining', -1)}
            onIncrement={() => handleQuickAdjust('players_remaining', +1)}
            loading={!!loading}
          />

          {/* Total Entries */}
          <StatTile
            label="Total Entries"
            sublabel="incl. re-buys"
            value={state.total_entries}
            isEditing={editField === 'total_entries'}
            editValue={editValue}
            onEditValue={setEditValue}
            onStartEdit={() => { setEditField('total_entries'); setEditValue(String(state.total_entries)) }}
            onCancelEdit={() => setEditField(null)}
            onSaveEdit={handleSaveEdit}
            onDecrement={() => handleQuickAdjust('total_entries', -1)}
            onIncrement={() => handleQuickAdjust('total_entries', +1)}
            incrementLabel="Add walk-in"
            decrementLabel="Remove entry"
            loading={!!loading}
          />

          {/* Total Chips — read-only calculated */}
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 flex flex-col gap-1">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400">Total Chips</p>
            <p className="text-3xl font-bold text-gray-900 tabular-nums font-mono leading-none">
              {formatChips(totalChips)}
            </p>
            <p className="text-[10px] text-gray-400 mt-1 leading-tight">
              {onTimeEntries} on-time × {formatChips(ON_TIME_STACK)}<br />
              {lateEntries} late × {formatChips(LATE_STACK)}<br />
              {rebuys} rebuy{rebuys !== 1 ? 's' : ''} × {formatChips(REBUY_STACK)}
            </p>
          </div>
        </div>

        {/* Late Entries + Average Stack */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Late Entries */}
          <StatTile
            label="Late Entries"
            sublabel="arrived after 6:30pm · 25K start"
            value={lateEntries}
            isEditing={editField === 'late_entries'}
            editValue={editValue}
            onEditValue={setEditValue}
            onStartEdit={() => { setEditField('late_entries'); setEditValue(String(lateEntries)) }}
            onCancelEdit={() => setEditField(null)}
            onSaveEdit={handleSaveEdit}
            onDecrement={() => handleQuickAdjust('late_entries', -1)}
            onIncrement={() => handleQuickAdjust('late_entries', +1)}
            loading={!!loading}
          />

          {/* Average Stack — read-only calculated */}
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 flex flex-col gap-1">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-blue-500">Average Stack</p>
            <p className="text-3xl font-bold text-blue-700 tabular-nums font-mono leading-none">
              {avgStack > 0 ? formatChips(avgStack) : '—'}
            </p>
            <p className="text-[10px] text-blue-500 mt-1">
              {formatChips(totalChips)} ÷ {state.players_remaining} players
            </p>
          </div>
        </div>
      </div>

      {/* Prize Breakdown */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm p-6 space-y-4">
        <h2 className="text-sm uppercase tracking-widest text-gray-500 flex items-center gap-2">
          <Trophy className="h-3.5 w-3.5" /> Prize Breakdown
        </h2>

        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3">
          <p className="text-xs text-emerald-700 font-medium uppercase tracking-widest">Current Prize Pool</p>
          <p className="text-2xl font-bold text-emerald-700 mt-0.5">
            {autoPrizePool != null && autoPrizePool > 0 ? `£${autoPrizePool.toFixed(2)}` : '£0'}
          </p>
          <p className="text-[11px] text-emerald-600 mt-0.5">
            {state.total_entries} entries × £{tournament.buy_in.toFixed(2)} buy-in · updates on each re-buy
          </p>
        </div>

        <div className="space-y-1.5">
          <Label className="text-gray-500 text-xs uppercase tracking-widest">Override Prize Pool (if needed)</Label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">£</span>
              <Input type="number" min="0" step="0.01" value={prizePoolOverride} onChange={(e) => setPrizePoolOverride(e.target.value)} placeholder={autoPrizePool != null ? autoPrizePool.toFixed(2) : '0.00'} className="pl-7 bg-white border-gray-300 text-gray-900" />
            </div>
            <Button variant="outline" className="border-gray-300 text-gray-700 hover:bg-gray-100 shrink-0" onClick={handleOverridePrizePool} disabled={isLoading('prize_pool_override') || prizePoolOverride === ''}>
              {isLoading('prize_pool_override') ? 'Saving…' : 'Override'}
            </Button>
          </div>
        </div>

        <div className="border-t border-gray-100 pt-3 space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-gray-500 text-xs uppercase tracking-widest">Places Paid</Label>
            {totalPrize > 0 && <span className="text-xs font-semibold text-emerald-600">£{totalPrize.toFixed(2)} per-place sum</span>}
          </div>
          <Input type="number" min="1" max="10" value={placesPaid} onChange={(e) => adjustPlacesPaid(parseInt(e.target.value, 10) || 1)} className="bg-white border-gray-300 text-gray-900 max-w-[100px]" />
        </div>

        <div className="space-y-2">
          {prizeAmounts.map((amount, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className={`w-8 text-sm font-semibold tabular-nums shrink-0 ${i === 0 ? 'text-yellow-600' : i === 1 ? 'text-gray-500' : i === 2 ? 'text-amber-600' : 'text-gray-400'}`}>
                {ORDINALS[i]}
              </span>
              <div className="relative flex-1 max-w-[160px]">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">£</span>
                <Input type="number" min="0" step="0.01" value={amount || ''} onChange={(e) => { const v = parseFloat(e.target.value) || 0; setPrizeAmounts((prev) => { const n = [...prev]; n[i] = v; return n }) }} placeholder="0.00" className="pl-7 bg-white border-gray-300 text-gray-900" />
              </div>
            </div>
          ))}
        </div>
        <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-2" onClick={handleSavePrizes} disabled={isLoading('prizes')}>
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
                  <Button size="sm" variant="outline" className="border-purple-300 text-purple-700 hover:bg-purple-50 gap-1.5 text-xs h-7 px-2.5 shrink-0" onClick={() => handleAddRebuy(p)} disabled={isProcessing || !!rebuyingId}>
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

// ─── Stat tile sub-component ───────────────────────────────────────────────

interface StatTileProps {
  label: string
  sublabel?: string
  value: number
  isEditing: boolean
  editValue: string
  onEditValue: (v: string) => void
  onStartEdit: () => void
  onCancelEdit: () => void
  onSaveEdit: () => void
  onDecrement: () => void
  onIncrement: () => void
  incrementLabel?: string
  decrementLabel?: string
  loading: boolean
}

function StatTile({
  label, sublabel, value,
  isEditing, editValue, onEditValue,
  onStartEdit, onCancelEdit, onSaveEdit,
  onDecrement, onIncrement,
  loading,
}: StatTileProps) {
  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400">{label}</p>
          {sublabel && <p className="text-[10px] text-gray-400">{sublabel}</p>}
        </div>
        {!isEditing && (
          <button
            onClick={onStartEdit}
            className="flex items-center justify-center h-6 w-6 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-200 transition-colors shrink-0"
            title={`Edit ${label}`}
          >
            <Pencil className="h-3 w-3" />
          </button>
        )}
      </div>

      {isEditing ? (
        <div className="flex items-center gap-1.5 mt-1">
          <Input
            type="number"
            min="0"
            value={editValue}
            onChange={(e) => onEditValue(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') onSaveEdit(); if (e.key === 'Escape') onCancelEdit() }}
            className="bg-white border-gray-300 text-gray-900 h-8 text-sm"
            autoFocus
          />
          <button
            onClick={onSaveEdit}
            className="flex items-center justify-center h-8 w-8 rounded bg-blue-600 hover:bg-blue-700 text-white transition-colors shrink-0"
          >
            <Check className="h-4 w-4" />
          </button>
          <button
            onClick={onCancelEdit}
            className="flex items-center justify-center h-8 w-8 rounded border border-gray-300 text-gray-500 hover:bg-gray-100 transition-colors shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <span className="text-3xl font-bold text-gray-900 tabular-nums font-mono leading-none">
            {value.toLocaleString()}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={onDecrement}
              disabled={loading || value <= 0}
              className="flex items-center justify-center h-8 w-8 rounded-lg border border-gray-300 bg-white text-gray-600 hover:bg-red-50 hover:border-red-300 hover:text-red-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              title="Decrease"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              onClick={onIncrement}
              disabled={loading}
              className="flex items-center justify-center h-8 w-8 rounded-lg border border-gray-300 bg-white text-gray-600 hover:bg-green-50 hover:border-green-300 hover:text-green-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              title="Increase"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
