'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Home,
  Trophy,
  BarChart2,
  User,
  Shield,
  LogOut,
  Spade,
  Radio,
  Settings2,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

interface NavItem {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  exact?: boolean
}

const mainNavItems: NavItem[] = [
  { href: '/feed', label: 'Feed', icon: Home },
  { href: '/tournaments', label: 'Tournaments', icon: Trophy },
  { href: '/leaderboard', label: 'Leaderboard', icon: BarChart2 },
]

const adminNavItems: NavItem[] = [
  { href: '/admin', label: 'Admin Dashboard', icon: Shield, exact: true },
]

interface SidebarProps {
  username: string
  role: string
  liveTournament?: { id: string; title: string } | null
  onClose?: () => void
}

export function Sidebar({ username, role, liveTournament, onClose }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()

  const liveHref = liveTournament ? `/tournaments/${liveTournament.id}` : null

  const isActive = (href: string, exact = false) => {
    if (exact) return pathname === href
    // Don't highlight Tournaments when on the live tournament page
    if (href === '/tournaments' && liveHref && pathname === liveHref) return false
    return pathname === href || pathname.startsWith(href + '/')
  }

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    onClose?.()
  }

  return (
    <div className="flex h-full w-64 flex-col" style={{ background: 'oklch(0.14 0.06 255)', borderRight: '1px solid oklch(0.24 0.06 255)' }}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5" style={{ borderBottom: '1px solid oklch(0.24 0.06 255)' }}>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: 'oklch(0.42 0.16 255)' }}>
          <Spade className="h-5 w-5 text-white" strokeWidth={2.5} />
        </div>
        <span className="text-xl font-bold text-white tracking-tight">PokerSoc</span>
      </div>

      {/* Main nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {/* Live tournament button — always at top when active */}
        {liveHref && liveTournament && (
          <Link
            href={liveHref}
            onClick={onClose}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150 text-white mb-1"
            style={{ background: 'oklch(0.38 0.18 25)' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'oklch(0.44 0.20 25)' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'oklch(0.38 0.18 25)' }}
          >
            <span className="relative flex h-4 w-4 shrink-0 items-center justify-center">
              <span className="absolute inline-flex h-3 w-3 animate-ping rounded-full bg-red-400 opacity-75" />
              <Radio className="relative h-4 w-4" />
            </span>
            <span className="truncate">{liveTournament.title}</span>
          </Link>
        )}

        {mainNavItems.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            onClick={onClose}
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150',
              isActive(href)
                ? 'text-white'
                : 'text-blue-200/60 hover:text-white'
            )}
            style={isActive(href) ? { background: 'oklch(0.42 0.16 255)' } : undefined}
            onMouseEnter={e => { if (!isActive(href)) (e.currentTarget as HTMLElement).style.background = 'oklch(0.22 0.07 255)' }}
            onMouseLeave={e => { if (!isActive(href)) (e.currentTarget as HTMLElement).style.background = '' }}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </Link>
        ))}

        {/* Profile link */}
        <Link
          href={`/profile/${username}`}
          onClick={onClose}
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150',
            isActive(`/profile/${username}`)
              ? 'text-white'
              : 'text-blue-200/60 hover:text-white'
          )}
          style={isActive(`/profile/${username}`) ? { background: 'oklch(0.42 0.16 255)' } : undefined}
          onMouseEnter={e => { if (!isActive(`/profile/${username}`)) (e.currentTarget as HTMLElement).style.background = 'oklch(0.22 0.07 255)' }}
          onMouseLeave={e => { if (!isActive(`/profile/${username}`)) (e.currentTarget as HTMLElement).style.background = '' }}
        >
          <User className="h-4 w-4 shrink-0" />
          My Profile
        </Link>

        {/* Admin section */}
        {role === 'admin' && (
          <>
            <div className="pt-5 pb-1.5 px-3">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-blue-300/40">
                Admin
              </p>
            </div>
            {/* Manage live tournament — only when one is active */}
            {liveHref && liveTournament && (
              <Link
                href={`/admin/tournaments/${liveTournament.id}/control`}
                onClick={onClose}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150',
                  pathname.startsWith(`/admin/tournaments/${liveTournament.id}/control`)
                    ? 'text-white'
                    : 'text-blue-200/60 hover:text-white'
                )}
                style={pathname.startsWith(`/admin/tournaments/${liveTournament.id}/control`) ? { background: 'oklch(0.42 0.16 255)' } : undefined}
                onMouseEnter={e => { if (!pathname.startsWith(`/admin/tournaments/${liveTournament.id}/control`)) (e.currentTarget as HTMLElement).style.background = 'oklch(0.22 0.07 255)' }}
                onMouseLeave={e => { if (!pathname.startsWith(`/admin/tournaments/${liveTournament.id}/control`)) (e.currentTarget as HTMLElement).style.background = '' }}
              >
                <Settings2 className="h-4 w-4 shrink-0" />
                Manage Tournament
              </Link>
            )}
            {adminNavItems.map(({ href, label, icon: Icon, exact }) => (
              <Link
                key={href}
                href={href}
                onClick={onClose}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150',
                  isActive(href, exact)
                    ? 'text-white'
                    : 'text-blue-200/60 hover:text-white'
                )}
                style={isActive(href, exact) ? { background: 'oklch(0.42 0.16 255)' } : undefined}
                onMouseEnter={e => { if (!isActive(href, exact)) (e.currentTarget as HTMLElement).style.background = 'oklch(0.22 0.07 255)' }}
                onMouseLeave={e => { if (!isActive(href, exact)) (e.currentTarget as HTMLElement).style.background = '' }}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </Link>
            ))}
          </>
        )}
      </nav>

      {/* Sign out */}
      <div className="px-3 py-4" style={{ borderTop: '1px solid oklch(0.24 0.06 255)' }}>
        <button
          onClick={handleSignOut}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-blue-200/60 hover:text-white transition-all duration-150"
          onMouseEnter={e => (e.currentTarget.style.background = 'oklch(0.22 0.07 255)')}
          onMouseLeave={e => (e.currentTarget.style.background = '')}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          Sign out
        </button>
      </div>
    </div>
  )
}
