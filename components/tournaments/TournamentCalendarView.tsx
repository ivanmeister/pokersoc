'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  isSameDay,
  addMonths,
  subMonths,
  isToday,
} from 'date-fns'
import type { Tournament } from '@/lib/database.types'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface Props {
  tournaments: Tournament[]
  registrationCounts: Record<string, number>
}

const STATUS_DOT: Record<string, string> = {
  upcoming: '#3b82f6',
  live: '#ef4444',
  completed: '#9ca3af',
  cancelled: '#d1d5db',
}
const STATUS_BADGE: Record<string, { bg: string; text: string }> = {
  upcoming: { bg: '#dbeafe', text: '#1d4ed8' },
  live: { bg: '#fee2e2', text: '#b91c1c' },
  completed: { bg: '#f3f4f6', text: '#4b5563' },
  cancelled: { bg: '#f9fafb', text: '#9ca3af' },
}

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function TournamentCalendarView({ tournaments, registrationCounts }: Props) {
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [selectedDay, setSelectedDay] = useState<Date | null>(null)

  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd })

  // Monday-first offset: Sun=0→6, Mon=1→0, ..., Sat=6→5
  const rawStart = getDay(monthStart)
  const emptyBefore = rawStart === 0 ? 6 : rawStart - 1

  // Group tournaments by date
  const byDate = new Map<string, Tournament[]>()
  for (const t of tournaments) {
    const key = format(new Date(t.scheduled_at), 'yyyy-MM-dd')
    const arr = byDate.get(key) ?? []
    arr.push(t)
    byDate.set(key, arr)
  }

  // Build week rows for the table
  const allCells: (Date | null)[] = [
    ...Array(emptyBefore).fill(null),
    ...days,
  ]
  while (allCells.length % 7 !== 0) allCells.push(null)
  const weeks: (Date | null)[][] = []
  for (let i = 0; i < allCells.length; i += 7) {
    weeks.push(allCells.slice(i, i + 7))
  }

  const selectedTournaments = selectedDay
    ? (byDate.get(format(selectedDay, 'yyyy-MM-dd')) ?? [])
    : []

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Month navigation */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#111827' }}>
          {format(currentMonth, 'MMMM yyyy')}
        </h2>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            onClick={() => { setCurrentMonth(subMonths(currentMonth, 1)); setSelectedDay(null) }}
            style={{
              width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '1px solid #e5e7eb', borderRadius: '6px', background: 'white', cursor: 'pointer', color: '#374151',
            }}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => { setCurrentMonth(new Date()); setSelectedDay(null) }}
            style={{
              height: '32px', padding: '0 12px', border: '1px solid #e5e7eb', borderRadius: '6px',
              background: 'white', cursor: 'pointer', fontSize: '12px', fontWeight: 500, color: '#374151',
            }}
          >
            Today
          </button>
          <button
            onClick={() => { setCurrentMonth(addMonths(currentMonth, 1)); setSelectedDay(null) }}
            style={{
              width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '1px solid #e5e7eb', borderRadius: '6px', background: 'white', cursor: 'pointer', color: '#374151',
            }}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Calendar table */}
      <div style={{ borderRadius: '12px', border: '1px solid #e5e7eb', overflow: 'hidden', background: 'white' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
          <thead>
            <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
              {WEEK_DAYS.map((d) => (
                <th
                  key={d}
                  style={{
                    padding: '10px 4px',
                    textAlign: 'center',
                    fontSize: '11px',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: '#9ca3af',
                    width: '14.285%',
                  }}
                >
                  {d}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, wi) => (
              <tr key={wi} style={{ borderBottom: wi < weeks.length - 1 ? '1px solid #f3f4f6' : 'none' }}>
                {week.map((day, di) => {
                  if (!day) {
                    return (
                      <td
                        key={`empty-${wi}-${di}`}
                        style={{
                          height: '90px',
                          verticalAlign: 'top',
                          padding: '8px',
                          background: '#fafafa',
                          borderRight: di < 6 ? '1px solid #f3f4f6' : 'none',
                        }}
                      />
                    )
                  }

                  const key = format(day, 'yyyy-MM-dd')
                  const dayTs = byDate.get(key) ?? []
                  const isSelected = selectedDay ? isSameDay(day, selectedDay) : false
                  const today = isToday(day)

                  return (
                    <td
                      key={key}
                      onClick={() => setSelectedDay(isSelected ? null : day)}
                      style={{
                        height: '90px',
                        verticalAlign: 'top',
                        padding: '8px',
                        cursor: 'pointer',
                        background: isSelected ? '#eff6ff' : 'white',
                        borderRight: di < 6 ? '1px solid #f3f4f6' : 'none',
                        outline: isSelected ? '2px solid #3b82f6' : 'none',
                        outlineOffset: '-2px',
                        transition: 'background 0.1s',
                        userSelect: 'none',
                      }}
                      onMouseEnter={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = '#f9fafb' }}
                      onMouseLeave={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = 'white' }}
                    >
                      {/* Day number */}
                      <div
                        style={{
                          width: '28px', height: '28px',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          borderRadius: '50%',
                          fontSize: '13px', fontWeight: 600,
                          background: today ? '#2563eb' : 'transparent',
                          color: today ? 'white' : '#374151',
                          marginBottom: '4px',
                        }}
                      >
                        {format(day, 'd')}
                      </div>

                      {/* Tournament chips */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        {dayTs.slice(0, 2).map((t) => {
                          const badge = STATUS_BADGE[t.status]
                          return (
                            <div
                              key={t.id}
                              style={{
                                fontSize: '10px', fontWeight: 500,
                                padding: '1px 5px', borderRadius: '3px',
                                background: badge.bg, color: badge.text,
                                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                              }}
                            >
                              {t.title}
                            </div>
                          )
                        })}
                        {dayTs.length > 2 && (
                          <div style={{ fontSize: '10px', color: '#9ca3af', paddingLeft: '2px' }}>
                            +{dayTs.length - 2} more
                          </div>
                        )}
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Selected day panel */}
      {selectedDay && (
        <div style={{ borderRadius: '12px', border: '1px solid #e5e7eb', background: 'white', overflow: 'hidden' }}>
          <div style={{
            padding: '12px 16px', borderBottom: '1px solid #f3f4f6', background: '#f9fafb',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <span style={{ fontWeight: 600, color: '#111827', fontSize: '14px' }}>
              {format(selectedDay, 'EEEE, MMMM d, yyyy')}
            </span>
            <button
              onClick={() => setSelectedDay(null)}
              style={{ fontSize: '12px', color: '#9ca3af', background: 'none', border: 'none', cursor: 'pointer' }}
            >
              Close ✕
            </button>
          </div>
          {selectedTournaments.length === 0 ? (
            <div style={{ padding: '32px', textAlign: 'center', color: '#9ca3af', fontSize: '14px' }}>
              No tournaments on this day
            </div>
          ) : (
            <div>
              {selectedTournaments.map((t, i) => (
                <Link
                  key={t.id}
                  href={`/tournaments/${t.id}`}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '12px',
                    padding: '12px 16px',
                    borderTop: i > 0 ? '1px solid #f3f4f6' : 'none',
                    textDecoration: 'none',
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#f9fafb' }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent' }}
                >
                  <span style={{
                    width: '10px', height: '10px', borderRadius: '50%',
                    background: STATUS_DOT[t.status], flexShrink: 0,
                  }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontWeight: 600, color: '#111827', fontSize: '14px', marginBottom: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {t.title}
                    </p>
                    <p style={{ fontSize: '12px', color: '#6b7280' }}>
                      {format(new Date(t.scheduled_at), 'h:mm a')}
                      {t.location ? ` · ${t.location}` : ''}
                      {registrationCounts[t.id] ? ` · ${registrationCounts[t.id]} registered` : ''}
                    </p>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <span style={{ fontWeight: 700, color: '#2563eb', fontSize: '14px' }}>
                      {t.buy_in === 0 ? 'Free' : `£${t.buy_in.toFixed(2)}`}
                    </span>
                    <div style={{
                      fontSize: '10px', fontWeight: 600, marginTop: '2px',
                      padding: '1px 6px', borderRadius: '4px', display: 'inline-block', marginLeft: '4px',
                      background: STATUS_BADGE[t.status].bg, color: STATUS_BADGE[t.status].text,
                    }}>
                      {t.status.charAt(0).toUpperCase() + t.status.slice(1)}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
