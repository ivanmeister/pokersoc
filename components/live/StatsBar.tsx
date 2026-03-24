interface Props {
  playersRemaining: number
  totalEntries: number
  avgStack: number
  rebuys?: number
  nextBreakIn?: number | null
}

function formatChips(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`
  return value.toLocaleString('en-US')
}

export function StatsBar({ playersRemaining, totalEntries, avgStack, rebuys, nextBreakIn }: Props) {
  return (
    <div className="space-y-3">
      <div className="flex items-stretch justify-center gap-px bg-slate-800 rounded-xl overflow-hidden border border-slate-800">
        <StatBlock label="Players Remaining" value={String(playersRemaining)} />
        <div className="w-px bg-slate-700" />
        <StatBlock label="Avg Stack" value={formatChips(avgStack)} />
        <div className="w-px bg-slate-700" />
        <StatBlock label="Total Entries" value={String(totalEntries)} />
        {rebuys !== undefined && rebuys > 0 && (
          <>
            <div className="w-px bg-slate-700" />
            <StatBlock label="Re-buys" value={String(rebuys)} highlight />
          </>
        )}
      </div>
      {nextBreakIn !== null && nextBreakIn !== undefined && (
        <p className="text-center text-xs uppercase tracking-widest text-slate-500">
          {nextBreakIn === 1
            ? '☕  Break after this level'
            : `☕  Next break in ${nextBreakIn} level${nextBreakIn === 1 ? '' : 's'}`}
        </p>
      )}
    </div>
  )
}

function StatBlock({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-0.5 bg-slate-900 px-2 py-3 md:px-4 md:py-5">
      <span className={`text-xl sm:text-3xl md:text-5xl font-mono font-bold tabular-nums ${highlight ? 'text-purple-400' : 'text-white'}`}>
        {value}
      </span>
      <span className="text-[10px] sm:text-xs md:text-sm uppercase tracking-widest text-slate-500 text-center leading-tight">
        {label}
      </span>
    </div>
  )
}
