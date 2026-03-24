'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Spade, CheckCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function SignupPage() {
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const supabase = createClient()
    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName } },
    })

    if (signUpError) {
      setError(signUpError.message)
      setLoading(false)
      return
    }

    setSuccess(true)
    setLoading(false)
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6" style={{ background: 'oklch(0.97 0.008 255)' }}>
        <div className="w-full max-w-sm text-center space-y-6">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl mx-auto" style={{ background: 'oklch(0.93 0.06 145)' }}>
            <CheckCircle className="h-8 w-8" style={{ color: 'oklch(0.52 0.17 145)' }} />
          </div>
          <div>
            <h2 className="text-2xl font-bold" style={{ color: 'oklch(0.17 0.05 255)' }}>Check your email</h2>
            <p className="mt-2 text-sm leading-relaxed" style={{ color: 'oklch(0.50 0.05 255)' }}>
              We sent a confirmation link to{' '}
              <span className="font-semibold" style={{ color: 'oklch(0.42 0.16 255)' }}>{email}</span>.
              Click it to activate your account.
            </p>
          </div>
          <Link
            href="/login"
            className="inline-flex items-center justify-center w-full h-11 rounded-xl text-sm font-semibold text-white transition-opacity"
            style={{ background: 'oklch(0.42 0.16 255)' }}
          >
            Back to sign in
          </Link>
        </div>
      </div>
    )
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
            Join the society. Play tournaments. Climb the leaderboard.
          </p>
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
            <h2 className="text-2xl font-bold" style={{ color: 'oklch(0.17 0.05 255)' }}>Create account</h2>
            <p className="mt-1 text-sm" style={{ color: 'oklch(0.50 0.05 255)' }}>Join the poker society</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="display_name" className="text-sm font-medium" style={{ color: 'oklch(0.30 0.06 255)' }}>
                Display name
              </Label>
              <Input
                id="display_name"
                type="text"
                placeholder="Poker Ace"
                autoComplete="name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                className="h-11 rounded-xl border-border bg-white text-foreground placeholder:text-muted-foreground focus-visible:ring-primary"
              />
            </div>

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
                placeholder="At least 8 characters"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                className="h-11 rounded-xl border-border bg-white text-foreground focus-visible:ring-primary"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl font-semibold text-white"
              style={{ background: 'oklch(0.42 0.16 255)' }}
            >
              {loading ? 'Creating account…' : 'Create account'}
            </Button>
          </form>

          <p className="text-sm text-center" style={{ color: 'oklch(0.50 0.05 255)' }}>
            Already have an account?{' '}
            <Link
              href="/login"
              className="font-semibold hover:underline underline-offset-4"
              style={{ color: 'oklch(0.42 0.16 255)' }}
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
