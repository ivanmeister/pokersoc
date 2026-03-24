'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import type { BlindStructure } from '@/lib/database.types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ChevronUp, ChevronDown, Trash2, Plus, Save, Coffee, BookMarked, BookOpen, X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  tournamentId: string
  initialBlinds: BlindStructure[]
}

interface EditableBlind {
  id?: string
  small_blind: number
  big_blind: number
  ante: number
  duration_minutes: number
  is_break: boolean
}

interface SavedTemplate {
  name: string
  levels: Omit<EditableBlind, 'id'>[]
  savedAt: string
}

const TEMPLATES_KEY = 'pokersoc_blind_templates'
const PENDING_BLIND_KEY = 'pokersoc_pending_blind_template'

function loadTemplates(): SavedTemplate[] {
  try {
    return JSON.parse(localStorage.getItem(TEMPLATES_KEY) ?? '[]') as SavedTemplate[]
  } catch {
    return []
  }
}

function saveTemplates(templates: SavedTemplate[]) {
  localStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates))
}

function defaultNextLevel(prev: EditableBlind | undefined): EditableBlind {
  if (!prev || prev.is_break) {
    return { small_blind: 25, big_blind: 50, ante: 0, duration_minutes: 20, is_break: false }
  }
  return {
    small_blind: prev.small_blind * 2,
    big_blind: prev.big_blind * 2,
    ante: prev.ante > 0 ? prev.ante * 2 : 0,
    duration_minutes: prev.duration_minutes,
    is_break: false,
  }
}

