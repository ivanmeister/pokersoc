'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import type { BlindStructure } from '@/lib/database.types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ChevronUp, ChevronDown, Trash2, Plus, Save, Coffee } from 'lucide-react'
import { cn } from '@/lib/utils'

interface EditableBlind {
  id?: string
  small_blind: number
  big_blind: number
  ante: number
  duration_minutes: number
  is_break: boolean
}

interface Props {
  tournamentId: string
  initialBlinds: BlindStructure[]
  onSaved: (newBlinds: BlindStructure[]) => void
}

export function LiveBlindEditor({ tournamentId, initialBlinds, onSaved }: Props) {
  const [blinds, setBlinds] = useState<EditableBlind[]>(
    initialBlinds.map((b) => ({
      id: b.id,
      small_blind: b.small_blind,
      big_blind: b.big_blind,
      ante: b.ante,
      duration_minutes: b.duration_minutes,
      is_break: b.is_break ?? false,
    }))
  )
  const [saving, setSaving] = useState(false)

  function change(index: number, field: keyof EditableBlind, value: string | boolean) {
    setBlinds((prev) => {
      const next = [...prev]
      if (field === 'is_break') next[index] = { ...next[index], is_break: value as boolean }
      else next[index] = { ...next[index], [field]: Number(value) }
      return next
    })
  }

  function addLevel() {
    const prev = blinds[blinds.length - 1]
    setBlinds((b) => [
      ...b,
      prev && !prev.is_break
        ? { small_blind: prev.small_blind * 2, big_blind: prev.big_blind * 2, ante: prev.ante > 0 ? prev.ante * 2 : 0, duration_minutes: prev.duration_minutes, is_break: false }
        : { small_blind: 25, big_blind: 50, ante: 0, duration_minutes: 20, is_break: false },
    ])
  }

  function addBreak() {
    setBlinds((b) => [...b, { small_blind: 0, big_blind: 0, ante: 0, duration_minutes: 15, is_break: true }])
  }

  function remove(index: number) {
    setBlinds((b) => b.filter((_, i) => i !== index))
  }

  function moveUp(index: number) {
    if (index === 0) return
    setBlinds((b) => { const n = [...b]; [n[index - 1], n[index]] = [n[index], n[index - 1]]; return n })
  }

  function moveDown(index: number) {
    setBlinds((b) => {
      if (index === b.length - 1) return b
      const n = [...b]; [n[index], n[index + 1]] = [n[index + 1], n[index]]; return n
    })
  }

  async function handleSave() {
    if (blinds.length === 0) { toast.error('Add at least one level'); return }
    setSaving(true)
    try {
      const levels = blinds.map((b, i) => ({
        level_number: i + 1,
        small_blind: b.is_break ? 0 : b.small_blind,
        big_blind: b.is_break ? 0 : b.big_blind,
        ante: b.is_break ? 0 : b.ante,
        duration_minutes: b.duration_minutes,
        is_break: b.is_break,
      }))
      const res = await fetch('/api/admin/blind-structures', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tournament_id: tournamentId, levels }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        toast.error(err.error ?? 'Failed to save')
        return
      }
      const data = await res.json()
      const saved = data.blinds as BlindStructure[]
      setBlinds(saved.map((b) => ({ id: b.id, small_blind: b.small_blind, big_blind: b.big_blind, ante: b.ante, duration_minutes: b.duration_minutes, is_break: b.is_break ?? false })))
      onSaved(saved)
      toast.success('Blind structure updated')
    } catch {
      toast.error('Network error')
    } finally {
      setSaving(false)
    }
  }

  let levelCounter = 0

  return (
    <div className="space-y-3">
      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-gray-200">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="text-left px-3 py-2.5 text-[11px] font-semibold uppercase tracking-widest text-gray-400 w-10">#</th>
              <th className="text-left px-3 py-2.5 text-[11px] font-semibold uppercase tracking-widest text-gray-400 w-16">Type</th>
              <th className="text-left px-3 py-2.5 text-[11px] font-semibold uppercase tracking-widest text-gray-400">Small</th>
              <th className="text-left px-3 py-2.5 text-[11px] font-semibold uppercase tracking-widest text-gray-400">Big</th>
              <th className="text-left px-3 py-2.5 text-[11px] font-semibold uppercase tracking-widest text-gray-400">Ante</th>
              <th className="text-left px-3 py-2.5 text-[11px] font-semibold uppercase tracking-widest text-gray-400">Mins</th>
              <th className="px-2 py-2.5 w-24" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {blinds.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-gray-400 text-xs">
                  No levels yet. Add one below.
                </td>
              </tr>
            )}
            {blinds.map((blind, index) => {
              if (!blind.is_break) levelCounter++
              return (
                <tr
                  key={index}
                  className={cn(
                    'transition-colors',
                    blind.is_break
                      ? 'bg-amber-50 hover:bg-amber-100/70'
                      : 'bg-white hover:bg-gray-50'
                  )}
                >
                  {/* # */}
                  <td className="px-3 py-2.5 text-center">
                    {blind.is_break
                      ? <Coffee className="h-3.5 w-3.5 mx-auto text-amber-500" />
                      : <span className="text-xs font-mono font-semibold text-gray-500">{levelCounter}</span>
                    }
                  </td>

                  {/* Type badge */}
                  <td className="px-3 py-2.5">
                    {blind.is_break
                      ? <span className="inline-block text-[10px] font-bold text-amber-700 bg-amber-200 rounded px-2 py-0.5">BREAK</span>
                      : <span className="inline-block text-[10px] font-medium text-gray-400 bg-gray-100 rounded px-2 py-0.5">Level</span>
                    }
                  </td>

                  {/* Small blind */}
                  <td className="px-3 py-2.5">
                    <Input
                      type="number"
                      min="0"
                      value={blind.is_break ? '' : blind.small_blind}
                      onChange={(e) => change(index, 'small_blind', e.target.value)}
                      disabled={blind.is_break}
                      placeholder="—"
                      className="h-8 w-24 text-sm px-2 bg-white border-gray-300 text-gray-900 disabled:opacity-30 disabled:bg-gray-50"
                    />
                  </td>

                  {/* Big blind */}
                  <td className="px-3 py-2.5">
                    <Input
                      type="number"
                      min="0"
                      value={blind.is_break ? '' : blind.big_blind}
                      onChange={(e) => change(index, 'big_blind', e.target.value)}
                      disabled={blind.is_break}
                      placeholder="—"
                      className="h-8 w-24 text-sm px-2 bg-white border-gray-300 text-gray-900 disabled:opacity-30 disabled:bg-gray-50"
                    />
                  </td>

                  {/* Ante */}
                  <td className="px-3 py-2.5">
                    <Input
                      type="number"
                      min="0"
                      value={blind.is_break ? '' : blind.ante}
                      onChange={(e) => change(index, 'ante', e.target.value)}
                      disabled={blind.is_break}
                      placeholder="—"
                      className="h-8 w-24 text-sm px-2 bg-white border-gray-300 text-gray-900 disabled:opacity-30 disabled:bg-gray-50"
                    />
                  </td>

                  {/* Duration */}
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <Input
                        type="number"
                        min="1"
                        value={blind.duration_minutes}
                        onChange={(e) => change(index, 'duration_minutes', e.target.value)}
                        className="h-8 w-16 text-sm px-2 bg-white border-gray-300 text-gray-900"
                      />
                      <span className="text-xs text-gray-400 shrink-0">min</span>
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="px-2 py-2.5">
                    <div className="flex items-center gap-0.5">
                      <button
                        onClick={() => moveUp(index)}
                        disabled={index === 0}
                        title="Move up"
                        className="flex items-center justify-center h-7 w-7 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-20 transition-colors"
                      >
                        <ChevronUp className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => moveDown(index)}
                        disabled={index === blinds.length - 1}
                        title="Move down"
                        className="flex items-center justify-center h-7 w-7 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-20 transition-colors"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => remove(index)}
                        title="Remove"
                        className="flex items-center justify-center h-7 w-7 rounded text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Footer actions */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="border-gray-300 text-gray-700 hover:bg-gray-100 gap-1.5 h-8 text-xs" onClick={addLevel}>
            <Plus className="h-3.5 w-3.5" /> Add Level
          </Button>
          <Button variant="outline" size="sm" className="border-amber-300 text-amber-700 hover:bg-amber-50 gap-1.5 h-8 text-xs" onClick={addBreak}>
            <Coffee className="h-3.5 w-3.5" /> Add Break
          </Button>
        </div>
        <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 h-8 text-xs" onClick={handleSave} disabled={saving}>
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Saving…' : 'Save Structure'}
        </Button>
      </div>
    </div>
  )
}
