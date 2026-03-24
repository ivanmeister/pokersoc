import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { BlindStructure } from '@/lib/database.types'
import { cn } from '@/lib/utils'
import { Clock } from 'lucide-react'

interface BlindStructureTableProps {
  blinds: BlindStructure[]
  currentLevel?: number
}

function formatChips(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}k`
  return String(value)
}

export default function BlindStructureTable({
  blinds,
  currentLevel,
}: BlindStructureTableProps) {
  if (blinds.length === 0) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-gray-200 bg-gray-50 py-10 text-gray-400 text-sm">
        No blind structure defined.
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="border-gray-200 hover:bg-transparent">
            <TableHead className="text-gray-500 font-medium w-16">Level</TableHead>
            <TableHead className="text-gray-500 font-medium">Small Blind</TableHead>
            <TableHead className="text-gray-500 font-medium">Big Blind</TableHead>
            <TableHead className="text-gray-500 font-medium">Ante</TableHead>
            <TableHead className="text-gray-500 font-medium">
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                Duration
              </span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {blinds.map((blind) => {
            const isCurrentLevel = currentLevel !== undefined && blind.level_number === currentLevel

            return (
              <TableRow
                key={blind.id}
                className={cn(
                  'border-gray-200 transition-colors',
                  isCurrentLevel
                    ? 'bg-blue-50 hover:bg-blue-50'
                    : 'hover:bg-gray-50'
                )}
              >
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'font-mono font-semibold',
                        isCurrentLevel ? 'text-blue-600' : 'text-gray-700'
                      )}
                    >
                      {blind.level_number}
                    </span>
                    {isCurrentLevel && (
                      <span className="flex items-center gap-1 rounded-full bg-blue-50 px-1.5 py-0.5 text-[10px] text-blue-600 border border-blue-300">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-75" />
                          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-blue-500" />
                        </span>
                        Now
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell
                  className={cn(
                    'font-mono',
                    isCurrentLevel ? 'text-blue-600' : 'text-gray-700'
                  )}
                >
                  {formatChips(blind.small_blind)}
                </TableCell>
                <TableCell
                  className={cn(
                    'font-mono',
                    isCurrentLevel ? 'text-blue-600' : 'text-gray-700'
                  )}
                >
                  {formatChips(blind.big_blind)}
                </TableCell>
                <TableCell className="font-mono text-gray-500">
                  {blind.ante > 0 ? formatChips(blind.ante) : '—'}
                </TableCell>
                <TableCell className="text-gray-500">
                  {blind.duration_minutes}m
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
