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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      appointments: {
        Row: {
          company_id: string
          details: string | null
          id: string
          kind: string
          lead_id: string | null
          location: string | null
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          details?: string | null
          id?: string
          kind: string
          lead_id?: string | null
          location?: string | null
          starts_at: string
        }
        Update: {
          company_id?: string
          details?: string | null
          id?: string
          kind?: string
          lead_id?: string | null
          location?: string | null
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          cnpj: string | null
          id: string
          instagram: string | null
          lead_visibility: string
          logo_url: string | null
          name: string
          phone: string | null
          primary_color: string | null
          secondary_color: string | null
        }
        ComputedFields: never
        Insert: {
          cnpj?: string | null
          id?: string
          instagram?: string | null
          lead_visibility?: string
          logo_url?: string | null
          name: string
          phone?: string | null
          primary_color?: string | null
          secondary_color?: string | null
        }
        Update: {
          cnpj?: string | null
          id?: string
          instagram?: string | null
          lead_visibility?: string
          logo_url?: string | null
          name?: string
          phone?: string | null
          primary_color?: string | null
          secondary_color?: string | null
        }
        Relationships: []
      }
      conversations: {
        Row: {
          company_id: string
          created_at: string | null
          id: string
          lead_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string | null
          id?: string
          lead_id: string
        }
        Update: {
          company_id?: string
          created_at?: string | null
          id?: string
          lead_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      equipments: {
        Row: {
          company_id: string
          cost: number
          id: string
          name: string
          price: number
          supplier: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          cost?: number
          id?: string
          name: string
          price?: number
          supplier?: string | null
        }
        Update: {
          company_id?: string
          cost?: number
          id?: string
          name?: string
          price?: number
          supplier?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "equipments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      kits: {
        Row: {
          cabling: string | null
          commission: number
          company_id: string
          cost: number
          id: string
          inverter_model: string | null
          labor: number
          margin: number
          name: string
          panel_model: string | null
          panels: number
          power: number
          price: number
          structure: string | null
          validity_days: number
        }
        ComputedFields: never
        Insert: {
          cabling?: string | null
          commission?: number
          company_id: string
          cost: number
          id?: string
          inverter_model?: string | null
          labor?: number
          margin?: number
          name: string
          panel_model?: string | null
          panels: number
          power: number
          price: number
          structure?: string | null
          validity_days?: number
        }
        Update: {
          cabling?: string | null
          commission?: number
          company_id?: string
          cost?: number
          id?: string
          inverter_model?: string | null
          labor?: number
          margin?: number
          name?: string
          panel_model?: string | null
          panels?: number
          power?: number
          price?: number
          structure?: string | null
          validity_days?: number
        }
        Relationships: [
          {
            foreignKeyName: "kits_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          address: string
          bill: number
          city: string
          company_id: string
          consumer_unit: string | null
          created_at: string
          distributor: string | null
          id: string
          invoice_consent_at: string | null
          kwh: number
          name: string
          next_action: string | null
          notes: string
          phone: string
          seller_id: string | null
          status: string
          value: number
        }
        ComputedFields: never
        Insert: {
          address?: string
          bill?: number
          city: string
          company_id: string
          consumer_unit?: string | null
          created_at?: string
          distributor?: string | null
          id?: string
          invoice_consent_at?: string | null
          kwh?: number
          name: string
          next_action?: string | null
          notes?: string
          phone: string
          seller_id?: string | null
          status?: string
          value?: number
        }
        Update: {
          address?: string
          bill?: number
          city?: string
          company_id?: string
          consumer_unit?: string | null
          created_at?: string
          distributor?: string | null
          id?: string
          invoice_consent_at?: string | null
          kwh?: number
          name?: string
          next_action?: string | null
          notes?: string
          phone?: string
          seller_id?: string | null
          status?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "leads_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "team"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          company_id: string
          conversation_id: string
          created_at: string | null
          direction: string
          id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          company_id: string
          conversation_id: string
          created_at?: string | null
          direction: string
          id?: string
        }
        Update: {
          body?: string
          company_id?: string
          conversation_id?: string
          created_at?: string | null
          direction?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          display_name: string
          id: string
          preferences: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          display_name?: string
          id: string
          preferences?: NonNullable<Json>
        }
        Update: {
          avatar_url?: string | null
          display_name?: string
          id?: string
          preferences?: NonNullable<Json>
        }
        Relationships: []
      }
      proposals: {
        Row: {
          company_id: string
          created_at: string | null
          expires_at: string | null
          id: string
          kit_id: string | null
          lead_id: string
          price: number
          roof_layout: Json | null
          status: string
          template: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string | null
          expires_at?: string | null
          id?: string
          kit_id?: string | null
          lead_id: string
          price: number
          roof_layout?: Json | null
          status?: string
          template?: string
        }
        Update: {
          company_id?: string
          created_at?: string | null
          expires_at?: string | null
          id?: string
          kit_id?: string | null
          lead_id?: string
          price?: number
          roof_layout?: Json | null
          status?: string
          template?: string
        }
        Relationships: [
          {
            foreignKeyName: "proposals_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proposals_kit_id_fkey"
            columns: ["kit_id"]
            isOneToOne: false
            referencedRelation: "kits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proposals_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      radar_cities: {
        Row: {
          growth: number
          id: string
          is_demo: boolean
          latitude: number
          longitude: number
          name: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          growth: number
          id?: string
          is_demo?: boolean
          latitude: number
          longitude: number
          name: string
          reason: string
        }
        Update: {
          growth?: number
          id?: string
          is_demo?: boolean
          latitude?: number
          longitude?: number
          name?: string
          reason?: string
        }
        Relationships: []
      }
      solar_roof_layouts: {
        Row: {
          document: NonNullable<Json>
          id: string
          lead_key: string
          name: string
          owner_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          document: NonNullable<Json>
          id?: string
          lead_key: string
          name: string
          owner_id?: string
          updated_at?: string
        }
        Update: {
          document?: NonNullable<Json>
          id?: string
          lead_key?: string
          name?: string
          owner_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      team: {
        Row: {
          active: boolean
          company_id: string
          email: string | null
          id: string
          max_discount: number
          monthly_goal: number
          name: string
          user_id: string | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          company_id: string
          email?: string | null
          id?: string
          max_discount?: number
          monthly_goal?: number
          name: string
          user_id?: string | null
          whatsapp?: string | null
        }
        Update: {
          active?: boolean
          company_id?: string
          email?: string | null
          id?: string
          max_discount?: number
          monthly_goal?: number
          name?: string
          user_id?: string | null
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "team_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          company_id: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          company_id?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_company_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      can_access_solar_lead: { Args: { _lead_id: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
