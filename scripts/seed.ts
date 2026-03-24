/**
 * Seed script — populates the PokerSoc database with real league data.
 * Run with: npx tsx scripts/seed.ts
 */

import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { resolve } from 'path'

// ── Load .env.local ──────────────────────────────────────────────────────────
function loadEnv() {
  try {
    const raw = readFileSync(resolve(process.cwd(), '.env.local'), 'utf-8')
    for (const line of raw.split('\n')) {
      const [key, ...rest] = line.split('=')
      if (key && rest.length) process.env[key.trim()] = rest.join('=').trim()
    }
  } catch { /* already in env */ }
}
loadEnv()

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SERVICE_KEY  = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

// ── CSV League Data ─────────────────────────────────────────────────────────
// Parsed from "Heriot-Watt Poker Tournament League 2025/26 - Semester 2"
// Format per week: '' = didn't attend, 'P' = participated (no top-9 finish),
// 'P1'–'P9' = finished in that position.

// Number of weekly tournaments to create
const NUM_WEEKS = 9

interface PlayerRow {
  name: string
  weeks: string[] // index 0 = week 1, up to 11 entries (we use first NUM_WEEKS)
}

const CSV_RAW = `Alexander Wickham,64,P2,P8,P,P,P3,P3,P2,P1,P5
Lyall Mackie,52,P6,P4,P,P,P,P1,P1,P,P4
Brody Tocher,50,P,P5,P6,P,P,P4,P3,P4,P6
Joseph Lee,42,P1,P,P3,P9,P5,P,P8,P,P
Ivan Meister,39,P3,P,P,P4,P,P2,P,P,P
Callum Finnie,37.25,P,P,P,P2,P8,P6,P9,,P1
Danil Nikolaiesko,34,P,P,P,P1,P7,P,P,P6,P
Oliver Ruiz,34,P5,P,P,P6,P,P,P4,P,P9
Ali Zakaria,32,P9,P,P2,P,P2,P,P,P
Felix Ainsley,30.5,P,P3,P8,P,P4,P,,P8,P,P
Hayden Cook,28.5,P,P2,P7,,P1,,P,P,P
Zac Tannahill,27.5,P7,P1,P4,P,,,P7
Rannoch Fenwick,27.25,,P7,P,P,P,,P,P2,P3
Daniel McAnulty,25.25,P,P,P5,P,P,P,P5,,P8
Macallum Brown,23.75,,P,P,P5,P6,P5,P
Vaibhav Doddi,21.25,,P6,P,P,P9,P,P6,P
Sam Gothard,15,P,P,,P3,,P,P,P9
Jay Maltman,14.5,P4,P9,P,P8
Will Heatlie,12.5,,,,P7,P,,,P5,P
Adwaidh Shaju,10,,,P1
Fin Miller,10,,,,,,,P,,P2
Jiapeng Yang,9,,,,,,P,,P3
Xun An Cheok,6.25,P,,,,,P7,P
Erling Waldrop,5,P,,P9,,,P,,,P
Abdullah Maqbul,4,P8,,,P
Danny Ding Ming Yik,4,P,,,,,P9,,P
Yipu Yang,3,,,,,,P8
Jeevan Suresh,2.25,,,P,P
Kayden Chong,2.25,P,P
Ross Bannerman,2.25,,P,P
Yi Heng Kwan,2.25,P,P
Yong Xiang Lim,2.25,P,P
Michael Hackshaw,2,,,,P,,,P
Alex Beautman,1,,,,,,,P
Cameron Fraser,1,,,P
Charlie Hall,1,,P
Danny,1,,,,,,P
Ethan Campbell,1,,,P
Fergus Beard,1,,,P
Fergus Conn,1,P
Jack Ozen,1,,,,P
Jack Ozen,1,,,P
Kenji,1,,,,P
Lucas McCallum,1,,,,,,P
Mark Brotherhood,1,,P
Oliver Watson,1,,,P
Yannis,1,,P
Herbert Mearns,1,,,,,,,,,P
Oliver Jordon,1,,,,,,,,,P
Aaron Robinson,0
Aaron Smith,0
Aarron Pinkcus,0
Adam Schneider,0
Aiden Sharp,0
Alan Hendry Xian Loong Cheong,0
Alexa Crooks,0
Aniket Sinth,0
Arash Ashrafzadeh,0
Arjun Nandakumar,0
Arran Kennie,0
Beau Fulcher,0
Ben Mancaster,0
Ben Sharpe,0
Benjamin Sampson,0
Brodrick Card,0
Callum Lister,0
Callum Trotter,0
Callum White,0
Charles Nimmo,0
Charlie Turner,0
Connor Coventry,0
Cory Gill,0
Daniel Allison,0
David Yuan,0
Dillon Joshua Liyanage,0
Dylan Archier,0
Euan Cusiter,0
Flynn Coleman,0
Gareth Gordon-Halpern,0
Haokun Liu,0
Hardik Kothari,0
Hrithik Biju Karikkot,0
Jack Paulson,0
Jakub Janiszewski,0
James Browne,0
James Reynolds,0
Jamie Gooch,0
Jevgenijs Milevics,0
Jo Molloy,0
Jonathan Feng,0
Josh Glynn,0
Jude Irvine,0
Junjie Zhang,0
Kaan Davey,0
Kameron Dosanjh,0
Laura Warcup,0
Lavanya Jaggal,0
Lewis MacAskill,0
Lewis Toal,0
Lucas Reid,0
Marcus Dietrichson,0
Markus Christensen,0
Matthew Kerr,0
Michael Furness,0
Molly MacFarlane,0
Noah Beautyman,0
Ruaridh Macleod,0
Sebastian Bailey,0
Shiv Kappadath,0
William Rawlinson,0
Xiang Yon Yee,0
Yohan Mirabel,0
Zara McChang,0
Zhexiao Yu,0
Zihan Shen,0
Zineddine Belhadj,0`

