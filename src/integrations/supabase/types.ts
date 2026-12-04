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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      admin_activity_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string | null
          id: string
          new_value: Json | null
          old_value: Json | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          new_value?: Json | null
          old_value?: Json | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          new_value?: Json | null
          old_value?: Json | null
        }
        Relationships: []
      }
      blog_posts: {
        Row: {
          body: string | null
          category: string | null
          created_at: string
          display_order: number
          id: string
          image_url: string | null
          is_published: boolean
          published_at: string
          slug: string
          summary: string | null
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          category?: string | null
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_published?: boolean
          published_at?: string
          slug: string
          summary?: string | null
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          body?: string | null
          category?: string | null
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_published?: boolean
          published_at?: string
          slug?: string
          summary?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      careers_posts: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          id: string
          image_url: string | null
          is_active: boolean
          job_type: string | null
          location: string | null
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          job_type?: string | null
          location?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          job_type?: string | null
          location?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      chatbot_leads: {
        Row: {
          created_at: string
          description: string | null
          division_of_interest: string | null
          email: string | null
          id: string
          location: string | null
          name: string | null
          phone: string | null
          scale_context: string | null
          timeline: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          division_of_interest?: string | null
          email?: string | null
          id?: string
          location?: string | null
          name?: string | null
          phone?: string | null
          scale_context?: string | null
          timeline?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          division_of_interest?: string | null
          email?: string | null
          id?: string
          location?: string | null
          name?: string | null
          phone?: string | null
          scale_context?: string | null
          timeline?: string | null
        }
        Relationships: []
      }
      cms_content_versions: {
        Row: {
          action: string
          content_key: string
          content_type: string
          created_at: string
          created_by: string | null
          id: string
          payload: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          action: string
          content_key: string
          content_type: string
          created_at?: string
          created_by?: string | null
          id?: string
          payload: NonNullable<Json>
        }
        Update: {
          action?: string
          content_key?: string
          content_type?: string
          created_at?: string
          created_by?: string | null
          id?: string
          payload?: NonNullable<Json>
        }
        Relationships: []
      }
      crm_activities: {
        Row: {
          activity_type: string
          created_at: string
          customer_id: string | null
          details: string | null
          followup_date: string | null
          id: string
          lead_id: string | null
          performed_by: string | null
          summary: string
        }
        ComputedFields: never
        Insert: {
          activity_type?: string
          created_at?: string
          customer_id?: string | null
          details?: string | null
          followup_date?: string | null
          id?: string
          lead_id?: string | null
          performed_by?: string | null
          summary: string
        }
        Update: {
          activity_type?: string
          created_at?: string
          customer_id?: string | null
          details?: string | null
          followup_date?: string | null
          id?: string
          lead_id?: string | null
          performed_by?: string | null
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_activities_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_activities_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "crm_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_leads: {
        Row: {
          assigned_to: string | null
          contact_email: string | null
          contact_name: string
          contact_phone: string
          created_at: string
          customer_id: string | null
          division: string
          estimated_value: number | null
          expected_close_date: string | null
          id: string
          lead_number: string
          lost_reason: string | null
          next_followup_date: string | null
          notes: string | null
          organization_name: string | null
          priority: string
          requested_service: string | null
          source: string | null
          stage: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          contact_email?: string | null
          contact_name: string
          contact_phone: string
          created_at?: string
          customer_id?: string | null
          division?: string
          estimated_value?: number | null
          expected_close_date?: string | null
          id?: string
          lead_number?: string
          lost_reason?: string | null
          next_followup_date?: string | null
          notes?: string | null
          organization_name?: string | null
          priority?: string
          requested_service?: string | null
          source?: string | null
          stage?: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          contact_email?: string | null
          contact_name?: string
          contact_phone?: string
          created_at?: string
          customer_id?: string | null
          division?: string
          estimated_value?: number | null
          expected_close_date?: string | null
          id?: string
          lead_number?: string
          lost_reason?: string | null
          next_followup_date?: string | null
          notes?: string | null
          organization_name?: string | null
          priority?: string
          requested_service?: string | null
          source?: string | null
          stage?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_leads_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_contacts: {
        Row: {
          created_at: string
          customer_id: string
          department: string | null
          designation: string | null
          email: string | null
          id: string
          is_primary: boolean | null
          name: string
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          department?: string | null
          designation?: string | null
          email?: string | null
          id?: string
          is_primary?: boolean | null
          name: string
          phone?: string | null
        }
        Update: {
          created_at?: string
          customer_id?: string
          department?: string | null
          designation?: string | null
          email?: string | null
          id?: string
          is_primary?: boolean | null
          name?: string
          phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_contacts_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          county: string | null
          created_at: string
          customer_category: string | null
          customer_code: string
          customer_type: string
          email: string | null
          id: string
          kra_pin: string | null
          physical_address: string | null
          primary_phone: string
          registered_name: string
          secondary_phone: string | null
          status: string
          sub_county: string | null
          trading_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          county?: string | null
          created_at?: string
          customer_category?: string | null
          customer_code?: string
          customer_type?: string
          email?: string | null
          id?: string
          kra_pin?: string | null
          physical_address?: string | null
          primary_phone: string
          registered_name: string
          secondary_phone?: string | null
          status?: string
          sub_county?: string | null
          trading_name?: string | null
          updated_at?: string
        }
        Update: {
          county?: string | null
          created_at?: string
          customer_category?: string | null
          customer_code?: string
          customer_type?: string
          email?: string | null
          id?: string
          kra_pin?: string | null
          physical_address?: string | null
          primary_phone?: string
          registered_name?: string
          secondary_phone?: string | null
          status?: string
          sub_county?: string | null
          trading_name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      davis_consultations: {
        Row: {
          category: string
          challenge_description: string
          consultation_type: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          internal_notes: string | null
          location: string | null
          organization: string | null
          phone: string | null
          reference_no: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          challenge_description: string
          consultation_type?: string | null
          created_at?: string
          email: string
          full_name: string
          id?: string
          internal_notes?: string | null
          location?: string | null
          organization?: string | null
          phone?: string | null
          reference_no?: string
          status?: string
          updated_at?: string
        }
        Update: {
          category?: string
          challenge_description?: string
          consultation_type?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          internal_notes?: string | null
          location?: string | null
          organization?: string | null
          phone?: string | null
          reference_no?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      davis_portfolio: {
        Row: {
          created_at: string
          draft: NonNullable<Json>
          id: string
          published: NonNullable<Json>
          published_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          draft?: NonNullable<Json>
          id?: string
          published?: NonNullable<Json>
          published_at?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          draft?: NonNullable<Json>
          id?: string
          published?: NonNullable<Json>
          published_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      homepage_content: {
        Row: {
          button_link: string | null
          button_text: string | null
          hero_body: string | null
          hero_subtitle: string | null
          hero_title: string | null
          id: string
          sections: NonNullable<Json>
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          button_link?: string | null
          button_text?: string | null
          hero_body?: string | null
          hero_subtitle?: string | null
          hero_title?: string | null
          id?: string
          sections?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          button_link?: string | null
          button_text?: string | null
          hero_body?: string | null
          hero_subtitle?: string | null
          hero_title?: string | null
          id?: string
          sections?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      homepage_content_versions: {
        Row: {
          created_at: string
          edited_by: string | null
          id: string
          payload: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          edited_by?: string | null
          id?: string
          payload: NonNullable<Json>
        }
        Update: {
          created_at?: string
          edited_by?: string | null
          id?: string
          payload?: NonNullable<Json>
        }
        Relationships: []
      }
      homepage_slides: {
        Row: {
          button_link: string | null
          button_text: string | null
          created_at: string
          display_order: number
          id: string
          image_url: string | null
          is_active: boolean
          subtitle: string | null
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          button_link?: string | null
          button_text?: string | null
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          subtitle?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          button_link?: string | null
          button_text?: string | null
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          subtitle?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      homepage_slides_versions: {
        Row: {
          created_at: string
          edited_by: string | null
          id: string
          payload: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          edited_by?: string | null
          id?: string
          payload: NonNullable<Json>
        }
        Update: {
          created_at?: string
          edited_by?: string | null
          id?: string
          payload?: NonNullable<Json>
        }
        Relationships: []
      }
      media_assets: {
        Row: {
          alt_text: string | null
          category: string | null
          created_at: string
          id: string
          mime_type: string | null
          public_url: string
          size_bytes: number | null
          storage_path: string
          title: string | null
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          category?: string | null
          created_at?: string
          id?: string
          mime_type?: string | null
          public_url: string
          size_bytes?: number | null
          storage_path: string
          title?: string | null
          uploaded_by?: string | null
        }
        Update: {
          alt_text?: string | null
          category?: string | null
          created_at?: string
          id?: string
          mime_type?: string | null
          public_url?: string
          size_bytes?: number | null
          storage_path?: string
          title?: string | null
          uploaded_by?: string | null
        }
        Relationships: []
      }
      password_reset_requests: {
        Row: {
          decided_at: string | null
          decided_by: string | null
          email: string | null
          expires_at: string
          id: string
          identifier: string
          reason: string | null
          recovery_token_hash: string | null
          requested_at: string
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          decided_at?: string | null
          decided_by?: string | null
          email?: string | null
          expires_at?: string
          id?: string
          identifier: string
          reason?: string | null
          recovery_token_hash?: string | null
          requested_at?: string
          status?: string
          user_id?: string | null
        }
        Update: {
          decided_at?: string | null
          decided_by?: string | null
          email?: string | null
          expires_at?: string
          id?: string
          identifier?: string
          reason?: string | null
          recovery_token_hash?: string | null
          requested_at?: string
          status?: string
          user_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          county: string | null
          created_at: string
          delete_requested: boolean
          email: string | null
          full_name: string | null
          id: string
          is_active: boolean
          phone: string | null
          reset_approved: boolean
          town: string | null
          updated_at: string
          username: string | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          county?: string | null
          created_at?: string
          delete_requested?: boolean
          email?: string | null
          full_name?: string | null
          id: string
          is_active?: boolean
          phone?: string | null
          reset_approved?: boolean
          town?: string | null
          updated_at?: string
          username?: string | null
          whatsapp?: string | null
        }
        Update: {
          county?: string | null
          created_at?: string
          delete_requested?: boolean
          email?: string | null
          full_name?: string | null
          id?: string
          is_active?: boolean
          phone?: string | null
          reset_approved?: boolean
          town?: string | null
          updated_at?: string
          username?: string | null
          whatsapp?: string | null
        }
        Relationships: []
      }
      public_chat_rate_limits: {
        Row: {
          message_count: number
          updated_at: string
          visitor_hash: string
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          message_count: number
          updated_at?: string
          visitor_hash: string
          window_started_at: string
        }
        Update: {
          message_count?: number
          updated_at?: string
          visitor_hash?: string
          window_started_at?: string
        }
        Relationships: []
      }
      quotation_items: {
        Row: {
          created_at: string
          description: string
          id: string
          item_type: string
          quantity: number
          quotation_id: string
          sort_order: number
          total_price: number
          unit: string
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          id?: string
          item_type?: string
          quantity?: number
          quotation_id: string
          sort_order?: number
          total_price?: number
          unit?: string
          unit_price?: number
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          item_type?: string
          quantity?: number
          quotation_id?: string
          sort_order?: number
          total_price?: number
          unit?: string
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "quotation_items_quotation_id_fkey"
            columns: ["quotation_id"]
            isOneToOne: false
            referencedRelation: "quotations"
            referencedColumns: ["id"]
          },
        ]
      }
      quotation_versions: {
        Row: {
          change_summary: string | null
          created_at: string
          created_by: string | null
          id: string
          items_snapshot: NonNullable<Json>
          quotation_id: string
          total_amount: number
          version_number: number
        }
        ComputedFields: never
        Insert: {
          change_summary?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          items_snapshot: NonNullable<Json>
          quotation_id: string
          total_amount: number
          version_number: number
        }
        Update: {
          change_summary?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          items_snapshot?: NonNullable<Json>
          quotation_id?: string
          total_amount?: number
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "quotation_versions_quotation_id_fkey"
            columns: ["quotation_id"]
            isOneToOne: false
            referencedRelation: "quotations"
            referencedColumns: ["id"]
          },
        ]
      }
      quotations: {
        Row: {
          approved_by: string | null
          contact_id: string | null
          created_at: string
          currency: string
          customer_id: string | null
          customer_notes: string | null
          delivery_terms: string | null
          discount_amount: number
          division: string
          equipment_subtotal: number
          id: string
          labour_charge: number
          labour_percentage: number | null
          lead_id: string | null
          payment_terms: string | null
          prepared_by: string | null
          quotation_number: string
          rejection_reason: string | null
          service_request_id: string | null
          status: string
          subtotal: number
          tax_amount: number
          tax_treatment: string
          title: string
          total_amount: number
          transport_charge: number
          updated_at: string
          valid_until: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          approved_by?: string | null
          contact_id?: string | null
          created_at?: string
          currency?: string
          customer_id?: string | null
          customer_notes?: string | null
          delivery_terms?: string | null
          discount_amount?: number
          division: string
          equipment_subtotal?: number
          id?: string
          labour_charge?: number
          labour_percentage?: number | null
          lead_id?: string | null
          payment_terms?: string | null
          prepared_by?: string | null
          quotation_number?: string
          rejection_reason?: string | null
          service_request_id?: string | null
          status?: string
          subtotal?: number
          tax_amount?: number
          tax_treatment?: string
          title?: string
          total_amount?: number
          transport_charge?: number
          updated_at?: string
          valid_until?: string | null
          version?: number
        }
        Update: {
          approved_by?: string | null
          contact_id?: string | null
          created_at?: string
          currency?: string
          customer_id?: string | null
          customer_notes?: string | null
          delivery_terms?: string | null
          discount_amount?: number
          division?: string
          equipment_subtotal?: number
          id?: string
          labour_charge?: number
          labour_percentage?: number | null
          lead_id?: string | null
          payment_terms?: string | null
          prepared_by?: string | null
          quotation_number?: string
          rejection_reason?: string | null
          service_request_id?: string | null
          status?: string
          subtotal?: number
          tax_amount?: number
          tax_treatment?: string
          title?: string
          total_amount?: number
          transport_charge?: number
          updated_at?: string
          valid_until?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "quotations_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "customer_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotations_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotations_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "crm_leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotations_service_request_id_fkey"
            columns: ["service_request_id"]
            isOneToOne: false
            referencedRelation: "my_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotations_service_request_id_fkey"
            columns: ["service_request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      request_files: {
        Row: {
          created_at: string
          id: string
          mime_type: string | null
          original_name: string | null
          request_id: string
          size_bytes: number | null
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          mime_type?: string | null
          original_name?: string | null
          request_id: string
          size_bytes?: number | null
          storage_path: string
        }
        Update: {
          created_at?: string
          id?: string
          mime_type?: string | null
          original_name?: string | null
          request_id?: string
          size_bytes?: number | null
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "request_files_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "my_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "request_files_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      service_lines: {
        Row: {
          button_link: string | null
          display_order: number
          full_desc: string | null
          icon: string | null
          image_url: string | null
          is_active: boolean
          services: NonNullable<Json>
          short_desc: string | null
          slug: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          button_link?: string | null
          display_order?: number
          full_desc?: string | null
          icon?: string | null
          image_url?: string | null
          is_active?: boolean
          services?: NonNullable<Json>
          short_desc?: string | null
          slug: string
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          button_link?: string | null
          display_order?: number
          full_desc?: string | null
          icon?: string | null
          image_url?: string | null
          is_active?: boolean
          services?: NonNullable<Json>
          short_desc?: string | null
          slug?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      service_requests: {
        Row: {
          admin_feedback: string | null
          assigned_staff: string | null
          client_type: string | null
          county: string
          created_at: string
          customer_id: string | null
          description: string
          division_details: NonNullable<Json>
          division_id: string
          division_name: string
          email: string
          follow_up_date: string | null
          follow_up_method: string | null
          follow_up_status: string | null
          full_name: string
          id: string
          internal_notes: string | null
          phone: string
          priority: string | null
          quote_accepted_at: string | null
          quote_amount: number | null
          quote_currency: string
          quote_status: string | null
          ref: string
          service_id: string
          service_name: string
          status: string
          town: string
          updated_at: string
          urgency: string
          user_id: string | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          admin_feedback?: string | null
          assigned_staff?: string | null
          client_type?: string | null
          county: string
          created_at?: string
          customer_id?: string | null
          description: string
          division_details?: NonNullable<Json>
          division_id: string
          division_name: string
          email: string
          follow_up_date?: string | null
          follow_up_method?: string | null
          follow_up_status?: string | null
          full_name: string
          id?: string
          internal_notes?: string | null
          phone: string
          priority?: string | null
          quote_accepted_at?: string | null
          quote_amount?: number | null
          quote_currency?: string
          quote_status?: string | null
          ref: string
          service_id: string
          service_name: string
          status?: string
          town: string
          updated_at?: string
          urgency?: string
          user_id?: string | null
          whatsapp?: string | null
        }
        Update: {
          admin_feedback?: string | null
          assigned_staff?: string | null
          client_type?: string | null
          county?: string
          created_at?: string
          customer_id?: string | null
          description?: string
          division_details?: NonNullable<Json>
          division_id?: string
          division_name?: string
          email?: string
          follow_up_date?: string | null
          follow_up_method?: string | null
          follow_up_status?: string | null
          full_name?: string
          id?: string
          internal_notes?: string | null
          phone?: string
          priority?: string | null
          quote_accepted_at?: string | null
          quote_amount?: number | null
          quote_currency?: string
          quote_status?: string | null
          ref?: string
          service_id?: string
          service_name?: string
          status?: string
          town?: string
          updated_at?: string
          urgency?: string
          user_id?: string | null
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "service_requests_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      showcase_items: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          division_id: string
          division_name: string
          id: string
          image_url: string | null
          is_active: boolean
          location: string | null
          outcome: string | null
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          division_id: string
          division_name: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          location?: string | null
          outcome?: string | null
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          division_id?: string
          division_name?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          location?: string | null
          outcome?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      site_pages: {
        Row: {
          body: string | null
          image_url: string | null
          is_active: boolean
          slug: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          image_url?: string | null
          is_active?: boolean
          slug: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          body?: string | null
          image_url?: string | null
          is_active?: boolean
          slug?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          email: string | null
          footer_links: NonNullable<Json>
          footer_text: string | null
          id: string
          location: string | null
          logo_url: string | null
          phone: string | null
          social_links: NonNullable<Json>
          updated_at: string
          updated_by: string | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          email?: string | null
          footer_links?: NonNullable<Json>
          footer_text?: string | null
          id?: string
          location?: string | null
          logo_url?: string | null
          phone?: string | null
          social_links?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
          whatsapp?: string | null
        }
        Update: {
          email?: string | null
          footer_links?: NonNullable<Json>
          footer_text?: string | null
          id?: string
          location?: string | null
          logo_url?: string | null
          phone?: string | null
          social_links?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
          whatsapp?: string | null
        }
        Relationships: []
      }
      system_maintenance: {
        Row: {
          emergency_contact: string | null
          expected_restoration: string | null
          id: string
          is_active: boolean
          maintenance_type: string
          message: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          emergency_contact?: string | null
          expected_restoration?: string | null
          id?: string
          is_active?: boolean
          maintenance_type?: string
          message?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          emergency_contact?: string | null
          expected_restoration?: string | null
          id?: string
          is_active?: boolean
          maintenance_type?: string
          message?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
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
      work_order_tasks: {
        Row: {
          category: string | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          id: string
          is_completed: boolean
          sort_order: number
          task_name: string
          work_order_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          id?: string
          is_completed?: boolean
          sort_order?: number
          task_name: string
          work_order_id: string
        }
        Update: {
          category?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          id?: string
          is_completed?: boolean
          sort_order?: number
          task_name?: string
          work_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_order_tasks_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      work_orders: {
        Row: {
          actual_completion: string | null
          actual_start: string | null
          assigned_manager_id: string | null
          assigned_technician_name: string | null
          completion_deadline: string | null
          completion_notes: string | null
          created_at: string
          customer_id: string | null
          customer_signoff_date: string | null
          customer_signoff_name: string | null
          description: string | null
          division: string
          id: string
          location: string | null
          quotation_id: string | null
          scheduled_date: string | null
          service_request_id: string | null
          status: string
          title: string
          updated_at: string
          work_order_number: string
        }
        ComputedFields: never
        Insert: {
          actual_completion?: string | null
          actual_start?: string | null
          assigned_manager_id?: string | null
          assigned_technician_name?: string | null
          completion_deadline?: string | null
          completion_notes?: string | null
          created_at?: string
          customer_id?: string | null
          customer_signoff_date?: string | null
          customer_signoff_name?: string | null
          description?: string | null
          division: string
          id?: string
          location?: string | null
          quotation_id?: string | null
          scheduled_date?: string | null
          service_request_id?: string | null
          status?: string
          title: string
          updated_at?: string
          work_order_number?: string
        }
        Update: {
          actual_completion?: string | null
          actual_start?: string | null
          assigned_manager_id?: string | null
          assigned_technician_name?: string | null
          completion_deadline?: string | null
          completion_notes?: string | null
          created_at?: string
          customer_id?: string | null
          customer_signoff_date?: string | null
          customer_signoff_name?: string | null
          description?: string | null
          division?: string
          id?: string
          location?: string | null
          quotation_id?: string | null
          scheduled_date?: string | null
          service_request_id?: string | null
          status?: string
          title?: string
          updated_at?: string
          work_order_number?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_quotation_id_fkey"
            columns: ["quotation_id"]
            isOneToOne: false
            referencedRelation: "quotations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_service_request_id_fkey"
            columns: ["service_request_id"]
            isOneToOne: false
            referencedRelation: "my_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_service_request_id_fkey"
            columns: ["service_request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      my_requests: {
        Row: {
          admin_feedback: string | null
          client_type: string | null
          county: string | null
          created_at: string | null
          description: string | null
          division_details: Json | null
          division_id: string | null
          division_name: string | null
          email: string | null
          follow_up_date: string | null
          follow_up_method: string | null
          full_name: string | null
          id: string | null
          phone: string | null
          quote_accepted_at: string | null
          quote_amount: number | null
          quote_currency: string | null
          quote_status: string | null
          ref: string | null
          service_id: string | null
          service_name: string | null
          status: string | null
          town: string | null
          updated_at: string | null
          urgency: string | null
          user_id: string | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          admin_feedback?: string | null
          client_type?: string | null
          county?: string | null
          created_at?: string | null
          description?: string | null
          division_details?: Json | null
          division_id?: string | null
          division_name?: string | null
          email?: string | null
          follow_up_date?: string | null
          follow_up_method?: string | null
          full_name?: string | null
          id?: string | null
          phone?: string | null
          quote_accepted_at?: string | null
          quote_amount?: number | null
          quote_currency?: string | null
          quote_status?: string | null
          ref?: string | null
          service_id?: string | null
          service_name?: string | null
          status?: string | null
          town?: string | null
          updated_at?: string | null
          urgency?: string | null
          user_id?: string | null
          whatsapp?: string | null
        }
        Update: {
          admin_feedback?: string | null
          client_type?: string | null
          county?: string | null
          created_at?: string | null
          description?: string | null
          division_details?: Json | null
          division_id?: string | null
          division_name?: string | null
          email?: string | null
          follow_up_date?: string | null
          follow_up_method?: string | null
          full_name?: string | null
          id?: string | null
          phone?: string | null
          quote_accepted_at?: string | null
          quote_amount?: number | null
          quote_currency?: string | null
          quote_status?: string | null
          ref?: string | null
          service_id?: string | null
          service_name?: string | null
          status?: string | null
          town?: string | null
          updated_at?: string | null
          urgency?: string | null
          user_id?: string | null
          whatsapp?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      accept_quote: {
        Args: { _contact?: string; _ref: string }
        Returns: string
      }
      approve_password_reset: {
        Args: { _id: string }
        Returns: {
          decided_at: string | null
          decided_by: string | null
          email: string | null
          expires_at: string
          id: string
          identifier: string
          reason: string | null
          recovery_token_hash: string | null
          requested_at: string
          status: string
          user_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "password_reset_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      clear_reset_flag: { Args: Record<PropertyKey, never>; Returns: undefined }
      consume_password_reset_approval: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      consume_public_chat_slot: {
        Args: { _visitor_hash: string }
        Returns: {
          allowed: boolean
          remaining: number
          retry_after_seconds: number
        }[]
      }
      customer_can_reset: { Args: { _identifier: string }; Returns: boolean }
      delete_blog_post: { Args: { _id: string }; Returns: undefined }
      delete_career_post: { Args: { _id: string }; Returns: undefined }
      delete_media: { Args: { _id: string }; Returns: undefined }
      delete_service_line: { Args: { _slug: string }; Returns: undefined }
      delete_showcase_item: { Args: { _id: string }; Returns: undefined }
      delete_site_page: { Args: { _slug: string }; Returns: undefined }
      delete_slide: { Args: { _id: string }; Returns: undefined }
      has_min_role: {
        Args: { _min: Database["public"]["Enums"]["app_role"]; _uid: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_super_admin: { Args: { _uid: string }; Returns: boolean }
      log_admin_action: {
        Args: {
          _action: string
          _entity_id: string
          _entity_type: string
          _new: Json
          _old: Json
        }
        Returns: undefined
      }
      register_media: {
        Args: { _payload: Json }
        Returns: {
          alt_text: string | null
          category: string | null
          created_at: string
          id: string
          mime_type: string | null
          public_url: string
          size_bytes: number | null
          storage_path: string
          title: string | null
          uploaded_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "media_assets"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      reject_password_reset: {
        Args: { _id: string; _reason: string }
        Returns: {
          decided_at: string | null
          decided_by: string | null
          email: string | null
          expires_at: string
          id: string
          identifier: string
          reason: string | null
          recovery_token_hash: string | null
          requested_at: string
          status: string
          user_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "password_reset_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      rename_service_line: {
        Args: { _new_slug: string; _old_slug: string }
        Returns: {
          button_link: string | null
          display_order: number
          full_desc: string | null
          icon: string | null
          image_url: string | null
          is_active: boolean
          services: NonNullable<Json>
          short_desc: string | null
          slug: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "service_lines"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      request_password_reset: { Args: { _identifier: string }; Returns: string }
      resolve_login_email: { Args: { identifier: string }; Returns: string }
      role_rank: {
        Args: { _role: Database["public"]["Enums"]["app_role"] }
        Returns: number
      }
      set_user_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _target: string
        }
        Returns: undefined
      }
      track_request: {
        Args: { _contact: string; _ref: string }
        Returns: {
          admin_feedback: string
          created_at: string
          division_name: string
          quote_accepted_at: string
          quote_amount: number
          quote_currency: string
          quote_status: string
          ref: string
          service_name: string
          status: string
        }[]
      }
      update_homepage_content: {
        Args: { _payload: Json }
        Returns: {
          button_link: string | null
          button_text: string | null
          hero_body: string | null
          hero_subtitle: string | null
          hero_title: string | null
          id: string
          sections: NonNullable<Json>
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "homepage_content"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_request_meta: {
        Args: { _id: string; _payload: Json }
        Returns: {
          admin_feedback: string | null
          assigned_staff: string | null
          client_type: string | null
          county: string
          created_at: string
          customer_id: string | null
          description: string
          division_details: NonNullable<Json>
          division_id: string
          division_name: string
          email: string
          follow_up_date: string | null
          follow_up_method: string | null
          follow_up_status: string | null
          full_name: string
          id: string
          internal_notes: string | null
          phone: string
          priority: string | null
          quote_accepted_at: string | null
          quote_amount: number | null
          quote_currency: string
          quote_status: string | null
          ref: string
          service_id: string
          service_name: string
          status: string
          town: string
          updated_at: string
          urgency: string
          user_id: string | null
          whatsapp: string | null
        }
        SetofOptions: {
          from: "*"
          to: "service_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_site_settings: {
        Args: { _payload: Json }
        Returns: {
          email: string | null
          footer_links: NonNullable<Json>
          footer_text: string | null
          id: string
          location: string | null
          logo_url: string | null
          phone: string | null
          social_links: NonNullable<Json>
          updated_at: string
          updated_by: string | null
          whatsapp: string | null
        }
        SetofOptions: {
          from: "*"
          to: "site_settings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      upsert_blog_post: {
        Args: { _payload: Json }
        Returns: {
          body: string | null
          category: string | null
          created_at: string
          display_order: number
          id: string
          image_url: string | null
          is_published: boolean
          published_at: string
          slug: string
          summary: string | null
          title: string
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "blog_posts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      upsert_career_post: {
        Args: { _payload: Json }
        Returns: {
          created_at: string
          description: string | null
          display_order: number
          id: string
          image_url: string | null
          is_active: boolean
          job_type: string | null
          location: string | null
          title: string
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "careers_posts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      upsert_service_line: {
        Args: { _payload: Json }
        Returns: {
          button_link: string | null
          display_order: number
          full_desc: string | null
          icon: string | null
          image_url: string | null
          is_active: boolean
          services: NonNullable<Json>
          short_desc: string | null
          slug: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "service_lines"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      upsert_showcase_item: {
        Args: { _payload: Json }
        Returns: {
          created_at: string
          description: string | null
          display_order: number
          division_id: string
          division_name: string
          id: string
          image_url: string | null
          is_active: boolean
          location: string | null
          outcome: string | null
          title: string
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "showcase_items"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      upsert_site_page: {
        Args: { _payload: Json }
        Returns: {
          body: string | null
          image_url: string | null
          is_active: boolean
          slug: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "site_pages"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      upsert_slide: {
        Args: { _payload: Json }
        Returns: {
          button_link: string | null
          button_text: string | null
          created_at: string
          display_order: number
          id: string
          image_url: string | null
          is_active: boolean
          subtitle: string | null
          title: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "homepage_slides"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "user"
        | "customer"
        | "super_admin"
        | "staff"
        | "viewer"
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
      app_role: ["admin", "user", "customer", "super_admin", "staff", "viewer"],
    },
  },
} as const
