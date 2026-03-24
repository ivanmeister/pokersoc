'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Search, Shield, ShieldOff, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import type { Profile } from '@/lib/database.types'

interface MemberTableProps {
  members: Profile[]
  currentUserId: string
}

function getInitials(profile: Profile): string {
  const name = profile.display_name ?? profile.username
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export default function MemberTable({ members: initialMembers, currentUserId }: MemberTableProps) {
  const [members, setMembers] = useState<Profile[]>(initialMembers)
  const [search, setSearch] = useState('')
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  const filtered = members.filter((m) => {
    const q = search.toLowerCase().trim()
    if (!q) return true
    const name = (m.display_name ?? m.username).toLowerCase()
    return name.includes(q) || m.username.toLowerCase().includes(q)
  })

  function handleToggleRole(member: Profile) {
    if (member.id === currentUserId) return
    if (pendingId) return

    const newRole = member.role === 'admin' ? 'member' : 'admin'

    setPendingId(member.id)
    startTransition(async () => {
      try {
        const res = await fetch('/api/admin/members', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ targetUserId: member.id, role: newRole }),
        })

        if (!res.ok) {
          const body = await res.json().catch(() => ({}))
          throw new Error(body.error ?? 'Failed to update role')
        }

        setMembers((prev) =>
          prev.map((m) => (m.id === member.id ? { ...m, role: newRole } : m))
        )

        toast.success(
          newRole === 'admin'
            ? `${member.display_name ?? member.username} promoted to Admin`
            : `${member.display_name ?? member.username} demoted to Member`
        )
      } catch (err) {
        toast.error('Failed to update role', {
          description: err instanceof Error ? err.message : 'Please try again.',
        })
      } finally {
        setPendingId(null)
      }
    })
  }

  return (
    <div className="space-y-4">
      {/* Search — full width on mobile */}
      <div className="relative w-full sm:max-w-xs">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search members…"
          className="pl-9 bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 focus-visible:border-gray-400 focus-visible:ring-gray-300/30"
        />
      </div>

      <Card className="border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                  Member
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide hidden sm:table-cell">
                  Username
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                  Role
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-12 text-center text-gray-500 text-sm">
                    No members found.
                  </td>
                </tr>
              ) : (
                filtered.map((member) => {
                  const displayName = member.display_name ?? member.username
                  const isCurrentUser = member.id === currentUserId
                  const isLoading = pendingId === member.id

                  return (
                    <tr
                      key={member.id}
                      className={cn(
                        'bg-white transition-colors',
                        isLoading ? 'opacity-60' : 'hover:bg-gray-50'
                      )}
                    >
                      {/* Member */}
                      <td className="px-4 py-3">
                        <Link
                          href={`/profile/${member.username}`}
                          className="flex items-center gap-2.5 group"
                        >
                          <Avatar size="sm" className="shrink-0">
                            {member.avatar_url && (
                              <AvatarImage src={member.avatar_url} alt={displayName} />
                            )}
                            <AvatarFallback className="bg-gray-200 text-gray-600 text-xs">
                              {getInitials(member)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium text-gray-900 group-hover:text-blue-600 transition-colors">
                              {displayName}
                              {isCurrentUser && (
                                <span className="ml-1.5 text-xs text-gray-500">(you)</span>
                              )}
                            </p>
                          </div>
                        </Link>
                      </td>

                      {/* Username */}
                      <td className="px-4 py-3 hidden sm:table-cell">
                        <span className="text-sm text-gray-500">@{member.username}</span>
                      </td>

                      {/* Role */}
                      <td className="px-4 py-3">
                        {member.role === 'admin' ? (
                          <Badge className="border-purple-300 bg-purple-100 text-purple-700 gap-1 text-xs">
                            <Shield className="h-3 w-3" />
                            Admin
                          </Badge>
                        ) : (
                          <Badge className="border-gray-300 bg-gray-100 text-gray-500 text-xs">
                            Member
                          </Badge>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3">
                        {isCurrentUser ? (
                          <span className="text-xs text-gray-400">—</span>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleToggleRole(member)}
                            disabled={isLoading || !!pendingId}
                            className={cn(
                              'gap-1.5 text-xs h-7 px-2.5 border-gray-300 bg-white hover:bg-gray-100',
                              member.role === 'admin'
                                ? 'text-red-500 hover:text-red-600 hover:border-red-400'
                                : 'text-blue-600 hover:text-blue-700 hover:border-blue-400'
                            )}
                          >
                            {isLoading ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : member.role === 'admin' ? (
                              <>
                                <ShieldOff className="h-3 w-3" />
                                Demote
                              </>
                            ) : (
                              <>
                                <Shield className="h-3 w-3" />
                                Promote
                              </>
                            )}
                          </Button>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <p className="text-xs text-gray-400">
        {filtered.length} of {members.length} member{members.length === 1 ? '' : 's'}
      </p>
    </div>
  )
}