// ── Points formula ──────────────────────────────────────────────────────────
// P1 = 10 … P9 = 2  (11 - position), unplaced "P" = 1
// Streak bonus: +0.25 per consecutive week attended (applies to ALL entries)
// Total points for a week = basePoints + (streak - 1) * 0.25

function basePoints(entry: string): number | null {
  if (!entry) return null // didn't attend
  if (entry === 'P') return 1
  const pos = parseInt(entry.slice(1))
  return 11 - pos
}

function computePlayerPoints(weeks: string[]): { total: number; perWeek: (number | null)[] } {
  let streak = 0
  let total = 0
  const perWeek: (number | null)[] = []

  for (const w of weeks) {
    const bp = basePoints(w)
    if (bp === null) {
      streak = 0
      perWeek.push(null)
      continue
    }
    streak++
    const pts = bp + (streak - 1) * 0.25
    total += pts
    perWeek.push(pts)
  }
  return { total: Math.round(total * 100) / 100, perWeek }
}

function parseCSV(): PlayerRow[] {
  const seen = new Map<string, PlayerRow>()

  for (const line of CSV_RAW.trim().split('\n')) {
    const parts = line.split(',')
    const name = parts[0].trim()
    if (!name) continue

    // Parse all week columns (indices 2..12 → weeks 1..11)
    const weeks: string[] = []
    for (let i = 2; i < 13; i++) {
      weeks.push((parts[i] ?? '').trim())
    }

    // Merge duplicate names (e.g. Jack Ozen appears twice)
    if (seen.has(name)) {
      const existing = seen.get(name)!
      for (let w = 0; w < weeks.length; w++) {
        if (w >= existing.weeks.length) existing.weeks.push(weeks[w])
        else if (!existing.weeks[w] && weeks[w]) existing.weeks[w] = weeks[w]
      }
    } else {
      seen.set(name, { name, weeks })
    }
  }

  return Array.from(seen.values())
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function toEmail(name: string): string {
  return name.toLowerCase().replace(/[^a-z\s]/g, '').trim().replace(/\s+/g, '.') + '@pokersoc.dev'
}

function toUsername(name: string): string {
  const parts = name.toLowerCase().replace(/[^a-z\s]/g, '').trim().split(/\s+/)
  if (parts.length === 1) return parts[0]
  return parts[0] + '_' + parts[parts.length - 1][0]
}

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)] }

