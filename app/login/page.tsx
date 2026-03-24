'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Spade } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const supabase = createClient()
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })

    if (signInError) {
      setError(signInError.message)
      setLoading(false)
      return
    }

    router.push('/feed')
  }

  return (
    <div className="min-h-screen flex" style={{ background: 'oklch(0.97 0.008 255)' }}>
      {/* Left panel */}
      <div className="hidden lg:flex w-1/2 flex-col items-center justify-center p-12" style={{ background: 'oklch(0.14 0.06 255)' }}>
        <div className="max-w-sm text-center space-y-6">
          <div className="flex h-20 w-20 items-center justify-center rounded-3xl mx-auto" style={{ background: 'oklch(0.42 0.16 255)' }}>
            <Spade className="h-10 w-10 text-white" strokeWidth={2.5} />
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight">PokerSoc</h1>
          <p className="text-lg leading-relaxed" style={{ color: 'oklch(0.70 0.05 255)' }}>
            Your university poker society — tournaments, live rankings, and community in one place.
          </p>
          <div className="flex justify-center gap-6 pt-4">
            {['Tournaments', 'Live Clock', 'Leaderboard'].map((f) => (
              <div key={f} className="text-center">
                <div className="h-1.5 w-1.5 rounded-full mx-auto mb-2" style={{ background: 'oklch(0.58 0.18 255)' }} />
                <p className="text-xs font-medium" style={{ color: 'oklch(0.60 0.05 255)' }}>{f}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        {/* Mobile logo */}
        <div className="flex lg:hidden items-center gap-3 mb-10">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ background: 'oklch(0.42 0.16 255)' }}>
            <Spade className="h-5 w-5 text-white" strokeWidth={2.5} />
          </div>
          <span className="text-2xl font-bold" style={{ color: 'oklch(0.17 0.05 255)' }}>PokerSoc</span>
        </div>

        <div className="w-full max-w-sm space-y-8">
          <div>
            <h2 className="text-2xl font-bold" style={{ color: 'oklch(0.17 0.05 255)' }}>Welcome back</h2>
            <p className="mt-1 text-sm" style={{ color: 'oklch(0.50 0.05 255)' }}>Sign in to your account</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium" style={{ color: 'oklch(0.30 0.06 255)' }}>
                Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-11 rounded-xl border-border bg-white text-foreground placeholder:text-muted-foreground focus-visible:ring-primary"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-sm font-medium" style={{ color: 'oklch(0.30 0.06 255)' }}>
                Password
              </Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="h-11 rounded-xl border-border bg-white text-foreground focus-visible:ring-primary"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl font-semibold text-white transition-opacity"
              style={{ background: 'oklch(0.42 0.16 255)' }}
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          <p className="text-sm text-center" style={{ color: 'oklch(0.50 0.05 255)' }}>
            Don&apos;t have an account?{' '}
            <Link
              href="/signup"
              className="font-semibold hover:underline underline-offset-4"
              style={{ color: 'oklch(0.42 0.16 255)' }}
            >
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
