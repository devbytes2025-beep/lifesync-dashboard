export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      affirmations: {
        Row: {
          category: string
          created_at: string
          id: string
          is_active: boolean
          text: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          id?: string
          is_active?: boolean
          text: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          is_active?: boolean
          text?: string
        }
        Relationships: []
      }
      badges: {
        Row: {
          created_at: string
          description: string
          icon: string
          id: string
          name: string
          requirement_type: string
          requirement_value: number
          xp_reward: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          icon: string
          id?: string
          name: string
          requirement_type: string
          requirement_value?: number
          xp_reward?: number
        }
        Update: {
          created_at?: string
          description?: string
          icon?: string
          id?: string
          name?: string
          requirement_type?: string
          requirement_value?: number
          xp_reward?: number
        }
        Relationships: []
      }
      challenge_daily_marks: {
        Row: {
          challenge_id: string
          created_at: string
          id: string
          mark_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          challenge_id: string
          created_at?: string
          id?: string
          mark_date?: string
          user_id: string
        }
        Update: {
          challenge_id?: string
          created_at?: string
          id?: string
          mark_date?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_daily_marks_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      challenge_tasks: {
        Row: {
          challenge_id: string
          created_at: string
          id: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          challenge_id: string
          created_at?: string
          id?: string
          task_id: string
        }
        Update: {
          challenge_id?: string
          created_at?: string
          id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_tasks_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "challenge_tasks_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      challenges: {
        Row: {
          created_at: string
          description: string | null
          duration: Database["public"]["Enums"]["challenge_duration"]
          end_date: string
          id: string
          is_locked: boolean
          name: string
          progress: number | null
          rescues_allowed: number | null
          rescues_used: number | null
          start_date: string
          status: Database["public"]["Enums"]["challenge_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          duration?: Database["public"]["Enums"]["challenge_duration"]
          end_date: string
          id?: string
          is_locked?: boolean
          name: string
          progress?: number | null
          rescues_allowed?: number | null
          rescues_used?: number | null
          start_date?: string
          status?: Database["public"]["Enums"]["challenge_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          duration?: Database["public"]["Enums"]["challenge_duration"]
          end_date?: string
          id?: string
          is_locked?: boolean
          name?: string
          progress?: number | null
          rescues_allowed?: number | null
          rescues_used?: number | null
          start_date?: string
          status?: Database["public"]["Enums"]["challenge_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      diary_entries: {
        Row: {
          content: string
          created_at: string
          emoji: string | null
          entry_date: string
          id: string
          subject: string
          updated_at: string
          user_id: string
          voice_note_url: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          emoji?: string | null
          entry_date?: string
          id?: string
          subject: string
          updated_at?: string
          user_id: string
          voice_note_url?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          emoji?: string | null
          entry_date?: string
          id?: string
          subject?: string
          updated_at?: string
          user_id?: string
          voice_note_url?: string | null
        }
        Relationships: []
      }
      diary_images: {
        Row: {
          created_at: string
          entry_id: string
          id: string
          image_url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entry_id: string
          id?: string
          image_url: string
        }
        Update: {
          created_at?: string
          entry_id?: string
          id?: string
          image_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "diary_images_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "diary_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          category: Database["public"]["Enums"]["expense_category"]
          created_at: string
          description: string | null
          expense_date: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: Database["public"]["Enums"]["expense_category"]
          created_at?: string
          description?: string | null
          expense_date?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          category?: Database["public"]["Enums"]["expense_category"]
          created_at?: string
          description?: string | null
          expense_date?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      goal_templates: {
        Row: {
          category: string
          created_at: string
          description: string | null
          icon: string | null
          id: string
          is_active: boolean
          name: string
          suggested_duration: string | null
          task_type: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          name: string
          suggested_duration?: string | null
          task_type?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          name?: string
          suggested_duration?: string | null
          task_type?: string
        }
        Relationships: []
      }
      moods: {
        Row: {
          created_at: string
          id: string
          mood: Database["public"]["Enums"]["mood_type"]
          mood_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          mood: Database["public"]["Enums"]["mood_type"]
          mood_date?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          mood?: Database["public"]["Enums"]["mood_type"]
          mood_date?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          dark_mode: boolean | null
          date_of_birth: string | null
          email: string
          gender: string | null
          id: string
          notifications_enabled: boolean | null
          sound_enabled: boolean | null
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          dark_mode?: boolean | null
          date_of_birth?: string | null
          email: string
          gender?: string | null
          id: string
          notifications_enabled?: boolean | null
          sound_enabled?: boolean | null
          updated_at?: string
          username: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          dark_mode?: boolean | null
          date_of_birth?: string | null
          email?: string
          gender?: string | null
          id?: string
          notifications_enabled?: boolean | null
          sound_enabled?: boolean | null
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      proof_images: {
        Row: {
          caption: string | null
          category: string | null
          created_at: string
          id: string
          image_url: string
          likes: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          category?: string | null
          created_at?: string
          id?: string
          image_url: string
          likes?: number | null
          user_id: string
        }
        Update: {
          caption?: string | null
          category?: string | null
          created_at?: string
          id?: string
          image_url?: string
          likes?: number | null
          user_id?: string
        }
        Relationships: []
      }
      season_xp: {
        Row: {
          created_at: string
          id: string
          season_id: string
          updated_at: string
          user_id: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          season_id: string
          updated_at?: string
          user_id: string
          xp?: number
        }
        Update: {
          created_at?: string
          id?: string
          season_id?: string
          updated_at?: string
          user_id?: string
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "season_xp_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      seasons: {
        Row: {
          created_at: string
          ends_on: string
          id: string
          is_active: boolean
          name: string
          starts_on: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_on: string
          id?: string
          is_active?: boolean
          name: string
          starts_on: string
        }
        Update: {
          created_at?: string
          ends_on?: string
          id?: string
          is_active?: boolean
          name?: string
          starts_on?: string
        }
        Relationships: []
      }
      seo_alerts: {
        Row: {
          alert_type: string
          created_at: string
          id: string
          message: string
          metadata: NonNullable<Json>
          resolved: boolean
          resolved_at: string | null
          severity: string
          title: string
        }
        ComputedFields: never
        Insert: {
          alert_type: string
          created_at?: string
          id?: string
          message: string
          metadata?: NonNullable<Json>
          resolved?: boolean
          resolved_at?: string | null
          severity: string
          title: string
        }
        Update: {
          alert_type?: string
          created_at?: string
          id?: string
          message?: string
          metadata?: NonNullable<Json>
          resolved?: boolean
          resolved_at?: string | null
          severity?: string
          title?: string
        }
        Relationships: []
      }
      sessions: {
        Row: {
          created_at: string
          device_name: string | null
          id: string
          ip_address: string | null
          is_active: boolean | null
          last_activity: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_name?: string | null
          id?: string
          ip_address?: string | null
          is_active?: boolean | null
          last_activity?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          device_name?: string | null
          id?: string
          ip_address?: string | null
          is_active?: boolean | null
          last_activity?: string | null
          user_id?: string
        }
        Relationships: []
      }
      streak_break_explanations: {
        Row: {
          break_date: string
          created_at: string
          explanation: string
          id: string
          task_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          break_date: string
          created_at?: string
          explanation: string
          id?: string
          task_id: string
          user_id: string
        }
        Update: {
          break_date?: string
          created_at?: string
          explanation?: string
          id?: string
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_break_explanations_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_completions: {
        Row: {
          completed_date: string
          created_at: string
          id: string
          image_url: string | null
          remarks: string
          task_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_date?: string
          created_at?: string
          id?: string
          image_url?: string | null
          remarks: string
          task_id: string
          user_id: string
        }
        Update: {
          completed_date?: string
          created_at?: string
          id?: string
          image_url?: string | null
          remarks?: string
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_completions_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          best_streak: number | null
          category: Database["public"]["Enums"]["task_category"]
          created_at: string
          end_date: string | null
          id: string
          is_active: boolean | null
          last_completed_at: string | null
          name: string
          penalty: string | null
          reason: string
          start_date: string
          streak_count: number | null
          task_type: Database["public"]["Enums"]["task_type"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          best_streak?: number | null
          category?: Database["public"]["Enums"]["task_category"]
          created_at?: string
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          last_completed_at?: string | null
          name: string
          penalty?: string | null
          reason: string
          start_date?: string
          streak_count?: number | null
          task_type?: Database["public"]["Enums"]["task_type"]
          updated_at?: string
          user_id: string
        }
        Update: {
          best_streak?: number | null
          category?: Database["public"]["Enums"]["task_category"]
          created_at?: string
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          last_completed_at?: string | null
          name?: string
          penalty?: string | null
          reason?: string
          start_date?: string
          streak_count?: number | null
          task_type?: Database["public"]["Enums"]["task_type"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      todos: {
        Row: {
          created_at: string
          due_date: string
          id: string
          is_completed: boolean | null
          text: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          due_date?: string
          id?: string
          is_completed?: boolean | null
          text: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          due_date?: string
          id?: string
          is_completed?: boolean | null
          text?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_affirmations: {
        Row: {
          affirmation_id: string
          created_at: string
          id: string
          is_liked: boolean | null
          shown_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          affirmation_id: string
          created_at?: string
          id?: string
          is_liked?: boolean | null
          shown_date?: string
          user_id: string
        }
        Update: {
          affirmation_id?: string
          created_at?: string
          id?: string
          is_liked?: boolean | null
          shown_date?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_affirmations_affirmation_id_fkey"
            columns: ["affirmation_id"]
            isOneToOne: false
            referencedRelation: "affirmations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_badges: {
        Row: {
          badge_id: string
          earned_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          badge_id: string
          earned_at?: string
          id?: string
          user_id: string
        }
        Update: {
          badge_id?: string
          earned_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
        ]
      }
      user_gamification: {
        Row: {
          created_at: string
          current_level: number
          id: string
          total_badges: number
          total_xp: number
          updated_at: string
          user_id: string
          xp_for_next_level: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_level?: number
          id?: string
          total_badges?: number
          total_xp?: number
          updated_at?: string
          user_id: string
          xp_for_next_level?: number
        }
        Update: {
          created_at?: string
          current_level?: number
          id?: string
          total_badges?: number
          total_xp?: number
          updated_at?: string
          user_id?: string
          xp_for_next_level?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_secrets: {
        Row: {
          created_at: string
          secret_key: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          secret_key: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          secret_key?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      xp_history: {
        Row: {
          created_at: string
          id: string
          source: string
          source_id: string | null
          user_id: string
          xp_amount: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          source: string
          source_id?: string | null
          user_id: string
          xp_amount: number
        }
        Update: {
          created_at?: string
          id?: string
          source?: string
          source_id?: string | null
          user_id?: string
          xp_amount?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_dashboard_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_exists: { Args: Record<PropertyKey, never>; Returns: boolean }
      admin_list_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          created_at: string
          email: string
          id: string
          is_admin: boolean
          username: string
        }[]
      }
      admin_user_overview: { Args: { _user_id: string }; Returns: Json }
      award_badge: {
        Args: { _badge_id: string; _user_id: string }
        Returns: boolean
      }
      award_task_xp: {
        Args: { _completed_date?: string; _task_id: string }
        Returns: Json
      }
      award_xp: {
        Args: {
          _amount: number
          _source: string
          _source_id?: string
          _user_id: string
        }
        Returns: Json
      }
      check_and_award_badges: { Args: { _user_id: string }; Returns: Json }
      claim_admin_role: { Args: Record<PropertyKey, never>; Returns: boolean }
      ensure_current_season: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_my_secret_key: { Args: Record<PropertyKey, never>; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      level_from_xp: { Args: { _xp: number }; Returns: number }
      level_xp_required: { Args: { _level: number }; Returns: number }
      season_leaderboard: {
        Args: { _limit?: number }
        Returns: {
          avatar_url: string
          is_me: boolean
          level: number
          rank: number
          user_id: string
          username: string
          xp: number
        }[]
      }
      validate_secret_key: {
        Args: { _candidate_key: string; _user_id: string }
        Returns: boolean
      }
      xp_to_reach_level: { Args: { _level: number }; Returns: number }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      challenge_duration: "3_days" | "7_days" | "21_days" | "30_days" | "mood"
      challenge_status: "active" | "completed" | "failed"
      expense_category:
        | "food"
        | "travel"
        | "studies"
        | "entertainment"
        | "shopping"
        | "health"
        | "utilities"
        | "other"
      mood_type:
        | "happy"
        | "sad"
        | "energetic"
        | "calm"
        | "anxious"
        | "grateful"
        | "frustrated"
        | "motivated"
        | "tired"
        | "peaceful"
      task_category: "career" | "wealth" | "health" | "personal"
      task_type: "goal" | "habit" | "mood"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
      challenge_duration: ["3_days", "7_days", "21_days", "30_days", "mood"],
      challenge_status: ["active", "completed", "failed"],
      expense_category: [
        "food",
        "travel",
        "studies",
        "entertainment",
        "shopping",
        "health",
        "utilities",
        "other",
      ],
      mood_type: [
        "happy",
        "sad",
        "energetic",
        "calm",
        "anxious",
        "grateful",
        "frustrated",
        "motivated",
        "tired",
        "peaceful",
      ],
      task_category: ["career", "wealth", "health", "personal"],
      task_type: ["goal", "habit", "mood"],
    },
  },
} as const
