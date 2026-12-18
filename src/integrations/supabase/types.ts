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
      ai_content_cache: {
        Row: {
          cache_key: string
          content: NonNullable<Json>
          content_type: string
          created_at: string
          exam_name: string
          expires_at: string
          hit_count: number
          id: string
          medium: string
          topic: string
        }
        ComputedFields: never
        Insert: {
          cache_key: string
          content: NonNullable<Json>
          content_type: string
          created_at?: string
          exam_name: string
          expires_at?: string
          hit_count?: number
          id?: string
          medium?: string
          topic: string
        }
        Update: {
          cache_key?: string
          content?: NonNullable<Json>
          content_type?: string
          created_at?: string
          exam_name?: string
          expires_at?: string
          hit_count?: number
          id?: string
          medium?: string
          topic?: string
        }
        Relationships: []
      }
      ai_usage_log: {
        Row: {
          created_at: string
          error: string | null
          function_name: string
          id: string
          model: string | null
          provider: string
          status_code: number | null
          success: boolean
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error?: string | null
          function_name: string
          id?: string
          model?: string | null
          provider: string
          status_code?: number | null
          success?: boolean
          user_id?: string | null
        }
        Update: {
          created_at?: string
          error?: string | null
          function_name?: string
          id?: string
          model?: string | null
          provider?: string
          status_code?: number | null
          success?: boolean
          user_id?: string | null
        }
        Relationships: []
      }
      app_api_keys: {
        Row: {
          key_name: string
          key_value: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          key_name: string
          key_value: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          key_name?: string
          key_value?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      bookmarked_topics: {
        Row: {
          created_at: string
          exam_id: string
          id: string
          note: string | null
          subject: string
          topic: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exam_id: string
          id?: string
          note?: string | null
          subject: string
          topic: string
          user_id: string
        }
        Update: {
          created_at?: string
          exam_id?: string
          id?: string
          note?: string | null
          subject?: string
          topic?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookmarked_topics_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_quotes: {
        Row: {
          author: string
          author_hi: string | null
          created_at: string
          id: string
          quote_date: string
          text: string
          text_hi: string | null
        }
        ComputedFields: never
        Insert: {
          author?: string
          author_hi?: string | null
          created_at?: string
          id?: string
          quote_date: string
          text: string
          text_hi?: string | null
        }
        Update: {
          author?: string
          author_hi?: string | null
          created_at?: string
          id?: string
          quote_date?: string
          text?: string
          text_hi?: string | null
        }
        Relationships: []
      }
      daily_tasks: {
        Row: {
          completed_at: string | null
          created_at: string
          exam_id: string
          failed_at: string | null
          id: string
          is_pending_redo: boolean
          quiz_score: number | null
          status: string
          subject: string | null
          task_date: string
          topic: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          exam_id: string
          failed_at?: string | null
          id?: string
          is_pending_redo?: boolean
          quiz_score?: number | null
          status?: string
          subject?: string | null
          task_date: string
          topic: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          exam_id?: string
          failed_at?: string | null
          id?: string
          is_pending_redo?: boolean
          quiz_score?: number | null
          status?: string
          subject?: string | null
          task_date?: string
          topic?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_tasks_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
        ]
      }
      email_otps: {
        Row: {
          created_at: string
          date_of_birth: string | null
          email: string
          expires_at: string
          full_name: string | null
          id: string
          otp_code: string
          password_hash: string
          phone_number: string | null
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date_of_birth?: string | null
          email: string
          expires_at: string
          full_name?: string | null
          id?: string
          otp_code: string
          password_hash: string
          phone_number?: string | null
          verified?: boolean
        }
        Update: {
          created_at?: string
          date_of_birth?: string | null
          email?: string
          expires_at?: string
          full_name?: string | null
          id?: string
          otp_code?: string
          password_hash?: string
          phone_number?: string | null
          verified?: boolean
        }
        Relationships: []
      }
      exams: {
        Row: {
          created_at: string
          days_per_week: number
          exam_date: string
          exam_name: string
          hours_per_day: number
          id: string
          medium: string
          status: string
          study_plan: Json | null
          syllabus: Json | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          days_per_week?: number
          exam_date: string
          exam_name: string
          hours_per_day?: number
          id?: string
          medium?: string
          status?: string
          study_plan?: Json | null
          syllabus?: Json | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          days_per_week?: number
          exam_date?: string
          exam_name?: string
          hours_per_day?: number
          id?: string
          medium?: string
          status?: string
          study_plan?: Json | null
          syllabus?: Json | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      firebase_push_tokens: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          last_streak_sent_date: string | null
          reminder_hour: number
          streak_alert: boolean
          timezone: string
          token: string
          updated_at: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          last_streak_sent_date?: string | null
          reminder_hour?: number
          streak_alert?: boolean
          timezone?: string
          token: string
          updated_at?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          last_streak_sent_date?: string | null
          reminder_hour?: number
          streak_alert?: boolean
          timezone?: string
          token?: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      guard_audit_log: {
        Row: {
          created_at: string
          decision: string
          ends_at: string | null
          id: string
          path: string | null
          plan: string | null
          status: string | null
          trial_ends_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decision: string
          ends_at?: string | null
          id?: string
          path?: string | null
          plan?: string | null
          status?: string | null
          trial_ends_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          decision?: string
          ends_at?: string | null
          id?: string
          path?: string | null
          plan?: string | null
          status?: string | null
          trial_ends_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      mock_test_results: {
        Row: {
          accuracy: number
          avg_time_per_question: number
          confidence: number
          created_at: string
          exam_id: string
          id: string
          learning_score: number
          score: number
          speed_rating: string
          timed_out: number
          topic_stats: Json | null
          total: number
          total_time_taken: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accuracy?: number
          avg_time_per_question?: number
          confidence?: number
          created_at?: string
          exam_id: string
          id?: string
          learning_score?: number
          score: number
          speed_rating?: string
          timed_out?: number
          topic_stats?: Json | null
          total?: number
          total_time_taken?: number
          user_id: string
        }
        Update: {
          accuracy?: number
          avg_time_per_question?: number
          confidence?: number
          created_at?: string
          exam_id?: string
          id?: string
          learning_score?: number
          score?: number
          speed_rating?: string
          timed_out?: number
          topic_stats?: Json | null
          total?: number
          total_time_taken?: number
          user_id?: string
        }
        Relationships: []
      }
      notification_reads: {
        Row: {
          id: string
          notification_id: string
          read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          notification_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          id?: string
          notification_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_reads_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_broadcast: boolean
          message: string
          title: string
          type: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_broadcast?: boolean
          message: string
          title: string
          type?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_broadcast?: boolean
          message?: string
          title?: string
          type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      official_syllabi: {
        Row: {
          created_at: string
          exam_name: string
          id: string
          medium: string
          syllabus: NonNullable<Json>
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exam_name: string
          id?: string
          medium?: string
          syllabus: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          exam_name?: string
          id?: string
          medium?: string
          syllabus?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      page_views: {
        Row: {
          created_at: string
          id: string
          path: string
          referrer: string | null
          user_agent: string | null
          user_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          path: string
          referrer?: string | null
          user_agent?: string | null
          user_id?: string | null
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          path?: string
          referrer?: string | null
          user_agent?: string | null
          user_id?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      payment_requests: {
        Row: {
          admin_note: string | null
          amount: number
          created_at: string
          id: string
          plan: string
          reviewed_at: string | null
          reviewed_by: string | null
          screenshot_url: string | null
          status: string
          user_id: string
          utr_number: string | null
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          amount: number
          created_at?: string
          id?: string
          plan: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          screenshot_url?: string | null
          status?: string
          user_id: string
          utr_number?: string | null
        }
        Update: {
          admin_note?: string | null
          amount?: number
          created_at?: string
          id?: string
          plan?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          screenshot_url?: string | null
          status?: string
          user_id?: string
          utr_number?: string | null
        }
        Relationships: []
      }
      pending_mock_tests: {
        Row: {
          completed_at: string | null
          created_at: string
          exam_id: string
          expires_at: string
          id: string
          status: string
          subjects: string[]
          task_date: string
          topics: string[]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          exam_id: string
          expires_at: string
          id?: string
          status?: string
          subjects?: string[]
          task_date: string
          topics?: string[]
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          exam_id?: string
          expires_at?: string
          id?: string
          status?: string
          subjects?: string[]
          task_date?: string
          topics?: string[]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pending_mock_tests_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          date_of_birth: string | null
          full_name: string | null
          id: string
          phone_number: string | null
          referral_code: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          date_of_birth?: string | null
          full_name?: string | null
          id?: string
          phone_number?: string | null
          referral_code?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          date_of_birth?: string | null
          full_name?: string | null
          id?: string
          phone_number?: string | null
          referral_code?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          enabled: boolean
          endpoint: string
          id: string
          last_sent_date: string | null
          p256dh: string
          reminder_hour: number
          timezone: string
          updated_at: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          enabled?: boolean
          endpoint: string
          id?: string
          last_sent_date?: string | null
          p256dh: string
          reminder_hour?: number
          timezone?: string
          updated_at?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          enabled?: boolean
          endpoint?: string
          id?: string
          last_sent_date?: string | null
          p256dh?: string
          reminder_hour?: number
          timezone?: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      quiz_results: {
        Row: {
          answers: NonNullable<Json>
          created_at: string
          id: string
          passed: boolean
          questions: NonNullable<Json>
          score: number
          task_id: string
          total: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers: NonNullable<Json>
          created_at?: string
          id?: string
          passed: boolean
          questions: NonNullable<Json>
          score: number
          task_id: string
          total?: number
          user_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          created_at?: string
          id?: string
          passed?: boolean
          questions?: NonNullable<Json>
          score?: number
          task_id?: string
          total?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_results_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "daily_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      referrals: {
        Row: {
          created_at: string
          days_awarded: number
          id: string
          referral_code: string
          referred_user_id: string
          referrer_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          days_awarded?: number
          id?: string
          referral_code: string
          referred_user_id: string
          referrer_id: string
          status?: string
        }
        Update: {
          created_at?: string
          days_awarded?: number
          id?: string
          referral_code?: string
          referred_user_id?: string
          referrer_id?: string
          status?: string
        }
        Relationships: []
      }
      saved_topic_plans: {
        Row: {
          created_at: string
          exam_id: string | null
          id: string
          plan_content: string
          subject: string | null
          topic: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exam_id?: string | null
          id?: string
          plan_content: string
          subject?: string | null
          topic: string
          user_id: string
        }
        Update: {
          created_at?: string
          exam_id?: string | null
          id?: string
          plan_content?: string
          subject?: string | null
          topic?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_topic_plans_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
        ]
      }
      study_sessions: {
        Row: {
          completed_at: string | null
          duration_minutes: number
          exam_id: string
          id: string
          session_type: string
          started_at: string
          topic: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          duration_minutes?: number
          exam_id: string
          id?: string
          session_type?: string
          started_at?: string
          topic?: string | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          duration_minutes?: number
          exam_id?: string
          id?: string
          session_type?: string
          started_at?: string
          topic?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_sessions_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          created_at: string
          ends_at: string | null
          id: string
          payment_id: string | null
          plan: string
          starts_at: string | null
          status: string
          trial_ends_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at?: string | null
          id?: string
          payment_id?: string | null
          plan?: string
          starts_at?: string | null
          status?: string
          trial_ends_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          ends_at?: string | null
          id?: string
          payment_id?: string | null
          plan?: string
          starts_at?: string | null
          status?: string
          trial_ends_at?: string | null
          updated_at?: string
          user_id?: string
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
          role: Database["public"]["Enums"]["app_role"]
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_referral_by_code: {
        Args: { _code: string; _new_user_id: string }
        Returns: Json
      }
      configure_streak_schedule: {
        Args: { _secret: string; _url: string }
        Returns: undefined
      }
      generate_referral_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      replace_study_schedule: {
        Args: { _exam_id: string; _rest_days: Json; _tasks: Json }
        Returns: Json
      }
      review_payment_request: {
        Args: { _action: string; _payment_id: string; _reviewer_id: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
    },
  },
} as const