// ── Standard Blind Structure ─────────────────────────────────────────────────
const STD_BLINDS = [
  { level_number: 1,  small_blind: 100,  big_blind: 200,   ante: 0,    duration_minutes: 15 },
  { level_number: 2,  small_blind: 200,  big_blind: 400,   ante: 0,    duration_minutes: 15 },
  { level_number: 3,  small_blind: 300,  big_blind: 600,   ante: 100,  duration_minutes: 15 },
  { level_number: 4,  small_blind: 400,  big_blind: 800,   ante: 100,  duration_minutes: 15 },
  { level_number: 5,  small_blind: 500,  big_blind: 1000,  ante: 200,  duration_minutes: 12 },
  { level_number: 6,  small_blind: 600,  big_blind: 1200,  ante: 200,  duration_minutes: 12 },
  { level_number: 7,  small_blind: 800,  big_blind: 1600,  ante: 300,  duration_minutes: 12 },
  { level_number: 8,  small_blind: 1000, big_blind: 2000,  ante: 400,  duration_minutes: 10 },
  { level_number: 9,  small_blind: 1500, big_blind: 3000,  ante: 500,  duration_minutes: 10 },
  { level_number: 10, small_blind: 2000, big_blind: 4000,  ante: 500,  duration_minutes: 10 },
  { level_number: 11, small_blind: 3000, big_blind: 6000,  ante: 1000, duration_minutes: 10 },
  { level_number: 12, small_blind: 5000, big_blind: 10000, ante: 1000, duration_minutes: 10 },
]

// ── Tournament dates (NUM_WEEKS Tuesdays @ 18:00 counting backwards from 2026-03-24)
function getTournamentDates(): string[] {
  const dates: string[] = []
  for (let week = 0; week < NUM_WEEKS; week++) {
    const d = new Date(Date.UTC(2026, 2, 24, 18, 0, 0)) // March 24 2026, 6pm
    d.setUTCDate(d.getUTCDate() - (NUM_WEEKS - 1 - week) * 7) // week 0 = oldest
    dates.push(d.toISOString())
  }
  return dates
}

// ── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  console.log('🃏 Seeding PokerSoc database with real league data...\n')

  const players = parseCSV()
  const dates = getTournamentDates()

  console.log(`  Parsed ${players.length} players, ${dates.length} tournament weeks\n`)

  // ── 0. Check + apply schema migration ─────────────────────────────────────
  // points_earned and total_points must be NUMERIC to support 0.25 streak bonuses
  console.log('🔧 Checking schema...')
  {
    // Try inserting a decimal test value to detect if columns are still INTEGER
    const testTid = '00000000-0000-0000-0000-000000000001'
    const testUid = '00000000-0000-0000-0000-000000000002'
    const { error: testErr } = await supabase.from('tournament_results').insert({
      tournament_id: testTid, user_id: testUid, points_earned: 1.25,
    })
    if (testErr && testErr.message.includes('invalid input syntax for type integer')) {
      console.error('\n❌ Migration required! Run this SQL in Supabase SQL Editor:\n')
      console.error('  ALTER TABLE tournament_results ALTER COLUMN points_earned TYPE NUMERIC USING points_earned::NUMERIC;')
      console.error('  ALTER TABLE leaderboard_snapshots ALTER COLUMN total_points TYPE NUMERIC USING total_points::NUMERIC;\n')
      console.error('Then re-run this script.\n')
      process.exit(1)
    }
    // Clean up test row if it was inserted
    await supabase.from('tournament_results').delete().eq('tournament_id', testTid)
    console.log('  ✓ Schema OK (NUMERIC columns)\n')
  }

  // ── 1. Wipe existing data ─────────────────────────────────────────────────
  console.log('🧹 Cleaning existing data...')

  // Delete in dependency order
  await supabase.from('reactions').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  await supabase.from('comments').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  await supabase.from('posts').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  await supabase.from('live_tournament_state').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  await supabase.from('tournament_results').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  await supabase.from('tournament_registrations').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  await supabase.from('blind_structures').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  await supabase.from('tournaments').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  await supabase.from('leaderboard_snapshots').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  await supabase.from('loyalty_streaks').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  await supabase.from('profiles').delete().neq('id', '00000000-0000-0000-0000-000000000000')

  // Delete all existing auth users — keep paginating until none remain
  let deletedCount = 0
  while (true) {
    // Always fetch page 1 since we're deleting from the front
    const { data: existingUsers } = await supabase.auth.admin.listUsers({ page: 1, perPage: 100 })
    const users = existingUsers?.users ?? []
    if (users.length === 0) break
    for (const u of users) {
      await supabase.auth.admin.deleteUser(u.id)
      deletedCount++
    }
  }

  console.log(`  ✓ All existing data removed (${deletedCount} auth users deleted)\n`)

  // ── 2. Create auth users + profiles ────────────────────────────────────────
  console.log('👤 Creating users...')

  const ADMIN_NAME = 'Ivan Meister'
  const userIds: Record<string, string> = {}

  for (const p of players) {
    const email = toEmail(p.name)
    const username = toUsername(p.name)

    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password: 'password123',
      email_confirm: true,
      user_metadata: { display_name: p.name },
    })

    if (error) {
      console.error(`  ✗ ${p.name}: ${error.message}`)
      continue
    }

    const uid = data.user.id
    userIds[p.name] = uid

    await supabase.from('profiles').update({
      username,
      display_name: p.name,
      role: p.name === ADMIN_NAME ? 'admin' : 'member',
    }).eq('id', uid)

    if (p.name === ADMIN_NAME) {
      console.log(`  ✓ ${p.name} (admin)`)
    }
  }

  const adminId = userIds[ADMIN_NAME]
  const totalCreated = Object.keys(userIds).length
  console.log(`  ✓ ${totalCreated} users created (${ADMIN_NAME} is admin)\n`)

  // ── 2. Create weekly tournaments ───────────────────────────────────────────
  console.log('🏆 Creating tournaments...')

  const tournamentIds: string[] = []
  for (let week = 0; week < NUM_WEEKS; week++) {
    const weekNum = week + 1
    const { data, error } = await supabase
      .from('tournaments')
      .insert({
        title: `Weekly Tournament — Week ${weekNum}`,
        description: `Heriot-Watt Poker Society weekly tournament, Semester 2 Week ${weekNum}. £10 buy-in freezeout.`,
        scheduled_at: dates[week],
        location: 'Student Union',
        max_players: 30,
        buy_in: 10,
        status: 'completed' as const,
        created_by: adminId,
      })
      .select('id')
      .single()

    if (error) {
      console.error(`  ✗ Week ${weekNum}: ${error.message}`)
      tournamentIds.push('')
      continue
    }
    tournamentIds.push((data as { id: string }).id)
    console.log(`  ✓ Week ${weekNum} — ${dates[week].slice(0, 10)}`)
  }
  console.log()

  // ── 3. Blind structures ────────────────────────────────────────────────────
  console.log('♠️  Adding blind structures...')
  for (const tid of tournamentIds) {
    if (!tid) continue
    const levels = STD_BLINDS.map(l => ({ ...l, tournament_id: tid }))
    await supabase.from('blind_structures').insert(levels)
  }
  console.log(`  ✓ Blind structures added for ${tournamentIds.filter(Boolean).length} tournaments\n`)

  // ── 4. Compute per-player per-week points, then insert registrations + results
  console.log('📋 Recording registrations & results...')

  // Pre-compute per-week points for each player (streak-aware)
  const playerPoints = new Map<string, (number | null)[]>()
  for (const p of players) {
    const { perWeek } = computePlayerPoints(p.weeks)
    playerPoints.set(p.name, perWeek)
  }

  for (let week = 0; week < NUM_WEEKS; week++) {
    const tid = tournamentIds[week]
    if (!tid) continue

    const weekParticipants: { name: string; entry: string; points: number }[] = []
    for (const p of players) {
      const entry = p.weeks[week]
      if (!entry) continue
      const pts = playerPoints.get(p.name)?.[week] ?? 0
      weekParticipants.push({ name: p.name, entry, points: pts })
    }

    // Register all participants
    for (const pp of weekParticipants) {
      const uid = userIds[pp.name]
      if (!uid) continue
      await supabase.from('tournament_registrations').insert({
        tournament_id: tid,
        user_id: uid,
        status: 'registered',
      })
    }

    // Separate placed (P1–P9) from unplaced (P)
    const placed: { name: string; position: number; points: number }[] = []
    const unplaced: { name: string; points: number }[] = []

    for (const pp of weekParticipants) {
      const match = pp.entry.match(/^P(\d+)$/)
      if (match) {
        placed.push({ name: pp.name, position: parseInt(match[1]), points: pp.points })
      } else {
        unplaced.push({ name: pp.name, points: pp.points })
      }
    }

    placed.sort((a, b) => a.position - b.position)

    const totalPlayers = weekParticipants.length
    const prizePool = totalPlayers * 10
    const prizeSplits = [0.50, 0.30, 0.20]

    const results: { tournament_id: string; user_id: string; final_position: number; points_earned: number; prize: number }[] = []

    for (const p of placed) {
      const uid = userIds[p.name]
      if (!uid) continue
      const prize = p.position <= 3 ? Math.round(prizePool * (prizeSplits[p.position - 1] ?? 0)) : 0
      results.push({
        tournament_id: tid,
        user_id: uid,
        final_position: p.position,
        points_earned: p.points,
        prize,
      })
    }

    // Unplaced get positions after the last placed
    const maxPlacedPos = placed.length > 0 ? Math.max(...placed.map(p => p.position)) : 0
    let nextPos = maxPlacedPos + 1
    for (const u of unplaced) {
      const uid = userIds[u.name]
      if (!uid) continue
      results.push({
        tournament_id: tid,
        user_id: uid,
        final_position: nextPos++,
        points_earned: u.points,
        prize: 0,
      })
    }

    if (results.length > 0) {
      const { error } = await supabase.from('tournament_results').insert(results)
      if (error) console.error(`  ✗ Week ${week + 1} results: ${error.message}`)
    }

    await supabase.from('tournaments').update({
      prize_pool: prizePool,
      status: 'completed',
    }).eq('id', tid)

    console.log(`  ✓ Week ${week + 1}: ${weekParticipants.length} players, ${placed.length} placed`)
  }
  console.log()

  // ── 5. Leaderboard snapshots (computed from formula) ────────────────────────
  console.log('📊 Populating leaderboard...')

  for (const p of players) {
    const uid = userIds[p.name]
    if (!uid) continue

    const { total } = computePlayerPoints(p.weeks.slice(0, NUM_WEEKS))
    const tournamentsPlayed = p.weeks.slice(0, NUM_WEEKS).filter(w => w !== '').length
    let wins = 0
    let top3 = 0
    const positions: number[] = []

    for (let w = 0; w < NUM_WEEKS; w++) {
      const entry = p.weeks[w]
      if (!entry) continue
      const match = entry.match(/^P(\d+)$/)
      if (match) {
        const pos = parseInt(match[1])
        positions.push(pos)
        if (pos === 1) wins++
        if (pos <= 3) top3++
      }
    }

    const avgPosition = positions.length > 0
      ? Math.round((positions.reduce((a, b) => a + b, 0) / positions.length) * 100) / 100
      : null

    await supabase.from('leaderboard_snapshots').upsert({
      user_id: uid,
      total_points: total,
      tournaments_played: tournamentsPlayed,
      wins,
      top3_finishes: top3,
      avg_position: avgPosition,
    }, { onConflict: 'user_id' })
  }
  console.log(`  ✓ Leaderboard populated for ${players.length} players\n`)

  // ── 6. Loyalty streaks ─────────────────────────────────────────────────────
  console.log('🔥 Computing loyalty streaks...')

  for (const p of players) {
    const uid = userIds[p.name]
    if (!uid) continue

    let currentStreak = 0
    let longest = 0
    let lastTid: string | null = null

    // Walk weeks from oldest to newest
    for (let w = 0; w < NUM_WEEKS; w++) {
      if (p.weeks[w]) {
        currentStreak++
        longest = Math.max(longest, currentStreak)
        if (tournamentIds[w]) lastTid = tournamentIds[w]
      } else {
        currentStreak = 0
      }
    }

    await supabase.from('loyalty_streaks').upsert({
      user_id: uid,
      current_streak: currentStreak,
      longest_streak: longest,
      last_attended_tournament_id: lastTid,
    }, { onConflict: 'user_id' })
  }
  console.log('  ✓ Loyalty streaks computed\n')

  // ── 7. Rich feed: posts, comments, and reactions ───────────────────────────
  console.log('💬 Creating feed posts, comments & reactions...')

  // Active player names for authoring posts/comments
  const activeNames = players.filter(p => p.weeks.slice(0, NUM_WEEKS).some(w => w !== '')).map(p => p.name)
  function randomUid(names: string[] = activeNames): string | null {
    const n = names[Math.floor(Math.random() * names.length)]
    return userIds[n] ?? null
  }
  function shuffle<T>(arr: T[]): T[] { return [...arr].sort(() => Math.random() - 0.5) }

  // ── Society posts (from admin) ──────────────────────────────────────────
  const societyPosts = [
    { content: 'Welcome to the new Heriot-Watt Poker Society app! All tournament schedules, results, and rankings will now live here. Make sure you sign up and get your profile set up before the next event.', created_at: new Date(Date.UTC(2026, 0, 20, 12, 0, 0)).toISOString() },
    { content: 'Semester 2 weekly tournaments kick off this Tuesday at 6pm in the Student Union. £10 buy-in, freezeout format. New members welcome — no experience needed, just turn up and we\'ll teach you the ropes.', created_at: new Date(Date.UTC(2026, 0, 25, 14, 0, 0)).toISOString() },
    { content: 'Reminder: points are awarded for attendance, streaks, and final table finishes. Check the leaderboard page for a full breakdown of how the scoring works. Every week counts towards the end-of-season Grand Final!', created_at: new Date(Date.UTC(2026, 1, 5, 10, 0, 0)).toISOString() },
    { content: 'Massive turnout last night — 26 players for Week 3! Congratulations to Adwaidh for taking it down. Full results are up on the tournament page.', created_at: new Date(Date.UTC(2026, 1, 11, 9, 0, 0)).toISOString() },
    { content: 'Leaderboard update: Alexander Wickham has taken the lead after an incredible run of final table appearances. The top 5 is incredibly tight — one big result could change everything.', created_at: new Date(Date.UTC(2026, 1, 20, 15, 0, 0)).toISOString() },
    { content: 'Committee meeting this week — we\'re planning a Tag Team Tournament for Week 10. Pair up with a partner, share a chip stack, alternate every orbit. Details coming soon!', created_at: new Date(Date.UTC(2026, 2, 5, 12, 0, 0)).toISOString() },
    { content: 'Week 8 results are in. Congratulations to Alexander for taking down another one — that\'s a serious streak. Full standings updated on the leaderboard. See everyone next Tuesday for Week 9!', created_at: new Date(Date.UTC(2026, 2, 18, 22, 0, 0)).toISOString() },
    { content: 'Tag Team Tournament sign-ups are now open! March 31st, 6pm, Student Union. Grab a partner and register through the app. This is going to be a great one.', created_at: new Date(Date.UTC(2026, 2, 22, 11, 0, 0)).toISOString() },
  ]

  // ── Community posts (from various players) ───────────────────────────────
  const communityPosts = [
    { author: 'Brody Tocher', content: 'Anyone want to do some practice games before Tuesday? Happy to host a casual home game Thursday evening. Low stakes, just for fun. DM me if interested.', created_at: new Date(Date.UTC(2026, 1, 3, 19, 0, 0)).toISOString() },
    { author: 'Joseph Lee', content: 'Week 1 win let\'s gooo! Honestly was running hot the entire night but I\'ll take it. GG to everyone who played, was a really fun table.', created_at: new Date(Date.UTC(2026, 0, 28, 22, 30, 0)).toISOString() },
    { author: 'Callum Finnie', content: 'Hot take: stop open-limping from early position. Either raise or fold. I know it feels safe but you\'re just building a multiway pot out of position with a marginal hand. Your win rate will thank you.', created_at: new Date(Date.UTC(2026, 1, 8, 16, 0, 0)).toISOString() },
    { author: 'Felix Ainsley', content: 'The blind structure for these weekly tournaments is genuinely well designed. Enough play in the early levels to actually make decisions, but it speeds up at just the right time to force action. Whoever set it up — nice job.', created_at: new Date(Date.UTC(2026, 1, 12, 14, 0, 0)).toISOString() },
    { author: 'Oliver Ruiz', content: 'Just watched the WSOP Main Event final table replay. The river call on the second-to-last hand was absolutely brutal. That level of hand reading is what separates the pros from the rest of us.', created_at: new Date(Date.UTC(2026, 1, 16, 20, 0, 0)).toISOString() },
    { author: 'Lyall Mackie', content: 'Back to back wins in Weeks 6 and 7 feels unreal. I completely changed my approach to late tournament play — tighter ranges when short stacked, way more aggression in position. It\'s paying off.', created_at: new Date(Date.UTC(2026, 2, 11, 21, 0, 0)).toISOString() },
    { author: 'Ali Zakaria', content: 'Consistency is key. Been attending every week and the streak bonus really adds up. Even when I don\'t make the final table, those attendance points compound. Don\'t sleep on just showing up.', created_at: new Date(Date.UTC(2026, 2, 3, 13, 0, 0)).toISOString() },
    { author: 'Hayden Cook', content: 'Won Week 5 but then missed Week 6 because of an exam. Lost my streak bonus. Devastated. Don\'t be like me — plan your revision around poker, not the other way around.', created_at: new Date(Date.UTC(2026, 2, 1, 18, 0, 0)).toISOString() },
    { author: 'Daniel McAnulty', content: 'Is anyone else keeping notes on opponents between sessions? I started writing down tendencies and it\'s genuinely changed how I play against regulars. Highly recommend.', created_at: new Date(Date.UTC(2026, 1, 22, 11, 0, 0)).toISOString() },
    { author: 'Rannoch Fenwick', content: 'Finally cracked the top 15 on the leaderboard after a solid Week 8. The key was being more patient in the middle levels instead of trying to build a stack too early. Sometimes you just need to survive.', created_at: new Date(Date.UTC(2026, 2, 19, 10, 0, 0)).toISOString() },
    { author: 'Zac Tannahill', content: 'Week 2 was my peak. Won the whole thing. It\'s been downhill since but honestly I\'m just here for the vibes at this point. Best society on campus.', created_at: new Date(Date.UTC(2026, 1, 6, 23, 0, 0)).toISOString() },
    { author: 'Sam Gothard', content: 'Bubbled the final table AGAIN. 10th place is the most painful spot in poker. One more hand and I would have been in the points. Next week is my week, I can feel it.', created_at: new Date(Date.UTC(2026, 2, 15, 21, 30, 0)).toISOString() },
    { author: 'Danil Nikolaiesko', content: 'The leaderboard race is going to come down to the last few weeks. Anyone in the top 10 can realistically win it. Going to be a tense finish to the semester.', created_at: new Date(Date.UTC(2026, 2, 20, 17, 0, 0)).toISOString() },
    { author: 'Macallum Brown', content: 'Shoutout to the committee for running these events so smoothly every week. Tournament starts on time, blind clock is always perfect, and the atmosphere is great. Proper professional setup.', created_at: new Date(Date.UTC(2026, 2, 8, 15, 0, 0)).toISOString() },
    { author: 'Vaibhav Doddi', content: 'Three-betting light from the button has been my most profitable adjustment this semester. People just don\'t defend enough from the blinds. Try it — you\'ll be surprised how often you take it down pre.', created_at: new Date(Date.UTC(2026, 1, 25, 14, 30, 0)).toISOString() },
    { author: 'Ivan Meister', content: 'Tag Team Tournament is going to be class. Already got my partner sorted. Who else is signing up? Going to be a completely different dynamic to the usual freezeout.', created_at: new Date(Date.UTC(2026, 2, 23, 10, 0, 0)).toISOString() },
  ]

  // Insert all posts and collect their IDs
  const postIds: string[] = []
  const postAuthors: string[] = []

  for (const p of societyPosts) {
    const { data } = await supabase.from('posts').insert({
      author_id: adminId,
      content: p.content,
      post_type: 'society',
      created_at: p.created_at,
    }).select('id').single()
    if (data) { postIds.push((data as { id: string }).id); postAuthors.push(adminId) }
  }

  for (const p of communityPosts) {
    const uid = userIds[p.author]
    if (!uid) continue
    const { data } = await supabase.from('posts').insert({
      author_id: uid,
      content: p.content,
      post_type: 'community',
      created_at: p.created_at,
    }).select('id').single()
    if (data) { postIds.push((data as { id: string }).id); postAuthors.push(uid) }
  }

  console.log(`  ✓ ${postIds.length} posts created`)

  // ── Comments on posts (from various users) ─────────────────────────────
  const commentPool = [
    'Fully agree with this.',
    'Great point, couldn\'t have said it better.',
    'This is exactly why I love this society.',
    'See you there!',
    'Can\'t wait for this one.',
    'Good luck everyone!',
    'Solid advice, bookmarking this.',
    'Respect the grind.',
    'Facts.',
    'Let\'s go!',
    'Needed to hear this honestly.',
    'Big W.',
    'I need to start doing this.',
    'GG!',
    'This is the way.',
    'Next week is going to be huge.',
    'Absolutely. Consistency beats talent.',
    'The atmosphere is honestly unmatched.',
    'Still can\'t believe that hand.',
    'I\'m signing up right now.',
    'Who wants to partner up for tag team?',
    'My streak is at 6 weeks now, not stopping.',
    'Love this community.',
    'Best decision I made this year was joining poker soc.',
    'Someone teach me how to fold pre.',
    'I was there, what a game.',
    'The river card was criminal.',
    'Week 3 was the best night so far.',
    'I\'m coming for that top spot.',
    'Need a rematch ASAP.',
  ]

  let commentCount = 0
  for (let i = 0; i < postIds.length; i++) {
    const pid = postIds[i]
    // Each post gets 1–5 comments from random users (not the post author)
    const numComments = 1 + Math.floor(Math.random() * 5)
    const commenters = shuffle(activeNames).filter(n => userIds[n] !== postAuthors[i]).slice(0, numComments)

    for (const commenter of commenters) {
      const uid = userIds[commenter]
      if (!uid) continue
      const content = commentPool[Math.floor(Math.random() * commentPool.length)]
      await supabase.from('comments').insert({
        author_id: uid,
        parent_type: 'post',
        parent_id: pid,
        content,
      })
      commentCount++
    }
  }
  console.log(`  ✓ ${commentCount} comments added`)

  // ── Reactions on posts (from various users) ────────────────────────────
  const emojis = ['❤️', '👏', '🔥', '😂', '🤯', '♠️', '👍', '💪']
  let reactionCount = 0

  for (const pid of postIds) {
    // 2–8 random reactions per post
    const numReactions = 2 + Math.floor(Math.random() * 7)
    const reactors = shuffle(activeNames).slice(0, numReactions)
    const usedKeys = new Set<string>()

    for (const reactor of reactors) {
      const uid = userIds[reactor]
      if (!uid) continue
      const emoji = emojis[Math.floor(Math.random() * emojis.length)]
      const key = `${uid}-${emoji}`
      if (usedKeys.has(key)) continue
      usedKeys.add(key)

      const { error } = await supabase.from('reactions').insert({
        user_id: uid,
        parent_type: 'post',
        parent_id: pid,
        emoji,
      })
      if (!error) reactionCount++
    }
  }

  // Also add reactions on tournaments
  for (const tid of tournamentIds.filter(Boolean).slice(0, 5)) {
    const reactors = shuffle(activeNames).slice(0, 4 + Math.floor(Math.random() * 4))
    for (const reactor of reactors) {
      const uid = userIds[reactor]
      if (!uid) continue
      const emoji = emojis[Math.floor(Math.random() * emojis.length)]
      const { error } = await supabase.from('reactions').insert({
        user_id: uid,
        parent_type: 'tournament',
        parent_id: tid,
        emoji,
      })
      if (!error) reactionCount++
    }
  }

  console.log(`  ✓ ${reactionCount} reactions added\n`)

  // ── 8. Tag Team Tournament (upcoming, populated with participants) ─────────
  console.log('🤝 Creating Tag Team Tournament...')

  const tagTeamDate = new Date(Date.UTC(2026, 2, 31, 18, 0, 0)).toISOString() // Next Tuesday
  const { data: tagTeamData, error: tagTeamError } = await supabase
    .from('tournaments')
    .insert({
      title: 'Tag Team Tournament',
      description: 'Pair up with a partner and take on the table as a team! Partners alternate every orbit. Combined chip stack, shared glory. £10 buy-in per player.',
      scheduled_at: tagTeamDate,
      location: 'Student Union',
      max_players: 30,
      buy_in: 10,
      status: 'upcoming' as const,
      created_by: adminId,
    })
    .select('id')
    .single()

  if (tagTeamError) {
    console.error(`  ✗ Tag Team Tournament: ${tagTeamError.message}`)
  } else {
    const tagTeamId = (tagTeamData as { id: string }).id

    // Add blind structure
    const levels = STD_BLINDS.map(l => ({ ...l, tournament_id: tagTeamId }))
    await supabase.from('blind_structures').insert(levels)

    // Register all players who have attended at least one tournament
    const activePlayerNames = players.filter(p =>
      p.weeks.slice(0, NUM_WEEKS).some(w => w !== '')
    )
    let registered = 0
    for (const p of activePlayerNames) {
      const uid = userIds[p.name]
      if (!uid) continue
      await supabase.from('tournament_registrations').insert({
        tournament_id: tagTeamId,
        user_id: uid,
        status: 'registered',
      })
      registered++
    }
    console.log(`  ✓ Tag Team Tournament — ${tagTeamDate.slice(0, 10)}, ${registered} participants registered\n`)
  }

  // ── Done ───────────────────────────────────────────────────────────────────
  console.log('✅ Seed complete!\n')
  console.log('Test accounts (password: password123):')
  console.log(`  Admin:  ${toEmail(ADMIN_NAME)}`)
  console.log(`  Member: ${toEmail(players[0].name)}`)
  console.log(`\n  All ${totalCreated} users have password: password123`)
}

main().catch(e => { console.error(e); process.exit(1) })
