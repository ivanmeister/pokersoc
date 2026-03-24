import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Users } from 'lucide-react'

interface Attendee {
  user_id: string
  profiles: {
    username: string
    display_name: string | null
    avatar_url: string | null
  }
}

interface AttendeesListProps {
  registrations: Attendee[]
}

function getInitials(profile: Attendee['profiles']): string {
  const name = profile.display_name ?? profile.username
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export default function AttendeesList({ registrations }: AttendeesListProps) {
  const displayLimit = 20
  const overflow = registrations.length - displayLimit
  const displayed = registrations.slice(0, displayLimit)

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm p-4">
      <div className="mb-3 flex items-center gap-2 text-sm text-gray-600">
        <Users className="h-4 w-4" />
        <span>
          {registrations.length} player{registrations.length !== 1 ? 's' : ''} registered
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {displayed.map((registration) => {
          const { profiles } = registration
          const displayName = profiles.display_name ?? profiles.username
          const initials = getInitials(profiles)

          return (
            <div
              key={registration.user_id}
              title={displayName}
              className="flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-700 hover:bg-gray-200 transition-colors"
            >
              <Avatar size="sm" className="h-5 w-5">
                {profiles.avatar_url && (
                  <AvatarImage
                    src={profiles.avatar_url}
                    alt={displayName}
                  />
                )}
                <AvatarFallback className="text-[9px] bg-gray-200 text-gray-600">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <span className="max-w-[100px] truncate">{displayName}</span>
            </div>
          )
        })}

        {overflow > 0 && (
          <div className="flex items-center rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-500">
            +{overflow} more
          </div>
        )}
      </div>
    </div>
  )
}
