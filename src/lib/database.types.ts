// ============================================
// TIPOS DO BANCO DE DADOS (GERADO PELO SUPABASE CLI)
// Execute: npx supabase gen types typescript --project-id SEU_PROJECT_ID > src/lib/database.types.ts
// ============================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string;
          avatar_emoji: string;
          avatar_color: string;
          created_at: string;
          updated_at: string;
          push_enabled: boolean;
          push_token: string | null;
          theme: 'light' | 'dark' | 'system';
          language: string;
        };
        Insert: {
          id: string;
          display_name: string;
          avatar_emoji?: string;
          avatar_color?: string;
          created_at?: string;
          updated_at?: string;
          push_enabled?: boolean;
          push_token?: string | null;
          theme?: 'light' | 'dark' | 'system';
          language?: string;
        };
        Update: {
          id?: string;
          display_name?: string;
          avatar_emoji?: string;
          avatar_color?: string;
          created_at?: string;
          updated_at?: string;
          push_enabled?: boolean;
          push_token?: string | null;
          theme?: 'light' | 'dark' | 'system';
          language?: string;
        };
        Relationships: [];
      };
      couples: {
        Row: {
          id: string;
          user_a_id: string;
          user_b_id: string | null;
          invite_code: string;
          invite_code_expires_at: string | null;
          status: 'pending' | 'active' | 'archived';
          paired_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_a_id: string;
          user_b_id?: string | null;
          invite_code?: string;
          invite_code_expires_at?: string | null;
          status?: 'pending' | 'active' | 'archived';
          paired_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_a_id?: string;
          user_b_id?: string;
          invite_code?: string;
          invite_code_expires_at?: string | null;
          status?: 'pending' | 'active' | 'archived';
          paired_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'couples_user_a_id_fkey';
            columns: ['user_a_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'couples_user_b_id_fkey';
            columns: ['user_b_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      mood_status: {
        Row: {
          id: string;
          user_id: string;
          couple_id: string;
          emoji: string;
          message: string | null;
          drawing_data: string | null;
          drawing_thumb: string | null;
          mood_type: 'emoji' | 'text' | 'drawing' | 'mixed';
          created_at: string;
          sequence: number;
        };
        Insert: {
          id?: string;
          user_id: string;
          couple_id: string;
          emoji?: string;
          message?: string | null;
          drawing_data?: string | null;
          drawing_thumb?: string | null;
          mood_type?: 'emoji' | 'text' | 'drawing' | 'mixed';
          created_at?: string;
          sequence?: number;
        };
        Update: {
          id?: string;
          user_id?: string;
          couple_id?: string;
          emoji?: string;
          message?: string | null;
          drawing_data?: string | null;
          drawing_thumb?: string | null;
          mood_type?: 'emoji' | 'text' | 'drawing' | 'mixed';
          created_at?: string;
          sequence?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'mood_status_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'mood_status_couple_id_fkey';
            columns: ['couple_id'];
            isOneToOne: false;
            referencedRelation: 'couples';
            referencedColumns: ['id'];
          },
        ];
      };
      reactions: {
        Row: {
          id: string;
          couple_id: string;
          from_user_id: string;
          to_user_id: string;
          reaction_type: 'heart' | 'hug' | 'kiss' | 'wave' | 'thinking';
          created_at: string;
        };
        Insert: {
          id?: string;
          couple_id: string;
          from_user_id: string;
          to_user_id: string;
          reaction_type: 'heart' | 'hug' | 'kiss' | 'wave' | 'thinking';
          created_at?: string;
        };
        Update: {
          id?: string;
          couple_id?: string;
          from_user_id?: string;
          to_user_id?: string;
          reaction_type?: 'heart' | 'hug' | 'kiss' | 'wave' | 'thinking';
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'reactions_couple_id_fkey';
            columns: ['couple_id'];
            isOneToOne: false;
            referencedRelation: 'couples';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reactions_from_user_id_fkey';
            columns: ['from_user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reactions_to_user_id_fkey';
            columns: ['to_user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      push_notifications: {
        Row: {
          id: string;
          couple_id: string;
          to_user_id: string;
          title: string;
          body: string;
          data: Json | null;
          sent_at: string;
          delivered_at: string | null;
          clicked_at: string | null;
        };
        Insert: {
          id?: string;
          couple_id: string;
          to_user_id: string;
          title: string;
          body: string;
          data?: Json | null;
          sent_at?: string;
          delivered_at?: string | null;
          clicked_at?: string | null;
        };
        Update: {
          id?: string;
          couple_id?: string;
          to_user_id?: string;
          title?: string;
          body?: string;
          data?: Json | null;
          sent_at?: string;
          delivered_at?: string | null;
          clicked_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'push_notifications_couple_id_fkey';
            columns: ['couple_id'];
            isOneToOne: false;
            referencedRelation: 'couples';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'push_notifications_to_user_id_fkey';
            columns: ['to_user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      create_invite: {
        Args: Record<PropertyKey, never>;
        Returns: Database['public']['Tables']['couples']['Row'];
      };
      accept_invite: {
        Args: { p_code: string };
        Returns: Database['public']['Tables']['couples']['Row'];
      };
      generate_invite_code: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      get_partner_id: {
        Args: { p_user_id: string };
        Returns: string;
      };
      get_latest_partner_status: {
        Args: { p_user_id: string };
        Returns: {
          id: string;
          emoji: string;
          message: string | null;
          drawing_data: string | null;
          drawing_thumb: string | null;
          mood_type: 'emoji' | 'text' | 'drawing' | 'mixed';
          created_at: string;
          partner_name: string;
          partner_avatar_emoji: string;
          partner_avatar_color: string;
        }[];
      };
      set_invite_code: {
        Args: Record<PropertyKey, never>;
        Returns: unknown;
      };
      update_updated_at_column: {
        Args: Record<PropertyKey, never>;
        Returns: unknown;
      };
    };
    Enums: {
      couple_status: 'pending' | 'active' | 'archived';
      mood_type: 'emoji' | 'text' | 'drawing' | 'mixed';
      reaction_type: 'heart' | 'hug' | 'kiss' | 'wave' | 'thinking';
      theme_mode: 'light' | 'dark' | 'system';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};