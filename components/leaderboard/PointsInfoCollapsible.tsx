'use client'

import { useState } from 'react'
import { Info, Medal, ChevronDown, ChevronUp, Flame, Users } from 'lucide-react'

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
            {/* Attendance Points */}
            <div className="space-y-2">
              <h3 className="font-semibold text-blue-800 flex items-center gap-1.5">
                <Users className="h-4 w-4" /> Attendance
              </h3>
              <p className="text-blue-700 leading-relaxed">
                Every player earns <span className="font-semibold">1 point</span> just for showing up to a weekly tournament.
              </p>
              <h3 className="font-semibold text-blue-800 flex items-center gap-1.5 pt-2">
                <Flame className="h-4 w-4" /> Streak Bonus
              </h3>
              <p className="text-blue-700 leading-relaxed">
                For each consecutive week you attend, you earn an extra <span className="font-semibold">+0.25 pts</span> on
                top of everything else. Missing a week resets your streak.
              </p>
              <ul className="space-y-1 text-blue-700 pl-1">
                <li className="flex justify-between"><span>1st week</span><span className="font-semibold">+0 bonus</span></li>
                <li className="flex justify-between"><span>2 weeks in a row</span><span className="font-semibold">+0.25 bonus</span></li>
                <li className="flex justify-between"><span>3 weeks in a row</span><span className="font-semibold">+0.50 bonus</span></li>
                <li className="flex justify-between"><span>4 weeks in a row</span><span className="font-semibold">+0.75 bonus</span></li>
                <li className="text-xs text-blue-500 italic pt-1">…and so on (+0.25 per consecutive week)</li>
              </ul>
            </div>

            {/* Final Table Points */}
            <div className="space-y-2">
              <h3 className="font-semibold text-blue-800 flex items-center gap-1.5">
                <Medal className="h-4 w-4" /> Final Table (Top 9)
              </h3>
              <p className="text-blue-700 leading-relaxed mb-2">
                Players who make the final table of 9 earn bonus points based on their finishing position.
                These are <span className="font-semibold">in addition to</span> attendance and streak points.
              </p>
              <ul className="space-y-1 text-blue-700">
                <li className="flex justify-between"><span>1st place</span><span className="font-semibold">+9 pts</span></li>
                <li className="flex justify-between"><span>2nd place</span><span className="font-semibold">+8 pts</span></li>
                <li className="flex justify-between"><span>3rd place</span><span className="font-semibold">+7 pts</span></li>
                <li className="flex justify-between"><span>4th place</span><span className="font-semibold">+6 pts</span></li>
                <li className="flex justify-between"><span>5th place</span><span className="font-semibold">+5 pts</span></li>
                <li className="flex justify-between"><span>6th place</span><span className="font-semibold">+4 pts</span></li>
                <li className="flex justify-between"><span>7th place</span><span className="font-semibold">+3 pts</span></li>
                <li className="flex justify-between"><span>8th place</span><span className="font-semibold">+2 pts</span></li>
                <li className="flex justify-between"><span>9th place</span><span className="font-semibold">+1 pt</span></li>
              </ul>
            </div>
          </div>

          {/* Example */}
          <div className="mt-5 rounded-lg bg-blue-100/60 border border-blue-200 px-4 py-3">
            <p className="text-xs text-blue-800 leading-relaxed">
              <span className="font-semibold">Example:</span> A player on a 4-week streak who finishes 3rd
              earns <span className="font-semibold">1</span> (attendance) <span className="font-semibold">+ 0.75</span> (streak
              bonus) <span className="font-semibold">+ 7</span> (3rd place) = <span className="font-semibold">8.75 points</span> for
              that week.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
