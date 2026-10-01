export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      profiles: {
        Row: {
          avatar_url: string | null;
          city: string | null;
          created_at: string;
          full_name: string | null;
          id: string;
          onboarding_completed: boolean;
          phone: string | null;
          preferences: Json;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          avatar_url?: string | null;
          city?: string | null;
          created_at?: string;
          full_name?: string | null;
          id?: string;
          onboarding_completed?: boolean;
          phone?: string | null;
          preferences?: Json;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          avatar_url?: string | null;
          city?: string | null;
          created_at?: string;
          full_name?: string | null;
          id?: string;
          onboarding_completed?: boolean;
          phone?: string | null;
          preferences?: Json;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      bookings: {
        Row: {
          id: string;
          driver_id: string;
          parking_location_id: string;
          parking_slot_id: string;
          start_time: string;
          end_time: string;
          duration_minutes: number;
          price_per_hour: number;
          total_amount: number;
          status: string;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          driver_id: string;
          parking_location_id: string;
          parking_slot_id: string;
          start_time: string;
          end_time: string;
          duration_minutes: number;
          price_per_hour: number;
          total_amount: number;
          status?: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          driver_id?: string;
          parking_location_id?: string;
          parking_slot_id?: string;
          start_time?: string;
          end_time?: string;
          duration_minutes?: number;
          price_per_hour?: number;
          total_amount?: number;
          status?: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      parking_locations: {
        Row: {
          id: string;
          owner_id: string;
          title: string;
          description: string;
          address: string;
          area: string;
          city: string;
          state: string;
          pincode: string;
          latitude: number | null;
          longitude: number | null;
          parking_type: Database["public"]["Enums"]["parking_type"];
          total_slots: number;
          price_per_hour: number;
          price_per_day: number | null;
          status: Database["public"]["Enums"]["listing_status"];
          verification_status: Database["public"]["Enums"]["verification_status"];
          rejection_reason: string | null;
          peak_hour_rate: number | null;
          weekend_rate: number | null;
          pricing_metadata: Json;
          submitted_at: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          title: string;
          description: string;
          address: string;
          area: string;
          city: string;
          state?: string;
          pincode: string;
          latitude?: number | null;
          longitude?: number | null;
          parking_type?: Database["public"]["Enums"]["parking_type"];
          total_slots?: number;
          price_per_hour?: number;
          price_per_day?: number | null;
          status?: Database["public"]["Enums"]["listing_status"];
          verification_status?: Database["public"]["Enums"]["verification_status"];
          rejection_reason?: string | null;
          peak_hour_rate?: number | null;
          weekend_rate?: number | null;
          pricing_metadata?: Json;
          submitted_at?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          title?: string;
          description?: string;
          address?: string;
          area?: string;
          city?: string;
          state?: string;
          pincode?: string;
          latitude?: number | null;
          longitude?: number | null;
          parking_type?: Database["public"]["Enums"]["parking_type"];
          total_slots?: number;
          price_per_hour?: number;
          price_per_day?: number | null;
          status?: Database["public"]["Enums"]["listing_status"];
          verification_status?: Database["public"]["Enums"]["verification_status"];
          rejection_reason?: string | null;
          peak_hour_rate?: number | null;
          weekend_rate?: number | null;
          pricing_metadata?: Json;
          submitted_at?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      parking_slots: {
        Row: {
          id: string;
          parking_location_id: string;
          slot_number: string;
          slot_type: Database["public"]["Enums"]["slot_type"];
          vehicle_type: Database["public"]["Enums"]["vehicle_type"];
          status: Database["public"]["Enums"]["slot_status"];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          parking_location_id: string;
          slot_number: string;
          slot_type?: Database["public"]["Enums"]["slot_type"];
          vehicle_type?: Database["public"]["Enums"]["vehicle_type"];
          status?: Database["public"]["Enums"]["slot_status"];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          parking_location_id?: string;
          slot_number?: string;
          slot_type?: Database["public"]["Enums"]["slot_type"];
          vehicle_type?: Database["public"]["Enums"]["vehicle_type"];
          status?: Database["public"]["Enums"]["slot_status"];
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "parking_slots_parking_location_id_fkey";
            columns: ["parking_location_id"];
            isOneToOne: false;
            referencedRelation: "parking_locations";
            referencedColumns: ["id"];
          },
        ];
      };
      parking_images: {
        Row: {
          id: string;
          parking_location_id: string;
          image_url: string;
          display_order: number;
          is_primary: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          parking_location_id: string;
          image_url: string;
          display_order?: number;
          is_primary?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          parking_location_id?: string;
          image_url?: string;
          display_order?: number;
          is_primary?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "parking_images_parking_location_id_fkey";
            columns: ["parking_location_id"];
            isOneToOne: false;
            referencedRelation: "parking_locations";
            referencedColumns: ["id"];
          },
        ];
      };
      parking_amenities: {
        Row: {
          id: string;
          parking_location_id: string;
          amenity: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          parking_location_id: string;
          amenity: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          parking_location_id?: string;
          amenity?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "parking_amenities_parking_location_id_fkey";
            columns: ["parking_location_id"];
            isOneToOne: false;
            referencedRelation: "parking_locations";
            referencedColumns: ["id"];
          },
        ];
      };
      parking_rules: {
        Row: {
          id: string;
          parking_location_id: string;
          rule: string;
          display_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          parking_location_id: string;
          rule: string;
          display_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          parking_location_id?: string;
          rule?: string;
          display_order?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "parking_rules_parking_location_id_fkey";
            columns: ["parking_location_id"];
            isOneToOne: false;
            referencedRelation: "parking_locations";
            referencedColumns: ["id"];
          },
        ];
      };
      parking_availability: {
        Row: {
          id: string;
          parking_location_id: string;
          day_of_week: number;
          is_open: boolean;
          open_time: string;
          close_time: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          parking_location_id: string;
          day_of_week: number;
          is_open?: boolean;
          open_time?: string;
          close_time?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          parking_location_id?: string;
          day_of_week?: number;
          is_open?: boolean;
          open_time?: string;
          close_time?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "parking_availability_parking_location_id_fkey";
            columns: ["parking_location_id"];
            isOneToOne: false;
            referencedRelation: "parking_locations";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      complete_account_onboarding: {
        Args: {
          _full_name: string;
          _phone?: string;
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: Database["public"]["Enums"]["app_role"];
      };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
    };
    Enums: {
      app_role: "driver" | "vendor" | "admin";
      parking_type:
        "private" | "residential" | "commercial" | "office" | "mall" | "roadside" | "other";
      listing_status:
        "draft" | "pending_verification" | "active" | "rejected" | "suspended" | "inactive";
      verification_status: "unverified" | "pending" | "verified" | "rejected";
      slot_type: "standard" | "compact" | "large" | "accessible" | "two_wheeler";
      vehicle_type: "car" | "bike" | "suv" | "other";
      slot_status: "available" | "occupied" | "reserved" | "disabled";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["driver", "vendor", "admin"],
      parking_type: ["private", "residential", "commercial", "office", "mall", "roadside", "other"],
      listing_status: [
        "draft",
        "pending_verification",
        "active",
        "rejected",
        "suspended",
        "inactive",
      ],
      verification_status: ["unverified", "pending", "verified", "rejected"],
      slot_type: ["standard", "compact", "large", "accessible", "two_wheeler"],
      vehicle_type: ["car", "bike", "suv", "other"],
      slot_status: ["available", "occupied", "reserved", "disabled"],
    },
  },
} as const;
