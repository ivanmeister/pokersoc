import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AuthProvider } from '@/components/auth/AuthProvider'
import { Sidebar } from '@/components/layout/Sidebar'
import { MobileNav } from '@/components/layout/MobileNav'
import { Spade } from 'lucide-react'
import type { ReactNode } from 'react'

export default async function AppLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!profile) {
    redirect('/login')
  }

  const { data: liveTournamentData } = await supabase
    .from('tournaments')
    .select('id, title')
    .eq('status', 'live')
    .limit(1)
    .single()

  const liveTournament = liveTournamentData as { id: string; title: string } | null

  const username = profile.username
  const role = profile.role

  return (
    <AuthProvider initialUser={user} initialProfile={profile}>
      {/*
        Layout strategy:
        - Mobile: natural document scroll (no overflow-hidden trap) so iOS
          keyboard does not break scroll. Header is sticky so it stays visible.
        - Desktop (md+): fixed-height sidebar + overflow-y-auto content pane.
      */}
      <div className="flex min-h-[100dvh] md:h-screen md:overflow-hidden bg-gray-50">
        {/* ── Desktop sidebar (fixed, hidden on mobile) ── */}
        <aside className="hidden md:flex md:shrink-0">
          <Sidebar username={username} role={role} liveTournament={liveTournament} />
        </aside>

        {/* ── Right side: mobile top bar + main content ── */}
        <div className="flex flex-1 flex-col min-w-0 md:overflow-hidden">
          {/* Mobile top bar — sticky so it floats above scroll */}
          <header className="flex md:hidden items-center gap-3 h-14 px-4 bg-white border-b border-gray-200 shrink-0 sticky top-0 z-20">
            <MobileNav username={username} role={role} liveTournament={liveTournament} />

            <div className="flex items-center gap-2">
              <Spade className="h-6 w-6 text-blue-600" strokeWidth={2} />
              <span className="text-lg font-bold text-gray-900 tracking-tight">PokerSoc</span>
            </div>
          </header>

          {/* Main scrollable content */}
          <main className="flex-1 md:overflow-y-auto">
            {children}
          </main>
        </div>
      </div>
    </AuthProvider>
  )
}
