import { formatDistanceToNow } from 'date-fns'
import { MessageSquare, FileText } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import type { Post, Comment } from '@/lib/database.types'

interface ActivityFeedProps {
  posts: Post[]
  comments: (Comment & { posts: { id: string; content: string } | null })[]
}

type ActivityItem =
  | { type: 'post'; at: string; post: Post }
  | { type: 'comment'; at: string; comment: Comment & { posts: { id: string; content: string } | null } }

export default function ActivityFeed({ posts, comments }: ActivityFeedProps) {
  const items: ActivityItem[] = [
    ...posts.map((p) => ({ type: 'post' as const, at: p.created_at, post: p })),
    ...comments.map((c) => ({ type: 'comment' as const, at: c.created_at, comment: c })),
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()).slice(0, 20)

  if (items.length === 0) {
    return (
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Recent Activity</h2>
        <Card className="border-gray-200 bg-white shadow-sm">
          <CardContent className="py-10 text-center text-gray-400 text-sm">
            No activity yet.
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-900 mb-3">Recent Activity</h2>
      <Card className="border-gray-200 bg-white shadow-sm">
        <CardContent className="p-0">
          <div className="divide-y divide-gray-100">
            {items.map((item, i) => {
              if (item.type === 'post') {
                return (
                  <div key={`post-${item.post.id}`} className="flex items-start gap-3 px-4 py-3">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-50 border border-blue-200">
                      <FileText className="h-3.5 w-3.5 text-blue-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-700">
                        <span className="font-medium text-gray-900">Posted</span>
                        {item.post.post_type === 'society' && (
                          <span className="ml-1 text-xs font-medium text-amber-600">(Society)</span>
                        )}
                      </p>
                      <p className="mt-0.5 text-sm text-gray-600 line-clamp-2 break-words">
                        {item.post.content}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-gray-400">
                      {formatDistanceToNow(new Date(item.at), { addSuffix: true })}
                    </span>
                  </div>
                )
              }

              if (item.type === 'comment') {
                const parentPost = item.comment.posts
                return (
                  <div key={`comment-${item.comment.id}`} className="flex items-start gap-3 px-4 py-3">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-purple-50 border border-purple-200">
                      <MessageSquare className="h-3.5 w-3.5 text-purple-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-700">
                        <span className="font-medium text-gray-900">Commented</span>
                        {parentPost && (
                          <span className="text-gray-500"> on a post</span>
                        )}
                      </p>
                      <p className="mt-0.5 text-sm text-gray-600 line-clamp-2 break-words italic">
                        &ldquo;{item.comment.content}&rdquo;
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-gray-400">
                      {formatDistanceToNow(new Date(item.at), { addSuffix: true })}
                    </span>
                  </div>
                )
              }

              return null
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