export function BlindLevelEditor({ tournamentId, initialBlinds }: Props) {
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
  // Auto-load pending blind template from tournament template creation
  useEffect(() => {
    if (blinds.length > 0) return
    try {
      const raw = localStorage.getItem(PENDING_BLIND_KEY)
      if (!raw) return
      const levels = JSON.parse(raw) as Omit<EditableBlind, 'id'>[]
      if (Array.isArray(levels) && levels.length > 0) {
        setBlinds(levels.map((l) => ({ ...l })))
        localStorage.removeItem(PENDING_BLIND_KEY)
        toast.success('Blind structure loaded from template')
      }
    } catch {
      // ignore
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [saving, setSaving] = useState(false)
  const [showTemplates, setShowTemplates] = useState(false)
  const [templates, setTemplates] = useState<SavedTemplate[]>(() => {
    if (typeof window === 'undefined') return []
    return loadTemplates()
  })
  const [saveTemplateName, setSaveTemplateName] = useState('')
  const [showSaveForm, setShowSaveForm] = useState(false)

  function handleChange(index: number, field: keyof EditableBlind, value: string | boolean) {
    setBlinds((prev) => {
      const next = [...prev]
      if (field === 'is_break') {
        next[index] = { ...next[index], is_break: value as boolean }
      } else if (field === 'id') {
        next[index] = { ...next[index], id: value as string }
      } else {
        next[index] = { ...next[index], [field]: Number(value) }
      }
      return next
    })
  }

  function addLevel() {
    setBlinds((prev) => [...prev, defaultNextLevel(prev[prev.length - 1])])
  }

  function addBreak() {
    setBlinds((prev) => [...prev, { small_blind: 0, big_blind: 0, ante: 0, duration_minutes: 15, is_break: true }])
  }

  function removeLevel(index: number) {
    setBlinds((prev) => prev.filter((_, i) => i !== index))
  }

  function moveUp(index: number) {
    if (index === 0) return
    setBlinds((prev) => {
      const next = [...prev]
      ;[next[index - 1], next[index]] = [next[index], next[index - 1]]
      return next
    })
  }

  function moveDown(index: number) {
    setBlinds((prev) => {
      if (index === prev.length - 1) return prev
      const next = [...prev]
      ;[next[index], next[index + 1]] = [next[index + 1], next[index]]
      return next
    })
  }

  async function handleSave() {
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
        toast.error(err.error ?? 'Failed to save blind structure')
        return
      }

      const data = await res.json()
      setBlinds(
        (data.blinds as BlindStructure[]).map((b) => ({
          id: b.id,
          small_blind: b.small_blind,
          big_blind: b.big_blind,
          ante: b.ante,
          duration_minutes: b.duration_minutes,
          is_break: b.is_break ?? false,
        }))
      )
      toast.success('Blind structure saved')
    } catch {
      toast.error('Network error')
    } finally {
      setSaving(false)
    }
  }

  function handleSaveTemplate() {
    const name = saveTemplateName.trim()
    if (!name) {
      toast.error('Enter a template name')
      return
    }
    if (blinds.length === 0) {
      toast.error('Add at least one level before saving a template')
      return
    }
    const newTemplate: SavedTemplate = {
      name,
      levels: blinds.map(({ small_blind, big_blind, ante, duration_minutes, is_break }) => ({
        small_blind, big_blind, ante, duration_minutes, is_break,
      })),
      savedAt: new Date().toISOString(),
    }
    const existing = loadTemplates()
    const updated = [newTemplate, ...existing.filter((t) => t.name !== name)]
    saveTemplates(updated)
    setTemplates(updated)
    setSaveTemplateName('')
    setShowSaveForm(false)
    toast.success(`Template "${name}" saved`)
  }

  function handleLoadTemplate(template: SavedTemplate) {
    setBlinds(template.levels.map((l) => ({ ...l })))
    setShowTemplates(false)
    toast.success(`Loaded template "${template.name}"`)
  }

  function handleDeleteTemplate(name: string) {
    const updated = loadTemplates().filter((t) => t.name !== name)
    saveTemplates(updated)
    setTemplates(updated)
    toast.success('Template deleted')
  }

  // Count only non-break levels for display numbering
  let levelCounter = 0

  return (
    <div className="space-y-4">
      {/* Template panels */}
      {showSaveForm && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-green-800">Save as Template</p>
            <button onClick={() => setShowSaveForm(false)} className="text-green-600 hover:text-green-800">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex gap-2">
            <Input
              value={saveTemplateName}
              onChange={(e) => setSaveTemplateName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSaveTemplate()}
              placeholder="Template name (e.g. Standard 6-Level)"
              className="bg-white border-green-300 text-gray-900"
              autoFocus
            />
            <Button
              className="bg-green-600 hover:bg-green-700 text-white shrink-0"
              onClick={handleSaveTemplate}
            >
              Save
            </Button>
          </div>
        </div>
      )}

      {showTemplates && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-blue-800">Load Template</p>
            <button onClick={() => setShowTemplates(false)} className="text-blue-600 hover:text-blue-800">
              <X className="h-4 w-4" />
            </button>
          </div>
          {templates.length === 0 ? (
            <p className="text-sm text-blue-600">No templates saved yet.</p>
          ) : (
            <div className="space-y-2">
              {templates.map((t) => (
                <div key={t.name} className="flex items-center justify-between gap-2 bg-white rounded-lg border border-blue-200 px-3 py-2">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{t.name}</p>
                    <p className="text-xs text-gray-500">{t.levels.length} levels · saved {new Date(t.savedAt).toLocaleDateString()}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      className="h-7 px-3 text-xs bg-blue-600 hover:bg-blue-700 text-white"
                      onClick={() => handleLoadTemplate(t)}
                    >
                      Load
                    </Button>
                    <button
                      onClick={() => handleDeleteTemplate(t.name)}
                      className="flex items-center justify-center h-7 w-7 rounded text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        {/* Table header */}
        <div className="grid grid-cols-[2.5rem_1fr_1fr_1fr_1fr_1fr_2rem_2rem_2rem] gap-2 px-4 py-2.5 border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-widest text-gray-500">
          <span className="text-center">#</span>
          <span>Type</span>
          <span>Small</span>
          <span>Big</span>
          <span>Ante</span>
          <span>Duration (min)</span>
          <span />
          <span />
          <span />
        </div>

        {blinds.length === 0 && (
          <div className="px-4 py-10 text-center text-gray-400 text-sm">
            No levels yet. Click &ldquo;Add Level&rdquo; to get started or load a template.
          </div>
        )}

        {blinds.map((blind, index) => {
          if (!blind.is_break) levelCounter++
          const displayNum = blind.is_break ? null : levelCounter

          return (
            <div
              key={index}
              className={cn(
                'grid grid-cols-[2.5rem_1fr_1fr_1fr_1fr_1fr_2rem_2rem_2rem] gap-2 px-4 py-2 border-b border-gray-100 items-center last:border-0',
                blind.is_break && 'bg-amber-50'
              )}
            >
              {/* Level number / break indicator */}
              <span className="text-center text-xs font-mono text-gray-400">
                {blind.is_break ? <Coffee className="h-3.5 w-3.5 mx-auto text-amber-500" /> : displayNum}
              </span>

              {/* Type badge */}
              {blind.is_break ? (
                <span className="text-xs font-semibold text-amber-700 bg-amber-100 rounded px-2 py-1 text-center">
                  BREAK
                </span>
              ) : (
                <span className="text-xs text-gray-400 pl-1">Level</span>
              )}

              {/* SB */}
              <Input
                type="number"
                min="0"
                value={blind.is_break ? '' : blind.small_blind}
                onChange={(e) => handleChange(index, 'small_blind', e.target.value)}
                disabled={blind.is_break}
                placeholder={blind.is_break ? '—' : ''}
                className="bg-white border-gray-300 text-gray-900 h-8 text-sm disabled:opacity-30 disabled:cursor-not-allowed"
              />
              {/* BB */}
              <Input
                type="number"
                min="0"
                value={blind.is_break ? '' : blind.big_blind}
                onChange={(e) => handleChange(index, 'big_blind', e.target.value)}
                disabled={blind.is_break}
                placeholder={blind.is_break ? '—' : ''}
                className="bg-white border-gray-300 text-gray-900 h-8 text-sm disabled:opacity-30 disabled:cursor-not-allowed"
              />
              {/* Ante */}
              <Input
                type="number"
                min="0"
                value={blind.is_break ? '' : blind.ante}
                onChange={(e) => handleChange(index, 'ante', e.target.value)}
                disabled={blind.is_break}
                placeholder={blind.is_break ? '—' : ''}
                className="bg-white border-gray-300 text-gray-900 h-8 text-sm disabled:opacity-30 disabled:cursor-not-allowed"
              />
              {/* Duration */}
              <Input
                type="number"
                min="1"
                value={blind.duration_minutes}
                onChange={(e) => handleChange(index, 'duration_minutes', e.target.value)}
                className="bg-white border-gray-300 text-gray-900 h-8 text-sm"
              />

              <button
                type="button"
                onClick={() => moveUp(index)}
                disabled={index === 0}
                className="flex items-center justify-center h-8 w-8 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-20 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => moveDown(index)}
                disabled={index === blinds.length - 1}
                className="flex items-center justify-center h-8 w-8 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-20 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => removeLevel(index)}
                className="flex items-center justify-center h-8 w-8 rounded text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          )
        })}
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap">
        {/* Left: add level/break + template buttons */}
        <div className="flex gap-2 flex-wrap">
          <Button
            variant="outline"
            className="border-gray-300 text-gray-700 hover:bg-gray-100 gap-2"
            onClick={addLevel}
          >
            <Plus className="h-4 w-4" />
            Add Level
          </Button>
          <Button
            variant="outline"
            className="border-amber-300 text-amber-700 hover:bg-amber-50 gap-2"
            onClick={addBreak}
          >
            <Coffee className="h-4 w-4" />
            Add Break
          </Button>
          <Button
            variant="outline"
            className="border-green-300 text-green-700 hover:bg-green-50 gap-2"
            onClick={() => { setShowSaveForm((v) => !v); setShowTemplates(false) }}
          >
            <BookMarked className="h-4 w-4" />
            Save Template
          </Button>
          <Button
            variant="outline"
            className="border-blue-300 text-blue-700 hover:bg-blue-50 gap-2"
            onClick={() => { setShowTemplates((v) => !v); setShowSaveForm(false); setTemplates(loadTemplates()) }}
          >
            <BookOpen className="h-4 w-4" />
            Load Template
            {templates.length > 0 && (
              <span className="ml-1 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold px-1.5 py-0.5">
                {templates.length}
              </span>
            )}
          </Button>
        </div>

        {/* Right: save to tournament */}
        <Button
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold gap-2"
          onClick={handleSave}
          disabled={saving || blinds.length === 0}
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving…' : 'Save Structure'}
        </Button>
      </div>
    </div>
  )
}
