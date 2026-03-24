import type { BlindStructure } from '@/lib/database.types'

interface Props {
  blind: BlindStructure | undefined
  level: number
}

function formatChips(value: number): string {
  if (value >= 1000) return (value / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 }) + 'k'
  return value.toLocaleString('en-US')
}

export function BlindDisplay({ blind, level }: Props) {
  const isBreak = blind?.is_break ?? false

  if (isBreak) {
    return (
      <div className="flex flex-col items-center gap-2 text-center">
        <div className="text-lg md:text-2xl lg:text-3xl font-bold uppercase tracking-[0.2em] text-slate-400">
          Level {level}
        </div>
        <div className="text-3xl md:text-4xl lg:text-6xl font-bold text-amber-400 tracking-widest uppercase">
          ☕ Break
        </div>
        <div className="text-slate-500 text-xs md:text-sm uppercase tracking-widest">
          Next level starts when timer ends
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <div className="text-lg md:text-2xl lg:text-3xl font-bold uppercase tracking-[0.2em] text-slate-400">
        Level {level}
      </div>

      {blind ? (
        <>
          <div className="flex items-center gap-3 md:gap-8">
            <div className="flex flex-col items-center">
              <span className="text-[10px] md:text-xs uppercase tracking-widest text-slate-500 mb-0.5">Small</span>
              <span className="text-2xl md:text-4xl lg:text-5xl font-mono font-bold text-white">
                {formatChips(blind.small_blind)}
              </span>
            </div>
            <span className="text-xl md:text-3xl lg:text-4xl text-slate-600 font-light">/</span>
            <div className="flex flex-col items-center">
              <span className="text-[10px] md:text-xs uppercase tracking-widest text-slate-500 mb-0.5">Big</span>
              <span className="text-2xl md:text-4xl lg:text-5xl font-mono font-bold text-white">
                {formatChips(blind.big_blind)}
              </span>
            </div>
            {blind.ante > 0 && (
              <>
                <span className="text-xl md:text-3xl lg:text-4xl text-slate-600 font-light">/</span>
                <div className="flex flex-col items-center">
                  <span className="text-[10px] md:text-xs uppercase tracking-widest text-slate-500 mb-0.5">Ante</span>
                  <span className="text-2xl md:text-4xl lg:text-5xl font-mono font-bold text-amber-400">
                    {formatChips(blind.ante)}
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="w-full max-w-md">
            <div className="text-[10px] md:text-xs text-slate-600 mb-1 text-center">{blind.duration_minutes} min level</div>
            <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-blue-500 rounded-full w-full opacity-40" />
            </div>
          </div>
        </>
      ) : (
        <div className="text-slate-500 text-xl font-mono">No blind data</div>
      )}
    </div>
  )
}
