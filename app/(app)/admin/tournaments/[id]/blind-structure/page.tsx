import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { BlindLevelEditor } from '@/components/admin/BlindLevelEditor'
import type { Tournament, BlindStructure } from '@/lib/database.types'

interface PageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params
  const supabase = await createClient()
  const { data: tournament } = await supabase
    .from('tournaments')
    .select('title')
    .eq('id', id)
    .single() as { data: Pick<Tournament, 'title'> | null }
  if (!tournament) return { title: 'Blind Structure | PokerSoc' }
  return { title: `Blind Structure: ${tournament.title} | PokerSoc` }
}

export default async function BlindStructurePage({ params }: PageProps) {
  const { id } = await params
  const supabase = await createClient()

  // Admin guard
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') redirect('/feed')

  const { data: tournament } = await supabase
    .from('tournaments')
    .select('id, title')
    .eq('id', id)
    .single() as { data: Pick<Tournament, 'id' | 'title'> | null }

  if (!tournament) notFound()

  const { data: blindStructures } = await supabase
    .from('blind_structures')
    .select('*')
    .eq('tournament_id', id)
    .order('level_number', { ascending: true }) as { data: BlindStructure[] | null }

  return (
    <div className="min-h-full bg-gray-50">
      <div className="mx-auto max-w-4xl px-4 py-8">
        <div className="mb-6">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 mb-3 transition-colors"
          >
            ← Back to Admin
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Blind Structure</h1>
          <p className="text-gray-500 mt-1">{tournament.title}</p>
        </div>
        <BlindLevelEditor
          tournamentId={tournament.id}
          initialBlinds={blindStructures ?? []}
        />
      </div>
    </div>
  )
}
