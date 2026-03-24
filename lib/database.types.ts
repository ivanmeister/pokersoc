export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          username: string
          display_name: string | null
          avatar_url: string | null
          bio: string | null
          role: 'member' | 'admin'
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          username: string
          display_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          role?: 'member' | 'admin'
          created_at?: string
          updated_at?: string
        }
        Update: {
          username?: string
          display_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          role?: 'member' | 'admin'
          updated_at?: string
        }
      }
      tournaments: {
        Row: {
          id: string
          created_by: string | null
          title: string
          description: string | null
          scheduled_at: string
          location: string | null
          max_players: number | null
          buy_in: number
          status: 'upcoming' | 'live' | 'completed' | 'cancelled'
          cover_image_url: string | null
          prize_pool: number | null
          places_paid: number | null
          prize_places: number[] | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          created_by?: string | null
          title: string
          description?: string | null
          scheduled_at: string
          location?: string | null
          max_players?: number | null
          buy_in?: number
          status?: 'upcoming' | 'live' | 'completed' | 'cancelled'
          cover_image_url?: string | null
          prize_pool?: number | null
          places_paid?: number | null
          prize_places?: number[] | null
        }
        Update: {
          title?: string
          description?: string | null
          scheduled_at?: string
          location?: string | null
          max_players?: number | null
          buy_in?: number
          status?: 'upcoming' | 'live' | 'completed' | 'cancelled'
          cover_image_url?: string | null
          prize_pool?: number | null
          places_paid?: number | null
          prize_places?: number[] | null
          updated_at?: string
        }
      }
      tournament_registrations: {
        Row: {
          id: string
          tournament_id: string
          user_id: string
          status: 'registered' | 'waitlisted' | 'cancelled'
          registered_at: string
        }
        Insert: {
          id?: string
          tournament_id: string
          user_id: string
          status?: 'registered' | 'waitlisted' | 'cancelled'
        }
        Update: {
          status?: 'registered' | 'waitlisted' | 'cancelled'
        }
      }
      tournament_results: {
        Row: {
          id: string
          tournament_id: string
          user_id: string
          final_position: number | null
          chips_at_bust: number | null
          prize: number
          points_earned: number // numeric — supports 0.25 increments from streak bonuses
          created_at: string
        }
        Insert: {
          id?: string
          tournament_id: string
          user_id: string
          final_position?: number | null
          chips_at_bust?: number | null
          prize?: number
          points_earned?: number // numeric
        }
        Update: {
          final_position?: number | null
          chips_at_bust?: number | null
          prize?: number
          points_earned?: number // numeric
        }
      }
      blind_structures: {
        Row: {
          id: string
          tournament_id: string
          level_number: number
          small_blind: number
          big_blind: number
          ante: number
          duration_minutes: number
          is_break: boolean
        }
        Insert: {
          id?: string
          tournament_id: string
          level_number: number
          small_blind: number
          big_blind: number
          ante?: number
          duration_minutes?: number
          is_break?: boolean
        }
        Update: {
          level_number?: number
          small_blind?: number
          big_blind?: number
          ante?: number
          duration_minutes?: number
          is_break?: boolean
        }
      }
      live_tournament_state: {
        Row: {
          id: string
          tournament_id: string
          current_level: number
          level_started_at: string
          is_paused: boolean
          paused_at: string | null
          remaining_seconds: number | null
          players_remaining: number
          total_entries: number
          total_chips: number
          rebuys: number
          late_entries: number
          updated_at: string
        }
        Insert: {
          id?: string
          tournament_id: string
          current_level?: number
          level_started_at?: string
          is_paused?: boolean
          paused_at?: string | null
          remaining_seconds?: number | null
          players_remaining?: number
          total_entries?: number
          total_chips?: number
          rebuys?: number
          late_entries?: number
        }
        Update: {
          current_level?: number
          level_started_at?: string
          is_paused?: boolean
          paused_at?: string | null
          remaining_seconds?: number | null
          players_remaining?: number
          total_entries?: number
          total_chips?: number
          rebuys?: number
          late_entries?: number
          updated_at?: string
        }
      }
      posts: {
        Row: {
          id: string
          author_id: string
          tournament_id: string | null
          content: string
          image_url: string | null
          post_type: 'community' | 'society'
          tags: string[]
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          author_id: string
          tournament_id?: string | null
          content: string
          image_url?: string | null
          post_type?: 'community' | 'society'
          tags?: string[]
        }
        Update: {
          content?: string
          image_url?: string | null
          post_type?: 'community' | 'society'
          tags?: string[]
          updated_at?: string
        }
      }
      comments: {
        Row: {
          id: string
          author_id: string
          parent_type: 'post' | 'tournament'
          parent_id: string
          content: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          author_id: string
          parent_type: 'post' | 'tournament'
          parent_id: string
          content: string
        }
        Update: {
          content?: string
          updated_at?: string
        }
      }
      reactions: {
        Row: {
          id: string
          user_id: string
          parent_type: 'post' | 'tournament' | 'comment'
          parent_id: string
          emoji: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          parent_type: 'post' | 'tournament' | 'comment'
          parent_id: string
          emoji: string
        }
        Update: never
      }
      loyalty_streaks: {
        Row: {
          id: string
          user_id: string
          current_streak: number
          longest_streak: number
          last_attended_tournament_id: string | null
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          current_streak?: number
          longest_streak?: number
          last_attended_tournament_id?: string | null
        }
        Update: {
          current_streak?: number
          longest_streak?: number
          last_attended_tournament_id?: string | null
          updated_at?: string
        }
      }
      leaderboard_snapshots: {
        Row: {
          id: string
          user_id: string
          total_points: number
          tournaments_played: number
          wins: number
          top3_finishes: number
          avg_position: number | null
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          total_points?: number
          tournaments_played?: number
          wins?: number
          top3_finishes?: number
          avg_position?: number | null
        }
        Update: {
          total_points?: number
          tournaments_played?: number
          wins?: number
          top3_finishes?: number
          avg_position?: number | null
          updated_at?: string
        }
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}

export type Profile = Database['public']['Tables']['profiles']['Row']
export type Tournament = Database['public']['Tables']['tournaments']['Row']
export type TournamentRegistration = Database['public']['Tables']['tournament_registrations']['Row']
export type TournamentResult = Database['public']['Tables']['tournament_results']['Row']
export type BlindStructure = Database['public']['Tables']['blind_structures']['Row']
export type LiveTournamentState = Database['public']['Tables']['live_tournament_state']['Row']
export type Post = Database['public']['Tables']['posts']['Row']
export type Comment = Database['public']['Tables']['comments']['Row']
export type Reaction = Database['public']['Tables']['reactions']['Row']
export type LoyaltyStreak = Database['public']['Tables']['loyalty_streaks']['Row']
export type LeaderboardSnapshot = Database['public']['Tables']['leaderboard_snapshots']['Row']
