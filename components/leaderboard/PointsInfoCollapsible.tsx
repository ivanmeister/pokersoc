'use client'

import { useState } from 'react'
import { Info, Medal, ChevronDown, ChevronUp } from 'lucide-react'

export function PointsInfoCollapsible() {
  const [open, setOpen] = useState(false)

  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50 shadow-sm overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-6 py-4 hover:bg-blue-100/60 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Info className="h-5 w-5 text-blue-600 shrink-0" />
          <span className="text-base font-semibold text-blue-900">How Points Are Calculated</span>
        </div>
        {open
          ? <ChevronUp className="h-4 w-4 text-blue-500 shrink-0" />
          : <ChevronDown className="h-4 w-4 text-blue-500 shrink-0" />
        }
      </button>

      {open && (
        <div className="px-6 pb-5 pt-1 border-t border-blue-200">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm text-blue-900">
            <div className="space-y-2">
              <h3 className="font-semibold text-blue-800 flex items-center gap-1.5">
                <Medal className="h-4 w-4" /> Finishing Position
              </h3>
              <ul className="space-y-1 text-blue-700">
                <li className="flex justify-between"><span>1st place</span><span className="font-semibold">100 pts</span></li>
                <li className="flex justify-between"><span>2nd place</span><span className="font-semibold">75 pts</span></li>
                <li className="flex justify-between"><span>3rd place</span><span className="font-semibold">55 pts</span></li>
                <li className="flex justify-between"><span>4th place</span><span className="font-semibold">40 pts</span></li>
                <li className="flex justify-between"><span>5th place</span><span className="font-semibold">30 pts</span></li>
                <li className="flex justify-between"><span>6th–10th</span><span className="font-semibold">20 pts</span></li>
                <li className="flex justify-between"><span>Any participation</span><span className="font-semibold">10 pts</span></li>
              </ul>
            </div>
            <div className="space-y-2">
              <h3 className="font-semibold text-blue-800 flex items-center gap-1.5">
                🔥 Loyalty Streak Bonus
              </h3>
              <ul className="space-y-1 text-blue-700">
                <li className="flex justify-between"><span>3 events in a row</span><span className="font-semibold">+10 pts</span></li>
                <li className="flex justify-between"><span>5 events in a row</span><span className="font-semibold">+25 pts</span></li>
                <li className="flex justify-between"><span>10 events in a row</span><span className="font-semibold">+60 pts</span></li>
              </ul>
              <p className="mt-3 text-xs text-blue-600 leading-relaxed">
                Streak bonuses are awarded once per milestone. Missing an event resets your streak. Points accumulate across all tournaments in the season.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
