'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Loader2, Save, ArrowLeft, BookOpen, BookMarked, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { Tournament } from '@/lib/database.types'

interface TournamentFormProps {
  userId: string
  tournament?: Tournament
}

interface BlindLevel {
  small_blind: number
  big_blind: number
  ante: number
  duration_minutes: number
  is_break: boolean
}

interface TournamentTemplate {
  name: string
  buy_in: number
  location: string
  description: string
  blind_levels: BlindLevel[]
  savedAt: string
}

const TOURNAMENT_TEMPLATES_KEY = 'pokersoc_tournament_templates'
const PENDING_BLIND_KEY = 'pokersoc_pending_blind_template'

function loadTournamentTemplates(): TournamentTemplate[] {
  try {
    return JSON.parse(localStorage.getItem(TOURNAMENT_TEMPLATES_KEY) ?? '[]') as TournamentTemplate[]
  } catch {
    return []
  }
}

function saveTournamentTemplates(templates: TournamentTemplate[]) {
  localStorage.setItem(TOURNAMENT_TEMPLATES_KEY, JSON.stringify(templates))
}

function toLocalDatetimeValue(isoString: string): string {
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

  const [showTemplates, setShowTemplates] = useState(false)
  const [showSaveTemplate, setShowSaveTemplate] = useState(false)
  const [templates, setTemplates] = useState<TournamentTemplate[]>(() => {
    if (typeof window === 'undefined') return []
    return loadTournamentTemplates()
  })
  const [saveTemplateName, setSaveTemplateName] = useState('')

  function handleLoadTemplate(template: TournamentTemplate) {
    setTitle(template.name)
    setDescription(template.description)
    setLocation(template.location)
    setBuyIn(template.buy_in.toString())
    // Store blind levels to be auto-loaded by BlindLevelEditor after tournament creation
    if (template.blind_levels.length > 0) {
      localStorage.setItem(PENDING_BLIND_KEY, JSON.stringify(template.blind_levels))
    }
    setShowTemplates(false)
    toast.success(`Loaded template "${template.name}"`)
  }

  function handleSaveTemplate() {
    const name = saveTemplateName.trim()
    if (!name) {
      toast.error('Enter a template name')
      return
    }

    const parsedBuyIn = parseFloat(buyIn)
    const newTemplate: TournamentTemplate = {
      name,
      buy_in: isNaN(parsedBuyIn) ? 0 : parsedBuyIn,
      location: location.trim(),
      description: description.trim(),
      blind_levels: [],
      savedAt: new Date().toISOString(),
    }

    const existing = loadTournamentTemplates()
    const updated = [newTemplate, ...existing.filter((t) => t.name !== name)]
    saveTournamentTemplates(updated)
    setTemplates(updated)
    setSaveTemplateName('')
    setShowSaveTemplate(false)
    toast.success(`Template "${name}" saved`)
  }

  function handleDeleteTemplate(name: string) {
    const updated = loadTournamentTemplates().filter((t) => t.name !== name)
    saveTournamentTemplates(updated)
    setTemplates(updated)
    toast.success('Template deleted')
  }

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
    <div className="space-y-4">
      {/* Templates panel — load */}
      {showTemplates && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-blue-800">Load Tournament Template</p>
            <button onClick={() => setShowTemplates(false)} className="text-blue-600 hover:text-blue-800">
              <X className="h-4 w-4" />
            </button>
          </div>
          {templates.length === 0 ? (
            <p className="text-sm text-blue-600">No templates saved yet. Fill out the form and save as a template.</p>
          ) : (
            <div className="space-y-2">
              {templates.map((t) => (
                <div key={t.name} className="flex items-center justify-between gap-2 bg-white rounded-lg border border-blue-200 px-3 py-2">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{t.name}</p>
                    <p className="text-xs text-gray-500">
                      £{t.buy_in}{t.location && ` · ${t.location}`}
                      {t.blind_levels.length > 0 && ` · ${t.blind_levels.length} blind levels`}
                      {' · saved '}{new Date(t.savedAt).toLocaleDateString()}
                    </p>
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

      {/* Templates panel — save */}
      {showSaveTemplate && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-green-800">Save as Template</p>
            <button onClick={() => setShowSaveTemplate(false)} className="text-green-600 hover:text-green-800">
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="text-xs text-green-700">Saves buy-in, location, and description. Blind levels can be saved from the blind structure editor.</p>
          <div className="flex gap-2">
            <Input
              value={saveTemplateName}
              onChange={(e) => setSaveTemplateName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSaveTemplate()}
              placeholder="Template name (e.g. Friday Night Regular)"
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
            <div className="flex items-center gap-3 pt-2 flex-wrap">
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
                {isEditing ? 'Update Tournament' : 'Create & Set Blinds'}
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={() => { setShowTemplates((v) => !v); setShowSaveTemplate(false); setTemplates(loadTournamentTemplates()) }}
                className="border-blue-300 text-blue-700 hover:bg-blue-50 gap-2"
                disabled={isPending}
              >
                <BookOpen className="h-4 w-4" />
                Load Template
                {templates.length > 0 && (
                  <span className="ml-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold px-1.5 py-0.5">
                    {templates.length}
                  </span>
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={() => { setShowSaveTemplate((v) => !v); setShowTemplates(false) }}
                className="border-green-300 text-green-700 hover:bg-green-50 gap-2"
                disabled={isPending}
              >
                <BookMarked className="h-4 w-4" />
                Save as Template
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
    </div>
  )
}
