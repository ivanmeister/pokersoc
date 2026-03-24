'use client'

import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import { Sidebar } from '@/components/layout/Sidebar'

interface MobileNavProps {
  username: string
  role: string
  liveTournament?: { id: string; title: string } | null
}

export function MobileNav({ username, role, liveTournament }: MobileNavProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      {/* Hamburger button — rendered in the mobile top bar */}
      <button
        onClick={() => setOpen(true)}
        aria-label="Open navigation"
        className="rounded-md p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Overlay backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Slide-in sidebar drawer */}
      <div
        className={`fixed inset-y-0 left-0 z-50 transform transition-transform duration-300 ease-in-out ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Close button sits inside the drawer at the top-right corner */}
        <div className="relative h-full">
          <button
            onClick={() => setOpen(false)}
            aria-label="Close navigation"
            className="absolute right-3 top-4 z-10 rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>

          <Sidebar
            username={username}
            role={role}
            liveTournament={liveTournament}
            onClose={() => setOpen(false)}
          />
        </div>
      </div>
    </>
  )
}
