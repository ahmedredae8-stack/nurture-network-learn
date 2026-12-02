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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      admin_messages: {
        Row: {
          body: string
          created_at: string
          from_admin: boolean
          id: string
          project_id: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          from_admin?: boolean
          id?: string
          project_id?: string | null
          sender_id: string
        }
        Update: {
          body?: string
          created_at?: string
          from_admin?: boolean
          id?: string
          project_id?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_messages_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_jobs: {
        Row: {
          article: string
          attempts: number
          brief: string
          character_ids: string[]
          created_at: string
          error: string | null
          id: string
          lesson_id: string
          mode: string
          msg_count: number
          priority: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          article?: string
          attempts?: number
          brief?: string
          character_ids?: string[]
          created_at?: string
          error?: string | null
          id?: string
          lesson_id: string
          mode?: string
          msg_count?: number
          priority?: number
          status?: string
          updated_at?: string
        }
        Update: {
          article?: string
          attempts?: number
          brief?: string
          character_ids?: string[]
          created_at?: string
          error?: string | null
          id?: string
          lesson_id?: string
          mode?: string
          msg_count?: number
          priority?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_jobs_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      characters: {
        Row: {
          avatar_url: string | null
          bio: string | null
          color: string
          created_at: string
          created_by: string | null
          id: string
          moods: NonNullable<Json>
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          color?: string
          created_at?: string
          created_by?: string | null
          id?: string
          moods?: NonNullable<Json>
          name: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          color?: string
          created_at?: string
          created_by?: string | null
          id?: string
          moods?: NonNullable<Json>
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      chat_conversations: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          kind: string
          school_id: string | null
          title: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          kind: string
          school_id?: string | null
          title?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          school_id?: string | null
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_conversations_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_members: {
        Row: {
          conversation_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_members_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          sender_id: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      content_backups: {
        Row: {
          course_id: string | null
          created_at: string
          created_by: string | null
          id: string
          label: string
          restored_at: string | null
          scope: string
          snapshot: NonNullable<Json>
          stats: NonNullable<Json>
          unit_number: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          label?: string
          restored_at?: string | null
          scope?: string
          snapshot: NonNullable<Json>
          stats?: NonNullable<Json>
          unit_number?: number | null
          updated_at?: string
        }
        Update: {
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          label?: string
          restored_at?: string | null
          scope?: string
          snapshot?: NonNullable<Json>
          stats?: NonNullable<Json>
          unit_number?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_backups_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          article: string
          character_ids: string[]
          color: string
          coming_soon: boolean
          cover_url: string | null
          created_at: string
          emoji: string
          highlights: NonNullable<Json>
          id: string
          is_paid: boolean
          order_index: number
          price: number
          slug: string
          status: Database["public"]["Enums"]["lesson_status"]
          subtitle: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          article?: string
          character_ids?: string[]
          color?: string
          coming_soon?: boolean
          cover_url?: string | null
          created_at?: string
          emoji?: string
          highlights?: NonNullable<Json>
          id?: string
          is_paid?: boolean
          order_index?: number
          price?: number
          slug: string
          status?: Database["public"]["Enums"]["lesson_status"]
          subtitle?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          article?: string
          character_ids?: string[]
          color?: string
          coming_soon?: boolean
          cover_url?: string | null
          created_at?: string
          emoji?: string
          highlights?: NonNullable<Json>
          id?: string
          is_paid?: boolean
          order_index?: number
          price?: number
          slug?: string
          status?: Database["public"]["Enums"]["lesson_status"]
          subtitle?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      districts: {
        Row: {
          created_at: string
          governorate_id: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          governorate_id: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          governorate_id?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "districts_governorate_id_fkey"
            columns: ["governorate_id"]
            isOneToOne: false
            referencedRelation: "governorates"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_posts: {
        Row: {
          attachments: NonNullable<Json>
          author_id: string
          body: string
          created_at: string
          id: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          author_id: string
          body: string
          created_at?: string
          id?: string
          thread_id: string
        }
        Update: {
          attachments?: NonNullable<Json>
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "forum_posts_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "forum_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          post_id: string | null
          thread_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji?: string
          id?: string
          post_id?: string | null
          thread_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          post_id?: string | null
          thread_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "forum_reactions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "forum_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "forum_reactions_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "forum_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_thread_views: {
        Row: {
          thread_id: string
          user_id: string
          viewed_at: string
        }
        ComputedFields: never
        Insert: {
          thread_id: string
          user_id: string
          viewed_at?: string
        }
        Update: {
          thread_id?: string
          user_id?: string
          viewed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "forum_thread_views_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "forum_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_threads: {
        Row: {
          attachments: NonNullable<Json>
          author_id: string
          body: string | null
          created_at: string
          id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          author_id: string
          body?: string | null
          created_at?: string
          id?: string
          title: string
        }
        Update: {
          attachments?: NonNullable<Json>
          author_id?: string
          body?: string | null
          created_at?: string
          id?: string
          title?: string
        }
        Relationships: []
      }
      governorates: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      investments: {
        Row: {
          amount: number
          created_at: string
          id: string
          investor_id: string
          project_id: string
          share_pct: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          investor_id: string
          project_id: string
          share_pct?: number
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          investor_id?: string
          project_id?: string
          share_pct?: number
        }
        Relationships: [
          {
            foreignKeyName: "investments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      job_secrets: {
        Row: {
          created_at: string
          name: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          name: string
          token: string
        }
        Update: {
          created_at?: string
          name?: string
          token?: string
        }
        Relationships: []
      }
      lesson_progress: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          lesson_id: string
          updated_at: string
          user_id: string
          xp_earned: number
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          lesson_id: string
          updated_at?: string
          user_id: string
          xp_earned?: number
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          lesson_id?: string
          updated_at?: string
          user_id?: string
          xp_earned?: number
        }
        Relationships: [
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_steps: {
        Row: {
          admin_note: string | null
          character_id: string | null
          content: string | null
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["step_kind"]
          lesson_id: string
          media_url: string | null
          mood: string
          options: Json | null
          order_index: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          character_id?: string | null
          content?: string | null
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["step_kind"]
          lesson_id: string
          media_url?: string | null
          mood?: string
          options?: Json | null
          order_index?: number
          updated_at?: string
        }
        Update: {
          admin_note?: string | null
          character_id?: string | null
          content?: string | null
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["step_kind"]
          lesson_id?: string
          media_url?: string | null
          mood?: string
          options?: Json | null
          order_index?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_steps_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_steps_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          course_id: string | null
          cover_url: string | null
          created_at: string
          description: string | null
          id: string
          intro_text: string | null
          objectives: NonNullable<Json>
          order_index: number
          status: Database["public"]["Enums"]["lesson_status"]
          summary_points: NonNullable<Json>
          title: string
          unit: number
          updated_at: string
          xp_reward: number
        }
        ComputedFields: never
        Insert: {
          course_id?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          intro_text?: string | null
          objectives?: NonNullable<Json>
          order_index?: number
          status?: Database["public"]["Enums"]["lesson_status"]
          summary_points?: NonNullable<Json>
          title: string
          unit?: number
          updated_at?: string
          xp_reward?: number
        }
        Update: {
          course_id?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          intro_text?: string | null
          objectives?: NonNullable<Json>
          order_index?: number
          status?: Database["public"]["Enums"]["lesson_status"]
          summary_points?: NonNullable<Json>
          title?: string
          unit?: number
          updated_at?: string
          xp_reward?: number
        }
        Relationships: [
          {
            foreignKeyName: "lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          href: string | null
          id: string
          kind: string
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          href?: string | null
          id?: string
          kind: string
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          href?: string | null
          id?: string
          kind?: string
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          district_id: string | null
          father_name: string | null
          first_name: string | null
          gems: number
          governorate_id: string | null
          grandfather_name: string | null
          hearts: number
          hearts_updated_at: string
          id: string
          interest: string | null
          last_active_date: string | null
          last_course_id: string | null
          school_id: string | null
          school_name: string | null
          status: Database["public"]["Enums"]["account_status"]
          status_reason: string | null
          streak: number
          streak_freeze: number
          suspended_until: string | null
          updated_at: string
          username: string | null
          xp: number
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          district_id?: string | null
          father_name?: string | null
          first_name?: string | null
          gems?: number
          governorate_id?: string | null
          grandfather_name?: string | null
          hearts?: number
          hearts_updated_at?: string
          id: string
          interest?: string | null
          last_active_date?: string | null
          last_course_id?: string | null
          school_id?: string | null
          school_name?: string | null
          status?: Database["public"]["Enums"]["account_status"]
          status_reason?: string | null
          streak?: number
          streak_freeze?: number
          suspended_until?: string | null
          updated_at?: string
          username?: string | null
          xp?: number
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          district_id?: string | null
          father_name?: string | null
          first_name?: string | null
          gems?: number
          governorate_id?: string | null
          grandfather_name?: string | null
          hearts?: number
          hearts_updated_at?: string
          id?: string
          interest?: string | null
          last_active_date?: string | null
          last_course_id?: string | null
          school_id?: string | null
          school_name?: string | null
          status?: Database["public"]["Enums"]["account_status"]
          status_reason?: string | null
          streak?: number
          streak_freeze?: number
          suspended_until?: string | null
          updated_at?: string
          username?: string | null
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "profiles_district_id_fkey"
            columns: ["district_id"]
            isOneToOne: false
            referencedRelation: "districts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_governorate_id_fkey"
            columns: ["governorate_id"]
            isOneToOne: false
            referencedRelation: "governorates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_last_course_id_fkey"
            columns: ["last_course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      project_attachments: {
        Row: {
          created_at: string
          file_url: string
          filename: string | null
          id: string
          project_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_url: string
          filename?: string | null
          id?: string
          project_id: string
        }
        Update: {
          created_at?: string
          file_url?: string
          filename?: string | null
          id?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_attachments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_inquiries: {
        Row: {
          body: string
          created_at: string
          id: string
          project_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          project_id: string
          sender_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          project_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_inquiries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_investments: {
        Row: {
          amount: number
          created_at: string
          id: string
          investor_id: string
          project_id: string
          share_pct: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          investor_id: string
          project_id: string
          share_pct?: number
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          investor_id?: string
          project_id?: string
          share_pct?: number
        }
        Relationships: [
          {
            foreignKeyName: "project_investments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_messages: {
        Row: {
          attachments: NonNullable<Json>
          body: string
          channel: Database["public"]["Enums"]["project_channel"]
          created_at: string
          id: string
          project_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          body: string
          channel?: Database["public"]["Enums"]["project_channel"]
          created_at?: string
          id?: string
          project_id: string
          sender_id: string
        }
        Update: {
          attachments?: NonNullable<Json>
          body?: string
          channel?: Database["public"]["Enums"]["project_channel"]
          created_at?: string
          id?: string
          project_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_messages_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          cover_url: string | null
          created_at: string
          description: string
          id: string
          owner_id: string
          owner_share: number
          platform_share: number
          public_slug: string | null
          raised_amount: number
          stage: Database["public"]["Enums"]["project_stage"]
          target_amount: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cover_url?: string | null
          created_at?: string
          description: string
          id?: string
          owner_id: string
          owner_share?: number
          platform_share?: number
          public_slug?: string | null
          raised_amount?: number
          stage?: Database["public"]["Enums"]["project_stage"]
          target_amount?: number
          title: string
          updated_at?: string
        }
        Update: {
          cover_url?: string | null
          created_at?: string
          description?: string
          id?: string
          owner_id?: string
          owner_share?: number
          platform_share?: number
          public_slug?: string | null
          raised_amount?: number
          stage?: Database["public"]["Enums"]["project_stage"]
          target_amount?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      public_profiles: {
        Row: {
          avatar_url: string | null
          display_name: string | null
          id: string
          school_id: string | null
          streak: number
          updated_at: string
          username: string | null
          xp: number
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          display_name?: string | null
          id: string
          school_id?: string | null
          streak?: number
          updated_at?: string
          username?: string | null
          xp?: number
        }
        Update: {
          avatar_url?: string | null
          display_name?: string | null
          id?: string
          school_id?: string | null
          streak?: number
          updated_at?: string
          username?: string | null
          xp?: number
        }
        Relationships: []
      }
      schools: {
        Row: {
          created_at: string
          district_id: string
          id: string
          name: string
          stage: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          district_id: string
          id?: string
          name: string
          stage?: string | null
        }
        Update: {
          created_at?: string
          district_id?: string
          id?: string
          name?: string
          stage?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "schools_district_id_fkey"
            columns: ["district_id"]
            isOneToOne: false
            referencedRelation: "districts"
            referencedColumns: ["id"]
          },
        ]
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          value: string | null
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value?: string | null
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string | null
        }
        Relationships: []
      }
      units: {
        Row: {
          color: string
          course_id: string | null
          cover_url: string | null
          created_at: string
          description: string | null
          emoji: string
          id: string
          name: string
          number: number
          order_index: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          course_id?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string | null
          emoji?: string
          id?: string
          name: string
          number: number
          order_index?: number
          updated_at?: string
        }
        Update: {
          color?: string
          course_id?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string | null
          emoji?: string
          id?: string
          name?: string
          number?: number
          order_index?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "units_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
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
      ai_jobs_ensure_worker: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      ai_jobs_pump: { Args: Record<PropertyKey, never>; Returns: undefined }
      get_forum_thread_view_count: {
        Args: { p_thread_id: string }
        Returns: number
      }
    }
    Enums: {
      account_status: "active" | "suspended" | "banned"
      app_role: "admin" | "user"
      lesson_status: "draft" | "published" | "archived"
      project_channel: "team" | "parents" | "admin"
      project_stage: "idea" | "review" | "funding" | "funded" | "rejected"
      step_kind: "text" | "image" | "video" | "question" | "simulation"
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
      account_status: ["active", "suspended", "banned"],
      app_role: ["admin", "user"],
      lesson_status: ["draft", "published", "archived"],
      project_channel: ["team", "parents", "admin"],
      project_stage: ["idea", "review", "funding", "funded", "rejected"],
      step_kind: ["text", "image", "video", "question", "simulation"],
    },
  },
} as const
