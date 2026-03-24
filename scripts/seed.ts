/**
 * Seed script — populates the PokerSoc database with realistic fake data.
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

// ── Helpers ──────────────────────────────────────────────────────────────────
function daysAgo(n: number) {
  const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString()
}
function daysFromNow(n: number) {
  const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString()
}
function hoursAgo(n: number) {
  return new Date(Date.now() - n * 3_600_000).toISOString()
}
function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)] }
function shuffle<T>(arr: T[]): T[] { return [...arr].sort(() => Math.random() - 0.5) }

// ── Member Data ──────────────────────────────────────────────────────────────
const MEMBERS = [
  { display_name: 'James Hartley',    email: 'james.hartley@pokersoc.dev',    username: 'james_h' },
  { display_name: 'Sophie Turner',    email: 'sophie.turner@pokersoc.dev',     username: 'sophie_t' },
  { display_name: 'Marcus Webb',      email: 'marcus.webb@pokersoc.dev',       username: 'marcus_w' },
  { display_name: 'Priya Sharma',     email: 'priya.sharma@pokersoc.dev',      username: 'priya_s' },
  { display_name: 'Callum Reid',      email: 'callum.reid@pokersoc.dev',       username: 'callum_r' },
  { display_name: 'Olivia Chen',      email: 'olivia.chen@pokersoc.dev',       username: 'olivia_c' },
  { display_name: 'Daniel Okafor',    email: 'daniel.okafor@pokersoc.dev',     username: 'daniel_o' },
  { display_name: 'Isla Mackenzie',   email: 'isla.mackenzie@pokersoc.dev',    username: 'isla_m' },
  { display_name: 'Ryan Patel',       email: 'ryan.patel@pokersoc.dev',        username: 'ryan_p' },
  { display_name: 'Emma Fitzgerald',  email: 'emma.fitzgerald@pokersoc.dev',   username: 'emma_f' },
  { display_name: 'Tom Blackwood',    email: 'tom.blackwood@pokersoc.dev',     username: 'tom_b' },
  { display_name: 'Chloe Nguyen',     email: 'chloe.nguyen@pokersoc.dev',      username: 'chloe_n' },
  { display_name: 'Aidan Walsh',      email: 'aidan.walsh@pokersoc.dev',       username: 'aidan_w' },
  { display_name: 'Natasha Price',    email: 'natasha.price@pokersoc.dev',     username: 'natasha_p' },
  { display_name: 'Leo Fontaine',     email: 'leo.fontaine@pokersoc.dev',      username: 'leo_f' },
]

// First two members will be admins
const ADMIN_EMAILS = new Set([MEMBERS[0].email, MEMBERS[1].email])

// ── Standard Blind Structure ─────────────────────────────────────────────────
const STD_BLINDS = [
  { level_number: 1,  small_blind: 25,   big_blind: 50,   ante: 0,   duration_minutes: 20 },
  { level_number: 2,  small_blind: 50,   big_blind: 100,  ante: 0,   duration_minutes: 20 },
  { level_number: 3,  small_blind: 75,   big_blind: 150,  ante: 25,  duration_minutes: 20 },
  { level_number: 4,  small_blind: 100,  big_blind: 200,  ante: 25,  duration_minutes: 20 },
  { level_number: 5,  small_blind: 150,  big_blind: 300,  ante: 50,  duration_minutes: 15 },
  { level_number: 6,  small_blind: 200,  big_blind: 400,  ante: 50,  duration_minutes: 15 },
  { level_number: 7,  small_blind: 300,  big_blind: 600,  ante: 100, duration_minutes: 15 },
  { level_number: 8,  small_blind: 400,  big_blind: 800,  ante: 100, duration_minutes: 15 },
  { level_number: 9,  small_blind: 600,  big_blind: 1200, ante: 200, duration_minutes: 12 },
  { level_number: 10, small_blind: 800,  big_blind: 1600, ante: 200, duration_minutes: 12 },
  { level_number: 11, small_blind: 1000, big_blind: 2000, ante: 300, duration_minutes: 12 },
  { level_number: 12, small_blind: 1500, big_blind: 3000, ante: 500, duration_minutes: 10 },
]

// ── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  console.log('🃏 Seeding PokerSoc database...\n')

  // ── 1. Create auth users + profiles ────────────────────────────────────────
  console.log('👤 Creating users...')
  const userIds: Record<string, string> = {}

  for (const m of MEMBERS) {
    const { data, error } = await supabase.auth.admin.createUser({
      email: m.email,
      password: 'password123',
      email_confirm: true,
      user_metadata: { display_name: m.display_name },
    })

    if (error) {
      if (error.message.includes('already been registered')) {
        // User exists — fetch their id
        const { data: existing } = await supabase
          .from('profiles')
          .select('id')
          .eq('username', m.username)
          .single()
        if (existing) { userIds[m.email] = (existing as { id: string }).id; continue }
      }
      console.error(`  ✗ ${m.email}: ${error.message}`)
      continue
    }

    const uid = data.user.id
    userIds[m.email] = uid

    // Override the auto-generated username/display_name from trigger
    await supabase.from('profiles').update({
      username: m.username,
      display_name: m.display_name,
      bio: pick([
        'All in or fold — there is no try.',
        'Live to bluff another day.',
        'The cards speak for themselves.',
        'Patience is the real skill.',
        'Every hand is a new opportunity.',
        null, null,
      ]),
      role: ADMIN_EMAILS.has(m.email) ? 'admin' : 'member',
    }).eq('id', uid)

    console.log(`  ✓ ${m.display_name} (${ADMIN_EMAILS.has(m.email) ? 'admin' : 'member'})`)
  }

  const adminId = userIds[MEMBERS[0].email]
  const allIds  = Object.values(userIds).filter(Boolean)

  if (allIds.length === 0) { console.error('No users created — aborting.'); process.exit(1) }

  // ── 2. Tournaments ──────────────────────────────────────────────────────────
  console.log('\n🏆 Creating tournaments...')

  const tournaments = [
    {
      title: 'Freshers Freezeout',
      description: 'The annual welcome tournament for new members. No experience needed — just show up and play. Winner takes the trophy home for the year.',
      scheduled_at: daysAgo(90),
      location: 'Student Union — Room 3B',
      max_players: 20,
      buy_in: 5,
      status: 'completed',
    },
    {
      title: 'Winter Series — Event 1',
      description: 'Kick off the winter series with a classic freezeout. Starting stacks of 10,000 chips. 15-minute blind levels to start.',
      scheduled_at: daysAgo(60),
      location: 'Student Union — Main Hall',
      max_players: 24,
      buy_in: 10,
      status: 'completed',
    },
    {
      title: 'Winter Series — Event 2 (Rebuy)',
      description: 'Our first rebuy tournament of the year. One add-on available at the end of the rebuy period. Prize pool grows with every entry.',
      scheduled_at: daysAgo(35),
      location: 'Student Union — Main Hall',
      max_players: 30,
      buy_in: 10,
      status: 'completed',
    },
    {
      title: 'Valentines Day Shootout',
      description: 'One-on-one heads up brackets — single elimination. Pairs drawn randomly. Fastest format of the year.',
      scheduled_at: daysAgo(14),
      location: 'Common Room, Floor 2',
      max_players: 16,
      buy_in: 5,
      status: 'completed',
    },
    {
      title: 'Spring Championship',
      description: 'The biggest buy-in of the year. Deep stacks (20,000 chips), slow blind structure. This one separates the students from the sharks.',
      scheduled_at: new Date().toISOString(),
      location: 'Student Union — Main Hall',
      max_players: 20,
      buy_in: 20,
      status: 'live',
    },
    {
      title: 'Bounty Hunter Special',
      description: 'Each player has a £3 bounty on their head. Knock someone out, collect their bounty. Last one standing takes the main prize.',
      scheduled_at: daysFromNow(14),
      location: 'Student Union — Room 3B',
      max_players: 24,
      buy_in: 10,
      status: 'upcoming',
    },
    {
      title: 'End of Year Grand Final',
      description: 'Invitation only — top 12 players from this year\'s leaderboard qualify automatically. The culmination of the whole season.',
      scheduled_at: daysFromNow(42),
      location: 'Student Union — Main Hall',
      max_players: 12,
      buy_in: 0,
      status: 'upcoming',
    },
  ]

  const tournamentIds: string[] = []
  for (const t of tournaments) {
    const { data, error } = await supabase
      .from('tournaments')
      .insert({ ...t, created_by: adminId })
      .select('id')
      .single()

    if (error) { console.error(`  ✗ ${t.title}: ${error.message}`); continue }
    tournamentIds.push((data as { id: string }).id)
    console.log(`  ✓ ${t.title} (${t.status})`)
  }

  // ── 3. Blind Structures ──────────────────────────────────────────────────────
  console.log('\n♠️  Adding blind structures...')
  for (const tid of tournamentIds) {
    const levels = STD_BLINDS.map(l => ({ ...l, tournament_id: tid }))
    const { error } = await supabase.from('blind_structures').insert(levels)
    if (error) console.error(`  ✗ blind structure for ${tid}: ${error.message}`)
  }
  console.log(`  ✓ Blind structures added for all ${tournamentIds.length} tournaments`)

  // ── 4. Registrations ─────────────────────────────────────────────────────────
  console.log('\n📋 Registering players...')

  // Completed tournaments — all players attended
  const completedCount = 4
  for (let i = 0; i < completedCount; i++) {
    const tid = tournamentIds[i]
    const players = shuffle(allIds).slice(0, 10 + Math.floor(Math.random() * 5))
    for (const uid of players) {
      await supabase.from('tournament_registrations').insert({
        tournament_id: tid, user_id: uid, status: 'registered',
      })
    }
  }

  // Live tournament — everyone registered
  const liveTid = tournamentIds[4]
  for (const uid of allIds) {
    await supabase.from('tournament_registrations').insert({
      tournament_id: liveTid, user_id: uid, status: 'registered',
    })
  }

  // Upcoming — partial registrations
  const upcoming1 = tournamentIds[5]
  const upcoming2 = tournamentIds[6]
  for (const uid of shuffle(allIds).slice(0, 8)) {
    await supabase.from('tournament_registrations').insert({
      tournament_id: upcoming1, user_id: uid, status: 'registered',
    })
  }
  for (const uid of shuffle(allIds).slice(0, 5)) {
    await supabase.from('tournament_registrations').insert({
      tournament_id: upcoming2, user_id: uid, status: 'registered',
    })
  }
  console.log('  ✓ Registrations created')

  // ── 5. Tournament Results (completed tournaments) ────────────────────────────
  console.log('\n🥇 Recording tournament results...')

  const pointsForPosition = [100, 70, 50, 35, 25, 20, 15, 12, 10, 8, 6, 5, 4, 3, 2]
  const buyIns = [5, 10, 10, 5]
  const prizeSplits = [
    [0.50, 0.30, 0.20],
    [0.50, 0.30, 0.20],
    [0.55, 0.28, 0.17],
    [0.60, 0.40],
  ]

  for (let i = 0; i < completedCount; i++) {
    const tid = tournamentIds[i]
    const { data: regs } = await supabase
      .from('tournament_registrations')
      .select('user_id')
      .eq('tournament_id', tid)
      .eq('status', 'registered')

    const players = shuffle((regs ?? []).map((r: { user_id: string }) => r.user_id))
    const prizePool = players.length * buyIns[i]
    const splits = prizeSplits[i]

    const results = players.map((uid, idx) => {
      const pos = idx + 1
      const splitIdx = pos - 1
      const prize = splitIdx < splits.length ? Math.round(prizePool * splits[splitIdx]) : 0
      return {
        tournament_id: tid,
        user_id: uid,
        final_position: pos,
        points_earned: pointsForPosition[idx] ?? 1,
        prize,
      }
    })

    const { error } = await supabase.from('tournament_results').insert(results)
    if (error) console.error(`  ✗ results for tournament ${i + 1}: ${error.message}`)
    else console.log(`  ✓ Tournament ${i + 1}: ${players.length} results recorded`)

    // Mark completed
    await supabase.from('tournaments').update({ status: 'completed' }).eq('id', tid)
  }

  // ── 6. Live Tournament State ──────────────────────────────────────────────────
  console.log('\n🔴 Setting up live tournament state...')
  const totalChips = allIds.length * 20000
  await supabase.from('live_tournament_state').insert({
    tournament_id: liveTid,
    current_level: 3,
    level_started_at: hoursAgo(0.2),
    is_paused: false,
    players_remaining: Math.floor(allIds.length * 0.7),
    total_entries: allIds.length,
    total_chips: totalChips,
  })
  console.log('  ✓ Live state created (level 3, in progress)')

  // ── 7. Leaderboard + Streaks (computed from results) ──────────────────────────
  console.log('\n📊 Computing leaderboard...')

  const { data: allResults } = await supabase
    .from('tournament_results')
    .select('user_id, final_position, points_earned, tournament_id')

  const stats: Record<string, { points: number; played: number; wins: number; top3: number; positions: number[] }> = {}

  for (const r of (allResults ?? []) as { user_id: string; final_position: number; points_earned: number }[]) {
    if (!stats[r.user_id]) stats[r.user_id] = { points: 0, played: 0, wins: 0, top3: 0, positions: [] }
    stats[r.user_id].points += r.points_earned
    stats[r.user_id].played += 1
    if (r.final_position === 1) stats[r.user_id].wins += 1
    if (r.final_position <= 3) stats[r.user_id].top3 += 1
    stats[r.user_id].positions.push(r.final_position)
  }

  for (const [uid, s] of Object.entries(stats)) {
    const avgPos = s.positions.reduce((a, b) => a + b, 0) / s.positions.length
    await supabase.from('leaderboard_snapshots').upsert({
      user_id: uid,
      total_points: s.points,
      tournaments_played: s.played,
      wins: s.wins,
      top3_finishes: s.top3,
      avg_position: Math.round(avgPos * 100) / 100,
    }, { onConflict: 'user_id' })
  }
  console.log(`  ✓ Leaderboard updated for ${Object.keys(stats).length} players`)

  // ── 8. Loyalty Streaks ─────────────────────────────────────────────────────────
  console.log('\n🔥 Computing loyalty streaks...')

  // Simple approach: count consecutive tournaments attended (from oldest to newest completed)
  const completedTids = tournamentIds.slice(0, completedCount)

  for (const uid of allIds) {
    let streak = 0
    let longest = 0
    let lastTid: string | null = null

    for (const tid of completedTids) {
      const { data } = await supabase
        .from('tournament_results')
        .select('id')
        .eq('tournament_id', tid)
        .eq('user_id', uid)
        .single()

      if (data) {
        streak++
        longest = Math.max(longest, streak)
        lastTid = tid
      } else {
        streak = 0
      }
    }

    await supabase.from('loyalty_streaks').upsert({
      user_id: uid,
      current_streak: streak,
      longest_streak: longest,
      last_attended_tournament_id: lastTid,
    }, { onConflict: 'user_id' })
  }
  console.log('  ✓ Loyalty streaks computed')

  // ── 9. Social Feed Posts ──────────────────────────────────────────────────────
  console.log('\n💬 Creating social feed posts...')

  const societyPosts = [
    {
      content: '🃏 Welcome to the new PokerSoc app! All tournament schedules, results, and rankings will now live here. Make sure you\'ve signed up and got your profile set up before the next event.',
      post_type: 'society',
      created_at: daysAgo(30),
    },
    {
      content: `Results from the Winter Series Event 2 are in! Huge congratulations to ${MEMBERS[0].display_name} for taking it down in dominating fashion. Full standings on the tournament page.`,
      post_type: 'society',
      created_at: daysAgo(34),
    },
    {
      content: '📅 SAVE THE DATE: Spring Championship is happening on campus this weekend. Buy-in is £20, deep stacks, slow structure. This is the one you\'ve been training for. Registration closes Thursday.',
      post_type: 'society',
      created_at: daysAgo(7),
    },
    {
      content: '🏆 Leaderboard update: only 6 weeks left in the regular season before the Grand Final qualifications are locked in. Top 12 earn their seat automatically — check where you stand!',
      post_type: 'society',
      created_at: daysAgo(10),
    },
  ]

  const communityPosts = [
    {
      author: MEMBERS[2],
      content: 'Anyone up for some practice sessions before the Spring Championship? Happy to organise a low stakes home game this Thursday evening if there\'s interest.',
      created_at: daysAgo(5),
    },
    {
      author: MEMBERS[4],
      content: 'Just watched the WSOP Main Event final table — the river call on hand 47 was absolutely brutal. That level of hand reading is what separates the good from the great.',
      created_at: daysAgo(8),
    },
    {
      author: MEMBERS[6],
      content: 'Hot tip: stop limping UTG. I know it feels safe but you\'re just bloating the pot out of position with a hand you\'re not confident about. Raise or fold.',
      created_at: daysAgo(12),
    },
    {
      author: MEMBERS[9],
      content: 'Finally made my first final table last tournament!! Busted in 4th when my AK lost to pocket 7s but honestly so happy with how I played. Roll on the next one.',
      created_at: daysAgo(33),
    },
    {
      author: MEMBERS[11],
      content: 'The blind structure for the Spring Championship looks really well designed. Plenty of play early, the levels accelerate at just the right time. Should make for a great day.',
      created_at: daysAgo(4),
    },
    {
      author: MEMBERS[3],
      content: 'Reminder to actually study your opponents, not just your cards. I\'ve been keeping notes between sessions and it\'s genuinely changed how I play.',
      created_at: daysAgo(20),
    },
    {
      author: MEMBERS[7],
      content: 'Who else instinctively checks their hole cards twice even when they already know what they are? Just me? Cool cool.',
      created_at: daysAgo(2),
    },
    {
      author: MEMBERS[13],
      content: 'Three-bet or fold pre-flop has genuinely been the most impactful adjustment I\'ve made this term. Limping into too many pots was killing my stack early.',
      created_at: daysAgo(16),
    },
  ]

  const postIds: string[] = []

  // Society posts (by admin)
  for (const p of societyPosts) {
    const { data } = await supabase.from('posts').insert({
      author_id: adminId,
      content: p.content,
      post_type: p.post_type,
      created_at: p.created_at,
    }).select('id').single()
    if (data) postIds.push((data as { id: string }).id)
  }

  // Community posts
  for (const p of communityPosts) {
    const uid = userIds[p.author.email]
    if (!uid) continue
    const { data } = await supabase.from('posts').insert({
      author_id: uid,
      content: p.content,
      post_type: 'community',
      created_at: p.created_at,
    }).select('id').single()
    if (data) postIds.push((data as { id: string }).id)
  }

  console.log(`  ✓ ${postIds.length} posts created`)

  // ── 10. Comments ────────────────────────────────────────────────────────────────
  console.log('\n💬 Adding comments...')

  const commentTemplates = [
    'Fully agree with this 👍',
    'Great point, couldn\'t have said it better.',
    'This is exactly why I love this society.',
    'Let\'s gooo 🔥',
    'See you there!',
    'Can\'t wait for this one.',
    'Good luck everyone!',
    'This aged well 😅',
    'First time seeing this, very useful.',
    'Solid advice, bookmarking this.',
  ]

  let commentCount = 0
  for (const pid of postIds.slice(0, 8)) {
    const commenters = shuffle(allIds).slice(0, Math.floor(Math.random() * 4) + 1)
    for (const uid of commenters) {
      await supabase.from('comments').insert({
        author_id: uid,
        parent_type: 'post',
        parent_id: pid,
        content: pick(commentTemplates),
      })
      commentCount++
    }
  }
  console.log(`  ✓ ${commentCount} comments added`)

  // ── 11. Reactions ────────────────────────────────────────────────────────────────
  console.log('\n❤️  Adding reactions...')

  const emojis = ['❤️', '👏', '🔥', '😂', '🤯', '♠️']
  let reactionCount = 0

  for (const pid of postIds) {
    const reactors = shuffle(allIds).slice(0, Math.floor(Math.random() * 8) + 2)
    const used = new Set<string>()
    for (const uid of reactors) {
      const emoji = pick(emojis)
      const key = `${uid}-${emoji}`
      if (used.has(key)) continue
      used.add(key)
      const { error } = await supabase.from('reactions').insert({
        user_id: uid, parent_type: 'post', parent_id: pid, emoji,
      })
      if (!error) reactionCount++
    }
  }

  // Reactions on tournaments
  for (const tid of tournamentIds.slice(0, 3)) {
    const reactors = shuffle(allIds).slice(0, 5)
    for (const uid of reactors) {
      await supabase.from('reactions').insert({
        user_id: uid, parent_type: 'tournament', parent_id: tid, emoji: pick(emojis),
      }).then(() => reactionCount++)
    }
  }

  console.log(`  ✓ ${reactionCount} reactions added`)

  // ── Done ─────────────────────────────────────────────────────────────────────
  console.log('\n✅ Seed complete!\n')
  console.log('Test accounts (password: password123):')
  console.log(`  Admin:  ${MEMBERS[0].email}`)
  console.log(`  Admin:  ${MEMBERS[1].email}`)
  console.log(`  Member: ${MEMBERS[2].email}`)
  console.log(`  Member: ${MEMBERS[4].email}`)
}

main().catch(e => { console.error(e); process.exit(1) })
